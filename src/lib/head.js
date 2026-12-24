// The parts of a page's <head> that describe it to search engines and link previews.
import { SITE_NAME, SITE_URL } from '../data/site.js';

export const absolute = (path) => new URL(path, SITE_URL).href;

// schema.org data: the page, its breadcrumb and EMG, and the article itself on a news page.
export function schemaFor(page) {
  const organisation = { '@id': `${SITE_URL}/#organization` };
  const website = { '@id': `${SITE_URL}/#website` };
  const graph = [];
  const url = absolute(page.path);
  const image = page.image && { '@type': 'ImageObject', '@id': `${url}#primaryimage`, url: absolute(page.image.url), contentUrl: absolute(page.image.url), width: page.image.width, height: page.image.height };
  if (page.article) {
    graph.push({
      '@type': 'Article',
      '@id': `${url}#article`,
      isPartOf: { '@id': url },
      author: organisation,
      headline: page.article.headline,
      datePublished: page.published,
      dateModified: page.modified,
      mainEntityOfPage: { '@id': url },
      publisher: organisation,
      ...(image && { image: { '@id': image['@id'] } }),
      articleSection: [page.article.section],
      inLanguage: 'en-AU',
    });
  }
  if (page.published) {
    graph.push({
      '@type': 'WebPage',
      '@id': url,
      url,
      name: page.title,
      isPartOf: website,
      ...(page.name === 'home' && { about: organisation }),
      ...(image && { primaryImageOfPage: { '@id': image['@id'] } }),
      datePublished: page.published,
      dateModified: page.modified,
      description: page.description,
      breadcrumb: { '@id': `${url}#breadcrumb` },
      inLanguage: 'en-AU',
    });
    if (image) graph.push(image);
    const home = { '@type': 'ListItem', position: 1, name: 'Home' };
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: page.name === 'home' ? [home] : [{ ...home, item: `${SITE_URL}/` }, { '@type': 'ListItem', position: 2, name: page.breadcrumb }],
    });
  }
  const logo = { '@id': `${SITE_URL}/#/schema/logo/image/` };
  graph.push(
    { '@type': 'WebSite', ...website, url: `${SITE_URL}/`, name: SITE_NAME, publisher: organisation, inLanguage: 'en-AU' },
    { '@type': 'Organization', ...organisation, name: SITE_NAME, url: `${SITE_URL}/`, logo: { '@type': 'ImageObject', ...logo, url: absolute('/uploads/2026/03/logo-1.svg'), contentUrl: absolute('/uploads/2026/03/logo-1.svg'), width: 245, height: 93, caption: SITE_NAME }, image: logo },
  );
  return { '@context': 'https://schema.org', '@graph': graph };
}

// JSON that is safe inside a <script>: no "</script>" can end it early.
export const scriptJson = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');
