import { APARTMENT_CONFIG } from './apartmentConfig';
export * from './apartmentConfig';

export type AudioTrackId =
  | 'chapter1'
  | 'chapter2'
  | 'chapter3'
  | 'chapter4'
  | 'chapter5'
  | 'chapter6';

export type SfxId = 'discordJoin' | 'packRip' | 'ticketRip' | 'vinylCrackle';

export interface AudioTrackConfig {
  id: AudioTrackId;
  title: string;
  artist: string;
  src: string;
  volume?: number;
}

export interface SlideMeta {
  id: number;
  slug: string;
  chapter: string;
  title: string;
  subtitle: string;
  interactive: boolean;
  audioTrack: AudioTrackId | null;
  gradient: readonly [string, string] | readonly [string, string, string];
  sampleAssetPath?: string;
}

export interface ConcertMediaItem {
  kind: 'video' | 'image';
  src: string;
}

export interface ConcertNoteItem {
  id: string;
  text: string;
  /** Optionaler Teilstring (z. B. Datumsbereich), der wie in iOS Notizen gelb unterstrichen wird */
  yellowUnderline?: string;
  checked: boolean;
  completed: boolean;
  media?: readonly ConcertMediaItem[];
}

export interface ConcertNoteGroup {
  year: string;
  items: readonly ConcertNoteItem[];
}

export interface TripStopConfig {
  id: 'strassburg' | 'hamburg' | 'rom';
  name: string;
  country: string;
  date: string;
  occasion: string;
  note: string;
  transport: 'bus' | 'train' | 'plane';
  /** Reale GPS-Koordinaten für Apple MapKit JS */
  lat: number;
  lon: number;
  /** SVG-Fallback-Koordinaten (ViewBox 0 0 1280 2048) */
  x: number;
  y: number;
  photos: readonly string[];
}

export interface BoosterCardConfig {
  id: string;
  title: string;
  date?: string;
  note: string;
  image: string;
  isRare?: boolean;
}

export interface BoosterPackConfig {
  id: 'dates' | 'food' | 'watch';
  shortTitle: string;
  title: string;
  /** Fotorealistisches, freigestelltes Satin-Folien-Booster-Pack */
  packImage: string;
  /** Metallischer Farbverlauf der Foil-Verpackung */
  gradientFrom: string;
  gradientVia: string;
  gradientTo: string;
  accentColor: string;
  cards: readonly BoosterCardConfig[];
}

export interface VinylTrackConfig {
  id: string;
  title: string;
  artist: string;
  note: string;
  cover: string;
  audio: string;
  palette: readonly [string, string, string];
}

