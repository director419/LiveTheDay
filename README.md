# livetheday.co.in

Static site for Live The Day Holidays Pvt Ltd, Kochi. No build step, no framework:
commit the files and GitHub Pages serves them.

## Structure

```
index.html            one page, six bands
404.html
CNAME                 www.livetheday.co.in
assets/css/site.css   the whole stylesheet (one file, tokens at the top)
assets/js/site.js     tone rail, tile crossovers, reveals (~120 lines)
assets/               photography, art plates, logos, og-cover
```

## How the page works

Six sections, each carrying `data-tone` (dawn · day · gold · dusk · night) and
`data-clock` (the hour that section represents). `site.js` watches the scroll,
picks the band nearest the reading line, and swaps the palette plus the clock in
the bottom-left rail. Dawn opens light and the page ends at night — the visitor
travels through a day.

Everything else is progressive: `.reveal` fades in on intersection, and the
"same place, twice" tiles cross between a dawn plate and a dusk plate on hover,
focus or tap. `prefers-reduced-motion` turns all of it off.

## Editing colours

The five tone blocks at the top of `site.css` set `--fg`, `--muted`, `--accent`,
`--rule`, `--rule-strong` and `--paper`. Change them there, nowhere else.

## Contact details used on the page

- +91 88912 30464 (call / WhatsApp)
- hello@livetheday.co.in
- 4H, 4th Floor, Sunpaul Blueberry, Infopark Expressway, Kakkanad, Kochi 682042
- Mon–Sat, 09:30–19:00 IST

If any of these change, they appear in `index.html` (header, plan section,
footer) and in `404.html`.

## Deploying

Push to `main`. The custom domain is `www.livetheday.co.in`; the apex redirects
via the A records in GoDaddy. The `CNAME` file must stay at the repo root.
