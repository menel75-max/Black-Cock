// Czarny kogut – sterowany przez gracza.
import { Entity } from './Entity.js';
import { SIZES, TUNING, PLAYER_START, ANIM, depthScale } from './config.js';

export class Player extends Entity {
  constructor(game) {
    super(game, game.assets.textures.rooster, SIZES.rooster, {
      radius: 20, hopAmp: 12, hopFreq: 2.6, tiltAmp: 0.16, squash: 0.16, shadowW: 0.42,
    });
    this.useFrames(game.assets.frameSet(ANIM.rooster, 'rooster', SIZES.rooster));
    this.x = PLAYER_START.x; this.y = PLAYER_START.y;
    this.state = 'free';      // free | action | caught | jail
    this.target = null;       // kura w trakcie akcji
    this.actionT = 0;
    this.invuln = 0;
    this.dustT = 0;
    this.onStep = () => {
      if (this.speed > 60) this.game.fx.dust(this.x - this.facing * 10, this.y, 1, this.facing);
    };
  }

  frameKey() {
    if (this.state === 'action' || this.state === 'caught') return 'panic';
    if (this.crowT > 0) return 'crow';
    if (this.jump) {
      const k = this.jump.t / this.jump.dur;
      if (k < 0.16 || k > 0.86) return 'jump';
      return this.jump.up ? 'flyBack' : 'fly';
    }
    return this.dir;
  }

  update(dt, input) {
    const g = this.game;
    if (this.invuln > 0) {
      this.invuln -= dt;
      this.root.alpha = this.invuln > 0 ? (Math.floor(this.invuln * 12) % 2 ? 0.35 : 1) : 1;
    }

    if (this.state === 'free' && this.crowT > 0) {
      // pianie: wyprężenie, trzęsienie, nutki
      this.crowT -= dt;
      this.vx = this.vy = 0;
      const t = TUNING.crowFreeze - this.crowT;
      this.animate(dt, { speed: 0, override: () => ({ hop: Math.sin(Math.min(1, t * 4) * Math.PI) * 14, sx: 0.92 + Math.sin(t * 40) * 0.03, sy: 1.12 + Math.sin(t * 40) * 0.04, rot: Math.sin(t * 30) * 0.06 }) });
      if (Math.random() < dt * 10) g.fx.notes(this.x + (Math.random() - 0.5) * 40, this.y - 110, 1);
      return;
    }

    if (this.state === 'free' && this.jump) {
      // skok: lot po łuku nad przeszkodą
      const J = this.jump;
      J.t += dt;
      const k = Math.min(1, J.t / J.dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // wolniej przy odbiciu i lądowaniu
      this.x = J.x0 + (J.x1 - J.x0) * e;
      this.y = J.y0 + (J.y1 - J.y0) * e;
      this.z = Math.sin(k * Math.PI) * J.h;
      this.vx = (J.x1 - J.x0) / J.dur; this.vy = (J.y1 - J.y0) / J.dur;
      if (Math.abs(J.x1 - J.x0) > 4) this.facing = J.x1 > J.x0 ? 1 : -1;
      this.animate(dt, { speed: 0, face: this.facing, override: () => ({ hop: 0, sx: 1 - Math.sin(k * Math.PI) * 0.05, sy: 1 + Math.sin(k * Math.PI) * 0.06, rot: (k - 0.5) * 0.35 * this.facing * (J.up ? 0.3 : 1) }) });
      if (Math.random() < dt * 8) g.fx.feathers(this.x, this.y - this.z - 50, 1);
      if (k >= 1) {
        this.jump = null; this.z = 0; this.squashKick = 1;
        g.fx.dust(this.x, this.y, 5);
        g.sound.play('step', { vol: 0.5 });
      }
      return;
    }

    if (this.state === 'free') {
      const m = input.move;
      const sp = TUNING.playerSpeed;
      this.vx = m.x * sp; this.vy = m.y * sp * 0.85; // lekko wolniej w głąb (perspektywa)
      if (this.vx || this.vy) this.moveBy(this.vx * dt, this.vy * dt);
      this.zOffset = 0; this.extraRot = 0; this.zSort = 0;
      this.animate(dt);
      return;
    }

    if (this.state === 'action') {
      const hen = this.target;
      this.actionT += dt;
      // kogut "wskakuje" na kurę: szybkie podskoki, kołysanie, pióra, serduszka
      this.x += (hen.x - this.x) * Math.min(1, dt * 12);
      this.y += (hen.y + 2 - this.y) * Math.min(1, dt * 12);
      const ds = depthScale(this.y);
      const t = this.actionT;
      const fast = Math.abs(Math.sin(t * 22));
      this.zOffset = SIZES.henNest * ds * 0.45 + fast * 10;
      this.zSort = 1;
      this.vx = this.vy = 0;
      this.animate(dt, {
        face: hen.facing,
        override: () => ({ hop: 0, sx: 1 + (1 - fast) * 0.12, sy: 1 - (1 - fast) * 0.14 + fast * 0.05, rot: Math.sin(t * 22) * 0.18 }),
      });
      return;
    }

    if (this.state === 'caught') {
      // niesiony przez gospodarza – trzepocze się
      const f = this.carrier;
      const ds = depthScale(f.y);
      this.x = f.x + f.facing * 38 * ds;
      this.y = f.y + 1;
      this.zOffset = SIZES.farmer * ds * 0.55;
      this.zSort = 2;
      this.vx = this.vy = 0;
      const t = g.time;
      this.animate(dt, {
        face: -f.facing,
        override: () => ({ hop: Math.abs(Math.sin(t * 18)) * 6, sx: 1, sy: 1, rot: 0.6 * f.facing + Math.sin(t * 25) * 0.35 }),
      });
      if (Math.random() < dt * 6) g.fx.feathers(this.x, this.y - this.zOffset - 30, 1);
      return;
    }

    if (this.state === 'jail') {
      this.root.visible = false;
    }
  }

  // skok w kierunku ruchu (albo patrzenia), nad niskimi przeszkodami
  startJump(mx, my) {
    let dx = mx, dy = my;
    if (Math.hypot(dx, dy) < 0.2) {
      dx = this.dir === 'side' ? this.facing : 0;
      dy = this.dir === 'front' ? 1 : this.dir === 'back' ? -1 : 0;
    }
    const L = this.world.jumpLanding(this.x, this.y, dx, dy, TUNING.jumpDist, this.radius);
    const up = (L.y - this.y) < -Math.abs(L.x - this.x) * 0.9;
    this.jump = { t: 0, dur: TUNING.jumpTime, x0: this.x, y0: this.y, x1: L.x, y1: L.y, h: TUNING.jumpHeight, up };
    this.squashKick = 1;
    this.game.fx.dust(this.x, this.y, 5);
  }

  get airborne() { return !!this.jump; }

  startCrow() { this.crowT = TUNING.crowFreeze; this.squashKick = 1; }

  startAction(hen) {
    this.jump = null; this.z = 0;
    this.state = 'action';
    this.target = hen;
    this.actionT = 0;
  }

  endAction() {
    this.state = 'free';
    this.target = null;
    this.zOffset = 0; this.zSort = 0;
    // odskok z kury
    this.squashKick = 1;
    const dir = Math.random() < 0.5 ? -1 : 1;
    for (let i = 0; i < 10; i++) this.moveBy(dir * 4, 2);
  }

  release(x, y) {
    this.state = 'free';
    this.root.visible = true;
    this.x = x; this.y = y;
    this.invuln = 2.5;
    this.zOffset = 0; this.zSort = 0;
    this.squashKick = 1;
  }
}
