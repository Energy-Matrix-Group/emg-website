// Google Tag Manager runs on the real website only. Any other copy, such as the one at github.io, asks search engines
// to leave it out, so it never competes with the real one.
if (window.location.hostname === 'www.energymatrix.com.au') {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-525JC6X7';
  document.head.append(script);
} else {
  document.querySelector('meta[name="robots"]').content = 'noindex, follow';
}
