// Interfejs w DOM nałożony na canvas: HUD, joystick, przycisk akcji, ekrany.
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
    };
    this._lives = -1;

    const tap = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
    tap(this.el.play, () => game.start());
    tap(this.el.restart, () => game.start());
    tap(this.el.menuBtn, () => game.toMenu());
    tap(this.el.resume, () => game.togglePause());
    tap(this.el.pauseBtn, () => game.togglePause());
    tap(this.el.muteBtn, () => {
      const m = game.sound.toggleMute();
      this.el.muteBtn.textContent = m ? '🔇' : '🔊';
    });
    tap(this.el.action, () => { game.sound.unlock(); game.input.pressAction(); this.el.action.classList.add('pressed'); setTimeout(() => this.el.action.classList.remove('pressed'), 120); });
    game.input.bindJoystick(this.el.joy, this.el.knob);
    game.input.onPause = () => game.togglePause();
  }

  setLoading(p) { this.el.loadBar.style.width = Math.round(p * 100) + '%'; }

  ready(assets) {
    this.el.loading.classList.add('hidden');
    this.el.play.classList.remove('hidden');
    const sp = assets.images.splash;
    this.el.splashImg.src = sp instanceof HTMLCanvasElement ? sp.toDataURL() : sp.src;
    const r = assets.images.rooster;
    this.roosterIcon = r instanceof HTMLCanvasElement ? r.toDataURL() : r.src;
    this.$('#actionImg').src = this.roosterIcon;
    if (assets.placeholders.length) {
      this.el.placeholderNote.textContent = 'Placeholdery dla: ' + assets.placeholders.join(', ') + ' (wgraj PNG do /assets/)';
      this.el.placeholderNote.classList.remove('hidden');
    }
  }

  screen(name) {
    this.el.splash.classList.toggle('hidden', name !== 'menu');
    this.el.over.classList.toggle('hidden', name !== 'over');
    this.el.pause.classList.toggle('hidden', name !== 'pause');
    const playing = name === 'play' || name === 'pause';
    this.el.hud.classList.toggle('hidden', !playing);
    this.el.action.classList.toggle('hidden', !playing);
    this.el.joy.classList.toggle('hidden', !playing);
    if (name !== 'play') this.showJail(false);
  }

  updateHud(g) {
    this.el.score.textContent = g.score;
    this.el.hens.textContent = g.stats.hens;
    this.el.chicks.textContent = g.stats.chicks;
    this.el.wave.textContent = 'FALA ' + g.wave;
    if (this._lives !== g.lives) {
      this._lives = g.lives;
      this.el.lives.innerHTML = '';
      for (let i = 0; i < g.maxLives; i++) {
        const im = document.createElement('img');
        im.src = this.roosterIcon;
        if (i >= g.lives) im.className = 'lost';
        this.el.lives.appendChild(im);
      }
      this.el.lives.classList.remove('bump'); void this.el.lives.offsetWidth; this.el.lives.classList.add('bump');
    }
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

  gameOver(g, best, isRecord) {
    this.el.overScore.textContent = g.score;
    this.el.overStats.innerHTML =
      `🐔 Zapłodnione kury: <b>${g.stats.hens}</b><br>🐣 Wyklute kurczaki: <b>${g.stats.chicks}</b><br>` +
      `🔒 Odsiadki w karcerze: <b>${g.stats.jailed}</b><br>🌊 Fala: <b>${g.wave}</b>`;
    this.el.best.textContent = isRecord ? '🏆 NOWY REKORD!' : 'Rekord: ' + best;
    this.screen('over');
  }
}
