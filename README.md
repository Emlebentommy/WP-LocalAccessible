# LocalAccessible

Lokale Anzeige- und Lesehilfen für Besucherinnen und Besucher einer WordPress-Website: größere Schrift, mehr Abstand, andere Kontraste, Lesehilfen, Vorlesen und einige Bedienhilfen. Alles läuft im Browser der Besucherin oder des Besuchers. Das Plugin setzt **keine Cookies**, stellt **keine Anfragen an externe Server** und enthält **kein Tracking**. Schriften und Symbole werden mit dem Plugin ausgeliefert.

**Download:** [localaccessible.zip](https://github.com/Emlebentommy/WP-LocalAccessible/raw/main/dist/localaccessible.zip) – fertig zum Hochladen in WordPress (Version 1.0.0).

![Geöffnetes Bedienfeld auf einer Testseite (Desktop)](docs/images/panel-desktop.png)

## Inhalt

- [Was das Plugin leistet – und was nicht](#was-das-plugin-leistet--und-was-nicht)
- [Funktionen](#funktionen)
- [Datenschutz](#datenschutz)
- [Download](#download)
- [Einstellungen](#einstellungen)
- [Für Entwicklerinnen und Entwickler](#für-entwicklerinnen-und-entwickler)
- [Kompatibilität](#kompatibilität)
- [Übersetzungen](#übersetzungen)
- [Tests](#tests)
- [Lizenz](#lizenz)
- [Weitere Dokumente](#weitere-dokumente)

## Was das Plugin leistet – und was nicht

LocalAccessible stellt Besucherinnen und Besuchern ein Bedienfeld bereit, mit dem sie die Darstellung der Seite an ihre Bedürfnisse anpassen können, zum Beispiel Text vergrößern, Abstände erhöhen, Kontraste ändern oder Animationen anhalten. Die Anpassungen gelten nur für die jeweilige Besucherin oder den jeweiligen Besucher und ändern weder den Quelltext noch die Inhalte Ihrer Seite.

**Das Plugin ergänzt eine barrierefrei gestaltete Website, ersetzt sie aber nicht.** Es behebt keine Mängel in Templates, Inhalten, Formularen, Bildern oder Dokumenten. Abgesehen von seinem eigenen Button und Bedienfeld und einem optionalen Sprunglink (nur wenn das Theme keinen hat) fügt es nichts in den Quelltext ein – keine Alternativtexte, Beschriftungen oder ARIA-Attribute – und prüft Ihre Seite nicht. Ob Ihre Website gesetzliche Anforderungen erfüllt, hängt von der Website selbst ab, nicht vom Vorhandensein eines Bedienfelds. Das Plugin gibt dazu keine Zusicherung.

Empfehlung: Testen Sie Ihre Website immer **mit ausgeschaltetem Widget** (Einstellung „Aktiv“ aus oder `wpla_should_display` auf `false`) mit Tastatur, Screenreader und Vergrößerung. Was ohne Widget nicht funktioniert, wird durch das Widget nicht behoben.

### Einordnung der Kritik an Overlays

Werkzeuge, die per Script ein Bedienfeld über eine Website legen („Overlays“), werden von Fachverbänden und Behörden kritisch gesehen. Einige Aussagen im Überblick:

- Die **Europäische Kommission** empfiehlt, Barrieren an der Quelle zu beheben; Overlays und andere Werkzeuge, die nicht sicherstellen, dass die Website selbst die Kriterien der Norm erfüllt, führen demnach nicht zur Konformität.
- **European Disability Forum (EDF) und IAAP** halten in einer gemeinsamen Erklärung (17. Mai 2023) fest, dass Overlays Websites nicht barrierefrei oder konform machen und kein Ersatz dafür sind, die Website selbst zu korrigieren. Einzelne Funktionen können aber einigen Nutzenden helfen. Overlays dürfen assistive Technologien nicht behindern.
- Das **Overlay Fact Sheet** (overlayfactsheet.com) kommt zu dem Schluss, dass kein Overlay eine Website vollständig konform mit einem Standard machen kann.
- Die **Gemeinsame Einschätzung der Überwachungsstellen des Bundes und der Länder** (Stand März 2025) verlangt, dass Websites auch ohne Overlay-Tools die Anforderungen erfüllen und dass eingesetzte Tools selbst barrierefrei und abschaltbar sind. Öffentliche Stellen sind nicht verpflichtet, eigene Anpassungsfunktionen anzubieten.
- Die **US-Handelsbehörde FTC** hat 2025 eine Anordnung gegen den Anbieter accessiBe erlassen, weil Aussagen, das Produkt könne Websites WCAG-konform machen, nicht belegt waren.

Daraus folgt für dieses Plugin: Es bietet ausschließlich Anzeige- und Lesehilfen, die Besucherinnen und Besucher selbst einschalten, greift nicht automatisch in den Quelltext ein und macht keine Konformitätsaussagen. Das Bedienfeld selbst wird im automatisierten Test mit axe-core gegen die Regeln für WCAG 2.x A/AA geprüft; das ersetzt weder eine manuelle Prüfung noch eine Prüfung in Ihrer Umgebung. Quellen und Details: [docs/Wettbewerbsanalyse.md](docs/Wettbewerbsanalyse.md), Abschnitt 7.

## Funktionen

Das Bedienfeld gliedert sich in drei Bereiche. Welche Funktionen angeboten werden, legen Sie in den Einstellungen fest (Tab „Funktionen“). Mit einem Stern (*) markierte Funktionen sind **standardmäßig ausgeschaltet** und müssen in den Einstellungen aktiviert werden.

![Bedienfeld auf einem Smartphone](docs/images/panel-mobile.png)

### Text und Lesbarkeit

| Funktion | Beschreibung |
|---|---|
| Schriftgröße | Vergrößert den Text in fünf Stufen bis 200 % |
| Zeilenabstand | 1,5-, 1,75- oder 2-facher Zeilenabstand, zusätzlicher Abstand nach Absätzen |
| Zeichenabstand | drei Stufen |
| Wortabstand | drei Stufen |
| Textausrichtung | linksbündig, zentriert oder rechtsbündig |
| Fettschrift | Text in fetter Schriftstärke |
| Schriftart | Atkinson Hyperlegible (gut lesbare Schrift) oder OpenDyslexic (Schrift für Menschen mit Legasthenie); beide Schriften liegen im Plugin und werden nur bei Auswahl geladen |
| Links hervorheben | Unterstreichung und kontrastreiche Umrandung |
| Überschriften hervorheben | kontrastreiche Umrandung |
| Textlupe | zeigt den Text unter Mauszeiger oder Tastaturfokus groß in einer Leiste am Bildschirmrand |
| Vorlesen | liest angeklickten oder markierten Text mit einer auf dem Gerät installierten Stimme vor |
| Lesemodus | zeigt den Hauptinhalt in einer vereinfachten Ansicht ohne Layout, Menüs und Seitenleisten |

### Farben und Kontrast

| Funktion | Beschreibung |
|---|---|
| Kontrast | dunkel, hell, hoch oder Farben invertieren |
| Sättigung | geringe oder hohe Sättigung, Schwarzweiß |
| Farbfilter bei Farbsehschwäche * | Farbfilter für Rot-, Grün- oder Blauschwäche |
| Blaulichtfilter * | warmer Farbstich in drei Stärken |
| Textfarbe * | Auswahl aus fester Palette |
| Überschriftenfarbe * | Auswahl aus fester Palette |
| Hintergrundfarbe * | Auswahl aus fester Palette |

### Orientierung und Bedienung

| Funktion | Beschreibung |
|---|---|
| Leselineal | waagerechter Balken, der Mauszeiger oder Tastaturfokus folgt |
| Lesemaske | dunkelt die Seite bis auf einen Streifen um Mauszeiger oder Fokus ab |
| Großer Mauszeiger | schwarz oder weiß; nur auf Geräten mit Maus oder Touchpad |
| Fokus hervorheben | dicke, kontrastreiche Umrandung des Elements mit Tastaturfokus |
| Hervorheben beim Überfahren * | Umrandung des Elements unter dem Mauszeiger; nur auf Geräten mit Maus oder Touchpad |
| Tastaturbefehle | Einzeltasten springen zur nächsten Überschrift, zum nächsten Menü, Formularfeld, Button, Bild oder Link |
| Animationen anhalten | stoppt CSS-Animationen und -Übergänge, pausiert Videos, animierte GIFs und gängige Slider |
| Bilder ausblenden | blendet Bilder und Hintergrundbilder aus; Layout und Alternativtexte bleiben erhalten |
| Ton aus | schaltet Audio- und Video-Elemente der Seite stumm; Ton in eingebetteten Playern (z. B. YouTube) kann nicht stummgeschaltet werden |
| Seitenstruktur | listet Überschriften, Seitenbereiche und Links der aktuellen Seite und springt dorthin |

Außerdem gibt es im Bedienfeld die Schaltfläche **Alle Einstellungen zurücksetzen**, die Option „Einstellungen auf diesem Gerät merken“ (im Standard-Speichermodus, siehe unten), optional ein Ausblenden des Buttons durch die Besucherin oder den Besucher sowie – je nach Konfiguration – Links zur Erklärung zur Barrierefreiheit, zum Feedback, zu Leichter Sprache und zu Gebärdensprache.

### Profile

Profile schalten mehrere Funktionen mit einem Klick ein. Ein Klick auf ein aktives Profil setzt die zugehörigen Funktionen wieder zurück. Die Profile sind bewusst nach der Wirkung benannt und nicht nach Behinderungen oder Diagnosen. Welche Profile angeboten werden, legen Sie im Tab „Profile“ fest.

| Profil | Schaltet ein |
|---|---|
| Weniger Bewegung | Animationen anhalten, geringe Sättigung |
| Besser sehen | Schriftgröße Stufe 2, gut lesbare Schrift, hoher Kontrast, großer schwarzer Mauszeiger |
| Konzentriert lesen | Lesemaske, Animationen anhalten, geringe Sättigung |
| Klare Struktur | Überschriften und Links hervorheben, gut lesbare Schrift, Zeilenabstand Stufe 1 |
| Legasthenie-freundlich | OpenDyslexic, Zeichenabstand Stufe 2, Zeilenabstand Stufe 1, Leselineal |
| Tastatur und Maus | Fokus hervorheben, Tastaturbefehle, großer schwarzer Mauszeiger, Links hervorheben |
| Größer und deutlicher | Schriftgröße Stufe 2, großer schwarzer Mauszeiger, Links hervorheben, Animationen anhalten |

Ist eine Funktion eines Profils in den Einstellungen deaktiviert, wird sie beim Profil ausgelassen.

## Datenschutz

Kurzfassung (Details für Datenschutzbeauftragte: [docs/Datenschutz.md](docs/Datenschutz.md)):

- **Keine Cookies.** Das Plugin liest und setzt keine Cookies.
- **Keine Anfragen an Dritte.** Schriften, Symbole, Skripte und Stile liegen im Plugin-Ordner. Die Anpassungen werden vollständig im Browser berechnet. Es gibt keine Statistik, kein Tracking und keine Verbindung zu einem Dienst des Plugin-Herstellers.
- **Nichts wird an den Server gesendet.** Die Einstellungen der Besucherin oder des Besuchers verlassen den Browser nicht. Auf Ihrem Server verarbeitet das Plugin keine Besucherdaten.
- **Speicherung im Browser.** Standardmäßig liegen die Einstellungen erst nach der ersten Änderung im `sessionStorage` des geöffneten Tabs und werden beim Schließen des Tabs gelöscht. Nur wenn die Besucherin oder der Besucher im Bedienfeld **„Einstellungen auf diesem Gerät merken“** ankreuzt, werden sie im `localStorage` abgelegt – mit Ablaufdatum (einstellbar von 1 bis 365 Tagen, Standard 30 Tage, gerechnet ab der letzten Änderung). Schlüssel: `wpla_prefs_v1` (Einstellungen) und `wpla_hidden_v1` (Button ausgeblendet, nur `sessionStorage`). Gespeichert werden nur Einstellungswerte und das Ablaufdatum, keine Kennungen.
- **Vorlesen nur mit Stimmen auf dem Gerät.** Stimmen, die der Browser als Online-Stimmen kennzeichnet (z. B. die „Google“-Stimmen in Chrome), werden nicht verwendet. Ist keine lokale Stimme vorhanden, steht die Funktion nicht zur Verfügung.
- **Außerhalb des Plugins:** WordPress selbst kann Verbindungen zu wordpress.org (Update-Prüfung), Gravatar oder – bei Browsern ohne Emoji-Unterstützung – zum Emoji-CDN von WordPress aufbauen. Das ist Verhalten des WordPress-Kerns und unabhängig von diesem Plugin.
- **Datenschutzerklärung:** Das Plugin liefert einen Textvorschlag für die Datenschutzerklärung (Einstellungen → Datenschutz → Hilfe zur Datenschutzerklärung). Der Text folgt der gewählten Konfiguration.

## Download

**[localaccessible.zip herunterladen](https://github.com/Emlebentommy/WP-LocalAccessible/raw/main/dist/localaccessible.zip)** – Version 1.0.0, für WordPress ab 6.0 und PHP ab 7.4.

Das ZIP in WordPress unter **Plugins → Installieren → Plugin hochladen** auswählen und aktivieren. Die Einstellungen stehen danach unter **Einstellungen → LocalAccessible**.

Das Plugin ist für das WordPress.org-Plugin-Verzeichnis vorbereitet (siehe [docs/WordPress-org.md](docs/WordPress-org.md)). Nach der Aufnahme lässt es sich auch direkt in WordPress über die Suche nach „LocalAccessible“ installieren.

## Einstellungen

Die Einstellungsseite (Einstellungen → LocalAccessible) hat sieben Tabs und enthält eine **Live-Vorschau** des Buttons und des Bedienfelds. Änderungen werden erst nach dem Speichern auf der Website wirksam.

![Einstellungsseite, Tab „Darstellung“ mit Live-Vorschau](docs/images/admin-design.png)

| Tab | Inhalt |
|---|---|
| Allgemein | Widget ein/aus, Testmodus, Seitenauswahl, Bildschirmgrößen, Speicherung, Tastenkürzel, Tab-Reihenfolge, Sprunglink |
| Darstellung | Position, Abstände, Symbol, Größe, Form, Farben, Hell/Dunkel, Größe des Bedienfelds, Animationen |
| Funktionen | welche Funktionen im Bedienfeld erscheinen |
| Profile | welche Profile erscheinen |
| Texte und Links | Titel, Button-Beschriftung, Link zur Erklärung zur Barrierefreiheit, Feedback, Leichte Sprache, Gebärdensprache, Datenschutzhinweis, Ausblenden durch Besucher |
| Erweitert | ausgeschlossene Bereiche (CSS-Selektoren), Löschen der Einstellungen bei Deinstallation, Export, Import, Zurücksetzen |
| Hilfe und Datenschutz | Datenblatt zur Speicherung, Hinweise zu eigenen Auslösern |

Wichtige Optionen:

- **Speicherung der Einstellungen von Besuchenden:**
  - *Bis zum Schließen des Tabs; Besuchende können das Merken ihrer Einstellungen wählen* (Standard, empfohlen): `sessionStorage`. Besuchende können im Bedienfeld „Einstellungen auf diesem Gerät merken“ ankreuzen, dann liegen die Einstellungen im `localStorage` für den eingestellten Zeitraum.
  - *Bis zum Schließen des Tabs*: `sessionStorage`, gelöscht beim Schließen des Tabs.
  - *Immer auf dem Gerät der Besuchenden merken*: `localStorage` ohne Nachfrage für den eingestellten Zeitraum. **Rechtlicher Hinweis:** Dieser Modus speichert Informationen auf dem Endgerät, ohne dass die Besucherin oder der Besucher dies ausdrücklich verlangt hat. Ob das in der EU ohne Einwilligung zulässig ist, müssen Sie selbst beurteilen (siehe [docs/Datenschutz.md](docs/Datenschutz.md)).
  - *Nicht speichern*: Einstellungen gelten nur bis zum nächsten Seitenwechsel.

  In jedem Modus gilt: keine Cookies, Daten verlassen den Browser nicht, vor der ersten Änderung wird nichts gespeichert.
- **Testmodus:** Das Bedienfeld erscheint nur für angemeldete Benutzerinnen und Benutzer mit dem Recht `manage_options`.
- **Seitenauswahl:** auf allen Seiten, nur auf bestimmten Seiten (Einbeziehen) oder auf allen außer bestimmten (Ausschließen); Angabe über Beitrags-IDs.
- **Bildschirmgrößen:** Button auf kleinen und/oder großen Bildschirmen ausblenden; Grenze für „klein“ einstellbar (320 bis 1440 px, Standard 768).
- **Position und Abstände:** sechs Positionen (Ecken und Mitte links/rechts), getrennte Position und Abstände für kleine Bildschirme.
- **Design:** Symbol (universal, Person, Auge, Regler), Größe, Form (Kreis, abgerundet, eckig), optionale Beschriftung, Hauptfarbe, Symbolfarbe, Bedienfeld hell, dunkel oder automatisch, Größe des Bedienfelds, z-index, Animationen. Die Einstellungsseite weist auf unzureichende Kontraste der gewählten Farben hin.
- **Tastenkürzel Alt+A:** öffnet und schließt das Bedienfeld; **standardmäßig aus**. Es reagiert nicht, solange in einem Formularfeld getippt wird.
- **Tab-Reihenfolge:** Button am Anfang (nach einem vorhandenen Sprunglink) oder am Ende der Seite.
- **Sprunglink:** ergänzt „Zum Inhalt springen“, falls das Theme keinen hat; Ziel optional per CSS-Selektor.
- **Links:** Seite oder URL der Erklärung zur Barrierefreiheit, Feedback (http, https oder `mailto:`), Leichte Sprache, Gebärdensprache.
- **Ausgeschlossene Bereiche:** CSS-Selektoren (kommagetrennt) oder das Attribut `data-wpla-ignore`; die Anpassungen lassen diese Elemente unverändert.
- **Export, Import, Zurücksetzen:** Export der gespeicherten Einstellungen als JSON-Datei, Import per Datei oder eingefügtem Text (höchstens 100 KB; fehlende Werte erhalten Standardwerte), Zurücksetzen auf die Standardeinstellungen. Im Browser gespeicherte Besuchereinstellungen bleiben davon unberührt.

## Für Entwicklerinnen und Entwickler

### ZIP selbst bauen

`bin/build-zip.sh` erzeugt aus dem eingecheckten Stand `dist/localaccessible.zip` (Ordner `localaccessible`, ohne Tests, Dokumentation und Werkzeuge). Nach einer Code-Änderung: Änderung committen, Skript ausführen, das aktualisierte ZIP committen.

### PHP-Filter

| Filter | Parameter | Zweck |
|---|---|---|
| `wpla_settings` | `array $settings` | Verändert die Plugin-Einstellungen. Das Ergebnis wird erneut bereinigt. |
| `wpla_features` | `array $features` | Funktionsregister (ID → `label`, `description`, `category` = `text`/`color`/`nav`, `type` = `stepper`/`level`/`option`/`toggle`/`palette`/`action`, `default_on`, `levels`, `options`). Das Entfernen eines Eintrags entfernt die Funktion überall. Die Front-End-Skripte kennen nur die eingebauten Funktions-IDs. |
| `wpla_profiles` | `array $profiles` | Profilregister (ID → `label`, `description`, `state` mit Funktions-ID → Wert). Profile ohne gültigen `state` werden verworfen. |
| `wpla_should_display` | `bool $display` | Entscheidet, ob das Widget bei der aktuellen Anfrage erscheint. |
| `wpla_frontend_config` | `array $config, array $settings` | Verändert die Konfiguration, die als JSON an die Front-End-Skripte übergeben wird. |

Beispiel: Widget auf einer Landingpage ausschalten.

```php
add_filter( 'wpla_should_display', function ( $display ) {
	return is_page( 'landingpage' ) ? false : $display;
} );
```

### JavaScript-API `window.WPLA`

Das Kernskript stellt `window.WPLA` bereit (verfügbar, sobald das Ereignis `wpla:ready` ausgelöst wurde).

| Member | Beschreibung |
|---|---|
| `WPLA.open()`, `WPLA.close()`, `WPLA.toggle()` | Bedienfeld öffnen, schließen, umschalten (stehen nach `wpla:widget-ready` zur Verfügung; `open()` zeigt einen ausgeblendeten Button wieder an) |
| `WPLA.get( id )` | aktueller Wert einer Funktion |
| `WPLA.set( id, value, opts )` | setzt eine Funktion |
| `WPLA.setMany( values, opts )` | setzt mehrere Funktionen gleichzeitig |
| `WPLA.reset( opts )` | setzt alle Einstellungen zurück und löscht den gespeicherten Zustand |
| `WPLA.getState()` | Kopie des gesamten Zustands (Funktions-ID → Wert) |
| `WPLA.subscribe( callback )` | `callback( state, prevState, changedIds, opts )`; gibt eine Funktion zum Abmelden zurück |
| `WPLA.isProfileActive( id )` | prüft, ob ein Profil aktiv ist |
| `WPLA.toggleProfile( id, opts )` | schaltet ein Profil ein oder setzt seine Funktionen zurück |

Weitere Member: `WPLA.version`, `WPLA.config`, `WPLA.features`, `WPLA.profiles`, `WPLA.tools`.

```js
document.addEventListener( 'wpla:ready', () => {
	WPLA.set( 'text-size', 2 );
} );
```

### Ereignisse (auf `document`)

| Ereignis | Zeitpunkt |
|---|---|
| `wpla:ready` | Kern-API ist verfügbar (`detail.version`) |
| `wpla:change` | Zustand hat sich geändert (`detail.state`, `detail.prevState`, `detail.changed`, `detail.opts`) |
| `wpla:widget-ready` | Button und Bedienfeld sind eingebunden |
| `wpla:tools-ready` | Werkzeuge (z. B. Vorlesen, Lesemaske) sind geladen (`detail.tools`) |

### Eigene Auslöser für das Bedienfeld

Folgende Elemente öffnen und schließen das Bedienfeld, z. B. ein Menüeintrag:

- Elemente mit der Klasse `wpla-open`
- Links mit `href` auf `#wpla-open` (`a[href$="#wpla-open"]`); zeigt der Link auf eine andere Seite (z. B. `/kontakt/#wpla-open`), wird diese aufgerufen und öffnet das Bedienfeld dort
- Elemente mit dem Attribut `data-wpla-open`
- die Adresse mit dem Fragment `#wpla-open`, z. B. `https://example.org/#wpla-open` (das Fragment wird nach dem Öffnen aus der Adresse entfernt)

```html
<a href="#wpla-open">Anzeige anpassen</a>
```

### Markierungen im Seiteninhalt

- `data-wpla-ignore`: Das Element und sein Inhalt werden von den Anpassungen nicht verändert (auch per Einstellung „Ausgeschlossene Bereiche“ setzbar).
- `.wpla-keep-font`: Das Element behält seine Schrift (wie bei Code-Blöcken und Symbolschriften); sinnvoll für eigene Symbolschriften.

### Gestaltung per CSS

Das Bedienfeld liegt in einem Shadow DOM (`<wpla-widget>`, offen). Von außen lassen sich diese Teile per `::part()` ansprechen: `root`, `trigger`, `trigger-wrap`, `panel`, `header`, `profile`, `tile`, `card`, `footer`.

```css
wpla-widget::part(trigger) {
	box-shadow: none;
}
```

Die Anpassungen setzen Klassen der Form `wpla-*` am `<html>`-Element sowie CSS-Variablen `--wpla-*`.

### Konfiguration als JSON

Die Konfiguration steht als `<script type="application/json" id="wpla-config">` im Seitenquelltext und wird vom Kernskript gelesen. Sie lässt sich über `wpla_frontend_config` anpassen. Das Skript ist kein ausführbarer Code und braucht deshalb keine Ausnahme in einer Content-Security-Policy.

### Hinweise zur Content-Security-Policy

- Alle Skripte, Stile, Schriften und Symbole werden von Ihrer eigenen Domain geladen; es sind keine Fremd-Hosts freizugeben.
- Das Plugin verwendet weder `eval()` noch `new Function()` und keine externen Verbindungen (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`). Das prüft `npm run test:static` (siehe Tests).
- Der JSON-Konfigurationsblock wird mit `wp_print_inline_script_tag()` ausgegeben; Attribute wie `nonce` lassen sich über den WordPress-Filter `wp_inline_script_attributes` ergänzen. Das Bedienfeld setzt Stile über CSS-Dateien und über Eigenschaften direkt am Element (`element.style`), nicht über `style`-Attribute im HTML-Code.
- Das Plugin setzt die Attribute `data-no-optimize`, `data-no-defer`, `data-noptimize`, `data-cfasync="false"`, `data-no-minify` und `nowprocket` auf seine Skripte, damit gängige Optimierungs- und Caching-Plugins sie nicht verschieben oder zusammenfassen.

## Kompatibilität

- Getestet mit den Themes Ipsum, Twenty Twenty-Five, Twenty Twenty-One, Astra, GeneratePress, Kadence, OceanWP und Hello Elementor.
- Aktuelle Versionen gängiger Browser (Chrome/Edge, Firefox, Safari). Fehlen Popover- oder Dialog-Funktionen, greift ein Ersatz ohne diese Funktionen.
- Funktioniert mit Seiten-Caching, weil die Besuchereinstellungen ausschließlich im Browser liegen.
- Das Widget erscheint nicht im Admin-Bereich, bei AJAX- und REST-Anfragen, in Feeds, im Customizer und in der Vorschau gängiger Page-Builder.

Bekannte Einschränkungen:

- Ton in eingebetteten Playern (iframes, z. B. YouTube) kann nicht stummgeschaltet werden.
- Text innerhalb von iframes und in Shadow DOMs von Drittanbietern wird nicht skaliert oder umgestaltet.
- Medien, die über die Web Audio API abgespielt werden, werden von „Ton stummschalten“ nicht erfasst.
- Auf Inhalte anderer Ursprünge (Cross-Origin) hat das Plugin keinen Zugriff.
- „Vorlesen“ benötigt eine auf dem Gerät installierte Stimme; ohne sie ist die Funktion nicht verfügbar.
- Die Anpassungen verändern das Aussehen der Seite. Layouts, die stark von festen Größen abhängen, können bei großer Schrift anders umbrechen.

## Übersetzungen

Die Quellsprache ist Englisch. Mitgeliefert werden Deutsch (Du-Form, `de_DE`) und Deutsch (Sie-Form, `de_DE_formal`). Andere deutsche Varianten (z. B. `de_AT`, `de_CH`) greifen auf die mitgelieferten deutschen Texte zurück. Die Oberfläche des Bedienfelds folgt der Sprache der Website. Übersetzungsvorlage: `languages/localaccessible.pot`.

## Tests

Ausführliche Anleitung: [tests/README.md](tests/README.md). Kurz: `npm run test:static` prüft, dass die ausgelieferten Dateien keine Adressen anderer Server, Netzwerk-APIs oder Cookie-Zugriffe enthalten; `npm run test:e2e` prüft im Browser (Playwright, axe-core) unter anderem, dass keine Anfragen an andere Server und keine Cookies entstehen und dass sich das Bedienfeld per Tastatur bedienen lässt. Automatische Tests ersetzen keine manuelle Prüfung mit Screenreadern, Tastatur und Vergrößerung.

## Lizenz

- Plugin: GPL-2.0-or-later, siehe [LICENSE](LICENSE).
- Schriften: OpenDyslexic und Atkinson Hyperlegible stehen unter der SIL Open Font License 1.1. Die Lizenztexte liegen in `assets/fonts/opendyslexic/OFL.txt` und `assets/fonts/atkinson-hyperlegible/OFL.txt`.

## Weitere Dokumente

- [docs/Wettbewerbsanalyse.md](docs/Wettbewerbsanalyse.md): Funktionsvergleich mit 19 Produkten, Datenschutzmodelle, Einordnung der Kritik an Overlays
- [docs/Datenschutz.md](docs/Datenschutz.md): Datenblatt für Datenschutzbeauftragte
- [docs/WordPress-org.md](docs/WordPress-org.md): Einreichung im WordPress.org-Plugin-Verzeichnis und Veröffentlichung neuer Versionen per SVN
