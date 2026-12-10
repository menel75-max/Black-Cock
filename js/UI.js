// Interfejs w DOM nałożony na canvas: HUD, joystick, przycisk akcji, ekrany.
import { LYRICS } from './lyrics.js';

// karaoke: o ile sekund po pierwszym słowie następnego wiersza przewijać tekst
const KARAOKE_HOLD = 0.15;

export class UI {
  constructor(root, game) {
    this.root = root;
    this.game = game;
    this.$ = (s) => root.querySelector(s);
    this.el = {
      splash: this.$('#splash'),
      splashImg: this.$('#splashImg'),
      play: this.$('#playBtn'),
      loading: this.$('#loading'),
      loadBar: this.$('#loadBar'),
      hud: this.$('#hud'),
      score: this.$('#score'),
      hens: this.$('#hens'),
      chicks: this.$('#chicks'),
      lives: this.$('#lives'),
      wave: this.$('#wave'),
      action: this.$('#actionBtn'),
      actionLabel: this.$('#actionLabel'),
      joy: this.$('#joystick'),
      knob: this.$('#knob'),
      toasts: this.$('#toasts'),
      over: this.$('#gameover'),
      overScore: this.$('#overScore'),
      overStats: this.$('#overStats'),
      best: this.$('#best'),
      restart: this.$('#restartBtn'),
      menuBtn: this.$('#menuBtn'),
      pause: this.$('#pause'),
      resume: this.$('#resumeBtn'),
      pauseBtn: this.$('#pauseBtn'),
      muteBtn: this.$('#muteBtn'),
      jail: this.$('#jail'),
      jailBar: this.$('#jailBar'),
      placeholderNote: this.$('#placeholderNote'),
      crow: this.$('#crowBtn'),
      crowCd: this.$('#crowCd'),
      fsBtn: this.$('#fsBtn'),
      jump: this.$('#jumpBtn'),
      howto: this.$('#howto'),
      howtoBtn: this.$('#howtoBtn'),
      musicBtn: this.$('#musicBtn'),
      howtoPlay: this.$('#howtoPlay'),
      howtoBack: this.$('#howtoBack'),
      stage: this.$('#stageclear'),
      nextStage: this.$('#nextStageBtn'),
    };
    this._lives = -1;

    const tap = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
    // 'click' (a nie pointerdown), bo pełny ekran wymaga aktywacji użytkownika
    const click = (el, fn) => el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
    click(this.el.play, () => { this.enterFullscreen(); game.start(); });
    click(this.el.restart, () => { this.enterFullscreen(); game.start(); });
    click(this.el.howtoPlay, () => { this.enterFullscreen(); game.start(); });
    click(this.el.nextStage, () => { this.enterFullscreen(); game.nextStage(); });
    click(this.el.howtoBtn, () => { game.sound.unlock(); game.sound.play('click'); this.screen('howto'); });
    this._initKaraoke();
    click(this.el.musicBtn, () => { this.enterFullscreen(); game.sound.unlock(); this.showMusic(game.sound.toggleMusic()); }); // + pełny ekran i obrót do poziomu (telefon)
    click(this.el.howtoBack, () => { game.sound.play('click'); this.screen('menu'); });
    // zakładki instrukcji: STEROWANIE / ZASADY (każda mieści się na ekranie bez przewijania)
    this.el.howto.querySelectorAll('.tabBtn').forEach((b) => click(b, () => { game.sound.play('click'); this.howtoTab(b.dataset.tab); }));
    click(this.el.fsBtn, () => this.toggleFullscreen());
    tap(this.el.crow, () => { game.sound.unlock(); game.input.pressCrow(); this.el.crow.classList.add('pressed'); setTimeout(() => this.el.crow.classList.remove('pressed'), 120); });
    tap(this.el.jump, () => { game.sound.unlock(); game.input.pressJump(); this.el.jump.classList.add('pressed'); setTimeout(() => this.el.jump.classList.remove('pressed'), 120); });
    tap(this.el.menuBtn, () => game.toMenu());
    tap(this.el.resume, () => game.togglePause());
    tap(this.el.pauseBtn, () => game.togglePause());
    tap(this.el.muteBtn, () => {
      const m = game.sound.toggleMute();
      this.el.muteBtn.textContent = m ? '🔇' : '🔊';
    });
    tap(this.el.action, () => { game.sound.unlock(); game.vibrate(30); game.input.pressAction(); this.el.action.classList.add('pressed'); setTimeout(() => this.el.action.classList.remove('pressed'), 120); });
    game.input.bindJoystick(this.el.joy, this.el.knob);
    game.input.onPause = () => game.togglePause();
  }

