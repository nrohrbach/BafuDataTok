# BAFU DataTok

Endloser Feed mit zufälligen Umweltdaten der [BAFU Datenplattform](https://data.bafu.admin.ch/) – inspiriert von WikiTok.
Statische Single-Page-App (`index.html`), keine Build-Schritte, kein Tracking.

## Kartentypen

| Typ | Quelle (GraphQL) |
|---|---|
| Hydrologische Messstation (Verlauf 72 h) | `water.observations.stations`, `data_1hour_mean` |
| Baumkronenbedeckung pro Gemeinde | `climate.climate.urban_tree_canopy_cover` |
| NAWA Trend (Wasserqualität) | `water.nawa_trend.stations/data/parameters` |
| Flussvermessung (Querprofil) | `water.river_profile.benchmarks/cross_sections` |
| Lärm: Strassenabschnitte (Leq Tag/Nacht, DTV) | `noise.road_emissions.road_sections` (keine Geometrie → Karte ohne Position) |
| NIS-Umfrage (gewichtete Antwortanteile) | `radiation.nis_survey.responses` |
| Ökoinventar (Wirkungsfaktor IPCC) | `economy_consumption.*` – Tabellenpfad wird beim Start per Introspektion gesucht |

API: `POST https://data.bafu.admin.ch/api` (ohne Authentifizierung; Rate-Limit laut Doku 500 Anfragen / 5 Min. pro IP, max. 10 000 Zeilen pro Abfrage).
Basemap: swisstopo Vector Tiles. Gemeindepositionen: swisstopo-Suche (`api3.geo.admin.ch`).

## Lokal starten

```bash
python3 -m http.server 8000   # dann http://localhost:8000
```

Nicht per `file://` und nicht in der Claude-Vorschau öffnen (blockiert externe Hosts).

Parameter: `?lang=de|fr|it|en`

## Offene Punkte

- Lärm: Agglomerationen (`noise.agglomeration.exposure`) fehlen, solange unklar ist, ob `residentsAboveLimit*` Anzahl oder Anteil ist; Immissionstabellen sind für einen Zufalls-Feed zu feingranular.
- Ökoinventar: Tabellenpfad und Kategorienamen (`impactMethod` beginnt mit «IPCC») sind noch nicht gegen das Schema verifiziert.
- Flussprofile: Stichprobe der ersten 3000 Benchmarks (Reihenfolge laut Doku undefiniert).
- Design nach CI/CD Bund, Hosting auf BAFU-Infrastruktur.
