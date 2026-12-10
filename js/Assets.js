// Ładowanie grafik z /assets/ + automatyczne placeholdery w Canvasie.
import { ASSETS, HEN_WALK_CROP } from './config.js';

const PIXI = window.PIXI;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('missing ' + src));
    img.src = src + (src.includes('?') ? '' : '?v=1');
  });
}

// Sprawdzamy, czy obraz da się wgrać do WebGL (file:// blokuje to w wielu przeglądarkach).
function usable(img) {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 2;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, 2, 2);
    g.getImageData(0, 0, 1, 1);
    return true;
  } catch (e) { return false; }
}

// --------------------------------------------------------------- placeholdery
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  return [c, g];
}
function blob(g, x, y, rx, ry, fill, stroke = '#111', lw = 8) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = stroke; g.stroke();
}
function label(g, text, x, y, size = 34) {
  g.font = `bold ${size}px sans-serif`; g.textAlign = 'center';
  g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText(text, x, y);
  g.fillStyle = '#fff'; g.fillText(text, x, y);
}

const PLACEHOLDERS = {
  splash() {
    const [c, g] = canvas(1344, 756);
    const gr = g.createLinearGradient(0, 0, 0, 756);
    gr.addColorStop(0, '#6ec3ff'); gr.addColorStop(0.55, '#bfe7ff'); gr.addColorStop(0.56, '#7cc355'); gr.addColorStop(1, '#a5793f');
    g.fillStyle = gr; g.fillRect(0, 0, 1344, 756);
    blob(g, 820, 360, 170, 150, '#1b1b22'); blob(g, 880, 210, 60, 60, '#1b1b22');
    g.fillStyle = '#e02020'; g.fillRect(860, 130, 50, 40);
    blob(g, 520, 440, 120, 100, '#c98b4a');
    g.font = 'bold 120px Impact, sans-serif'; g.textAlign = 'left';
    g.lineWidth = 16; g.strokeStyle = '#7a1a00'; g.strokeText('BLACK', 60, 170); g.strokeText('COCK', 80, 290);
    g.fillStyle = '#ffcc22'; g.fillText('BLACK', 60, 170); g.fillText('COCK', 80, 290);
    label(g, 'placeholder: assets/splash.png', 672, 730, 26);
    return c;
  },
  bg() {
    const [c, g] = canvas(1600, 900);
    const gr = g.createLinearGradient(0, 0, 0, 420);
    gr.addColorStop(0, '#4aa3e8'); gr.addColorStop(1, '#bfe4ff');
    g.fillStyle = gr; g.fillRect(0, 0, 1600, 420);
    g.fillStyle = '#7fbf4d'; g.fillRect(0, 300, 1600, 600);
    g.fillStyle = '#c99a5c';
    g.beginPath(); g.moveTo(560, 440); g.bezierCurveTo(900, 600, 300, 700, 600, 900); g.lineTo(1100, 900); g.bezierCurveTo(800, 700, 1100, 560, 720, 440); g.fill();
    g.strokeStyle = '#6b4423'; g.lineWidth = 10;
    for (let x = 0; x < 1600; x += 90) { g.beginPath(); g.moveTo(x, 360); g.lineTo(x, 450); g.stroke(); }
    g.beginPath(); g.moveTo(0, 390); g.lineTo(1600, 390); g.moveTo(0, 425); g.lineTo(1600, 425); g.stroke();
    blob(g, 362, 500, 88, 60, '#e8c45a', '#8a6a1a', 6);      // stóg
    blob(g, 150, 625, 86, 40, '#b8c3cc', '#555', 6);          // balia
    blob(g, 488, 485, 46, 18, '#b8c3cc', '#555', 5);
    g.fillStyle = '#8a5a2b'; g.fillRect(502, 520, 150, 55); g.fillRect(1088, 525, 150, 60); // koryta
    g.fillStyle = '#7a4a1f'; g.fillRect(1262, 560, 193, 95);  // taczka
    blob(g, 1290, 640, 34, 34, '#5a3a17');
    blob(g, 1030, 715, 150, 55, '#f0d27a', '#a8862a', 4);     // słoma
    g.strokeStyle = '#6b4423'; g.lineWidth = 22;
    g.beginPath(); g.moveTo(1140, 860); g.lineTo(1600, 660); g.stroke();
    label(g, 'placeholder: assets/bg_farm.png', 800, 880, 26);
    return c;
  },
  rooster() {
    const [c, g] = canvas(256, 256);
    blob(g, 60, 120, 55, 35, '#22222c'); blob(g, 200, 110, 50, 30, '#22222c'); // skrzydła
    blob(g, 128, 160, 70, 72, '#16161c');
    blob(g, 138, 75, 40, 42, '#16161c');
    g.fillStyle = '#e01818'; g.beginPath(); g.moveTo(110, 45); g.lineTo(120, 10); g.lineTo(135, 35); g.lineTo(150, 5); g.lineTo(160, 45); g.fill();
    blob(g, 128, 70, 13, 13, '#fff', '#111', 3); blob(g, 155, 70, 13, 13, '#fff', '#111', 3);
    blob(g, 130, 70, 4, 4, '#000', '#000', 1); blob(g, 153, 72, 4, 4, '#000', '#000', 1);
    g.fillStyle = '#f2b52b'; g.beginPath(); g.moveTo(150, 85); g.lineTo(195, 95); g.lineTo(150, 105); g.fill();
    blob(g, 146, 118, 10, 16, '#e01818', '#111', 3);
    g.strokeStyle = '#e8a33a'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(105, 225); g.lineTo(95, 252); g.moveTo(150, 225); g.lineTo(165, 252); g.stroke();
    return c;
  },
  hen_nest() {
    const [c, g] = canvas(256, 256);
    blob(g, 128, 200, 120, 45, '#d8b65a', '#7a5c1a', 6);
    for (let i = 0; i < 5; i++) blob(g, 55 + i * 36, 180, 18, 22, '#fffaf0', '#555', 3);
    blob(g, 120, 130, 85, 62, '#b8692e');
    blob(g, 180, 70, 34, 34, '#c4753a');
    g.fillStyle = '#e02020'; g.beginPath(); g.moveTo(165, 42); g.lineTo(175, 20); g.lineTo(188, 40); g.lineTo(198, 25); g.lineTo(204, 50); g.fill();
    g.fillStyle = '#f2b52b'; g.beginPath(); g.moveTo(208, 70); g.lineTo(235, 78); g.lineTo(208, 86); g.fill();
    blob(g, 192, 64, 5, 5, '#000', '#000', 1);
    return c;
  },
  fox_walk() {
    const [c, g] = canvas(320, 190);
    blob(g, 245, 120, 70, 24, '#e2712a');                  // ogon
    blob(g, 282, 122, 26, 16, '#fff6e8');
    blob(g, 150, 105, 80, 40, '#e2712a');                  // tułów
    g.fillStyle = '#4a2a14'; for (const x of [95, 125, 180, 205]) g.fillRect(x, 130, 14, 55);
    blob(g, 70, 80, 36, 30, '#e2712a');                    // głowa
    g.fillStyle = '#e2712a'; g.beginPath(); g.moveTo(50, 62); g.lineTo(58, 22); g.lineTo(78, 56); g.moveTo(80, 56); g.lineTo(96, 20); g.lineTo(104, 62); g.fill();
    blob(g, 38, 94, 22, 12, '#fff6e8'); blob(g, 18, 92, 6, 5, '#000', '#000', 1);
    blob(g, 62, 74, 5, 5, '#ffe14a', '#000', 2);
    return c;
  },
  chick() {
    const [c, g] = canvas(128, 128);
    blob(g, 60, 78, 38, 34, '#ffe14a', '#5a4a00', 5);
    blob(g, 70, 42, 26, 24, '#ffe14a', '#5a4a00', 5);
    blob(g, 78, 38, 5, 6, '#000', '#000', 1);
    g.fillStyle = '#f08a1c'; g.beginPath(); g.moveTo(92, 44); g.lineTo(110, 48); g.lineTo(92, 54); g.fill();
    g.strokeStyle = '#f08a1c'; g.lineWidth = 5; g.beginPath(); g.moveTo(50, 110); g.lineTo(45, 124); g.moveTo(72, 110); g.lineTo(78, 124); g.stroke();
    return c;
  },
  farmer() {
    const [c, g] = canvas(256, 320);
    blob(g, 128, 220, 62, 80, '#4f79b8');                 // ogrodniczki
    blob(g, 128, 150, 70, 48, '#c8302a');                 // koszula
    blob(g, 215, 160, 34, 26, '#e6a988');                 // ręka
    blob(g, 128, 95, 42, 44, '#e6a988');                  // głowa
    g.fillStyle = '#5a3a1a'; g.fillRect(100, 108, 56, 12); // wąsy
    blob(g, 128, 62, 80, 16, '#d8b45e', '#6a5020', 5); blob(g, 128, 50, 40, 22, '#d8b45e', '#6a5020', 5);
    blob(g, 112, 92, 6, 6, '#000', '#000', 1); blob(g, 144, 92, 6, 6, '#000', '#000', 1);
    g.fillStyle = '#9aa3aa'; g.fillRect(25, 200, 48, 50);  // wiadro
    g.fillStyle = '#5a3a1a'; g.fillRect(95, 290, 30, 28); g.fillRect(135, 290, 30, 28);
    return c;
  },
  coop() {
    const [c, g] = canvas(360, 400);
    g.fillStyle = '#8a5a2b'; g.fillRect(30, 140, 300, 220);
    g.strokeStyle = '#3a220a'; g.lineWidth = 8; g.strokeRect(30, 140, 300, 220);
    g.fillStyle = '#c0442a'; g.beginPath(); g.moveTo(10, 150); g.lineTo(180, 20); g.lineTo(350, 150); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#2a1608'; g.fillRect(70, 220, 90, 140);
    g.fillStyle = '#a0703a'; g.beginPath(); g.moveTo(70, 360); g.lineTo(160, 360); g.lineTo(130, 400); g.lineTo(20, 400); g.fill();
    label(g, 'coop.png', 240, 270, 30);
    return c;
  },
  nest_empty() {
    const [c, g] = canvas(240, 190);
    blob(g, 120, 110, 110, 70, '#d8b65a', '#6a4c10', 6);
    blob(g, 120, 92, 72, 36, '#5a3a12', '#3a2208', 4);
    return c;
  },
  nest_eggs() {
    const c = PLACEHOLDERS.nest_empty();
    const g = c.getContext('2d');
    blob(g, 95, 88, 22, 28, '#fffaf0', '#555', 3); blob(g, 145, 88, 22, 28, '#fffaf0', '#555', 3); blob(g, 120, 72, 22, 28, '#fffaf0', '#555', 3);
    return c;
  },
  egg() {
    const [c, g] = canvas(80, 110);
    blob(g, 40, 58, 32, 44, '#fffaf0', '#333', 5);
    return c;
  },
  solitary() {
    const [c, g] = canvas(300, 320);
    g.fillStyle = '#7a5530'; g.fillRect(30, 110, 240, 200);
    g.strokeStyle = '#2a1608'; g.lineWidth = 8; g.strokeRect(30, 110, 240, 200);
    g.fillStyle = '#8a8f96'; g.beginPath(); g.moveTo(15, 120); g.lineTo(150, 40); g.lineTo(285, 120); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#555'; g.lineWidth = 4;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(60 + i * 26, 50 + Math.abs(i - 3.5) * 12, 12, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = '#222'; g.fillRect(60, 160, 80, 70);
    g.strokeStyle = '#999'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(72 + i * 18, 160); g.lineTo(72 + i * 18, 230); g.stroke(); }
    blob(g, 215, 215, 18, 22, '#7a4a20', '#222', 5);
    label(g, 'KARCER', 150, 290, 30);
    return c;
  },
};

