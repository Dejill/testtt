import { useEffect, useState } from 'react';
import { Results } from './components/Results';
import { Wizard } from './components/Wizard';
import { createEmptyProfile, createShareUrl, loadAppData, saveAppData } from './lib/storage';
import type { AppData, UserProfile } from './types';

export default function App() {
  const [initial] = useState(loadAppData);
  const [data, setData] = useState<AppData>(initial.data);
  const [screen, setScreen] = useState<'wizard' | 'results'>(initial.hasSavedData ? 'results' : 'wizard');
  const [draft, setDraft] = useState<UserProfile>(() => initial.data.profiles.find((profile) => profile.id === initial.data.activeProfileId) ?? createEmptyProfile());
  const [shareUrl, setShareUrl] = useState('');
  const [notice, setNotice] = useState('');
  const activeProfile = data.profiles.find((profile) => profile.id === data.activeProfileId) ?? data.profiles[0];

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    document.documentElement.dataset.theme = data.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', data.theme === 'dark' ? '#07150f' : '#f2f7ed');
  }, [data.theme]);

  function handleSave(profile: UserProfile) {
    setData((current) => {
      const exists = current.profiles.some((item) => item.id === profile.id);
      const profiles = exists
        ? current.profiles.map((item) => item.id === profile.id ? profile : item)
        : [...current.profiles, profile];
      return {
        ...current,
        profiles,
        activeProfileId: profile.id,
        compareProfileIds: current.compareProfileIds.includes(profile.id)
          ? current.compareProfileIds
          : [profile.id, ...current.compareProfileIds],
      };
    });
    setDraft(profile);
    setScreen('results');
    setNotice('Profilen er gemt på denne enhed. Du kan nu dele beregningen via link.');
  }

  function handleSelectProfile(id: string) {
    const profile = data.profiles.find((item) => item.id === id);
    if (!profile) return;
    setData((current) => ({
      ...current,
      activeProfileId: id,
      compareProfileIds: current.compareProfileIds.includes(id) ? current.compareProfileIds : [...current.compareProfileIds, id],
    }));
    setDraft(profile);
  }

  function handleNewProfile() {
    const profile = createEmptyProfile();
    setDraft(profile);
    setScreen('wizard');
    setShareUrl('');
  }

  function handleEdit() {
    setDraft(activeProfile);
    setScreen('wizard');
    setShareUrl('');
  }

  async function handleShare() {
    const url = createShareUrl(data);
    setShareUrl(url);
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(url);
      setNotice('Delbart link er klar og kopieret til udklipsholderen.');
    } catch {
      setNotice('Delbart link er klar. Kopier det fra linkfeltet.');
    }
  }

  function handleToggleTheme() {
    setData((current) => ({ ...current, theme: current.theme === 'dark' ? 'light' : 'dark' }));
  }

  return (
    <>
      <div className="app-shell">
        <header className="topbar page-width">
          <button className="brand" type="button" onClick={() => setScreen(initial.hasSavedData ? 'results' : 'wizard')} aria-label="LadeSpar forside">
            <span className="brand-mark" aria-hidden="true">ϟ</span>
            <span className="brand-word">Lade<span>Spar</span><small>lad smartere derhjemme</small></span>
          </button>
          <div className="topbar-actions">
            <button className="theme-toggle" type="button" onClick={handleToggleTheme} aria-label={data.theme === 'dark' ? 'Skift til lyst tema' : 'Skift til mørkt tema'}><span aria-hidden="true">{data.theme === 'dark' ? '☀' : '☾'}</span><span>{data.theme === 'dark' ? 'Lyst' : 'Mørkt'}</span></button>
            <button className="button button-ghost button-small" type="button" onClick={handleShare}>Del</button>
          </div>
        </header>

        {screen === 'wizard' ? (
          <Wizard key={draft.id} initialProfile={draft} profiles={data.profiles} onSave={handleSave} onSelectProfile={handleSelectProfile} onNewProfile={handleNewProfile} />
        ) : (
          <Results profile={activeProfile} profiles={data.profiles} compareProfileIds={data.compareProfileIds} shareUrl={shareUrl} onCompareChange={(compareProfileIds) => setData((current) => ({ ...current, compareProfileIds }))} onEdit={handleEdit} onNewProfile={handleNewProfile} onSelectProfile={handleSelectProfile} onShare={handleShare} />
        )}

        <footer className="site-footer page-width"><span><strong>LadeSpar</strong> · Beslutningshjælp til elbil-ladning i Danmark</span><span>Orienterende tal · Ingen login · Dine data bliver på enheden</span></footer>
      </div>
      {notice && <div className="toast" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice('')} aria-label="Luk besked">×</button></div>}
    </>
  );
}
