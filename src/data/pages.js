// Every page of the site. Each has three files named after it: src/content/pages/<name>.json (address, title and
// description), src/content/pages/<name>.html (what is on it) and src/styles/pages/<name>.css (its own styles).
const facts = import.meta.glob('../content/pages/*.json', { eager: true, import: 'default' });
const bodies = import.meta.glob('../content/pages/*.html', { eager: true, query: '?raw', import: 'default' });
const styles = import.meta.glob('../styles/pages/*.css', { eager: true, query: '?url', import: 'default' });

export const pages = Object.entries(facts).map(([file, page]) => {
  const name = file.split('/').at(-1).replace('.json', '');
  return { name, ...page, body: bodies[`../content/pages/${name}.html`], styles: styles[`../styles/pages/${name}.css`] };
});

export function pageNamed(name) {
  const page = pages.find((p) => p.name === name);
  if (!page) throw new Error(`There is no page named "${name}" in src/content/pages.`);
  return page;
}
