# Tests

Die Tests gehören nicht zum ausgelieferten Plugin (sie sind per `.gitattributes`
vom ZIP ausgeschlossen).

## Statische Prüfung „100 % lokal“

```bash
npm run test:static
```

Durchsucht alle ausgelieferten PHP-, JS-, CSS-, SVG- und JSON-Dateien nach
Adressen anderer Server, Netzwerk-APIs (`fetch`, `XMLHttpRequest`, `sendBeacon`,
`WebSocket`, `EventSource`) und Cookie-Zugriffen. Erlaubt sind nur
XML-Namensräume sowie die URLs im Plugin-Kopf.

## End-to-End-Test im Browser

Voraussetzungen: eine WordPress-Installation mit aktivem Plugin, Node.js ≥ 18.

```bash
npm install
npx playwright install chromium
WPLA_URL=https://example.test/eine-seite/ npm run test:e2e
```

Der Test ruft die Seite als nicht angemeldete Besucherin auf und prüft:

1. keine Anfragen an andere Server (auch nicht beim Einschalten aller Funktionen),
2. keine Cookies,
3. vor der ersten Einstellung wird nichts im Browser gespeichert, „Zurücksetzen“
   entfernt alles wieder,
4. das Bedienfeld lässt sich per Tastatur öffnen und schließen, der Fokus wandert
   hinein und zurück,
5. alle aktivierten Funktionen lassen sich ohne JavaScript-Fehler einschalten,
6. axe-core findet im geöffneten Bedienfeld keine Verstöße gegen WCAG 2.x A/AA.

Automatische Tests ersetzen keine manuelle Prüfung mit Screenreadern
(NVDA, JAWS, VoiceOver, TalkBack), Tastatur und Vergrößerung.
