# Veröffentlichung im WordPress.org-Plugin-Verzeichnis

Diese Anleitung beschreibt, wie LocalAccessible in das offizielle Plugin-Verzeichnis auf WordPress.org kommt und wie spätere Versionen veröffentlicht werden. Stand: Dezember 2026, Grundlage ist das Plugin-Handbuch auf developer.wordpress.org.

## Was im Plugin bereits vorbereitet ist

- **Name und Slug:** „LocalAccessible“, Slug, Ordner, Hauptdatei und Text-Domain `localaccessible`. Namen und Slugs, die mit „WP“ beginnen, nimmt das Verzeichnis bei neuen Plugins nicht an.
- **Keine eigene Update-Quelle:** Der Header `Update URI` ist entfernt (im Verzeichnis nicht erlaubt).
- **`readme.txt`** im WordPress-Format: Beschreibung, FAQ, Screenshot-Beschriftungen, Changelog, Lizenz- und Schriftangaben.
- **Grafiken für die Plugin-Seite** (Banner, Icon, Screenshots) im Ordner [`.wordpress-org/`](../.wordpress-org/). Sie gehören später in den SVN-Ordner `assets`, nicht ins Plugin-ZIP.
- **Installierbares ZIP:** `dist/localaccessible.zip`, erzeugt mit `bin/build-zip.sh`.
- **Plugin Check** (das Prüfwerkzeug, das WordPress.org beim Hochladen automatisch ausführt) meldet für das ZIP keine Fehler.
- Keine Versprechen zur Rechtskonformität (Richtlinie 9), keine externen Anfragen (Richtlinie 7), keine Werbe- oder Credit-Links (Richtlinie 10).

## Deine Schritte vor dem Einreichen

1. **Konto auf WordPress.org** anlegen oder ein vorhandenes nutzen. Die Zwei-Faktor-Anmeldung ist für das Einreichen Pflicht. Lege im Profil außerdem ein **SVN-Passwort** an; es wird später für das Hochladen der Versionen gebraucht. Mails von `plugins@wordpress.org` dürfen nicht im Spam landen – die gesamte Prüfung läuft per E-Mail.
2. **Benutzernamen eintragen:** In `readme.txt` die Zeile `Contributors: your-wordpress-org-username` durch deinen WordPress.org-Benutzernamen ersetzen (mehrere Namen kommagetrennt).
3. **ZIP neu bauen:** Änderung committen und `bin/build-zip.sh` ausführen. Das Skript baut `dist/localaccessible.zip` aus dem eingecheckten Stand.
4. Optional: `readme.txt` mit dem Readme-Validator auf wordpress.org prüfen (Plugins → Developers → Readme Validator).

## Einreichen

1. Auf <https://wordpress.org/plugins/developers/add/> anmelden und `dist/localaccessible.zip` hochladen.
2. Beim Hochladen läuft Plugin Check automatisch. Fehler blockieren das Hochladen, Warnungen werden nur angezeigt.
3. Der Slug ergibt sich aus dem Plugin-Namen: `localaccessible`. Er lässt sich vor Beginn der Prüfung **einmal** ändern, nach der Freigabe nie mehr.
4. Pro Konto ist nur **eine** Einreichung gleichzeitig möglich.

## Prüfung durch das Plugins-Team

- Die Prüfung läuft per E-Mail. Laut Team gibt es die erste Rückmeldung innerhalb von etwa vier Wochen; die Warteschlange ist lang.
- Im **selben E-Mail-Verlauf** antworten, **alle** genannten Punkte beheben und das korrigierte ZIP über die Einreichungsseite hochladen.
- Eine Prüfung, die drei Monate unbeantwortet bleibt, wird geschlossen.

## Nach der Freigabe: Upload per SVN

WordPress.org verteilt Plugins aus einem SVN-Repository. Nach der Freigabe kommt eine E-Mail mit den Zugangsdaten. Benötigt wird ein SVN-Client (z. B. `svn` auf der Kommandozeile, TortoiseSVN unter Windows).

Erste Veröffentlichung (Version 1.0.0), ausgeführt im Ordner dieses Repositorys:

```bash
svn checkout https://plugins.svn.wordpress.org/localaccessible ../localaccessible-svn
```