// Kura w ruchu: wycinek z hen_nest z zaokrąglonym "brzuchem" (bez gniazda i jajek).
function makeHenWalk(img) {
  const k = HEN_WALK_CROP;
  const W = img.width, H = img.height;
  const sx = Math.floor(W * k.x0), sw = Math.floor(W * (k.x1 - k.x0));
  const sh = Math.floor(H * (k.y1 - k.y0));
  const [c, g] = canvas(sw, sh);
  g.save();
  g.beginPath();
  g.rect(0, 0, sw, H * k.bellyY);
  g.ellipse(sw / 2, H * k.bellyY, sw * 0.42, H * k.bellyRy, 0, 0, Math.PI * 2);
  g.clip();
  g.drawImage(img, sx, H * k.y0, sw, sh, 0, 0, sw, sh);
  g.restore();
  return c;
}

// Kura siedząca na gnieździe złożona z pustego gniazda i górnej części klatki kury.
function makeSit(nestImg, henImg) {
  const nw = nestImg.width, nh = nestImg.height;
  const hs = (nh * 1.2) / henImg.height;        // kura w skali gniazda
  const hw = henImg.width * hs, hcut = henImg.height * 0.8 * hs; // bez nóg
  const sink = nh * 0.64;                         // kura zapada się w środek gniazda
  const top = Math.max(0, hcut - sink);
  const [c, g] = canvas(Math.max(nw, hw), top + nh);
  const nx = (c.width - nw) / 2, ny = top;
  g.drawImage(nestImg, nx, ny);
  g.drawImage(henImg, 0, 0, henImg.width, henImg.height * 0.8, (c.width - hw) / 2, ny + sink - hcut, hw, hcut);
  // przedni brzeg gniazda na kurze
  const fy = nh * 0.5;
  g.drawImage(nestImg, 0, fy, nw, nh - fy, nx, ny + fy, nw, nh - fy);
  return c;
}

