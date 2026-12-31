import { expect, it } from 'vitest';
import { formatCurrency, formatProfit } from './format';

it('marks thousands and keeps two decimals', () => {
  expect(formatCurrency(13102.5)).toBe('$13,102.50');
  expect(formatCurrency(-60, '€')).toBe('€60.00');
  expect(formatProfit(1250.5)).toBe('+$1,250.50');
  expect(formatProfit(-1000000)).toBe('-$1,000,000.00');
  expect(formatProfit(0)).toBe('+$0.00');
});
