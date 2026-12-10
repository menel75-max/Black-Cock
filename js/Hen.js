// Kura (brązowa lub biała): wychodzi z kurnika, idzie do wolnego gniazda, siada i czeka na koguta.
import { Entity } from './Entity.js';
import { SIZES, TUNING, COOP, HEN_TYPES } from './config.js';

const PIXI = window.PIXI;

function pickType() {
  const keys = Object.keys(HEN_TYPES);
  let r = Math.random() * keys.reduce((s, k) => s + (HEN_TYPES[k].chance ?? 1), 0);
  for (const k of keys) { r -= HEN_TYPES[k].chance ?? 1; if (r <= 0) return k; }
  return keys[0];
}

export class Hen extends Entity {
  constructor(game, nest, type = pickType()) {
    super(game, game.assets.textures.hen, SIZES.hen, {
      radius: 14, hopAmp: 6, hopFreq: 3.4, tiltAmp: 0.14, squash: 0.1, shadowW: 0.5,
    });
    this.type = type;
    this.def = HEN_TYPES[type];
    this.useFrames(game.assets.frameSet(this.def.anim, 'hen', SIZES.hen));
    this.sitTex = game.assets.sitTexture(this.def.sit);
    this.nest = nest;
    nest.reserve(this);
    this.x = COOP.door.x + (Math.random() - 0.5) * 10;
    this.y = COOP.door.y;
    this.state = 'exit';      // exit | nest | mating | celebrate | leave
    this.timer = 0;
    this.waitMax = TUNING.henWaitOnNest;
    this.speedMul = 0.85 + Math.random() * 0.3;
    this.clT = 1 + Math.random() * 3;
    this.peckT = 2 + Math.random() * 3;  // do następnego dziobania
    this.pecking = 0;
    this.excitedT = 0;
    this.curiousT = 0;   // patrzy zaciekawiona na piejącego koguta
    this.boostT = 0;

    this.bubble = new PIXI.Text('♥', {
      fontFamily: 'Arial Black, sans-serif', fontSize: 30, fill: 0xff4f86, stroke: 0x000000, strokeThickness: 5,
    });
    this.bubble.anchor.set(0.5, 1);
    this.bubble.visible = false;
    this.overhead.addChild(this.bubble);

    this.ring = new PIXI.Graphics();
    this.ring.visible = false;
    game.world.groundFx.addChild(this.ring);
  }

  frameKey() {
    if (this.state === 'nest' || this.state === 'mating') return null;
    if (this.panicT > 0) return 'panic';
    if (this.state === 'celebrate') return 'happy';
    if (this.excitedT > 0 || this.curiousT > 0) return 'curious';
    const f = this.game.farmer;
    if (f && f.state === 'chase' && this.distTo(f) < 170) return 'panic';
    if (this.pecking > 0) return 'peck';
    return this.speed > 5 ? this.dir : 'side';
  }

  update(dt) {
    const g = this.game;
    this.timer += dt;
    this.clT -= dt;
    if (this.excitedT > 0) this.excitedT -= dt;
    if (this.curiousT > 0) this.curiousT -= dt;
    if (this.panicT > 0) this.panicT -= dt;
    if (this.state === 'grabbed') { this.ring.visible = false; return; } // w pysku lisa
    if (this.boostT > 0) this.boostT -= dt;
    if (this.clT <= 0) {
      this.clT = 3 + Math.random() * 5;
      if (this.state === 'exit' || this.state === 'nest') g.sound.play('henCalm');
    }
    let anim = {};
    const hopping = this.excitedT > 0 ? { speed: 0, override: (hop, sx, sy, rot) => ({ hop: Math.abs(Math.sin(this.excitedT * 14)) * 12, rot: Math.sin(this.excitedT * 20) * 0.12 }) } : null;

    switch (this.state) {
      case 'exit': {
        if (this.pecking > 0) {
          this.pecking -= dt; this.vx = this.vy = 0;
          anim = { speed: 0, override: (hop, sx, sy, rot) => ({ rot: Math.abs(Math.sin(this.pecking * 9)) * 0.12, sy: sy - Math.abs(Math.sin(this.pecking * 9)) * 0.05 }) };
          if (Math.random() < dt * 3) g.fx.grain(this.x + this.facing * 18, this.y - 4, this.facing);
          break;
        }
        if (this.excitedT > 0) { this.vx = this.vy = 0; anim = hopping; break; }
        this.peckT -= dt;
        if (this.peckT <= 0 && this.boostT <= 0) { this.peckT = 3 + Math.random() * 4; this.pecking = 0.8 + Math.random() * 0.8; break; }
        const sp = TUNING.henSpeed * this.speedMul * (this.boostT > 0 ? 1.8 : 1);
        const arrived = this.steerTo(this.nest.x, this.nest.y, sp, dt, 8);
        if ((this.stuck || 0) > 2.5) { this.x = this.nest.x; this.y = this.nest.y; }
        if (arrived || (this.stuck || 0) > 2.5) this.sitDown();
        break;
      }
      case 'nest': {
        const left = this.waitMax - this.timer;
        this.bubble.visible = true;
        const urgency = left < 7 ? 14 : 4;
        this.bubble.scale.set(1 + Math.sin(g.time * urgency) * 0.12);
        this.bubble.alpha = left < 7 ? 0.6 + 0.4 * Math.abs(Math.sin(g.time * urgency)) : 1;
        this.bubble.style.fill = left < 7 ? 0xff9a3c : 0xff4f86;
        this.vx = this.vy = 0;
        anim = this.excitedT > 0 ? { speed: 0, override: (hop, sx, sy, rot) => ({ sy: sy + Math.sin(this.excitedT * 30) * 0.08, rot: Math.sin(this.excitedT * 16) * 0.08 }) } : { speed: 0 };
        if (left <= 0) {
          g.sound.play('henExcited');
          g.ui.toast('Kura się obraziła!', 'warn');
          g.stats.missed++;
          this.leave();
        }
        break;
      }
      case 'mating': {
        this.bubble.visible = false;
        this.vx = this.vy = 0;
        const t = g.time;
        anim = { speed: 0, override: () => ({ hop: 0, sx: 1.05 + Math.sin(t * 22) * 0.05, sy: 0.92 - Math.sin(t * 22) * 0.05, rot: Math.sin(t * 11) * 0.06 }) };
        break;
      }
      case 'celebrate': {
        // kura zrywa się z gniazda i trzepocze skrzydłami
        this.vx = this.vy = 0;
        anim = { speed: 0, override: () => ({ hop: Math.abs(Math.sin(this.timer * 12)) * 16, rot: Math.sin(this.timer * 18) * 0.1 }) };
        if (Math.random() < dt * 6) g.fx.feathers(this.x, this.y - 40, 1, this.def.feathers === 'brown');
        if (this.timer > 1.1) this.leave();
        break;
      }
      case 'leave': {
        if (this.excitedT > 0) { this.vx = this.vy = 0; anim = hopping; break; }
        const arrived = this.steerTo(COOP.door.x, COOP.door.y, TUNING.henSpeed * (this.panicT > 0 ? 2.2 : 1.3), dt, 10);
        if (arrived || this.timer > 14) { this.remove(); return; }
        break;
      }
    }
    // zaciekawiona kura odwraca się w stronę piejącego koguta
    if (this.curiousT > 0 && this.speed < 5 && this.state !== 'nest' && this.state !== 'mating') anim = { ...anim, face: this.lookX >= this.x ? 1 : -1 };
    this.animate(dt, anim);
    this.ring.visible = false;
  }

