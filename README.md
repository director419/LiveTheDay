# Live The Day Holidays — website

Static site for livetheday.co.in. Served by GitHub Pages from `main` (root).

## Structure
- `index.html` — home
- `kerala.html`, `world.html`, `packages.html`, `about.html`, `contact.html`
- `404.html` — Pages fallback
- `assets/css/site.css` — the whole design system (tokens, layout, components)
- `assets/js/site.js` — nav, reveal-on-scroll, enquiry form → WhatsApp handoff
- `assets/` — photography and logo

## Design rules
- Palette from the logo: blue `#0054d8`, orange `#fc4800`, ink `#0d1a2b`, cream `#fbf8f3`.
- Type: Marcellus (display) + Inter (body).
- 8px spacing scale, one card style, one button style.
- No inline page CSS. New components go in `site.css`.

## Deploy
Push to `main`. Pages rebuilds in roughly 60–90 seconds.

## Local preview
```
python3 -m http.server 8899
```
