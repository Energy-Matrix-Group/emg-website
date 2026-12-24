// Opens the tab for the visitor's own state on a page with office tabs, and shows the nearest office. The state comes
// from ipinfo.io, which sees the visitor's internet address. Anywhere outside Australia, or no answer, gets the map
// and the first tab.
const TOKEN = 'a6cf74de25c0ce'; // A browser token: ipinfo.io expects it to be seen in the page.

const tabs = document.querySelector('.geo-tabs');
const sections = Object.fromEntries(['perth', 'melbourne', 'map'].map((name) => [name, document.querySelector(`.geo-${name}-section`)]));

function open(section, tab) {
  for (const [name, el] of Object.entries(sections)) if (el) el.style.display = name === section ? 'block' : 'none';
  const button = document.querySelector(`.geo-tabs .kt-tabs-wrap [data-tab="${tab}"]`);
  if (!button) return;
  const top = window.scrollY;
  button.click();
  history.replaceState(null, '', window.location.pathname);
  window.scrollTo({ top, behavior: 'instant' });
}

function openFor({ region = '', country = '' }) {
  const state = region.toLowerCase();
  if (country.toLowerCase() !== 'au') open('map', 1);
  else if (state.includes('western australia')) open('perth', 1);
  else if (state.includes('northern territory')) open('map', 3);
  else open('melbourne', 2);
}

if (tabs || Object.values(sections).some(Boolean)) {
  setTimeout(() => {
    fetch(`https://ipinfo.io/json?token=${TOKEN}`).then((r) => r.json()).then(openFor).catch(() => openFor({}));
  }, 100);
}
