// Lis – antagonista. Gdy gospodarza nie ma w obejściu, przeskakuje płot, skrada się do
// kury siedzącej na gnieździe, porywa ją w pysku i ucieka z nią za płot.
// KUKURYKU koguta z bliska przegania lisa (puszcza kurę, jeśli ją niesie).
import { Entity } from './Entity.js';
import { SIZES, TUNING, ANIM, FOX_GATES, LEVEL, depthScale } from './config.js';

const PIXI = window.PIXI;
const rand = (a, b) => a + Math.random() * (b - a);

export class Fox extends Entity {
  constructor(game) {
    super(game, game.assets.textures.fox_walk, SIZES.fox, {
      radius: 18, hopAmp: 4, hopFreq: 2.4, tiltAmp: 0.05, squash: 0.07, shadowW: 0.5,
    });
    this.useFrames(game.assets.frameSet(ANIM.fox, 'fox_walk', SIZES.fox));
    this.mode = 'walk';
    this.state = 'away';      // away | enter | jumpIn | stalk | pounce | grab | escape | jumpOut | exit
    this.timer = 0;
    this.awayFor = LEVEL.foxFirst ?? TUNING.foxFirst;
    this.root.visible = false;
    this.target = null;       // kura, na którą poluje
    this.prey = null;         // kura w pysku
    this.scared = false;

    // kura w pysku – osobny sprite w kontenerze ciała lisa
    this.preySprite = new PIXI.Sprite(PIXI.Texture.EMPTY);
    this.preySprite.anchor.set(0.45, 0.12);
    this.preySprite.visible = false;
    this.body.addChild(this.preySprite);

    this.alert = new PIXI.Text('!!', {
      fontFamily: 'Arial Black, sans-serif', fontSize: 34, fill: 0xffe14a, stroke: 0x000000, strokeThickness: 6,
    });
    this.alert.anchor.set(0.5, 1);
    this.alert.visible = false;
    this.overhead.addChild(this.alert);

    this.onStep = () => {
      if (this.speed > 150) this.game.fx.dust(this.x - this.facing * 20, this.y, 1, this.facing);
    };
  }

  get active() { return this.state !== 'away'; }

  frameKey() { return this.mode; }

  // ------------------------------------------------------------ pomocnicze
  _nestHens() { return this.game.hens.filter((h) => h.state === 'nest'); }

  _gateNear(x, y) {
    return FOX_GATES.slice().sort((a, b) => Math.hypot(a.in.x - x, a.in.y - y) - Math.hypot(b.in.x - x, b.in.y - y))[0];
  }

  // ruch na wprost (poza wybiegiem, bez kolizji)
  _direct(tx, ty, speed, dt) {
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
    if (d < 4) { this.vx = this.vy = 0; return true; }
    const s = Math.min(d, speed * dt);
    this.vx = dx / d * speed; this.vy = dy / d * speed;
    this.x += dx / d * s; this.y += dy / d * s;
    return false;
  }

  _startArc(x1, y1, dur, h, next) {
    this.arc = { x0: this.x, y0: this.y, x1, y1, t: 0, dur, h, next };
    if (Math.abs(x1 - this.x) > 4) this.facing = x1 > this.x ? 1 : -1;
    this.game.fx.dust(this.x, this.y, 4);
  }

  // zwraca postęp 0..1, po zakończeniu przechodzi do arc.next
  _arc(dt) {
    const A = this.arc;
    A.t += dt;
    const k = Math.min(1, A.t / A.dur);
    this.x = A.x0 + (A.x1 - A.x0) * k;
    this.y = A.y0 + (A.y1 - A.y0) * k;
    this.z = Math.sin(k * Math.PI) * A.h;
    this.vx = (A.x1 - A.x0) / A.dur; this.vy = (A.y1 - A.y0) / A.dur;
    this.mode = k < 0.18 || k > 0.85 ? 'land' : 'jump';
    if (k >= 1) {
      this.z = 0; this.arc = null; this.squashKick = 1;
      this.game.fx.dust(this.x, this.y, 5);
      this.state = A.next; this.timer = 0;
      // po skoku na podwórko: chwila przyziemienia na łapach
      if (A.next === 'stalk') { this.state = 'touch'; this.mode = 'touch'; }
    }
    return k;
  }

