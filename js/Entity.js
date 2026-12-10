// Bazowa klasa obiektu na wybiegu + proceduralna animacja (bieg, squash & stretch, tilt, flip).
import { depthScale } from './config.js';

const PIXI = window.PIXI;

export class Entity {
  constructor(game, texture, height, opts = {}) {
    this.game = game;
    this.world = game.world;
    this.root = new PIXI.Container();
    this.shadow = new PIXI.Graphics();
    this.shadow.beginFill(0x000000, 0.28).drawEllipse(0, 0, 1, 0.38).endFill();
    this.body = new PIXI.Container();
    this.sprite = new PIXI.Sprite(texture);
    this.sprite.anchor.set(0.5, 1);
    this.body.addChild(this.sprite);
    this.overhead = new PIXI.Container(); // ikonki nad głową (nie odbijane lustrzanie)
    this.root.addChild(this.shadow, this.body, this.overhead);
    game.layers.world.addChild(this.root);

    this.x = 0; this.y = 0;
    this.vx = 0; this.vy = 0;
    this.z = 0;                       // podniesienie nad ziemię (niesienie, skok)
    this.height = height;
    this.radius = opts.radius ?? 18;
    this.natFacing = opts.natFacing ?? 1; // w którą stronę "patrzy" grafika (1 = w prawo)
    this.facing = 1;
    this.flip = 1;
    this.phase = Math.random() * 6;
    this.hopAmp = opts.hopAmp ?? 8;
    this.hopFreq = opts.hopFreq ?? 2.2; // kroki na 100px
    this.tiltAmp = opts.tiltAmp ?? 0.12;
    this.squash = opts.squash ?? 0.12;
    this.shadowW = opts.shadowW ?? 0.45;
    this.zOffset = 0;
    this.extraRot = 0;
    this.shake = 0;
    this.squashKick = 0;
    this.lastHopSin = 0;
    this.onStep = null;               // callback przy kontakcie z ziemią (kurz, tupot)
    this.time = Math.random() * 10;
    this.alive = true;
    this.setTexture(texture, height);
  }

  setTexture(texture, height = this.height) {
    this.sprite.texture = texture;
    this.height = height;
    this.baseScale = height / texture.height;
    this.texW = texture.width * this.baseScale;
  }

  get speed() { return Math.hypot(this.vx, this.vy); }

  // Ruch z kolizjami i prostym omijaniem przeszkód.
  moveBy(dx, dy) {
    const nx = this.x + dx, ny = this.y + dy;
    const w = this.world;
    if (w.canStand(nx, ny, this.radius)) { this.x = nx; this.y = ny; return true; }
    if (dx && w.canStand(nx, this.y, this.radius)) { this.x = nx; return true; }
    if (dy && w.canStand(this.x, ny, this.radius)) { this.y = ny; return true; }
    return false;
  }

