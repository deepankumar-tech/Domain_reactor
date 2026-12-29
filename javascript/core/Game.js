import { AudioManager } from "./AudioManager.js";
import { InputManager } from "./InputManager.js";
import { SceneManager } from "./SceneManager.js";

const MAX_PIXEL_RATIO = 2;
const MAX_CANVAS_PIXEL_COUNT = 16_777_216;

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
    this.paused = false;
    this.frameId = null;
    this.previousTime = 0;
    this.width = 0;
    this.height = 0;
    this.pixelRatio = 0;

    this.handleResize = this.resize.bind(this);
    window.addEventListener("resize", this.handleResize);
    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.canvas);
    this.resize();
  }

  start() {
    if (this.running) return;
    this.paused = false;
    this.running = true;
    this.previousTime = performance.now();
    this.frameId = requestAnimationFrame(this.frame);
  }

  pause() {
    if (!this.running) return false;
    this.running = false;
    this.paused = true;
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
    this.audio.pause();
    return true;
  }

  resume() {
    if (!this.paused) return false;
    this.paused = false;
    this.running = true;
    this.previousTime = performance.now();
    this.audio.resume();
    this.frameId = requestAnimationFrame(this.frame);
    return true;
  }

  stop() {
    this.running = false;
    this.paused = false;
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
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      MAX_PIXEL_RATIO,
      Math.sqrt(MAX_CANVAS_PIXEL_COUNT / Math.max(1, width * height)),
    );
    const canvasWidth = Math.round(width * pixelRatio);
    const canvasHeight = Math.round(height * pixelRatio);
    const sizeChanged = width !== this.width || height !== this.height;
    const ratioChanged = pixelRatio !== this.pixelRatio;
    const bitmapChanged = canvasWidth !== this.canvas.width || canvasHeight !== this.canvas.height;

    if (!sizeChanged && !ratioChanged && !bitmapChanged) return;

    if (canvasWidth !== this.canvas.width) this.canvas.width = canvasWidth;
    if (canvasHeight !== this.canvas.height) this.canvas.height = canvasHeight;
    this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    this.width = width;
    this.height = height;
    this.pixelRatio = pixelRatio;
    if (sizeChanged) this.scenes.current?.resize(width, height);
  }

  frame = (time) => {
    if (!this.running) return;

    const deltaTime = Math.max(0, Math.min((time - this.previousTime) / 1000, 0.1));
    this.previousTime = time;
    this.scenes.update(deltaTime);

    this.context.clearRect(0, 0, this.width, this.height);
    this.scenes.render(this.context, this.width, this.height);

    this.frameId = requestAnimationFrame(this.frame);
  };
}
