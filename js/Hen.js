// Kura: wychodzi z kurnika, szuka ustronnego miejsca, zakłada gniazdo i czeka na koguta.
import { Entity } from './Entity.js';
import { SIZES, TUNING, COOP } from './config.js';

const PIXI = window.PIXI;

export class Hen extends Entity {
  constructor(game, spot) {
    super(game, game.assets.textures.hen, SIZES.hen, {
      radius: 14, hopAmp: 6, hopFreq: 3.4, tiltAmp: 0.14, squash: 0.1, shadowW: 0.5,
    });
    this.spot = spot;
    spot.taken = this;
    this.x = COOP.door.x + (Math.random() - 0.5) * 10;
    this.y = COOP.door.y;
    this.state = 'exit';      // exit | nest | mating | hatch | leave
    this.timer = 0;
    this.waitMax = TUNING.henWaitOnNest;
    this.speedMul = 0.85 + Math.random() * 0.3;
    this.clT = 1 + Math.random() * 3;
    this.peck = 0;

    // dymek z serduszkiem nad gniazdem
    this.bubble = new PIXI.Text('♥', {
      fontFamily: 'Arial Black, sans-serif', fontSize: 30, fill: 0xff4f86, stroke: 0x000000, strokeThickness: 5,
    });
    this.bubble.anchor.set(0.5, 1);
    this.bubble.visible = false;
    this.overhead.addChild(this.bubble);

    // pierścień "w zasięgu"
    this.ring = new PIXI.Graphics();
    this.ring.visible = false;
    game.world.groundFx.addChild(this.ring);
  }

  update(dt) {
    const g = this.game;
    this.timer += dt;
    this.clT -= dt;
    if (this.clT <= 0) {
      this.clT = 3 + Math.random() * 5;
      if (this.state !== 'mating') g.sound.play('cluck', { count: 2 + (Math.random() * 3 | 0), pitch: 0.9 + Math.random() * 0.3, minGap: 0.5 });
    }

    switch (this.state) {
      case 'exit': {
        const arrived = this.steerTo(this.spot.x, this.spot.y, TUNING.henSpeed * this.speedMul, dt, 8);
        if ((this.stuck || 0) > 2.5) { this.x = this.spot.x; this.y = this.spot.y; }
        this.animate(dt);
        if (arrived || (this.stuck || 0) > 2.5) this.sitDown();
        break;
      }
      case 'nest': {
        const left = this.waitMax - this.timer;
        this.bubble.visible = true;
        const urgency = left < 7 ? 14 : 4;
        const p = 1 + Math.sin(g.time * urgency) * 0.12;
        this.bubble.scale.set(p);
        this.bubble.alpha = left < 7 ? 0.6 + 0.4 * Math.abs(Math.sin(g.time * urgency)) : 1;
        this.bubble.style.fill = left < 7 ? 0xff9a3c : 0xff4f86;
        this.vx = this.vy = 0;
        this.animate(dt, { speed: 0 });
        if (left <= 0) {
          // obrażona kura wraca do kurnika
          g.sound.play('cluck', { count: 4, pitch: 1.3 });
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
        this.animate(dt, {
          speed: 0,
          override: () => ({ hop: 0, sx: 1.05 + Math.sin(t * 22) * 0.05, sy: 0.92 - Math.sin(t * 22) * 0.05, rot: Math.sin(t * 11) * 0.06 }),
        });
        break;
      }
      case 'hatch': {
        this.shake = this.timer < 0.9 ? 6 : 0;
        this.animate(dt, { speed: 0 });
        if (this.timer > 0.9 && !this.hatched) {
          this.hatched = true;
          g.onHatch(this);
        }
        if (this.timer > 2.4) this.leave();
        break;
      }
      case 'leave': {
        const arrived = this.steerTo(COOP.door.x, COOP.door.y, TUNING.henSpeed * 1.3, dt, 10);
        this.animate(dt);
        if (arrived || this.timer > 14) { this.remove(); }
        break;
      }
    }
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
    this.setTexture(this.game.assets.textures.hen_nest, SIZES.henNest);
    this.squashKick = 1;
    this.facing = this.x < 800 ? 1 : -1;
    this.game.fx.dust(this.x, this.y, 4);
    this.game.sound.play('cluck', { count: 3 });
  }

  get available() { return this.state === 'nest'; }

  startMating() { this.state = 'mating'; this.timer = 0; }

  cancelMating() {
    this.state = 'nest';
    // czas oczekiwania się nie resetuje, ale dajemy chwilę
    this.timer = Math.min(this.timer, this.waitMax - 5);
  }

  finishMating() {
    this.state = 'hatch';
    this.timer = 0;
    this.bubble.visible = false;
  }

  leave() {
    this.state = 'leave';
    this.timer = 0;
    this.bubble.visible = false;
    this.shake = 0;
    if (this.spot.taken === this) this.spot.taken = null;
    this.setTexture(this.game.assets.textures.hen, SIZES.hen);
    this.squashKick = 1;
  }

  remove() {
    if (this.spot.taken === this) this.spot.taken = null;
    this.ring.destroy();
    this.destroy();
  }
}
