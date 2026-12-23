import chargerData from './chargers.json';
import type { Charger, PriceArea, UserProfile } from '../types';

export const mockChargers = chargerData as Charger[];

export const carModels = [
  { name: 'Tesla Model 3', batteryKwh: 60, consumptionKwhPer100Km: 15.5 },
  { name: 'Volkswagen ID.4', batteryKwh: 77, consumptionKwhPer100Km: 17.2 },
  { name: 'Hyundai Kona Electric', batteryKwh: 64, consumptionKwhPer100Km: 16.4 },
  { name: 'BMW i4', batteryKwh: 84, consumptionKwhPer100Km: 18.1 },
  { name: 'Nissan Leaf', batteryKwh: 40, consumptionKwhPer100Km: 17.5 },
  { name: 'Andet', batteryKwh: 60, consumptionKwhPer100Km: 18 },
] as const;

export const publicTariffs = [
  { provider: 'Clever', priceDkkPerKwh: 4.8 },
  { provider: 'E.ON Drive', priceDkkPerKwh: 4.6 },
  { provider: 'Spirii', priceDkkPerKwh: 4.4 },
] as const;

export const publicBenchmarkPriceDkkPerKwh = 4.6;

export const spotPriceProfiles: Record<PriceArea, number[]> = {
  DK1: [1.4, 1.2, 1.1, 1.0, 1.1, 1.4, 2.0, 2.8, 3.2, 3.0, 2.7, 2.4, 2.2, 2.1, 2.3, 2.6, 3.1, 3.8, 4.2, 3.9, 3.1, 2.4, 1.9, 1.6],
  DK2: [1.5, 1.3, 1.2, 1.1, 1.2, 1.5, 2.1, 2.9, 3.3, 3.1, 2.8, 2.5, 2.3, 2.2, 2.4, 2.7, 3.2, 3.9, 4.3, 4.0, 3.2, 2.5, 2.0, 1.7],
};

export const calculationAssumptions = {
  weeksPerYear: 52,
  chargerEfficiency: 0.94,
  solarYieldKwhPerKwp: 800,
  solarSurplusShare: 0.3,
  heatPumpLoadA: 5,
  electricKettleLoadA: 2,
  stoveLoadA: 3,
  otherAppliancesLoadA: 2,
  loadManagementCostDkk: 3500,
  loadManagementCostMinDkk: 2000,
  loadManagementCostMaxDkk: 5000,
  simpleInstallationMaxDistanceM: 15,
} as const;

export const defaultProfile: UserProfile = {
  id: 'demo-profil',
  name: 'Min elbil',
  carModel: 'Tesla Model 3',
  customModel: '',
  batteryKwh: 60,
  consumptionKwhPer100Km: 15.5,
  kmPerWeek: 250,
  chargingWindow: 'night',
  tariffType: 'dynamic',
  fixedPriceDkkPerKwh: 2.2,
  priceArea: 'DK1',
  homeType: 'villa',
  fuse: '3x16',
  distanceToPanelM: 12,
  solar: true,
  solarKwp: 6,
  heatPump: true,
  electricKettle: true,
  stove: true,
  chargingCurrentA: 16,
};

export const pricingDisclaimer =
  'Laderpriser og beregninger er orienterende. Elpriser hentes fra elpriser.org, når API’et er tilgængeligt; ellers bruges fiktive testdata. Kontrollér aktuelle tariffer og installationsforhold, før du træffer en beslutning.';
