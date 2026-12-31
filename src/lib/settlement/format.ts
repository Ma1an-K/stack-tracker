/** Money as the app writes it: thousands marked, always two decimals so columns line up. */
function digits(amount: number): string {
  return Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatCurrency(amount: number, currency: string = '$'): string {
  return `${currency}${digits(amount)}`;
}

export function formatProfit(amount: number, currency: string = '$'): string {
  const prefix = amount >= 0 ? '+' : '-';
  return `${prefix}${currency}${digits(amount)}`;
}
