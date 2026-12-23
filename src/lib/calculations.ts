import {
  calculationAssumptions,
  mockChargers,
  publicBenchmarkPriceDkkPerKwh,
  spotPriceProfiles,
} from '../data/mockData';
import type {
  Charger,
  FuseCheck,
  PriceArea,
  Recommendation,
  SolutionCalculation,
  SupplyOption,
  UserProfile,
} from '../types';

export const supplyOptions: SupplyOption[] = [
  { id: '1x16', label: '1-faset 16A', shortLabel: '1×16A', phases: 1, fuseAmps: 16, maxCurrentA: 16, maxPowerKw: 3.7 },
  { id: '3x16', label: '3-faset 16A', shortLabel: '3×16A', phases: 3, fuseAmps: 16, maxCurrentA: 16, maxPowerKw: 11 },
  { id: '3x32', label: '3-faset 32A', shortLabel: '3×32A', phases: 3, fuseAmps: 32, maxCurrentA: 32, maxPowerKw: 22 },
];

export const nightHours = [23, 0, 1, 2, 3, 4, 5, 6];
export const flexHours = [9, 10, 11, 12, 13, 14, 15, 16];
const allHours = Array.from({ length: 24 }, (_, index) => index);

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));
const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

export function getSupplyOption(id: UserProfile['fuse']): SupplyOption {
  return supplyOptions.find((option) => option.id === id) ?? supplyOptions[1];
}

export function getChargingHours(profile: UserProfile): number[] {
  if (profile.chargingWindow === 'night') return nightHours;
  if (profile.chargingWindow === 'flex') return flexHours;
  return allHours;
}

export function getSpotPrices(area: PriceArea): number[] {
  return spotPriceProfiles[area];
}

export function getCheapestHours(prices: number[], count: number, allowedHours: number[] = allHours): number[] {
  const maxCount = Math.min(Math.max(1, count), allowedHours.length, 24);
  return [...allowedHours]
    .sort((a, b) => prices[a] - prices[b] || a - b)
    .slice(0, maxCount)
    .sort((a, b) => a - b);
}

export function getExistingLoadPerPhase(profile: UserProfile): number {
  const baseLoad = profile.homeType === 'villa' ? 6 : profile.homeType === 'rækkehus' ? 5 : 4;
  const heatPumpLoad = profile.heatPump ? calculationAssumptions.heatPumpLoadA : 0;
  const electricKettleLoad = profile.electricKettle ? calculationAssumptions.electricKettleLoadA : 0;
  const stoveLoad = profile.stove ? calculationAssumptions.stoveLoadA : 0;
  const otherAppliances = calculationAssumptions.otherAppliancesLoadA;
  return baseLoad + heatPumpLoad + electricKettleLoad + stoveLoad + otherAppliances;
}

export function checkFuseCapacity(profile: UserProfile, charger: Charger, supply: SupplyOption): FuseCheck {
  const existingLoadPerPhase = getExistingLoadPerPhase(profile);
  const requestedCurrent = Math.min(profile.chargingCurrentA, charger.maxCurrentA, supply.maxCurrentA);
  const availableCurrent = Math.max(0, supply.fuseAmps - existingLoadPerPhase);
  const loadManagementRequired = requestedCurrent > availableCurrent + 0.01;
  const loadManagementCostDkk = loadManagementRequired ? calculationAssumptions.loadManagementCostDkk : 0;
  const message = loadManagementRequired
    ? `Den valgte ladestrøm er ${requestedCurrent} A, men der er kun ${availableCurrent.toFixed(1)} A ledigt på værste fase efter eksisterende belastning. Belastningsstyring er derfor nødvendig for at undgå at sikringen springer.`
    : `Der er ${availableCurrent.toFixed(1)} A ledigt på værste fase, og den valgte ladestrøm kan holdes inden for sikringens kapacitet.`;

  return {
    existingLoadPerPhase,
    requestedCurrent,
    availableCurrent,
    loadManagementRequired,
    loadManagementCostDkk,
    message,
  };
}

