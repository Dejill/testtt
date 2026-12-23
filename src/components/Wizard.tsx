import { useState } from 'react';
import { carModels, pricingDisclaimer } from '../data/mockData';
import type { ChargingWindow, FuseOption, HomeType, TariffType, UserProfile } from '../types';
import { formatDkk, formatNumber } from '../lib/format';

interface WizardProps {
  initialProfile: UserProfile;
  profiles: UserProfile[];
  onSave: (profile: UserProfile) => void;
  onSelectProfile: (id: string) => void;
  onNewProfile: () => void;
}

const steps = [
  { title: 'Bilen', description: 'Vi starter med bilen og batteriet.' },
  { title: 'Kørsel', description: 'Fortæl os om dit kørselsmønster.' },
  { title: 'Bolig', description: 'Vi checker sikring og installation.' },
  { title: 'Tariff', description: 'Vælg din elpris og lade strategi.' },
  { title: 'Gennemgå', description: 'Gem profilen og se din anbefaling.' },
];

const chargingOptions: { value: ChargingWindow; title: string; description: string }[] = [
  { value: 'night', title: 'Om natten', description: 'Typisk 23–07, når strømmen ofte er billigst.' },
  { value: 'flex', title: 'Fleksibelt', description: 'Jeg kan lade, når prisen er lavest.' },
  { value: 'any', title: 'Ved behov', description: 'Ladning sker, når bilen skal bruges.' },
];

const fuseOptions: { value: FuseOption; title: string; description: string }[] = [
  { value: '1x16', title: '1-faset 16A', description: 'Typisk ældre installation · ca. 3,7 kW' },
  { value: '3x16', title: '3-faset 16A', description: 'Almindelig villainstallation · ca. 11 kW' },
  { value: '3x32', title: '3-faset 32A', description: 'Høj kapacitet · ca. 22 kW' },
];

