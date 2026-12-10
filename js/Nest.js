// Gniazdo (losowo rozstawione) oraz jajko, z którego wykluwa się kurczak.
import { Entity } from './Entity.js';
import { SIZES, TUNING, depthScale } from './config.js';
import { Chick } from './Chick.js';

const PIXI = window.PIXI;

export class Nest {
  constructor(game, x, y) {
    this.game = game;
    this.x = x; this.y = y;
    this.state = 'empty';      // empty | occupied | eggs
    this.hen = null;           // kura, która zajęła / idzie do gniazda
    const T = game.assets.textures;
    this.sprite = new PIXI.Sprite(T.nest_empty);
    this.sprite.anchor.set(0.5, 0.82);
    this.sprite.x = x; this.sprite.y = y;
    this.sprite.zIndex = y - 3;
    this._scale(T.nest_empty);
    game.layers.world.addChild(this.sprite);
    this.t = 0;
    this.eggCount = 0;
  }

  _scale(tex) {
    const sc = (SIZES.nest / tex.height) * depthScale(this.y);
    this.sprite.texture = tex;
    this.sprite.scale.set(sc);
    this.baseSc = sc;
  }

  get free() { return this.state === 'empty' && !this.hen; }

  reserve(hen) { this.hen = hen; }
  release(hen) {
    if (this.hen !== hen) return; // gniazdo zajęła już inna kura
    this.hen = null;
    if (this.state === 'occupied') this.state = 'empty';
    this.sprite.visible = true;
  }

  occupy(hen) { this.hen = hen; this.state = 'occupied'; this.sprite.visible = false; }

  // kura wstała po "grzmocie" – w gnieździe zostają zapłodnione jajka
  layEggs(hen) {
    const [a, b] = TUNING.chicksPerHatch;
    this.eggCount = Math.round(a + Math.random() * (b - a));
    this.state = 'eggs';
    this.hen = null;
    this.sprite.visible = true;
    this._scale(this.game.assets.textures.nest_eggs);
    this.t = 0;
  }

  update(dt) {
    if (this.state !== 'eggs') return;
    this.t += dt;
    const d = TUNING.eggHatchDelay;
    // jajka coraz mocniej się trzęsą
    const k = Math.max(0, (this.t - d * 0.4) / (d * 0.6));
    this.sprite.rotation = Math.sin(this.t * (20 + k * 30)) * 0.05 * k;
    this.sprite.scale.set(this.baseSc * (1 + Math.sin(this.t * 25) * 0.03 * k), this.baseSc * (1 - Math.sin(this.t * 25) * 0.03 * k));
    if (this.t > d) this.hatch();
  }

  hatch() {
    const g = this.game;
    for (let i = 0; i < this.eggCount; i++) {
      const a = -Math.PI / 2 + (i - (this.eggCount - 1) / 2) * 0.9 + (Math.random() - 0.5) * 0.3;
      g.eggs.push(new Egg(g, this.x, this.y, a, i * 0.18));
    }
    g.fx.bigDust(this.x, this.y, 5);
    g.sound.play('hatch');
    this.state = 'empty';
    this.sprite.rotation = 0;
    this._scale(g.assets.textures.nest_empty);
  }

  destroy() { this.sprite.destroy(); }
}

// Jajko: wyskakuje z gniazda, trzęsie się, pęka -> kurczak w skorupce -> kurczak.
export class Egg extends Entity {
  constructor(game, x, y, angle, delay) {
    super(game, game.assets.textures.egg, SIZES.egg, { radius: 6, shadowW: 0.6, squash: 0.15 });
    this.x = x; this.y = y + 1;
    // lot łukiem w bok od gniazda
    const dist = 38 + Math.random() * 22;
    this.tx = x + Math.cos(angle) * dist * 1.6;
    this.ty = y + Math.abs(Math.sin(angle)) * dist * 0.35 + 8;
    if (!this.world.canStand(this.tx, this.ty, 6)) { this.tx = x + (Math.random() - 0.5) * 30; this.ty = y + 10; }
    this.sx0 = x; this.sy0 = y;
    this.delay = delay;
    this.t = 0;
    this.state = 'fly';
    this.root.visible = false;
  }

  update(dt) {
    const g = this.game;
    this.t += dt;
    if (this.delay > 0) { this.delay -= dt; this.t = 0; return; }
    this.root.visible = true;
    let anim = { speed: 0 };
    if (this.state === 'fly') {
      const k = Math.min(1, this.t / 0.45);
      this.x = this.sx0 + (this.tx - this.sx0) * k;
      this.y = this.sy0 + (this.ty - this.sy0) * k;
      this.z = Math.sin(k * Math.PI) * 45;
      this.extraRot = k * Math.PI * 2;
      if (k >= 1) { this.state = 'wobble'; this.t = 0; this.z = 0; this.extraRot = 0; this.squashKick = 1; g.sound.play('peep', { minGap: 0.05 }); }
    } else if (this.state === 'wobble') {
      const w = 6 + this.t * 20;
      this.extraRot = Math.sin(this.t * w) * 0.25 * Math.min(1, this.t * 2);
      if (this.t > 0.9) {
        this.state = 'cracked'; this.t = 0; this.extraRot = 0;
        this.setTexture(g.assets.textures.chick_egg, SIZES.chickEgg);
        this.squashKick = 1;
        g.fx.shells(this.x, this.y - 15);
        g.sound.play('peep');
      }
    } else if (this.state === 'cracked') {
      anim = { speed: 0, override: (hop, sx, sy, rot) => ({ hop: Math.abs(Math.sin(this.t * 10)) * 4, rot: Math.sin(this.t * 14) * 0.12 }) };
      if (this.t > 0.85) {
        g.fx.shells(this.x, this.y - 20);
        g.chicks.push(new Chick(g, this.x, this.y));
        g.stats.chicks++;
        g.addScore(TUNING.pointsPerChick, this.x, this.y - 60);
        this.destroy();
        return;
      }
    }
    this.animate(dt, anim);
  }
}
