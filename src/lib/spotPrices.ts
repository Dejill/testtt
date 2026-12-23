import { getSpotPrices } from './calculations';
import type { PriceArea } from '../types';

export interface SpotPriceResult {
  prices: number[];
  isFallback: boolean;
}

export async function loadSpotPrices(area: PriceArea): Promise<SpotPriceResult> {
  const fallback = getSpotPrices(area);
  const endpoint = import.meta.env.VITE_SPOT_PRICE_API_URL as string | undefined;
  if (!endpoint) return { prices: fallback, isFallback: true };

  try {
    const response = await fetch(`${endpoint}?area=${area}`);
    if (!response.ok) throw new Error(`Spotpris-API svarede ${response.status}`);
    const data = await response.json() as { prices?: number[] };
    if (!Array.isArray(data.prices) || data.prices.length !== 24 || data.prices.some((price) => typeof price !== 'number')) {
      throw new Error('Spotpris-API returnerede et ugyldigt format');
    }
    return { prices: data.prices, isFallback: false };
  } catch {
    return { prices: fallback, isFallback: true };
  }
}