export async function loadAssets(onProgress) {
  const forcePlaceholders = /[?&]placeholders=1/.test(location.search);
  const out = { textures: {}, images: {}, placeholders: [] };
  const keys = Object.keys(ASSETS);
  let done = 0;
  await Promise.all(keys.map(async (key) => {
    let src = null;
    if (!forcePlaceholders) {
      try {
        const img = await loadImage(ASSETS[key]);
        if (usable(img)) src = img;
      } catch (e) { /* brak pliku – placeholder */ }
    }
    if (!src && PLACEHOLDERS[key]) { src = PLACEHOLDERS[key](); out.placeholders.push(key); }
    if (src) {
      out.images[key] = src;
      out.textures[key] = PIXI.Texture.from(src);
    }
    onProgress && onProgress(++done / keys.length);
  }));
  // kura w ruchu
  if (!out.textures.hen) {
    out.textures.hen = PIXI.Texture.from(makeHenWalk(out.images.hen_nest));
  }
  if (!out.textures.chick_egg) out.textures.chick_egg = out.textures.chick;
  if (!out.textures.bg2) out.textures.bg2 = out.textures.bg;          // brak planszy 2 = plansza 1
  if (!out.textures.solitary_open) out.textures.solitary_open = out.textures.solitary;
  // tekstury kury na gnieździe
  out.sitTexture = (spec) => {
    if (spec.startsWith('@sit:')) {
      const k = spec.slice(5);
      if (!out.images[k] || !out.images.nest_empty) return out.textures.hen_nest;
      out._sit = out._sit || {};
      if (!out._sit[k]) out._sit[k] = PIXI.Texture.from(makeSit(out.images.nest_empty, out.images[k]));
      return out._sit[k];
    }
    return out.textures[spec] || out.textures.hen_nest;
  };
  // zestawy klatek: { tryb: [{tex, h}] } z fallbackiem na teksturę bazową
  out.frameSet = (def, baseKey, height) => {
    const sets = {};
    for (const [mode, d] of Object.entries(def)) {
      const list = d.frames.map((k) => out.textures[k]).filter(Boolean);
      if (!list.length) list.push(out.textures[baseKey]);
      // d.hs = wysokości poszczególnych klatek (gdy różnią się kadrem, np. lis leżący i w skoku)
      sets[mode] = list.map((tex, i) => ({ tex, h: height * (d.hs ? d.hs[i] ?? 1 : d.h || 1) }));
    }
    return sets;
  };
  return out;
}