```bash
rm -rf /tmp/localaccessible-zip && unzip -q dist/localaccessible.zip -d /tmp/localaccessible-zip
```

```bash
rsync -a --delete /tmp/localaccessible-zip/localaccessible/ ../localaccessible-svn/trunk/
```

```bash
rsync -a --delete .wordpress-org/ ../localaccessible-svn/assets/
```

```bash
cd ../localaccessible-svn && svn add --force trunk assets && svn cp trunk tags/1.0.0
```

```bash
svn propset svn:mime-type image/png assets/*.png && svn propset svn:mime-type image/svg+xml assets/*.svg
```

```bash
svn commit -m "LocalAccessible 1.0.0" --username DEIN-WORDPRESS-ORG-NAME
```

Beim Commit wird das SVN-Passwort aus dem Profil abgefragt. Danach ist das Plugin sofort auf seiner Seite im Verzeichnis zu sehen; in der Suche taucht es in der Regel nach 6 bis 14 Tagen auf.

## Spätere Versionen

1. Versionsnummer an **drei** Stellen gleich erhöhen: `Version:` im Kopf von `localaccessible.php`, die Konstante `WPLA_VERSION` in derselben Datei und `Stable tag:` in `readme.txt`. Einen Changelog-Eintrag ergänzen.
2. Committen und `bin/build-zip.sh` ausführen.
3. Im SVN-Ordner `trunk` aktualisieren, gelöschte Dateien entfernen und die neue Version taggen:

```bash
rm -rf /tmp/localaccessible-zip && unzip -q dist/localaccessible.zip -d /tmp/localaccessible-zip && rsync -a --delete /tmp/localaccessible-zip/localaccessible/ ../localaccessible-svn/trunk/
```

```bash
cd ../localaccessible-svn && svn add --force trunk && svn status | awk '/^!/ {print $2}' | xargs -r svn rm
```

```bash
svn cp trunk tags/1.0.1 && svn commit -m "LocalAccessible 1.0.1" --username DEIN-WORDPRESS-ORG-NAME
```

Hinweise:

- Neue Versionen werden erst nach einer automatischen Sicherheitsprüfung (derzeit etwa 6 Stunden) als Update an Websites ausgeliefert.
- Nach jeder neuen WordPress-Hauptversion „Tested up to“ in `readme.txt` erhöhen – in `trunk` **und** im aktuellen Tag, weil die Plugin-Seite die `readme.txt` des Tags anzeigt.
- GitHub und WordPress.org auf demselben Stand halten. Wird Code dauerhaft woanders aktueller verteilt als im Verzeichnis, kann das Plugin entfernt werden (Richtlinie 3).
- Grafiken ändern: Dateien in `.wordpress-org/` austauschen und in den SVN-Ordner `assets` übernehmen. Dateinamen und Größen müssen gleich bleiben.

## Übersetzungen

Nach der Freigabe erscheinen die Texte auf translate.wordpress.org. Dortige Sprachpakete haben Vorrang vor den mitgelieferten Dateien. Bis ein deutsches Sprachpaket freigegeben ist, nutzt das Plugin die mitgelieferten Übersetzungen (`languages/`). Die vorhandenen Übersetzungen lassen sich dort einspielen; dafür beim deutschen Übersetzungsteam (Polyglots) Rechte als „Project Translation Editor“ für das Plugin anfragen.

## Umstieg von der GitHub-Version „WP LocalAccessible“

Die frühere GitHub-Version lag im Ordner `wp-localaccessible`. WordPress betrachtet LocalAccessible deshalb als neues Plugin; ein automatisches Update gibt es nicht. Die Einstellungen werden übernommen, weil sich die internen Namen nicht geändert haben. Wichtig: Beim **Löschen** der alten Version würde deren Deinstallationsroutine die gemeinsamen Einstellungen entfernen. Deshalb:

1. In der alten Version unter **Erweitert** die Option zum Löschen der Daten beim Deinstallieren ausschalten und speichern (oder die Einstellungen vorher exportieren).
2. Die alte Version deaktivieren und löschen.
3. LocalAccessible installieren und aktivieren. Danach die Lösch-Option bei Bedarf wieder einschalten.
