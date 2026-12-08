# AGENTS.md – Projekt-Leitplanken (2-Jahres-Wrapped iOS PWA)

Diese Datei definiert verbindliche Architektur-, Design- und Coding-Regeln für alle Arbeiten an diesem Repository. Das vollständige inhaltliche Konzept liegt in `STORYBOARD.md`.

## 1. Projektziel & Zielplattform
* **Typ:** Interaktive, Mobile-First **iOS Progressive Web App (PWA)** im Stil von Spotify Wrapped zum 2-jährigen Jahrestag.
* **Referenz-Startdatum:** `2024-12-13T00:00:00+01:00`
* **Primäres Zielgerät:** iPhone (Safari & iOS Standalone-PWA ab iOS 16+).
* **Sekundäres Zielgerät:** Desktop-Browser (nur für Entwicklung & Testing – muss immer über Maus/Tastatur bedienbar sein).

## 2. Fester Tech-Stack
Verwende ausschließlich diesen Stack und führe ohne Rücksprache keine konkurrierenden Libraries ein:
* **Core:** React 18+, Vite, TypeScript (`strict: true`), Tailwind CSS
* **Animationen:** `motion` (Framer Motion) für UI/Layout-Übergänge (`layoutId`, Springs)
* **3D & Shader:** `three`, `@react-three/fiber` (nur für leichte Hintergrund-Shader & dezente 3D-Elemente)
* **Audio:** `howler` (oder dünner Wrapper um Web Audio API) für Crossfades, Ducking und Sound-Effekte
* **Icons:** `lucide-react`

## 3. Harte iOS-PWA-Regeln (NICHT verletzen)
1. **Viewport & Safe Areas:**
   * Nutze immer `h-dvh` (`100dvh`), **niemals** `100vh`.
   * Beachte immer `env(safe-area-inset-top)` und `env(safe-area-inset-bottom)` (Notch / Dynamic Island / Home-Indicator).
2. **Natives App-Gefühl:**
   * Global gesetzt: `overscroll-behavior: none`, `user-select: none`, `-webkit-touch-callout: none`, `-webkit-tap-highlight-color: transparent`.
   * Kein ungewolltes vertikales Scrollen auf Story-Slides.
3. **Video auf iOS:**
   * Jedes `<video>`-Element **muss** zwingend `playsInline` besitzen, damit iOS nicht den nativen Vollbild-Player öffnet.
   * Autoplay-Videos (z. B. Polaroid-Loop) müssen `muted`, `loop` und `playsInline` haben.
4. **Audio & Gyroskop-Entsperrung:**
   * iOS blockiert Audio und `DeviceOrientationEvent` ohne explizite User-Geste.
   * Beide werden zentral **beim ersten Tap auf dem Start-Screen (Slide 1)** entsperrt (`AudioContext.resume()` + `DeviceOrientationEvent.requestPermission()`).
   * Audio muss bei `document.visibilitychange` (`hidden`) sofort pausieren und bei Rückkehr sauber fortsetzen.
5. **Performance & Gyroskop:**
   * **NIEMALS** Gyroskop- oder Pointer-Daten (60 Hz) in React `useState` speichern.
   * Schreibe geglättete Werte (`lerp` + Nullpunkt-Kalibrierung) über `requestAnimationFrame` direkt in CSS Custom Properties (`--rx`, `--ry`, `--px`, `--py`) auf dem Container oder in Shader-Uniforms.
   * Animiere ausschließlich GPU-freundliche Eigenschaften (`transform`, `opacity`).
   * Zahlen-Counter müssen zwingend `font-variant-numeric: tabular-nums` (`tabular-nums`) nutzen, um Layout-Zittern zu vermeiden.

## 4. Desktop- & Entwicklungs-Fallbacks
Damit alle Slides lokal im Desktop-Browser testbar sind, muss jedes mobile Feature einen Fallback haben:
* **Gyroskop → Maus:** Wenn kein Gyroskop verfügbar/erlaubt ist, steuert die normalisierte Mausposition dieselben `--rx` / `--ry` Variablen.
* **Touch-Navigation → Tastatur:** Pfeiltasten (`ArrowRight`, `ArrowLeft`) und `Space` (Pause/Play) steuern die Story zusätzlich zu Tap-Zonen.
* **Standalone-Check (0a):** Im Dev-Modus (`import.meta.env.DEV`) darf der Install-Prompt überspringbar sein (z. B. per `?skipInstall=1` oder kleinem Dev-Skip-Button).
* **PIN-Screen (0b):** Im Dev-Modus optional per URL-Parameter (`?slide=6`) direkt auf einzelne Slides springen können.

## 5. Ordnerstruktur & Architektur
Halte Daten, Services und UI strikt getrennt:

