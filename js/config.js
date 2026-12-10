// =====================================================================
//  BLACK COCK – konfiguracja gry
//  Wszystkie współrzędne są w "świecie" 1600 x 900 (proporcje 16:9),
//  czyli w pikselach tła etapu przeskalowanego do 1600x900.
//  Plansze etapów (tło, granice wybiegu, przeszkody, okluzory, gniazda,
//  karcer, trasa gospodarza, wejścia lisa) są w tablicy LEVELS niżej.
// =====================================================================

export const WORLD_W = 1600;
export const WORLD_H = 900;

// ---------------------------------------------------------------------
//  Pliki graficzne. Jeśli pliku brakuje (albo gra jest otwarta przez
//  file://), zostanie wygenerowany kolorowy placeholder w Canvasie.
//  Dowolny rozmiar PNG – gra sama skaluje sprite do zadanej wysokości.
// ---------------------------------------------------------------------
export const ASSETS = {
  splash:   'assets/splash.png',
  bg:       'assets/bg_farm.png',     // plansza etapu 1
  bg2:      'assets/bg_farm2.jpg',    // plansza etapu 2 (podwórko ze stodołą)
  rooster:  'assets/rooster.png',
  hen_nest: 'assets/hen_nest.png',
  hen:      'assets/hen.png',        // OPCJONALNY: kura w ruchu. Brak = wycinek z hen_nest.png
  // --- klatki animacji (OPCJONALNE – brakujące zastępuje rooster.png / farmer.png)
  rooster_side:  'assets/rooster_side.png',   // bok, patrzy w prawo
  rooster_front: 'assets/rooster_front.png',  // przód (ruch w dół ekranu)
  rooster_back:  'assets/rooster_back.png',   // tył (ruch w górę ekranu)
  rooster_crow:  'assets/rooster_crow.png',   // pianie (KUKURYKU)
  rooster_jump:  'assets/rooster_jump.png',   // odbicie / lądowanie przy skoku
  rooster_fly:   'assets/rooster_fly.png',    // lot bokiem
  rooster_fly_back: 'assets/rooster_fly_back.png', // lot w głąb ekranu (tyłem)
  farmer_side1:  'assets/farmer_side1.png',   // chód bokiem, klatka 1 (patrzy w prawo)
  farmer_side2:  'assets/farmer_side2.png',   // chód bokiem, klatka 2
  farmer_front:  'assets/farmer_front.png',   // chód przodem / stanie
  farmer_run:    'assets/farmer_run.png',     // bieg w pościgu
  farmer_back1:  'assets/farmer_back1.png',   // chód tyłem, klatka 1
  farmer_back2:  'assets/farmer_back2.png',   // chód tyłem, klatka 2
  // --- lis (wszystkie klatki patrzą w prawo)
  fox_walk:   'assets/fox_walk.png',
  fox_lick:   'assets/fox_lick.png',    // oblizuje się
  fox_sneak:  'assets/fox_sneak.png',   // skradanie
  fox_crouch: 'assets/fox_crouch.png',  // przyczajony
  fox_crawl:  'assets/fox_crawl.png',   // pełzanie przy ziemi
  fox_run1:   'assets/fox_run1.png',
  fox_run2:   'assets/fox_run2.png',
  fox_jump:   'assets/fox_jump.png',    // skok przez płot
  fox_land:   'assets/fox_land.png',    // odbicie / lądowanie
  fox_touchdown: 'assets/fox_touchdown.png', // przyziemienie na łapach po skoku
  // --- kury (wszystkie klatki patrzą w prawo)
  hen_brown_side:  'assets/hen_brown_side.png',
  hen_brown_front: 'assets/hen_brown_front.png',  // przód / dziobanie
  hen_brown_happy: 'assets/hen_brown_happy.png',  // zachwyt (kukuryku), trzepot
  hen_brown_curious: 'assets/hen_brown_curious.png', // zainteresowana pianiem koguta
  hen_white_side:  'assets/hen_white_side.png',
  hen_white_peck:  'assets/hen_white_peck.png',   // dziobanie
  hen_white_panic: 'assets/hen_white_panic.png',  // trzepot / panika
  hen_white_curious: 'assets/hen_white_curious.png', // zainteresowana pianiem koguta
  // --- gniazda i jajka
  nest_empty: 'assets/nest_empty.png',
  nest_eggs:  'assets/nest_eggs.png',
  egg:        'assets/egg.png',
  chick_egg:  'assets/chick_egg.png',
  chick:    'assets/chick.png',
  farmer:   'assets/farmer.png',
  coop:     'assets/coop.png',
  solitary: 'assets/solitary.png',            // karcer zamknięty (kogut w środku)
  solitary_open: 'assets/solitary_open.png',  // karcer otwarty (pusty)
};

