import { useEffect, useMemo, useState } from 'react';
import { calculationAssumptions, mockChargers, pricingDisclaimer, publicTariffs } from '../data/mockData';
import {
  calculateRecommendation,
  calculateSupplyOptions,
  getChargingHours,
  getCheapestHours,
  getSpotPrices,
} from '../lib/calculations';
import { formatDkk, formatHours, formatNumber } from '../lib/format';
import { loadSpotPrices } from '../lib/spotPrices';
import type { SpotPriceResult } from '../lib/spotPrices';
import type { PriceArea, UserProfile } from '../types';
import { ComparePanel } from './ComparePanel';
import { ScoreRadar, TcoChart } from './Charts';
import { PrintReport } from './PrintReport';

interface ResultsProps {
  profile: UserProfile;
  profiles: UserProfile[];
  compareProfileIds: string[];
  shareUrl: string;
  onCompareChange: (ids: string[]) => void;
  onEdit: () => void;
  onNewProfile: () => void;
  onSelectProfile: (id: string) => void;
  onShare: () => void;
}

function profileName(profile: UserProfile): string {
  return profile.carModel === 'Andet' ? profile.customModel || 'Andet elbil' : profile.carModel;
}

function FeatureLabels({ dynamic, solar, remote }: { dynamic: boolean; solar: boolean; remote: boolean }) {
  return (
    <div className="feature-labels">
      {dynamic && <span>Lastbalancering</span>}
      {solar && <span>Solceller</span>}
      {remote && <span>App/fjernstyring</span>}
      {!dynamic && !solar && !remote && <span>Basis</span>}
    </div>
  );
}

function fallbackPriceResult(area: PriceArea): SpotPriceResult {
  return { prices: getSpotPrices(area), isFallback: true, source: 'mock', isForecast: false };
}

function fallbackPriceResults(): Record<PriceArea, SpotPriceResult> {
  return { DK1: fallbackPriceResult('DK1'), DK2: fallbackPriceResult('DK2') };
}

