import test from 'node:test';
import assert from 'node:assert/strict';
import { invitationsFrom, monthInName } from '../src/data/invitations.js';

test('the month comes from the file name', () => {
  assert.equal(monthInName('270101_January_2027_Invitation.pdf').month, 'January, 2027');
  assert.equal(monthInName('270201_Feb_2027_Invitation.pdf').month, 'February, 2027');
  assert.equal(monthInName('Invitation May 2027 (final).pdf').month, 'May, 2027');
  assert.equal(monthInName('270101-Invitation.pdf'), null);
});

test('a new invitation becomes the current one, and one already listed is replaced', () => {
  const list = invitationsFrom(['270101_January_2027_Invitation.pdf', 'New December 2026.pdf', '.gitkeep']);
  assert.deepEqual(list.slice(0, 3).map((i) => [i.month, i.file]), [
    ['January, 2027', 'invitations/270101_January_2027_Invitation.pdf'],
    ['December, 2026', 'invitations/New December 2026.pdf'],
    ['November, 2026', '2026/11/261101_-November_2026_-Invitation.pdf'],
  ]);
  assert.deepEqual(invitationsFrom([]).map((i) => i.month).slice(0, 1), ['December, 2026']);
});
