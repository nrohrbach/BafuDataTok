# BAFU DataTok

Endloser Feed mit zufälligen Umweltdaten der [BAFU Datenplattform](https://data.bafu.admin.ch/), inspiriert von WikiTok.
Statische Single-Page-App (`index.html`), kein Build, kein Tracking, keine Personalisierung. Hobbyprojekt.

Live: https://nrohrbach.github.io/BafuDataTok/

## Screenshots

| Hydrologie | Baumkronen | Flussvermessung |
|:---:|:---:|:---:|
| <img src="docs/screenshot-hydro.png" width="240" alt="Hydrologie: Messstation mit Verlauf der letzten 72 Stunden"> | <img src="docs/screenshot-baumkronen.png" width="240" alt="Baumkronen: Gemeinde mit hervorgehobener Grenze"> | <img src="docs/screenshot-flussvermessung.png" width="240" alt="Flussvermessung: Querprofil als Linie auf der Karte"> |
| Messstation mit Verlauf (72 h) | Gemeinde mit hervorgehobener Grenze | Querprofil als Linie und Höhenkurve |

## Kartentypen

| Typ | Inhalt | Quelle (GraphQL) |
|---|---|---|
| Hydro | Messstation mit Verlauf der letzten 72 h (Abfluss, Pegel oder Wassertemperatur), Min/Max | `water.observations.stations`, `data_1hour_mean` |
| Baumkronen | Gemeinde mit Baumkronenbedeckung, Schattenanteil, Sommertagen | `climate.climate.urban_tree_canopy_cover` |
| NAWA | Messstation mit einem Messwert (z. B. Pestizid) über der Bestimmungsgrenze | `water.nawa_trend.stations`, `data`, `parameters` |
| Flussvermessung | Querprofil als Höhenkurve; auf der Karte als Linie mit Messpunkten, Zoom bis 18.5 | `water.river_profile.*` |

Basemap: swisstopo Vector Tiles (Light-Style). Gemeindepositionen: swisstopo-Suche (`api3.geo.admin.ch`).
Mehrsprachig: `?lang=de|fr|it|en`.

## API-Hinweise (aus der Praxis)

- Endpunkt: `POST https://data.bafu.admin.ch/api` (GraphQL, ohne Authentifizierung, CORS erlaubt). Fehler stehen auch bei HTTP 200 im Feld `errors`.
- Limits: max. 10 000 Zeilen pro Abfrage (Überschreitung wird abgelehnt), Rate-Limit 500 Anfragen / 5 Min. pro IP (Überschreitung: HTTP 403). Reihenfolge der Ergebnisse ist undefiniert.
- Der String-Filter kennt nur `_eq`, `_neq`, `_in`, `_nin`, `_is_null`, `_startswith` (kein `_gte`).
- **Pflichtfilter:** Alle `river_profile`-Tabellen verlangen mindestens einen Filter auf `gwl_no`. Gewässernummern werden deshalb mit `gwlNo: { _is_null: false }` gelistet. Mehrere Tabellen werden der Reihe nach probiert (`benchmarks`, `special_objects`, `longitudinal_profiles`, `cross_sections`).
- Die Tabellenpfade haben die Form `namespace { kategorie { tabelle } }`, z. B. `climate { climate { urban_tree_canopy_cover } }`. Schema-Übersicht per Introspektion im [GraphiQL Explorer](https://data.bafu.admin.ch/graphiql).
- LV95-Koordinaten (NAWA, Flussprofile) werden mit den swisstopo-Näherungsformeln nach WGS84 umgerechnet; welche Achse Ost bzw. Nord ist, wird über den Wertebereich bestimmt.

## Lokal starten

```bash
python3 -m http.server 8000   # dann http://localhost:8000
```

Nicht per `file://` und nicht in der Claude-Vorschau öffnen: Dessen Content Security Policy blockiert externe Hosts (BAFU-API, swisstopo).

## Fehlersuche

- Ein Kartentyp mit Fehler wird für die Sitzung deaktiviert. Der Grund erscheint als roter Hinweis unten links und in der Konsole.
- `?only=profile` (oder `hydro`, `tree`, `nawa`) zeigt nur diesen Kartentyp.

## Entscheide und Verworfenes

- **Lärm, NIS-Umfrage, Ökoinventar** wurden probeweise ergänzt und wieder entfernt: Die Inhalte taugen nicht als Feed-Karten, und Karten ohne Basemap passen nicht zum Rest (Revert in `fefe207`). Lärm-Agglomerationen bräuchten Klarheit, ob `residentsAboveLimit*` Anzahl oder Anteil ist.
- **Dunkle Basemap** (Laufzeit-Umfärbung des swisstopo-Styles) wurde probiert und zurückgenommen (Revert in `4d2a3c1`); die helle Variante gefällt besser.
- Kein Bundes-CI/CD (Hobbyprojekt).

## Offene Ideen

- Orthofoto (swisstopo-WMTS) als Hintergrund für Querprofil-Karten.
- Querprofil-Linie nach Höhe einfärben.
- Hydro: Vergleich mit Jahresmittel (`data_1year_mean`).
- Kartentyp-Gewichte anpassen (aktuell Hydro 40 %, Baumkronen 25 %, NAWA 20 %, Flussvermessung 15 %).

## Als App installieren (PWA)

DataTok ist eine Progressive Web App: Auf dem Handy im Browser öffnen und «Zum Home-Bildschirm hinzufügen» (iOS: Teilen-Menü; Android/Chrome: Installieren). Das Icon zeigt ein Blatt mit Note (Umwelt + Feed) im Stil der Bundes-Apps (Wappen oben links, Symbol auf grüner Fläche) (`icons/icon.svg`). Der Service Worker (`sw.js`) hält nur die App-Hülle offline bereit; Daten und Kartenkacheln kommen immer live.

## NIS-Umfrage-Karte (derzeit deaktiviert)

Der Code (`nisEntry`, `nisAggregate`, `buildNis`) ist noch in `index.html`, aber im `TYPES`-Register auskommentiert. Stand: Die Tabelle `radiation.nis_survey.responses` liegt im Long-Format (je Befragten eine Zeile pro Option, Felder `responseId`, `responseValue`, `responseText`, `interviewWeight`). Bei den Mehrfachfragen (USE2, USE4–6) kam für jede Option ca. 100 % heraus, weil die Kodierung von «gewählt» (`responseValue`) nicht eindeutig erkannt wurde. Die Fragen USE1 und INFO haben mehr als 9999 Zeilen, die API kennt keinen `offset`; EHS*-Fragen liefern nur eine Antwortkategorie. Wieder aktivieren: Zeile in `TYPES` einkommentieren, mit `?only=nis` testen.

## Lärm-Karte (Portolan-Katalog)

Neuer Kartentyp `noise`: zufällige Gemeinde (Liste der Baumkronen-Karte), darüber die PMTiles-Punkte «Beurteilungspegel Strassen-/Bahnlärm, Tag/Nacht» aus dem statischen STAC-Katalog unter `data.bafu.admin.ch/geo/` (Collections `noise/*-building-rating-points`). Der Kartenstil (`styles/rating_level_db.json`) wird zur Laufzeit gelesen, daraus entstehen Layer und Legende; Tippen auf einen Punkt zeigt den Wert. PMTiles braucht CORS und Range-Requests auf dem Katalog-Host (Fallback `api.data-platform.cloud.bafu.admin.ch`). Test: `?only=noise`.

Die Lärm-Karte zählt zusätzlich die Gebäude der Gemeinde nach Pegelklasse und Grenzwert (`noiseStats`): Kacheln der höchsten Zoomstufe werden per Range-Request direkt aus dem PMTiles gelesen (`pmtiles.getZxy`), mit `@mapbox/vector-tile` dekodiert (via esm.sh) und im Gemeindepolygon gezählt. Ergebnis 7 Tage im Browser gespeichert.


**Lärm-Zählung (v2):** statt PMTiles-Kacheln (viele Requests, Rate-Limit 403) wird das GeoParquet der Collection per Range-Requests gelesen (hyparquet, nur Spalten `bbox`, `rating_level_db`, `limit_value_class`, Rowgroups über bbox-Statistik vorgefiltert). Darstellung als Tortendiagramm.

**Agglomerations-Karte (Lärm):** Collection `noise/agglomeration-exposure` (85 Agglomerationen, GeoParquet 4,4 MB + PMTiles). Die Zahlen (Einwohnende/Wohnungen über dem Immissionsgrenzwert, Strasse/Bahn, tags/nachts/gesamt) werden ohne Geometrie per hyparquet gelesen und 7 Tage zwischengespeichert; Rang unter allen 85 wird im Browser berechnet. Karte: PMTiles-Polygone, gewählte Agglomeration rot umrandet. Tag und Nacht werden nicht addiert («gesamt» zählt jede Person einmal). Debug: `?only=agglo`.

**Startseite und Quiz-Modus:** Ohne Parameter zeigt die App eine Startseite mit zwei Wegen: «Quiz» (`?mode=quiz`) oder «Zufällige Kacheln» (`?mode=feed`, der bisherige Feed). Ein Tipp auf den Titel führt zurück zur Startseite. Im Quiz vergleicht jede Karte zwei Werte («Welches Gewässer ist gerade wärmer?», «Welche Gemeinde hat mehr Baumkronen?», «Wo sind mehr Einwohnende von Strassenlärm betroffen?», NAWA-Messwert, Breite von Flussprofilen). Antippen zeigt beide Werte, die richtige Antwort grün; der Punktestand steht oben. Paare werden nur gebildet, wenn sich die Werte deutlich unterscheiden. `?only=hydro|tree|agglo|nawa|profile` beschränkt den Typ.

**Gemeinde-Modus (`?mode=gemeinde&bfs=<BFS-Nr>`):** Auf der Startseite lässt sich eine Gemeinde suchen. Danach zeigt der Feed alle Karten dieser Gemeinde: Baumkronen, die vier Lärmkarten (Strasse/Bahn, tags/nachts), die Agglomerations-Karten (Strasse/Bahn, falls die Gemeinde in einer Agglomeration liegt, per Punkt-im-Polygon auf dem Agglo-PMTiles), je bis zu zwei Hydro-Stationen und NAWA-Messstellen im Umkreis von 25 km. Querprofile entfallen (keine Koordinatenliste).

**Schätzfragen im Quiz:** Neben A/B-Vergleichen gibt es Fragen mit Schieberegler («Wie viel Prozent der Einwohnenden der Agglomeration X sind durch Strassenlärm über dem Grenzwert betroffen?», Baumkronenanteil einer Gemeinde, aktuelle Wassertemperatur einer Station). Die Skala richtet sich nach dem Datenmaximum; als Treffer (Punkt) zählt eine Abweichung von höchstens einem Zehntel der Skala (bei der Wassertemperatur 2 °C).