export function Results({
  profile,
  profiles,
  compareProfileIds,
  shareUrl,
  onCompareChange,
  onEdit,
  onNewProfile,
  onSelectProfile,
  onShare,
}: ResultsProps) {
  const [priceResults, setPriceResults] = useState<Record<PriceArea, SpotPriceResult>>(fallbackPriceResults);
  const priceResult = priceResults[profile.priceArea];
  const prices = priceResult.prices;
  const pricesByArea: Record<PriceArea, number[]> = { DK1: priceResults.DK1.prices, DK2: priceResults.DK2.prices };
  const usingFallback = priceResult.isFallback;

  useEffect(() => {
    let cancelled = false;
    setPriceResults(fallbackPriceResults());
    const areas = Array.from(new Set(profiles.map((item) => item.priceArea)));
    void Promise.all(areas.map(async (area) => [area, await loadSpotPrices(area)] as const)).then((entries) => {
      if (cancelled) return;
      const loaded = Object.fromEntries(entries) as Record<PriceArea, SpotPriceResult>;
      setPriceResults((current) => ({ ...current, ...loaded }));
    });
    return () => { cancelled = true; };
  }, [profiles]);

  const recommendation = useMemo(() => calculateRecommendation(profile, mockChargers, prices), [profile, prices]);
  const best = recommendation.best;
  const supplyComparison = useMemo(() => calculateSupplyOptions(profile, best.charger, prices), [profile, best.charger, prices]);
  const selectedHours = getChargingHours(profile);
  const cheapHours = getCheapestHours(prices, 4);
  const basicBeatsSmart = recommendation.cheapestBasic.tcoDkk < recommendation.bestSmart.tcoDkk;
  const publicPrice = best.publicChargingCostDkk / Math.max(best.annualGridKwh, 1);
  const priceSourceLabel = usingFallback
    ? 'Simulerede spotpriser · fallback'
    : priceResult.source === 'elpriser'
      ? `${priceResult.isForecast ? 'Prognose' : 'Live'} · elpriser.org · inkl_alt`
      : 'Hentede priser via proxy';

  return (
    <main className="results page-width">
      <section className="results-hero">
        <div>
          <span className="eyebrow">Din personlige ladeplan</span>
          <h1>Dit bedste match<br /><span>til hjemmeladning.</span></h1>
          <p>Vi har regnet på {profile.name.toLowerCase()} · {profileName(profile)} · {best.supply.label}</p>
        </div>
        <div className="hero-actions">
          <button className="button button-ghost" type="button" onClick={onEdit}>Ret opsætning</button>
          <button className="button button-ghost" type="button" onClick={onNewProfile}>+ Ny bil</button>
        </div>
      </section>

      <section className="result-toolbar panel">
        <label className="field"><span>Aktiv profil</span><select value={profile.id} onChange={(event) => onSelectProfile(event.target.value)}>{profiles.map((item) => <option key={item.id} value={item.id}>{item.name} · {profileName(item)}</option>)}</select></label>
        <div className="toolbar-actions">
          <button className="button button-ghost" type="button" onClick={onShare}>Del beregning</button>
          <button className="button button-primary" type="button" onClick={() => window.print()}>Print / PDF <span aria-hidden="true">↗</span></button>
        </div>
      </section>

      {shareUrl && (
        <section className="share-box panel">
          <label className="field"><span>Delbart link med dine indstillinger</span><input readOnly value={shareUrl} onFocus={(event) => event.target.select()} /></label>
          <button className="button button-ghost button-small" type="button" onClick={onShare}>Kopier igen</button>
        </section>
      )}

      <section className="benchmark-box">
        <div className="benchmark-top"><span>Hjemme vs. offentlig ladning</span><span className="benchmark-icon" aria-hidden="true">ϟ</span></div>
        <strong>{formatDkk(best.annualSavingsVsPublicDkk)} <small>{best.annualSavingsVsPublicDkk >= 0 ? 'sparet om året' : 'mere om året ved offentlig ladning'}</small></strong>
        <p>Hjemmeladning: {formatDkk(best.annualElectricityCostDkk)}/år <span>·</span> Offentlig ladning: {formatDkk(best.publicChargingCostDkk)}/år</p>
        <div className="benchmark-track"><span style={{ width: `${Math.max(4, Math.min(100, (best.annualElectricityCostDkk / Math.max(best.publicChargingCostDkk, 1)) * 100))}%` }} /></div>
        <small>Benchmark med orienterende offentlige tariffer: {publicTariffs.map((tariff) => `${tariff.provider} ${formatDkk(tariff.priceDkkPerKwh, 2)}`).join(' · ')}/kWh. Hjemmeprisen er beregnet ud fra dine valg.</small>
      </section>

      <section className={`alert-panel ${best.fuseCheck.loadManagementRequired ? 'alert-warning' : 'alert-success'}`}>
        <div className="alert-icon" aria-hidden="true">{best.fuseCheck.loadManagementRequired ? '!' : '✓'}</div>
        <div>
          <span className="eyebrow">Kritisk sikringscheck</span>
          <h2>{best.fuseCheck.loadManagementRequired ? 'Belastningsstyring skal med i budgettet' : 'Din sikring har kapacitet til ladningen'}</h2>
          <p>{best.fuseCheck.message}</p>
          <div className="alert-facts"><span>Eksisterende: <strong>{formatNumber(best.fuseCheck.existingLoadPerPhase, 1)} A/fase</strong></span><span>Ledigt: <strong>{formatNumber(best.fuseCheck.availableCurrent, 1)} A</strong></span><span>Valgt ladestrøm: <strong>{formatNumber(best.fuseCheck.requestedCurrent)} A</strong></span></div>
          {best.fuseCheck.loadManagementRequired && <p className="alert-cost">Ekstraomkostning medregnet i TCO: <strong>{formatDkk(best.fuseCheck.loadManagementCostDkk)}</strong> <small>(typisk {formatDkk(calculationAssumptions.loadManagementCostMinDkk)}–{formatDkk(calculationAssumptions.loadManagementCostMaxDkk)})</small></p>}
        </div>
      </section>

      <section className="recommendation-grid">
        <article className="panel recommendation-card">
          <div className="section-heading"><div><span className="eyebrow">Bedste for dig</span><h2>{best.charger.name}</h2></div><span className="score-badge">{Math.round(best.totalScore)}<small>/100</small></span></div>
          <p className="muted">{best.charger.tagline}</p>
          <div className="meta-chips"><span>{best.supply.label}</span><span>{formatNumber(best.actualPowerKw, 1)} kW</span><span>{formatDkk(best.charger.priceDkk)} + installation</span></div>
          <ul className="reason-list">{recommendation.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
          <div className="recommendation-footer"><div><small>5-årig TCO</small><strong>{formatDkk(best.tcoDkk)}</strong></div><button className="button button-primary button-small" type="button" onClick={() => window.print()}>Til elektriker</button></div>
        </article>

        <article className={`panel cheap-card ${basicBeatsSmart ? 'cheap-card-highlight' : ''}`}>
          <span className="eyebrow">Billigst mulig variant</span>
          <h2>{recommendation.cheapestBasic.charger.name}<br /><span>+ natlig ladning</span></h2>
          <p className="muted">En simpel lader uden krav om dynamisk styring. Smart udstyr er ikke altid nødvendigt.</p>
          <strong className="cheap-price">{formatDkk(recommendation.cheapestBasic.tcoDkk)} <small>/ 5 år</small></strong>
          <p className={basicBeatsSmart ? 'saving-text' : 'muted'}>{basicBeatsSmart ? `Sparer ${formatDkk(recommendation.cheapestSavingDkk)} over fem år sammenlignet med den bedste smarte løsning (${recommendation.bestSmart.charger.name}).` : `Den smarte løsning (${recommendation.bestSmart.charger.name}) er konkurrencedygtig på pris i dette scenarie.`}</p>
          <FeatureLabels dynamic={recommendation.cheapestBasic.charger.dynamicLoadManagement} solar={recommendation.cheapestBasic.charger.solarSurplus} remote={recommendation.cheapestBasic.charger.remoteControl} />
        </article>
      </section>

      <section className="section-block">
        <div className="section-heading"><div><span className="eyebrow">Regnestykket</span><h2>Omkostninger og score</h2></div><span className="subtle-label">Beregnet · orienterende</span></div>
        <div className="charts-grid">
          <article className="panel chart-card"><div className="card-title"><h3>5-årig TCO</h3><span>Lader + installation + el</span></div><TcoChart solutions={recommendation.solutions} /></article>
          <article className="panel chart-card"><div className="card-title"><h3>Score for {best.charger.name}</h3><span>Vægtet anbefaling</span></div><ScoreRadar solution={best} /><p className="score-weight">Pris 40 % · smarte funktioner 30 % · installation 15 % · fremtidssikring 15 %</p></article>
        </div>
      </section>

      <section className="panel supply-panel">
        <div className="section-heading"><div><span className="eyebrow">Sikringsstrøm-check</span><h2>1-faset vs. 3-faset</h2><p>Samme lader, forskellige installationer. Ladetid og elpris ændrer sig.</p></div><span className="subtle-label">{best.charger.name}</span></div>
        <div className="supply-grid">
          {supplyComparison.map((option) => (
            <article className={`supply-card ${option.supply.id === profile.fuse ? 'selected' : ''}`} key={option.supply.id}>
              <div className="supply-card-title"><h3>{option.supply.label}</h3>{option.supply.id === profile.fuse && <span className="tag tag-neon">Dit valg</span>}</div>
              <strong className="big-number">{formatNumber(option.actualPowerKw, 1)} <small>kW</small></strong>
              <dl><div><dt>Ladetid pr. nat</dt><dd>{formatHours(option.nightlyChargeHours)}</dd></div><div><dt>Tid til fuldt batteri</dt><dd>{formatHours(option.fullBatteryHours)}</dd></div><div><dt>Eltab om året</dt><dd>{formatNumber(option.annualGridLossKwh)} kWh</dd></div><div><dt>Elpris om året</dt><dd>{formatDkk(option.annualElectricityCostDkk)}</dd></div><div><dt>Belastningsstyring</dt><dd>{option.fuseCheck.loadManagementRequired ? `Kræves · ${formatDkk(option.fuseCheck.loadManagementCostDkk)}` : 'Ikke krævet'}</dd></div></dl>
            </article>
          ))}
        </div>
        <p className="disclaimer">Ladetid pr. nat er tiden til at dække dit ugentlige kørselsbehov ved den beregnede effekt. Eltab er beregnet med {Math.round(calculationAssumptions.chargerEfficiency * 100)} % ladeffektivitet.</p>
      </section>

      <section className="panel calendar-panel">
        <div className="section-heading"><div><span className="eyebrow">Lade kalender</span><h2>Billigste timer i {profile.priceArea}</h2><p>De grønne timer er de billigste til din lade strategi.</p></div><span className={`source-badge ${usingFallback ? 'source-fallback' : ''}`}>{priceSourceLabel}</span></div>
        <div className="calendar-legend"><span><i className="legend-dot legend-cheap" />Billigste timer</span><span><i className="legend-dot legend-selected" />Dine lade timer</span><span>Pris i kr./kWh</span></div>
        <div className="calendar-grid">
          {prices.map((price, hour) => {
            const isCheap = cheapHours.includes(hour);
            const isSelected = selectedHours.includes(hour);
            return <div key={hour} className={`${isCheap ? 'calendar-cheap' : ''} ${isSelected ? 'calendar-selected' : ''}`}><span>{hour.toString().padStart(2, '0')}:00</span><strong>{formatNumber(price, 2)}</strong><small>kr./kWh</small></div>;
          })}
        </div>
        <p className="calendar-note">Billigste timer: <strong>{cheapHours.map((hour) => `${hour.toString().padStart(2, '0')}:00`).join(', ')}</strong>. Ved dynamisk tariff prioriterer smarte ladere disse timer; grundladere bruger din valgte ladeperiode.</p>
      </section>

      {profile.solar && (
        <section className="panel solar-panel">
          <div><span className="eyebrow">Solceller</span><h2>Lad når solen skinner</h2><p>Med {formatNumber(profile.solarKwp, 1)} kWp solceller kan anslået <strong>{Math.round(best.solarShare * 100)} %</strong> af dit årlige ladebehov dækkes af overskudsstrøm.</p></div>
          <div className="solar-stat"><strong>{formatNumber(best.annualBatteryKwh * best.solarShare)} <small>kWh/år</small></strong><span>orienteret solandel</span></div>
        </section>
      )}

      <section className="panel charger-panel">
        <div className="section-heading"><div><span className="eyebrow">Lader-sammenligning</span><h2>{recommendation.solutions.length} wallboxe at vælge imellem</h2><p>Priser, effekt og smarte funktioner side om side.</p></div><span className="subtle-label">Orienterende priser</span></div>
        <div className="charger-table-wrap">
          <table className="charger-table"><thead><tr><th>Lader</th><th>Pris + montage</th><th>Effekt</th><th>Smarte funktioner</th><th>5-årig TCO</th><th>Score</th></tr></thead><tbody>{recommendation.solutions.map((solution) => <tr key={solution.charger.id} className={solution.charger.id === best.charger.id ? 'best-row' : ''}><td><strong>{solution.charger.name}</strong>{solution.charger.id === best.charger.id && <span className="tag tag-neon">Bedste match</span>}<small>{solution.charger.tagline}</small></td><td>{formatDkk(solution.charger.priceDkk)}<small>+ {formatDkk(solution.installationCostDkk + solution.fuseCheck.loadManagementCostDkk)} montage/styring</small></td><td>{formatNumber(solution.actualPowerKw, 1)} kW<small>{solution.supply.shortLabel}</small></td><td><FeatureLabels dynamic={solution.charger.dynamicLoadManagement} solar={solution.charger.solarSurplus} remote={solution.charger.remoteControl} /></td><td><strong>{formatDkk(solution.tcoDkk)}</strong></td><td><span className="table-score">{Math.round(solution.totalScore)}</span></td></tr>)}</tbody></table>
        </div>
        <p className="disclaimer">{pricingDisclaimer} Laderdata ligger i én let-udskiftelig JSON-fil.</p>
      </section>

      <ComparePanel profiles={profiles} selectedIds={compareProfileIds} activeProfileId={profile.id} pricesByArea={pricesByArea} onChange={onCompareChange} onOpenProfile={onSelectProfile} />

      <section className="panel assumptions-panel">
        <div className="section-heading"><div><span className="eyebrow">Gennemsigtighed</span><h2>Sådan er beregningen lavet</h2></div></div>
        <div className="assumption-grid"><div><strong>{Math.round(calculationAssumptions.chargerEfficiency * 100)} %</strong><span>ladeffektivitet</span></div><div><strong>{formatNumber(calculationAssumptions.solarYieldKwhPerKwp)} kWh</strong><span>årligt udbytte pr. kWp</span></div><div><strong>{formatDkk(calculationAssumptions.loadManagementCostDkk)}</strong><span>belastningsstyring, orienteret</span></div><div><strong>{formatDkk(publicPrice, 2)}/kWh</strong><span>offentlig benchmark</span></div></div>
        <p className="disclaimer">{pricingDisclaimer} Beregnede tal er markeret som beregninger; priser og tekniske antagelser er orienterende.</p>
      </section>
      <PrintReport profile={profile} recommendation={recommendation} />
    </main>
  );
}
