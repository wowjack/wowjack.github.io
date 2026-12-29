export type Theme = 'dark' | 'light';

export const DEFAULT_THEME: Theme = 'dark';
export const THEME_STORAGE_KEY = 'theme';

/**
 * Validate untrusted theme input and fall back to the default theme.
 */
export function parseTheme(value: unknown): Theme {
	return value === 'light' || value === 'dark' ? value : DEFAULT_THEME;
}

class ThemeController {
	current = $state<Theme>(DEFAULT_THEME);

	init(): void {
		if (typeof document === 'undefined') return;
		const attrTheme = document.documentElement.dataset.theme;
		let stored: string | null = null;
		try {
			stored = localStorage.getItem(THEME_STORAGE_KEY);
		} catch {
			stored = null;
		}
		const resolved = parseTheme(stored ?? attrTheme);
		this.apply(resolved, false);
	}

	set(next: Theme): void {
		this.apply(parseTheme(next), true);
	}

	toggle(): void {
		this.set(this.current === 'dark' ? 'light' : 'dark');
	}

	private apply(next: Theme, persist: boolean): void {
		this.current = next;
		if (typeof document !== 'undefined') {
			document.documentElement.dataset.theme = next;
		}
		if (persist && typeof localStorage !== 'undefined') {
			try {
				localStorage.setItem(THEME_STORAGE_KEY, next);
			} catch {
				// Ignore storage quota or privacy-mode errors.
			}
		}
	}
}

export const themeState = new ThemeController();
