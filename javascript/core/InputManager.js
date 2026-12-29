export class InputManager {
  constructor() {
    this.keysDown = new Set();
    this.handleKeyDown = (event) => this.keysDown.add(event.code);
    this.handleKeyUp = (event) => this.keysDown.delete(event.code);
    this.handleBlur = () => this.keysDown.clear();

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
  }

  isDown(code) {
    return this.keysDown.has(code);
  }

  destroy() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    this.keysDown.clear();
  }
}