// Zestawy klatek: dla każdego trybu/kierunku lista plików (klucze z ASSETS).
// Kilka plików = cykl kroków (zmiana klatki przy każdym kroku). Pierwszy istniejący
// zestaw z listy "fallback" jest używany, gdy danego kierunku brakuje.
// h = wysokość sprite'a w świecie (mnożnik SIZES danej postaci).
export const ANIM = {
  rooster: {
    side:  { frames: ['rooster_side'],  h: 1.0 },
    front: { frames: ['rooster_front'], h: 1.0 },
    back:  { frames: ['rooster_back'],  h: 1.0 },
    panic: { frames: ['rooster'],       h: 1.0 },   // akcja, złapany
    crow:  { frames: ['rooster_crow'], h: 1.06 },   // KUKURYKU!
    jump:  { frames: ['rooster_jump'], h: 1.32 },   // skok: odbicie / lądowanie
    fly:   { frames: ['rooster_fly'],  h: 1.28 },   // skok: lot bokiem
    flyBack: { frames: ['rooster_fly_back'], h: 1.3 }, // skok: lot w górę ekranu
  },
  farmer: {
    side:  { frames: ['farmer_side1', 'farmer_side2'], h: 1.0 },
    front: { frames: ['farmer_front'], h: 1.0 },
    back:  { frames: ['farmer_back1', 'farmer_back2'], h: 1.0 },
    idle:  { frames: ['farmer_front'], h: 1.0 },
    run:   { frames: ['farmer_run'],   h: 1.0 },
    grab:  { frames: ['farmer'],       h: 1.0 },    // zamykanie w karcerze
  },
  // lis: hs = wysokość każdej klatki względem SIZES.fox (kadry mają różne wysokości)
  fox: {
    walk:  { frames: ['fox_walk', 'fox_lick'],   hs: [1.0, 0.95] },
    sneak: { frames: ['fox_sneak', 'fox_walk'],  hs: [0.85, 1.0] },
    crawl: { frames: ['fox_crawl', 'fox_crouch'], hs: [0.52, 0.69] },
    crouch: { frames: ['fox_crouch'],            hs: [0.69] },
    run:   { frames: ['fox_run1', 'fox_run2'],   hs: [1.17, 1.16] },
    jump:  { frames: ['fox_jump'],               hs: [1.3] },
    land:  { frames: ['fox_land'],               hs: [1.47] },
    touch: { frames: ['fox_touchdown'],          hs: [1.5] },  // przyziemienie po skoku
  },
};

// Rodzaje kur. sit = tekstura kury siedzącej na gnieździe; '@sit:<klucz>' = złożenie
// pustego gniazda i górnej połowy podanej klatki (gdy nie ma osobnej grafiki).
export const HEN_TYPES = {
  brown: {
    chance: 0.5, feathers: 'brown',
    anim: {
      side:  { frames: ['hen_brown_side'] },
      front: { frames: ['hen_brown_front'] },
      back:  { frames: ['hen_brown_side'] },
      peck:  { frames: ['hen_brown_front'] },
      happy: { frames: ['hen_brown_happy'], h: 1.12 },
      panic: { frames: ['hen_brown_happy'], h: 1.12 },
      curious: { frames: ['hen_brown_curious'], h: 1.04 },  // zainteresowana pianiem
    },
    sit: 'hen_nest',
  },
  white: {
    chance: 0.5, feathers: 'white',
    anim: {
      side:  { frames: ['hen_white_side'] },
      front: { frames: ['hen_white_side'] },
      back:  { frames: ['hen_white_side'] },
      peck:  { frames: ['hen_white_peck'] },
      happy: { frames: ['hen_white_panic'], h: 1.15 },
      panic: { frames: ['hen_white_panic'], h: 1.15 },
      curious: { frames: ['hen_white_curious'], h: 1.04 },  // zainteresowana pianiem
    },
    sit: '@sit:hen_white_side',
  },
};