export function Wizard({ initialProfile, profiles, onSave, onSelectProfile, onNewProfile }: WizardProps) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(initialProfile);
  const [error, setError] = useState('');

  function update<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError('');
  }

  function updateCarModel(name: string) {
    const model = carModels.find((item) => item.name === name);
    setDraft((current) => ({
      ...current,
      carModel: name,
      batteryKwh: model && name !== 'Andet' ? model.batteryKwh : current.batteryKwh,
      consumptionKwhPer100Km: model ? model.consumptionKwhPer100Km : current.consumptionKwhPer100Km,
    }));
  }

  function next() {
    if (step === 0 && (!draft.name.trim() || draft.batteryKwh <= 0 || draft.consumptionKwhPer100Km <= 0)) {
      setError('Udfyld bilens navn, batteristørrelse og forbrug.');
      return;
    }
    if (step === 1 && draft.kmPerWeek <= 0) {
      setError('Angiv mindst 1 km om ugen.');
      return;
    }
    if (step === 2 && (!Number.isFinite(draft.distanceToPanelM) || draft.distanceToPanelM < 0)) {
      setError('Afstanden til eltavlen kan ikke være negativ.');
      return;
    }
    if (step === 2 && (!Number.isFinite(draft.chargingCurrentA) || draft.chargingCurrentA < 1 || draft.chargingCurrentA > 32)) {
      setError('Vælg en ladestrøm mellem 1 og 32 A pr. fase.');
      return;
    }
    if (step === 3 && draft.tariffType === 'fixed' && draft.fixedPriceDkkPerKwh <= 0) {
      setError('Angiv en elpris større end 0 kr. pr. kWh.');
      return;
    }
    setStep((current) => Math.min(steps.length - 1, current + 1));
  }

  function save() {
    if (!draft.name.trim()) {
      setError('Giv profilen et navn.');
      return;
    }
    onSave({ ...draft, name: draft.name.trim(), customModel: draft.customModel.trim() });
  }

  const displayModel = draft.carModel === 'Andet' ? draft.customModel || 'Andet elbil' : draft.carModel;
  const profileOptions = profiles.some((profile) => profile.id === draft.id) ? profiles : [draft, ...profiles];

  return (
    <main className="wizard page-width">
      <section className="wizard-intro">
        <span className="eyebrow">Beslutningshjælper til hjemmeladning</span>
        <h1>Lad smartere.<br /><span>Spar mere.</span></h1>
        <p>På få minutter finder LadeSpar den løsning, der passer til din bil, din bolig og din økonomi.</p>
      </section>

      <div className="profile-switch panel">
        <label>
          <span>Aktiv profil</span>
          <select value={draft.id} onChange={(event) => onSelectProfile(event.target.value)}>
            {profileOptions.map((profile) => <option key={profile.id} value={profile.id}>{profile.name} · {profile.carModel === 'Andet' ? profile.customModel || 'Andet' : profile.carModel}</option>)}
          </select>
        </label>
        <button className="button button-ghost" type="button" onClick={onNewProfile}>+ Ny bil</button>
      </div>

      <section className="wizard-card panel">
        <div className="wizard-progress" aria-label={`Trin ${step + 1} af ${steps.length}`}>
          <div className="progress-track"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
          <span>Trin {step + 1} af {steps.length}</span>
        </div>
        <div className="wizard-heading">
          <span className="step-kicker">{steps[step].title}</span>
          <h2>{steps[step].description}</h2>
        </div>

        {step === 0 && (
          <div className="form-grid">
            <label className="field field-full">
              <span>Profilnavn</span>
              <input value={draft.name} onChange={(event) => update('name', event.target.value)} placeholder="Fx Min elbil" />
            </label>
            <label className="field field-full">
              <span>Elbil-model</span>
              <select value={draft.carModel} onChange={(event) => updateCarModel(event.target.value)}>
                {carModels.map((model) => <option key={model.name} value={model.name}>{model.name}</option>)}
              </select>
            </label>
            {draft.carModel === 'Andet' && (
              <label className="field field-full">
                <span>Model eller beskrivelse</span>
                <input value={draft.customModel} onChange={(event) => update('customModel', event.target.value)} placeholder="Fx Peugeot e-208" />
              </label>
            )}
            <label className="field">
              <span>Batteristørrelse (kWh)</span>
              <input type="number" min="1" step="1" value={draft.batteryKwh} onChange={(event) => update('batteryKwh', event.target.valueAsNumber)} />
            </label>
            <label className="field">
              <span>Forbrug (kWh/100 km)</span>
              <input type="number" min="1" step="0.1" value={draft.consumptionKwhPer100Km} onChange={(event) => update('consumptionKwhPer100Km', event.target.valueAsNumber)} />
              <small>Orientér dig i bilens specifikationer eller WLTP-forbrug.</small>
            </label>
          </div>
        )}

        {step === 1 && (
          <div className="form-grid">
            <label className="field field-full">
              <span>Hvor mange km kører du om ugen?</span>
              <div className="input-suffix"><input type="number" min="1" step="10" value={draft.kmPerWeek} onChange={(event) => update('kmPerWeek', event.target.valueAsNumber)} /><span>km/uge</span></div>
            </label>
            <fieldset className="field field-full choice-fieldset">
              <legend>Typiske ladetider</legend>
              <div className="choice-grid">
                {chargingOptions.map((option) => (
                  <label key={option.value} className={`choice-card ${draft.chargingWindow === option.value ? 'selected' : ''}`}>
                    <input type="radio" name="charging-window" value={option.value} checked={draft.chargingWindow === option.value} onChange={() => update('chargingWindow', option.value)} />
                    <strong>{option.title}</strong><small>{option.description}</small>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        )}

        {step === 2 && (
          <div className="form-grid">
            <label className="field">
              <span>Boligtype</span>
              <select value={draft.homeType} onChange={(event) => update('homeType', event.target.value as HomeType)}>
                <option value="villa">Villa / fritstående hus</option>
                <option value="rækkehus">Rækkehus / dobbelthus</option>
                <option value="lejlighed">Lejlighed</option>
              </select>
            </label>
            <label className="field">
              <span>Afstand til eltavle (m)</span>
              <input type="number" min="0" step="1" value={draft.distanceToPanelM} onChange={(event) => update('distanceToPanelM', event.target.valueAsNumber)} />
              <small>Over 15 m giver typisk en krævende installation.</small>
            </label>
            <fieldset className="field field-full choice-fieldset">
              <legend>Sikringsstrøm</legend>
              <div className="choice-grid choice-grid-three">
                {fuseOptions.map((option) => (
                  <label key={option.value} className={`choice-card ${draft.fuse === option.value ? 'selected' : ''}`}>
                    <input type="radio" name="fuse" value={option.value} checked={draft.fuse === option.value} onChange={() => update('fuse', option.value)} />
                    <strong>{option.title}</strong><small>{option.description}</small>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="field field-full">
              <span>Valgt ladestrøm pr. fase</span>
              <div className="input-suffix"><input type="number" min="1" max="32" step="1" value={draft.chargingCurrentA} onChange={(event) => update('chargingCurrentA', event.target.valueAsNumber)} /><span>A</span></div>
              <small>Vælg en lavere strøm for at undgå belastningsstyring, hvis sikringen ikke har kapacitet.</small>
            </label>
            <label className="toggle-field field-full">
              <input type="checkbox" checked={draft.solar} onChange={(event) => update('solar', event.target.checked)} />
              <span><strong>Vi har solceller</strong><small>Vi estimerer, hvor meget overskudsstrøm der kan gå til bilen.</small></span>
            </label>
            {draft.solar && (
              <label className="field">
                <span>Solcelleanlæg (kWp)</span>
                <input type="number" min="0" step="0.5" value={draft.solarKwp} onChange={(event) => update('solarKwp', event.target.valueAsNumber)} />
              </label>
            )}
            <label className="toggle-field">
              <input type="checkbox" checked={draft.heatPump} onChange={(event) => update('heatPump', event.target.checked)} />
              <span><strong>Vi har varmepumpe</strong><small>Medregnes i belastningen på eltavlen.</small></span>
            </label>
            <label className="toggle-field">
              <input type="checkbox" checked={draft.electricKettle} onChange={(event) => update('electricKettle', event.target.checked)} />
              <span><strong>Vi har elkedel</strong><small>Medregnes med en orienterende diversitetsbelastning.</small></span>
            </label>
            <label className="toggle-field">
              <input type="checkbox" checked={draft.stove} onChange={(event) => update('stove', event.target.checked)} />
              <span><strong>Vi har komfur</strong><small>Medregnes i belastningen på værste fase.</small></span>
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="form-grid">
            <fieldset className="field field-full choice-fieldset">
              <legend>El-tarif</legend>
              <div className="choice-grid">
                <label className={`choice-card ${draft.tariffType === 'fixed' ? 'selected' : ''}`}>
                  <input type="radio" name="tariff" checked={draft.tariffType === 'fixed'} onChange={() => update('tariffType', 'fixed' as TariffType)} />
                  <strong>Fast pris</strong><small>Samme pris pr. kWh hele tiden.</small>
                </label>
                <label className={`choice-card ${draft.tariffType === 'dynamic' ? 'selected' : ''}`}>
                  <input type="radio" name="tariff" checked={draft.tariffType === 'dynamic'} onChange={() => update('tariffType', 'dynamic' as TariffType)} />
                  <strong>Tidsdifferentieret</strong><small>Spotpriser med billige og dyre tidszoner.</small>
                </label>
              </div>
            </fieldset>
            {draft.tariffType === 'fixed' ? (
              <label className="field field-full">
                <span>Din pris pr. kWh</span>
                <div className="input-suffix"><input type="number" min="0.1" step="0.1" value={draft.fixedPriceDkkPerKwh} onChange={(event) => update('fixedPriceDkkPerKwh', event.target.valueAsNumber)} /><span>kr./kWh</span></div>
                <small>Inkl. elpris, afgifter og nettarif, hvis muligt.</small>
              </label>
            ) : (
              <label className="field field-full">
                <span>Prisområde</span>
                <select value={draft.priceArea} onChange={(event) => update('priceArea', event.target.value as UserProfile['priceArea'])}>
                  <option value="DK1">DK1 · Østdanmark</option>
                  <option value="DK2">DK2 · Vestdanmark</option>
                </select>
                <small>LadeSpar bruger foreløbig simulerede spotpriser og kan senere kobles til en API-proxy.</small>
              </label>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="review-grid">
            <div className="review-item"><span>Bil</span><strong>{displayModel}</strong><small>{formatNumber(draft.batteryKwh)} kWh batteri · {formatNumber(draft.consumptionKwhPer100Km, 1)} kWh/100 km</small></div>
            <div className="review-item"><span>Kørsel</span><strong>{formatNumber(draft.kmPerWeek)} km/uge</strong><small>{chargingOptions.find((option) => option.value === draft.chargingWindow)?.title}</small></div>
            <div className="review-item"><span>Bolig og sikring</span><strong>{fuseOptions.find((option) => option.value === draft.fuse)?.title}</strong><small>{draft.homeType} · {formatNumber(draft.distanceToPanelM)} m til tavle · {formatNumber(draft.chargingCurrentA)} A ladestrøm{draft.solar ? ` · ${formatNumber(draft.solarKwp, 1)} kWp sol` : ''}</small></div>
            <div className="review-item"><span>Elpris</span><strong>{draft.tariffType === 'fixed' ? formatDkk(draft.fixedPriceDkkPerKwh, 2) + '/kWh' : `Dynamisk · ${draft.priceArea}`}</strong><small>{draft.tariffType === 'fixed' ? 'Fast pris' : 'Tidszoner og billigste timer'}</small></div>
            <p className="disclaimer">{pricingDisclaimer}</p>
          </div>
        )}

        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="wizard-actions">
          <button className="button button-ghost" type="button" onClick={() => setStep((current) => Math.max(0, current - 1))} disabled={step === 0}>Tilbage</button>
          {step < steps.length - 1
            ? <button className="button button-primary" type="button" onClick={next}>Næste <span aria-hidden="true">→</span></button>
            : <button className="button button-primary" type="button" onClick={save}>Gem profil og se resultat <span aria-hidden="true">ϟ</span></button>}
        </div>
      </section>
    </main>
  );
}
