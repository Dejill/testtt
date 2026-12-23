import { describe, expect, it } from 'vitest';
import { defaultProfile, mockChargers } from '../data/mockData';
import {
  calculateRecommendation,
  calculateSolutions,
  checkFuseCapacity,
  getCheapestHours,
  getSupplyOption,
} from './calculations';

const profile = { ...defaultProfile, id: 'test-profil' };

describe('LadeSpar beregninger', () => {
  it('beregner årligt energiforbrug ud fra kørselsmønster', () => {
    const [solution] = calculateSolutions(profile, [mockChargers[0]]);
    expect(solution.annualBatteryKwh).toBeCloseTo(2015);
    expect(solution.annualGridKwh).toBeGreaterThan(solution.annualBatteryKwh);
  });

  it('markerer at 3x16 kræver belastningsstyring ved valgt belastning', () => {
    const charger = mockChargers.find((item) => item.id === 'zaptec-go')!;
    const check = checkFuseCapacity(profile, charger, getSupplyOption('3x16'));
    expect(check.loadManagementRequired).toBe(true);
    expect(check.loadManagementCostDkk).toBe(3500);
  });

  it('kan vise at en mindre lader kan køre uden belastningsstyring på 3x32', () => {
    const charger = mockChargers.find((item) => item.id === 'easee-home')!;
    const check = checkFuseCapacity(profile, charger, getSupplyOption('3x32'));
    expect(check.loadManagementRequired).toBe(false);
    expect(check.loadManagementCostDkk).toBe(0);
  });

  it('viser en positiv besparelse ved hjemmeladning mod offentlig benchmark', () => {
    const recommendation = calculateRecommendation(profile);
    expect(recommendation.solutions).toHaveLength(mockChargers.length);
    expect(recommendation.best.annualSavingsVsPublicDkk).toBeGreaterThan(0);
    expect(recommendation.best.publicChargingCostDkk).toBeGreaterThan(recommendation.best.annualElectricityCostDkk);
  });

  it('finder de billigste timer uden at duplikere timer', () => {
    const prices = [5, 4, 3, 2, 1, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 4];
    const hours = getCheapestHours(prices, 3);
    expect(hours).toEqual([4, 12, 20]);
    expect(new Set(hours).size).toBe(3);
  });

  it('holder scores inden for 0-100 og medregner femårig TCO', () => {
    const solutions = calculateSolutions(profile);
    for (const solution of solutions) {
      expect(solution.totalScore).toBeGreaterThanOrEqual(0);
      expect(solution.totalScore).toBeLessThanOrEqual(100);
      expect(solution.tcoDkk).toBeGreaterThan(solution.charger.priceDkk);
      expect(solution.fiveYearEnergyCostDkk).toBeCloseTo(solution.annualElectricityCostDkk * 5);
    }
  });
});
