---
title: 'Syntax Highlighting and Theme Switching on Static Sites'
summary: 'Notes on supporting synchronized light and dark syntax-highlighting themes in static HTML and build-time pipelines.'
topics: [Web, Frontend]
draft: false
order: 3
---

## Client-Side Prism Approach (Legacy)

On the earlier Eleventy version of this site, syntax highlighting used a custom PrismJS bundle with separate light and dark stylesheets toggled in JavaScript whenever the page theme changed:

```javascript
let test = 0;
```

## Dual-Theme Build-Time Highlighting

With SvelteKit static prerendering and Shiki, code blocks are tokenized once at build time with dual CSS custom properties (`--shiki-dark` and `--shiki-light`). Switching `data-theme` on `<html>` flips code colors purely via CSS without shipping a syntax-highlighting JavaScript bundle to the browser.
