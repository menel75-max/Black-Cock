// Kurczaczek: biega chwilę po wybiegu, daje punkty, potem wraca do kurnika.
import { Entity } from './Entity.js';
import { SIZES, TUNING, COOP } from './config.js';

export class Chick extends Entity {
  constructor(game, x, y) {
    super(game, game.assets.textures.chick, SIZES.chick, {
      radius: 8, hopAmp: 7, hopFreq: 5, tiltAmp: 0.2, squash: 0.18, shadowW: 0.5,
    });
    this.x = x; this.y = y;
    this.life = TUNING.chickLife * (0.8 + Math.random() * 0.4);
    this.target = null;
    this.retarget = 0;
    this.caught = false;
    this.z = 30; this.vz = 120; // wyskok z jajka
    this.squashKick = 1;
    this.peepT = Math.random() * 2;
  }

  update(dt) {
    const g = this.game;
    this.life -= dt;
    this.peepT -= dt;
    if (this.peepT <= 0) { this.peepT = 1.5 + Math.random() * 2.5; g.sound.play('peep', { minGap: 0.15 }); }

    // wyskok z jajka
    if (this.z > 0 || this.vz > 0) {
      this.vz -= 600 * dt; this.z = Math.max(0, this.z + this.vz * dt);
      if (this.z === 0) this.vz = 0;
    }

    if (this.life > 0) {
      this.retarget -= dt;
      if (!this.target || this.retarget <= 0) {
        const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 140;
        this.target = { x: this.x + Math.cos(a) * d, y: this.y + Math.sin(a) * d * 0.6 };
        this.retarget = 0.6 + Math.random() * 1.2;
      }
      // uciekaj przed gospodarzem, ciekawsko podbiegaj do koguta
      let tx = this.target.x, ty = this.target.y;
      const f = g.farmer;
      if (f.onField && this.distTo(f) < 140) { tx = this.x + (this.x - f.x); ty = this.y + (this.y - f.y); }
      if (this.steerTo(tx, ty, 150, dt, 6)) this.retarget = 0;
    } else {
      // powrót do kurnika
      const arrived = this.steerTo(COOP.door.x, COOP.door.y, 170, dt, 10);
      if (arrived || this.life < -8) { this.destroy(); return; }
    }

    // bonus za dotknięcie przez koguta
    const p = g.player;
    if (!this.caught && p.state === 'free' && this.distTo(p) < 34) {
      this.caught = true;
      g.addScore(TUNING.pointsChickCatch, this.x, this.y - 40);
      g.fx.stars(this.x, this.y - 20, 4);
      g.sound.play('peep');
      this.squashKick = 1;
      this.life = Math.min(this.life, 1.5);
    }
    this.animate(dt);
  }
}
