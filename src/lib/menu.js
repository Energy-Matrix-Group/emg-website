// Marks the menu's link to the page being shown, which the styles make bold.
export function markCurrent(html, path) {
  const link = `<a href="${path}">`;
  return html.replace(/<li ([^>]*)class="([^"]*)">((?:<div class="drawer-nav-drop-wrap">)?)(<a href="[^"]*">)/g, (all, id, classes, wrap, a) => (
    a === link ? `<li ${id}class="${classes} current-menu-item current_page_item">${wrap}<a href="${path}" aria-current="page">` : all
  ));
}
