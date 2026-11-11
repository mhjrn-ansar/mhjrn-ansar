// Google Sheet: Extensions > Apps Script > paste this > Save > reload the sheet.
// A "Website" menu appears. Paste your Netlify (or Cloudflare) build hook URL below.
const BUILD_HOOK = 'PASTE_BUILD_HOOK_URL_HERE';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Website').addItem('Update website now', 'updateWebsite').addToUi();
}

function updateWebsite() {
  const res = UrlFetchApp.fetch(BUILD_HOOK, { method: 'post', muteHttpExceptions: true });
  const ok = res.getResponseCode() < 300;
  SpreadsheetApp.getUi().alert(ok
    ? 'Done! The website will refresh in about 2 to 5 minutes.'
    : 'Something went wrong. Please tell the website team. (code ' + res.getResponseCode() + ')');
}
