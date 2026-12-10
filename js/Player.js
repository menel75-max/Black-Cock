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
    return this.dir;
  }

  update(dt, input) {
    const g = this.game;
    if (this.invuln > 0) {
      this.invuln -= dt;
      this.root.alpha = this.invuln > 0 ? (Math.floor(this.invuln * 12) % 2 ? 0.35 : 1) : 1;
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

  startAction(hen) {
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
