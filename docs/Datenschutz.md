# Datenschutz – Datenblatt für Datenschutzbeauftragte

Dieses Dokument beschreibt, welche Daten WP LocalAccessible (Version 1.0.0) verarbeitet, wo sie liegen und wie lange. Es richtet sich an Datenschutzbeauftragte und Website-Betreiber. Die Angaben gelten für das Plugin selbst, nicht für WordPress, das Theme oder andere Plugins.

> **Keine Rechtsberatung.** Die rechtlichen Hinweise in diesem Dokument (Abschnitt 8) fassen öffentliche Quellen zusammen und ersetzen keine Prüfung des Einzelfalls durch eine Rechtsanwältin, einen Rechtsanwalt oder Ihre Datenschutzbeauftragte bzw. Ihren Datenschutzbeauftragten.

## 1 Kurzfassung

| Punkt | Angabe |
|---|---|
| Verarbeitung von Besucherdaten auf dem Server | keine |
| Cookies | keine (das Plugin liest und setzt keine Cookies) |
| Anfragen an Server Dritter | keine |
| Anfragen vom Widget an den eigenen Server | keine |
| Schriften, Symbole, Skripte, Stile | werden vom eigenen Server ausgeliefert (im Plugin-Ordner) |
| Speicherung im Browser | Web Storage (`sessionStorage`, nach ausdrücklichem Wunsch der Besucherin oder des Besuchers oder im Modus „Immer auf dem Gerät der Besuchenden merken“ `localStorage`) |
| Inhalt der Speicherung | nur Einstellungswerte (und bei `localStorage` das Ablaufdatum) |
| Statistik, Tracking | keine |
| Vorlesen | nur mit Stimmen, die auf dem Gerät installiert sind |

## 2 Verarbeitung auf dem Server

Das Plugin verarbeitet auf Ihrem Server **keine Daten über Besucherinnen und Besucher**. Es gibt keinen Endpunkt, an den das Widget Daten sendet, keine AJAX-, REST- oder Formularschnittstelle für Besuchereinstellungen und keine Protokollierung der Nutzung.

Was das Plugin auf dem Server speichert, sind ausschließlich die Einstellungen der Website-Betreiber (eine WordPress-Option, z. B. Position, Farben, angebotene Funktionen, Speichermodus). Sie enthalten keine personenbezogenen Daten von Besucherinnen und Besuchern. Bei der Deinstallation wird die Option gelöscht, sofern die Einstellung „Beim Löschen des Plugins alle Plugin-Einstellungen löschen“ aktiv ist (Standard).

Die Konfiguration des Widgets steht beim Seitenaufruf als JSON-Block im HTML der Seite (`<script type="application/json" id="wpla-config">`). Sie enthält nur Einstellungen der Betreiber.

Unberührt bleibt, dass der Webserver beim Abruf der Plugin-Dateien (Skripte, Stile, Schriften) wie bei jeder anderen Datei übliche Zugriffsprotokolle schreiben kann, etwa IP-Adresse und Zeitpunkt. Das ist Sache der Serverkonfiguration.

## 3 Speicherung im Browser

Alle Einstellungen, die Besucherinnen und Besucher im Bedienfeld wählen, werden im Browser berechnet und angewendet. Zum Merken verwendet das Plugin Web Storage. Es gibt zwei Schlüssel.

| Schlüssel | Speicherort | Inhalt | Wann |
|---|---|---|---|
| `wpla_prefs_v1` | `sessionStorage` oder `localStorage` (je nach Modus) | JSON mit der Version des Formats (`v`), den vom Standard abweichenden Einstellungswerten (`s`) und bei `localStorage` dem Ablaufzeitpunkt (`e`) | erst nachdem die Besucherin oder der Besucher eine Einstellung ändert |
| `wpla_hidden_v1` | nur `sessionStorage` | der Wert `1` | nur wenn die Besucherin oder der Besucher den Button ausblendet (Option „Besuchenden erlauben, die Schaltfläche auszublenden“) |

Beispiel für den Inhalt von `wpla_prefs_v1` im `localStorage`: `{"v":1,"s":{"text-size":2,"contrast":"high"},"e":1767225600000}`. Die Einträge enthalten **keine Kennung**, keine IP-Adresse, keine Seitenadresse und keinen Verlauf. Werden alle Einstellungen wieder auf ihren Standardwert gesetzt, wird der Eintrag gelöscht.

### Speichermodi

Betreiber legen den Modus unter Einstellungen → WP LocalAccessible → Allgemein („Speicherung der Einstellungen von Besuchenden“) fest.

