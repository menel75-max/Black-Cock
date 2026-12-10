// Wybieg: tło, budynki, kolizje, okluzory (chowanie się za obiektami), linia wzroku.
import {
  WORLD_W, WORLD_H, WALK_POLY, OBSTACLES, OCCLUDERS, COOP, SOLITARY, SIZES, depthScale,
} from './config.js';

const PIXI = window.PIXI;

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export class World {
  constructor(game) {
    this.game = game;
    const L = game.layers;
    const T = game.assets.textures;

    // tło
    this.bg = new PIXI.Sprite(T.bg);
    this.bg.width = WORLD_W; this.bg.height = WORLD_H;
    this.bg.zIndex = -100000;
    L.world.addChild(this.bg);

    // warstwa na stożek wzroku i wskaźniki na ziemi
    this.groundFx = new PIXI.Container();
    this.groundFx.zIndex = -50000;
    L.world.addChild(this.groundFx);

    // budynki
    this.coop = this._building(T.coop, COOP.x, COOP.y, SIZES.coop);
    this.solitary = this._building(T.solitary, SOLITARY.x, SOLITARY.y, SIZES.solitary);
    this.solitaryBase = { x: SOLITARY.x, y: SOLITARY.y };

    // okluzory: kopia tła przycięta wielokątem i sortowana po Y
    this.occluders = [];
    for (const o of OCCLUDERS) {
      const c = new PIXI.Container();
      const s = new PIXI.Sprite(T.bg);
      s.width = WORLD_W; s.height = WORLD_H;
      const m = new PIXI.Graphics();
      m.beginFill(0xffffff).drawPolygon(o.poly.flat()).endFill();
      c.addChild(s, m);
      s.mask = m;
      c.zIndex = o.front ? 90000 : o.baseY;
      L.world.addChild(c);
      this.occluders.push(c);
    }

    this.obstacles = OBSTACLES.slice();
    this.obstacles.push({ name: 'karcer', type: 'rect', ...SOLITARY.collider, blocksSight: true });

    if (/[?&]debug=1/.test(location.search)) this._debugDraw();
  }

  _building(tex, x, y, h) {
    const s = new PIXI.Sprite(tex);
    s.anchor.set(0.5, 1);
    const sc = h / tex.height;
    s.scale.set(sc);
    s.x = x; s.y = y; s.zIndex = y;
    s.baseScale = sc;
    this.game.layers.world.addChild(s);
    return s;
  }

  inside(x, y) { return pointInPoly(x, y, WALK_POLY); }

  hitsObstacle(x, y, r) {
    for (const o of this.obstacles) {
      if (o.type === 'ellipse') {
        const dx = (x - o.x) / (o.rx + r), dy = (y - o.y) / (o.ry + r * 0.5);
        if (dx * dx + dy * dy < 1) return o;
      } else if (x > o.x0 - r && x < o.x1 + r && y > o.y0 - r * 0.5 && y < o.y1 + r * 0.5) return o;
    }
    return null;
  }

  canStand(x, y, r) { return this.inside(x, y) && !this.hitsObstacle(x, y, r); }

  // Czy linia wzroku z (ax,ay) do (bx,by) jest zasłonięta (stóg, taczka, karcer)?
  sightBlocked(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    const n = Math.ceil(d / 10);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      for (const o of this.obstacles) {
        if (!o.blocksSight) continue;
        if (o.type === 'ellipse') {
          const dx = (x - o.x) / o.rx, dy = (y - o.y) / (o.ry * 1.6);
          if (dx * dx + dy * dy < 1) return true;
        } else if (x > o.x0 && x < o.x1 && y > o.y0 - 10 && y < o.y1) return true;
      }
    }
    return false;
  }

  randomPoint(minY = 470) {
    for (let i = 0; i < 200; i++) {
      const x = 60 + Math.random() * 1480, y = minY + Math.random() * (880 - minY);
      if (this.canStand(x, y, 20)) return { x, y };
    }
    return { x: 800, y: 650 };
  }

  shakeSolitary(amount) {
    const s = this.solitary;
    s.x = this.solitaryBase.x + (Math.random() - 0.5) * amount;
    s.rotation = (Math.random() - 0.5) * amount * 0.004;
    if (amount <= 0) { s.x = this.solitaryBase.x; s.rotation = 0; }
  }

  _debugDraw() {
    const g = new PIXI.Graphics();
    g.zIndex = 99999;
    g.lineStyle(3, 0x00ff00).drawPolygon(WALK_POLY.flat());
    for (const o of this.obstacles) {
      g.lineStyle(3, o.blocksSight ? 0xff0000 : 0xffaa00);
      if (o.type === 'ellipse') g.drawEllipse(o.x, o.y, o.rx, o.ry);
      else g.drawRect(o.x0, o.y0, o.x1 - o.x0, o.y1 - o.y0);
    }
    for (const o of OCCLUDERS) g.lineStyle(2, 0x00ffff).drawPolygon(o.poly.flat());
    this.game.layers.world.addChild(g);
  }
}

export { depthScale };
