// Prosty system cząsteczek: kurz, pióra, serduszka, gwiazdki, pot, ziarno, wykrzykniki.
const PIXI = window.PIXI;

function tex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  draw(g, w, h);
  return PIXI.Texture.from(c);
}

export function makeFxTextures() {
  return {
    dust: tex(64, 64, (g) => {
      g.fillStyle = '#f3e6cf'; g.strokeStyle = '#5b4630'; g.lineWidth = 3;
      g.beginPath(); g.arc(24, 36, 16, 0, 7); g.arc(40, 30, 18, 0, 7); g.arc(34, 44, 14, 0, 7); g.fill();
      g.beginPath(); g.arc(24, 36, 16, Math.PI * 0.5, Math.PI * 1.4); g.stroke();
      g.beginPath(); g.arc(40, 30, 18, Math.PI * 1.3, Math.PI * 2.2); g.stroke();
    }),
    feather: tex(48, 20, (g) => {
      g.fillStyle = '#2a2a3a'; g.strokeStyle = '#d8d8f0'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(2, 10); g.quadraticCurveTo(20, -2, 46, 8); g.quadraticCurveTo(22, 20, 2, 10); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(2, 10); g.lineTo(44, 9); g.stroke();
    }),
    featherBrown: tex(48, 20, (g) => {
      g.fillStyle = '#b8692e'; g.strokeStyle = '#3a1e08'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(2, 10); g.quadraticCurveTo(20, -2, 46, 8); g.quadraticCurveTo(22, 20, 2, 10); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(2, 10); g.lineTo(44, 9); g.stroke();
    }),
    heart: tex(48, 44, (g) => {
      g.fillStyle = '#ff3b6b'; g.strokeStyle = '#3a0010'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(24, 40);
      g.bezierCurveTo(-6, 20, 6, -4, 24, 12); g.bezierCurveTo(42, -4, 54, 20, 24, 40); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(15, 14, 4, 6, -0.6, 0, 7); g.fill();
    }),
    star: tex(48, 48, (g) => {
      g.fillStyle = '#ffe14a'; g.strokeStyle = '#3a2a00'; g.lineWidth = 3;
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 9 : 21, a = -Math.PI / 2 + i * Math.PI / 5;
        g.lineTo(24 + Math.cos(a) * r, 24 + Math.sin(a) * r);
      }
      g.closePath(); g.fill(); g.stroke();
    }),
    sweat: tex(20, 28, (g) => {
      g.fillStyle = '#9fdcff'; g.strokeStyle = '#0b3550'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(10, 2); g.quadraticCurveTo(20, 18, 10, 26); g.quadraticCurveTo(0, 18, 10, 2); g.fill(); g.stroke();
    }),
    grain: tex(10, 8, (g) => {
      g.fillStyle = '#e8b84a'; g.strokeStyle = '#6a4a10'; g.lineWidth = 1;
      g.beginPath(); g.ellipse(5, 4, 4, 3, 0.3, 0, 7); g.fill(); g.stroke();
    }),
    shell: tex(22, 16, (g) => {
      g.fillStyle = '#fffaf0'; g.strokeStyle = '#555'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(2, 14); g.lineTo(5, 4); g.lineTo(9, 9); g.lineTo(13, 2); g.lineTo(17, 8); g.lineTo(20, 14); g.closePath(); g.fill(); g.stroke();
    }),
    zzz: tex(40, 40, (g) => {
      g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 5; g.strokeStyle = '#000'; g.strokeText('~', 20, 20); g.fillStyle = '#fff'; g.fillText('~', 20, 20);
    }),
    note: tex(40, 48, (g) => {
      g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText('♪', 20, 24); g.fillStyle = '#ffe14a'; g.fillText('♪', 20, 24);
    }),
    plus: tex(40, 40, (g) => {
      g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 6; g.strokeStyle = '#000'; g.strokeText('♥', 20, 20); g.fillStyle = '#ff6b9a'; g.fillText('♥', 20, 20);
    }),
  };
}

export class Particles {
  constructor(groundLayer, topLayer) {
    this.ground = groundLayer;  // sortowana warstwa świata
    this.top = topLayer;        // nad wszystkim
    this.tex = makeFxTextures();
    this.list = [];
  }

  spawn(type, x, y, o = {}) {
    const s = new PIXI.Sprite(this.tex[type]);
    s.anchor.set(0.5);
    s.x = x; s.y = y;
    const sc = o.scale ?? 1;
    s.scale.set(sc);
    s.rotation = o.rot ?? 0;
    const p = {
      s, type,
      vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, z: o.z ?? 0,
      gravity: o.gravity ?? 0, drag: o.drag ?? 0,
      life: o.life ?? 1, max: o.life ?? 1,
      spin: o.spin ?? 0, grow: o.grow ?? 0, sc,
      sway: o.sway ?? 0, swayT: Math.random() * 6,
      groundY: y, fade: o.fade ?? true,
      layer: o.layer || 'top',
    };
    if (p.layer === 'ground') { s.zIndex = y - 2; this.ground.addChild(s); }
    else this.top.addChild(s);
    this.list.push(p);
    return p;
  }