  enterFullscreen() {
    const d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) return;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    try {
      const pr = req.call(el, { navigationUI: 'hide' });
      if (pr && pr.then) pr.then(() => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {});
    } catch (e) { /* przeglądarka nie pozwala – gramy w oknie */ }
  }

  toggleFullscreen() {
    const d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {}
    } else this.enterFullscreen();
  }

  setCrow(cd, secs, canUse) {
    const c = this.el.crow;
    const state = cd > 0 ? 'cooling' : canUse ? 'ready' : 'cooling';
    if (this._crowState !== state) { c.className = 'crow ' + state; this._crowState = state; }
    c.style.setProperty('--p', cd);
    const txt = cd > 0 ? String(secs) : '';
    if (this._crowTxt !== txt) { this.el.crowCd.textContent = txt; this._crowTxt = txt; }
  }

  // ---------- Karaoke na ekranie tytułowym: tekst piosenki zsynchronizowany z muzyką,
  // śpiewane słowa wypełniają się na żółto (nakładka przycinana od lewej do prawej).
  _initKaraoke() {
    const box = this.el.karaoke = this.$('#karaoke');
    if (!box || !LYRICS.length) return;
    this._kRows = [...box.querySelectorAll('.kLine')];
    this._kIdx = -2;
    const tick = () => { this._karaoke(); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  _kFill(row, line) {
    row.textContent = '';
    row._words = [];
    if (!line) return;
    for (const [w, t0, t1] of line) {
      const sp = document.createElement('span');
      sp.className = 'kW';
      sp.textContent = w;
      const hl = document.createElement('span');
      hl.className = 'kHl';
      hl.textContent = w;
      hl.setAttribute('aria-hidden', 'true');
      sp.appendChild(hl);
      row.appendChild(sp);
      row.appendChild(document.createTextNode(' '));
      row._words.push({ hl, t0, t1, k: -1 });
    }
  }

  _karaoke() {
    const box = this.el.karaoke, snd = this.game.sound, m = snd && snd.music;
    const on = !!(m && snd.musicEnabled && snd.musicWanted && !m.paused && !this.el.splash.classList.contains('hidden'));
    const t = on ? m.currentTime : -1;
    const start = (i) => LYRICS[i][0][1], end = (i) => LYRICS[i][LYRICS[i].length - 1][2];
    // bieżący (środkowy) wiersz zmienia się dopiero chwilę PO pierwszym słowie następnego,
    // więc końcówka wiersza zostaje podświetlona do końca; przed wierszem po przerwie pokazuje się 0,6 s wcześniej
    let idx = -1;
    if (on) {
      for (let i = 0; i < LYRICS.length; i++) if (t >= start(i) + KARAOKE_HOLD) idx = i;
      const nx = idx + 1;
      if (idx >= 0 && t > end(idx) + 1.2) idx = -1; // długa przerwa po wierszu
      if (idx < 0 && nx < LYRICS.length && t >= start(nx) - 0.6) idx = nx; // zapowiedź po przerwie
    }
    box.classList.toggle('show', idx >= 0);
    if (idx < 0) return;
    if (idx !== this._kIdx) {
      this._kIdx = idx;
      // trzy wiersze: poprzedni (już zaśpiewany), bieżący (podświetlany), następny – sąsiednie tylko bez długiej przerwy
      const prev = idx > 0 && start(idx) - end(idx - 1) < 3 ? LYRICS[idx - 1] : null;
      const next = idx + 1 < LYRICS.length && start(idx + 1) - end(idx) < 3 ? LYRICS[idx + 1] : null;
      this._kFill(this._kRows[0], prev);
      this._kFill(this._kRows[1], LYRICS[idx]);
      this._kFill(this._kRows[2], next);
      box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap');
    }
    for (const w of this._kRows[1]._words) {
      const k = Math.max(0, Math.min(1, (t - w.t0) / Math.max(0.05, w.t1 - w.t0)));
      if (Math.abs(k - w.k) > 0.004) { w.k = k; w.hl.style.clipPath = `inset(-20% ${((1 - k) * 100).toFixed(1)}% -20% -5%)`; }
    }
  }

  showMusic(on) {
    this.el.musicBtn.classList.toggle('off', !on);
    this.$('#musicLbl').textContent = on ? 'MUZYKA: WŁ.' : 'MUZYKA: WYŁ.';
  }

  setJump(cd, ready) {
    const c = this.el.jump;
    const state = ready ? 'ready' : 'cooling';
    if (this._jumpState !== state) { c.className = 'jump ' + state; this._jumpState = state; }
    c.style.setProperty('--p', cd);
  }

  setLoading(p) { this.el.loadBar.style.width = Math.round(p * 100) + '%'; }

  ready(assets) {
    this.el.loading.classList.add('hidden');
    this.el.play.classList.remove('hidden');
    this.el.howtoBtn.classList.remove('hidden');
    const sp = assets.images.splash;
    this.el.splashImg.src = sp instanceof HTMLCanvasElement ? sp.toDataURL() : sp.src;
    const r = assets.images.rooster;
    this.roosterIcon = r instanceof HTMLCanvasElement ? r.toDataURL() : r.src;
    this.$('#actionImg').src = this.roosterIcon;
    const rf = assets.images.rooster_crow || assets.images.rooster_front || r;
    this.$('#crowImg').src = rf instanceof HTMLCanvasElement ? rf.toDataURL() : rf.src;
    const rj = assets.images.rooster_fly || r;
    this.$('#jumpImg').src = rj instanceof HTMLCanvasElement ? rj.toDataURL() : rj.src;
    // obrazki postaci na planszy instrukcji
    for (const im of this.root.querySelectorAll('img[data-asset]')) {
      const a = assets.images[im.dataset.asset];
      if (a) im.src = a instanceof HTMLCanvasElement ? a.toDataURL() : a.src;
      else im.style.visibility = 'hidden';
    }
    if (assets.placeholders.length) {
      this.el.placeholderNote.textContent = 'Placeholdery dla: ' + assets.placeholders.join(', ') + ' (wgraj PNG do /assets/)';
      this.el.placeholderNote.classList.remove('hidden');
    }
  }

  screen(name) {
    this.el.splash.classList.toggle('hidden', name !== 'menu');
    this.el.howto.classList.toggle('hidden', name !== 'howto');
    if (name === 'howto') this.howtoTab('keys');
    this.el.over.classList.toggle('hidden', name !== 'over');
    this.el.stage.classList.toggle('hidden', name !== 'stage');
    this.el.pause.classList.toggle('hidden', name !== 'pause');
    const playing = name === 'play' || name === 'pause';
    this.el.hud.classList.toggle('hidden', !playing);
    this.el.action.classList.toggle('hidden', !playing);
    this.el.joy.classList.toggle('hidden', !playing);
    this.el.crow.classList.toggle('hidden', !playing);
    this.el.jump.classList.toggle('hidden', !playing);
    if (name !== 'play') this.showJail(false);
  }

  howtoTab(tab) {
    const h = this.el.howto;
    h.querySelectorAll('.howtoTabs .tabBtn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    h.querySelectorAll('.howtoPage').forEach((p) => p.classList.toggle('hidden', p.dataset.page !== tab));
    h.querySelector('.howtoBody').scrollTop = 0;
  }

  updateHud(g) {
    this.el.score.textContent = g.score;
    this.el.hens.textContent = g.stats.hens;
    this.el.chicks.textContent = g.stats.chicks;
    // etap z celem: postęp (np. "ETAP 1 · 🐔 2/3"); etap bez końca: fale
    const goal = g.level.goalHens;
    this.el.wave.textContent = goal ? `${g.level.name} · 🐔 ${Math.min(goal, g.stageHens)}/${goal}` : `${g.level.name} · FALA ${g.wave}`;
    if (this._lives !== g.lives) {
      // pełna przebudowa tylko na starcie gry; utratę życia animuje breakHeart()
      if (this._lives === -1 || g.lives > this._lives) {
        this.el.lives.innerHTML = '';
        for (let i = 0; i < g.maxLives; i++) {
          const h = this._makeHeart();
          if (i >= g.lives) h.classList.add('broken', 'lost');
          this.el.lives.appendChild(h);
        }
      }
      this._lives = g.lives;
    }
  }

  // serduszko życia: dwie połówki tego samego SVG przycięte zygzakiem pęknięcia
  _makeHeart() {
    const svg = '<svg viewBox="0 0 32 30"><path d="M16 28.5C6.5 21 1.5 15.5 1.5 9.5A7.2 7.2 0 0 1 16 6.2A7.2 7.2 0 0 1 30.5 9.5C30.5 15.5 25.5 21 16 28.5Z"/>'
      + '<path class="shine" d="M7 7.5a3.5 3.5 0 0 1 4.5-1.6" /></svg>';
    const h = document.createElement('span');
    h.className = 'hrt';
    h.innerHTML = `<span class="half l">${svg}</span><span class="half r">${svg}</span><span class="crack"></span>`;
    return h;
  }

  // animacja pęknięcia serduszka nr index (0 = pierwsze z lewej)
  breakHeart(index) {
    const h = this.el.lives.children[index];
    if (!h || h.classList.contains('broken')) return;
    h.classList.add('broken');
    setTimeout(() => h.classList.add('lost'), 1100);
  }

  // stan przycisku akcji: idle | ready | busy | jail
  setAction(state, progress = 0) {
    const a = this.el.action;
    if (this._actState !== state) {
      a.className = 'action ' + state;
      this.el.actionLabel.textContent = state === 'jail' ? 'KLIKAJ!' : state === 'busy' ? 'GRZMOT!' : 'GRZMOT';
      this._actState = state;
    }
    a.style.setProperty('--p', progress);
  }

  showJail(on, p = 0) {
    this.el.jail.classList.toggle('hidden', !on);
    if (on) this.el.jailBar.style.width = Math.round(p * 100) + '%';
  }

  toast(text, kind = 'info') {
    const d = document.createElement('div');
    d.className = 'toast ' + kind;
    d.textContent = text;
    this.el.toasts.appendChild(d);
    while (this.el.toasts.children.length > 3) this.el.toasts.firstChild.remove();
    setTimeout(() => d.classList.add('out'), 1800);
    setTimeout(() => d.remove(), 2300);
  }

  // plansza "ETAP UKOŃCZONY" z zapowiedzią następnego etapu
  stageClear(g, cur, next) {
    this.$('#stageTitle').textContent = cur.name + ' UKOŃCZONY!';
    this.$('#stageStats').innerHTML = `Punkty: <b>${g.score}</b> &nbsp; 🐔 kury: <b>${g.stats.hens}</b> &nbsp; 🐣 kurczaki: <b>${g.stats.chicks}</b>`;
    this.$('#stageNextName').textContent = next.name;
    this.$('#stageNextInfo').textContent = next.intro;
    this.screen('stage');
  }

  gameOver(g, best, isRecord) {
    this.el.overScore.textContent = g.score;
    this.el.overStats.innerHTML =
      `🐔 Zapłodnione kury: <b>${g.stats.hens}</b><br>🐣 Wyklute kurczaki: <b>${g.stats.chicks}</b><br>` +
      `🦊 Przegonione lisy: <b>${g.stats.foxes || 0}</b> &nbsp; porwane kury: <b>${g.stats.lost || 0}</b><br>` +
      `🔒 Odsiadki w karcerze: <b>${g.stats.jailed}</b><br>🏁 ${g.levelName}${g.levelIdx > 0 ? ' · fala ' + g.wave : ''}`;
    this.el.best.textContent = isRecord ? '🏆 NOWY REKORD!' : 'Rekord: ' + best;
    this.screen('over');
  }
}