| Modus | Verhalten |
|---|---|
| **Bis zum Schließen des Tabs; Besuchende können das Merken ihrer Einstellungen wählen** (Standard) | Die Einstellungen liegen im `sessionStorage` und werden beim Schließen des Tabs gelöscht. Nur wenn die Besucherin oder der Besucher im Bedienfeld „Einstellungen auf diesem Gerät merken“ ankreuzt, liegen sie im `localStorage`, mit Ablaufdatum. Wird das Häkchen entfernt, wandern sie wieder in den `sessionStorage`. |
| **Bis zum Schließen des Tabs** | `sessionStorage`; Löschung beim Schließen des Tabs. |
| **Immer auf dem Gerät der Besuchenden merken** | `localStorage` für den eingestellten Zeitraum, ohne dass die Besucherin oder der Besucher das ausdrücklich verlangt. Dieser Modus braucht eine eigene rechtliche Bewertung (Abschnitt 8). |
| **Nicht speichern (Einstellungen gehen beim Seitenwechsel verloren)** | Es wird nichts gespeichert; die Einstellungen gelten nur für den aktuellen Seitenaufruf. |

In jedem Modus gilt: Vor der ersten Änderung durch die Besucherin oder den Besucher wird nichts geschrieben. Stehen `localStorage` oder `sessionStorage` nicht zur Verfügung (z. B. blockiert), fällt das Plugin auf den jeweils verfügbaren Speicher bzw. auf „keine Speicherung“ zurück und funktioniert weiter.

### Lebensdauer

- `sessionStorage`: bis zum Schließen des Browser-Tabs.
- `localStorage`: bis zum Ablaufdatum. Es wird bei jeder Änderung neu gesetzt und beträgt 1 bis 365 Tage (Standard 30 Tage), gerechnet ab der letzten Änderung. Abgelaufene oder ungültige Einträge werden beim nächsten Besuch gelöscht und nicht angewendet.
- Zwischen offenen Tabs derselben Website werden gemerkte Einstellungen über das Browserereignis `storage` abgeglichen; auch das geschieht nur im Browser.

### Löschung

- Schaltfläche **Alle Einstellungen zurücksetzen** im Bedienfeld: löscht beide Schlüssel in beiden Speichern sofort.
- Schließen des Tabs: löscht `sessionStorage`.
- Löschen der Websitedaten in den Browsereinstellungen.
- Ändert ein Betreiber den Speichermodus, werden Einträge, die nicht mehr zum Modus passen, beim nächsten Besuch entfernt.

Da Daten auf dem Gerät nicht vom Server aus gelöscht werden können, ist die Dauer begrenzt.

## 4 Cookies

Das Plugin setzt und liest keine Cookies. Es gibt keinen Zugriff auf `document.cookie` in den ausgelieferten Dateien. Das prüft der automatische Test des Repositorys (siehe Abschnitt 9).

## 5 Anfragen an Dritte, Schriften und Symbole

- Alle Skripte, Stile, Schriften und Symbole werden von Ihrer eigenen Domain ausgeliefert. Es gibt kein CDN, keine Webfonts von Drittanbietern, keine eingebundenen Bilder oder Frames von anderen Servern.
- Die Schriften **Atkinson Hyperlegible** und **OpenDyslexic** liegen im Plugin-Ordner (`assets/fonts/`, Lizenz SIL OFL 1.1) und werden nur geladen, wenn eine Besucherin oder ein Besucher sie auswählt. Die Symbole sind als SVG im Plugin enthalten.
- Das Plugin enthält keinen Code für Netzwerkzugriffe zu anderen Servern. Die ausgelieferten PHP-, JS-, CSS-, SVG- und JSON-Dateien werden in einem statischen Test auf fremde Adressen, `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource` und Cookie-Zugriffe durchsucht. Ein Browsertest prüft, dass beim Aufruf einer Seite und beim Einschalten aller Funktionen keine Anfragen an andere Server entstehen.
- Das Plugin enthält keinen eigenen Update-Mechanismus und keine Lizenzprüfung.

## 6 Vorlesen

Die Funktion „Vorlesen“ nutzt die Web Speech API des Browsers (`speechSynthesis`). Das Plugin verwendet **nur Stimmen, die der Browser als lokal meldet** (`SpeechSynthesisVoice.localService === true`; Ausnahme: Firefox meldet lokale Stimmen von speech-dispatcher unter Linux als nicht lokal, sie werden deshalb ausdrücklich zugelassen). Die Stimme wird beim Vorlesen ausdrücklich gesetzt.

