import { Scene } from "../core/Scene.js";

export class GameScene extends Scene {
  render(context, width, height) {
    context.fillStyle = "#15252d";
    context.fillRect(0, 0, width, height);

    context.fillStyle = "#e8f1f2";
    context.font = "600 24px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("Your game starts here", width / 2, height / 2);
  }
}
