# 2-Jahres-Wrapped – Storyboard & Konzept

Interaktive, Mobile-First **iOS PWA** zum 2-jährigen Jahrestag (Startdatum: **13.12.2024, 00:00 Uhr**).

---

## 1. Technische Rahmenbedingungen (iOS PWA)

* **Stack:** React + Vite + TypeScript + Tailwind CSS, Motion (Framer Motion) / GSAP, WebGL/GLSL-Shader (React Three Fiber) & CSS-3D-Holo-Layer, Howler.js / Web Audio API.
* **Full-Screen:** `display: standalone` im Manifest, `viewport-fit=cover`, `apple-mobile-web-app-status-bar-style: black-translucent`, Safe-Area-Padding (`env(safe-area-inset-top)`).
* **App-Gefühl:** `overscroll-behavior: none`, `user-select: none`, `-webkit-touch-callout: none`, `-webkit-tap-highlight-color: transparent`, `h-dvh`.
* **Gyroskop:** `DeviceOrientationEvent` mit einmaliger iOS-Freigabe über den Start-Tap, relativer Nullpunkt-Kalibrierung (Zeroing + sanfter Tiefpassfilter) und Touch-/Maus-Fallback für Desktop.
* **Audio:** Selbst gehostete, normalisierte MP3/M4A-Snippets (128–192 kbps) mit weichen Crossfades (~1 s), Ducking bei Bedarf und automatischem Pause-Handling bei `visibilitychange`.
* **Video:** Immer mit `playsinline`, damit iOS nicht ungewollt den nativen Vollbild-Player aufreißt.
* **Referenz-Zeitstempel:** `2024-12-13T00:00:00+01:00` (Zahlen mit `tabular-nums` gegen Zittern).

---

## 2. Audio- & Kapitel-Übersicht

| Abschnitt | Slides | Song / Audio | Übergang |
| :--- | :--- | :--- | :--- |
| **Pre-Roll** | 0a, 0b, 1 | Stumm | Start-Tap entsperrt `AudioContext` + Gyroskop |
| **Kapitel 1** | 2, 3 | *Glücklich* – 01099 | Weicher Fade-in auf Slide 2 (+ dezenter Discord-Join-Sound auf Slide 3) |
| **Kapitel 2** | 4, 5 | *Fahr uns nach Hause pt2.* – Paula Hartmann | Crossfade beim Übergang zu Minecraft (Slide 4) |
| **Kapitel 3** | 6 | *Such mit mir* – Levin Liam | Crossfade beim Rückwärts-Counter / 13.12.24 |
| **Kapitel 4** | 7, 8 | *Sonnenschein* – Sampagne | Crossfade bei „Was ist seit dem passiert?“ |
| **Konzerte** | 9 | *Hintergrundmusik aus* | Fade-out beim Wechsel in Apple Notizen; Originalton der Konzert-Clips |
| **Kapitel 5** | 10, 11 | *Meer fahren* – BHZ | Fade-in bei „Unsere Reisen“, läuft weiter durch die Kartenpacks |
| **Plattenspieler** | 12 | *Hintergrundmusik aus* | Interaktive Song-Snippets pro aufgelegter Vinyl-Platte (+ Vinyl-Knistern) |
| **Kapitel 6** | 13, 14 | *Ohne Ende* – Levin Liam | Fade-in im Wohnzimmer, läuft bis zum Start des Abschluss-Videos |
| **Abschluss-Video** | 14 | *Originalton Video* | *Ohne Ende* fadet aus, sobald „Nachricht abspielen“ getippt wird |

---

## 3. Detaillierter Ablauf (Slide für Slide)

### Pre-Roll

#### 0a. Install-Check *(nur falls nicht im Standalone-Modus)*
* **Logik:** Prüft `window.matchMedia('(display-mode: standalone)').matches`.
* **Inhalt:** Liebevoll gestalteter Hinweis (*„Tippe unten auf Teilen → Zum Home-Bildschirm, um dein Geschenk im Vollbild auszupacken“*).