Hintergrund: Manche Browser bieten zusätzlich Online-Stimmen an, bei denen der Text an einen Server des Browserherstellers gesendet wird, etwa die Stimmen mit dem Namen „Google …“ in Chrome (z. B. „Google Deutsch“) oder „… Online“ in Microsoft Edge. Ohne ausdrückliche Stimmenwahl kann ein Browser eine solche Stimme automatisch auswählen, wenn auf dem Gerät keine passende lokale Stimme für die Sprache installiert ist. Das Plugin schließt diese Stimmen aus. Ist keine lokale Stimme für die Sprache der Seite verfügbar, wird die Funktion nicht angeboten oder liest nicht vor; der Text wird in keinem Fall an einen Sprachdienst gesendet.

Die Aussage gilt für die Stimmen, die der Browser zur Verfügung stellt; wie ein Betriebssystem seine lokale Stimme betreibt, liegt außerhalb des Plugins.

## 7 Statistik, Tracking und Aufzeichnungswerkzeuge

- Das Plugin erfasst nicht, ob und wie das Widget genutzt wird. Es gibt keine Ereignisse, keine Zähler und keine Übertragung.
- Das Widget erkennt keine Hilfstechnologien und leitet aus der Nutzung keine Eigenschaften der Besucherin oder des Besuchers ab.
- **Aufzeichnungswerkzeuge:** Setzen Sie auf Ihrer Website Werkzeuge für Sitzungsaufzeichnung oder Heatmaps ein, können diese die Klassen auswerten, die das Widget am `<html>`-Element setzt (Form `wpla-…`, z. B. für eine gewählte Schrift oder einen Kontrast), sowie die Darstellung der Seite. Daraus lassen sich Einstellungen und damit unter Umständen sensible Rückschlüsse ablesen. Berücksichtigen Sie das bei der Auswahl und Konfiguration solcher Werkzeuge, etwa indem Sie die Klassen ausnehmen oder die Aufzeichnung auf bestimmte Seiten beschränken.

## 8 Rechtliche Hinweise (keine Rechtsberatung)

**Keine Rechtsberatung.** Die folgende Übersicht gibt wieder, wie das Plugin auf rechtliche Anforderungen ausgerichtet ist und welche Quellen dafür herangezogen wurden. Sie ist weder vollständig noch eine Zusicherung.

### 8.1 Personenbezug

Auf dem Server fallen durch das Plugin keine personenbezogenen Daten von Besucherinnen und Besuchern an. Im Browser gespeicherte Einstellungswerte enthalten keine Kennung. Ob die Einstellungen im Einzelfall Rückschlüsse auf eine Person zulassen, hängt von der Gesamtumgebung ab; Informationen zu Behinderungen gelten als sensibel. Das Plugin überträgt sie nicht.

### 8.2 Speicherung auf dem Endgerät: § 25 TDDDG

§ 25 Abs. 1 TDDDG verlangt für das Speichern von Informationen auf dem Endgerät und den Zugriff darauf grundsätzlich eine Einwilligung. Abs. 2 Nr. 2 nimmt Speicherung und Zugriff aus, die unbedingt erforderlich sind, damit der Anbieter einen vom Nutzer ausdrücklich gewünschten digitalen Dienst zur Verfügung stellen kann.

Die Datenschutzkonferenz (DSK) hat in der **Orientierungshilfe Digitale Dienste (Version 1.2, Stand November 2024)** festgehalten:

- Die Vorschrift ist technikneutral und gilt auch für Web-Storage-Objekte (Local- und Session-Storage), unabhängig davon, ob die Informationen personenbezogen sind (Rn. 21, 26).
- Zusatzfunktionen, etwa Spracheinstellungen, werden von Nutzenden erst „gewünscht“, wenn sie diese ausdrücklich in Anspruch nehmen (Rn. 74, 76).
- „Unbedingt erforderlich“ wird eng verstanden. Die DSK prüft insbesondere (Rn. 79, 95): **Zeitpunkt** (Speichern und Auslesen beginnen erst, wenn die Funktion tatsächlich genutzt wird), **Inhalt** (nur, was die Funktion zwingend braucht), **Dauer** (nur so lange wie erforderlich; Session-Cookies sind eher erforderlich als langlebige) und **Zugriff** (technisch nur der Betreiber).
- Wegen der fehlenden Löschmöglichkeit auf dem Endgerät ist eine begrenzte Speicherdauer vorzusehen (Rn. 142–143).