  // ------------------------------------------------------------ pętla
  update(dt) {
    const g = this.game;
    this.timer += dt;
    let anim = {};

    // gospodarz wraca na podwórko – lis zmyka
    if (g.farmer && g.farmer.onField && ['touch', 'stalk', 'pounce', 'grab', 'escape'].includes(this.state) && !this.scared) this.scare('farmer');

    switch (this.state) {
      case 'away': {
        this.root.visible = false;
        if (!LEVEL.fox) return; // na tym etapie lisa jeszcze nie ma
        const f = g.farmer;
        // przychodzi tylko pod nieobecność gospodarza i gdy jest kura na gnieździe
        if (this.timer > this.awayFor && f && f.state === 'away' && f.awayFor - f.timer > 7 && this._nestHens().length) this.enter();
        return;
      }
      case 'enter': {
        this.mode = 'run';
        if (this._direct(this.gate.edge.x, this.gate.edge.y, TUNING.foxRun, dt)) {
          this.state = 'jumpIn';
          this._startArc(this.gate.in.x, this.gate.in.y, 0.75, 95, 'stalk');
          g.sound.play('whoosh');
        }
        break;
      }
      case 'jumpIn': case 'jumpOut': case 'pounce': {
        const k = this._arc(dt);
        if (this.gate && this.gate.back) this.root.alpha = this.state === 'jumpIn' ? Math.min(1, k * 3) : this.state === 'jumpOut' ? Math.min(1, (1 - k) * 3) : 1;
        if (this.state === 'grab' && this.scared) { this.state = 'escape'; }
        else if (this.state === 'grab') this.grab();
        else if (this.state === 'exit') this.mode = 'run';
        anim = { speed: 0, override: () => ({ hop: 0, rot: (this.arc ? (this.arc.t / this.arc.dur - 0.5) : 0) * 0.4 * this.facing }) };
        break;
      }
      case 'touch': {
        this.mode = 'touch';
        anim = { speed: 0, override: () => ({ hop: 0, rot: 0 }) };
        if (this.scared) { this.state = 'escape'; break; }
        if (this.timer > 0.35) { this.state = 'stalk'; this.timer = 0; }
        break;
      }
      case 'stalk': {
        if (this.scared) { this.state = 'escape'; break; }
        let h = this.target;
        if (!h || !h.alive || h.state !== 'nest') {
          const list = this._nestHens();
          h = this.target = list.sort((a, b) => this.distTo(a) - this.distTo(b))[0] || null;
          if (!h) { this.state = 'escape'; break; } // nie ma kogo porwać
        }
        const d = this.distTo(h);
        const close = d < 230;
        this.mode = close ? 'crawl' : 'walk';
        const sp = close ? TUNING.foxSneak : TUNING.foxWalk;
        const ox = this.x < h.x ? -60 : 60;
        this.steerTo(h.x + ox, h.y + 4, sp, dt, 10);
        if ((d < 90 && Math.abs(this.y - h.y) < 30) || (this.stuck || 0) > 2) {
          this.state = 'pounce';
          this._startArc(h.x + (ox > 0 ? 18 : -18), h.y + 2, 0.35, 34, 'grab');
          this.facing = h.x > this.x ? 1 : -1;
        }
        break;
      }
      case 'grab': {
        this.vx = this.vy = 0;
        this.mode = 'crouch';
        if (this.timer > 0.45) { this.state = 'escape'; this.timer = 0; }
        anim = { speed: 0, override: (hop, sx, sy) => ({ rot: Math.sin(this.timer * 30) * 0.06 }) };
        break;
      }
      case 'escape': {
        if (this.scared && this.prey) this.dropPrey();
        if (!this.gate || this.timer < dt * 1.5) this.gate = this._gateNear(this.x, this.y);
        this.mode = 'run';
        const sp = this.prey ? TUNING.foxRunCarry : TUNING.foxRun;
        const arrived = this.steerTo(this.gate.in.x, this.gate.in.y, sp, dt, 14);
        if (this.prey && Math.random() < dt * 4) g.fx.feathers(this.x + this.facing * 30, this.y - 50, 1, this.prey.def.feathers === 'brown');
        if (this.prey && Math.random() < dt * 0.8) g.sound.play('henExcited');
        if (arrived || (this.stuck || 0) > 2.5) {
          this.state = 'jumpOut';
          this._startArc(this.gate.edge.x, this.gate.edge.y, 0.7, 95, 'exit');
          g.sound.play('whoosh');
        }
        break;
      }
      case 'exit': {
        this.mode = 'run';
        if (this._direct(this.gate.out.x, this.gate.out.y, TUNING.foxRun, dt)) this.finish();
        break;
      }
    }
    if (!this.alive) return;
    this.animate(dt, anim);
    this._updatePrey();
    this.alert.visible = this.scared && this.state !== 'exit';
    if (this.alert.visible) this.alert.scale.set(1 + Math.sin(g.time * 18) * 0.12);
  }

