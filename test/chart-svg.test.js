import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { chartSvg } from '../src/scripts/chart-svg.js';

const read = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8').trim();

// Each fixture is what the WordPress site was sent for a chart, and the file it answered (24 December 2026).
for (const name of ['dailypricebrhistory', 'forecastvsactualprice']) {
  test(`${name}: the same file WordPress made`, () => {
    assert.equal(chartSvg(JSON.parse(read(`${name}.json`))), read(`${name}.svg`));
  });
}

for (const name of ['monthlyvolumehistory', 'dailyvolumehistory']) {
  test(`${name}: the same file, without a dollar sign on the TJ figures`, () => {
    assert.equal(chartSvg(JSON.parse(read(`${name}.json`))), read(`${name}.svg`).replaceAll('>$', '>'));
  });
}

test('a gap in the figures breaks the line', () => {
  const svg = chartSvg({ title: 'T & T', labels: ['a', 'b', 'c'], y: { min: 0, max: 2, step: 1, label: 'TJ' }, series: [{ name: 'S', color: '#000', data: [1, null, 2] }] });
  assert.match(svg, /d="M 70 386 M 1174 128"/);
  assert.match(svg, /T &amp; T/);
});