#### 0b. PIN-Screen
* **Inhalt:** Minimalistisches Eingabefeld mit einzelnen Ziffern-Boxen (`inputmode="numeric"`).
* **Interaktion:** Bei Eingabe der letzten richtigen Ziffer automatischer Übergang ohne separaten Bestätigen-Button.

#### Slide 1: Start-Screen (Live-Timer)
* **Inhalt:** Ruhiger, dunkler Screen mit wenig Text. Ein Live-Counter seit `13.12.2024 00:00` wechselt die Einheiten durch (*2 Jahre → 24 Monate → 730 Tage → … → laufende Sekunden*).
* **Hinweis unten:** Dezent: *„Ton an & tippen zum Starten“*.
* **Technik:** Dieser erste Tap entsperrt gleichzeitig Audio, fragt `DeviceOrientationEvent.requestPermission()` an und startet das Preloading/die Story.

---

### Kapitel 1: Wie alles begann

#### Slide 2: Übersicht
* **Audio:** *Glücklich* – 01099 fadet weich ein.
* **Inhalt:** Kurzer, gestaffelt eingeblendeter Überblick der 5 Kapitel (ohne Spoiler):
  1. **Wie alles begann**
  2. **Tag 1**
  3. **2 Jahre in Zahlen**
  4. **Unterwegs & was uns verbindet**
  5. **Was noch kommt**

#### Slide 3: Der ganz frühe Beginn (Online)
* **Audio:** *Glücklich* läuft weiter; dezenter Discord-Join-Sound beim Einblenden des unteren Bereichs.
* **Visuals:** Hintergrund-Shader verläuft von Twitch-Lila (oben) zu Discord-Blurple (unten).
* **Ablauf:**
  1. **Oben (Twitch-Chat):** Nachgebauter Twitch-Chat, in dem nacheinander 2–3 kurze Nachrichten von beiden Nutzernamen erscheinen.
  2. **Unten (Discord-Call):** Erscheint zeitversetzt darunter – mit beiden Profilbildern, organisch pulsierenden grünen Sprech-Ringen und einem mitlaufenden Call-Timer.

#### Slide 4: Lange Minecraft-Nächte
* **Audio:** Crossfade zu *Fahr uns nach Hause pt2.* – Paula Hartmann.
* **Übergang:** Der Discord-Call-Block rutscht nahtlos nach oben (`layout`-Animation) und der Call-Timer läuft einfach weiter.
* **Unten (Minecraft-Szene):** Beide Minecraft-Skins (leichtes 3D/Gyro oder vorgerenderte Posen) + ein Minecraft-Huhn mit Nametag (halbtransparente dunkle Box + Pixelfont), das zwischen verschiedenen Namen durchwechselt.
* **Visuals:** Hintergrund-Shader geht unten in ein dunkles Minecraft-Nachtblau mit dezenten Sternen / warmem Fackel-Schimmer über.

#### Slide 5: Erstes Treffen in echt (Berlin)
* **Audio:** *Fahr uns nach Hause pt2.* läuft weiter.
* **Einstieg:** Standort- & Datums-Tag (`Berlin · [Wochenend-Datum]`) + stilisiertes digitales Ski-Aggu-Konzertticket.
* **Interaktion:** Wisch-/antippbarer **Polaroid-Stapel** mit Fotos vom Wochenende (leichtes Gyroskop-Neigen).
* **Video-Polaroid:** Ein kurzes Konzert-Video mitten im Stapel (`playsinline`, `loop`, standardmäßig stumm; optional kleines Sound-Icon, das die Hintergrundmusik kurz runterdimmt).

---

### Kapitel 2: Tag 1

