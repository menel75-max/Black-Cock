// Proceduralne, komiksowe efekty dźwiękowe (Web Audio API).
// Każdy dźwięk można podmienić plikiem – patrz SFX_FILES w config.js.
// Głosy zwierząt (VOICE_SOUNDS) grają na jednym kanale: nigdy na siebie nie nachodzą,
// pierwszy włączony wybrzmiewa do końca, a kolejne w tym czasie są pomijane
// (pianie z opcją queue czeka na swoją kolej).
import { SFX_FILES, VOICE_SOUNDS, MUSIC, AMBIENT } from './config.js';

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.buffers = {};
    this.loops = {};
    this._lastPlay = {};
    this.voiceUntil = 0;     // do kiedy (ctx.currentTime) zajęty jest kanał głosów
    this.voiceQueued = null; // głos czekający na zwolnienie kanału
    this._voiceTimer = null;
  }

  // Musi być wywołane po geście użytkownika (klik / dotyk).
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      this.noiseBuf = this._makeNoise();
      this._initAmbient();
      this._loadAmbient();
      this._loadFiles();
      // iOS: tryb "playback" – dźwięk gry nie znika po przełączeniu wyciszenia w telefonie
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* brak API */ }
      // telefon potrafi zawiesić dźwięk (powiadomienie, rozmowa, przełączenie aplikacji):
      // przy każdym dotknięciu / powrocie na kartę wznawiamy kontekst audio
      const wake = () => this.resume();
      for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, wake, true);
      // karta w tle: wstrzymujemy cały dźwięk (tło kur nie gra, gdy gra jest niewidoczna)
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.ctx.suspend(); else wake(); });
      this.ctx.onstatechange = () => { if (this.ctx.state !== 'running' && !document.hidden) wake(); };
    }
    this.resume();
    this._attachMusic();
  }

  // wznowienie kontekstu audio ('suspended' na Androidzie, 'interrupted' na iPhonie)
  resume() {
    if (!this.ctx || this.ctx.state === 'running' || this.ctx.state === 'closed') return;
    const pr = this.ctx.resume();
    if (pr && pr.catch) pr.catch(() => { /* czeka na gest */ });
  }

  // ---------------------------------------------------------- muzyka (ekran tytułowy)
  // Element <audio> z pętlą. Po pierwszym geście podpinamy go do Web Audio, żeby
  // wyciszanie działało też na iPhonie (tam audio.volume jest tylko do odczytu).
  initMusic() {
    if (!MUSIC.file || this.music) return;
    const a = this.music = new Audio(MUSIC.file);
    a.loop = true;
    a.preload = 'auto';
    a.volume = MUSIC.volume;
    this.musicWanted = false;
    try { this.musicEnabled = localStorage.getItem('blackcock_music') !== '0'; } catch (e) { this.musicEnabled = true; }
    // przeglądarki blokują autoodtwarzanie – startujemy przy pierwszym dotknięciu/klawiszu
    const retry = () => { if (this.musicWanted && this.musicEnabled && a.paused) this._playMusicEl(); };
    for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, retry, true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) a.pause();
      else if ((this.musicWanted && this.musicEnabled) || this.musicKeepAlive) this._playMusicEl();
    });
  }

  _attachMusic() {
    if (!this.ctx || !this.music || this.musicGain) return;
    try {
      const src = this.ctx.createMediaElementSource(this.music);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicWanted ? (this.musicLevel ?? 1) : 0;
      this.music.volume = MUSIC.volume;
      src.connect(this.musicGain).connect(this.ctx.destination);
    } catch (e) { this.musicGain = null; }
  }

  _playMusicEl() {
    const pr = this.music.play();
    if (pr && pr.catch) pr.catch(() => { /* czeka na gest użytkownika */ });
  }

  // level: 1 = ekran tytułowy
  playMusic(level = 1) {
    if (!this.music) return;
    if (this.musicKeepAlive) { try { this.music.currentTime = 0; } catch (e) { /* jeszcze nie wczytane */ } }
    this.musicWanted = true;
    this.musicKeepAlive = false;
    this.musicLevel = level;
    clearInterval(this._fadeIv); clearTimeout(this._fadeTo);
    if (this.musicGain) {
      const g = this.musicGain.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(level, t);
    }
    this.music.volume = MUSIC.volume * (this.musicGain ? 1 : level);
    this.music.muted = this.muted;
    if (this.musicEnabled && this.music.paused) this._playMusicEl();
    else if (!this.musicEnabled && !this.music.paused) this.music.pause(); // koniec bezgłośnego podtrzymania
  }

  // przycisk MUZYKA na ekranie tytułowym (wybór zapamiętywany)
  toggleMusic() {
    if (!this.music) return false;
    this.musicEnabled = !this.musicEnabled;
    try { localStorage.setItem('blackcock_music', this.musicEnabled ? '1' : '0'); } catch (e) { /* brak storage */ }
    if (this.musicEnabled) { if (this.musicWanted) this.playMusic(this.musicLevel ?? 1); }
    else if (!this.musicKeepAlive) this.music.pause();
    return this.musicEnabled;
  }

  // płynna zmiana głośności muzyki (np. ściszenie do tła przy starcie gry)
  setMusicLevel(level, sec = 1) {
    if (!this.music) return;
    this.musicLevel = level;
    if (!this.musicWanted || this.music.paused) { this.playMusic(level); return; }
    if (this.musicGain) {
      const g = this.musicGain.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(level, t + sec);
    } else this.music.volume = MUSIC.volume * level;
  }

  // chwilowe przyciszenie muzyki pod pianie koguta, potem powrót do poziomu tła
  duckMusic(dur) {
    if (!this.musicGain || !this.musicWanted) return;
    const g = this.musicGain.gain, t = this.ctx.currentTime, lv = this.musicLevel ?? 1;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(lv * MUSIC.duck, t + 0.12);
    g.setValueAtTime(lv * MUSIC.duck, t + dur);
    g.linearRampToValueAtTime(lv, t + dur + 0.8);
  }

  // stopniowe wyciszenie i zatrzymanie
  fadeOutMusic(sec = MUSIC.fadeOut) {
    const a = this.music;
    if (!a) return;
    this.musicWanted = false;
    clearInterval(this._fadeIv); clearTimeout(this._fadeTo);
    if (a.paused) {
      // muzyka wyłączona albo jeszcze nie ruszyła: i tak puszczamy element bezgłośnie (patrz niżej)
      if (this.musicGain) { this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime); this.musicGain.gain.value = 0; this.musicKeepAlive = true; this._playMusicEl(); }
      return;
    }
    if (this.musicGain) {
      const g = this.musicGain.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + sec);
    } else {
      const v0 = a.volume, t0 = performance.now();
      this._fadeIv = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / (sec * 1000));
        a.volume = v0 * (1 - k);
        if (k >= 1) clearInterval(this._fadeIv);
      }, 50);
    }
    // Gdy muzyka idzie przez Web Audio, po wyciszeniu NIE zatrzymujemy elementu – gra dalej
    // z głośnością 0. Zatrzymanie <audio> na telefonie zmienia tryb dźwięku (iPhone przechodzi
    // na tryb respektujący wyciszenie, Android oddaje fokus audio) i efekty gry cichną albo rwą się.
    this.musicKeepAlive = !!this.musicGain;
    this._fadeTo = setTimeout(() => {
      if (this.musicWanted) return;
      if (this.musicKeepAlive) { this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime); this.musicGain.gain.value = 0; }
      else { a.pause(); a.currentTime = 0; }
    }, sec * 1000 + 80);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    if (this.music) this.music.muted = this.muted;
    return this.muted;
  }

  // ---------------------------------------------------------- tło podwórka (ciągłe gdakanie)
  // Dwa wzmacniacze po kolei: ambLevel (ile kur / start / stop) i ambDuck (przyciszanie pod głosy).
  // Wszystkie zmiany głośności są płynne – nic nie urywa się do zera.
  _initAmbient() {
    const c = this.ctx;
    this.ambLevel = c.createGain(); this.ambLevel.gain.value = 0;
    this.ambDuck = c.createGain(); this.ambDuck.gain.value = 1;
    this.ambLevel.connect(this.ambDuck).connect(this.master);
    this.ambTarget = 0;
  }

  async _loadAmbient() {
    if (!AMBIENT || !AMBIENT.file) return;
    try {
      const res = await fetch(AMBIENT.file);
      if (!res.ok) throw new Error(res.status);
      const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
      // MP3 dokleja na początku i końcu ciszę – pętla omija ją, żeby nie było przerwy
      const d = buf.getChannelData(0); let a = 0, b = d.length - 1;
      while (a < b && Math.abs(d[a]) < 1e-4) a++;
      while (b > a && Math.abs(d[b]) < 1e-4) b--;
      this.ambBuf = buf; this.ambLoop = [a / buf.sampleRate, (b + 1) / buf.sampleRate];
      if (this.ambWanted) this._startAmbientSrc();
    } catch (e) { console.warn('SFX: nie udało się wczytać', AMBIENT.file); }
  }

  get ambientOn() { return !!this.ambBuf; }

  _startAmbientSrc() {
    if (this.ambSrc || !this.ambBuf) return;
    const s = this.ambSrc = this.ctx.createBufferSource();
    s.buffer = this.ambBuf; s.loop = true;
    s.loopStart = this.ambLoop[0]; s.loopEnd = this.ambLoop[1];
    s.connect(this.ambLevel);
    // za każdym razem od innego miejsca nagrania
    s.start(0, this.ambLoop[0] + Math.random() * (this.ambLoop[1] - this.ambLoop[0]));
    this._rampAmb(this.ambTarget, AMBIENT.fadeIn);
  }

  _rampAmb(v, sec) {
    const g = this.ambLevel.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + sec);
  }

  startAmbient() {
    if (!this.ctx || !this.ambLevel) return;
    clearTimeout(this._ambStopTo);
    this.ambWanted = true;
    this.ambTarget = AMBIENT.volume * 0.6;
    if (this.ambSrc) this._rampAmb(this.ambTarget, AMBIENT.fadeIn);
    else this._startAmbientSrc();
  }

  stopAmbient(sec = AMBIENT.fadeOut) {
    if (!this.ctx || !this.ambLevel) return;
    this.ambWanted = false;
    if (!this.ambSrc) return;
    this._rampAmb(0, sec);
    clearTimeout(this._ambStopTo);
    this._ambStopTo = setTimeout(() => {
      if (this.ambWanted || !this.ambSrc) return;
      try { this.ambSrc.stop(); } catch (e) { /* już zatrzymane */ }
      this.ambSrc.disconnect(); this.ambSrc = null;
    }, sec * 1000 + 100);
  }

  // głośność tła zależna od liczby kur na podwórku (0..1), zmieniana powoli
  setAmbientAmount(k) {
    if (!this.ambSrc || !this.ambWanted) return;
    const v = AMBIENT.volume * k;
    if (Math.abs(v - this.ambTarget) < 0.02) return;
    this.ambTarget = v;
    const g = this.ambLevel.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + 1.5);
  }

  // łagodne przyciszenie tła na czas głosu i płynny powrót
  _duckAmbient(dur) {
    if (!this.ambDuck) return;
    const g = this.ambDuck.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(AMBIENT.duck, t + 0.35);
    g.setValueAtTime(AMBIENT.duck, t + Math.max(0.35, dur - 0.2));
    g.linearRampToValueAtTime(1, t + dur + 1.4);
  }

  async _loadFiles() {
    for (const [name, url] of Object.entries(SFX_FILES)) {
      if (!url) continue;
      try {
        const urls = Array.isArray(url) ? url : [url];
        const bufs = [];
        for (const u of urls) {
          const res = await fetch(u);
          if (!res.ok) throw new Error(res.status);
          bufs.push(await this.ctx.decodeAudioData(await res.arrayBuffer()));
        }
        this.buffers[name] = bufs;
      } catch (e) { console.warn('SFX: nie udało się wczytać', url); }
    }
  }

  _makeNoise() {
    const len = this.ctx.sampleRate * 1.5;
    const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  // Główne wejście: play('crow') itd. Throttle zapobiega "karabinowi" dźwięków.
  play(name, opts = {}) {
    if (!this.ctx || this.muted) return;
    if (name === 'henCalm' && this.ambientOn) return; // spokojne kury słychać w ciągłym tle
    if (VOICE_SOUNDS[name]) return this._voice(name, opts);
    const now = this.ctx.currentTime;
    const gap = opts.minGap ?? 0.04;
    if (this._lastPlay[name] && now - this._lastPlay[name] < gap) return;
    this._lastPlay[name] = now;
    if (this.buffers[name]) { this._playBuf(name, opts.vol); return; }
    const fn = this['_' + name];
    if (fn) fn.call(this, now, opts);
  }

  get voiceBusy() { return !!this.ctx && this.ctx.currentTime < this.voiceUntil; }

  _playBuf(name, vol = 1) {
    const list = this.buffers[name];
    const buf = list[Math.random() * list.length | 0];
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    const g = this.ctx.createGain(); g.gain.value = vol;
    s.connect(g).connect(this.master); s.start();
    this._lastSrc = s;
    return buf.duration;
  }

  // Kanał głosów: jeden dźwięk naraz, bez przerywania.
  // Wyjątek: opts.priority (KUKURYKU gracza) ucina bieżący głos i przycisza muzykę.
  _voice(name, opts) {
    const now = this.ctx.currentTime;
    if (opts.priority && now < this.voiceUntil) {
      try { this.voiceSrc && this.voiceSrc.stop(); } catch (e) { /* już skończony */ }
      this.voiceUntil = 0; this.voiceQueued = null;
    }
    if (now < this.voiceUntil) {
      if (opts.queue && !this.voiceQueued && this.voiceUntil - now < 3.5) this.voiceQueued = name;
      return;
    }
    const def = VOICE_SOUNDS[name];
    if (def.idleGap && now - this.voiceUntil < def.idleGap) return;
    let dur;
    this._lastSrc = null;
    if (this.buffers[name]) dur = this._playBuf(name, opts.vol ?? def.vol ?? 1);
    else {
      // brak pliku – proceduralny zamiennik o znanej długości
      const fn = this['_' + def.fallback];
      if (!fn) return;
      fn.call(this, now, { ...def, ...opts });
      dur = def.fallback === 'crow' ? 0.9 : def.fallback === 'yip' ? 0.35 : (def.count || 3) * 0.13 + 0.15;
    }
    this.voiceSrc = this._lastSrc;
    this.voiceUntil = now + dur + 0.05;
    this._duckAmbient(dur);
    if (opts.priority) this.duckMusic(dur);
    clearTimeout(this._voiceTimer);
    this._voiceTimer = setTimeout(() => {
      const q = this.voiceQueued; this.voiceQueued = null;
      if (q) this.play(q);
    }, (dur + 0.07) * 1000);
  }

  // ---------------------------------------------------------- narzędzia
  _osc(type, freq, t, dur, vol, dest) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest || this.master);
    o.start(t); o.stop(t + dur + 0.05);
    return { o, g };
  }
  _noise(t, dur, vol, filterType = 'bandpass', freq = 1000, q = 1) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
    return { s, f, g };
  }

  // ---------------------------------------------------------- dźwięki
  // Pianie koguta: piłokształtny z konturem wysokości + formant + vibrato (FM).
  _crow(t) {
    const segs = [[0, 0.12, 520, 760], [0.14, 0.12, 640, 880], [0.28, 0.55, 900, 560]];
    for (const [off, dur, f0, f1] of segs) {
      const st = t + off;
      const o = this.ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0, st);
      o.frequency.linearRampToValueAtTime(f1 * 1.05, st + dur * 0.4);
      o.frequency.exponentialRampToValueAtTime(f1, st + dur);
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = 28;
      const lg = this.ctx.createGain(); lg.gain.value = 22; lfo.connect(lg).connect(o.frequency);
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 2.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.45, st + 0.02);
      g.gain.setValueAtTime(0.4, st + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
      o.connect(bp).connect(g).connect(this.master);
      o.start(st); lfo.start(st); o.stop(st + dur + 0.05); lfo.stop(st + dur + 0.05);
    }
  }
  // pęknięcie serduszka: ostry trzask szumu + opadający "krak" + głuche tąpnięcie
  _crack(t) {
    const c = this.ctx;
    const n = c.createBufferSource(); n.buffer = this.noiseBuf;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    const gn = c.createGain();
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.9, t + 0.004);
    gn.gain.exponentialRampToValueAtTime(0.25, t + 0.05); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    n.connect(hp).connect(gn).connect(this.master); n.start(t, Math.random()); n.stop(t + 0.25);
    // drugi, krótszy trzask (pękanie "na raty")
    const n2 = c.createBufferSource(); n2.buffer = this.noiseBuf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 1.5;
    const g2 = c.createGain();
    g2.gain.setValueAtTime(0.0001, t + 0.07); g2.gain.exponentialRampToValueAtTime(0.6, t + 0.075); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    n2.connect(bp).connect(g2).connect(this.master); n2.start(t + 0.07, Math.random()); n2.stop(t + 0.2);
    this._osc('square', 900, t, 0.06, 0.1);
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
    const go = c.createGain(); go.gain.setValueAtTime(0.6, t); go.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(go).connect(this.master); o.start(t); o.stop(t + 0.32);
  }

  // krótkie, piskliwe szczeknięcie lisa: dwa "jip!"
  _yip(t) {
    for (let i = 0; i < 2; i++) {
      const st = t + i * 0.16;
      const o = this.ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(900, st); o.frequency.exponentialRampToValueAtTime(1500, st + 0.03); o.frequency.exponentialRampToValueAtTime(520, st + 0.12);
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.35, st + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.13);
      o.connect(bp).connect(g).connect(this.master);
      o.start(st); o.stop(st + 0.15);
    }
  }

  // Gdakanie: krótkie impulsy FM o opadającej wysokości.
  _cluck(t, o = {}) {
    const n = o.count || 3;
    const base = o.pitch || 1;
    for (let i = 0; i < n; i++) {
      const st = t + i * 0.11 + Math.random() * 0.03;
      const car = this.ctx.createOscillator(); car.type = 'square';
      const mod = this.ctx.createOscillator(); const mg = this.ctx.createGain();
      const f = (i === n - 1 ? 620 : 470) * base;
      car.frequency.setValueAtTime(f, st); car.frequency.exponentialRampToValueAtTime(f * 0.6, st + 0.08);
      mod.frequency.value = f * 1.5; mg.gain.value = f * 0.8; mod.connect(mg).connect(car.frequency);
      const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 3;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.3, st + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.09);
      car.connect(bp).connect(g).connect(this.master);
      car.start(st); mod.start(st); car.stop(st + 0.12); mod.stop(st + 0.12);
    }
  }
  // Sprężyna "boing".
  _boing(t) {
    const o = this.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.08); o.frequency.exponentialRampToValueAtTime(240, t + 0.3);
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 32; const lg = this.ctx.createGain(); lg.gain.value = 60;
    lfo.connect(lg).connect(o.frequency);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g).connect(this.master); o.start(t); lfo.start(t); o.stop(t + 0.35); lfo.stop(t + 0.35);
  }
  // Szybkie bębnienie (pojedyncze uderzenie – wywoływane w pętli).
  _drum(t) {
    this._osc('triangle', 140 + Math.random() * 40, t, 0.07, 0.4);
    this._noise(t, 0.04, 0.2, 'highpass', 3000);
  }
  _hatch(t) {
    this._noise(t, 0.06, 0.4, 'highpass', 2500);
    this._noise(t + 0.07, 0.05, 0.3, 'highpass', 3000);
    [880, 1100, 1320, 1760].forEach((f, i) => this._osc('square', f, t + 0.12 + i * 0.07, 0.09, 0.12));
  }
  _peep(t) {
    const o = this.ctx.createOscillator(); o.type = 'sine';
    const f = 2400 + Math.random() * 600;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.35, t + 0.06); o.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.12);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.15);
  }
  // Syrena alarmowa dwutonowa.
  _alarm(t) {
    const o = this.ctx.createOscillator(); o.type = 'sawtooth';
    for (let i = 0; i < 6; i++) o.frequency.setValueAtTime(i % 2 ? 620 : 880, t + i * 0.16);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
    g.gain.setValueAtTime(0.22, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    o.connect(lp).connect(g).connect(this.master); o.start(t); o.stop(t + 1.05);
  }
  // Wściekły pomruk gospodarza.
  _grumble(t) {
    const o = this.ctx.createOscillator(); o.type = 'sawtooth';
    const dur = 0.5 + Math.random() * 0.3;
    o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(140, t + dur * 0.3); o.frequency.linearRampToValueAtTime(80, t + dur);
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 9; const lg = this.ctx.createGain(); lg.gain.value = 18; lfo.connect(lg).connect(o.frequency);
    const f1 = this.ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 600; f1.Q.value = 1.5;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f1).connect(g).connect(this.master); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }
  // Tupot ciężkich butów.
  _step(t, o = {}) {
    const v = o.vol ?? 0.5;
    const s = this._osc('sine', 75, t, 0.12, v);
    s.o.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    this._noise(t, 0.06, v * 0.35, 'lowpass', 500);
  }
  // Zatrzaśnięcie metalowej kłódki.
  _lock(t) {
    this._noise(t, 0.05, 0.7, 'highpass', 1800);
    [1250, 1870, 2630, 3400].forEach((f, i) => this._osc('square', f, t + 0.01, 0.25 - i * 0.04, 0.08));
    const s = this._osc('triangle', 220, t + 0.08, 0.3, 0.4);
    s.o.frequency.exponentialRampToValueAtTime(110, t + 0.35);
    this._noise(t + 0.09, 0.15, 0.5, 'bandpass', 900, 4);
  }
  _rattle(t) {
    for (let i = 0; i < 3; i++) this._noise(t + i * 0.05, 0.04, 0.25, 'bandpass', 2400 + Math.random() * 800, 6);
  }
  _point(t) {
    this._osc('square', 988, t, 0.07, 0.12);
    this._osc('square', 1319, t + 0.07, 0.14, 0.12);
  }
  _click(t) { this._osc('triangle', 660, t, 0.06, 0.25); }
  _sigh(t) {
    const n = this._noise(t, 0.8, 0.3, 'bandpass', 900, 1.5);
    n.f.frequency.exponentialRampToValueAtTime(300, t + 0.8);
  }
  _gameover(t) {
    [392, 370, 349, 262].forEach((f, i) => {
      const s = this._osc('sawtooth', f, t + i * 0.28, i === 3 ? 0.8 : 0.26, 0.18);
      if (i === 3) s.o.frequency.linearRampToValueAtTime(200, t + i * 0.28 + 0.8);
    });
  }
  _whoosh(t) {
    const n = this._noise(t, 0.25, 0.3, 'bandpass', 600, 2);
    n.f.frequency.exponentialRampToValueAtTime(2500, t + 0.25);
  }
}
