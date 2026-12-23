# LadeSpar

LadeSpar er en mobil-først dansk PWA, der hjælper elbilejere i Danmark med at finde den bedste og billigste løsning til at lade derhjemme. Appen er bygget med React, Vite og TypeScript. Den henter live elpriser fra elpriser.org og bruger fiktive, realistiske testdata til ladere og som fallback ved API-fejl.

## Kom i gang

```bash
npm install
npm run dev
```

Åbn den lokale Vite-URL. Til produktion:

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

## GitHub Pages

Production build er konfigureret med Vite `base: '/testtt/'`, så assets indlæses korrekt under repository-understien. Manifest og service worker bruger relative stier, og `index.html` peger på PWA-filer under `/testtt/`. Hvis appen hostes et andet sted, skal base-stien og disse filstier tilpasses.

Repositoryet har også `.github/workflows/pages.yml`, som bygger `dist` og deployer via GitHub Actions. I repositoryets Pages-indstillinger skal kilden være **GitHub Actions**.

## Funktioner

- Femtrins-wizard til bil, kørsel, bolig, sikring og el-tarif.
- Flere gemte bilprofiler i `localStorage` og side-om-side-sammenligning.
- Kritisk sikringscheck med eksisterende belastning og medregnet belastningsstyring.
- Sammenligning af otte wallboxe med pris, effekt, installation og smarte funktioner.
- Beregning af ladetid, eltab, solandel, offentlig benchmark, femårig TCO og vægtet score.
- TCO-søjlediagram, radar-chart og kalender med billigste timer.
- Live DK1/DK2-elpriser fra elpriser.org med simuleret fallback og prognose-markering.
- Delbar URL, localStorage, mørkt/lyst tema og printervenlig PDF-rapport til elektriker.
- PWA-manifest med PNG- og Apple-ikoner samt service worker til installation og offline app-shell.

## Opdater laderdata

Redigér **`src/data/chargers.json`**. Filen er den eneste kilde til laderpriser og tekniske laderdata. Hver post indeholder blandt andet:

- `priceDkk`: orienterende pris for selve laderen.
- `maxPowerKw` og `maxCurrentA`: maksimal effekt og strøm.
- `installationSimpleDkk` og `installationDemandingDkk`: to installationsscenarier.
- `dynamicLoadManagement`, `solarSurplus` og `remoteControl`: smarte funktioner.
- `basic`: bruges til varianten ”billigst mulig” med simpel lader og natlig ladning.
- `futureProofScore`: score fra 1 til 5.

Behold disclaimeren i brugerfladen, og kontrollér aktuelle priser, før dataene bruges til en reel beslutning. Tilføj eller fjern poster i JSON-filen; resultatsiden tilpasser automatisk antallet af ladere.

## Opdater tariffer og testdata

**`src/data/mockData.ts`** samler de øvrige fiktive testdata:

- `publicTariffs` og `publicBenchmarkPriceDkkPerKwh`: orienterende offentlige ladetariffer.
- `spotPriceProfiles`: 24 timelige priser for DK1 og DK2.
- `calculationAssumptions`: ladeffektivitet, soludbytte, installationsafstand, orienterende apparatbelastning og pris på belastningsstyring.
- `carModels`: bilmodeller og gennemsnitsforbrug.
- `defaultProfile`: startprofilen i wizarden.

Sikringschecket estimerer værste fase ud fra boligtype, varmepumpe, elkedel, komfur og øvrige apparater. Brugeren vælger også sin ønskede ladestrøm pr. fase, så en lavere strøm kan undgå belastningsstyring, når kapaciteten tillader det. Belastningstallene er orienterende diversitetsantagelser. Det er en beslutningshjælp, ikke en erstatning for en autoriseret installatørs vurdering.

## Spotpriser og fallback

Som standard henter appen timepriser direkte fra [elpriser.orgs API](https://elpriser.org/api/forecast?area=DK1&mode=inkl_alt). API’et kræver hverken nøgle eller konto og tillader browser-kald med CORS. LadeSpar bruger `mode=inkl_alt`, så priserne er i DKK/kWh med de afgifter og tariffer, som API’et angiver. Den første gyldige dag med 24 timer bruges til kalenderen, og brugerfladen skelner mellem live- og prognose-data.

Ved netværksfejl, timeout eller ugyldigt svar falder appen automatisk tilbage til de simulerede priser i `mockData.ts` og markerer det tydeligt. Service workeren cacher ikke API-svar, så priserne ikke bliver forældede i offline-cachen.

Vil du bruge din egen proxy i stedet, kan endpointet konfigureres med en environment variable:

```bash
VITE_SPOT_PRICE_API_URL=https://din-proxy.example/spotpriser npm run build
```

Proxyen skal acceptere `?area=DK1` eller `?area=DK2` og returnere enten elpriser.orgs `days[].prices`-format eller:

```json
{ "prices": [1.4, 1.2, 1.1, 1.0, 1.1, 1.4, 2.0, 2.8, 3.2, 3.0, 2.7, 2.4, 2.2, 2.1, 2.3, 2.6, 3.1, 3.8, 4.2, 3.9, 3.1, 2.4, 1.9, 1.6] }
```

Der skal være præcis 24 gyldige numeriske timepriser. En Nord Pool- eller elpriser.org-proxy kan tilpasses samme kontrakt uden ændringer i beregningerne.

## Beregninger og scoring

- Årligt energiforbrug = ugentlig kørsel × 52 × forbrug pr. 100 km.
- Ladetid pr. nat dækker det ugentlige energibehov ved den beregnede ladeeffekt.
- Eltab medregnes med en orienterende ladeffektivitet på 94 %.
- Solceller estimeres ud fra kWp, årligt udbytte og en antaget andel overskudsstrøm.
- Offentlig benchmark viser forskellen i kroner pr. år mod typiske offentlige tariffer.
- TCO over fem år inkluderer lader, installation, nødvendig belastningsstyring og elforbrug.
- Scores vægtes: pris 40 %, smarte funktioner 30 %, installationskompleksitet 15 % og fremtidssikring 15 %.
- ”Billigst mulig”-kortet sammenligner en grundlader med den bedste smarte løsning, så smart udstyr ikke fremstilles som altid nødvendigt.

Alle beløb er orienterende. Beregnede resultater og antagelser er adskilt i brugerfladen, så de ikke forveksles med tilbudte priser.

## Deling, data og print

Profilerne gemmes lokalt i browserens `localStorage` under `ladespar-state-v1`. ”Del beregning” serialiserer den aktive profil i URL'ens `data`-parameter, så modtageren kan åbne samme scenarie. Der er ikke backend-login.

”Print / PDF” åbner browserens printdialog med en særskilt A4-rapport til elektriker eller el-selskab. Vælg ”Gem som PDF”, hvis det ønskes.

## Struktur

```text
src/
  components/   Wizard, resultater, diagrammer, sammenligning og print
  data/         chargers.json og mockData.ts
  lib/          beregninger, formatting, spotpris-fallback og storage
  App.tsx       app-tilstand og navigation
  index.css     responsivt tema og print-stil
public/         PWA-manifest, ikon og service worker
```
