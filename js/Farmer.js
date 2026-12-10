// Gospodarz: obchód wybiegu, sypanie ziarna, stożek wzroku, pościg, karcer.
import { Entity } from './Entity.js';
import { SIZES, TUNING, FARMER_GATE, FARMER_WAYPOINTS, SOLITARY, ANIM, LEVEL, depthScale } from './config.js';

const PIXI = window.PIXI;
const DEG = Math.PI / 180;
const CONE_Y = 0.6; // spłaszczenie stożka (perspektywa)

function bubbleIcon(text, fill, bg) {
  const c = new PIXI.Container();
  const t = new PIXI.Text(text, {
    fontFamily: 'Arial Black, Impact, sans-serif', fontSize: 40, fontWeight: '900',
    fill, stroke: 0x000000, strokeThickness: 6,
  });
  t.anchor.set(0.5);
  const g = new PIXI.Graphics();
  const w = Math.max(54, t.width + 22), h = 58;
  g.lineStyle(4, 0x000000).beginFill(bg).drawRoundedRect(-w / 2, -h / 2, w, h, 26).endFill();
  g.beginFill(bg).lineStyle(4, 0x000000).moveTo(-8, h / 2 - 2).lineTo(0, h / 2 + 14).lineTo(10, h / 2 - 2).endFill();
  c.addChild(g, t);
  c.pivot.y = h / 2 + 14;
  return c;
}

export class Farmer extends Entity {
  constructor(game) {
    super(game, game.assets.textures.farmer, SIZES.farmer, {
      radius: 22, hopAmp: 6, hopFreq: 1.8, tiltAmp: 0.07, squash: 0.08, shadowW: 0.4,
    });
    this.useFrames(game.assets.frameSet(ANIM.farmer, 'farmer', SIZES.farmer));
    this.state = 'away';
    this.timer = 0;
    this.awayFor = 12 * LEVEL.vigilance.every; // pierwsze wejście po kilkunastu sekundach (na etapie 2 szybciej)
    this.stayFor = 0;
    this.lookA = Math.PI / 2;
    this.onField = false;
    this.root.visible = false;

    this.cone = new PIXI.Graphics();
    game.world.groundFx.addChild(this.cone);

    this.icons = {
      alert: bubbleIcon('!', 0xff2020, 0xffffff),
      lost: bubbleIcon('?', 0xffcc00, 0xffffff),
      tired: bubbleIcon('uff…', 0x3a3a3a, 0xdde6ee),
      angry: bubbleIcon('#@!', 0xff3020, 0xffffff),
    };
    for (const k in this.icons) { this.icons[k].visible = false; this.overhead.addChild(this.icons[k]); }

    this.onStep = () => {
      const chasing = this.state === 'chase';
      this.game.sound.play('step', { vol: chasing ? 0.55 : 0.18, minGap: 0.1 });
      if (chasing) this.game.fx.dust(this.x - this.facing * 12, this.y, 2, this.facing);
    };
  }

  frameKey() {
    switch (this.state) {
      case 'chase': return 'run';
      case 'lock': return 'grab';
      case 'feed': case 'calm': return 'idle';
      case 'investigate': return this.invLook ? 'idle' : (this.speed > 5 ? this.dir : 'idle');
      default: return this.speed > 5 ? this.dir : 'idle';
    }
  }

  // czujność zależy od etapu (LEVEL.vigilance) i fali
  get vig() { return LEVEL.vigilance; }
  get viewDist() { return TUNING.farmerViewDist * this.vig.view + (this.game.wave - 1) * 12; }
  get viewHalf() { return (TUNING.farmerViewAngle + this.vig.angle + (this.game.wave - 1) * 3) * DEG / 2; }
  get walkSpeed() { return TUNING.farmerWalk * (1 + (this.game.wave - 1) * 0.04); }
  get runSpeed() { return Math.min(TUNING.playerSpeed * 0.97, TUNING.farmerRun * (1 + (this.game.wave - 1) * 0.03)); }

