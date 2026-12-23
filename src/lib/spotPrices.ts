import { getSpotPrices } from './calculations';
import type { PriceArea } from '../types';

export type SpotPriceSource = 'elpriser' | 'proxy' | 'mock';

export interface SpotPriceResult {
  prices: number[];
  isFallback: boolean;
  source: SpotPriceSource;
  isForecast: boolean;
}

interface ParsedSpotPrices {
  prices: number[];
  isForecast: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parseDirectPrices(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length !== 24) return null;
  if (!value.every((price): price is number => typeof price === 'number' && Number.isFinite(price))) return null;
  return [...value];
}

export function parseSpotPriceResponse(value: unknown): ParsedSpotPrices | null {
  if (!isRecord(value)) return null;
  const directPrices = parseDirectPrices(value.prices);
  if (directPrices) return { prices: directPrices, isForecast: false };
  if (!Array.isArray(value.days)) return null;

  const days = value.days.filter(isRecord).sort((a, b) => Number(b.type === 'actual') - Number(a.type === 'actual'));
  for (const day of days) {
    if (!Array.isArray(day.prices)) continue;
    const prices = Array<number>(24).fill(Number.NaN);
    for (const entry of day.prices) {
      if (!isRecord(entry)) continue;
      if (typeof entry.hour !== 'number' || !Number.isInteger(entry.hour) || entry.hour < 0 || entry.hour > 23) continue;
      if (typeof entry.price !== 'number' || !Number.isFinite(entry.price)) continue;
      prices[entry.hour] = entry.price;
    }
    if (prices.every((price) => Number.isFinite(price))) {
      return { prices, isForecast: day.type === 'forecast' };
    }
  }
  return null;
}

function fallbackResult(area: PriceArea): SpotPriceResult {
  return { prices: getSpotPrices(area), isFallback: true, source: 'mock', isForecast: false };
}

export async function loadSpotPrices(area: PriceArea): Promise<SpotPriceResult> {
  const configuredEndpoint = import.meta.env.VITE_SPOT_PRICE_API_URL as string | undefined;
  const endpoint = configuredEndpoint
    ? `${configuredEndpoint}${configuredEndpoint.includes('?') ? '&' : '?'}area=${area}`
    : `https://elpriser.org/api/forecast?area=${area}&mode=inkl_alt`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Elpris-API svarede ${response.status}`);
    const parsed = parseSpotPriceResponse(await response.json());
    if (!parsed) throw new Error('Elpris-API returnerede et ugyldigt format');
    return {
      ...parsed,
      isFallback: false,
      source: configuredEndpoint ? 'proxy' : 'elpriser',
    };
  } catch {
    return fallbackResult(area);
  } finally {
    clearTimeout(timeout);
  }
}
