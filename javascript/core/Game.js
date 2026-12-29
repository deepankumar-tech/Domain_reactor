import { AudioManager } from "./AudioManager.js";
import { InputManager } from "./InputManager.js";
import { SceneManager } from "./SceneManager.js";

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    if (!this.context) {
      throw new Error("A 2D canvas context is not available.");
    }

    this.input = new InputManager();
    this.audio = new AudioManager();
    this.scenes = new SceneManager(this);
    this.running = false;
    this.frameId = null;
    this.previousTime = 0;

    this.handleResize = this.resize.bind(this);
    window.addEventListener("resize", this.handleResize);
    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.canvas);
    this.resize();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.previousTime = performance.now();
    this.frameId = requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  }

  destroy() {
    this.stop();
    this.audio.stopAll();
    window.removeEventListener("resize", this.handleResize);
    this.resizeObserver.disconnect();
    this.input.destroy();
    this.scenes.clear();
  }

  resize() {
    const bounds = this.canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(bounds.width * pixelRatio);
    this.canvas.height = Math.round(bounds.height * pixelRatio);
    this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    this.scenes.current?.resize(bounds.width, bounds.height);
  }

  frame = (time) => {
    if (!this.running) return;

    const deltaTime = Math.min((time - this.previousTime) / 1000, 0.1);
    this.previousTime = time;
    this.scenes.update(deltaTime);

    const bounds = this.canvas.getBoundingClientRect();
    this.context.clearRect(0, 0, bounds.width, bounds.height);
    this.scenes.render(this.context, bounds.width, bounds.height);

    this.frameId = requestAnimationFrame(this.frame);
  };
}
