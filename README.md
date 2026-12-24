# Energy Matrix website

The public website, https://www.energymatrix.com.au, as a stand-alone site. It replaces WordPress, needs nothing from it, and looks the same. It is built with [Astro](https://astro.build): every page is plain HTML made at build time, except the spot market page, the enquiry form's address and a few small answers, which one Node server gives.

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
| The monthly spot market invitation | Put the PDF in `public/uploads/invitations/`. Its name must hold the month and year, as in `270101_January_2027_Invitation.pdf`. On GitHub: open the folder, **Add file**, **Upload files**. |
| The News lists | `src/data/articles.js`. Each article is a page in `src/content/pages/` with a `section` of `News` or `Case Study`. |
| Pictures and PDFs | `public/uploads/`. Old `/wp-content/uploads/` addresses redirect there. |

The styles are the WordPress site's own, kept so nothing moves. `src/styles/base.css` is shared, `src/styles/pages/<page>.css` is one page's, and `src/styles/site.css` holds the few rules added here.

## Spot market figures

The charts and tables on `/gas-spot-market/` are drawn from the files in `data/spot-market/`, which hold every month since July 2009. They are the record: nothing else needs to be running.

### Each month

Two forms on GitHub add a month. Open the **Actions** tab, choose the form on the left, then **Run workflow**. Choose the `main` branch.

| Form | When | What it asks for |
| --- | --- | --- |
| **Add spot market auction** | When the month's auction is settled | Bid and scheduled quantities and prices, and the backup price |
| **Add spot market trading** | When the month is finished | Highest, average and lowest price; total quantity; highest, average and lowest day |

Each figure is entered once and goes to every chart and table that shows it. The form refuses a figure that cannot be right, such as an average above the highest, or a skipped month, and says why. It saves by itself, and the website shows the month once it is deployed again. To correct a month, run the form again for that month with the right figures.

The same works on your own machine: `npm run spot:auction` and `npm run spot:trading` list the fields they take. Then commit the files.

### Prices from the market database

This is optional. With the four `NEM_SQL_*` settings, which are the National Energy Markets dashboard's, the site reads `dbo.emg_spot_market_daily_price_history` when it starts and every 6 hours after that. It adds the prices of any month newer than the files. A month already in the files stays as it was entered. That table holds no quantities or auctions.

### Who else reads them

The National Energy Markets dashboard reads quantities and auctions from this page, from the script variable `gasData`. This site keeps that variable in the shape it had on WordPress, so the dashboard needs no change. `/api/spot-market.json` gives the same figures as data.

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

## GitHub Pages

For now a copy is on GitHub Pages. Every push to `main` deploys it (`.github/workflows/pages.yml`), and so does a spot market form that saves on `main`. The repository's Settings, Pages, Source must be **GitHub Actions**.

Pages has no server, so on that copy:

- the enquiry forms cannot send, and ask the visitor to email instead
- the spot market page shows the figures from the last deployment, without prices from the database
- old `/wp-content/uploads/` links, `/api/spot-market.json` and `/health` do not work
- search engines are asked to stay away, and Google Tag Manager is off

`npm run build && npm run export:pages` makes the same copy in `dist/pages`.

## Switching WordPress off

1. Put this site online, with `SITE_LIVE=true` when it is built and the six enquiry settings filled in. Send a test enquiry from both forms.
2. Point www.energymatrix.com.au at it. Leave WordPress running, unseen, for a few days.
3. Take a full WordPress backup, files and database, and keep it. The media library holds about 50 files no page uses, which were not brought across.
4. Turn WordPress off. Then `scripts/compare-live.js`, its `compare` script and the `pixelmatch` and `pngjs` packages can be deleted.

Old `/wp-content/uploads/` links keep working for every file that was brought across.

## Check it against WordPress

`npm run compare -- --base http://localhost:4321 --width 1440,768,390` photographs every page here and on the live site, and counts the pixels that differ. It needs Playwright with Chromium (`npm install --no-save playwright && npx playwright install chromium`), and is only useful while WordPress is still at the live address.