// Wycinek z hen_nest.png używany jako "chodząca kura" (ułamki szerokości/wysokości),
// gdy nie ma pliku hen.png. Dół jest zaokrąglany elipsą, żeby zgubić gniazdo i jajka.
export const HEN_WALK_CROP = { x0: 0.10, x1: 0.88, y0: 0.0, y1: 0.66, bellyY: 0.52, bellyRy: 0.12 };

// Opcjonalne pliki dźwiękowe (mp3/ogg/wav). null = dźwięk generowany proceduralnie.
// Muzyka (pętla) na ekranie tytułowym i w instrukcji; po kliknięciu GRAJ wycisza się do zera.
// Teledysk do piosenki (render z folderu video/): odtwarzany wyciszony, zsynchronizowany z muzyką,
// po kliknięciu MUZYKA na ekranie tytułowym. Podzielony na 2 pliki (limit wielkości pliku na serwerze);
// start = sekunda utworu, od której zaczyna się dana część.
export const MUSIC_VIDEO = {
  parts: [
    { file: 'assets/video/teledysk_1.mp4', start: 0 },
    { file: 'assets/video/teledysk_2.mp4', start: 1457 / 30 },
  ],
  end: 101.1,       // koniec utworu (s)
  fadeOut: 1.6,     // płynne przejście w ekran tytułowy na końcu
};

export const MUSIC = {
  file: 'assets/music/czarny_kogut.mp3',
  volume: 0.7,
  fadeOut: 2.5,   // ile sekund trwa wyciszanie po kliknięciu GRAJ
  duck: 0.25,     // na czas KUKURYKU muzyka cichnie do tej części poziomu tła
};

// Tło podwórka: ciągłe, zapętlone gdakanie spokojnych kur (z płynnym przejściem końca w początek).
// Gra cały czas w trakcie rozgrywki; gdy odzywa się głos (pianie, gdacząca kura, lis),
// tło łagodnie cichnie do `duck`, a potem płynnie wraca.
export const AMBIENT = {
  file: 'assets/sfx/hens_ambient.mp3',
  volume: 0.75,   // głośność tła przy kilku kurach na podwórku
  duck: 0.18,     // poziom tła (część głośności) na czas głosu
  fadeIn: 2.0,    // sekundy narastania na starcie gry
  fadeOut: 1.2,   // sekundy wyciszania (pauza, koniec gry, menu)
};

// Głosy zwierząt – wspólny kanał bez nakładania się. fallback = dźwięk proceduralny,
// gdy pliku brak (count/pitch to jego parametry).
export const VOICE_SOUNDS = {
  crow:       { fallback: 'crow', vol: 1.0 },
  henCalm:    { fallback: 'cluck', count: 3, pitch: 1.0, vol: 0.8, idleGap: 2.5 }, // zamiennik tła, gdy brak pliku AMBIENT
  henExcited: { fallback: 'cluck', count: 5, pitch: 1.4, vol: 0.9 },
  foxYip:     { fallback: 'yip', vol: 1 },      // szczeknięcie lisa (proceduralne)
};

