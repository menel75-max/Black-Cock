// Klawiatura (WSAD / strzałki / spacja / C / J) + wirtualny joystick + przycisk akcji.
export class Input {
  constructor() {
    this.keys = new Set();
    this.joy = { x: 0, y: 0, active: false };
    this.move = { x: 0, y: 0 };
    this._action = false;
    this.onPause = null;

    window.addEventListener('keydown', (e) => {
      const k = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k)) e.preventDefault();
      if (k === 'Space' || k === 'Enter' || k === 'KeyE') { if (!e.repeat) this._action = true; }
      if ((k === 'KeyC' || k === 'KeyQ') && !e.repeat) this._crow = true;
      if ((k === 'KeyJ' || k === 'KeyX' || k === 'ShiftLeft' || k === 'ShiftRight') && !e.repeat) this._jump = true;
      if ((k === 'Escape' || k === 'KeyP') && this.onPause) this.onPause();
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  pressAction() { this._action = true; }
  pressCrow() { this._crow = true; }
  pressJump() { this._jump = true; }
  consumeJump() { const a = this._jump; this._jump = false; return a; }
  consumeCrow() { const a = this._crow; this._crow = false; return a; }
  consumeAction() { const a = this._action; this._action = false; return a; }

  update() {
    const K = this.keys;
    let x = 0, y = 0;
    if (K.has('ArrowLeft') || K.has('KeyA')) x -= 1;
    if (K.has('ArrowRight') || K.has('KeyD')) x += 1;
    if (K.has('ArrowUp') || K.has('KeyW')) y -= 1;
    if (K.has('ArrowDown') || K.has('KeyS')) y += 1;
    if (x || y) { const l = Math.hypot(x, y); x /= l; y /= l; }
    if (this.joy.active) { x = this.joy.x; y = this.joy.y; }
    this.move.x = x; this.move.y = y;
  }

  // Podpięcie wirtualnego joysticka (element bazy + gałka).
  bindJoystick(base, knob) {
    let id = null;
    const set = (e) => {
      const r = base.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const max = r.width * 0.38;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > max) { dx *= max / d; dy *= max / d; }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      const m = Math.hypot(dx, dy) / max;
      const dead = 0.12;
      if (m < dead) { this.joy.x = this.joy.y = 0; }
      else { const k = ((m - dead) / (1 - dead)) / m; this.joy.x = (dx / max) * k; this.joy.y = (dy / max) * k; }
    };
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null; this.joy.active = false; this.joy.x = this.joy.y = 0;
      knob.style.transform = 'translate(-50%, -50%)';
      base.classList.remove('active');
    };
    base.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      id = e.pointerId; base.setPointerCapture(id);
      this.joy.active = true; base.classList.add('active'); set(e);
    });
    base.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
  }
}
