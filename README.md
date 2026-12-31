# seed

Free, open-source, privacy-first online **origami seed paper bag generator** — built purely with native web standards and GitHub Pages.

**Live app:** https://seed.prolyxo.com/ *(mirror: [GitHub Pages](https://prolyxo.github.io/seed/) · [GitHub repo](https://github.com/Prolyxo/seed))*

## Screenshots

![Desktop — Warm Botanical Paper UI & live A4 origami preview](docs/screenshots/desktop-fr.png)

| Origami Folding Guide (`<dialog>`) | Arabic RTL (`dir="rtl"`) |
| :---: | :---: |
| ![Origami Folding Guide](docs/screenshots/folding-guide.png) | ![Arabic RTL layout](docs/screenshots/desktop-ar-rtl.png) |

| Smartphone — Edit | Smartphone — Preview |
| :---: | :---: |
| <img src="docs/screenshots/mobile-edit.png" alt="Smartphone Edit tab" width="280"> | <img src="docs/screenshots/mobile-preview.png" alt="Smartphone Preview tab" width="280"> |

## Features

- **Instant & zero-build:** Plain HTML, CSS, and vanilla ES Modules — zero runtime dependencies, zero external CDNs, native system fonts (0 KB font download).
- **Exact origami geometry:** Format-independent change-of-basis layout matching `Papaye_V2.typ` (5 mm dotted square cut guide) and `Patron_V5.typ` (0 mm edge-to-edge cut line).
- **Multiple paper formats:** **A4**, **A3**, **A5**, **US Letter**, and **US Legal**, printed directly via native browser print (`Ctrl/Cmd+P`, 100% scale, no extra margins).
- **Smart non-destructive auto-fill:** Type a recognized seed name in any of the 12 languages or its Latin botanical name to automatically fill a matching vector botanical SVG illustration (62 dedicated drawings + 4 fallbacks) and care info without overwriting your edits or uploaded photos.
- **12 languages (including RTL):** English, Français, Español, 中文 (简体), हिन्दी, العربية (RTL), Português, Русский, Deutsch, 日本語, Italiano, Bahasa Indonesia.
- **Printable folding guide:** Interactive 6-step folding guide modal plus an optional mini folding diagram printed on the cut-off scrap strip of the sheet.
- **Hardened client-side security:** Strict CSP (`default-src 'self'`), zero `innerHTML`, strict URL/URI validation, SVG upload blocking, and `<canvas>` re-encoding to strip EXIF metadata from uploaded photos.
- **100% GitHub technologies:**
  - Hosted on GitHub Pages.
  - Contact form opens a pre-filled GitHub Issue (with optional `mailto:` fallback).
  - Star counter reads a static `data/stats.json` refreshed automatically by GitHub Actions (zero runtime third-party API calls).

## Configuration (`config.js`)

Edit [`config.js`](config.js) to enable optional donation methods and an email fallback. Empty entries are hidden automatically.

```js
export const SITE_CONFIG = Object.freeze({
  repo: 'Prolyxo/seed',
  contactEmail: 'hello@example.org',
  donations: Object.freeze({
    paypal: 'https://paypal.me/yourhandle',
    revolut: 'https://revolut.me/yourhandle',
    crypto: Object.freeze([
      { label: 'TON', address: 'UQ...', uri: 'ton://transfer/UQ...' },
      { label: 'BTC', address: 'bc1q...', uri: 'bitcoin:bc1q...' },
      { label: 'ETH', address: '0x...', uri: 'ethereum:0x...' },
    ]),
  }),
});
```

Crypto entries appear under **Crypto (multichain)** with a copy button and an offline ISO/IEC 18004 SVG QR code generated in-browser.

## Contributing

- **Add or improve a translation:** Edit or copy a file in `locales/` (keeping exact key parity with `locales/en.json`).
- **Add a seed:** Add an entry in `js/seeds-catalog.js` and a matching vector sketch in `js/botanical-art.js`.
- **Run tests locally:**
  ```bash
  node --test tests/unit.test.mjs
  ```

## Credits & Acknowledgments

Inspired by the glue-free origami seed bag tutorial on **[Queen For A Day](https://www.queenforaday.fr/blog-mariage/diy-mariage/diy-les-sachets-de-graines-simplissimes-en-origami/)** (Amélie) and **Flore / Pepper & Joy** (original DIY illustrator credited in the article).

## License

[MIT](LICENSE) © 2026 Prolyxo