export const SFX_FILES = {
  crow: 'assets/sfx/crow.mp3',                 // pianie koguta
  henExcited: 'assets/sfx/cluck_excited.mp3',  // gdacząca kura
  cluck: null,     // proceduralne gdakanie (zamiennik)
  boing: null,     // sprężyna podczas akcji
  drum: null,      // bębenek podczas akcji
  hatch: null,     // wyklucie
  peep: null,      // pisk kurczaka
  alarm: null,     // syrena / pościg
  grumble: null,   // wściekłe pomruki gospodarza
  step: null,      // ciężkie buty
  lock: null,      // kłódka karceru
  point: null,     // punkty
  click: null,     // UI
  gameover: null,
  sigh: null,      // gospodarz się uspokaja
};

// ---------------------------------------------------------------------
//  Wysokości sprite'ów w świecie (px) – przy y = 450; dalej działa perspektywa.
// ---------------------------------------------------------------------
export const SIZES = {
  rooster: 112,
  hen: 80,
  henNest: 106,
  fox: 86,
  chick: 44,
  farmer: 195,
  coop: 400,
  solitary: 215,
  nest: 76,
  egg: 30,
  chickEgg: 56,
};

// Skala perspektywy: obiekty niżej na ekranie (bliżej kamery) są większe.
export function depthScale(y) {
  return 0.82 + 0.38 * Math.max(0, Math.min(1, (y - 440) / 440));
}

