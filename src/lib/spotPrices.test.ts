import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadSpotPrices, parseSpotPriceResponse } from './spotPrices';

const hourlyEntries = Array.from({ length: 24 }, (_, hour) => ({ hour, price: hour + 0.5 }));
const hourlyPrices = hourlyEntries.map((entry) => entry.price);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('elpriser.org response parsing', () => {
  it('mapper 24 timepriser fra en actual-dag', () => {
    const result = parseSpotPriceResponse({ days: [{ type: 'actual', prices: hourlyEntries }] });
    expect(result).toEqual({ prices: hourlyPrices, isForecast: false });
  });

  it('marker at en forecast-dag er en prognose', () => {
    const result = parseSpotPriceResponse({ days: [{ type: 'forecast', prices: hourlyEntries }] });
    expect(result?.isForecast).toBe(true);
  });

  it('foretrækker actual-dagen frem for forecast-dagen', () => {
    const result = parseSpotPriceResponse({
      days: [
        { type: 'forecast', prices: hourlyEntries.map((entry) => ({ ...entry, price: 99 })) },
        { type: 'actual', prices: hourlyEntries },
      ],
    });
    expect(result?.prices).toEqual(hourlyPrices);
    expect(result?.isForecast).toBe(false);
  });

  it('understøtter den eksisterende proxy-kontrakt', () => {
    expect(parseSpotPriceResponse({ prices: hourlyPrices })).toEqual({ prices: hourlyPrices, isForecast: false });
  });

  it('afviser datasæt med manglende timer', () => {
    expect(parseSpotPriceResponse({ days: [{ type: 'actual', prices: hourlyEntries.slice(1) }] })).toBeNull();
  });

  it('henter live-data fra elpriser.org som standard', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ days: [{ type: 'actual', prices: hourlyEntries }] }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const result = await loadSpotPrices('DK1');
    expect(result.source).toBe('elpriser');
    expect(result.isFallback).toBe(false);
    expect(result.prices).toEqual(hourlyPrices);
    expect(fetchMock.mock.calls[0][0]).toBe('https://elpriser.org/api/forecast?area=DK1&mode=inkl_alt');
  });

  it('falder tilbage til mockdata ved netværksfejl', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const result = await loadSpotPrices('DK2');
    expect(result.isFallback).toBe(true);
    expect(result.source).toBe('mock');
    expect(result.prices).toHaveLength(24);
  });
});
