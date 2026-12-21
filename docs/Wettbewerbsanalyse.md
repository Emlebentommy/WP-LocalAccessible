# Wettbewerbsanalyse

Vergleich von WP LocalAccessible mit 19 Produkten, die Besucherinnen und Besuchern Anzeige- und Lesehilfen anbieten. Stand: Dezember 2026.

## Inhalt

1. [Ziel und Vorgehen](#1-ziel-und-vorgehen)
2. [Untersuchte Produkte](#2-untersuchte-produkte)
3. [Funktionsmatrix](#3-funktionsmatrix)
4. [Profile im Vergleich](#4-profile-im-vergleich)
5. [Einstellungen für Website-Betreiber](#5-einstellungen-für-website-betreiber)
6. [Datenschutzmodelle](#6-datenschutzmodelle)
7. [Kritik an Overlays und rechtliche Einordnung](#7-kritik-an-overlays-und-rechtliche-einordnung)
8. [Abgeleiteter Funktionsumfang von WP LocalAccessible](#8-abgeleiteter-funktionsumfang-von-wp-localaccessible)
9. [Quellen](#9-quellen)

## 1 Ziel und Vorgehen

Ziel der Analyse war, den Funktionsumfang und die Datenschutzmodelle vergleichbarer Produkte zu erfassen, um daraus den Umfang von WP LocalAccessible abzuleiten: welche Funktionen Besucherinnen und Besucher erwarten können, welche Einstellungen Website-Betreiber brauchen und was bewusst nicht umgesetzt wird.

**Stand:** Dezember 2026. Die Angaben der Hersteller ändern sich; sie sind eine Momentaufnahme.

**Quellen:**

- Herstellerdokumentation und Hilfe-Center
- Seiten und Einträge auf wordpress.org
- der Quellcode frei verfügbarer Plugins (heruntergeladene Versionen, auf externe Adressen, Cookies und Speichernutzung geprüft)
- öffentliche Dokumente von Behörden, Verbänden und Gerichten

**Kennzeichnung in den Tabellen:**

- ✓ = Funktion laut Quelle vorhanden
- – = Funktion laut Quelle nicht vorhanden bzw. nicht gefunden
- ? = **nicht verifiziert** (Quelle nicht erreichbar, widersprüchlich oder unvollständig)

Funktionen kostenpflichtiger Stufen (Pro-Versionen) werden mitgezählt, wenn sie in der Herstellerdokumentation beschrieben sind. Nicht alle Produkte lassen sich ohne Konto oder Lizenz im Betrieb prüfen; bei Produkten ohne frei einsehbaren Quelltext beruhen die Angaben auf der Dokumentation des Herstellers und nicht auf eigener Messung. Die Tabellen bewerten keine Qualität der Umsetzung; ein Häkchen sagt nur, dass es die Funktion gibt.

Die Spalte **WPLA** in den Tabellen zeigt den Stand von WP LocalAccessible 1.0.0. Sie ist in der Summe Σ nicht enthalten.

## 2 Untersuchte Produkte

Abkürzungen: AB = accessiBe, UW = UserWay, EW = EqualWeb, AE = AudioEye, EQ = Equally AI, AL = Ally (Elementor), AIO = All in One Accessibility (Skynet Technologies), EA = Eye-Able, RM = Recite Me, RB = Readabler, OT = OneTap, AY = AccessiYes, SI = Sienna, RA = Real Accessibility, WE = Welcoma, WAH = WP Accessibility Helper, WPA = WP Accessibility (Joe Dolson), OCA = One Click Accessibility (veraltet), BVI = Button visually impaired.

„Auslieferung“ bezeichnet, woher die Dateien des Bedienfelds beim Seitenaufruf geladen werden. „Speicherung“ bezeichnet, wo die Einstellungen der Besucherin oder des Besuchers im Browser liegen. Die Angaben zur Speicherung stammen, soweit nicht anders vermerkt, aus Herstellerdokumentation oder Quellcode.

| Kürzel | Produkt | Art | Auslieferung | Speicherung |
|---|---|---|---|---|
| AB | accessiBe (accessWidget) | Overlay (SaaS), kostenpflichtig; WordPress-Plugin als Verbindung | Hersteller-CDN (acsbapp.com) | laut Hilfe-Center Web Storage, keine Cookies; Aussagen teils widersprüchlich |
| UW | UserWay | Overlay (SaaS), Freemium; WordPress-Plugin als Verbindung | Hersteller-CDN (cdn.userway.org) | laut Hilfe-Center Web Storage (local und/oder session), keine persistenten Cookies |
| EW | EqualWeb | Overlay (SaaS), Freemium; WordPress-Plugin | Hersteller-CDN (cdn.equalweb.com); Menü, Stile und Nutzungsstatistik von access.equalweb.com | unklar (nicht dokumentiert) |
| AE | AudioEye | SaaS: automatische Eingriffe und Besucher-Toolbar | Hersteller-CDN (audioeye-services.com) | laut Hilfe-Center localStorage; Cookies nach Herstellerangabe entfernt |
| EQ | Equally AI | Overlay (SaaS), Freemium; WordPress-Plugin | Hersteller-Server (Script-Adresse als WordPress-Option gespeichert) | laut Hilfe-Center localStorage |
| AL | Ally (Elementor) | WordPress-Plugin, das die Website mit dem Elementor-Dienst verbindet (Konto nötig) | Hersteller-CDN (cdn.elementor.com) | ? |
| AIO | All in One Accessibility (Skynet Technologies) | Overlay (SaaS), kostenpflichtig; WordPress-Plugin als Verbindung | Hersteller-Server (skynettechnologies.com) | ? |
| EA | Eye-Able Assist | SaaS-Widget; wahlweise auf eigenem Server betreibbar | Standard: Hersteller-CDN in der EU (eye-able-cdn.com); alternativ eigener Server | localStorage und sessionStorage, keine Cookies (Herstellerangabe) |
| RM | Recite Me | Cloud-Toolbar (SaaS), Abonnement | Hersteller-Cloud | Cookies (Recite.Persist, Recite.Preferences, je 365 Tage); localStorage auf Anfrage |
| RB | Readabler | kommerzielles WordPress-Plugin (CodeCanyon) | Website (nicht verifiziert); optionale externe Dienste (u. a. Google Text-to-Speech, Online-Wörterbuch) | ? |
| OT | OneTap | WordPress-Plugin, Freemium | lokal (im Quellcode geprüft) | localStorage; Ausblenden über sessionStorage bzw. localStorage mit Ablaufzeit |
| AY | AccessiYes | WordPress-Plugin, kostenlos | lokal (im Quellcode geprüft) | localStorage; Cookie als Ersatz, wenn localStorage nicht verfügbar ist |
| SI | Sienna | Open-Source-JavaScript-Widget (MIT) | Standard: jsDelivr-CDN (Drittanbieter); Sprachdateien werden nachgeladen | localStorage; Cookie (365 Tage) als Ersatz |
| RA | Real Accessibility | WordPress-Plugin, kostenlos | lokal (nach Herstellerangabe keine Anfragen an andere Server) | localStorage, zusätzlich sessionStorage (Zweck nicht verifiziert); keine Cookies |
| WE | Welcoma | WordPress-Plugin, kostenlos mit Pro-Erweiterung | lokal; optionales Wörterbuch (standardmäßig aus) sendet das gewählte Wort an api.welcoma.app | localStorage |
| WAH | WP Accessibility Helper | WordPress-Plugin, kostenlos mit Pro-Version | lokal (im Quellcode geprüft) | Cookies (wahFontColor, wahBgColor, 14 Tage) für die Kontrastwahl; übrige Schalter nicht dauerhaft |
| WPA | WP Accessibility | WordPress-Plugin (Open Source), Schwerpunkt Korrekturen, optionale Toolbar | lokal (im Quellcode geprüft) | Sitzungs-Cookies (a11y-*) |
| OCA | One Click Accessibility | veraltete Toolbar, noch als „Legacy“-Modul in Ally enthalten | lokal (im Quellcode geprüft) | localStorage (`pojo-a11y`) mit Ablaufzeit (Standard 12 Stunden) |
| BVI | Button visually impaired | WordPress-Plugin, kostenlos (Version für Sehbehinderte) | lokal (im Quellcode geprüft) | Cookies (`bvi_*`, 30 Tage) |

Zusätzlich wurden für den Überblick weitere Produkte gesichtet (u. a. ReachDeck, ReadSpeaker webReader, FACIL'iti, iubenda, Max Access, AccessGO, Hürdenlos.Assist, navable). Sie wurden nicht in die Funktionsmatrix aufgenommen.

## 3 Funktionsmatrix

Legende: ✓ vorhanden, – nicht vorhanden bzw. nicht gefunden, ? nicht verifiziert. Σ ✓ zählt die Häkchen der 19 untersuchten Produkte (ohne WPLA); Einträge mit „?“ werden nicht mitgezählt; die tatsächliche Zahl kann deshalb höher sein.

#### Text und Typografie

| Funktion | AB | UW | EW | AE | EQ | AL | AIO | EA | RM | RB | OT | AY | SI | RA | WE | WAH | WPA | OCA | BVI | **WPLA** | Σ ✓ (von 19) |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Schriftgröße | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 19 |
| Seiteninhalt skalieren (Zoom) | ✓ | – | ? | – | ✓ | – | ✓ | ✓ | – | ✓ | – | – | – | – | ✓ | – | – | – | – | – | 6 |
| Zeilenabstand | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | ✓ | ✓ | 16 |
| Zeichen- und Wortabstand | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | ✓ | ✓ | 15 |
| Schriftstärke | – | – | ? | – | – | – | – | – | – | – | ✓ | ✓ | ✓ | – | ✓ | – | – | – | – | ✓ | 4 |
| Textausrichtung | ✓ | ✓ | ? | – | – | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | – | ✓ | ✓ | – | – | – | – | ✓ | 10 |
| Lesefreundliche Schrift | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | 16 |
| Legasthenie-Schrift (z. B. OpenDyslexic) | – | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | – | – | – | – | ✓ | 12 |
| Links hervorheben oder unterstreichen | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ? | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | 17 |
| Überschriften hervorheben | ✓ | – | ✓ | ✓ | ✓ | – | ✓ | ? | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | ✓ | 11 |
| Textlupe | ✓ | – | ✓ | – | – | – | ✓ | ? | – | ✓ | ✓ | – | – | ✓ | ✓ | – | – | – | – | ✓ | 7 |

#### Farbe und Kontrast

| Funktion | AB | UW | EW | AE | EQ | AL | AIO | EA | RM | RB | OT | AY | SI | RA | WE | WAH | WPA | OCA | BVI | **WPLA** | Σ ✓ (von 19) |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Dunkler Kontrast / Dunkelmodus | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ? | ✓ | – | ✓ | ✓ | ✓ | 15 |
| Heller Kontrast | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | ? | ? | ✓ | ✓ | ✓ | ✓ | – | ? | ✓ | – | ✓ | ✓ | ✓ | 13 |
| Hoher Kontrast | ✓ | – | ✓ | ✓ | – | ✓ | ✓ | ✓ | ? | ✓ | ✓ | ✓ | ✓ | ✓ | ? | – | ✓ | ✓ | – | ✓ | 13 |
| Farben invertieren | ? | ✓ | ? | ✓ | ✓ | ✓ | ✓ | – | – | – | ? | – | – | ✓ | ✓ | ✓ | – | – | – | ✓ | 8 |
| Graustufen | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | – | ✓ | 16 |
| Sättigung verringern | ✓ | ✓ | ✓ | – | – | – | ✓ | ? | – | ✓ | ? | ✓ | ✓ | – | ? | – | – | – | – | ✓ | 7 |
| Sättigung erhöhen | ✓ | ✓ | ✓ | – | ✓ | – | ✓ | ? | – | ✓ | ? | ✓ | ✓ | – | ? | – | – | – | – | ✓ | 8 |
| Eigene Farben / Farbschemata | ✓ | – | ✓ | – | ✓ | – | ✓ | ✓ | ✓ | ✓ | – | – | – | – | ✓ | ✓ | – | – | ✓ | ✓ | 10 |
| Automatische Kontrastkorrektur | – | ✓ | ? | – | – | – | ✓ | – | – | – | – | – | – | – | – | – | – | – | – | – | 2 |
| Farbfilter für Farbsehschwächen | – | – | ? | ✓ | – | – | ✓ | ✓ | – | – | – | – | – | – | ✓ | – | – | – | – | ✓ | 4 |
| Blaulichtfilter | – | – | ? | – | – | – | ✓ | ✓ | – | – | – | – | – | – | – | – | – | – | – | ✓ | 2 |

#### Lese- und Orientierungshilfen

| Funktion | AB | UW | EW | AE | EQ | AL | AIO | EA | RM | RB | OT | AY | SI | RA | WE | WAH | WPA | OCA | BVI | **WPLA** | Σ ✓ (von 19) |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Leselinie (Lineal) | ✓ | ✓ | ✓ | ✓ | – | ? | ✓ | ? | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | ✓ | 12 |
| Lesemaske | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ? | ✓ | ✓ | ✓ | – | – | – | ✓ | – | – | – | – | ✓ | 11 |
| Lesemodus / Nur-Text-Ansicht | ✓ | – | ✓ | – | ✓ | – | ✓ | – | ✓ | – | – | – | – | – | – | – | – | – | – | ✓ | 5 |
| Seitenstruktur (Überschriften, Bereiche, Links) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ? | ✓ | ✓ | – | – | ✓ | – | ✓ | – | – | – | – | ✓ | 11 |
| Alternativtexte von Bildern anzeigen | – | ✓ | ? | ✓ | – | – | – | – | ✓ | – | – | – | ✓ | – | ✓ | – | ✓ | – | – | – | 6 |
| Bildschirmlupe | – | – | ✓ | – | – | – | – | ? | ✓ | – | – | – | – | – | – | – | – | – | – | – | 2 |
| Tastaturfokus hervorheben | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ? | – | ✓ | ? | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | 14 |
| Element unter dem Zeiger hervorheben | ✓ | – | ? | – | – | – | ✓ | – | – | ✓ | ✓ | – | – | – | ✓ | – | – | – | – | ✓ | 5 |
| Großer Mauszeiger | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | ✓ | 14 |
| Sprunglinks (Skip-Links) | – | ✓ | ? | – | ✓ | ✓ | ✓ | – | ✓ | – | ✓ | – | – | – | ✓ | ✓ | ✓ | ✓ | – | ✓ | 10 |
| Schnellnavigation per Einzeltaste | ✓ | – | ? | – | – | – | ? | ? | – | ✓ | ✓ | – | – | – | ? | – | – | – | – | ✓ | 3 |
| Bildschirmtastatur | ? | – | ✓ | – | – | – | ✓ | – | – | ✓ | – | – | – | – | ✓ | – | – | – | – | – | 4 |

#### Bewegung, Medien und Sprachausgabe

| Funktion | AB | UW | EW | AE | EQ | AL | AIO | EA | RM | RB | OT | AY | SI | RA | WE | WAH | WPA | OCA | BVI | **WPLA** | Σ ✓ (von 19) |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Animationen anhalten | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | ✓ | 16 |
| Bilder ausblenden | ✓ | ✓ | ? | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | – | – | – | ✓ | ✓ | 12 |
| Ton stummschalten | ✓ | – | ? | – | – | – | ✓ | ✓ | – | ✓ | ✓ | ✓ | – | – | ✓ | – | – | – | – | ✓ | 7 |
| Vorlesen (Sprachausgabe) | – | ✓ | ✓ | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | – | – | – | ✓ | ✓ | 12 |

#### Bedienfeld und Einbindung

| Funktion | AB | UW | EW | AE | EQ | AL | AIO | EA | RM | RB | OT | AY | SI | RA | WE | WAH | WPA | OCA | BVI | **WPLA** | Σ ✓ (von 19) |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Profile (Voreinstellungen per Klick) | ✓ | ✓ | ✓ | – | ✓ | – | ✓ | – | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | ✓ | 11 |
| Alles zurücksetzen | ? | ✓ | ? | ✓ | ✓ | ✓ | ? | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ? | ✓ | ✓ | – | ✓ | ✓ | ✓ | 14 |
| Widget ausblenden (durch Besuchende) | ? | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | – | – | ✓ | ? | – | – | – | ✓ | ✓ | 11 |
| Link zur Erklärung zur Barrierefreiheit | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ? | ? | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | – | – | ✓ | 13 |
| Weitere Links (Hilfe, Feedback, Sitemap) | ✓ | – | ✓ | ✓ | – | ✓ | ✓ | – | – | – | – | – | – | – | – | – | – | ✓ | – | ✓ | 6 |
| Sprachwahl für die Oberfläche durch Besuchende | ✓ | ✓ | ? | – | ✓ | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | ✓ | ? | – | – | – | – | – | 11 |
| Tastenkürzel zum Öffnen | ✓ | ✓ | ✓ | ✓ | – | – | ? | ✓ | ? | ✓ | ✓ | ✓ | – | – | ? | ✓ | – | – | – | ✓ | 9 |
| Eigener Auslöser (Link, Shortcode, Klasse, JS) | ✓ | ✓ | ✓ | – | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | ? | – | ✓ | – | ✓ | ✓ | 13 |

#### Cloud-Funktionen, automatische Eingriffe, Datenflüsse

| Funktion | AB | UW | EW | AE | EQ | AL | AIO | EA | RM | RB | OT | AY | SI | RA | WE | WAH | WPA | OCA | BVI | **WPLA** | Σ ✓ (von 19) |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Wörterbuch / Nachschlagen | ✓ | ✓ | ✓ | – | ✓ | – | ✓ | – | ✓ | ✓ | – | – | – | – | ✓ | – | – | – | – | – | 8 |
| Maschinelle Übersetzung | ? | ✓ | ? | – | – | – | ✓ | – | ✓ | – | – | – | – | – | ✓ | – | – | – | – | – | 4 |
| Maschinelle Zusammenfassung / Textvereinfachung | ✓ | – | ? | – | – | – | ✓ | – | ✓ | – | – | – | – | – | – | – | – | – | – | – | 3 |
| Automatische Code-Korrekturen (ARIA, maschinell erzeugte Alternativtexte) | ✓ | ✓ | ✓ | ✓ | ? | – | ✓ | – | – | ✓ | – | – | – | – | – | ✓ | ✓ | ✓ | – | – | 9 |
| Sprachsteuerung | – | ✓ | ✓ | – | – | – | ✓ | – | ✓ | ✓ | – | – | – | – | – | – | – | – | – | – | 5 |
| Chat-Assistent (maschinell) | ✓ | – | ✓ | – | – | – | – | – | – | ✓ | – | – | – | – | – | – | – | – | – | – | 3 |
| Gebärdensprach-Videos | – | – | ? | – | – | – | ✓ | – | ✓ | – | – | – | – | – | – | – | – | – | – | – | 2 |
| Nutzungsstatistik / Analytics-Ereignisse | ✓ | ✓ | ✓ | ? | – | ✓ | ✓ | ? | ✓ | ✓ | – | – | – | – | – | – | ✓ | – | – | – | 8 |





### Auswertung

- **Alle 19 Produkte** bieten Schriftgrößenanpassung. Zeilenabstand, Zeichen- und Wortabstand, Links hervorheben, lesefreundliche Schrift, Graustufen und Animationen anhalten bieten mindestens 15 der 19 Produkte.
- Eine Mehrheit der Produkte hat außerdem dunklen, hellen und hohen Kontrast, großen Mauszeiger, Tastaturfokus-Hervorhebung, Zurücksetzen, einen Link zur Erklärung zur Barrierefreiheit und einen eigenen Auslöser für das Bedienfeld.
- Sehr selten sind Blaulichtfilter, automatische Kontrastkorrektur, Bildschirmlupe, Gebärdensprach-Videos und Chat-Assistenten.
- Die vier Produkte mit der kleinsten Funktionszahl (WPA 9, OCA 12, BVI 12, WAH 13) sind lokale WordPress-Plugins mit kleinem Funktionsumfang. Den größten Umfang haben AIO (47 Häkchen), RB (40), AB (38), UW (36) und EW (36); davon sind AIO, AB, UW und EW Overlays vom Hersteller-CDN.
- Die Cloud-Funktionen (Wörterbuch, Übersetzung, maschinelle Textvereinfachung, Chat-Assistent, Sprachsteuerung, Statistik) gibt es fast nur bei Produkten, die Daten an einen Hersteller-Server senden.

## 4 Profile im Vergleich

Profile schalten mehrere Funktionen mit einem Klick ein. 11 der 19 Produkte bieten Profile. Die Namen der Profile in der folgenden Tabelle sind die Bezeichnungen der Hersteller.

| Produkt | Profile (Bezeichnung laut Hersteller) |
|---|---|
| AB | u. a. Seizure Safe, Vision Impaired, ADHD Friendly, Cognitive Disability, Keyboard Navigation (Motor-Impaired) |
| UW | u. a. Motor Impaired, Blind, Dyslexia, Color Blind, Cognitive & Learning, ADHD, Visually Impaired |
| EW | u. a. Blindness, Motor Skills Disorders, Color Blindness, Visually Impaired, Epilepsy („Seizure Safe“), ADHD, Learning |
| EQ | Vision, Cognitive, Seizure Safe, ADHD, Dyslexia |
| AIO | u. a. Blind, Motor Impaired, Visually Impaired, Dyslexia, Cognitive & Learning, Elderly, Color Blind, Seizure & Epileptic |
| RB | Epilepsy Safe Mode, Visually Impaired Mode, Cognitive Disability Mode, ADHD Friendly Mode, Blindness Mode |
| OT | (Pro) Vision Impaired, Seizure Safe, ADHD Friendly, Blindness, Epilepsy Safe |
| AY | Low Vision, ADHD, Seizure Safe, Epilepsy Safe Mode |
| SI | Seizure Safe, Blind, Visually Impaired, ADHD Friendly, Cognitive & Learning, Motor Impaired |
| RA | Seizure safe, Vision impaired, ADHD and focus, Dyslexia, Motor impaired, Screen reader, Seniors |
| WE | Reduced motion and flashing, Improved visibility and readability, Dyslexia-friendly reading, Low vision, Color vision support (weitere in Pro) |
| EA | keine vordefinierten Profile; die „Sofortansicht“ speichert die eigene Auswahl der Besucherin oder des Besuchers |
| AE, AL, RM, WAH, WPA, OCA, BVI | keine Profile gefunden |

Die meisten Hersteller benennen Profile nach Behinderungen oder Diagnosen (z. B. „Blind“, „ADHD“, „Epilepsy Safe“). Welche Funktionen ein Profil im Einzelnen einschaltet, ist bei einigen Produkten nicht veröffentlicht.

**Warum WP LocalAccessible neutrale Profilnamen verwendet:** Die Profile von WP LocalAccessible sind nach ihrer Wirkung benannt („Weniger Bewegung“, „Besser sehen“, „Konzentriert lesen“, „Klare Struktur“, „Legasthenie-freundlich“, „Tastatur und Maus“, „Größer und deutlicher“). Gründe:

1. EDF und IAAP weisen darauf hin, dass Informationen über eine Behinderung besondere Kategorien personenbezogener Daten sind und dass Overlays, die automatisch Hilfstechnologien erkennen, deshalb problematisch sind. Ein Profil, das den Namen einer Behinderung trägt, kann schon mit seiner Auswahl Rückschlüsse nahelegen.
2. Ein Profilname wie „Epilepsy Safe“ kann als Zusage verstanden werden, dass das Ergebnis für die genannte Gruppe geeignet ist. Das lässt sich für eine Sammlung von CSS-Anpassungen nicht belegen (siehe Abschnitt 7 zu Wirkaussagen).
3. Besucherinnen und Besucher wählen nach dem, was sie sehen wollen, nicht nach einer Zuordnung.

Die Profile sind Voreinstellungen, die sich einzeln weiter anpassen lassen.

## 5 Einstellungen für Website-Betreiber

Die Produkte unterscheiden sich stark darin, was Betreiber selbst einstellen können, und ob die Einstellungen im WordPress-Backend oder in einem Konto beim Hersteller liegen. Bei SaaS-Produkten liegt die Konfiguration meist im Herstellerkonto; nach Änderungen muss teils ein neuer Einbindungscode kopiert werden (EW).

| Einstellung | Beispiele im Markt | WP LocalAccessible |
|---|---|---|
| Position | 6 bis 9 Positionen (AE, EW, RA, RB, UW, AIO); getrennt nach Gerät (OT, RA, AY, EA) | 6 Positionen, getrennt für kleine Bildschirme, Abstände einstellbar |
| Symbol, Größe, Form | mehrere Symbole (UW 6, AY 4, AIO 31), Größen, Formen (AB, RA, AY) | 4 Symbole, 3 Größen, 3 Formen, optionale Beschriftung |
| Farbe | Hauptfarbe, teils Kontrasthinweis oder automatische Symbolfarbe (RM, AY, OT, RA) | Hauptfarbe und Symbolfarbe mit Kontrastprüfung in der Vorschau |
| Hell/Dunkel | helles/dunkles Bedienfeld (AE, RB) | hell, dunkel oder automatisch |
| Funktionen an/aus | ja (u. a. EW, OT, AY, RA, RB) | ja, jede Funktion einzeln |
| Profile an/aus | ja (u. a. RA, WE) | ja, jedes Profil einzeln |
| Ausblenden auf Geräten | ja (OT, AY, RA) | ja, für kleine und große Bildschirme |
| Seitenauswahl | nicht durchgängig dokumentiert | alle Seiten, nur bestimmte oder alle außer bestimmten |
| Testmodus | Equally AI („Safe Mode“) | ja, nur für Administratoren sichtbar |
| Live-Vorschau | OT, EA (Konfigurator) | ja |
| Tastenkürzel zum Öffnen | AY (ein/aus) | Alt+A, standardmäßig aus |
| Eigene Auslöser | Klasse, Anker, Selektor (EQ, RA, AB) | Klasse, Link-Fragment `#wpla-open`, Attribut, Adresse mit Fragment, JavaScript-Methoden |
| Erklärung zur Barrierefreiheit | Link (UW, AB), Generator (AY, WE) | Link auf eine Seite oder URL; kein Generator |
| Weitere Links | Hilfe, Feedback (AB, AE, AL, AIO, EW, OCA) | Feedback, Leichte Sprache, Gebärdensprache |
| Export und Import | nicht durchgängig dokumentiert | JSON-Export und -Import, Zurücksetzen |
| Bereiche ausschließen | nicht durchgängig dokumentiert | CSS-Selektoren und Attribut `data-wpla-ignore` |
| Entwickler-Schnittstellen | Filter (AY), JavaScript-Ereignisse (AY, EQ) | PHP-Filter, JavaScript-API, Ereignisse, `::part()`-Gestaltung |
| Konto beim Hersteller | bei SaaS-Produkten nötig | nicht nötig |

Die Beispiele in der mittleren Spalte sind Auszüge aus der Dokumentation und keine vollständige Aufstellung.

## 6 Datenschutzmodelle

Die untersuchten Produkte lassen sich nach der Auslieferung und der Speicherung der Einstellungen in vier Gruppen einteilen.

### 6.1 Overlays vom Hersteller-CDN

Bei AB, UW, EW, AE, EQ, AL, AIO (und bei EA in der Standardeinrichtung, SI über jsDelivr) lädt der Browser bei jedem Seitenaufruf Dateien von Servern des Herstellers oder eines CDN-Betreibers. Dabei erhält der Server technisch zwingend mindestens die **IP-Adresse** der Besucherin oder des Besuchers sowie Browserangaben und die aufgerufene Adresse. Beispiele aus den Herstellerangaben:

- EqualWeb: Nach dem Hinweis zu externen Diensten im WordPress-Plugin ruft das Script Menü, Stile und Nutzungsstatistik von access.equalweb.com ab, mit IP-Adresse, User-Agent und Seitenadresse.
- accessiBe: Das Hilfe-Center nennt, dass IP-Adresse und Seitenadresse in Echtzeit verarbeitet („nicht gespeichert“) werden.
- Eye-Able: Der Browser sendet IP-Adresse, Browsertyp, Sprache und Seitenadresse an das EU-CDN; Protokolle werden nach drei Tagen gelöscht (Herstellerangabe).
- Ally: Die Anfrage an cdn.elementor.com enthält einen öffentlichen Schlüssel (`api_key`) in der Adresse und setzt `referrerPolicy='origin'`.

Die Datenschutzkonferenz (DSK) führt in der Orientierungshilfe Digitale Dienste aus, dass die Einbindung von Inhalten Dritter, auch von Skripten und Schriftarten, regelmäßig eine Offenlegung personenbezogener Daten an die Betreiber der Drittserver bedeutet und dafür eine Rechtsgrundlage nach Art. 6 DSGVO erforderlich ist. Ob die Anbieter diese Daten auch für eigene Zwecke nutzen, wirkt sich auf die mögliche Rechtsgrundlage aus. Übermittlungen in Drittländer erfordern zusätzlich ein Übermittlungsinstrument. Ob der Einsatz im Einzelfall zulässig ist, müssen Betreiber mit ihrer oder ihrem Datenschutzbeauftragten klären.

Als Präzedenzfall für die Einbindung von Dateien von Drittservern gilt das Urteil des LG München I vom 20.01.2022 (3 O 17493/20) zu Google Fonts: Die dynamische IP-Adresse ist für den Websitebetreiber ein personenbezogenes Datum; die Weitergabe an Google ohne Einwilligung beim Seitenaufruf war nicht gerechtfertigt, weil die Schriften auch ohne Verbindung zu einem Google-Server genutzt werden können. Später wurden massenhaft automatisiert erzeugte Ansprüche teils als rechtsmissbräuchlich eingestuft; offene Fragen zum Schadensersatz liegen beim Europäischen Gerichtshof (C-654/25). Das Urteil betraf Schriftarten, nicht Overlays; der Gedanke, dass vermeidbare Verbindungen zu Drittservern einer Rechtfertigung bedürfen, lässt sich aber übertragen. WP LocalAccessible liefert Schriften und Symbole deshalb mit.

Der EDF/IAAP-Erklärung und dem Overlay Fact Sheet zufolge kommt bei Overlays hinzu, dass Einstellungen, die Besucher einschalten (oder die automatisch erkannt werden), Rückschlüsse auf eine Behinderung zulassen können, die als sensible Daten gelten. Einige Overlays setzen Cookies, die Einstellungen seitenübergreifend mitführen.

### 6.2 Lokale Plugins mit Cookies

WAH, WPA, BVI und (als Cloud-Produkt) RM speichern Einstellungen in Cookies. Cookies werden bei jeder Anfrage an den Server mitgesendet (MDN); der Server kann sie also lesen. Anbieter berufen sich auf die Ausnahme für „unbedingt erforderliche“ Speicherung, z. B. Recite Me nach dem britischen ICO. In Deutschland nennt etwa die Website des Bundesarbeitsgerichts Cookies für die Einstellung „Hoher Kontrast“ unter „Notwendige Cookies“. Ob eine Ausnahme greift, hängt von den Umständen ab (siehe 6.4).

### 6.3 Lokale Plugins und Overlays mit Web Storage

OT, AY, SI (Cookie als Ersatz), RA, WE, OCA und nach Herstellerangabe auch AB, UW, AE, EQ und EA speichern die Einstellungen in `localStorage` bzw. `sessionStorage`. Web Storage wird nicht mit jeder Anfrage an den Server gesendet; die Daten bleiben im Browser, solange das Script sie nicht selbst überträgt. Entscheidend sind Lebensdauer und Zeitpunkt:

- Bei mehreren Produkten (z. B. UW, EA) bleibt der Eintrag laut Hersteller, bis die Besucherin oder der Besucher die Websitedaten löscht. Mit Ablaufzeit arbeiten OCA (einstellbar, Standard 12 Stunden) und OT (beim Ausblenden der Toolbar).
- Der Zeitpunkt der ersten Speicherung ist meist nicht dokumentiert; EA schreibt `eyeAbleVariables`, wenn die Toolbar geöffnet wird.

### 6.4 Optionale externe Dienste in Plugins

Einige Plugins binden optionale Dienste an, die Inhalte an Dritte senden oder Daten übertragen:

- RB: Google Cloud Text-to-Speech (Text geht an Google, mit eigenem Schlüssel des Betreibers), Online-Wörterbuch (Wikipedia), Sprachsteuerung, ein optionaler Assistent mit Abonnement.
- WE: Das optionale Wörterbuch (standardmäßig aus) sendet das gewählte Wort an api.welcoma.app.
- WPA: Eine optionale Statistikfunktion berechnet einen Browser-Fingerabdruck und überträgt Auswertungen (Ziel hier nicht verifiziert).

### 6.5 Rechtliche Einordnung der Speicherung auf dem Endgerät

**Dies ist keine Rechtsberatung.** Die folgenden Punkte fassen öffentliche Quellen zusammen. Ob eine Einwilligung nötig ist, muss im Einzelfall geprüft werden, am besten mit der oder dem Datenschutzbeauftragten oder einer Anwältin bzw. einem Anwalt.

- **§ 25 TDDDG.** Das Speichern von Informationen auf dem Endgerät und der Zugriff darauf sind nach Abs. 1 nur mit Einwilligung zulässig. Abs. 2 Nr. 2 nimmt Vorgänge aus, die „unbedingt erforderlich“ sind, damit der Anbieter einen vom Nutzer ausdrücklich gewünschten digitalen Dienst zur Verfügung stellen kann.
- **Technologie.** Die DSK stellt in der Orientierungshilfe Digitale Dienste (Version 1.2, Stand November 2024) klar, dass die Vorschrift auch für Web-Storage-Objekte (Local- und Session-Storage) gilt, unabhängig vom Personenbezug.
- **Zusatzfunktionen.** Nach der DSK „wünschen“ Nutzende Zusatzfunktionen erst, wenn sie diese ausdrücklich in Anspruch nehmen. Speichern und Auslesen dürfen erst beginnen, wenn die Funktion tatsächlich genutzt wird; es darf nur gespeichert werden, was die Funktion unbedingt braucht, nur so lange wie nötig, und der Inhalt darf technisch nur der Betreiber lesen können. Session-Cookies gelten als eher erforderlich als langlebige.
- **Dauerhaftes Merken.** Die Artikel-29-Datenschutzgruppe (WP 194) führt für „UI customization cookies“ aus, dass Einstellungen ohne zusätzliche Information nur für die Dauer einer Sitzung (oder wenige Stunden darüber) als vom Nutzer gewollt gelten; mit einem deutlichen Hinweis kann ein längeres Merken auf einer Einwilligung beruhen. Die DSK verlangt begrenzte Speicherdauern, da Daten auf Endgeräten nicht vom Server gelöscht werden können.
- **Rein lokale Verarbeitung.** Nach den EDPB-Leitlinien 2/2023 greift Art. 5 Abs. 3 der ePrivacy-Richtlinie nicht, solange vom Browser gespeicherte Informationen das Gerät nicht verlassen; sobald sie abgerufen oder weitergeleitet werden, kann er greifen.
- **Gesetzgebung.** Der Vorschlag der EU-Kommission (Digital Omnibus, November 2025) würde die Regeln in einen neuen Art. 88a DSGVO verschieben. Nach den gesichteten Quellen war der Vorschlag im Dezember 2026 nicht verabschiedet.
- **Praxis.** Hersteller wie Eye-Able und UserWay stufen ihre Speicherung als technisch notwendig bzw. lokal und nicht für Tracking genutzt ein; das sind Herstellerangaben, keine behördlichen Feststellungen.

Aus dem Vergleich ergibt sich für WP LocalAccessible: Speicherung erst nach der ersten Änderung durch die Besucherin oder den Besucher; standardmäßig `sessionStorage`; dauerhaftes Merken nur auf ausdrücklichen Wunsch (Ankreuzfeld „Einstellungen auf diesem Gerät merken“) mit Ablaufdatum; der Modus „Immer auf dem Gerät der Besuchenden merken“ ist nur nach eigener rechtlicher Prüfung zu wählen. Details: [Datenschutz.md](Datenschutz.md).

## 7 Kritik an Overlays und rechtliche Einordnung

Dieser Abschnitt fasst dokumentierte Aussagen und amtliche Entscheidungen zusammen. Er enthält keine Bewertung einzelner Unternehmen.

**Europäische Kommission.** Die Seite der Kommission zur Barrierefreiheit von Websites hält fest, dass es am besten sei, Probleme an der Quelle zu beheben. Overlays oder andere Werkzeuge, die nicht sicherstellen, dass die Website selbst die detaillierten Kriterien der Norm erfüllt, führten nicht zur Konformität (Stand der Seite: 23. November 2026; die Formulierung wird hier sinngemäß wiedergegeben).

**European Disability Forum (EDF) und IAAP.** In der gemeinsamen Erklärung vom 17. Mai 2023 heißt es, Overlays machten Websites nicht barrierefrei und nicht konform mit europäischem Recht und seien kein akzeptabler Ersatz dafür, die Website selbst zu korrigieren. Es sei nicht akzeptabel, wenn Overlays, Plugins oder Widgets die assistiven Technologien der Nutzenden behindern. Einige Funktionen könnten aber manchen Nutzenden helfen. Bedenken gibt es auch zum Datenschutz: Overlays, die assistive Technologien automatisch erkennen, verarbeiten Informationen über eine Behinderung.

**Overlay Fact Sheet.** Das Fact Sheet (overlayfactsheet.com) hält fest, dass kein Overlay-Produkt eine Website vollständig konform mit einem bestehenden Standard machen kann und dass Overlays rechtliche Risiken nicht beseitigen.

**Gemeinsame Einschätzung der Überwachungsstellen des Bundes und der Länder (Stand März 2025).** Die Einschätzung zum Einsatz von Overlay-Tools (veröffentlicht über die Überwachungsstelle des Bundes für Barrierefreiheit von Informationstechnik, BFIT-Bund) enthält unter anderem folgende Aussagen:

- Öffentliche Stellen sind nur dann barrierefrei, wenn die Anforderungen auch ohne Verwendung von Overlay-Tools erfüllt sind.
- Wenn Webauftritte Overlay-Tools verwenden, müssen diese Tools ebenso alle gesetzlichen Anforderungen der Barrierefreiheit vollständig erfüllen. Overlay-Tools müssen selbst barrierefrei und abschaltbar sein.
- Der Einsatz verschlechtert oft die Zugänglichkeit für Nutzende assistiver Technologien.
- Öffentliche Stellen sind nicht verpflichtet, eigene Barrierefreiheitsfunktionen anzubieten.
- Overlay-Tools können für einzelne Kriterien der Konformitätsstufe AAA sinnvoll eingesetzt werden.
- Automatische Bilderkennung kann Zweck und Bedeutung eines Bildes im individuellen Kontext nicht erfassen.

**Deutsche Verbände.** Der Paritätische Gesamtverband und der Zentralverband des Deutschen Handwerks haben Informationen zu Overlay-Tools bzw. zur Barrierefreiheit von Webseiten veröffentlicht (siehe Quellen).

**FTC gegen accessiBe (2025).** Die US-Handelsbehörde FTC kündigte am 3. Januar 2025 eine Anordnung an und genehmigte die endgültige Fassung einstimmig (Mitteilung vom 22. April 2025). Das Unternehmen zahlt 1 Million US-Dollar. Die FTC stellte fest, dass die Aussage, das Produkt könne jede Website WCAG-konform machen, nicht belegt war und dass das Unternehmen Drittbeiträge so gestaltet hatte, dass sie wie unabhängige Meinungen erschienen. Die Anordnung untersagt Aussagen, die automatisierten Produkte könnten jede Website WCAG-konform machen oder die Konformität dauerhaft sicherstellen, solange sie nicht belegt sind.

**Rechtliche Grundlagen in Deutschland (Überblick, keine Rechtsberatung).**

- Das Barrierefreiheitsstärkungsgesetz (BFSG) gilt seit dem 28. Juni 2025 für bestimmte Produkte und Dienstleistungen, u. a. Dienstleistungen im elektronischen Geschäftsverkehr für Verbraucher; Kleinstunternehmen, die Dienstleistungen erbringen, sind ausgenommen (§ 3 Abs. 3). Als technische Referenz gilt EN 301 549, die auf WCAG 2.1 A/AA verweist.
- Öffentliche Stellen unterliegen der BITV 2.0. Die Erklärung zur Barrierefreiheit, ein Feedback-Mechanismus und Informationen in Leichter Sprache und Deutscher Gebärdensprache sind dort unabhängig von jedem Widget vorgeschrieben (§§ 4 und 7).
- Werbeaussagen zu Wirkung oder Konformität eines Produkts unterliegen dem Verbot irreführender geschäftlicher Handlungen (§ 5 UWG).

**Folgerungen für WP LocalAccessible.**

- Das Plugin macht **keine Aussagen zur Konformität oder zu Ergebnissen** und weist in der Dokumentation darauf hin, dass es eine barrierefrei gestaltete Website ergänzt, aber nicht ersetzt.
- Alle Anpassungen werden von der Besucherin oder dem Besucher ausgelöst; es gibt keine automatische Erkennung von Hilfstechnologien.
- Das Bedienfeld kann vollständig abgeschaltet werden (Einstellung, Testmodus, Filter).
- Es gibt keine automatische Bilderkennung und keine automatischen Eingriffe in den Quelltext.

Berichte über Prüfungen „ohne Overlay“ (z. B. bei österreichischen oder französischen Verfahren) stammen aus Sekundärquellen und sind hier nicht aufgeführt, weil sie nicht verifiziert werden konnten.

## 8 Abgeleiteter Funktionsumfang von WP LocalAccessible

Maßstab war die Verbreitung der Funktion bei den 19 Produkten (Abschnitt 3), ihr Nutzen für Besucherinnen und Besucher und ob sie ohne externe Dienste, Cookies oder Eingriffe in den Quelltext auskommt.

| Funktion | Entscheidung | Begründung |
|---|---|---|
| Schriftgröße, Zeilenabstand, Zeichen- und Wortabstand, Textausrichtung, Fettschrift | umgesetzt | verbreitet, rein darstellungsbezogen |
| Lesefreundliche Schrift, Legasthenie-Schrift | umgesetzt | Schriften (Atkinson Hyperlegible, OpenDyslexic) liegen im Plugin und werden nur bei Auswahl geladen; keine CDN-Verbindung |
| Links und Überschriften hervorheben | umgesetzt | sehr verbreitet |
| Textlupe | umgesetzt | verbreitet bei Produkten mit großem Umfang; läuft lokal |
| Kontrast (dunkel, hell, hoch, invertiert), Sättigung, Graustufen | umgesetzt | sehr verbreitet |
| Eigene Farben (Text, Überschriften, Hintergrund) | umgesetzt, standardmäßig aus | mehr als die Hälfte der Produkte; feste Paletten statt freier Farbwahl, damit Kontraste nicht unbeabsichtigt verschlechtert werden |
| Farbsehfilter, Blaulichtfilter | umgesetzt, standardmäßig aus | selten (4 bzw. 2 von 19 Produkten); daher von Betreibern bewusst zu aktivieren |
| Leselinie, Lesemaske | umgesetzt | verbreitet |
| Lesemodus, Seitenstruktur | umgesetzt | arbeiten mit vorhandenem Inhalt, ohne Server |
| Tastaturfokus hervorheben, Großer Mauszeiger | umgesetzt | sehr verbreitet |
| Element unter dem Zeiger hervorheben | umgesetzt, standardmäßig aus | wenig verbreitet, nur mit Maus nützlich |
| Einzeltasten-Navigation | umgesetzt | selten; kann Tastenkürzel von Screenreadern stören, daher abschaltbar |
| Sprunglink | umgesetzt (Website-Option) | verbreitet; nur ergänzt, wenn das Theme keinen hat |
| Animationen anhalten, Bilder ausblenden, Ton stummschalten | umgesetzt | verbreitet; Ton in eingebetteten Playern kann nicht stummgeschaltet werden |
| Vorlesen | umgesetzt, nur mit Stimmen auf dem Gerät | Online-Stimmen der Browser (z. B. Chrome „Google“) senden den Text an einen Server; das Plugin nutzt nur Stimmen, die der Browser als lokal meldet |
| Profile | umgesetzt, wirkungsbezogene Namen | siehe Abschnitt 4 |
| Zurücksetzen, Ausblenden durch Besucher | umgesetzt | verbreitet |
| Link zur Erklärung zur Barrierefreiheit, weitere Links | umgesetzt | Feedback, Leichte Sprache und Gebärdensprache als Links; Inhalte liegen auf Seiten der Betreiber |
| Tastenkürzel zum Öffnen | umgesetzt, standardmäßig aus | Kürzel können mit Screenreadern oder Browser kollidieren |
| Eigener Auslöser | umgesetzt | verbreitet (Klasse, Link, Attribut, JavaScript) |
| Seiteninhalt skalieren (Zoom) | nicht umgesetzt | Die Textgröße wird direkt angepasst; Browser-Zoom und Betriebssystem bieten ihn bereits |
| Alternativtexte von Bildern anzeigen | nicht umgesetzt | kann später ergänzt werden; liefert nur vorhandene Texte |
| Bildschirmlupe, Bildschirmtastatur | nicht umgesetzt | Betriebssystem und Browser bieten ausgereifte Lösungen |
| Automatische Kontrastkorrektur | nicht umgesetzt | greift automatisch in Farben ein; Ergebnis schwer vorhersagbar |
| Sprachwahl der Oberfläche durch Besuchende | nicht umgesetzt | Die Oberfläche folgt der Sprache der Website |
| Wörterbuch, Übersetzung | bewusst nicht umgesetzt | erfordern Anfragen an Dienste von Drittanbietern |
| Maschinelle Textvereinfachung und Zusammenfassung, Chat-Assistent | bewusst nicht umgesetzt | erfordern Server; Ergebnisse sind nicht verlässlich vorhersagbar; Wirkaussagen dazu sind rechtlich riskant (FTC-Anordnung) |
| Automatische Code-Korrekturen (ARIA, maschinell erzeugte Alternativtexte) | bewusst nicht umgesetzt | Eingriff in den Quelltext der Seite; automatische Bilderkennung erfasst Zweck und Bedeutung nicht (BFIT-Bund); behebt keine Ursachen |
| Sprachsteuerung | bewusst nicht umgesetzt | in Browsern meist über Online-Spracherkennung; vom Plugin nicht kontrollierbar |
| Gebärdensprach-Videos | bewusst nicht umgesetzt | Inhalt, kein Bedienelement; Betreiber können per Link auf ihre Seite verweisen |
| Nutzungsstatistik, Analytics-Ereignisse | bewusst nicht umgesetzt | widerspricht dem Ziel, nichts zu übertragen; Nutzung assistiver Funktionen ist sensibel |

Die Entscheidungen ändern sich nicht dadurch, dass Wettbewerber bestimmte Funktionen anbieten. Maßgebend ist, ob die Funktion lokal, nachvollziehbar und ohne Zusagen über Ergebnisse angeboten werden kann.

## 9 Quellen

Es sind nur Adressen aufgeführt, die bei der Recherche tatsächlich abgerufen oder als Quelle ausgewiesen wurden. Einige Seiten waren zum Zeitpunkt der Prüfung nicht direkt abrufbar (z. B. EqualWeb und accessiBe, teils nur über Suchzusammenfassungen); entsprechende Angaben sind in den Tabellen mit „?“ gekennzeichnet. Je Produkt sind höchstens fünf Quellen genannt.

### 9.1 Produkte

**AB accessiBe**

- <https://accessibe.com/accesswidget>
- <https://accessibe.com/product/interface>
- <https://accessibe.com/blog/news/accessibe-3>
- <https://support.accessibe.com/hc/en-us/articles/29809270548242-How-to-adjust-accessibility-settings-with-accessWidget>
- <https://support.accessibe.com/hc/en-us/articles/29150094493714-What-are-accessibility-profiles-in-accessWidget>

**UW UserWay**

- <https://help.userway.org/en/articles/9696274-getting-to-know-your-accessibility-widget-a-feature-by-feature-guide>
- <https://help.userway.org/en/articles/6241171-what-are-userway-s-ai-powered-pro-widget-accessibility-profiles>
- <https://help.userway.org/en/articles/9151130-why-does-the-userway-widget-show-fewer-accessibility-profiles-on-mobile>
- <https://userway.org/tutorials/product-guides/move-hide-the-widget/>
- <https://help.userway.org/en/articles/6157906-how-to-reset-accessibility-settings-in-the-userway-widget>

**EW EqualWeb**

- <https://www.equalweb.com/platform/accessibility_widget/>
- <https://www.equalweb.com/platform/accessibility_widget/profiles.html>
- <https://www.equalweb.com/platform/accessibility_widget/functions.html>
- <https://www.equalweb.com/platform/accessibility_widget/customization.html>
- <https://www.equalweb.com/11790/11528/ai-widget_assistant>

**AE AudioEye**

- <https://help.audioeye.com/personalization-tools-for-website-visitors>
- <https://help.audioeye.com/assistive-technology-and-the-accessibility-help-desk>
- <https://help.audioeye.com/the-audioeye-accessibility-help-desk>
- <https://help.audioeye.com/customizing-the-accessibility-help-desk>
- <https://help.audioeye.com/audioeye-and-cookie-blocking-tools>

**EQ Equally AI**

- <https://docs.equally.ai/flowy/solutions/accessibility-widget>
- <https://support.equally.ai/en/collections/3892564-accessibility-widget>
- <https://support.equally.ai/en/articles/6826689-how-to-customize-the-appearance-of-your-accessibility-widget-to-match-your-brand>
- <https://support.equally.ai/en/articles/7021187-how-do-i-control-the-element-that-triggers-the-widget>
- <https://support.equally.ai/en/articles/8514438-how-can-i-hide-the-widget-on-my-website>

**AL Ally (Elementor)**

- <https://wordpress.org/plugins/pojo-accessibility/>
- <https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request[slug>
- <https://downloads.wordpress.org/plugin/pojo-accessibility.4.1.5.zip>
- <https://elementor.com/help/start-using-ally/>
- <https://elementor.com/help/collect-and-use-ally-analytics/>

**AIO All in One Accessibility**

- <https://wordpress.org/plugins/all-in-one-accessibility/>
- <https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request[slug>
- <https://plugins.svn.wordpress.org/all-in-one-accessibility/tags/1.20/readme.txt>
- <https://plugins.svn.wordpress.org/all-in-one-accessibility/tags/1.20/all-in-one-accessibility.php>
- <https://www.skynettechnologies.com/accessibility/js/all-in-one-accessibility-js-widget-minify.js>

**EA Eye-Able**

- <https://help.eye-able.com/en/product-overview-eye-able-assist>
- <https://help.eye-able.com/en/übersicht-assist>
- <https://eye-able.com/assist>
- <https://eye-able.com/en/assist>
- <https://www.landessportbund-hessen.de/fileadmin/media/Bereich_Sportentwicklung/Inklusion/Technische_Doku_Eye-Able_07.pdf>

**RM Recite Me**

- <https://knowledge.reciteme.com/knowledge/feature-breakdown>
- <https://reciteme.com/us/user-guide/>
- <https://www.merthyr.gov.uk/media/8414/recite-me-user-guide.pdf>
- <https://hrc.ac.uk/wp-content/uploads/2025/08/ReciteMe-User-Guide-August-2025.pdf>
- <https://knowledge.reciteme.com/knowledge/2026-product-development->

**RB Readabler**

- <https://codecanyon.net/item/wordpress-accessibility-plugin-readabler/30369205>
- <https://codecanyon.net/item/wordpress-accessibility-plugin-readabler/30369205/comments>
- <https://docs.merkulov.design/readabler-wordpress-plugin-settings/>
- <https://docs.merkulov.design/category/readabler/>
- <https://readabler.com/>

**OT OneTap**

- <https://wordpress.org/plugins/accessibility-onetap/>
- <https://downloads.wordpress.org/plugin/accessibility-onetap.2.15.2.zip>
- <https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request[slug>
- <https://wponetap.com/pricing/>
- <https://wordpress.org/support/plugin/accessibility-onetap/>

**AY AccessiYes**

- <https://wordpress.org/plugins/accessibility-widget/>
- <https://downloads.wordpress.org/plugin/accessibility-widget.3.2.8.zip>
- <https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request[slug>

**SI Sienna**

- <https://github.com/bennyluk/Sienna-Accessibility-Widget>
- <https://raw.githubusercontent.com/bennyluk/Sienna-Accessibility-Widget/master/README.md>
- <https://github.com/bennyluk/Sienna-Accessibility-Widget/issues>
- <https://bennyluk.github.io/Sienna-Accessibility-Widget>
- <https://accessibility-widget.pages.dev/>

**RA Real Accessibility**

- <https://wordpress.org/plugins/real-accessability/>
- <https://downloads.wordpress.org/plugin/real-accessability.zip>
- <https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request[slug>

**WE Welcoma**

- <https://wordpress.org/plugins/welcoma-accessibility-widget/>

**WAH WP Accessibility Helper**

- <https://wordpress.org/plugins/wp-accessibility-helper/>
- <https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request[slug>
- <https://downloads.wordpress.org/plugin/wp-accessibility-helper.0.6.7.zip>
- <https://accessibility-helper.co.il/features-comparison/>
- <https://wordpress.org/support/plugin/wp-accessibility-helper/reviews/>

**WPA WP Accessibility**

- <https://wordpress.org/plugins/wp-accessibility/>
- <https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request[slug>
- <https://downloads.wordpress.org/plugin/wp-accessibility.2.4.6.zip>
- <https://docs.joedolson.com/wp-accessibility/2022/10/29/toolbar-for-high-contrast-and-large-font-styles/>
- <https://docs.joedolson.com/wp-accessibility/2023/11/16/wp-accessibility-statistics/>

**OCA One Click Accessibility**

- <https://downloads.wordpress.org/plugin/pojo-accessibility.4.1.5.zip>
- <https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request[slug>
- <https://elementor.com/help/moving-from-one-click-accessibility-to-web-accessibility/>

**BVI Button visually impaired**

- <https://wordpress.org/plugins/button-visually-impaired/>
- <https://downloads.wordpress.org/plugin/button-visually-impaired.zip>
- <https://api.wordpress.org/plugins/info/1.2/?action=plugin_information&request[slug>


### 9.2 Speicherung auf dem Endgerät (§ 25 TDDDG, EDPB, WP 194)

- <https://lxgesetze.de/tdddg/25>
- <https://www.gesetze-im-internet.de/ttdsg/__25.html>
- <https://datenschutzkonferenz-online.de/media/oh/OH_Digitale_Dienste.pdf>
- <https://www.edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf>
- <https://datenschutz.hessen.de/sites/datenschutz.hessen.de/files/2022-11/wp_194.pdf>
- <https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage>
- <https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage>
- <https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies>
- <https://www.bundesarbeitsgericht.de/inhalte/>
- <https://help.eye-able.com/en/which-entries-are-stored-by-eye-able-assist-in-localstorage-and-sessionstorage>
- <https://help.eye-able.com/en/correctly-categorise-eye-able-assist-in-the-consent-tool>
- <https://help.userway.org/en/articles/16142653-does-the-userway-accessibility-widget-use-cookies>
- <https://osborneclarke.com/insights/digital-omnibus-reshapes-eu-cookie-rules-leaves-banner-fatigue-largely-intact>
- <https://iapp.org/news/a/eu-member-states-finalize-digital-omnibus-negotiating-stance>
- <https://www.europarl.europa.eu/legislative-train/spotlight-JD26/file-digital-package>

### 9.3 Drittserver, IP-Adressen, Google-Fonts-Urteil

- <https://datenschutzkonferenz-online.de/media/oh/OH_Digitale_Dienste.pdf>
- <https://www.insideprivacy.com/international/european-union/cjeu-rules-that-facebook-and-website-operators-are-joint-controllers-if-the-website-embeds-facebooks-like-button/>
- <https://www.thomashelbing.com/en/wissen/dsgvo-hub/rechtsprechung/1.4.13-eugh-fashion-id>
- <https://www.gesetze-bayern.de/Content/Document/Y-300-Z-GRURRS-B-2022-N-612>
- <https://der-betrieb.de/meldungen/google-fonts-abmahnwelle-war-rechtsmissbraeuchlich>
- <https://heise.de/-11136736>
- <https://www.hunton.com/privacy-and-cybersecurity-law-blog/advocate-general-issues-opinion-on-dynamic-ip-addresses-and-gdpr-compensation-claims>
- <https://curia.europa.eu/site/jcms/p1_1000048773/de/bundesgerichtshof-urteil-vom-18-november-2024-vi-zr-10/24>
- <https://cms.law/de/deu/legal-updates/update-bgh-entscheidung-zum-dsgvo-schadensersatz>
- <https://www.edf-feph.org/publications/joint-statement-on-accessibility-overlays/>
- <https://overlayfactsheet.com/en/>
- <https://iapp.org/news/a/is-this-the-end-of-consent-less-tracking-by-online-platforms-in-the-eu>
- <https://eucrim.eu/news/general-court-confirms-adequacy-of-us-data-protection/>
- <https://eur-lex.europa.eu/eli/C/2025/6610/oj>

### 9.4 Kritik an Overlays, BFSG, BITV, FTC

- <https://www.gesetze-im-internet.de/bfsg/__1.html>
- <https://www.gesetze-im-internet.de/bfsg/__3.html>
- <https://www.bundesfachstelle-barrierefreiheit.de/DE/Fachwissen/Produkte-und-Dienstleistungen/Barrierefreiheitsstaerkungsgesetz/FAQ/faq_node.html>
- <https://nda.ie/news/en301549-published>
- <https://www.gesetze-im-internet.de/bitv_2_0/BJNR184300011.html>
- <https://www.bfit-bund.de/DE/Publikation/einschaetzung-overlaytools.html>
- <https://www.bfit-bund.de/SharedDocs/Downloads/DE/Publikation/overlay-tools-stand.pdf>
- <https://www.w3.org/TR/WCAG22/>
- <https://digital-strategy.ec.europa.eu/en/policies/web-accessibility>
- <https://www.edf-feph.org/publications/joint-statement-on-accessibility-overlays/>
- <https://www.edf-feph.org/accessibility-overlays-dont-guarantee-compliance-with-european-legislation/>
- <https://overlayfactsheet.com/en/>
- <https://www.der-paritaetische.de/alle-meldungen/mit-overlay-tools-mehr-digitale-barrierefreiheit-erreichen/>
- <https://www.zdh.de/ueber-uns/fachbereich-organisation-und-recht/praxis-recht-/-leitfaeden/praxis-recht-barrierefreiheit-von-webseiten/>
- <https://ftc.gov/news-events/news/press-releases/2025/04/ftc-approves-final-order-requiring-accessibe-pay-1-million>
- <https://www.ftc.gov/news-events/news/press-releases/2025/01/ftc-order-requires-online-marketer-pay-1-million-deceptive-claims-its-ai-product-could-make-websites>
- <https://www.gesetze-im-internet.de/uwg_2004/__5.html>
- <https://eye-able.com/blog/digital-accessibility-austria-enforcement>
- <https://www.taylorwessing.com/en/insights-and-events/insights/2026/06/the-eaa-and-bfsg-recap-and-update>

### 9.5 Sprachausgabe im Browser (Web Speech API)

- <https://webaudio.github.io/web-speech-api/>
- <https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService>
- <https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/resources/network_speech_synthesis/mv3/manifest.json>
- <https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/resources/network_speech_synthesis/mv3/tts_extension.js>
- <https://chromium.googlesource.com/chromium/src/+/main/content/browser/speech/tts_controller_impl.cc>
- <https://readium.org/speech/docs/WebSpeech.html>
- <https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/configureonlinetexttospeech>
- <https://blogs.windows.com/msedgedev/2019/08/14/cloud-powered-voices-microsoft-edge-chromium/>
- <https://raw.githubusercontent.com/mozilla-firefox/firefox/main/dom/media/webspeech/synth/speechd/SpeechDispatcherService.cpp>
- <https://raw.githubusercontent.com/mozilla-firefox/firefox/main/dom/media/webspeech/synth/windows/SapiService.cpp>
- <https://raw.githubusercontent.com/mozilla-firefox/firefox/main/dom/media/webspeech/synth/android/SpeechSynthesisService.cpp>
- <https://bugzilla.mozilla.org/show_bug.cgi?id=1821875>
- <https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/platform/cocoa/PlatformSpeechSynthesizerCocoa.mm>
- <https://chromium.googlesource.com/chromium/src/+/main/content/public/android/java/src/org/chromium/content/browser/TtsPlatformImpl.java>
- <https://help.eye-able.com/en/what-data-is-transferred-when-using-the-assist-read-aloud-feature>

### 9.6 WordPress und Plugin-Richtlinien

- <https://developer.wordpress.org/plugins/wordpress-org/detailed-plugin-guidelines/>
- <https://developer.wordpress.org/plugins/wordpress-org/common-issues/>
- <https://raw.githubusercontent.com/WordPress/plugin-check/trunk/includes/Checker/Checks/Plugin_Repo/Offloading_Files_Check.php>
- <https://raw.githubusercontent.com/WordPress/WordPress/master/wp-includes/update.php>
- <https://raw.githubusercontent.com/WordPress/WordPress/master/wp-includes/formatting.php>
- <https://make.wordpress.org/core/2021/06/29/introducing-update-uri-plugin-header-in-wordpress-5-8/>
- <https://developer.wordpress.org/plugins/plugin-basics/uninstall-methods/>
- <https://datenschutzkonferenz-online.de/media/oh/OH_Digitale_Dienste.pdf>
- <https://developer.wordpress.org/plugins/privacy/suggesting-text-for-the-site-privacy-policy/>
- <https://opendyslexic.org/>
- <https://www.fontsquirrel.com/license/atkinson-hyperlegible>
- <https://make.wordpress.org/themes/handbook/get-involved/onboarding-for-new-reviewers/licensing-assets/>
- <https://make.wordpress.org/core/2021/02/23/introducing-script-attributes-related-functions-in-wordpress-5-7/>
- <https://developer.wordpress.org/reference/hooks/wp_inline_script_attributes>
- <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src>
- <https://www.bfit-bund.de/SharedDocs/Downloads/DE/Publikation/overlay-tools-stand.pdf>
- <https://www.ftc.gov/news-events/news/press-releases/2025/01/ftc-order-requires-online-marketer-pay-1-million-deceptive-claims-its-ai-product-could-make-websites>
- <https://www.bfit-bund.de/DE/Publikation/einschaetzung-overlaytools.html>
- <https://www.gesetze-im-internet.de/bitv_2_0/BJNR184300011.html>
- <https://iapp.org/news/a/is-this-the-end-of-consent-less-tracking-by-online-platforms-in-the-eu>
- <https://www.edf-feph.org/publications/joint-statement-on-accessibility-overlays/>