// =====================================================================
//  ETAPY (plansze). Każdy etap ma własne tło, granicę wybiegu, przeszkody,
//  okluzory, kurnik, karcer, gniazda, trasę gospodarza i wejścia lisa.
//  Współrzędne w świecie 1600 x 900 (tło przeskalowane do tego rozmiaru).
//  Pola etapu:
//    walk       – wielokąt wybiegu (stopy postaci)
//    obstacles  – kolizje + linia wzroku; jumpable = da się przeskoczyć (SKOK)
//    occluders  – wycinki tła rysowane NAD postaciami stojącymi za nimi
//                 (baseY = podstawa obiektu, front:true = zawsze na wierzchu)
//    coop       – kurnik: sprite (x,y) + drzwi, z których wychodzą kury;
//                 x: null = brak sprite'u (kury wychodzą z budynku na tle)
//    solitary   – karcer (kotwica = środek podstawy) i jego kolizja
//    goalHens   – po tylu obsłużonych kurach etap się kończy (0 = bez końca, fale)
//    fox        – czy pojawia się lis
//    vigilance  – czujność gospodarza (mnożniki względem TUNING)
// =====================================================================
// Układy plansz (tło, wybieg, przeszkody, gniazda, wejścia) – kilka etapów może dzielić jedną planszę.
const FARM1 = {
    bg: 'bg',
    walk: [
      [95, 478], [300, 462], [480, 452], [720, 438], [1000, 452],
      [1012, 494], [1375, 500], [1385, 522], [1560, 525],
      [1562, 655], [1150, 872], [24, 880], [24, 592], [95, 566],
    ],
    obstacles: [
      { name: 'stóg siana',   type: 'ellipse', x: 362, y: 522, rx: 88, ry: 32, blocksSight: true },
      { name: 'balia',        type: 'ellipse', x: 488, y: 494, rx: 46, ry: 18, blocksSight: false, jumpable: true },
      { name: 'koryto L',     type: 'rect', x0: 502, y0: 530, x1: 652, y1: 580, blocksSight: false, jumpable: true },
      { name: 'balia duża',   type: 'ellipse', x: 150, y: 630, rx: 86, ry: 36, blocksSight: false, jumpable: true },
      { name: 'pompa',        type: 'ellipse', x: 815, y: 452, rx: 22, ry: 10, blocksSight: false },
      { name: 'koryto P',     type: 'rect', x0: 1088, y0: 535, x1: 1238, y1: 592, blocksSight: false, jumpable: true },
      { name: 'taczka',       type: 'rect', x0: 1262, y0: 598, x1: 1455, y1: 664, blocksSight: true, jumpable: true },
      { name: 'kamienie',     type: 'ellipse', x: 105, y: 755, rx: 60, ry: 16, blocksSight: false, jumpable: true },
    ],
    occluders: [
      { name: 'stóg siana', baseY: 540, poly: [[272, 548], [282, 488], [318, 445], [352, 428], [392, 436], [430, 470], [452, 520], [450, 552], [360, 560]] },
      { name: 'balia duża', baseY: 660, poly: [[62, 600], [100, 578], [200, 578], [238, 600], [222, 660], [160, 672], [92, 660]] },
      { name: 'taczka',     baseY: 664, poly: [[1252, 590], [1268, 535], [1360, 500], [1400, 495], [1545, 515], [1545, 535], [1470, 560], [1460, 650], [1440, 650], [1330, 640], [1312, 678], [1270, 670], [1252, 630]] },
      { name: 'płot przód', front: true, poly: [[1132, 900], [1132, 760], [1200, 740], [1462, 640], [1480, 628], [1530, 640], [1600, 630], [1600, 900]] },
    ],
    coop: { x: 1182, y: 500, door: { x: 1088, y: 506 } },
    solitary: { x: 1470, y: 512, collider: { x0: 1380, y0: 470, x1: 1560, y1: 528 } },
    // ulubione ustronne miejsca na gniazda (reszta losowo po wybiegu)
    nestSpots: [
      { x: 330, y: 470, label: 'za stogiem' },
      { x: 128, y: 700, label: 'przy balii' },
      { x: 1015, y: 715, label: 'na słomie' },
      { x: 1320, y: 560, label: 'za taczką' },
      { x: 705, y: 520, label: 'przy korycie' },
      { x: 540, y: 775, label: 'w trawie' },
      { x: 1160, y: 640, label: 'pod korytem' },
      { x: 230, y: 525, label: 'przy płocie' },
      { x: 890, y: 495, label: 'przy pompie' },
      { x: 1480, y: 600, label: 'w kącie' },
    ],
    // wejście gospodarza (brama) i punkty jego obchodu
    farmerGate: { x: 612, y: 445 },
    farmerWaypoints: [
      [612, 520], [760, 600], [900, 560], [1000, 650], [820, 760], [600, 700],
      [420, 640], [280, 720], [250, 580], [700, 650], [1120, 700], [1180, 620],
    ],
    // strefy bez gniazd (pod przyciskami interfejsu na dole ekranu)
    nestAvoid: [
      { x0: 0, y0: 560, x1: 430, y1: 900 },     // przyciski GRZMOT / KUKURYKU / SKOK
      { x0: 1240, y0: 600, x1: 1600, y1: 900 }, // joystick
    ],
    playerStart: { x: 800, y: 650 },
    // wejścia lisa: out = za płotem, edge = tuż przed płotem (odbicie), in = lądowanie
    foxGates: [
      { out: { x: -120, y: 520 }, edge: { x: 35, y: 516 },  in: { x: 175, y: 548 } },
      { out: { x: -120, y: 780 }, edge: { x: -10, y: 770 }, in: { x: 110, y: 820 } },
      { out: { x: 1730, y: 585 }, edge: { x: 1600, y: 585 }, in: { x: 1500, y: 590 } },
      { out: { x: 930, y: 300 },  edge: { x: 930, y: 395 },  in: { x: 930, y: 485 }, back: true },
    ],
};

