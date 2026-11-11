# Muhajirin and Ansar website (VitePress + Google Sheets)

## One-time setup (developer or helper)

1. Install Node.js 18 or newer, then run `npm install`.
2. Try it with the built-in sample families: `npm run dev`, then open the address it prints.
3. Upload `Families-Template.xlsx` to Google Sheets (File > Import > Upload). Delete the sample rows when ready.
4. In Google Sheets: File > Share > Publish to web. For EACH tab (Families, Members, Lists, Settings) choose the tab, choose "Comma-separated values (.csv)", click Publish, and copy the link.
5. Copy `.env.example` to `.env` and paste the four links. Run `npm run dev` again: your own data now appears.
6. Hosting (free): push to GitHub, connect the repo to Netlify or Cloudflare Pages. Build command `npm run build`, output folder `docs/.vitepress/dist`. Add the same four links as environment variables (same names as in `.env`).
7. In the host, create a Build Hook. In the Google Sheet open Extensions > Apps Script, paste `apps-script.gs`, put the hook URL in it, save, reload the sheet. A "Website" menu appears.
8. Optional safety net: ask the host to rebuild every few hours (Netlify scheduled builds, or a free cron service calling the build hook).

## What volunteers do

Edit the sheet, wait a few minutes (Google refreshes published sheets slowly), then Website > Update website now. See the "Start here" tab in the sheet.

## Where things are

- `scripts/prepare.ts` reads and checks the sheet, downloads photos, saves `data/site.json`. Rows missing required fields are skipped and listed in the build log. If Google is unreachable, the last saved data is used.
- `scripts/contact.ts` cleans phone numbers and makes WhatsApp / call links.
- `docs/families/[slug].md` + `[slug].paths.ts` make one page per family (`docs/ar/...` for Arabic).
- `docs/.vitepress/theme/i18n.ts` holds every interface word in English and Arabic.
- `docs/.vitepress/theme/style.css` holds sizes and colours.
- `docs/*.md` and `docs/ar/*.md` are the Home, About and FAQ pages. Search for "(Write here" / "(Explain" to fill in your real text.

## Photos and videos\n\n- Photo: paste a Google Drive share link (set to "Anyone with the link") in `photo_url`, set `photo_consent` to Yes, add `photo_alt_en`/`photo_alt_ar`.\n- Video: paste any YouTube link in `video_url`. It plays on the family page (privacy-friendly youtube-nocookie player).\n- The flag in the background is in `Layout.vue` (shape) and `style.css` (`--flag-o` is its opacity).\n\n## Privacy switches

- Sheet tab `Settings` > `show_contact_buttons` = No removes every contact button and keeps numbers out of the website data.
- Remember: "Publish to web" makes the whole Families tab downloadable by anyone with the link, including the number columns.
