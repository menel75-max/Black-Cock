// Główna pętla gry, stany, punktacja, fale.
import { WORLD_W, WORLD_H, TUNING, NEST_SPOTS, SOLITARY, SIZES, COOP, FARMER_GATE, PLAYER_START, NEST_AVOID, LEVELS, LEVEL, applyLevel, depthScale } from './config.js';
import { loadAssets } from './Assets.js';
import { SoundManager } from './SoundManager.js';
import { Input } from './Input.js';
import { UI } from './UI.js';
import { World } from './World.js';
import { Particles } from './Particles.js';
import { Player } from './Player.js';
import { Hen } from './Hen.js';
import { Nest } from './Nest.js';
import { Farmer } from './Farmer.js';
import { Fox } from './Fox.js';

const PIXI = window.PIXI;
const rand = (a, b) => a + Math.random() * (b - a);

export class Game {
  async init(root) {
    this.root = root;
    this.stageEl = root.querySelector('#stage');
    this.state = 'loading';
    this.time = 0;

    this.app = new PIXI.Application({
      width: WORLD_W, height: WORLD_H,
      backgroundColor: 0x1a120a,
      antialias: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
    });
    this.stageEl.prepend(this.app.view);

    this.scene = new PIXI.Container();
    this.app.stage.addChild(this.scene);
    this.layers = {
      world: new PIXI.Container(),
      top: new PIXI.Container(),
      ui: new PIXI.Container(),
    };
    this.layers.world.sortableChildren = true;
    this.scene.addChild(this.layers.world, this.layers.top, this.layers.ui);

    this.sound = new SoundManager();
    this.sound.initMusic();
    this.sound.playMusic(); // próba autoodtwarzania; jeśli zablokowane – ruszy przy pierwszym dotknięciu
    this.input = new Input();
    this.ui = new UI(root, this);
    this.ui.showMusic(this.sound.musicEnabled);

    window.addEventListener('resize', () => this.resize());
    document.addEventListener('fullscreenchange', () => setTimeout(() => this.resize(), 50));
    document.addEventListener('webkitfullscreenchange', () => setTimeout(() => this.resize(), 50));
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    this.resize();

    this.assets = await loadAssets((p) => this.ui.setLoading(p));
    this.world = new World(this);
    this.fx = new Particles(this.layers.world, this.layers.top);

    this.progress = new PIXI.Graphics();
    this.layers.ui.addChild(this.progress);
    this.popups = [];

    try { this.best = +(localStorage.getItem('blackcock_best') || 0); } catch (e) { this.best = 0; }
    this.ui.ready(this.assets);
    this.toMenu();

    this.app.ticker.add(() => this.loop(Math.min(0.05, this.app.ticker.deltaMS / 1000)));
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.togglePause(); });
  }

  resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    let w = vw, h = vw * 9 / 16;
    if (h > vh) { h = vh; w = vh * 16 / 9; }
    w = Math.floor(w); h = Math.floor(h);
    this.stageEl.style.width = w + 'px';
    this.stageEl.style.height = h + 'px';
    this.root.style.setProperty('--u', (w / 100) + 'px');
    this.app.renderer.resize(w, h);
    this.scene.scale.set(w / WORLD_W);
  }

  // ------------------------------------------------------------ stany
  toMenu() {
    this.clearEntities();
    this.state = 'menu';
    this.ui.screen('menu');
    if (this.sound) { this.sound.stopAmbient(); this.sound.playMusic(); }
    this.root.classList.remove('chase');
  }

  clearEntities() {
    if (this.player) this.player.destroy();
    if (this.farmer) { this.farmer.cone.destroy(); this.farmer.destroy(); }
    if (this.fox) this.fox.destroy();
    this.fox = null;
    this.vibrate(0);
    for (const h of this.hens || []) { h.ring.destroy(); h.destroy(); }
    for (const c of this.chicks || []) if (c.alive) c.destroy();
    for (const p of this.popups || []) p.destroy();
    for (const n of this.nests || []) n.destroy();
    for (const e of this.eggs || []) if (e.alive) e.destroy();
    if (this.crowRing) this.crowRing.clear();
    this.player = null; this.farmer = null;
    if (this.world) this.world.setSolitaryClosed(false);
    this.hens = []; this.chicks = []; this.popups = []; this.nests = []; this.eggs = [];
    if (this.fx) this.fx.clear();
    if (this.progress) this.progress.clear();
    if (this.world) this.world.shakeSolitary(0);
  }

  start() {
    this.sound.unlock();
    this.sound.fadeOutMusic(); // w trakcie gry bez muzyki – słychać kury, lisa i pianie
    this.sound.startAmbient(); // ciągłe tło spokojnie gdaczących kur
    this.sound.play('click');
    this.clearEntities();
    this.score = 0;
    this.wave = 1;
    // ?etap=2 w adresie – start od razu od wskazanego etapu (do testów)
    const m = /[?&]etap=(\d+)/.exec(location.search);
    this.setLevel(m ? +m[1] - 1 : 0);
    this.maxLives = TUNING.lives;
    this.lives = TUNING.lives;
    this.stats = { hens: 0, chicks: 0, jailed: 0, missed: 0, foxes: 0, lost: 0 };
    this.henT = 1.5;
    this.jailT = 0;
    this.overT = 0;
    this.shakeT = 0;
    this.crowCd = 0;
    this.jumpCd = 0;
    this.spawnStage();
    this.ui._lives = -1;
    this.ui.screen('play');
    this.ui.updateHud(this);
  }

  // ------------------------------------------------------------ etapy
  get level() { return LEVEL; }
  get levelName() { return LEVEL.name; }
  // cel etapu w kurach (0 = gra bez końca z falami – po ukończeniu ostatniego etapu)
  get goal() { return this.endless ? 0 : LEVEL.goalHens; }

  setLevel(i) {
    this.levelIdx = i;
    applyLevel(i);
    this.world.build();
    this.fx.clear();
    this.stageHens = 0;
    this.stageScore0 = this.score || 0;
    this.clearT = 0;
    this.endless = false;
  }

  // gniazda i postacie na świeżej planszy etapu
  spawnStage() {
    this.henT = 1.5;
    this.jailT = 0;
    this.crowCd = 0;
    this.jumpCd = 0;
    this.placeNests(TUNING.nests);
    this.player = new Player(this);
    this.farmer = new Farmer(this);
    this.fox = new Fox(this);
    this.state = 'play';
    this.ui.toast(this.endless ? LEVEL.name + ': gra bez końca – fale coraz trudniejsze!' : LEVEL.name + ': ' + LEVEL.intro, 'info');
  }

  // cel etapu osiągnięty: plansza podsumowania (kolejny etap) po krótkiej chwili
  stageClear() {
    const next = LEVELS[this.levelIdx + 1] || null; // null = ostatni etap (na razie)
    this.state = 'stage';
    this.vibrate(0);
    this.root.classList.remove('chase');
    this.sound.stopAmbient(0.8);
    this.sound.play('point');
    setTimeout(() => this.sound.play('point'), 160);
    setTimeout(() => this.sound.play('hatch'), 320);
    this.ui.stageClear(this, LEVEL, next);
  }

  nextStage() {
    if (this.state !== 'stage') return;
    this.sound.unlock();
    this.sound.play('click');
    this.clearEntities();
    if (LEVELS[this.levelIdx + 1]) this.setLevel(this.levelIdx + 1);
    else { this.setLevel(this.levelIdx); this.endless = true; } // ostatni etap: dalej bez końca, z falami
    this.wave = 1;
    this.spawnStage();
    this.sound.startAmbient();
    this.ui.screen('play');
    this.ui.updateHud(this);
  }

  // Losowe rozstawienie gniazd: część w ustronnych miejscach, część gdziekolwiek.
  placeNests(n) {
    const ok = (x, y) => this.world.canStand(x, y, 34)
      && Math.hypot(x - COOP.door.x, y - COOP.door.y) > 150
      && Math.hypot(x - FARMER_GATE.x, y - FARMER_GATE.y) > 110
      && Math.hypot(x - PLAYER_START.x, y - PLAYER_START.y) > 60
      && !NEST_AVOID.some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1)
      && this.nests.every((m) => Math.hypot(m.x - x, (m.y - y) * 1.3) > TUNING.nestMinDist);
    const spots = NEST_SPOTS.slice().sort(() => Math.random() - 0.5);
    let tries = 0;
    while (n > 0 && tries++ < 400) {
      let x, y;
      if (spots.length && Math.random() < 0.5) {
        const s = spots.pop(); x = s.x + (Math.random() - 0.5) * 40; y = s.y + (Math.random() - 0.5) * 16;
      } else { const p = this.world.randomPoint(480); x = p.x; y = p.y; }
      if (!ok(x, y)) continue;
      const nest = new Nest(this, x, y);
      nest.sprite.alpha = 0;
      this.nests.push(nest);
      n--;
    }
  }

  togglePause() {
    if (this.state === 'play') { this.state = 'pause'; this.ui.screen('pause'); this.sound.stopAmbient(0.6); }
    else if (this.state === 'pause') { this.state = 'play'; this.ui.screen('play'); this.sound.unlock(); this.sound.startAmbient(); }
  }

  gameOver() {
    this.state = 'over';
    this.root.classList.remove('chase');
    const rec = this.score > this.best;
    if (rec) { this.best = this.score; try { localStorage.setItem('blackcock_best', this.best); } catch (e) { /* brak storage */ } }
    this.sound.stopAmbient(0.8);
    this.sound.play('gameover');
    this.ui.gameOver(this, this.best, rec);
  }

  // ------------------------------------------------------------ pętla
  loop(dt) {
    if (this.state === 'play') this.update(dt);
    else if (this.state === 'over' || this.state === 'menu' || this.state === 'stage') { this.fx && this.fx.update(dt); }
    if (this.state === 'stage' && this.input.consumeAction()) this.nextStage(); // SPACJA / ENTER = DALEJ
    // trzęsienie ekranu
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const a = this.shakeT * 18;
      this.layers.world.x = this.layers.top.x = (Math.random() - 0.5) * a;
      this.layers.world.y = this.layers.top.y = (Math.random() - 0.5) * a;
    } else { this.layers.world.x = this.layers.top.x = 0; this.layers.world.y = this.layers.top.y = 0; }
  }

  update(dt) {
    this.time += dt;
    const input = this.input;
    input.update();
    const p = this.player;

    // --- kury
    this.henT -= dt;
    const activeHens = this.hens.filter((h) => h.state !== 'leave').length;
    this.sound.setAmbientAmount(activeHens ? Math.min(1, 0.55 + 0.15 * activeHens) : 0.35);
    const henMax = Math.min(6, TUNING.henMax + Math.floor((this.wave - 1) / 2));
    if (this.henT <= 0) {
      const k = Math.pow(0.92, this.wave - 1);
      this.henT = rand(TUNING.henSpawnEvery[0], TUNING.henSpawnEvery[1]) * k;
      if (activeHens < henMax) this.spawnHen();
    }

    p.update(dt, input);
    for (const h of this.hens) h.update(dt);
    this.hens = this.hens.filter((h) => h.alive);
    for (const n of this.nests) { n.update(dt); if (n.sprite.alpha < 1) n.sprite.alpha = Math.min(1, n.sprite.alpha + dt * 2); }
    for (const e of this.eggs) e.update(dt);
    this.eggs = this.eggs.filter((e) => e.alive);
    for (const c of this.chicks) c.update(dt);
    this.chicks = this.chicks.filter((c) => c.alive);
    this.updateCrow(dt, input.consumeCrow());
    this.updateJump(dt, input.consumeJump());
    this.farmer.update(dt);
    this.fox.update(dt);
    this.fx.update(dt);

    // --- akcja specjalna
    this.progress.clear();
    const pressed = input.consumeAction();
    if (p.state === 'free' && !p.airborne) {
      const hen = this.nearestHen();
      if (hen) hen.showRing(true);
      this.ui.setAction(hen ? 'ready' : 'idle');
      if (pressed && hen && p.invuln <= 1.5) this.beginAction(hen);
      else if (pressed) this.sound.play('click');
    } else if (p.state === 'action') {
      this.updateAction(dt);
    } else if (p.state === 'jail') {
      this.updateJail(dt, pressed);
    } else {
      this.ui.setAction('idle');
    }

    // --- koniec gry z opóźnieniem po zamknięciu w karcerze
    if (this.overT > 0) { this.overT -= dt; if (this.overT <= 0) { this.gameOver(); return; } }

    // --- cel etapu osiągnięty
    if (this.clearT > 0) { this.clearT -= dt; if (this.clearT <= 0) { this.stageClear(); return; } }

    // --- fale (tylko na etapie bez celu – liczone od punktów zdobytych na tym etapie)
    const w = this.goal ? 1 : 1 + Math.floor((this.score - this.stageScore0) / TUNING.waveEvery);
    if (w > this.wave) {
      this.wave = w;
      this.ui.toast('FALA ' + w + '! Gospodarz czujniejszy…', 'info');
      this.sound.play('point');
      if (this.nests.length < TUNING.nestsMax) { this.placeNests(1); this.ui.toast('Nowe gniazdo!', 'ok'); }
    }

    this.updatePopups(dt);
    this.ui.updateHud(this);
  }

  spawnHen() {
    const free = this.nests.filter((n) => n.free);
    if (!free.length) return;
    // preferuj gniazda daleko od gospodarza
    const f = this.farmer;
    free.sort((a, b) => (f.onField ? Math.hypot(b.x - f.x, b.y - f.y) - Math.hypot(a.x - f.x, a.y - f.y) : 0) + (Math.random() - 0.5) * 400);
    const hen = new Hen(this, free[0]);
    this.hens.push(hen);
    this.sound.play('henCalm');
  }

  nearestHen() {
    const p = this.player;
    let best = null, bd = TUNING.actionRange;
    for (const h of this.hens) {
      if (!h.available) continue;
      const d = Math.hypot(h.x - p.x, (h.y - p.y) * 1.4);
      if (d < bd) { bd = d; best = h; }
    }
    return best;
  }

  beginAction(hen) {
    const p = this.player;
    p.startAction(hen);
    hen.startMating();
    this.actionDrumT = 0; this.actionBoingT = 0; this.escapeT = 0;
    this.sound.play('whoosh');
    this.sound.play('henExcited');
    this.fx.bigDust(hen.x, hen.y, 8);
    // wibracje przez cały czas grzmotania
    const pat = [];
    for (let t = 0; t < TUNING.actionTime * 1000; t += 130) pat.push(70, 60);
    this.vibrate(pat);
  }

  updateAction(dt) {
    const p = this.player, hen = p.target;
    const prog = Math.min(1, p.actionT / TUNING.actionTime);
    this.ui.setAction('busy', prog);

    this.actionDrumT -= dt;
    if (this.actionDrumT <= 0) { this.actionDrumT = 0.085; this.sound.play('drum'); }
    this.actionBoingT -= dt;
    if (this.actionBoingT <= 0) { this.actionBoingT = 0.42; this.sound.play('boing'); }
    const ds = depthScale(hen.y);
    const topY = hen.y - (SIZES.henNest * 0.45 + SIZES.rooster * 0.9) * ds;
    if (Math.random() < dt * 7) this.fx.hearts(hen.x, topY - 10, 1);
    if (Math.random() < dt * 5) this.fx.feathers(hen.x, hen.y - 40 * ds, 1, true);
    if (Math.random() < dt * 9) this.fx.dust(hen.x + (Math.random() - 0.5) * 60, hen.y + 4, 1, Math.random() < 0.5 ? 1 : -1);

    // pasek postępu
    const g = this.progress;
    const bw = 110, bh = 16, bx = hen.x - bw / 2, by = topY - 34;
    g.lineStyle(4, 0x000000).beginFill(0x3a1020).drawRoundedRect(bx, by, bw, bh, 8).endFill();
    g.lineStyle(0).beginFill(0xff3b6b).drawRoundedRect(bx + 3, by + 3, (bw - 6) * prog, bh - 6, 5).endFill();
    g.beginFill(0xffffff, 0.45).drawRoundedRect(bx + 5, by + 4, Math.max(0, (bw - 10) * prog), 3, 2).endFill();

    // ucieczka w trakcie akcji (ruch joystickiem / klawiszami) przerywa
    const m = this.input.move;
    if (Math.hypot(m.x, m.y) > 0.5) this.escapeT += dt; else this.escapeT = 0;
    if (this.escapeT > 0.18) { this.abortAction(); return; }

    if (prog >= 1) this.completeAction(hen);
  }

  abortAction() {
    const p = this.player;
    if (p.state !== 'action') return;
    const hen = p.target;
    if (hen && hen.alive) hen.cancelMating();
    p.endAction();
    this.vibrate(0);
    this.sound.play('henExcited');
  }

  completeAction(hen) {
    const p = this.player;
    hen.finishMating();
    p.endAction();
    this.stats.hens++;
    this.stageHens++;
    // cel etapu (np. 3 kury na etapie 1) – po chwili plansza "ETAP UKOŃCZONY"
    if (this.goal && this.stageHens >= this.goal && !this.clearT) {
      this.clearT = 1.8;
      p.invuln = 99;
      this.ui.toast('Cel etapu osiągnięty!', 'ok');
    }
    this.addScore(TUNING.pointsPerHen, hen.x, hen.y - 90);
    this.fx.stars(hen.x, hen.y - 40, 7);
    this.fx.feathers(hen.x, hen.y - 40, 6, hen.def.feathers === 'brown');
    this.vibrate([180]);
  }

  // ------------------------------------------------------------ KUKURYKU
  updateCrow(dt, pressed) {
    const p = this.player;
    if (this.crowCd > 0) this.crowCd = Math.max(0, this.crowCd - dt);
    this.ui.setCrow(this.crowCd / TUNING.crowCooldown, Math.ceil(this.crowCd), p.state === 'free');
    // fala dźwiękowa na ziemi
    const r = this.crowRing;
    if (r && r.t !== undefined) {
      r.t += dt;
      r.clear();
      const k = r.t / 0.7;
      if (k < 1) {
        for (let i = 0; i < 2; i++) {
          const kk = Math.max(0, k - i * 0.25);
          r.lineStyle(6 - i * 2, 0xffe14a, (1 - kk) * 0.8).drawEllipse(r.cx, r.cy, TUNING.crowRadius * kk, TUNING.crowRadius * kk * 0.42);
        }
      }
    }
    if (!pressed) return;
    if (this.crowCd > 0 || p.state !== 'free' || p.airborne) { this.sound.play('click'); return; }
    this.crowCd = TUNING.crowCooldown;
    p.startCrow();
    this.sound.play('crow', { priority: true }); // gracz ma pierwszeństwo – pianie zawsze słychać
    if (!this.crowRing) { this.crowRing = new PIXI.Graphics(); this.world.groundFx.addChild(this.crowRing); }
    Object.assign(this.crowRing, { t: 0, cx: p.x, cy: p.y });
    this.fx.notes(p.x, p.y - 100, 6);
    let n = 0;
    for (const h of this.hens) {
      if (h.state === 'leave' && h.distTo(p) > TUNING.crowRadius * 0.6) continue;
      if (Math.hypot(h.x - p.x, (h.y - p.y) * 1.3) < TUNING.crowRadius) { h.attract(p.x, p.y); this.fx.hearts(h.x, h.y - 60, 2); n++; }
    }
    this.henT = Math.min(this.henT, 0.6); // z kurnika zaraz wybiegnie kolejna
    const f = this.farmer;
    if (f.onField && f.distTo(p) < TUNING.crowHearDist) f.investigate(p.x, p.y);
    // lis w pobliżu ucieka (i puszcza kurę)
    const fox = this.fox;
    if (fox.active && fox.distTo(p) < TUNING.foxScareDist && fox.scare('rooster')) return;
    if (fox.active && fox.state !== 'exit' && fox.state !== 'jumpOut') this.ui.toast('Za daleko od lisa! Podbiegnij bliżej', 'warn');
    this.ui.toast(n ? 'KUKURYKU! Kury zachwycone!' : 'KUKURYKU!', 'ok');
  }

  // ------------------------------------------------------------ SKOK
  updateJump(dt, pressed) {
    const p = this.player;
    if (this.jumpCd > 0) this.jumpCd = Math.max(0, this.jumpCd - dt);
    const can = p.state === 'free' && !p.airborne && !(p.crowT > 0);
    this.ui.setJump(this.jumpCd / TUNING.jumpCooldown, can && this.jumpCd <= 0);
    if (!pressed || !can || this.jumpCd > 0) return;
    this.jumpCd = TUNING.jumpCooldown;
    p.startJump(this.input.move.x, this.input.move.y);
    this.sound.play('whoosh');
    this.sound.play('boing');
  }

  vibrate(pattern) {
    if (!TUNING.vibrate || !navigator.vibrate) return;
    if (pattern === 0 && !this._vibrating) return;
    this._vibrating = pattern !== 0;
    try { navigator.vibrate(pattern); } catch (e) { /* brak wsparcia */ }
  }

  // ------------------------------------------------------------ gospodarz / karcer
  onChaseStart() {
    this.sound.play('alarm');
    this.sound.play('grumble');
    this.ui.toast('UCIEKAJ!', 'danger');
    this.root.classList.add('chase');
    this.abortAction();
  }

  onChaseEnd() { this.root.classList.remove('chase'); }

  onCaught() {
    this.root.classList.remove('chase');
    this.ui.toast('Złapany!', 'danger');
    this.vibrate([300]);
    this.sound.play('henExcited');
    this.fx.feathers(this.player.x, this.player.y - 60, 10);
    this.shakeT = 0.4;
  }

  // utrata życia: serduszko pęka, trzask, drżenie ekranu, wibracja
  loseLife() {
    if (this.lives <= 0) return;
    this.lives--;
    this.ui.breakHeart(this.lives);
    this.sound.play('crack');
    this.shakeT = Math.max(this.shakeT, 0.35);
    this.vibrate([90, 40, 200]);
    if (this.lives <= 0 && this.overT <= 0) this.overT = 1.8;
  }

  onJailed() {
    if (this.overT > 0) return;
    const p = this.player;
    p.state = 'jail';
    p.root.visible = false;
    this.sound.play('lock');
    this.world.setSolitaryClosed(true); // drzwi karceru zatrzaśnięte
    this.stats.jailed++;
    this.loseLife();
    this.fx.bigDust(SOLITARY.x, SOLITARY.y, 10);
    if (this.lives <= 0) { this.overT = 1.8; this.jailT = 99; return; }
    this.jailT = TUNING.jailTime;
    this.ui.toast('Karcer! Klikaj, żeby się wyrwać!', 'warn');
  }

  updateJail(dt, pressed) {
    const sol = SOLITARY;
    if (this.lives <= 0) { this.world.shakeSolitary(6); this.ui.setAction('idle'); return; }
    this.jailT -= dt;
    let shake = 2;
    if (pressed) {
      this.jailT -= TUNING.jailTapReduce;
      this.sound.play('rattle');
      shake = 12;
      if (Math.random() < 0.6) this.fx.feathers(sol.x - 50, sol.y - 120, 1);
    }
    this.world.shakeSolitary(shake + Math.sin(this.time * 30) * 2);
    const prog = 1 - Math.max(0, this.jailT) / TUNING.jailTime;
    this.ui.setAction('jail', prog);
    this.ui.showJail(true, prog);
    if (this.jailT <= 0) {
      this.world.shakeSolitary(0);
      this.world.setSolitaryClosed(false); // drzwi otwarte – kogut wychodzi
      this.ui.showJail(false);
      this.player.release(sol.x - 40, sol.collider.y1 + 30);
      this.fx.bigDust(sol.x - 40, sol.collider.y1 + 30, 8);
      this.fx.feathers(sol.x - 40, sol.collider.y1, 6);
      this.sound.play('lock');
      this.sound.play('whoosh');
      this.ui.toast('Wolność!', 'ok');
    }
  }

  // ------------------------------------------------------------ punkty
  addScore(n, x, y) {
    this.score += n;
    this.sound.play('point');
    const t = new PIXI.Text('+' + n, {
      fontFamily: 'Impact, Arial Black, sans-serif', fontSize: 38, fill: 0xffe14a, stroke: 0x000000, strokeThickness: 7,
    });
    t.anchor.set(0.5);
    t.x = x; t.y = y;
    t.life = 1.2;
    this.layers.top.addChild(t);
    this.popups.push(t);
  }

  updatePopups(dt) {
    for (const t of this.popups) {
      t.life -= dt;
      t.y -= 50 * dt;
      t.alpha = Math.min(1, t.life / 0.4);
      t.scale.set(1 + Math.max(0, t.life - 1) * 2);
      if (t.life <= 0) t.destroy();
    }
    this.popups = this.popups.filter((t) => t.life > 0);
  }
}