function getActualPowerKw(charger: Charger, supply: SupplyOption, requestedCurrent: number): number {
  const voltagePower = supply.phases === 1
    ? (230 * requestedCurrent) / 1000
    : (Math.sqrt(3) * 400 * requestedCurrent) / 1000;
  return Math.max(0.1, Math.min(charger.maxPowerKw, supply.maxPowerKw, voltagePower));
}

function getSmartScore(charger: Charger): number {
  return Math.min(100,
    (charger.dynamicLoadManagement ? 30 : 0) +
    (charger.solarSurplus ? 20 : 0) +
    (charger.remoteControl ? 15 : 0) +
    (charger.maxPowerKw >= 11 ? 15 : 0) +
    (charger.warrantyYears >= 5 ? 20 : 0),
  );
}

export function calculateSolution(
  profile: UserProfile,
  charger: Charger,
  supply: SupplyOption = getSupplyOption(profile.fuse),
  prices: number[] = getSpotPrices(profile.priceArea),
): SolutionCalculation {
  const annualBatteryKwh = (profile.kmPerWeek * calculationAssumptions.weeksPerYear * profile.consumptionKwhPer100Km) / 100;
  const weeklyBatteryKwh = annualBatteryKwh / calculationAssumptions.weeksPerYear;
  const fuseCheck = checkFuseCapacity(profile, charger, supply);
  const actualPowerKw = getActualPowerKw(charger, supply, fuseCheck.requestedCurrent);
  const nightlyChargeHours = weeklyBatteryKwh / actualPowerKw;
  const fullBatteryHours = profile.batteryKwh / actualPowerKw;
  const annualGridKwh = annualBatteryKwh / calculationAssumptions.chargerEfficiency;
  const annualGridLossKwh = annualGridKwh - annualBatteryKwh;
  const solarPotential = profile.solar && annualBatteryKwh > 0
    ? Math.min(0.85, (profile.solarKwp * calculationAssumptions.solarYieldKwhPerKwp * calculationAssumptions.solarSurplusShare) / annualBatteryKwh)
    : 0;
  const solarShare = solarPotential;
  const gridPurchaseKwh = annualGridKwh * (1 - solarShare);
  const selectedHours = getChargingHours(profile);
  const allowedDynamicHours = profile.chargingWindow === 'night' ? nightHours : allHours;
  const requiredHours = Math.max(1, Math.ceil(weeklyBatteryKwh / actualPowerKw));
  const cheapestHours = getCheapestHours(prices, requiredHours, allowedDynamicHours);
  const optimizedPrice = average(cheapestHours.map((hour) => prices[hour]));
  const selectedPrice = average(selectedHours.map((hour) => prices[hour]));
  const marketPrice = average(prices);
  const usesDynamicStrategy = profile.tariffType === 'dynamic' && charger.dynamicLoadManagement;
  const energyPriceDkkPerKwh = profile.tariffType === 'fixed'
    ? profile.fixedPriceDkkPerKwh
    : usesDynamicStrategy
      ? optimizedPrice
      : selectedPrice || marketPrice;
  const annualElectricityCostDkk = gridPurchaseKwh * energyPriceDkkPerKwh;
  const publicChargingCostDkk = annualGridKwh * publicBenchmarkPriceDkkPerKwh;
  const annualSavingsVsPublicDkk = publicChargingCostDkk - annualElectricityCostDkk;
  const installationCostDkk = profile.distanceToPanelM <= calculationAssumptions.simpleInstallationMaxDistanceM
    ? charger.installationSimpleDkk
    : charger.installationDemandingDkk;
  const fiveYearEnergyCostDkk = annualElectricityCostDkk * 5;
  const tcoDkk = charger.priceDkk + installationCostDkk + fuseCheck.loadManagementCostDkk + fiveYearEnergyCostDkk;
  const smartScore = getSmartScore(charger);
  const installationScore = clamp(
    (profile.distanceToPanelM <= calculationAssumptions.simpleInstallationMaxDistanceM ? 100 : 65) -
      (fuseCheck.loadManagementRequired ? 20 : 0),
  );
  const futureProofScore = charger.futureProofScore * 20;

  return {
    charger,
    supply,
    fuseCheck,
    actualPowerKw,
    nightlyChargeHours,
    fullBatteryHours,
    annualBatteryKwh,
    annualGridKwh,
    annualGridLossKwh,
    solarShare,
    gridPurchaseKwh,
    energyPriceDkkPerKwh,
    annualElectricityCostDkk,
    publicChargingCostDkk,
    annualSavingsVsPublicDkk,
    installationCostDkk,
    fiveYearEnergyCostDkk,
    tcoDkk,
    priceScore: 0,
    smartScore,
    installationScore,
    futureProofScore,
    totalScore: 0,
  };
}