  showRing(active) {
    const r = this.ring;
    r.clear();
    r.visible = true;
    const pulse = 1 + Math.sin(this.game.time * 8) * 0.08;
    r.lineStyle(4, active ? 0xffe14a : 0xffffff, 0.9);
    r.drawEllipse(this.x, this.y, 46 * pulse, 18 * pulse);
  }

  sitDown() {
    this.state = 'nest';
    this.timer = 0;
    this.x = this.nest.x; this.y = this.nest.y;
    this.nest.occupy(this);
    this.setTexture(this.sitTex, this.def.sit.startsWith('@') ? SIZES.henNest * 1.06 : SIZES.henNest);
    this.squashKick = 1;
    this.facing = this.x < 800 ? 1 : -1;
    this.game.fx.dust(this.x, this.y, 4);
    this.game.sound.play('henCalm');
  }

  get available() { return this.state === 'nest'; }

  startMating() { this.state = 'mating'; this.timer = 0; }

  cancelMating() {
    this.state = 'nest';
    this.timer = Math.min(this.timer, this.waitMax - 5);
  }

  finishMating() {
    this.state = 'celebrate';
    this.timer = 0;
    this.bubble.visible = false;
    this.nest.layEggs(this);
    this.squashKick = 1;
    this.game.sound.play('henExcited');
  }

  // reakcja na KUKURYKU!
  attract(px, py) {
    this.excitedT = 0.9 + Math.random() * 0.4;
    this.curiousT = 2.6 + Math.random() * 0.8;
    this.lookX = px;
    this.squashKick = 1;
    if (this.state === 'nest') { this.timer = 0; return; }
    if (this.state === 'exit') {
      // zmień cel na wolne gniazdo najbliżej koguta
      const best = this.game.nests.filter((n) => n.free || n.hen === this)
        .sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py))[0];
      if (best && best !== this.nest) { this.nest.release(this); this.nest = best; best.reserve(this); }
      this.boostT = 5; this.pecking = 0;
    }
  }

  // lis porwał kurę z gniazda – rysuje ją lis, sama kura jest ukryta
  grabbedByFox() {
    this.state = 'grabbed';
    this.nest.release(this);
    this.bubble.visible = false;
    this.root.visible = false;
  }

  // lis upuścił kurę – ucieka z krzykiem do kurnika
  releasedByFox(x, y) {
    if (this.game.world.canStand(x, y, this.radius)) { this.x = x; this.y = y; }
    this.root.visible = true;
    this.state = 'leave';
    this.timer = 0;
    this.panicT = 2.2;
    this.excitedT = 0.6;
    this.frameMode = '_';
    this.squashKick = 1;
    this.game.sound.play('henExcited');
  }

  leave() {
    this.state = 'leave';
    this.timer = 0;
    this.bubble.visible = false;
    this.shake = 0;
    this.nest.release(this);
    this.frameMode = '_';   // wymuś odświeżenie klatki
    this.squashKick = 1;
  }

  remove() {
    this.nest.release(this);
    this.ring.destroy();
    this.destroy();
  }
}