  _updatePrey() {
    const s = this.preySprite;
    if (!this.prey) { s.visible = false; return; }
    const ds = depthScale(this.y);
    const f = Math.sign(this.flip) || 1;
    const t = this.game.time;
    s.visible = true;
    // kura zwisa z pyska (pysk z przodu, ok. połowy wysokości klatki biegu)
    s.x = f * this.texW * ds * 0.33;
    s.y = -this.height * ds * 0.42;
    const sc = (66 / s.texture.height) * ds;
    s.scale.set(-sc * f, sc);
    s.rotation = f * (0.45 + Math.sin(t * 16) * 0.2) + this.sprite.rotation;
  }

  // ------------------------------------------------------------ zdarzenia
  enter() {
    const g = this.game;
    const hens = this._nestHens();
    this.target = hens[Math.floor(Math.random() * hens.length)];
    this.gate = this._gateNear(this.target.x, this.target.y);
    this.x = this.gate.out.x; this.y = this.gate.out.y;
    this.state = 'enter'; this.timer = 0;
    this.scared = false; this.scareAwarded = false;
    this.root.visible = true; this.root.alpha = 1;
    this.alert.visible = false;
    g.sound.play('foxYip');
    g.ui.toast('LIS! Przegoń go – KUKURYKU z bliska!', 'danger');
  }

  grab() {
    const g = this.game;
    const h = this.target;
    if (!h || !h.alive || h.state !== 'nest') { this.state = 'stalk'; return; }
    this.prey = h;
    h.grabbedByFox(this);
    this.preySprite.texture = (h.frameSets.panic && h.frameSets.panic[0].tex) || h.sprite.texture;
    g.fx.feathers(h.x, h.y - 40, 8, h.def.feathers === 'brown');
    g.fx.bigDust(h.x, h.y, 6);
    g.sound.play('henExcited', { queue: true });
    g.ui.toast('Lis porwał kurę! Goń go!', 'danger');
    g.shakeT = 0.25;
  }

  dropPrey() {
    const h = this.prey;
    if (!h) return;
    this.prey = null;
    this.preySprite.visible = false;
    h.releasedByFox(this.x + this.facing * 30, this.y + 6);
    this.game.fx.feathers(h.x, h.y - 40, 6, h.def.feathers === 'brown');
  }

  // przestraszenie (przez koguta lub gospodarza); true = lis faktycznie ucieka
  scare(by) {
    if (['away', 'jumpOut', 'exit'].includes(this.state) || this.scared) return false;
    const g = this.game;
    this.scared = true;
    this.squashKick = 1;
    g.sound.play('foxYip', { queue: true });
    if (['touch', 'stalk', 'grab', 'escape'].includes(this.state)) {
      if (this.prey) this.dropPrey();
      this.state = 'escape'; this.timer = 0;
    }
    if (by === 'rooster' && !this.scareAwarded) {
      this.scareAwarded = true;
      g.stats.foxes = (g.stats.foxes || 0) + 1;
      g.addScore(TUNING.pointsFoxScare, this.x, this.y - 90);
      g.ui.toast('Lis przegoniony!', 'ok');
    }
    return true;
  }

  finish() {
    const g = this.game;
    if (this.prey) {
      g.stats.lost = (g.stats.lost || 0) + 1;
      g.ui.toast('Lis uciekł z kurą! −1 ❤', 'warn');
      if (g.overT <= 0) g.loseLife();
      this.prey.remove();
      this.prey = null;
    }
    this.preySprite.visible = false;
    this.state = 'away'; this.timer = 0;
    this.awayFor = rand(TUNING.foxEvery[0], TUNING.foxEvery[1]) * (LEVEL.foxEveryK ?? 1) * Math.pow(0.95, g.wave - 1);
    this.root.visible = false;
    this.target = null; this.scared = false; this.gate = null;
  }
}
