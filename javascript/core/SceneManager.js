export class SceneManager {
  constructor(game) {
    this.game = game;
    this.current = null;
  }

  change(scene) {
    this.current?.exit();
    this.current = scene;
    this.current.game = this.game;
    this.current.enter();
    this.current.resize(
      this.game.canvas.clientWidth,
      this.game.canvas.clientHeight,
    );
  }

  update(deltaTime) {
    this.current?.update(deltaTime);
  }

  render(context, width, height) {
    this.current?.render(context, width, height);
  }

  clear() {
    this.current?.exit();
    this.current = null;
  }
}
