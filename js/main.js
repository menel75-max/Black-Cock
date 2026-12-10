// Punkt wejścia.
import { Game } from './Game.js';

const root = document.getElementById('app');
if (!window.PIXI) {
  root.innerHTML = '<p style="color:#fff;padding:2em">Nie udało się wczytać PixiJS (lib/pixi.min.js).</p>';
} else {
  const game = new Game();
  window.__game = game; // do debugowania w konsoli
  game.init(root).catch((e) => {
    console.error(e);
    root.insertAdjacentHTML('beforeend', `<p class="err">Błąd uruchomienia: ${e.message}</p>`);
  });
}
