// The spot market invitations on /gas-spot-market/, newest first. The first is the current one. To add a month, put its
// PDF in public/uploads/invitations/. Its name must hold the month and year, as in 270101_January_2027_Invitation.pdf.
import { readdirSync } from 'node:fs';
import path from 'node:path';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Those from before the folder, at the addresses they were sent out with.
const earlier = [
  { month: 'December, 2026', file: '2026/11/261201_December_2026_Invitation.pdf' },
  { month: 'November, 2026', file: '2026/11/261101_-November_2026_-Invitation.pdf' },
  { month: 'October, 2026', file: '2026/09/260916-October-Invitation.pdf' },
  { month: 'September, 2026', file: '2026/08/260901_-September_2026_-Invitation.pdf' },
  { month: 'August, 2026', file: '2026/07/260801_August_2026_Invitation.pdf' },
  { month: 'July, 2026', file: '2026/06/260701_July_2026_Invitation.pdf' },
  { month: 'June, 2026', file: '2026/06/260601_June_2026_Invitation.pdf' },
  { month: 'May, 2026', file: '2026/05/260501_May_2026_Invitation.pdf' },
  { month: 'March, 2026', file: '2026/05/260301_Mar_2026_Invitation.pdf' },
  { month: 'February, 2026', file: '2026/05/260201_Feb_2026_Invitation.pdf' },
  { month: 'January, 2026', file: '2026/05/260101_Jan_2026_Invitation.pdf' },
];

// 'January 2027' in a file's name, or a short month, to { month: 'January, 2027', order }. Null when it holds neither.
export function monthInName(file) {
  const m = /(?<![a-z])(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[^a-z0-9]*(20\d{2})(?!\d)/i.exec(file);
  if (!m) return null;
  const at = MONTHS.findIndex((name) => name.toLowerCase().startsWith(m[1].toLowerCase()));
  return { month: `${MONTHS[at]}, ${m[2]}`, order: Number(m[2]) * 12 + at };
}

export function invitationsFrom(files) {
  const dated = files.filter((file) => /\.pdf$/i.test(file)).flatMap((file) => {
    const found = monthInName(file);
    if (!found) console.error(`Invitation ${file} is not shown: its name has no month and year.`);
    return found ? [{ ...found, file: `invitations/${file}` }] : [];
  });
  const added = new Set(dated.map((i) => i.month));
  return [...dated, ...earlier.filter((i) => !added.has(i.month)).map((i) => ({ ...i, order: monthInName(i.month).order }))]
    .sort((a, b) => b.order - a.order);
}

function filesInFolder() {
  try {
    return readdirSync(path.resolve('public/uploads/invitations'));
  } catch {
    return [];
  }
}

export const invitations = invitationsFrom(filesInFolder());
