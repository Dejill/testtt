import { mockChargers } from '../data/mockData';
import { calculateRecommendation, getSpotPrices } from '../lib/calculations';
import { formatDkk, formatNumber } from '../lib/format';
import type { PriceArea, UserProfile } from '../types';

interface ComparePanelProps {
  profiles: UserProfile[];
  selectedIds: string[];
  activeProfileId: string;
  pricesByArea: Record<PriceArea, number[]>;
  onChange: (ids: string[]) => void;
  onOpenProfile: (id: string) => void;
}

function profileName(profile: UserProfile): string {
  return profile.carModel === 'Andet' ? profile.customModel || 'Andet elbil' : profile.carModel;
}

export function ComparePanel({ profiles, selectedIds, activeProfileId, pricesByArea, onChange, onOpenProfile }: ComparePanelProps) {
  function toggle(id: string) {
    onChange(selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id]);
  }

  const selected = profiles.filter((profile) => selectedIds.includes(profile.id));

  return (
    <section className="panel compare-panel" id="sammenlign">
      <div className="section-heading">
        <div><span className="eyebrow">Scenarier side om side</span><h2>Sammenlign dine profiler</h2></div>
        <span className="subtle-label">{selected.length} valgt</span>
      </div>
      <div className="compare-picker">
        {profiles.map((profile) => (
          <label key={profile.id} className={selectedIds.includes(profile.id) ? 'selected' : ''}>
            <input type="checkbox" checked={selectedIds.includes(profile.id)} onChange={() => toggle(profile.id)} />
            <span>{profile.name}<small>{profileName(profile)}</small></span>
          </label>
        ))}
      </div>
      {selected.length > 0 ? (
        <div className="compare-grid">
          {selected.map((profile) => {
            const recommendation = calculateRecommendation(profile, mockChargers, pricesByArea[profile.priceArea] ?? getSpotPrices(profile.priceArea));
            const best = recommendation.best;
            return (
              <article className={`compare-card ${profile.id === activeProfileId ? 'active' : ''}`} key={profile.id}>
                <div className="compare-card-top"><span className="tag">{profile.name}</span>{profile.id === activeProfileId && <span className="tag tag-neon">Aktiv</span>}</div>
                <h3>{profileName(profile)}</h3>
                <p>{best.charger.name} · {best.supply.shortLabel}</p>
                <dl>
                  <div><dt>5-årig TCO</dt><dd>{formatDkk(best.tcoDkk)}</dd></div>
                  <div><dt>Sparet vs. offentlig</dt><dd>{formatDkk(best.annualSavingsVsPublicDkk)}/år</dd></div>
                  <div><dt>Årligt forbrug</dt><dd>{formatNumber(best.annualBatteryKwh)} kWh</dd></div>
                  <div><dt>Belastningsstyring</dt><dd>{best.fuseCheck.loadManagementRequired ? 'Kræves' : 'Ikke krævet'}</dd></div>
                </dl>
                <button className="button button-ghost button-small" type="button" onClick={() => onOpenProfile(profile.id)}>Åbn profil</button>
              </article>
            );
          })}
        </div>
      ) : <p className="empty-state">Vælg mindst én profil for at sammenligne scenarier.</p>}
    </section>
  );
}