export const STORY_CONFIG = {
  /** Referenz-Startdatum: 13.12.2024, 00:00 Uhr CET */
  anniversaryStartIso: '2024-12-13T00:00:00+01:00',

  /** 6-stelliger PIN für den Pre-Roll-Screen (0b) */
  pinCode: '131224',

  /** Cover-Bild auf Slide 1 (erscheint rechts ab den Sekunden) */
  introCoverImage: 'images/cover-bild.jpeg',

  /** Überschrift & Kapitel-Übersicht für Slide 2 (hier jederzeit frei anpassbar) */
  overviewHeading: 'Worauf wir zurück schauen',
  chapters: [
    'Der Beginn',
    'Tag 1',
    '2 Jahre in Zahlen',
    'Unterwegs & was uns verbindet',
    'Weitere Jahre',
  ],

  /** Audio-Tracks je Kapitel */
  audioTracks: {
    chapter1: {
      id: 'chapter1',
      title: 'Glücklich',
      artist: '01099',
      src: '/assets/audio/01-gluecklich.mp3',
      volume: 0.75,
    },
    chapter2: {
      id: 'chapter2',
      title: 'Fahr uns nach Hause pt2.',
      artist: 'Paula Hartmann',
      src: '/assets/audio/02-fahr-uns-nach-hause.mp3',
      volume: 0.75,
    },
    chapter3: {
      id: 'chapter3',
      title: 'Such mit mir',
      artist: 'Levin Liam',
      src: '/assets/audio/03-such-mit-mir.mp3',
      volume: 0.75,
    },
    chapter4: {
      id: 'chapter4',
      title: 'Sonnenschein',
      artist: 'Sampagne',
      src: '/assets/audio/04-sonnenschein.mp3',
      volume: 0.75,
    },
    chapter5: {
      id: 'chapter5',
      title: 'Meer fahren',
      artist: 'BHZ',
      src: '/assets/audio/05-meer-fahren.mp3',
      volume: 0.75,
    },
    chapter6: {
      id: 'chapter6',
      title: 'Ohne Ende',
      artist: 'Levin Liam',
      src: '/assets/audio/06-ohne-ende.mp3',
      volume: 0.75,
    },
  } satisfies Record<AudioTrackId, AudioTrackConfig>,

  /** UI-Soundeffekte */
  sfx: {
    discordJoin: '/assets/audio/sfx-discord-join.mp3',
    packRip: '/assets/audio/sfx-pack-rip.mp3',
    ticketRip: '/assets/audio/sfx-ticket-rip.mp3',
    vinylCrackle: '/assets/audio/sfx-vinyl-crackle.mp3',
  } satisfies Record<SfxId, string>,

  /** Daten für Slide 3 (Online-Beginn: Twitch-Chat & Discord-Call) */
  onlineBegin: {
    title: 'Frühes kennenlernen',
    twitchLogo: '/icons/Twitch Icon.png',
    twitchUsers: {
      bene: {
        name: 'TaxifahrerKarl',
        color: '#8a2be2',
        badge: 'images/Badge_Bene.png',
      },
      tati: {
        name: 'Teletatii',
        color: '#ff69b4',
        badge: 'images/badge_Tati.png',
      },
    },
    twitchMessages: [
      { id: 'm1', sender: 'tati' as const, text: '', emotes: ['images/emote1.webp'] },
      { id: 'm2', sender: 'bene' as const, text: 'yoo tati', emotes: ['images/emote2.webp'] },
      { id: 'm3', sender: 'tati' as const, text: 'alo', emotes: ['images/emote3.avif'] },
      { id: 'm4', sender: 'bene' as const, text: 'dc?', emotes: ['images/emote1.webp'] },
      { id: 'm5', sender: 'tati' as const, text: 'gleich da', emotes: ['images/emote2.webp', 'images/emote3.avif'] },
    ],
    discord: {
      channelLabel: 'Pleb | TALK1',
      /** Startzeit auf Slide 3 (00:14:20); rast auf Slide 4 symbolisch auf 05:47:12 hoch */
      initialCallSeconds: 14 * 60 + 20,
      minecraftTargetCallSeconds: 5 * 3600 + 47 * 60 + 12,
      users: [
        { id: 'bene', name: 'Bene', avatar: 'images/discord-bene.png' },
        { id: 'tati', name: 'Tatollini', avatar: 'images/discord-tati.png' },
      ],
    },
  },

  /** Daten für Slide 4 (Lange Minecraft-Nächte) */
  minecraft: {
    title: 'Über lange Minecraft-Nächte...',
    skins: {
      bene: 'images/skin_Bene.png',
      tati: 'images/Skin_Tati.png',
    },
    chickenNames: [
      'Rapper',
      'Kein Rapper',
      'Pashanim',
      'Magentarot',
      'Ski Akku',
      'Tarot',
    ],
  },

  /** Daten für Slide 5 (Erstes Treffen in echt – Berlin) */
  berlin: {
    title: '...unser erstes Treffen...',
    locationTag: 'Berlin · 25.–27.10.24',
    ticket: {
      artist: 'Ski Aggu',
      tour: 'Die letzte Tour',
      date: '26.10.24',
      venue: 'Max-Schmeling-Halle',
      city: 'Berlin',
    },
    polaroids: [
      { id: 'b1', kind: 'image' as const, src: 'images/berlin-01.jpeg', caption: '' },
      { id: 'b2', kind: 'image' as const, src: 'images/berlin-02.jpeg', caption: '' },
      { id: 'b3', kind: 'image' as const, src: 'images/berlin-03.jpeg', caption: '' },
      { id: 'b4', kind: 'video' as const, src: 'videos/berlin-ski-aggu.mp4', caption: '' },
      { id: 'b5', kind: 'image' as const, src: 'images/berlin-04.jpeg', caption: '' },
      { id: 'b6', kind: 'image' as const, src: 'images/berlin-05.jpeg', caption: '' },
      { id: 'b7', kind: 'image' as const, src: 'images/berlin-06.jpeg', caption: '' },
    ],
  },

  /** Daten für Slide 6 (Tag 1 – 13.12.2024 Düsseldorf · Red Bull Soundclash) */
  dayOne: {
    title: '...haben wir uns gefunden',
    dateLabel: '13.12.24',
    eventTitle: 'Red Bull Soundclash',
    venue: 'PSD Bank Dome, Düsseldorf',
    locationDate: 'Düsseldorf, 13.12.24',
    lineupRed: 'Ski Aggu & 01099',
    lineupBlue: 'Summer Cem & KC Rebell',
    photo: 'images/duesseldorf-holo.jpeg',
    arenaPhoto: 'images/duesseldorf-arena.webp',
    personalNote:
      'Die unangenehmste und gleichzeitig wichtigste Nacht meines Lebens :))',
  },

  /** Daten für Slide 7 (Nachrichten & Anrufe ab 13.12.24) */
  messagesCalls: {
    introTitle: 'Was haben wir seit dem erlebt?',
    messages: {
      total: 19343,
      whatsappTotal: 19006,
      discordTotal: 337,
      tatiCount: 9808,
      beneCount: 9198,
      milestones: [
        { min: 0, label: 'Schräglage, Stuttgart (~350)' },
        { min: 1300, label: 'Im Wizemann, Stuttgart (~1.300)' },
        { min: 3500, label: 'Columbiahalle, Berlin (~3.500)' },
        { min: 6500, label: 'Porsche-Arena, Stuttgart (~6.500)' },
        { min: 10000, label: 'Max-Schmeling-Halle, Berlin (~10.000)' },
        { min: 15000, label: 'PSD Bank Dome, Düsseldorf (~15.000)' },
        { min: 18500, label: 'LANXESS arena, Köln (~20.000)' },
      ],
    },
    calls: {
      totalCalls: 401,
      totalHours: 952,
      totalMinutes: 38,
      daysSummary: 'fast 40 Tage am Stück',
      longestLabel: 'Längster Anruf',
      longestValue: '16 Std. 12 Min.',
      longestDate: '13.09.25',
    },
  },

  /** Daten für Slide 8 (Pendeln Stuttgart ↔ Berlin) */
  commute: {
    label: 'Pendeln',
    cityA: 'Stuttgart Hbf',
    cityB: 'Berlin Südkreuz',
    rides: 41,
    costQuiz: {
      question: 'Wie viel haben alle Tickets zusammen gekostet?',
      actual: 1860,
      min: 400,
      max: 2200,
      step: 20,
      initial: 1100,
      unit: '€',
    },
    distanceQuiz: {
      question: 'Wie viele Kilometer haben wir zurückgelegt?',
      actual: 26200,
      min: 5000,
      max: 30000,
      step: 200,
      initial: 14000,
      unit: 'km',
    },
  },

  /** Daten für Slide 9 (Apple Notizen – Konzerte & Festival aus Planung/Konzerte.md) */
  concertsNote: {
    title: 'Konzerte 2024/2025/26/27',
    groups: [
      {
        year: '2024',
        items: [
          {
            id: 'c01',
            text: 'Ski Aggu 26.10. Berlin',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-01-ski-aggu-24.mp4' }],
          },
          {
            id: 'c02',
            text: 'Soundclash 13.12. Düsseldorf',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-02-soundclash.mp4' }],
          },
        ],
      },
      {
        year: '2025',
        items: [
          {
            id: 'c03',
            text: 'Eli preiss 08.03. Stuttgart',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-03-eli-preiss-25.mp4' }],
          },
          {
            id: 'c04',
            text: 'Sampagne 28.03. Berlin pop-up',
            checked: true,
            completed: true,
            media: [{ kind: 'image', src: 'images/konzert-04-sampagne-25.jpeg' }],
          },
          {
            id: 'c05',
            text: 'Levin Liam 18.04. Berlin',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-05-levin-liam-25.mp4' }],
          },
          {
            id: 'c06',
            text: 'BHZ 29.04. Berlin',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-06-bhz-25.mp4' }],
          },
          {
            id: 'c07',
            text: 'Pashanim 15.05. Stuttgart',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-07-pashanim-25.mp4' }],
          },
          {
            id: 'c08',
            text: 'Splash! 03.07.-05.07.',
            yellowUnderline: '03.07.-05.07.',
            checked: true,
            completed: true,
            media: [
              { kind: 'video', src: 'videos/konzert-08-splash-25-01.mp4' },
              { kind: 'video', src: 'videos/konzert-08-splash-25-02.mp4' },
              { kind: 'video', src: 'videos/konzert-08-splash-25-03.mp4' },
              { kind: 'video', src: 'videos/konzert-08-splash-25-04.mp4' },
              { kind: 'video', src: 'videos/konzert-08-splash-25-05.mp4' },
              { kind: 'video', src: 'videos/konzert-08-splash-25-06.mp4' },
            ],
          },
          {
            id: 'c09',
            text: 'Ski Aggu 26.07. Berlin',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-09-ski-aggu-25.mp4' }],
          },
          {
            id: 'c10',
            text: 'Paula Hartmann 01.08. Berlin',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-10-paula-hartmann-25.mp4' }],
          },
          {
            id: 'c11',
            text: 'Cro 9.8. Berlin',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-11-cro-25.mp4' }],
          },
          {
            id: 'c12',
            text: 'Jassin 10.12. Stuttgart',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-12-jassin-25.mp4' }],
          },
          {
            id: 'c13',
            text: '01099 20.12. Berlin',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-13-01099-25.mp4' }],
          },
        ],
      },
      {
        year: '2026',
        items: [
          {
            id: 'c14',
            text: 'Rin 22.07. Ludwigsburg (free)',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-14-rin-26.mp4' }],
          },
          {
            id: 'c15',
            text: 'BHZ 27.08. Berlin',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-15-bhz-26.mp4' }],
          },
          {
            id: 'c16',
            text: 'Sampagne 23.09. Stuttgart',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-16-sampagne-26.mp4' }],
          },
          {
            id: 'c17',
            text: 'Eli Preiss 26.10. Stuttgart',
            checked: true,
            completed: true,
            media: [{ kind: 'video', src: 'videos/konzert-17-eli-preiss-26.mp4' }],
          },
        ],
      },
      {
        year: '2027',
        items: [
          {
            id: 'c18',
            text: 'Levin Liam 24.01. Stuttgart',
            checked: true,
            completed: false,
          },
          {
            id: 'c19',
            text: 'Bhz 25.03. Berlin',
            checked: false,
            completed: false,
          },
          {
            id: 'c20',
            text: 'Paula Hartmann 30.04. Berlin',
            checked: true,
            completed: false,
          },
          {
            id: 'c21',
            text: 'Campus festival 28.05/29.05 Konstanz',
            checked: false,
            completed: false,
          },
        ],
      },
    ] satisfies readonly ConcertNoteGroup[],
  },

  /** Daten für Slide 10 (Unsere Reisen – Apple-Karten-Stil, exakte Mercator-Koordinaten auf 1280×2048) */
  trips: {
    title: 'Unsere Reisen',
    home: {
      name: 'Stuttgart',
      lat: 48.7758,
      lon: 9.1829,
      x: 580,
      y: 788,
    },
    stops: [
      {
        id: 'strassburg',
        name: 'Straßburg',
        country: 'Frankreich',
        date: '14.07.25',
        occasion: '6 Monate Jubiläum',
        note: 'Erster Kurztrip/Städtetrip zusammen',
        transport: 'bus',
        lat: 48.5734,
        lon: 7.7521,
        x: 450,
        y: 816,
        photos: [
          'images/reise-strassburg-01.jpeg',
          'images/reise-strassburg-02.jpeg',
          'images/reise-strassburg-03.jpeg',
          'images/reise-strassburg-04.jpeg',
          'images/reise-strassburg-05.jpeg',
          'images/reise-strassburg-06.jpeg',
          'images/reise-strassburg-07.jpeg',
          'images/reise-strassburg-08.jpeg',
          'images/reise-strassburg-09.jpeg',
        ],
      },
      {
        id: 'hamburg',
        name: 'Hamburg',
        country: 'Deutschland',
        date: '12.–14.12.25',
        occasion: '1-jähriges Jubiläum',
        note: 'Erstes Jubiläum in Hamburg',
        transport: 'train',
        lat: 53.5511,
        lon: 9.9937,
        x: 654,
        y: 94,
        photos: [
          'images/reise-hamburg-01.jpeg',
          'images/reise-hamburg-02.jpeg',
          'images/reise-hamburg-03.jpeg',
          'images/reise-hamburg-04.jpeg',
          'images/reise-hamburg-05.jpeg',
          'images/reise-hamburg-06.jpeg',
          'images/reise-hamburg-07.jpeg',
        ],
      },
      {
        id: 'rom',
        name: 'Rom',
        country: 'Italien',
        date: '18.–22.08.26',
        occasion: 'Erster großer Urlaub',
        note: 'Erster großer Urlaub gemeinsam, ich freue mich schon so auf mehr',
        transport: 'plane',
        lat: 41.9028,
        lon: 12.4964,
        x: 881,
        y: 1680,
        photos: [
          'images/reise-rom-01.jpeg',
          'images/reise-rom-02.jpeg',
          'images/reise-rom-03.jpeg',
          'images/reise-rom-04.jpeg',
          'images/reise-rom-05.jpeg',
          'images/reise-rom-06.jpeg',
          'images/reise-rom-07.jpeg',
          'images/reise-rom-08.jpeg',
          'images/reise-rom-09.jpeg',
          'images/reise-rom-10.jpeg',
          'images/reise-rom-11.jpeg',
          'images/reise-rom-12.jpeg',
          'images/reise-rom-13.jpeg',
          'images/reise-rom-14.jpeg',
          'images/reise-rom-15.jpeg',
          'images/reise-rom-16.jpeg',
          'images/reise-rom-17.jpeg',
          'images/reise-rom-18.jpeg',
          'images/reise-rom-19.jpeg',
        ],
      },
    ] satisfies readonly TripStopConfig[],
  },

  /** Daten für Slide 11 (Karten-Sammelspiel – 3 Booster-Packs à 5 Erinnerungskarten) */
  boosterPacks: {
    introTitle: 'Was uns verbindet',
    packs: [
      {
        id: 'dates',
        shortTitle: 'Dates',
        title: 'Dates, die ich gerne mochte',
        packImage: 'images/pack-dates.webp',
        gradientFrom: '#9d174d',
        gradientVia: '#db2777',
        gradientTo: '#f59e0b',
        accentColor: '#fbcfe8',
        cards: [
          {
            id: 'd1',
            title: 'Weihnachtsmarkt in Berlin',
            date: '28.12.24',
            note: 'Erstes Date, nachdem wir zusammen waren.',
            image: 'images/card-date-01-weihnachtsmarkt.jpeg',
          },
          {
            id: 'd2',
            title: 'Straßburg Städtetrip',
            date: '14.07.25',
            note: 'Lecker Essen, neues Kind, hübsche Stadt.',
            image: 'images/card-date-02-strassburg.jpeg',
          },
          {
            id: 'd3',
            title: 'Veganes Sushi essen',
            date: '14.02.26',
            note: 'Du sahst so wunderschön aus, ich hoffe wir verbringen jeden Valentinstag zusammen.',
            image: 'images/card-date-03-sushi.jpeg',
          },
          {
            id: 'd4',
            title: 'Bento Cake-Workshop',
            date: '05.12.25',
            note: 'Super süßer Workshop, entspannte Atmosphäre und spaß beim Verziehren.',
            image: 'images/card-date-04-bento-cake.jpeg',
          },
          {
            id: 'd5',
            title: 'Kunst-Haus, Weihnachtsmarkt & Udon',
            date: '28.11.26',
            note: 'Sehr coole Ausstellung, krasse Outfits, gute Bilder und suuuper leckere Suppe.',
            image: 'images/card-date-05-kunsthaus.jpeg',
            isRare: true,
          },
        ],
      },
      {
        id: 'food',
        shortTitle: 'Essen',
        title: 'Leckeres Essen, das wir gegessen haben',
        packImage: 'images/pack-food.webp',
        gradientFrom: '#92400e',
        gradientVia: '#d97706',
        gradientTo: '#fb7185',
        accentColor: '#fde68a',
        cards: [
          {
            id: 'f1',
            title: 'Maison Karl',
            date: 'Red Velvet Cheesecake',
            note: 'Immer wieder gegessen, er ist einfach so unglaublich lecker.',
            image: 'images/card-food-01-maison-karl.jpeg',
          },
          {
            id: 'f2',
            title: 'Doen Doen',
            date: 'Burger',
            note: 'Wir haben soo oft dort schon Burger gegessen, es sind einfach die besten Burger und auch noch vegan, geilo.',
            image: 'images/card-food-02-doen-doen.jpeg',
          },
          {
            id: 'f3',
            title: 'TwoSizes',
            date: 'Tiramisu',
            note: 'So gutes und günstiges Tiramisu, wow ich hasse, dass der Laden in Rom ist.',
            image: 'images/card-food-03-twosizes.jpeg',
          },
          {
            id: 'f4',
            title: 'Kicho',
            date: 'Udon',
            note: 'Es hat sich so gelohnt bis zum Tisch um 21:15 zu warten, die Suppe war so krass.',
            image: 'images/card-food-04-kicho.jpeg',
          },
          {
            id: 'f5',
            title: 'Mariuccia',
            date: 'Pizza',
            note: 'Die beste Pizza jemals, es vergeht kein Tag an dem ich nicht an diese Pizza denke.',
            image: 'images/card-food-05-mariuccia.jpeg',
            isRare: true,
          },
        ],
      },
      {
        id: 'watch',
        shortTitle: 'Serien & Filme',
        title: 'Serien & Filme, die wir zusammen gesehen haben',
        packImage: 'images/pack-watch.webp',
        gradientFrom: '#312e81',
        gradientVia: '#6d28d9',
        gradientTo: '#06b6d4',
        accentColor: '#c4b5fd',
        cards: [
          {
            id: 'w1',
            title: 'In Time',
            note: 'Hatte noch nie was von dem Film gehört und war aber sehr froh, dass du ihn mir gezeigt hast.',
            image: 'images/card-watch-01-in-time.jpg',
          },
          {
            id: 'w2',
            title: 'Spider-Man: Brand New Day',
            note: 'Ich liebe mit dir ins Kino zu gehen und der Film war auch noch super gut.',
            image: 'images/card-watch-02-spiderman.jpg',
          },
          {
            id: 'w3',
            title: 'Om Shanti Om',
            note: 'Erster gemeinsamer Bollywoodfilm, kann mich gut an die 480p YouTube-Qualität erinnern.',
            image: 'images/card-watch-03-om-shanti-om.jpg',
          },
          {
            id: 'w4',
            title: 'Friends',
            note: 'Super cozy Serie, kann man immer gut beim Essen schauen.',
            image: 'images/card-watch-04-friends.jpg',
          },
          {
            id: 'w5',
            title: "Grey's Anatomy",
            note: 'Wir haben gemeinsam schon so viel Zeit mit dieser Serie verbracht, ich verbinde sie außerdem komplett mit dir.',
            image: 'images/card-watch-05-greys-anatomy.jpg',
            isRare: true,
          },
        ],
      },
    ] satisfies readonly BoosterPackConfig[],
  },

  /** Daten für Slide 12 (Interaktiver Plattenspieler – 6 Vinyls) */
  turntable: {
    introLine1: '… und natürlich',
    introLine2: 'Musik, die mich an uns erinnert',
    title: 'Musik, die mich an uns erinnert',
    subtitle: '(abgesehen von den aus dem Wrapped bis jetzt)',
    tracks: [
      {
        id: 'v1',
        title: 'btw',
        artist: 'Levin Liam',
        note: 'So viel gehört letztes Jahr, Levin beste.',
        cover: 'images/vinyl-01-btw.jpg',
        audio: '/assets/audio/vinyl-01-btw.mp3',
        // Echtes Cover: sattes Park-Grün, Sommersonne & heller Himmel
        palette: ['#0f291c', '#2e7d32', '#93c5fd'],
      },
      {
        id: 'v2',
        title: 'august',
        artist: '01099',
        note: 'August ist nen super Monat.',
        cover: 'images/vinyl-02-august.jpg',
        audio: '/assets/audio/vinyl-02-august.mp3',
        // Echtes Cover: warmes Abend-Gold & Orange-Amber
        palette: ['#241208', '#c2410c', '#f59e0b'],
      },
      {
        id: 'v3',
        title: 'GELD',
        artist: 'Longus Mongus',
        note: 'Toller Song zum klassisch Tanzen.',
        cover: 'images/vinyl-03-geld.jpg',
        audio: '/assets/audio/vinyl-03-GELD.mp3',
        // Echtes Cover: dunkles Oliv, warmes Sepia & Creme-Gold
        palette: ['#1c1810', '#6b5b3e', '#d6c194'],
      },
      {
        id: 'v4',
        title: 'Hunde',
        artist: 'Levin Liam',
        note: 'So viel gehört dieses Jahr, Levin beste.',
        cover: 'images/vinyl-04-hunde.jpg',
        audio: '/assets/audio/vinyl-04-hunde.mp3',
        // Echtes Cover: knalliges, ikonisches Signalrot + weißer Würfel
        palette: ['#450a0a', '#dc2626', '#ff2a2a'],
      },
      {
        id: 'v5',
        title: 'Reiche Eltern',
        artist: 'Makko',
        note: 'Ich weiß, du erinnerst dich nicht so, aber hab den Song wegen dir angefangen zu hören.',
        cover: 'images/vinyl-05-reiche-eltern.jpg',
        audio: '/assets/audio/vinyl-05-reiche-eltern.mp3',
        // Echtes Cover: helles Skizzen-Weiß & kühles Graphit
        palette: ['#27272a', '#71717a', '#e4e4e7'],
      },
      {
        id: 'v6',
        title: 'Wein in Wien',
        artist: 'Eli Preiss',
        note: 'Eli Preiss Konzert (vorallem das erste) wird mir immer in Erinnerung bleiben.',
        cover: 'images/vinyl-06-wein-in-wien.jpg',
        audio: '/assets/audio/vinyl-06-wein-in-wien.mp3',
        // Echtes Cover: verträumtes Lavendel-Violett & warmes Laternen-Gold
        palette: ['#1e1b4b', '#7c3aed', '#eab308'],
      },
    ] satisfies readonly VinylTrackConfig[],
  },

  /** Daten für Slide 13 (Interaktiver Zine-Wohnzimmer-Konfigurator) */
  apartment: APARTMENT_CONFIG,

  /** Daten für Slide 14 (Top-Artist-Nachricht & Abschluss) */
  finale: {
    artistName: 'Bene',
    recipientName: 'Tati',
    avatar: 'images/finale-avatar-bene.jpeg',
    closingPhoto: 'images/room-photo.jpeg',
    video: 'videos/finale-message.mp4',
    cardEyebrow: 'Deine Top-Artist-Nachricht',
    cardBadge: 'Top 0,001 %',
    cardHeadline: 'Du bist die Nummer 1 für Bene',
    cardSubline: 'Bene hat eine persönliche Nachricht für dich aufgenommen.',
    playButtonLabel: 'Nachricht abspielen',
    closingLine: '… und viele weitere Jahre',
  },

  /** Slide-Metadaten (1–14) laut Storyboard */
  slides: [
    {
      id: 1,
      slug: 'intro',
      chapter: 'Pre-Roll',
      title: 'Start-Screen (Live-Timer)',
      subtitle: 'Ton an & tippen zum Starten',
      interactive: true,
      audioTrack: null,
      gradient: ['#7c3aed', '#db2777'],
    },
    {
      id: 2,
      slug: 'overview',
      chapter: 'Kapitel 1 · Wie alles begann',
      title: 'Kapitel-Übersicht',
      subtitle: '5 Kapitel unseres 2-Jahres-Wrapped',
      interactive: false,
      audioTrack: 'chapter1',
      gradient: ['#be185d', '#ea580c', '#7c2d12'],
    },
    {
      id: 3,
      slug: 'online-begin',
      chapter: 'Kapitel 1 · Wie alles begann',
      title: 'Frühes kennenlernen',
      subtitle: 'Twitch-Chat & Discord-Call',
      interactive: false,
      audioTrack: 'chapter1',
      gradient: ['#9146FF', '#5865F2', '#1e1b4b'],
      sampleAssetPath: 'images/discord-bene.png',
    },
    {
      id: 4,
      slug: 'minecraft',
      chapter: 'Kapitel 1 · Wie alles begann',
      title: 'Lange Minecraft-Nächte',
      subtitle: 'Skins, Huhn-Nametag & laufender Call',
      interactive: false,
      audioTrack: 'chapter2',
      gradient: ['#1e3a8a', '#0f172a', '#7c2d12'],
      sampleAssetPath: 'images/skin_Bene.png',
    },
    {
      id: 5,
      slug: 'berlin',
      chapter: 'Kapitel 1 · Wie alles begann',
      title: 'Erstes Treffen in echt',
      subtitle: 'Berlin · 25.–27.10.24',
      interactive: true,
      audioTrack: 'chapter2',
      gradient: ['#052e22', '#0f5c43', '#d97706'],
      sampleAssetPath: 'images/berlin-01.jpeg',
    },
    {
      id: 6,
      slug: 'day-one',
      chapter: 'Kapitel 2 · Tag 1',
      title: '13.12.2024 – Düsseldorf',
      subtitle: 'Red Bull Soundclash · Holo-Karte',
      interactive: true,
      audioTrack: 'chapter3',
      gradient: ['#991b1b', '#1d4ed8', '#0b0f1f'],
      sampleAssetPath: 'images/duesseldorf-holo.jpeg',
    },
    {
      id: 7,
      slug: 'messages-calls',
      chapter: 'Kapitel 3 · 2 Jahre in Zahlen',
      title: 'Nachrichten & Anrufe',
      subtitle: 'WhatsApp, Discord, Telefon & FaceTime',
      interactive: false,
      audioTrack: 'chapter4',
      gradient: ['#052e16', '#15803d', '#22c55e'],
    },
    {
      id: 8,
      slug: 'commute',
      chapter: 'Kapitel 3 · 2 Jahre in Zahlen',
      title: 'Pendeln (Stuttgart ↔ Berlin)',
      subtitle: 'Fahrten, Kosten- & Kilometer-Quiz',
      interactive: true,
      audioTrack: 'chapter4',
      gradient: ['#111217', '#450a0a', '#b91c1c'],
    },
    {
      id: 9,
      slug: 'concerts-notes',
      chapter: 'Kapitel 3 · 2 Jahre in Zahlen',
      title: 'Konzerte & Festival',
      subtitle: 'Apple-Notizen-Liste mit Konzert-Clips',
      interactive: true,
      audioTrack: 'chapter4',
      gradient: ['#000000', '#09090b'],
      sampleAssetPath: 'videos/konzert-01-ski-aggu-24.mp4',
    },
    {
      id: 10,
      slug: 'trips',
      chapter: 'Kapitel 4 · Unterwegs & was uns verbindet',
      title: 'Unsere Reisen',
      subtitle: 'Straßburg, Hamburg & Rom auf der Karte',
      interactive: true,
      audioTrack: 'chapter5',
      gradient: ['#08131f', '#0c233a', '#0a84ff'],
      sampleAssetPath: 'images/reise-rom-01.jpeg',
    },
    {
      id: 11,
      slug: 'booster-packs',
      chapter: 'Kapitel 4 · Unterwegs & was uns verbindet',
      title: 'Karten-Sammelspiel',
      subtitle: '3 Booster-Packs à 5 Erinnerungskarten',
      interactive: true,
      audioTrack: 'chapter5',
      gradient: ['#1e1b4b', '#0f766e'],
      sampleAssetPath: 'images/pack-dates.webp',
    },
    {
      id: 12,
      slug: 'turntable',
      chapter: 'Kapitel 4 · Unterwegs & was uns verbindet',
      title: 'Musik, die mich an uns erinnert',
      subtitle: 'Interaktiver Plattenspieler mit Vinyls',
      interactive: true,
      audioTrack: 'chapter5',
      gradient: ['#292524', '#44403c'],
      sampleAssetPath: 'images/vinyl-cover-01.webp',
    },
    {
      id: 13,
      slug: 'apartment',
      chapter: 'Kapitel 5 · Was noch kommt',
      title: 'Erste gemeinsame Wohnung',
      subtitle: 'Interaktiver Wohnzimmer-Konfigurator',
      interactive: true,
      audioTrack: 'chapter6',
      gradient: ['#1c1917', '#3f2e21'],
      sampleAssetPath: 'room-layers/sofa-01.svg',
    },
    {
      id: 14,
      slug: 'finale',
      chapter: 'Kapitel 5 · Finale',
      title: 'Top Artist & Abschluss',
      subtitle: 'Persönliche Nachricht, Playlist & Kapitel-Menü',
      interactive: true,
      audioTrack: 'chapter6',
      gradient: ['#18181b', '#312e81'],
      sampleAssetPath: 'videos/finale-message.mp4',
    },
  ] satisfies SlideMeta[],
} as const;