const FARM2 = {
    bg: 'bg2',
    walk: [
      [300, 565], [342, 505], [352, 470], [470, 460], [560, 455], [720, 455],
      [840, 462], [1000, 470], [1360, 472], [1388, 502], [1430, 506], [1432, 592],
      [1586, 598], [1586, 722], [1178, 888], [24, 888], [24, 662], [240, 714], [258, 706],
    ],
    obstacles: [
      { name: 'studnia',      type: 'ellipse', x: 402, y: 486, rx: 56, ry: 20, blocksSight: true },
      { name: 'wóz',          type: 'ellipse', x: 572, y: 606, rx: 128, ry: 38, blocksSight: true, jumpable: true },
      { name: 'beczki',       type: 'ellipse', x: 718, y: 598, rx: 42, ry: 26, blocksSight: false, jumpable: true },
      { name: 'stóg siana',   type: 'ellipse', x: 1090, y: 552, rx: 84, ry: 22, blocksSight: true },
      { name: 'balia',        type: 'ellipse', x: 982, y: 784, rx: 62, ry: 20, blocksSight: false, jumpable: true },
      { name: 'koryto',       type: 'rect', x0: 1022, y0: 792, x1: 1140, y1: 830, blocksSight: false, jumpable: true },
      { name: 'bańki na mleko', type: 'ellipse', x: 286, y: 690, rx: 38, ry: 12, blocksSight: false, jumpable: true },
      { name: 'skrzynka',     type: 'rect', x0: 100, y0: 680, x1: 190, y1: 706, blocksSight: false, jumpable: true },
      { name: 'kamienie',     type: 'ellipse', x: 105, y: 762, rx: 66, ry: 14, blocksSight: false, jumpable: true },
      { name: 'taczka',       type: 'rect', x0: 214, y0: 534, x1: 326, y1: 556, blocksSight: false, jumpable: true },
      { name: 'buda',         type: 'rect', x0: 1390, y0: 470, x1: 1502, y1: 500, blocksSight: true },
    ],
    occluders: [
      { name: 'studnia',  baseY: 500, poly: [[345, 500], [348, 388], [342, 382], [400, 352], [458, 382], [452, 392], [452, 500], [400, 508]] },
      { name: 'wóz',      baseY: 640, poly: [[440, 560], [452, 525], [500, 508], [590, 480], [650, 485], [690, 505], [700, 560], [698, 600], [610, 652], [540, 656], [452, 640]] },
      { name: 'beczki',   baseY: 622, poly: [[694, 540], [722, 528], [752, 536], [756, 600], [748, 626], [665, 626], [662, 590], [696, 584]] },
      { name: 'stóg siana', baseY: 568, poly: [[1010, 562], [1014, 524], [1040, 492], [1100, 484], [1146, 494], [1170, 520], [1168, 564], [1090, 576]] },
      { name: 'balia',    baseY: 800, poly: [[915, 732], [960, 715], [1010, 712], [1046, 730], [1040, 796], [980, 810], [924, 796]] },
      { name: 'koryto',   baseY: 834, poly: [[1015, 792], [1110, 762], [1146, 770], [1142, 802], [1052, 840], [1018, 832]] },
      { name: 'bańki',    baseY: 700, poly: [[250, 642], [290, 628], [322, 640], [322, 696], [286, 706], [250, 698]] },
      { name: 'buda',     baseY: 498, poly: [[1384, 452], [1440, 410], [1502, 442], [1502, 498], [1392, 498]] },
      { name: 'płot przód', front: true, poly: [[1155, 900], [1158, 786], [1190, 774], [1216, 790], [1464, 700], [1468, 680], [1510, 682], [1515, 700], [1600, 664], [1600, 900]] },
    ],
    // kury wychodzą z bocznych drzwi stodoły (budynek jest na tle, bez osobnego sprite'u)
    coop: { x: null, y: null, door: { x: 882, y: 478 } },
    // collider karceru sięga tylnej granicy wybiegu i ogrodzenia przy budzie – za karcerem nie ma przejścia
    // (wcześniej kogut i gospodarz chowali się tam za obrazkiem, a gospodarz z kogutem nie umiał wrócić do drzwi)
    solitary: { x: 1300, y: 606, collider: { x0: 1208, y0: 470, x1: 1434, y1: 616 } },
    nestSpots: [
      { x: 352, y: 536, label: 'przy studni' },
      { x: 790, y: 540, label: 'za beczkami' },
      { x: 950, y: 520, label: 'przy stogu' },
      { x: 1210, y: 530, label: 'za stogiem' },
      { x: 1000, y: 650, label: 'na klepisku' },
      { x: 850, y: 720, label: 'przy drodze' },
      { x: 560, y: 700, label: 'przy kałuży' },
      { x: 1140, y: 700, label: 'na klepisku' },
      { x: 700, y: 810, label: 'w trawie' },
      { x: 1300, y: 510, label: 'pod wiatą' },
      { x: 480, y: 780, label: 'przy kamieniach' },
    ],
    farmerGate: { x: 640, y: 462 },
    farmerWaypoints: [
      [640, 530], [800, 560], [950, 610], [1100, 660], [900, 720], [700, 720],
      [480, 700], [360, 770], [800, 820], [1180, 690], [960, 520], [1250, 530],
    ],
    nestAvoid: [
      { x0: 0, y0: 560, x1: 430, y1: 900 },
      { x0: 1240, y0: 600, x1: 1600, y1: 900 },
      { x0: 0, y0: 836, x1: 1600, y1: 900 },    // sam dół ekranu
      { x0: 1100, y0: 760, x1: 1600, y1: 900 }, // przy przednim płocie
    ],
    playerStart: { x: 800, y: 660 },
    foxGates: [
      { out: { x: -120, y: 800 }, edge: { x: -10, y: 790 }, in: { x: 90, y: 830 } },
      { out: { x: 1730, y: 640 }, edge: { x: 1600, y: 640 }, in: { x: 1515, y: 655 } },
      { out: { x: 520, y: 330 },  edge: { x: 520, y: 440 },  in: { x: 520, y: 505 }, back: true },
      { out: { x: 1560, y: 360 }, edge: { x: 1560, y: 455 }, in: { x: 1520, y: 615 }, back: true },
    ],
};