Die Artikel-29-Datenschutzgruppe (WP 194, Abschnitt 3.6, „UI customization cookies“) sieht Einstellungen zur Darstellung nur dann als ausdrücklich gewünscht an, wenn der Nutzer das Speichern verlangt hat, und ohne zusätzliche Information nur für die Dauer einer Sitzung (oder wenige Stunden darüber). Ein deutlicher Hinweis an prominenter Stelle kann für ein längeres Merken genügen.

Der Europäische Datenschutzausschuss (EDPB, Leitlinien 2/2023) führt aus, dass die Verarbeitung von im Browser gespeicherten Informationen durch den Browser selbst keinen „Zugriff“ im Sinne von Art. 5 Abs. 3 der ePrivacy-Richtlinie darstellt, solange die Informationen das Gerät nicht verlassen. Werden sie (oder davon abgeleitete Informationen) ausgelesen und übertragen, kann die Vorschrift greifen.

### 8.3 Wie das Plugin dazu gestaltet ist

Die Gestaltung des Plugins orientiert sich an diesen Kriterien:

| Kriterium | Umsetzung |
|---|---|
| Zeitpunkt | Es wird erst nach der ersten Änderung durch die Besucherin oder den Besucher geschrieben, nicht beim Seitenaufruf. |
| Inhalt | Nur Einstellungswerte, die vom Standard abweichen, und bei `localStorage` das Ablaufdatum. Keine Kennung, keine Seitenadresse. |
| Dauer | Standard: `sessionStorage` (bis zum Schließen des Tabs). Längeres Merken nur nach ausdrücklichem Wunsch (Ankreuzfeld) und mit Ablaufdatum (1 bis 365 Tage, einstellbar). |
| Zugriff | Die Daten verlassen den Browser nicht und werden nicht an den Server gesendet. Es gibt keine Cookies, die bei jeder Anfrage mitgesendet würden. |
| Löschung | Schaltfläche „Alle Einstellungen zurücksetzen“, Schließen des Tabs, Löschen der Websitedaten. |

Ob im Einzelfall die Ausnahme nach § 25 Abs. 2 Nr. 2 TDDDG greift, ist **von Ihnen zu beurteilen**.

- Im Standardmodus und im Modus „Bis zum Schließen des Tabs“ liegt die Speicherung im Rahmen der Kriterien zu Zeitpunkt und Dauer; das längere Merken im Standardmodus erfolgt nur nach der ausdrücklichen Auswahl der Besucherin oder des Besuchers.
- Der Modus „Immer auf dem Gerät der Besuchenden merken“ speichert über die Sitzung hinaus, ohne dass die Besucherin oder der Besucher dies ausdrücklich verlangt hat. Nach der in 8.2 dargestellten Auffassung kann dafür eine Einwilligung nötig sein. Wählen Sie diesen Modus nur nach eigener rechtlicher Prüfung. Die Einstellungsseite weist auf diese Notwendigkeit hin.
- Im Modus „Nicht speichern“ wird nichts gespeichert; § 25 TDDDG ist dann für das Plugin nicht einschlägig.

Sie sollten die Bewertung dokumentieren (z. B. im Verzeichnis der Verarbeitungstätigkeiten oder in der Datenschutzerklärung).

### 8.4 Gesetzgebung

Die EU-Kommission hat im November 2025 mit dem „Digital Omnibus“ vorgeschlagen, die Regeln zu Endgeräten in einen neuen Art. 88a DSGVO zu verschieben. Nach den gesichteten Quellen (Stand Dezember 2026) war das Verfahren nicht abgeschlossen. Prüfen Sie den Stand zum Zeitpunkt Ihrer Bewertung.

## 9 Außerhalb des Plugins

Folgendes geschieht unabhängig von diesem Plugin und ist in der eigenen Bewertung der Website zu berücksichtigen:

- **WordPress-Kern:** Die Installation fragt in regelmäßigen Abständen bei api.wordpress.org nach Updates; dabei wird u. a. die Liste der installierten Plugins (auch dieses Plugins) übermittelt. Das ist eine Verbindung vom Server der Website, nicht vom Browser der Besucher.
- **Emojis:** Fehlt dem Browser die Unterstützung für Emojis, lädt WordPress Emoji-Bilder von s.w.org. Das lässt sich in WordPress über Filter (`emoji_url`, `emoji_svg_url`) oder entsprechende Plugins abstellen.
- **Gravatar:** Kommentarfunktion und Profile können Bilder von Gravatar laden.
- **Theme und andere Plugins:** Sie können weitere externe Ressourcen laden (Schriften, Karten, Videos, Skripte).
- **iframes und Einbettungen:** Das Widget kann Inhalte in iframes nicht beeinflussen; dort gelten die Regeln des eingebetteten Dienstes.

