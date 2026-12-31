/** The big figure at the top of a page: thousands marked, and cents only when there are some. */
export function formatHeadline(amount: number, currency = '$', signed = false): string {
  const size = Math.abs(amount);
  const cents = Math.round(size * 100) % 100 !== 0;
  const digits = size.toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
  return `${signed ? (amount < 0 ? '-' : '+') : ''}${currency}${digits}`;
}