// Etapy. goalHens = ile kur obsłużyć, żeby ukończyć etap; clear = napis na planszy końca etapu;
// preview = obrazek zapowiedzi na planszy przed tym etapem; foxFirst / foxEveryK = tempo wizyt lisa.
export const LEVELS = [
  {
    ...FARM1,
    name: 'ETAP 1', goalHens: 3, fox: false,
    intro: 'Obsłuż 3 kury na gniazdach!',
    vigilance: { view: 1, angle: 0, every: 1, stay: 1, chase: 0, lose: 0 },
    clear: { title: 'PODWÓRKO ZALICZONE!', text: 'Trzy kury obsłużone, a gospodarz niczego nie zauważył… prawie.' },
  },
  {
    ...FARM1,
    name: 'ETAP 2', goalHens: 7, fox: true, foxFirst: 22, foxEveryK: 1,
    intro: 'Uwaga na lisa! Gospodarz czujniejszy. Obsłuż 7 kur.',
    // gospodarz od razu czujniejszy: dalej i szerzej widzi, częściej przychodzi,
    // dłużej zostaje, dłużej goni i trudniej go zgubić
    vigilance: { view: 1.15, angle: 10, every: 0.75, stay: 1.2, chase: 1.5, lose: 0.8 },
    preview: 'fox_sneak',
    clear: { title: 'LIS PRZEGONIONY!', text: 'Kurnik pełny, a rudy odszedł z pustym pyskiem.' },
  },
  {
    ...FARM2,
    name: 'ETAP 3', goalHens: 10, fox: true, foxFirst: 18, foxEveryK: 0.85,
    intro: 'Nowe podwórko! Lis częściej, gospodarz jeszcze czujniejszy. Obsłuż 10 kur.',
    vigilance: { view: 1.25, angle: 15, every: 0.65, stay: 1.3, chase: 2.5, lose: 1.2 },
    preview: 'bg2',
    clear: { title: 'KRÓL OBEJŚCIA!', text: 'Dziesięć kur obsłużonych na nowym podwórku. Ciąg dalszy nastąpi…' },
  },
];

// Bieżący etap – wartości poniżej są podmieniane przez applyLevel() (żywe powiązania ES:
// moduły importujące np. WALK_POLY zawsze widzą wartości aktualnego etapu).
export let LEVEL = LEVELS[0];
export let WALK_POLY, OBSTACLES, OCCLUDERS, COOP, SOLITARY, NEST_SPOTS, FARMER_GATE,
  FARMER_WAYPOINTS, NEST_AVOID, PLAYER_START, FOX_GATES;

