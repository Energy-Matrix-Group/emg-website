// What every page does in the browser. Each part looks for its own markup and does nothing on a page without it.
import './section-menu.js';
import './office-tabs.js';
import './counters.js';

// The footer's diamonds sit just above the copyright line, however tall that is.
const footer = document.querySelector('.site-footer');
const copyright = document.querySelector('.site-bottom-footer-wrap');
if (footer && copyright) {
  const place = () => footer.style.setProperty('--footer-bottom-height', `${copyright.offsetHeight}px`);
  place();
  window.addEventListener('resize', place);
}

// On small screens the footer menu is closed, and its first link opens it.
const footerMenu = document.getElementById('menu-footer-menu');
if (footerMenu && window.innerWidth <= 1024) {
  footerMenu.querySelector('li:first-child a').addEventListener('click', (event) => {
    event.preventDefault();
    footerMenu.classList.toggle('open');
  });
}

// The home page's three boxes open to show their link when pointed at. On a phone they are always open.
for (const box of document.querySelectorAll('.is-style-feature-infobox')) {
  const more = box.querySelector('.kt-blocks-info-box-learnmore-wrap');
  if (!more) continue;
  const pointerSized = () => window.innerWidth > 768;
  const show = (height, opacity) => Object.assign(more.style, { maxHeight: height, opacity });
  const reset = () => (pointerSized() ? show('0px', '0') : show('none', '1'));
  Object.assign(more.style, { overflow: 'hidden', transition: 'max-height 0.4s ease, opacity 0.3s ease' });
  reset();
  box.addEventListener('mouseenter', () => { if (pointerSized()) show(`${more.scrollHeight}px`, '1'); });
  box.addEventListener('mouseleave', () => { if (pointerSized()) show('0px', '0'); });
  window.addEventListener('resize', reset);
}

// A video that plays by itself stays still for someone who has asked for less movement.
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('video[autoplay]').forEach((video) => { video.autoplay = false; video.pause(); });
}
