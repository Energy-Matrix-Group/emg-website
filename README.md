# Energy Matrix website

The public website as plain files: HTML, CSS and JavaScript. Nothing is built or installed. What is on the `main` branch is the website.

## Hosting

GitHub Pages serves it: **Settings**, **Pages**, Source **Deploy from a branch**, Branch **main**, folder **/ (root)**. After that, every change saved to `main` is on the website within a few minutes. Everything in this repository is then public, this page included.

Links are written from each page's own place (`../about/`), so the site works at any address. Do not start one with a slash.

## Spot market figures

The charts and tables on the spot market page are drawn from two files. Both open in GitHub (press the pencil to edit) or in Excel. If you use Excel, save as CSV.

| When | Do this |
| --- | --- |
| A month's auction is settled | Add a line to the end of `data/auctions.csv` |
| A month is finished | Add a line to the end of `data/trading.csv` |

The first line of each file names the columns. Prices are $/GJ and quantities are TJ. Write the month as `2027-02`, and leave out dollar signs and the commas in thousands. Leave `forecast_price` and `forecast_qty` empty, as in `...,7.03,,`, unless the forecast you published is not the scheduled figure.

Each figure goes in once and reaches every chart and table. A line that cannot be read is left out, and the rest still shows. If a new month does not appear, look for a letter or an extra comma in its line.

## Spot market invitations

1. Put the PDF in `invitations/`. On GitHub: open the folder, **Add file**, **Upload files**.
2. Add a line to `data/invitations.csv`, for example `2027-01,invitations/270101_January_2027_Invitation.pdf`.

The newest month is the current invitation.

## Everything else

| To change | Edit |
| --- | --- |
| The words on a page | `<page>/index.html`. The home page is `index.html`. |
| The menu, footer or phone menu | The same lines in every page. Each page holds its own copy, so use find and replace across all of them. |
| News | Copy an article's folder, change its words, and add it to the list in `news/index.html`. |
| How things look | `css/base.css` for every page, `css/pages/` for one page, `css/site.css` last |
| Pictures and PDFs | `wp-content/uploads/`. The folder keeps its old name so links already sent out still work. |

## Check a change

`npm test` needs only Node 22. It reads every line of the figures and checks that every link and picture leads to a file. To see the site on your own machine, run `python3 -m http.server` here and open http://localhost:8000.

## Good to know

- **Enquiry forms.** GitHub Pages cannot send email, so the forms open the visitor's own email app with the enquiry written out. Sending it from the page needs a form service, or a server.
- **Search engines and Google Tag Manager.** Tag Manager runs only at www.energymatrix.com.au. At any other address the site asks search engines to leave it out (`js/live.js`).
- **An earlier version ran on a server** and could send enquiries itself. It is in the history, at commit `4d310ac`.