  icon(name) {
    for (const k in this.icons) this.icons[k].visible = k === name;
    if (name) { this.iconPop = 0.35; }
  }

  canSee(p) {
    const dx = p.x - this.x, dy = (p.y - this.y) / CONE_Y;
    const d = Math.hypot(dx, dy);
    if (d > this.viewDist) return false;
    let da = Math.atan2(dy, dx) - this.lookA;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) > this.viewHalf) return false;
    return !this.world.sightBlocked(this.x, this.y - 5, p.x, p.y - 5);
  }

  enter() {
    this.state = 'enter';
    this.timer = 0;
    this.root.visible = true;
    this.onField = true;
    this.x = FARMER_GATE.x; this.y = FARMER_GATE.y - 55;
    this.stayFor = (TUNING.farmerStay[0] + Math.random() * (TUNING.farmerStay[1] - TUNING.farmerStay[0])) * this.vig.stay;
    this.game.ui.toast('Gospodarz idzie!', 'danger');
    this.game.sound.play('grumble');
    this.icon(null);
  }

  update(dt) {
    const g = this.game, p = g.player;
    this.timer += dt;
    if (this.iconPop > 0) this.iconPop -= dt;
    const pop = this.iconPop > 0 ? 1 + Math.sin(this.iconPop * 20) * 0.25 : 1;
    this.overhead.scale.set(pop);

    let animOpts = {};
    switch (this.state) {
      case 'away': {
        this.onField = false;
        this.cone.clear();
        if (this.timer > this.awayFor) this.enter();
        return;
      }
      case 'enter': {
        this.vy = this.walkSpeed; this.vx = 0;
        this.y += this.vy * dt;
        if (this.y >= FARMER_GATE.y + 40) this.startPatrol();
        break;
      }
      case 'patrol': {
        this.stayFor -= dt;
        if (!this.wp) this.wp = FARMER_WAYPOINTS[Math.random() * FARMER_WAYPOINTS.length | 0];
        const arrived = this.steerTo(this.wp[0], this.wp[1], this.walkSpeed, dt, 12);
        if (arrived || (this.stuck || 0) > 2) {
          this.wp = null;
          if (Math.random() < 0.6) { this.state = 'feed'; this.timer = 0; this.feedFor = 2 + Math.random() * 2; this.scanBase = this.lookA; }
        }
        if (this.stayFor <= 0) this.startLeave();
        this.turnLook(dt, 4);
        break;
      }
      case 'feed': {
        this.stayFor -= dt;
        this.vx = this.vy = 0;
        // rozglądanie się na boki
        this.lookA = this.scanBase + Math.sin(this.timer * 1.6) * 0.9;
        this.facing = Math.cos(this.lookA) >= 0 ? 1 : -1;
        if (Math.random() < dt * 5) {
          const ds = depthScale(this.y);
          g.fx.grain(this.x - this.facing * this.texW * ds * 0.32, this.y - SIZES.farmer * ds * 0.32, -this.facing);
        }
        if (this.timer > this.feedFor) { this.state = 'patrol'; this.timer = 0; }
        animOpts = { speed: 0, face: this.facing };
        break;
      }
      case 'chase': {
        this.chaseT += dt;
        const visible = p.state !== 'jail' && (this.distTo(p) < 90 || this.canSee(p));
        if (visible) { this.lostT = 0; this.lastSeen = { x: p.x, y: p.y }; } else this.lostT += dt;
        const tgt = this.lostT > 0 ? this.lastSeen : p;
        this.steerTo(tgt.x, tgt.y, this.runSpeed, dt, 4);
        this.turnLook(dt, 10);
        if (Math.random() < dt * 2.5) g.fx.sweat(this.x, this.y - SIZES.farmer * depthScale(this.y) - 10);
        this.grT -= dt;
        if (this.grT <= 0) { this.grT = 1 + Math.random(); g.sound.play('grumble'); }
        this.icon(this.lostT > 0.6 ? 'lost' : 'alert');
        // złapany!
        if (p.state === 'free' && p.invuln <= 0 && !p.airborne && this.distTo(p) < TUNING.catchDist) { this.catchPlayer(); break; }
        if (p.state === 'action' && p.invuln <= 0 && this.distTo(p) < TUNING.catchDist) { g.abortAction(); this.catchPlayer(); break; }
        if (this.chaseT > TUNING.chaseMax + this.vig.chase || this.lostT > TUNING.chaseLoseSight + this.vig.lose || p.state === 'jail') this.calmDown();
        const t = g.time;
        animOpts = { override: (hop, sx, sy, rot) => ({ hop: hop * 1.6, rot: rot + Math.sin(t * 16) * 0.12 }) };
        break;
      }
      case 'investigate': {
        // słyszał pianie – idzie sprawdzić, potem się rozgląda
        this.stayFor -= dt;
        const t = this.invTarget;
        if (!this.invLook) {
          const arrived = this.steerTo(t.x, t.y, this.walkSpeed * 1.35, dt, 60);
          this.turnLook(dt, 6);
          if (arrived || (this.stuck || 0) > 1.5 || this.timer > 6) { this.invLook = true; this.timer = 0; this.scanBase = this.lookA; }
        } else {
          this.vx = this.vy = 0;
          this.lookA = this.scanBase + Math.sin(this.timer * 2.2) * 1.1;
          this.facing = Math.cos(this.lookA) >= 0 ? 1 : -1;
          animOpts = { speed: 0, face: this.facing };
          if (this.timer > 2.5) { this.icon(null); this.startPatrol(); }
        }
        break;
      }
      case 'calm': {
        this.vx = this.vy = 0;
        if (Math.random() < dt * 3) g.fx.sweat(this.x, this.y - SIZES.farmer * depthScale(this.y) - 10);
        animOpts = { speed: 0, override: (hop, sx, sy, rot) => ({ sy: sy + Math.sin(g.time * 6) * 0.04 }) };
        if (this.timer > 2) {
          this.icon(null);
          if (this.stayFor > 2) this.startPatrol(); else this.startLeave();
        }
        break;
      }
      case 'carry': {
        const door = { x: SOLITARY.x - 30, y: SOLITARY.collider.y1 + 22 };
        const c = SOLITARY.collider;
        // za karcerem najpierw obejście bokiem, potem do drzwi
        let tx = door.x, ty = door.y;
        if (this.y < c.y1 && this.x > c.x0 - 30 && this.x < c.x1 + 30) {
          const left = this.x - c.x0 < c.x1 - this.x;
          tx = left ? c.x0 - 45 : c.x1 + 45; ty = c.y1 + 10;
        }
        const arrived = this.steerTo(tx, ty, this.walkSpeed * 2.3, dt, 10) && tx === door.x;
        if ((this.stuck || 0) > 2) { this.x = door.x; this.y = door.y; }
        this.turnLook(dt, 6);
        if (arrived || (this.stuck || 0) > 2) {
          this.state = 'lock'; this.timer = 0;
          g.onJailed();
          this.icon('angry');
        }
        break;
      }
      case 'lock': {
        this.vx = this.vy = 0;
        animOpts = { speed: 0, face: 1 };
        if (this.timer > 1.2) { this.stayFor = 0; this.calmDown(true); }
        break;
      }
      case 'leave': {
        if (this.y > FARMER_GATE.y + 5) {
          const arrived = this.steerTo(FARMER_GATE.x, FARMER_GATE.y + 4, this.walkSpeed * 1.2, dt, 10);
          if ((this.stuck || 0) > 2.5) { this.x = FARMER_GATE.x; this.y = FARMER_GATE.y + 4; }
          if (!arrived) break;
        }
        this.vx = 0; this.vy = -this.walkSpeed;
        this.y += this.vy * dt;
        this.turnLook(dt, 4);
        if (this.y < FARMER_GATE.y - 60) this.goAway();
        break;
      }
    }

    // wykrywanie koguta podczas akcji
    if (['patrol', 'feed', 'calm', 'enter', 'investigate'].includes(this.state) && p.state === 'action') {
      if (this.canSee(p) || this.distTo(p) < 70) this.startChase();
    }

    this.animate(dt, animOpts);
    this.drawCone();
  }

  turnLook(dt, k) {
    if (this.speed < 5) return;
    const target = Math.atan2(this.vy / CONE_Y, this.vx);
    let d = target - this.lookA;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.lookA += d * Math.min(1, dt * k);
  }

  drawCone() {
    const c = this.cone;
    c.clear();
    if (!this.onField || ['carry', 'lock', 'leave'].includes(this.state)) return;
    const chasing = this.state === 'chase';
    const col = chasing ? 0xff2a2a : 0xfff27a;
    const R = this.viewDist, h = this.viewHalf;
    const pts = [this.x, this.y - 2];
    const n = 18;
    for (let i = 0; i <= n; i++) {
      const a = this.lookA - h + (2 * h * i) / n;
      pts.push(this.x + Math.cos(a) * R, this.y + Math.sin(a) * R * CONE_Y);
    }
    c.beginFill(col, chasing ? 0.22 : 0.16).lineStyle(3, col, chasing ? 0.6 : 0.45).drawPolygon(pts).endFill();
    // wewnętrzny jaśniejszy klin
    const pts2 = [this.x, this.y - 2];
    for (let i = 0; i <= n; i++) {
      const a = this.lookA - h + (2 * h * i) / n;
      pts2.push(this.x + Math.cos(a) * R * 0.5, this.y + Math.sin(a) * R * 0.5 * CONE_Y);
    }
    c.beginFill(col, 0.12).lineStyle(0).drawPolygon(pts2).endFill();
  }

  investigate(x, y) {
    if (!['patrol', 'feed', 'calm', 'investigate'].includes(this.state)) return;
    this.state = 'investigate';
    this.timer = 0;
    this.invTarget = { x, y };
    this.invLook = false;
    this.icon('lost');
    this.stayFor = Math.max(this.stayFor, 6);
    this.game.sound.play('grumble');
  }

  startPatrol() { this.state = 'patrol'; this.timer = 0; this.wp = null; }

  startChase() {
    this.state = 'chase';
    this.timer = 0; this.chaseT = 0; this.lostT = 0; this.grT = 0.6;
    this.lastSeen = { x: this.game.player.x, y: this.game.player.y };
    this.icon('alert');
    this.squashKick = 1;
    this.game.onChaseStart();
  }

  calmDown(silent) {
    this.state = 'calm';
    this.timer = 0;
    this.icon('tired');
    if (!silent) { this.game.sound.play('sigh'); this.game.ui.toast('Uff… gospodarz odpuścił', 'ok'); }
    this.game.onChaseEnd();
  }

  catchPlayer() {
    const g = this.game, p = g.player;
    this.state = 'carry';
    this.timer = 0;
    p.state = 'caught';
    p.jump = null; p.z = 0;
    p.carrier = this;
    g.onCaught();
    this.icon('angry');
  }

  startLeave() { this.state = 'leave'; this.timer = 0; this.icon(null); }

  goAway() {
    this.state = 'away';
    this.timer = 0;
    this.onField = false;
    this.root.visible = false;
    this.cone.clear();
    const w = this.game.wave;
    const k = Math.pow(0.9, w - 1) * this.vig.every;
    this.awayFor = (TUNING.farmerEvery[0] + Math.random() * (TUNING.farmerEvery[1] - TUNING.farmerEvery[0])) * k;
  }
}