export function applyLevel(i) {
  LEVEL = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i))];
  WALK_POLY = LEVEL.walk; OBSTACLES = LEVEL.obstacles; OCCLUDERS = LEVEL.occluders;
  COOP = LEVEL.coop; SOLITARY = LEVEL.solitary; NEST_SPOTS = LEVEL.nestSpots;
  FARMER_GATE = LEVEL.farmerGate; FARMER_WAYPOINTS = LEVEL.farmerWaypoints;
  NEST_AVOID = LEVEL.nestAvoid; PLAYER_START = LEVEL.playerStart; FOX_GATES = LEVEL.foxGates;
  return LEVEL;
}
applyLevel(0);

// ---------------------------------------------------------------------
//  Balans rozgrywki
// ---------------------------------------------------------------------
export const TUNING = {
  lives: 3,
  playerSpeed: 245,
  actionRange: 80,          // jak blisko kury trzeba być
  actionTime: 2.5,          // czas "grzmotania" (s)
  henSpawnEvery: [6, 9],    // co ile s wychodzi kura (min,max) – maleje z falą
  henMax: 3,                // max kur na wybiegu (rośnie z falą)
  henWaitOnNest: 26,        // ile kura czeka na gnieździe zanim się obrazi
  henSpeed: 70,
  chicksPerHatch: [2, 4],
  chickLife: 9,
  pointsPerHen: 100,
  pointsPerChick: 25,
  pointsChickCatch: 15,     // bonus za dotknięcie biegającego kurczaka
  farmerEvery: [11, 17],    // co ile s przychodzi gospodarz
  farmerStay: [14, 20],     // jak długo zostaje na wybiegu
  farmerWalk: 70,
  farmerRun: 215,           // prędkość w pościgu (gracz: 245 – da się uciec kluczeniem)
  farmerViewDist: 330,
  farmerViewAngle: 62,      // pełny kąt stożka w stopniach
  chaseMax: 7.5,            // maks. czas pościgu
  chaseLoseSight: 2.8,      // po ilu s bez kontaktu wzrokowego odpuszcza
  catchDist: 50,
  jailTime: 6,              // kara w karcerze (s); klikanie skraca
  jailTapReduce: 0.35,
  waveEvery: 400,           // co ile punktów nowa fala
  nests: 5,                 // ile gniazd na start (losowo rozstawionych)
  nestsMax: 8,              // +1 gniazdo co falę, do tego limitu
  nestMinDist: 150,         // minimalny odstęp między gniazdami
  eggHatchDelay: 3.5,       // po ilu s od "grzmotu" jajka zaczynają się wykluwać
  crowCooldown: 15,         // odnawianie przycisku KUKURYKU (s)
  crowRadius: 520,          // zasięg, w którym kury reagują
  crowHearDist: 560,        // gospodarz słyszy pianie z tej odległości i idzie sprawdzić
  crowFreeze: 1.3,          // kogut stoi w miejscu podczas piania
  // skok koguta przez niskie przeszkody (jumpable w OBSTACLES)
  jumpDist: 175,            // długość skoku
  jumpTime: 0.58,           // czas lotu (s)
  jumpHeight: 80,           // wysokość łuku
  jumpCooldown: 1.0,        // odnawianie przycisku SKOK (s)
  // lis
  foxFirst: 28,             // pierwsza wizyta lisa (s od startu)
  foxEvery: [22, 34],       // przerwa między wizytami
  foxWalk: 95,
  foxSneak: 60,             // skradanie przy gnieździe
  foxRun: 225,              // ucieczka bez kury
  foxRunCarry: 185,         // ucieczka z kurą w pysku (kogut jest szybszy!)
  foxScareDist: 300,        // KUKURYKU z tej odległości przegania lisa
  pointsFoxScare: 50,       // punkty za przegonienie lisa
  vibrate: true,            // wibracje telefonu przy GRZMOCIE
};

