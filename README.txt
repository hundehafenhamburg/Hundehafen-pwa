Hundehafen PWA V1

Enthalten:
- index.html
- style.css
- app.js
- manifest.webmanifest
- sw.js
- PWA-/Apple-Icons
- originales Hundehafen-Logo

Daten:
Die Anwendung speichert die echten Arbeitsdaten weiterhin lokal im Browser/PWA-Speicher
(localStorage). Sie werden nicht auf einen Server übertragen.

Installation auf iPhone:
1. Den kompletten Ordner über HTTPS bereitstellen.
2. Adresse in Safari öffnen.
3. Teilen -> Zum Home-Bildschirm.
4. Hundehafen über das neue Icon starten.
5. Einen Testdatensatz anlegen, App komplett schließen und erneut öffnen.
6. Unter Einstellungen eine Datensicherung exportieren.

Wichtig:
Eine PWA kann nicht korrekt direkt über file:// oder aus der Dateien-App installiert werden.
Für Service Worker und Offline-Cache braucht sie HTTPS (localhost ist nur für Entwicklung eine Ausnahme).

Backup:
Die Datensicherung bleibt wichtig, weil der Datenbestand zunächst ausschließlich lokal
auf dem jeweiligen iPhone gespeichert wird.
