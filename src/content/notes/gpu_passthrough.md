---
title: 'Windows 10 VM GPU Passthrough with QEMU/KVM'
summary: 'End-to-end notes on configuring a Windows 10 virtual machine with VFIO GPU passthrough, evdev input, CPU pinning, and Scream audio using QEMU/KVM and libvirt.'
topics: [Linux, Virtualization, QEMU/KVM]
draft: false
order: 1
---

## Prerequisite Changes

### 1. Enable IOMMU and AMD SVM

Enable both IOMMU and AMD SVM in your BIOS settings.

### 2. Collect Device IDs

Get device IDs for the passthrough GPU and anything else in the same IOMMU group. PCI bus devices do not count.

### 3. `/etc/default/grub`

Make sure the kernel recognizes IOMMU is enabled and bind the GPU device IDs to the `vfio-pci` module. Add to `GRUB_CMDLINE_LINUX_DEFAULT`:

```bash
# /etc/default/grub

amd_iommu=on iommu=pt vfio-pci.ids=[[gpu device ids]]
```

### 4. Include `vfio` Modules in `initramfs`

Make sure the `vfio`, `vfio_iommu_type1`, and `vfio_pci` modules are loaded:

```bash
# /etc/initramfs-tools/modules

vfio
vfio_iommu_type1
vfio_pci
```

### 5. Load `vfio` Modules at Boot

Make sure the `vfio`, `vfio_iommu_type1`, and `vfio_pci` modules are loaded at boot. This may be redundant given the previous section, but it does not hurt to include. The important thing is that the `vfio-pci` driver attaches to the GPU devices before other drivers:

```bash
# /etc/modules-load.d/vfio.conf

vfio
vfio_iommu_type1
vfio_pci
```

### 6. Change QEMU Config

Uncomment the relevant lines and populate with your user and input device details:

```bash
# /etc/libvirt/qemu.conf

user = "jack"
group = "kvm"
cgroup_device_acl = [
    [[evdev input devices]]
    ...
]
```

### 7. Scream Audio Receiver

Download and build Scream, then move the binary to `/usr/bin/scream`.

Create a systemd Scream user service:

```ini
# ~/.config/systemd/user/scream.service

[Unit]
Description=Scream Audio Receiver for win10 VM
After=pulseaudio.service pipewire.service

[Service]
Type=simple
ExecStart=/usr/bin/scream -i virbr0
Restart=on-failure

[Install]
WantedBy=default.target
```

Enable the service:

```bash
systemctl --user enable scream.service
```

Create a libvirt hook to start and stop the service automatically with the VM:

```bash
# /etc/libvirt/hooks/qemu

#!/bin/bash

TARGET_VM="win10"
USER_NAME="jack"
USER_UID="1000"

OBJECT="$1"
OPERATION="$2"

if [ "$OBJECT" == "$TARGET_VM" ]; then
    if [ "$OPERATION" == "prepare" ] || [ "$OPERATION" == "start" ]; then
        sudo -u "$USER_NAME" XDG_RUNTIME_DIR=/run/user/"$USER_UID" systemctl --user start scream.service
    elif [ "$OPERATION" == "stopped" ] || [ "$OPERATION" == "release" ]; then
        sudo -u "$USER_NAME" XDG_RUNTIME_DIR=/run/user/"$USER_UID" systemctl --user stop scream.service
    fi
fi
```

## VM Setup Steps

### 1. UEFI OVMF Firmware

Select UEFI OVMF firmware for the VM.

### 2. Enable SATA CDROM ISO Boot Device

Add a SATA CDROM device with the Windows ISO as a boot device.

### 3. Change Disk to `virtio`

Change the disk bus type to `virtio` for better performance.

### 4. Disable Network Interface and Change to `virtio`

Disable the network interface during initial Windows installation and change its device model to `virtio`.

### 5. Add Hardware: `virtio-win` SATA CDROM

Add a second SATA CDROM device containing the `virtio-win` drivers ISO.

