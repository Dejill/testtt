import { pricingDisclaimer } from '../data/mockData';
import { formatDkk, formatHours, formatNumber } from '../lib/format';
import type { Recommendation, UserProfile } from '../types';

interface PrintReportProps {
  profile: UserProfile;
  recommendation: Recommendation;
}

export function PrintReport({ profile, recommendation }: PrintReportProps) {
  const best = recommendation.best;
  const model = profile.carModel === 'Andet' ? profile.customModel || 'Andet elbil' : profile.carModel;

  return (
    <section className="print-report" aria-label="Printervenlig beregning">
      <header><strong>LadeSpar</strong><span>Beregning til elektriker / el-selskab</span></header>
      <h1>Ladeberegning for {profile.name}</h1>
      <p>Udarbejdet ud fra brugerens oplysninger. Alle beløb er orienterende.</p>
      <div className="print-grid">
        <div><h2>Elbil og kørsel</h2><p>Model: {model}<br />Batteri: {formatNumber(profile.batteryKwh)} kWh<br />Kørsel: {formatNumber(profile.kmPerWeek)} km/uge<br />Forbrug: {formatNumber(profile.consumptionKwhPer100Km, 1)} kWh/100 km<br />Årligt energibehov: {formatNumber(best.annualBatteryKwh)} kWh</p></div>
        <div><h2>Elinstallation</h2><p>Bolig: {profile.homeType}<br />Sikring: {best.supply.label}<br />Afstand til eltavle: {formatNumber(profile.distanceToPanelM)} m<br />Valgt ladestrøm: {formatNumber(profile.chargingCurrentA)} A/fase<br />Eksisterende belastning: {formatNumber(best.fuseCheck.existingLoadPerPhase, 1)} A/fase<br />Ledigt: {formatNumber(best.fuseCheck.availableCurrent, 1)} A/fase</p></div>
      </div>
      <h2>Anbefalet løsning</h2>
      <p><strong>{best.charger.name}</strong> · {best.charger.tagline}<br />Ladeeffekt: {formatNumber(best.actualPowerKw, 1)} kW<br />Ladetid pr. nat: {formatHours(best.nightlyChargeHours)}<br />Installation: {formatDkk(best.installationCostDkk)}<br />Belastningsstyring: {best.fuseCheck.loadManagementRequired ? `Kræves, medregnet ${formatDkk(best.fuseCheck.loadManagementCostDkk)}` : 'Ikke nødvendig'}<br />Femårig TCO: {formatDkk(best.tcoDkk)}</p>
      <p className="print-note">{best.fuseCheck.message}</p>
      <h2>Økonomi</h2>
      <table><thead><tr><th>Post</th><th>Beløb</th></tr></thead><tbody><tr><td>Lader</td><td>{formatDkk(best.charger.priceDkk)}</td></tr><tr><td>Installation</td><td>{formatDkk(best.installationCostDkk)}</td></tr><tr><td>Belastningsstyring</td><td>{formatDkk(best.fuseCheck.loadManagementCostDkk)}</td></tr><tr><td>El over 5 år</td><td>{formatDkk(best.fiveYearEnergyCostDkk)}</td></tr><tr><td><strong>Total (TCO)</strong></td><td><strong>{formatDkk(best.tcoDkk)}</strong></td></tr></tbody></table>
      <p>Hjemmeladning anslås at spare {formatDkk(best.annualSavingsVsPublicDkk)} om året sammenlignet med offentlig ladning til orienterende {formatDkk(best.publicChargingCostDkk / Math.max(best.annualGridKwh, 1), 2)}/kWh.</p>
      <p className="print-note">{pricingDisclaimer}</p>
      <footer>LadeSpar · Beregningen kan deles via et link med de indtastede oplysninger.</footer>
    </section>
  );
}