#### Slide 6: 13.12.2024 – Düsseldorf (Red Bull Soundclash)
* **Audio:** Crossfade zu *Such mit mir* – Levin Liam.
* **Intro-Animation:** Der Counter vom Start-Screen läuft mit einer starken *Ease-in-out*-Kurve rückwärts (*2 Jahre → 1 Jahr → 6 Monate → Tage → … → 0* – langsam startend, in der Mitte schnell, am Ende wieder langsam abbremsend). Bei `0` verwandelt er sich in **13.12.24** und rutscht nach oben.
* **Visuals:** Gedimmtes, atmosphärisches Rot-Blau-Leuchten im Hintergrund-Shader (dezente Anspielung auf den Red Bull Soundclash).
* **Interaktion (1. großer Holo-Moment):**
  * **Vorderseite:** Gemeinsames Foto vor der Show als **Gyroskop-Holo-Karte**.
  * **Rückseite (3D-Flip bei Tap):** Location & Datum (*Düsseldorf · 13.12.24*), Line-up (*Ski Aggu & 01099 vs. Summer Cem & KC Rebell*) und ein kurzer persönlicher Satz.

---

### Kapitel 3: 2 Jahre in Zahlen (*„Was ist seit dem passiert?“*)

#### Slide 7: Nachrichten & Anrufe
* **Audio:** Crossfade zu *Sonnenschein* – Sampagne (warme Sonnen-/Pfirsich-Palette im Shader).
* **Teil 1 – Nachrichten:** Gemeinsamer Zähler (WhatsApp + Discord) zählt auf die Gesamtzahl hoch. Darunter wechselt live ein Vergleichs-Label mit, das die wachsende Zahl greifbar macht (z. B. *Nummer-1-Hits → Plätze im Bus → Bewohner eines Dorfes → …*).
* **Teil 2 – Anrufe & Zeit:** Anzahl der Anrufe (Telefon + FaceTime) und gesamte Anrufzeit zählen hoch, am Ende übersetzt in eine greifbare Einheit (z. B. *X Tage am Stück*).

#### Slide 8: Pendeln (Stuttgart ↔ Berlin)
* **Audio:** *Sonnenschein* läuft weiter.
* **Visuals:** Minimalistische Linie zwischen **Stuttgart** und **Berlin** mit hin- und herflitzendem Lichtpunkt, während die Anzahl der Fahrten hochzählt.
* **Interaktion (2 Schätz-Quizfragen per Touch-Slider):**
  1. *Wie viel Geld haben die Tickets insgesamt gekostet?* → Auflösung + kurze Reaktion.
  2. *Wie viele Kilometer haben wir zurückgelegt?* → Auflösung + kurzer Entfernungsvergleich.

#### Slide 9: Konzerte & Festival (Apple Notizen)
* **Audio:** *Sonnenschein* fadet beim Übergang sauber aus.
* **Übergang:** iOS-App-Switcher-Animation – der „DB Navigator“ wird zur Seite gewischt und **Apple Notizen** öffnet sich.
* **Visuals:** Authentischer iOS-Notizen-Look (`-apple-system`, gelber `< Ordner`-Akzent) nach Vorbild ihrer eigenen Konzert-Liste.
* **Interaktion:** Gemeinsam besuchte Konzerte/Festivals sind als antippbar markiert (Häkchen/Play-Icon). Ein Tap öffnet ein Video-Overlay (`playsinline`) mit kurzem Konzert-Clip und **Originalton**. Kein Auto-Timer; manueller „Weiter“-Button unten.

---

### Kapitel 4: Unterwegs & was uns verbindet

#### Slide 10: Unsere Reisen (Interaktive Karte)
* **Audio:** *Meer fahren* – BHZ fadet ein.
* **Einstieg:** Überschrift *„Unsere Reisen“*.
* **Interaktion:** Per Tippen startet jeweils die animierte Route auf einer Karte (SVG-Europakarte oder MapLibre GL) mit passendem Transport-Icon:
  1. **Stuttgart → Straßburg** *(Bus · 6 Monate)*
  2. **Stuttgart → Hamburg** *(Zug · 1 Jahr)*
  3. **Stuttgart → Rom** *(Flugzeug als Bogen · Erster Sommerurlaub)*
* **Fotos:** Bei Ankunft an jedem Stop öffnet sich eine wischbare Foto-Galerie; danach geht es weiter zur nächsten Station.

#### Slide 11: Karten-Sammelspiel (3 Booster-Packs)
* **Audio:** *Meer fahren* läuft weiter.
* **Inhalt:** 3 auswählbare Packs mit jeweils **5 Karten**:
  1. **Dates, die ich gerne mochte** *(5. Karte = Lieblingsdate mit vollem Gyroskop-Holo-Finish)*
  2. **Leckeres Essen, das wir gegessen haben**
  3. **Serien & Filme, die wir zusammen gesehen haben**
