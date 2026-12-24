// The lists of a page's sections in the header and the mobile menu: scrolls to the section when it is on this page,
// opens it if it is a tab, and marks the section being read.
const headerHeight = () => document.querySelector('.site-header')?.offsetHeight ?? 0;

function goTo(hash) {
  const top = document.querySelector(hash).getBoundingClientRect().top + window.scrollY - headerHeight() - 20;
  window.scrollTo({ top, behavior: 'smooth' });
  setTimeout(() => document.querySelector(`.kt-tab-title[href="${hash}"]`)?.click(), 100);
  history.replaceState(null, '', window.location.pathname);
}

for (const menu of document.querySelectorAll('.dynamic-sub-menu')) {
  const links = [...menu.querySelectorAll('a')];
  for (const link of links) {
    link.addEventListener('click', (event) => {
      if (window.location.pathname !== link.pathname) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!document.querySelector(link.hash)) return;
      const close = document.querySelector('.menu-toggle-close');
      if (window.innerWidth < 768 && close && document.body.classList.contains('showing-popup-drawer-from-right')) {
        close.click();
        setTimeout(() => goTo(link.hash), 450);
      } else goTo(link.hash);
    }, true);
  }
  const here = links.filter((link) => link.pathname === window.location.pathname);
  if (!here.length) continue;
  window.addEventListener('scroll', () => {
    const at = window.scrollY + headerHeight() + 60;
    for (const link of here) {
      const section = document.querySelector(link.hash);
      if (section && at >= section.offsetTop && at < section.offsetTop + section.offsetHeight) {
        links.forEach((other) => other.classList.toggle('active', other === link));
      }
    }
  });
}