## 10 Textvorschlag für die Datenschutzerklärung

WordPress bietet unter **Einstellungen → Datenschutz → Hilfe zur Datenschutzerklärung** Textvorschläge von Plugins an. WP LocalAccessible liefert dort einen Abschnitt, der sich nach der Konfiguration richtet (Speichermodus, Speicherdauer, Vorlesen, Ausblenden). Ändern Sie die Konfiguration, meldet WordPress eine geänderte Empfehlung.

Beispiel für den Standardmodus mit 30 Tagen (sinngemäß der Vorschlag im Plugin):

> **Anzeige- und Lesehilfen**
>
> Diese Website bietet optionale Anzeige- und Lesehilfen an, zum Beispiel größere Schrift, stärkere Kontraste oder eine Leselinie. Die dort gewählten Einstellungen werden ausschließlich in Ihrem Browser verarbeitet. Sie werden weder an uns noch an Dritte übertragen, es werden keine Cookies gesetzt und keine Nutzungsstatistiken erhoben.
>
> Ihre Einstellungen werden im Session-Speicher Ihres Browsers gehalten und beim Schließen des Browser-Tabs gelöscht. Nur wenn Sie „Einstellungen auf diesem Gerät merken“ wählen, werden sie stattdessen für 30 Tage nach Ihrer letzten Änderung im lokalen Speicher Ihres Browsers abgelegt. Wenn Sie den Button der Anzeigehilfen ausblenden, wird diese Auswahl bis zum Schließen des Browser-Tabs im Session-Speicher Ihres Browsers gehalten. Sie können die gespeicherten Einstellungen jederzeit mit „Alle Einstellungen zurücksetzen“ im Bedienfeld oder durch Löschen der Websitedaten in Ihrem Browser entfernen.
>
> Die Vorlesefunktion nutzt ausschließlich auf Ihrem Gerät installierte Stimmen. Der Text wird nicht an Online-Sprachdienste gesendet.

Der Vorschlag im Plugin enthält außerdem einen kurzen technischen Hinweis für Betreiber (die Schlüssel `wpla_prefs_v1` und `wpla_hidden_v1`). Passen Sie den Text an Ihre Website an und ergänzen Sie Angaben zur Rechtsgrundlage nach Ihrer Bewertung.

## 11 Prüfung

Das Repository enthält Tests, die diese Aussagen stützen (siehe `tests/README.md`):

- `npm run test:static`: durchsucht alle ausgelieferten Dateien nach Adressen anderer Server, Netzwerk-APIs und Cookie-Zugriffen.
- `npm run test:e2e`: ruft eine Seite im Browser auf und prüft, dass keine Anfragen an andere Server und keine Cookies entstehen, dass vor der ersten Einstellung nichts im Browser gespeichert wird und dass „Zurücksetzen“ alles wieder entfernt.

Automatische Tests ersetzen keine eigene Prüfung in Ihrer Umgebung, insbesondere wenn Theme, Caching- oder Sicherheits-Plugins zusätzliche Skripte einbinden.

## 12 Quellen

- DSK, Orientierungshilfe Digitale Dienste, Version 1.2: <https://datenschutzkonferenz-online.de/media/oh/OH_Digitale_Dienste.pdf>
- § 25 TDDDG: <https://www.gesetze-im-internet.de/ttdsg/__25.html>
- Artikel-29-Datenschutzgruppe, Stellungnahme 04/2012 (WP 194): <https://datenschutz.hessen.de/sites/datenschutz.hessen.de/files/2022-11/wp_194.pdf>
- EDPB, Leitlinien 2/2023 zum technischen Anwendungsbereich von Art. 5 Abs. 3 der ePrivacy-Richtlinie: <https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf>
- MDN, `SpeechSynthesisVoice.localService`: <https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService>
- W3C, Web Speech API: <https://webaudio.github.io/web-speech-api/>
- WordPress: Textvorschläge für die Datenschutzerklärung: <https://developer.wordpress.org/plugins/privacy/suggesting-text-for-the-site-privacy-policy/>
- Weitere Quellen und ein Vergleich mit anderen Produkten: [Wettbewerbsanalyse.md](Wettbewerbsanalyse.md)
