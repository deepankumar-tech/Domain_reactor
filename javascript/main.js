import { Game } from "./core/Game.js";
import { GameScene } from "./scenes/GameScene.js";

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('Required canvas "#game-canvas" was not found.');
}

const game = new Game(canvas);
game.scenes.change(new GameScene());
game.start();

window.addEventListener("pagehide", () => game.destroy(), { once: true });