export function calculateSolutions(
  profile: UserProfile,
  chargers: Charger[] = mockChargers,
  supply: SupplyOption = getSupplyOption(profile.fuse),
  prices: number[] = getSpotPrices(profile.priceArea),
): SolutionCalculation[] {
  const solutions = chargers.map((charger) => calculateSolution(profile, charger, supply, prices));
  const minTco = Math.min(...solutions.map((solution) => solution.tcoDkk));
  const maxTco = Math.max(...solutions.map((solution) => solution.tcoDkk));

  return solutions
    .map((solution) => {
      const priceScore = maxTco === minTco ? 100 : 100 - ((solution.tcoDkk - minTco) / (maxTco - minTco)) * 70;
      const totalScore = priceScore * 0.4 + solution.smartScore * 0.3 + solution.installationScore * 0.15 + solution.futureProofScore * 0.15;
      return { ...solution, priceScore, totalScore };
    })
    .sort((a, b) => b.totalScore - a.totalScore || a.tcoDkk - b.tcoDkk);
}

function buildReasons(best: SolutionCalculation, profile: UserProfile): string[] {
  const reasons = [
    `Pris: femårig TCO er beregnet til ${Math.round(best.tcoDkk).toLocaleString('da-DK')} kr. inkl. installation og el.`,
    best.charger.dynamicLoadManagement
      ? 'Smarte funktioner: dynamisk styring kan flytte ladning til billigere timer.'
      : 'Enkelhed: en grundlader kan være nok, hvis natlig ladning dækker behovet.',
    best.fuseCheck.loadManagementRequired
      ? `Sikringscheck: belastningsstyring er medregnet (${best.fuseCheck.loadManagementCostDkk.toLocaleString('da-DK')} kr.), så anbefalingen ikke overser ekstraregningen.`
      : 'Sikringscheck: den valgte sikring har kapacitet uden ekstra belastningsstyring.',
  ];

  if (profile.solar && best.solarShare > 0.05) {
    reasons[2] = `Sol og sikring: solceller dækker anslået ${Math.round(best.solarShare * 100)} % af ladningen, og sikringschecket er medregnet.`;
  }
  return reasons.slice(0, 3);
}

export function calculateRecommendation(
  profile: UserProfile,
  chargers: Charger[] = mockChargers,
  prices: number[] = getSpotPrices(profile.priceArea),
): Recommendation {
  const solutions = calculateSolutions(profile, chargers, getSupplyOption(profile.fuse), prices);
  const best = solutions[0];
  const bestSmart = solutions
    .filter((solution) => solution.charger.dynamicLoadManagement)
    .sort((a, b) => b.totalScore - a.totalScore)[0] ?? best;
  const cheapestBasic = solutions
    .filter((solution) => solution.charger.basic)
    .sort((a, b) => a.tcoDkk - b.tcoDkk)[0] ?? [...solutions].sort((a, b) => a.tcoDkk - b.tcoDkk)[0];

  return {
    best,
    bestSmart,
    cheapestBasic,
    solutions,
    reasons: buildReasons(best, profile),
    cheapestSavingDkk: Math.max(0, bestSmart.tcoDkk - cheapestBasic.tcoDkk),
  };
}

export function calculateSupplyOptions(
  profile: UserProfile,
  charger: Charger,
  prices: number[] = getSpotPrices(profile.priceArea),
): SolutionCalculation[] {
  return supplyOptions.map((supply) => calculateSolutions(profile, [charger], supply, prices)[0]);
}