  // Idź w stronę punktu; zwraca true po dotarciu.
  steerTo(tx, ty, speed, dt, arrive = 6) {
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < arrive) { this.vx = this.vy = 0; return true; }
    let ax = dx / d, ay = dy / d;
    if (this.detourT > 0) {
      this.detourT -= dt;
      const a = Math.atan2(ay, ax) + this.detourSign * 1.2;
      ax = Math.cos(a); ay = Math.sin(a);
    }
    const step = Math.min(d, speed * dt);
    const ox = this.x, oy = this.y;
    this.moveBy(ax * step, ay * step);
    // mało postępu w stronę celu = przeszkoda → objazd
    const moved = Math.hypot(this.x - ox, this.y - oy);
    const progress = ((this.x - ox) * dx + (this.y - oy) * dy) / d;
    if (this.detourT > 0) {
      if (moved < step * 0.3) { this.detourSign = -this.detourSign; this.detourT = 0.6; }
    } else if (progress < step * 0.45) {
      const base = Math.atan2(dy, dx);
      const free = (sg) => {
        const a = base + sg * 1.2;
        return this.world.canStand(this.x + Math.cos(a) * 30, this.y + Math.sin(a) * 30, this.radius);
      };
      const l = free(-1), r = free(1);
      this.detourSign = l && !r ? -1 : r && !l ? 1 : (this.detourSign || (Math.random() < 0.5 ? 1 : -1));
      this.detourT = 0.5 + Math.random() * 0.4;
    }
    this.stuck = moved < step * 0.3 ? (this.stuck || 0) + dt : 0;
    // brak postępu w stronę celu (np. krążenie wzdłuż przeszkody bez wyjścia) też liczy się jako utknięcie
    const tk = Math.round(tx / 40) + ',' + Math.round(ty / 40);
    if (this._progKey !== tk) { this._progKey = tk; this._progBest = d; this._progT = 0; }
    else if (d < this._progBest - 25) { this._progBest = d; this._progT = 0; }
    else if ((this._progT += dt) > 3) this.stuck = Math.max(this.stuck, 3);
    this.vx = ax * speed; this.vy = ay * speed;
    return false;
  }

  // Proceduralna animacja – wywoływana co klatkę.
  animate(dt, opts = {}) {
    this.time += dt;
    const sp = opts.speed ?? this.speed;
    const moving = sp > 5;
    if (this.frameSets) this._updateFrames(sp);
    if (Math.abs(this.vx) > 4 && this.dir !== 'front' && this.dir !== 'back') this.facing = this.vx > 0 ? 1 : -1;
    if (opts.face) this.facing = opts.face;

    // płynne odwracanie (krótkie "ściśnięcie" przy obrocie)
    const targetFlip = this.facing * this.natFacing;
    this.flip += (targetFlip - this.flip) * Math.min(1, dt * 16);

    let hop = 0, sx = 1, sy = 1, rot = 0;
    if (moving) {
      this.phase += dt * sp / 100 * this.hopFreq * Math.PI;
      const s = Math.abs(Math.sin(this.phase));
      hop = s * this.hopAmp * Math.min(1, sp / 150 + 0.4);
      // squash przy ziemi, stretch w powietrzu
      const g = 1 - s;
      sy = 1 - this.squash * g * g + this.squash * 0.5 * s;
      sx = 1 + this.squash * g * g * 0.9 - this.squash * 0.3 * s;
      rot = Math.sin(this.phase) * this.tiltAmp + this.facing * Math.min(0.12, sp / 2000);
      if (this.lastHopSin > 0.15 && s <= 0.15) { this.frameIdx = (this.frameIdx || 0) + 1; if (this.onStep) this.onStep(); }
      this.lastHopSin = s;
    } else {
      // oddech
      const b = Math.sin(this.time * 3.2);
      sy = 1 + b * 0.025; sx = 1 - b * 0.015;
      rot = Math.sin(this.time * 1.3) * 0.02;
      this.lastHopSin = 0;
    }
    if (this.squashKick > 0) {
      this.squashKick = Math.max(0, this.squashKick - dt * 4);
      const k = Math.sin(this.squashKick * Math.PI * 3) * this.squashKick * 0.25;
      sy -= k; sx += k;
    }
    if (opts.override) ({ hop, sx, sy, rot } = { hop, sx, sy, rot, ...opts.override(hop, sx, sy, rot) });

    const ds = depthScale(this.y);
    const sc = this.baseScale * ds;
    this.sprite.scale.set(sc * sx * this.flip, sc * sy);
    this.sprite.rotation = rot + this.extraRot;
    const sh = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    this.body.x = sh;
    this.body.y = -hop - this.z - this.zOffset;
    this.overhead.y = -(this.height * ds) - hop - this.z - this.zOffset - 12;

    // cień
    const sw = this.texW * ds * this.shadowW * (1 - Math.min(0.5, (hop + this.z) / 120));
    this.shadow.scale.set(sw, sw);
    this.shadow.alpha = 1 - Math.min(0.6, (hop + this.z) / 150);

    this.root.x = this.x; this.root.y = this.y;
    this.root.zIndex = this.y + (this.zSort || 0);
  }

  // ---- klatki animacji kierunkowej
  useFrames(sets) { this.frameSets = sets; this.dir = 'side'; this.frameIdx = 0; this.frameMode = null; }

  // kierunek z histerezą: side | front | back
  _updateDir(sp) {
    if (sp < 5) return;
    const ax = Math.abs(this.vx), ay = Math.abs(this.vy);
    if (this.dir === 'side') { if (ay > ax * 1.5) this.dir = this.vy > 0 ? 'front' : 'back'; }
    else if (ax > ay * 1.1) this.dir = 'side';
    else this.dir = this.vy > 0 ? 'front' : 'back';
  }

  // podklasa może nadpisać: zwraca nazwę trybu z frameSets
  frameKey() { return this.dir; }

  _updateFrames(sp) {
    this._updateDir(sp);
    const key = this.frameKey();
    if (key == null) { this.frameMode = null; return; } // tekstura ustawiana ręcznie
    const list = this.frameSets[key] || this.frameSets.side;
    if (key !== this.frameMode) { this.frameMode = key; this.frameIdx = 0; }
    const f = list[(this.frameIdx || 0) % list.length];
    if (this.sprite.texture !== f.tex || this.height !== f.h) this.setTexture(f.tex, f.h);
  }

  distTo(o) { return Math.hypot(o.x - this.x, o.y - this.y); }

  destroy() {
    this.alive = false;
    this.root.destroy({ children: true });
  }
}