### 6. Add Hardware: GPU and Audio PCI Devices

Add the GPU and its associated audio PCI devices as host PCI devices.

### 7. Hide Virtualization

Prevent the guest drivers from detecting that Windows is running inside a VM.

Under `hyperv` features:

```xml
<vendor_id state="on" value="1234567890ab"/>
```

Under `features`:

```xml
<kvm>
    <hidden state="on"/>
</kvm>
```

### 8. Add vBIOS ROM

This goes under the `hostdev` tag (not `source`) where `source` refers specifically to the GPU device:

```xml
<rom bar="on" file="/usr/share/vgabios/gpu.rom"/>
```

### 9. Set Up `evdev` Inputs

Add the QEMU domain XML namespace header:

```xml
<domain xmlns:qemu="http://libvirt.org/schemas/domain/qemu/1.0" type="kvm">
```

Add QEMU command-line arguments:

```xml
<qemu:commandline>
    <qemu:arg value="-object"/>
    <qemu:arg value="input-linux,id=mouse1,evdev=/dev/input/by-id/usb-Logitech_USB_Receiver-if02-event-mouse"/>
    <qemu:arg value="-object"/>
    <qemu:arg value="input-linux,id=kbd1,evdev=/dev/input/by-id/usb-Keychron_Keychron_K3-event-kbd,grab_all=on,repeat=on"/>
</qemu:commandline>
```

Add `evdev` input devices:

```xml
<input type="evdev">
    <source dev="/dev/input/by-id/usb-Logitech_USB_Receiver-if02-event-mouse"/>
</input>
<input type="evdev">
    <source dev="/dev/input/by-id/usb-Keychron_Keychron_K3-event-kbd" grab="all" grabToggle="ctrl-ctrl" repeat="on"/>
</input>
```

### 10. CPU Performance Improvements

Pin CPU cores and explicitly specify the CPU topology:

```xml
<vcpu placement="static">12</vcpu>
<cputune>
    <vcpupin vcpu="0" cpuset="6"/>
    <vcpupin vcpu="1" cpuset="18"/>
    <vcpupin vcpu="2" cpuset="7"/>
    <vcpupin vcpu="3" cpuset="19"/>
    <vcpupin vcpu="4" cpuset="8"/>
    <vcpupin vcpu="5" cpuset="20"/>
    <vcpupin vcpu="6" cpuset="9"/>
    <vcpupin vcpu="7" cpuset="21"/>
    <vcpupin vcpu="8" cpuset="10"/>
    <vcpupin vcpu="9" cpuset="22"/>
    <vcpupin vcpu="10" cpuset="11"/>
    <vcpupin vcpu="11" cpuset="23"/>
</cputune>
```

```xml
<cpu mode="host-passthrough" check="none" migratable="on">
    <topology sockets="1" dies="1" clusters="1" cores="6" threads="2"/>
</cpu>
```

### 11. Remove Tablet Device

Remove the emulated tablet device—it interferes with `evdev` inputs.

### 12. Boot and Install

Boot the VM and install Windows.

### 13. Install `virtio-win` Drivers

Install the `virtio-win` drivers from the mounted CDROM. Do **not** install guest tools—doing so breaks the pointer when attempting to install AMD drivers.

### 14. Update Windows

Enable the network device to download Windows updates. This can be toggled on the fly while the VM is running.

### 15. Install AMD Drivers

Install the graphics driver only (no CPU chipset drivers).

### 16. Make Monitor the Main Display

Set the passthrough monitor as the primary display in Windows.

### 17. Remove Display Spice and Video QXL

Removing the Windows and `virtio-win` CDROM devices can break 1440p 144Hz output, causing a monitor error stating that the timing is not supported by the display. Fix this by connecting a second monitor, changing the display refresh rate to 144Hz, and reconnecting the main monitor.

### 18. Install Scream in the Guest

Download and install the Scream virtual audio driver inside the Windows guest.
