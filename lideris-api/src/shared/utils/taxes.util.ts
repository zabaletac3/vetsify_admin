import constants from 'src/constants';

/**
 * Breaks down the final price to get VAT amount and net price
 * @param finalPrice Price including VAT
 * @param vatPercentage VAT percentage (e.g., 19 for 19%)
 * @returns Object with netPrice and vatAmount
 * @throws Error if parameters are invalid
 */
export function breakdownTaxes(price: number) {
  if (price < 0) {
    throw new Error('Price cannot be negative');
  }

  const taxDecimal = Number(constants.TAX_RATE) / 100;
  const netPrice = price / (1 + taxDecimal);
  const taxAmount = price - netPrice;

  return {
    basePrice: roundToTwoDecimals(netPrice),
    taxAmount: roundToTwoDecimals(taxAmount),
  };
}

/**
 * Rounds a number to 2 decimal places (for monetary values)
 * @param value Number to round
 * @returns Number rounded to 2 decimal places
 */
function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}