  // ---- gotowe efekty
  dust(x, y, n = 1, dir = 0) {
    for (let i = 0; i < n; i++) {
      this.spawn('dust', x + (Math.random() - 0.5) * 16, y - 4, {
        vx: -dir * (20 + Math.random() * 40) + (Math.random() - 0.5) * 30,
        vy: -10 - Math.random() * 15, life: 0.45 + Math.random() * 0.3,
        scale: 0.35 + Math.random() * 0.25, grow: 0.9, drag: 2, layer: 'ground',
        rot: Math.random() * 6,
      });
    }
  }
  bigDust(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawn('dust', x + Math.cos(a) * 20, y + Math.sin(a) * 8 - 10, {
        vx: Math.cos(a) * 90, vy: Math.sin(a) * 30 - 20, life: 0.6 + Math.random() * 0.4,
        scale: 0.5 + Math.random() * 0.4, grow: 1.2, drag: 3, rot: Math.random() * 6,
      });
    }
  }
  feathers(x, y, n = 4, brown = false) {
    for (let i = 0; i < n; i++) {
      this.spawn(brown && Math.random() < 0.6 ? 'featherBrown' : 'feather', x, y, {
        vx: (Math.random() - 0.5) * 220, vy: -80 - Math.random() * 140,
        gravity: 160, drag: 2.2, life: 1.6 + Math.random() * 0.8,
        spin: (Math.random() - 0.5) * 6, scale: 0.55 + Math.random() * 0.4, sway: 40,
        rot: Math.random() * 6,
      });
    }
  }
  hearts(x, y, n = 1) {
    for (let i = 0; i < n; i++) {
      const star = Math.random() < 0.3;
      this.spawn(star ? 'star' : 'heart', x + (Math.random() - 0.5) * 50, y, {
        vx: (Math.random() - 0.5) * 60, vy: -70 - Math.random() * 60, life: 1 + Math.random() * 0.4,
        scale: 0.45 + Math.random() * 0.35, grow: 0.3, spin: star ? 4 : 0, sway: star ? 0 : 25,
      });
    }
  }
  notes(x, y, n = 3) {
    for (let i = 0; i < n; i++) {
      this.spawn('note', x + (Math.random() - 0.5) * 50, y, {
        vx: (Math.random() - 0.5) * 120, vy: -90 - Math.random() * 70, life: 1.1 + Math.random() * 0.4,
        scale: 0.6 + Math.random() * 0.4, sway: 40, rot: (Math.random() - 0.5) * 0.6,
      });
    }
  }
  sweat(x, y) {
    const d = Math.random() < 0.5 ? -1 : 1;
    this.spawn('sweat', x + d * 22, y, { vx: d * 80, vy: -90, gravity: 380, life: 0.6, scale: 0.8, rot: d * 0.5 });
  }
  grain(x, y, dir = 1) {
    for (let i = 0; i < 4; i++) {
      this.spawn('grain', x, y, {
        vx: dir * (60 + Math.random() * 90), vy: -40 - Math.random() * 60,
        gravity: 400, life: 0.5 + Math.random() * 0.2, scale: 1 + Math.random() * 0.5, fade: false,
      });
    }
  }
  shells(x, y) {
    for (let i = 0; i < 8; i++) {
      this.spawn('shell', x, y, {
        vx: (Math.random() - 0.5) * 240, vy: -120 - Math.random() * 120, gravity: 500,
        life: 0.8, spin: (Math.random() - 0.5) * 14, scale: 0.8 + Math.random() * 0.5,
      });
    }
  }
  stars(x, y, n = 5) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.spawn('star', x, y, { vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 40, drag: 3, life: 0.7, spin: 6, scale: 0.6 });
    }
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) { p.s.destroy(); this.list.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k; if (!p.gravity) p.vy *= k;
      p.swayT += dt * 5;
      p.s.x += (p.vx + Math.sin(p.swayT) * p.sway) * dt;
      p.s.y += p.vy * dt;
      p.s.rotation += p.spin * dt;
      const t = 1 - p.life / p.max;
      p.s.scale.set(p.sc * (1 + p.grow * t));
      if (p.fade) p.s.alpha = Math.min(1, p.life / (p.max * 0.4));
    }
  }

  clear() {
    for (const p of this.list) p.s.destroy();
    this.list = [];
  }
}
