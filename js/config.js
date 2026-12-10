// =====================================================================
//  BLACK COCK – konfiguracja gry
//  Wszystkie współrzędne są w "świecie" 1600 x 900 (proporcje 16:9),
//  czyli w pikselach tła bg_farm.png przeskalowanego do 1600x900.
//  Jeśli podmienisz tło na inne, popraw tutaj granice wybiegu,
//  przeszkody, okluzory (obiekty, za którymi można się schować)
//  oraz miejsca na gniazda.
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
  bg:       'assets/bg_farm.png',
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
  solitary: 'assets/solitary.png',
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

// ---------------------------------------------------------------------
//  Granica wybiegu (wielokąt, po którym można chodzić – stopy postaci).
// ---------------------------------------------------------------------
export const WALK_POLY = [
  [95, 478], [300, 462], [480, 452], [720, 438], [1000, 452],
  [1012, 494], [1375, 500], [1385, 522], [1560, 525],
  [1562, 655], [1150, 872], [24, 880], [24, 592], [95, 566],
];

// Przeszkody (kolizja + blokowanie linii wzroku). Elipsy przy ziemi lub prostokąty.
// jumpable: true = kogut może je przeskoczyć (przycisk SKOK).
export const OBSTACLES = [
  { name: 'stóg siana',   type: 'ellipse', x: 362, y: 522, rx: 88, ry: 32, blocksSight: true },
  { name: 'balia',        type: 'ellipse', x: 488, y: 494, rx: 46, ry: 18, blocksSight: false, jumpable: true },
  { name: 'koryto L',     type: 'rect', x0: 502, y0: 530, x1: 652, y1: 580, blocksSight: false, jumpable: true },
  { name: 'balia duża',   type: 'ellipse', x: 150, y: 630, rx: 86, ry: 36, blocksSight: false, jumpable: true },
  { name: 'pompa',        type: 'ellipse', x: 815, y: 452, rx: 22, ry: 10, blocksSight: false },
  { name: 'koryto P',     type: 'rect', x0: 1088, y0: 535, x1: 1238, y1: 592, blocksSight: false, jumpable: true },
  { name: 'taczka',       type: 'rect', x0: 1262, y0: 598, x1: 1455, y1: 664, blocksSight: true, jumpable: true },
  { name: 'kamienie',     type: 'ellipse', x: 105, y: 755, rx: 60, ry: 16, blocksSight: false, jumpable: true },
];

// Okluzory – wycinki tła (wielokąty), które rysowane są NAD postaciami stojącymi za nimi.
// baseY = linia "podstawy" obiektu (sortowanie Y). front:true = zawsze na wierzchu.
export const OCCLUDERS = [
  { name: 'stóg siana', baseY: 540, poly: [[272, 548], [282, 488], [318, 445], [352, 428], [392, 436], [430, 470], [452, 520], [450, 552], [360, 560]] },
  { name: 'balia duża', baseY: 660, poly: [[62, 600], [100, 578], [200, 578], [238, 600], [222, 660], [160, 672], [92, 660]] },
  { name: 'taczka',     baseY: 664, poly: [[1252, 590], [1268, 535], [1360, 500], [1400, 495], [1545, 515], [1545, 535], [1470, 560], [1460, 650], [1440, 650], [1330, 640], [1312, 678], [1270, 670], [1252, 630]] },
  { name: 'płot przód', front: true, poly: [[1132, 900], [1132, 760], [1200, 740], [1462, 640], [1480, 628], [1530, 640], [1600, 630], [1600, 900]] },
];

// Budynki stawiane jako sprite'y (kotwica = środek podstawy).
export const COOP = { x: 1182, y: 500, door: { x: 1088, y: 506 } };
export const SOLITARY = { x: 1470, y: 512, collider: { x0: 1380, y0: 470, x1: 1560, y1: 528 } };

// Ulubione ustronne miejsca na gniazda. Część gniazd losuje się z tej listy,
// reszta trafia w losowe punkty wybiegu.
export const NEST_SPOTS = [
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
];

// Wejście / wyjście gospodarza (brama) i punkty jego obchodu.
export const FARMER_GATE = { x: 612, y: 445 };
export const FARMER_WAYPOINTS = [
  [612, 520], [760, 600], [900, 560], [1000, 650], [820, 760], [600, 700],
  [420, 640], [280, 720], [250, 580], [700, 650], [1120, 700], [1180, 620],
];

// Strefy, w których nie stawiamy gniazd (pod przyciskami interfejsu na dole ekranu).
export const NEST_AVOID = [
  { x0: 0, y0: 560, x1: 430, y1: 900 },     // przyciski GRZMOT / KUKURYKU / SKOK
  { x0: 1240, y0: 600, x1: 1600, y1: 900 }, // joystick
];

export const PLAYER_START = { x: 800, y: 650 };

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

// Miejsca, którymi lis wchodzi na wybieg: out = poza ekranem/za płotem, edge = tuż przed
// płotem (odbicie), in = lądowanie na wybiegu. Lis przeskakuje edge → in i z powrotem.
export const FOX_GATES = [
  { out: { x: -120, y: 520 }, edge: { x: 35, y: 516 },  in: { x: 175, y: 548 } },
  { out: { x: -120, y: 780 }, edge: { x: -10, y: 770 }, in: { x: 110, y: 820 } },
  { out: { x: 1730, y: 585 }, edge: { x: 1600, y: 585 }, in: { x: 1500, y: 590 } },
  { out: { x: 930, y: 300 },  edge: { x: 930, y: 395 },  in: { x: 930, y: 485 }, back: true },
];
