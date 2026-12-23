export type Theme = 'dark' | 'light';
export type FuseOption = '1x16' | '3x16' | '3x32';
export type ChargingWindow = 'night' | 'flex' | 'any';
export type TariffType = 'fixed' | 'dynamic';
export type PriceArea = 'DK1' | 'DK2';
export type HomeType = 'villa' | 'rækkehus' | 'lejlighed';

export interface UserProfile {
  id: string;
  name: string;
  carModel: string;
  customModel: string;
  batteryKwh: number;
  consumptionKwhPer100Km: number;
  kmPerWeek: number;
  chargingWindow: ChargingWindow;
  tariffType: TariffType;
  fixedPriceDkkPerKwh: number;
  priceArea: PriceArea;
  homeType: HomeType;
  fuse: FuseOption;
  distanceToPanelM: number;
  solar: boolean;
  solarKwp: number;
  heatPump: boolean;
  electricKettle: boolean;
  stove: boolean;
  chargingCurrentA: number;
}

export interface AppData {
  profiles: UserProfile[];
  activeProfileId: string;
  compareProfileIds: string[];
  theme: Theme;
}

export interface Charger {
  id: string;
  name: string;
  priceDkk: number;
  maxPowerKw: number;
  maxCurrentA: number;
  basic: boolean;
  dynamicLoadManagement: boolean;
  solarSurplus: boolean;
  remoteControl: boolean;
  installationSimpleDkk: number;
  installationDemandingDkk: number;
  warrantyYears: number;
  futureProofScore: number;
  tagline: string;
}

export interface SupplyOption {
  id: FuseOption;
  label: string;
  shortLabel: string;
  phases: 1 | 3;
  fuseAmps: number;
  maxCurrentA: number;
  maxPowerKw: number;
}

export interface FuseCheck {
  existingLoadPerPhase: number;
  requestedCurrent: number;
  availableCurrent: number;
  loadManagementRequired: boolean;
  loadManagementCostDkk: number;
  message: string;
}

export interface SolutionCalculation {
  charger: Charger;
  supply: SupplyOption;
  fuseCheck: FuseCheck;
  actualPowerKw: number;
  nightlyChargeHours: number;
  fullBatteryHours: number;
  annualBatteryKwh: number;
  annualGridKwh: number;
  annualGridLossKwh: number;
  solarShare: number;
  gridPurchaseKwh: number;
  energyPriceDkkPerKwh: number;
  annualElectricityCostDkk: number;
  publicChargingCostDkk: number;
  annualSavingsVsPublicDkk: number;
  installationCostDkk: number;
  fiveYearEnergyCostDkk: number;
  tcoDkk: number;
  priceScore: number;
  smartScore: number;
  installationScore: number;
  futureProofScore: number;
  totalScore: number;
}

export interface Recommendation {
  best: SolutionCalculation;
  bestSmart: SolutionCalculation;
  cheapestBasic: SolutionCalculation;
  solutions: SolutionCalculation[];
  reasons: string[];
  cheapestSavingDkk: number;
}
