// The Invitations tab on /gas-spot-market/, from data/invitations.csv: the newest month is the current invitation.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M14 2v6h6M9 15h6M9 11h6M9 19h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

// Newest first: [{ month: 'December, 2026', file, name }]. A line without a month like 2026-12 and a file is left out.
export function readInvitations(text) {
  return text.split(/\r?\n/).map((line) => /^(20\d{2})-(0[1-9]|1[0-2]),([^,]+?),*$/.exec(line.trim())).filter(Boolean)
    .sort((a, b) => `${b[1]}${b[2]}`.localeCompare(`${a[1]}${a[2]}`))
    .map(([, year, month, file]) => ({ month: `${MONTHS[Number(month) - 1]}, ${year}`, file: file.trim(), name: file.trim().split('/').at(-1) }));
}

const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const address = (file) => escape(new URL(`../${file.split('/').map(encodeURIComponent).join('/')}`, import.meta.url).href);

export function showInvitations(text) {
  const root = document.querySelector('[data-em-invitations]');
  const [current, ...previous] = readInvitations(text);
  if (!root || !current) return;
  root.innerHTML = `
  <section class="em-invitations__current" aria-labelledby="em-inv-1-current-heading">
    <h2 class="em-invitations__heading screen-reader-text" id="em-inv-1-current-heading">Current invitation</h2>
    <p class="em-invitations__intro">Download the current invitation for ${current.month}.</p>
    <div class="em-invitations__current-row">
      <a class="em-invitations__btn" href="${address(current.file)}" target="_blank" rel="noopener noreferrer">
        <span class="em-invitations__btn-icon" aria-hidden="true">
          ${ICON}
        </span>
        View / download
      </a>
      <span class="em-invitations__filename">${escape(current.name)}</span>
    </div>
  </section>
  <section class="em-invitations__previous" aria-labelledby="em-inv-1-prev-heading">
    <div class="em-invitations__previous-header">
      <h2 class="em-invitations__subheading" id="em-inv-1-prev-heading">Previous invitations</h2>
      <button type="button" class="em-invitations__toggle" aria-expanded="true" aria-controls="em-inv-1-list">Hide</button>
    </div>
    <div class="em-invitations__panel-outer is-expanded" id="em-inv-1-list" aria-hidden="false">
      <div class="em-invitations__panel-inner">
        <div class="em-invitations__list-wrap">
          <ul class="em-invitations__list">
            ${previous.map(({ file, name }) => `<li><a href="${address(file)}" target="_blank" rel="noopener noreferrer">${escape(name)}</a></li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  </section>`;
  const button = root.querySelector('.em-invitations__toggle');
  const panel = root.querySelector('.em-invitations__panel-outer');
  button.addEventListener('click', () => {
    const open = panel.classList.toggle('is-expanded');
    button.setAttribute('aria-expanded', String(open));
    panel.setAttribute('aria-hidden', String(!open));
    button.textContent = open ? 'Hide' : 'Show';
  });
}
