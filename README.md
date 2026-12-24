# Energy Matrix website

The public website, https://www.energymatrix.com.au, as a stand-alone site. It replaces WordPress and looks the same. It is built with [Astro](https://astro.build): every page is plain HTML made at build time, except the spot market page, the enquiry form's address and a few small answers, which one Node server gives.

## Run it

Needs Node 22.12 or later.

```
npm install
npm run dev        # http://localhost:4321, reloads as you edit
npm run build      # makes dist/
npm start          # runs dist/, as the host does
npm test
```

No setting is needed to run it. Without the enquiry settings, the forms ask the visitor to email instead.

## Change something

| To change | Edit |
| --- | --- |
| The words on a page | `src/content/pages/<page>.html`. Its title, description and banner are in `<page>.json`. |
| The menu | `src/partials/header.html` (computer) and `src/partials/drawer.html` (phone) |
| The footer | `src/partials/footer.html` |
| The monthly spot market invitation | Put the PDF in `public/uploads/`, and add a line at the top of `src/data/invitations.js` |
| The News lists | `src/data/articles.js`. Each article is a page in `src/content/pages/` with a `section` of `News` or `Case Study`. |
| Pictures and PDFs | `public/uploads/`. Old `/wp-content/uploads/` addresses redirect there. |

The styles are the WordPress site's own, kept so nothing moves. `src/styles/base.css` is shared, `src/styles/pages/<page>.css` is one page's, and `src/styles/site.css` holds the few rules added here.

## Spot market figures

`/gas-spot-market/` shows the charts and tables. The server reads the figures when it starts and every 6 hours after that. It takes them from the best source it can reach:

1. **The WordPress page**, which holds everything: prices, volumes, forecasts and auctions. `SPOT_PAGE_URL` changes the address. An empty `SPOT_PAGE_URL=` turns this off.
2. **The market database**, for monthly prices only (`dbo.emg_spot_market_daily_price_history`). It uses the `NEM_SQL_*` settings of the National Energy Markets dashboard. It adds months the page does not have. If the page cannot be read, it also corrects older months.
3. **The files in `data/spot-market/`**, which are always there. `npm run spot:snapshot` rewrites them from the WordPress page.

A source with a missing or unreadable figure is refused whole, and the last good figures stay up. `/api/spot-market.json` gives the figures as data. Its `from` says which sources they came from and `failed` says which could not be read.

The National Energy Markets dashboard reads its volumes and auctions from this page, from the script variable `gasData`. This site keeps that variable in the same shape, so the dashboard needs no change.

### When WordPress is switched off

**Volumes, forecasts and auctions then have no automatic source.** The database holds prices only. Before the switch:

1. Decide where those figures will come from, for example new database tables.
2. Run `npm run spot:snapshot` and commit the files, so nothing already published is lost.
3. Set `SPOT_PAGE_URL=` (empty). The site also notices if the address leads back to itself, and will not read its own page.

Until there is a new source, add each month by hand to the files in `data/spot-market/` and deploy.

To keep WordPress as the place figures are entered, move it to another address and set `SPOT_PAGE_URL` to its spot market page there.

## Enquiry forms

`/contact/` and `/getintouch/` post to `/api/enquiry`. It checks the fields and hCaptcha, then emails the enquiry through Microsoft Graph. Nothing is stored. It needs all six settings under "Enquiry forms" in `.env.example`.

The spot market page's subscribe form still posts to Brandmail, as before.

## Put it online

One Node service:

- Build: `npm ci && npm run build`
- Run: `npm start`
- Health check: `/health`
- Settings: every one is in `.env.example`, with a comment. Mark the secrets as secret.

`SITE_LIVE=true` must be set **when building** the public site. Without it search engines are told to stay away and Google Tag Manager is off, which is what a test copy should do.

## Check it against WordPress

`npm run compare -- --base http://localhost:4321 --width 1440,768,390` photographs every page here and on the live site, and counts the pixels that differ. It needs Playwright with Chromium (`npm install --no-save playwright && npx playwright install chromium`), and is only useful while WordPress is still at the live address.