```text
src/
├── config/
│   └── storyConfig.ts      # Zentrale Config: Texte, Daten, Quiz-Werte, Song-Kapitel, Asset-Pfade
├── services/
│   └── audioManager.ts     # Zentraler Audio-Controller (Crossfades, Ducking, SFX, Mute)
├── hooks/
│   ├── useGyroscope.ts     # DeviceOrientation + Zeroing + Lerp + Maus-Fallback
│   ├── useLiveTimer.ts     # Live-Berechnung seit 2024-12-13T00:00:00+01:00
│   └── useStoryNav.ts      # State-Machine (install -> pin -> intro -> story -> finale)
├── components/
│   ├── ui/                 # Wiederverwendbare Primitives (HoloCard, MediaPlaceholder, ProgressBar)
│   ├── background/         # WebGL/Shader-Hintergrund mit Kapitel-Farbpaletten
│   └── slides/             # Eine isolierte Komponente pro Slide (Slide01Intro.tsx, ..., Slide14Finale.tsx)
└── styles/
    └── globals.css         # iOS-Reset, Safe-Areas, Holo-CSS-Layer, Fonts

public/
└── assets/
    ├── audio/              # Kapitel-Songs & SFX (.mp3 / .m4a)
    ├── images/             # Fotos, Cover, Minecraft-Skins (.webp / .png)
    ├── videos/             # Konzert-Clips & Abschluss-Video (.mp4)
    └── room-layers/        # Deckungsgleiche Wohnzimmer-Ebenen (.svg / .png)
```

### Wichtige Architektur-Regeln:
* **Keine Hardcoded-Daten in Slides:** Alle Texte, Datumsangaben, Zahlen, Song-Pfade und Karten-Inhalte kommen aus `src/config/storyConfig.ts`.
* **Interaktive vs. Auto-Advance-Slides:** Slides mit eigener Interaktion (Notizen-App, Reisen-Karte, Kartenpacks, Plattenspieler, Wohnzimmer, Finale) haben **keinen** Auto-Timer, sondern einen klaren „Weiter“-Button, sobald die Kern-Interaktion erledigt (oder optional überspringbar) ist.

## 6. Platzhalter-Konvention für fehlende Assets
Da echte Fotos, Videos, Grafiken und MP3s schrittweise ergänzt werden, darf die App **niemals** durch fehlende Dateien crashen:
* **Bilder/Videos:** Nutze eine gemeinsame `<MediaPlaceholder>`-Komponente, die bei `onError` oder leerem Pfad eine stilvolle, farbige Box im passenden Seitenverhältnis mit dem erwarteten Dateinamen (z. B. `images/berlin-01.webp`) anzeigt.
* **Audio:** Wenn eine Audio-Datei noch nicht existiert (`404`), fängt `audioManager.ts` den Fehler still ab, loggt eine kurze `console.warn` und lässt die Story ohne Abbruch weiterlaufen.
* **Wohnzimmer-Ebenen:** Solange finale Illustrationen fehlen, rendere saubere, stilisierte SVG-Platzhalter pro Ebene (Wand, Fenster, Sofa, Teppich, Deko).

## 7. Arbeitsweise für den Agenten
* **Verbindliche Rückfragen vor jedem neuen Schritt:** Bevor du mit der Implementierung einer neuen Phase, einer neuen Slide oder eines größeren Features beginnst, **stoppe zuerst und stelle gezielte, ausführliche Rückfragen**, um alle offenen Details mit dem User abzustimmen. Triff keine eigenmächtigen Annahmen und beginne erst mit dem Coding, nachdem der User die Fragen beantwortet bzw. grünes Licht gegeben hat. Kläre dabei insbesondere:
  * **Visuelles Design & Stimmung:** Konkreter Stil, Farbpalette, Typografie, Layout-Aufteilung, gewünschte Animationen und Timing.
  * **Interaktion & Ablauf:** Genaue Gesten/Bedienung, Übergänge zur nächsten Slide (Auto-Advance vs. manueller Button), optionale Extras oder Easter Eggs.
  * **Inhalte & Personalisierung:** Konkrete Texte, Namen, Datumsangaben, Zahlen, Song-Ausschnitte oder ob zunächst Platzhalter verwendet werden sollen.
  * **Assets & Technik:** Welche Bilder, Videos, Grafiken oder Audio-Dateien bereits vorliegen und wie fehlende Assets/Effekte (z. B. SVG, Canvas, Shader) umgesetzt werden sollen.
* **Schrittweise vorgehen:** Implementiere immer nur die aktuell angefragte Phase oder Slide sauber und vollständig.
* **Kein Over-Engineering:** Halte Komponenten klein, lesbar und typensicher.
* **Design-Qualität:** Vermeide generische Standard-Tailwind-Karten; achte auf weiche Übergänge, klare Typografie-Hierarchie und stimmige Kapitel-Farben laut `Planung/2_jahres_wrapped_storyboard.md`.
