// Draws a spot market chart as an SVG file for the "Download SVG" button. WordPress did this on its server; the layout
// here is the same (test/chart-svg.test.js compares the two). One thing differs: WordPress wrote a "$" in front of the
// TJ figures on the volume charts, and this does not.
const WIDTH = 1200;
const HEIGHT = 720;
const LEFT = 70;
const TOP = 128;
const BOTTOM = 644;
const MAX_X_LABELS = 10;

const round2 = (n) => String(Math.round(n * 100) / 100);
const escapeXml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const isMoney = (label) => String(label).includes('$');

// The charts with one scale give `y`, and the forecast chart gives `axes.left` and `axes.right`.
function readAxes(payload) {
  if (payload.axes) return payload.axes;
  const { y } = payload;
  return { left: { ...y, prefix: isMoney(y.label) ? '$' : '', decimals: 2 }, right: null };
}

function linePath(data, xAt, yAt) {
  let path = '';
  let drawing = false;
  data.forEach((value, i) => {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
      drawing = false;
      return;
    }
    path += `${path ? ' ' : ''}${drawing ? 'L' : 'M'} ${round2(xAt(i))} ${round2(yAt(Number(value)))}`;
    drawing = true;
  });
  return path;
}

export function chartSvg(payload) {
  const { title, labels, series } = payload;
  const { left, right } = readAxes(payload);
  const rightEdge = right ? WIDTH - 70 : WIDTH - 26;
  const xAt = (i) => LEFT + (labels.length > 1 ? (i * (rightEdge - LEFT)) / (labels.length - 1) : 0);
  const yOn = (axis) => (v) => BOTTOM - ((v - axis.min) / (axis.max - axis.min || 1)) * (BOTTOM - TOP);
  const tickText = (axis, share) => `${axis.prefix}${(axis.max - share * (axis.max - axis.min)).toFixed(axis.decimals)}`;
  const middle = (TOP + BOTTOM) / 2;

  const out = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">`,
    '<defs><style><![CDATA[',
    'text{font-family:Arial,Helvetica,sans-serif;fill:#111;}',
    '.title{font-size:26px;font-weight:700;}',
    '.axis{font-size:12px;fill:#3a3f45;}',
    '.grid{stroke:#e6e9ee;stroke-width:1;shape-rendering:crispEdges;}',
    '.axisline{stroke:#c9ced6;stroke-width:1;shape-rendering:crispEdges;}',
    ']]></style></defs>',
    `<rect x="0" y="0" width="${WIDTH}" height="${HEIGHT}" fill="#ffffff" />`,
    `<text x="${LEFT}" y="70" class="title">${escapeXml(title)}</text>`,
    `<text x="18" y="${middle}" class="axis" transform="rotate(-90 18 ${middle})" text-anchor="middle">${escapeXml(left.label)}</text>`,
  ];
  if (right) out.push(`<text x="${WIDTH - 18}" y="${middle}" class="axis" transform="rotate(-90 ${WIDTH - 18} ${middle})" text-anchor="middle">${escapeXml(right.label)}</text>`);

  const rows = Math.max(2, Math.round((left.max - left.min) / (left.step || 1)));
  for (let i = 0; i <= rows; i += 1) {
    const y = TOP + (i * (BOTTOM - TOP)) / rows;
    out.push(`<line class="grid" x1="${LEFT}" y1="${round2(y)}" x2="${rightEdge}" y2="${round2(y)}" />`);
    out.push(`<text class="axis" x="${LEFT - 10}" y="${round2(y + 4)}" text-anchor="end">${escapeXml(tickText(left, i / rows))}</text>`);
    if (right) out.push(`<text class="axis" x="${rightEdge + 10}" y="${round2(y + 4)}" text-anchor="start">${escapeXml(tickText(right, i / rows))}</text>`);
  }

  const columns = Math.min(MAX_X_LABELS, labels.length);
  for (let i = 0; i < columns; i += 1) {
    const index = columns > 1 ? Math.round((i * (labels.length - 1)) / (columns - 1)) : 0;
    const x = round2(xAt(index));
    out.push(`<line class="grid" x1="${x}" y1="${TOP}" x2="${x}" y2="${BOTTOM}" />`);
    out.push(`<text class="axis" x="${x}" y="${BOTTOM + 22}" text-anchor="middle">${escapeXml(labels[index])}</text>`);
  }
  out.push(`<line class="axisline" x1="${LEFT}" y1="${TOP}" x2="${LEFT}" y2="${BOTTOM}" />`);
  out.push(`<line class="axisline" x1="${LEFT}" y1="${BOTTOM}" x2="${rightEdge}" y2="${BOTTOM}" />`);

  // The legend, centred under the plot. Its text is not measured: 7 pixels a character is close enough at 12px.
  const itemWidth = (s) => 18 + 7 * s.name.length;
  const legendWidth = series.reduce((sum, s) => sum + itemWidth(s), 0) + 18 * (series.length - 1);
  let x = Math.floor((LEFT + rightEdge) / 2 - legendWidth / 2);
  for (const s of series) {
    out.push(`<rect x="${x}" y="678" width="10" height="10" rx="5" ry="5" fill="${escapeXml(s.color)}" />`);
    out.push(`<text x="${x + 18}" y="687" class="axis">${escapeXml(s.name)}</text>`);
    x += itemWidth(s) + 18;
  }

  for (const s of series) {
    const path = linePath(s.data, xAt, yOn(s.axis === 'right' && right ? right : left));
    if (path) out.push(`<path d="${path}" fill="none" stroke="${escapeXml(s.color)}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`);
  }
  out.push('</svg>');
  return out.join('\n');
}