* **Interaktion:** Pack auswählen → oben mit dem Finger quer über die Verpackung wischen, um es aufzureißen (+ dezenter Aufreiß-Sound) → Karten nacheinander durchtippen. Sobald alle 3 Packs geöffnet sind, erscheint der „Weiter“-Button.

#### Slide 12: Musik, die mich an uns erinnert (Plattenspieler)
* **Audio:** *Meer fahren* fadet aus; Audio wird komplett von den Schallplatten gesteuert.
* **Interaktion:** Interaktiver Plattenspieler mit mehreren Vinyl-Platten (jeweils mit Song-Cover in der Mitte).
  * Platten können per **Drag-and-Drop oder einfachem Tippen** aufgelegt werden.
  * Tonarm schwenkt auf die Rille → kurzes Vinyl-Knistern → Song-Snippet startet.
  * Hintergrund-Shader passt sich dezent den Cover-Farben an; darunter erscheint ein kurzer Satz zur Erinnerung an den Song.

---

### Kapitel 5: Was noch kommt & Finale

#### Slide 13: Zukunftsslide – Erste gemeinsame Wohnung
* **Audio:** *Ohne Ende* – Levin Liam fadet ein.
* **Interaktion:** Interaktiver Wohnzimmer-Konfigurator auf Basis deckungsgleicher Grafik-Ebenen (*Ausblick → Wandfarbe/-muster → Fenster → Teppich → Sofa → Deko*), mit weichen Spring-Animationen beim Wechseln.
* **Details:** Persönliche Easter Eggs (z. B. kleiner Plattenspieler in der Ecke, gerahmtes Foto) und dezente Lichtstimmung passend zum gewählten Fensterausblick.

#### Slide 14: Finale – „Top Artist“-Nachricht & Abschluss
* **Audio:** *Ohne Ende* läuft zunächst weiter und fadet aus, sobald das Video gestartet wird.
* **Teil 1 (Spotify-Parodie):** Karte im Wrapped-Stil – *„Eine Nachricht für dich“* / Profilbild / *„Du bist die Nummer 1 für [Dein Name]“* + Play-Button (*„Nachricht abspielen“*).
* **Teil 2 (Persönliches Video):** Kurzes Video (2–3 Sätze) im Vollbild (`playsinline`, Originalton).
* **Teil 3 (Ruhiger Abschluss-Screen):**
  * Weiterlaufender Live-Timer vom Anfang (*„… und wir fangen gerade erst an.“*)
  * Button: **Wohnzimmer / Erinnerungskarte als Bild speichern**
  * Button: **Komplette 2-Jahres-Playlist öffnen** (Spotify / Apple Music)
  * **Kapitel-Menü:** Direktsprung zu Highlights (z. B. Notizen, Reisen, Kartenpacks, Plattenspieler, Wohnzimmer)

---

## 4. Checkliste: Daten & Assets vor dem Coding

* [ ] **Zahlen auswerten:** WhatsApp-Export (`>= 13.12.2024`), Discord-Suche (`after: 2024-12-13`), iPhone-Backup (`CallHistory.storedata`), DB-Buchungsbestätigungen (Anzahl Fahrten, Kosten, Kilometer).
* [ ] **Audio schneiden & normalisieren:** 6 Kapitel-Songs + Plattenspieler-Snippets (MP3/M4A, ~128–192 kbps) + UI-Sounds (Discord-Join, Pack-Aufreißen, Vinyl-Knistern).
* [ ] **Medien optimieren:** Fotos als WebP/AVIF in Mobile-Auflösung; Konzert-Clips und Abschluss-Video als kompakte MP4 (H.264/AAC).
* [ ] **Grafiken vorbereiten:** Minecraft-Skins & Huhn, 15 Karten-Inhalte + 3 Pack-Cover, Wohnzimmer-Ebenen (SVG/PNG), PWA-App-Icon.