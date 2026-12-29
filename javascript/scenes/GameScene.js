import { Scene } from "../core/Scene.js";
import { Domino } from "../entities/Domino.js";
import { PhysicsSystem } from "../systems/PhysicsSystem.js";

const COLORS = {
  cyan: "#66e5d5",
};

function fillPolygon(context, points, fill, stroke, lineWidth = 1) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index][0], points[index][1]);
  }
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}

function drawStars(context, width, height, time) {
  for (let index = 0; index < 58; index += 1) {
    const x = ((index * 173) % 997) / 997 * width;
    const y = ((index * 89) % 547) / 1000 * height;
    const twinkle = 0.3 + (Math.sin(time * 1.4 + index * 2.3) + 1) * 0.22;
    const radius = index % 9 === 0 ? 1.5 : 0.8;

    context.globalAlpha = twinkle;
    context.fillStyle = index % 5 === 0 ? COLORS.cyan : "#d9efff";
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
}

function drawReactor(context, x, y, radius, time) {
  const pulse = 1 + Math.sin(time * 1.3) * 0.035;
  const glow = context.createRadialGradient(x, y, radius * 0.12, x, y, radius * 2.8);
  glow.addColorStop(0, "rgb(80 235 220 / 22%)");
  glow.addColorStop(0.42, "rgb(45 145 194 / 12%)");
  glow.addColorStop(1, "rgb(15 31 51 / 0%)");
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, radius * 2.8, 0, Math.PI * 2);
  context.fill();

  context.save();
  context.translate(x, y);
  context.scale(1, 0.66);

  for (let ring = 0; ring < 3; ring += 1) {
    context.beginPath();
    context.ellipse(
      0,
      0,
      radius * (1.13 + ring * 0.39) * pulse,
      radius * (0.53 + ring * 0.19) * pulse,
      time * (ring % 2 === 0 ? 0.035 : -0.035),
      0,
      Math.PI * 2,
    );
    context.strokeStyle = `rgba(99, 222, 222, ${0.22 - ring * 0.045})`;
    context.lineWidth = ring === 0 ? 1.5 : 1;
    context.stroke();
  }

  context.rotate(time * 0.055);
  for (let spoke = 0; spoke < 8; spoke += 1) {
    context.rotate(Math.PI / 4);
    context.beginPath();
    context.moveTo(radius * 0.76, 0);
    context.lineTo(radius * 1.43, 0);
    context.strokeStyle = "rgba(98, 204, 220, 0.24)";
    context.lineWidth = 1;
    context.stroke();
  }
  context.restore();

  const core = context.createRadialGradient(
    x - radius * 0.2,
    y - radius * 0.22,
    radius * 0.025,
    x,
    y,
    radius * pulse,
  );
  core.addColorStop(0, "#e1fff7");
  core.addColorStop(0.12, "#89f8e6");
  core.addColorStop(0.4, "#278b9d");
  core.addColorStop(0.76, "#10283b");
  core.addColorStop(1, "#0b1725");
  context.fillStyle = core;
  context.beginPath();
  context.arc(x, y, radius * pulse, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "rgba(162, 255, 242, 0.7)";
  context.lineWidth = 1.5;
  context.stroke();

  context.fillStyle = "rgba(194, 255, 246, 0.62)";
  context.beginPath();
  context.arc(x, y, radius * 0.055, 0, Math.PI * 2);
  context.fill();
}

function drawWall(context, width, height, floorY, time) {
  const wallGradient = context.createLinearGradient(0, height * 0.1, 0, floorY);
  wallGradient.addColorStop(0, "#0b1826");
  wallGradient.addColorStop(0.57, "#152b3a");
  wallGradient.addColorStop(1, "#1c3442");
  context.fillStyle = wallGradient;
  context.fillRect(0, height * 0.09, width, floorY - height * 0.09);

  const horizon = context.createLinearGradient(0, height * 0.55, 0, floorY);
  horizon.addColorStop(0, "rgba(20, 66, 79, 0)");
  horizon.addColorStop(1, "rgba(52, 133, 140, 0.19)");
  context.fillStyle = horizon;
  context.fillRect(0, height * 0.55, width, floorY - height * 0.55);

  for (let index = 0; index < 19; index += 1) {
    const x = (index / 18) * width;
    const skylineHeight = height * (0.045 + ((index * 31) % 7) * 0.009);
    context.fillStyle = index % 2 === 0 ? "#0b1c29" : "#102331";
    context.fillRect(x, floorY - skylineHeight, width / 24, skylineHeight);

    if (index % 2 === 0) {
      context.fillStyle = "rgba(96, 222, 208, 0.35)";
      context.fillRect(x + width * 0.009, floorY - skylineHeight + height * 0.012, 2, 2);
    }
  }

  context.strokeStyle = "rgba(95, 172, 190, 0.12)";
  context.lineWidth = 1;
  for (let index = 0; index <= 10; index += 1) {
    const x = (index / 10) * width;
    context.beginPath();
    context.moveTo(x, height * 0.14);
    context.lineTo(x, floorY);
    context.stroke();
  }

  for (const y of [height * 0.15, height * 0.57, floorY - height * 0.025]) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.strokeStyle = y === floorY - height * 0.025
      ? "rgba(95, 225, 214, 0.38)"
      : "rgba(114, 173, 190, 0.13)";
    context.stroke();
  }

  const columnWidth = Math.max(width * 0.018, 8);
  for (const x of [width * 0.065, width * 0.265, width * 0.735, width * 0.935]) {
    const column = context.createLinearGradient(x, 0, x + columnWidth, 0);
    column.addColorStop(0, "#142d3c");
    column.addColorStop(0.5, "#294756");
    column.addColorStop(1, "#102331");
    context.fillStyle = column;
    context.fillRect(x - columnWidth / 2, height * 0.12, columnWidth, floorY - height * 0.12);

    context.fillStyle = "rgba(96, 226, 214, 0.7)";
    context.shadowColor = COLORS.cyan;
    context.shadowBlur = 9;
    context.fillRect(x - 1, height * 0.19, 2, height * 0.07);
    context.shadowBlur = 0;
  }

  const warningPulse = 0.35 + (Math.sin(time * 2) + 1) * 0.12;
  context.globalAlpha = warningPulse;
  for (const x of [width * 0.045, width * 0.955]) {
    context.fillStyle = "#ffb663";
    context.fillRect(x - 2, height * 0.52, 4, height * 0.012);
  }
  context.globalAlpha = 1;
}

function drawPlatform(context, x, y, width, thickness, accent) {
  const depth = thickness * 0.62;
  const faceHeight = thickness * 0.95;

  fillPolygon(
    context,
    [
      [x, y],
      [x + width, y],
      [x + width + depth, y + depth * 0.72],
      [x + depth, y + depth * 0.72],
    ],
    "#284451",
    "rgba(129, 213, 216, 0.42)",
  );
  fillPolygon(
    context,
    [
      [x + depth, y + depth * 0.72],
      [x + width + depth, y + depth * 0.72],
      [x + width + depth, y + depth * 0.72 + faceHeight],
      [x + depth, y + depth * 0.72 + faceHeight],
    ],
    "#102330",
    "rgba(93, 171, 183, 0.3)",
  );

  context.fillStyle = accent;
  context.shadowColor = accent;
  context.shadowBlur = 10;
  context.fillRect(x + width * 0.12, y + 1, width * 0.76, 2);
  context.shadowBlur = 0;

  for (let index = 0; index < 4; index += 1) {
    context.fillStyle = index === 0 ? accent : "rgba(143, 191, 199, 0.25)";
    context.fillRect(
      x + depth + width * (0.12 + index * 0.18),
      y + depth * 0.72 + faceHeight * 0.43,
      Math.max(width * 0.045, 3),
      2,
    );
  }
}

function drawFloor(context, width, height, floorY) {
  const floor = context.createLinearGradient(0, floorY, 0, height);
  floor.addColorStop(0, "#19323e");
  floor.addColorStop(0.12, "#142a37");
  floor.addColorStop(1, "#08121e");
  context.fillStyle = floor;
  context.fillRect(0, floorY, width, height - floorY);

  context.save();
  context.beginPath();
  context.rect(0, floorY, width, height - floorY);
  context.clip();

  const vanishX = width * 0.5;
  for (let index = -8; index <= 8; index += 1) {
    const bottomX = vanishX + index * width * 0.105;
    context.beginPath();
    context.moveTo(vanishX + index * width * 0.012, floorY);
    context.lineTo(bottomX, height * 1.08);
    context.strokeStyle = index % 2 === 0
      ? "rgba(102, 202, 205, 0.13)"
      : "rgba(110, 169, 187, 0.07)";
    context.lineWidth = 1;
    context.stroke();
  }

  for (const progress of [0.25, 0.48, 0.73, 1]) {
    const y = floorY + (height - floorY) * progress;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.strokeStyle = progress === 0.25
      ? "rgba(108, 210, 210, 0.22)"
      : "rgba(111, 169, 183, 0.11)";
    context.stroke();
  }

  context.restore();

  context.fillStyle = "rgba(105, 235, 220, 0.48)";
  context.shadowColor = COLORS.cyan;
  context.shadowBlur = 12;
  context.fillRect(0, floorY - 1, width, 2);
  context.shadowBlur = 0;

  for (let index = 1; index < 12; index += 1) {
    const x = (index / 12) * width;
    context.fillStyle = index % 3 === 0 ? "#68e5d2" : "#546f7d";
    context.globalAlpha = index % 3 === 0 ? 0.7 : 0.4;
    context.fillRect(x, floorY + 9, Math.max(width * 0.008, 3), 2);
  }
  context.globalAlpha = 1;
}

export class GameScene extends Scene {
  constructor() {
    super();
    this.elapsedTime = 0;
    this.width = 0;
    this.height = 0;
    this.physics = new PhysicsSystem(0);
    this.rows = [];
    this.dominoWidth = 0;
    this.handlePointerDown = this.onPointerDown.bind(this);
    this.handleKeyDown = this.onKeyDown.bind(this);
  }

  enter() {
    this.game.canvas.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("keydown", this.handleKeyDown);
  }

  exit() {
    this.game.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    window.removeEventListener("keydown", this.handleKeyDown);
  }

  update(deltaTime) {
    this.elapsedTime += deltaTime;
    this.physics.step(deltaTime);
  }

  resize(width, height) {
    if (!width || !height || (width === this.width && height === this.height)) return;
    this.width = width;
    this.height = height;
    this.resetWorld();
  }

  resetWorld() {
    const width = this.width;
    const height = this.height;
    const floorY = height * 0.775;
    const leftPlatformX = width * 0.115;
    const leftPlatformWidth = width * 0.21;
    const leftPlatformThickness = height * 0.021;
    const rightPlatformX = width * 0.665;
    const rightPlatformWidth = width * 0.2;
    const rightPlatformThickness = height * 0.02;
    const centerPlatformX = width * 0.385;
    const centerPlatformWidth = width * 0.23;
    const centerPlatformThickness = height * 0.016;

    this.dominoWidth = Math.max(6, Math.min(13, width * 0.012));
    const dominoHeight = Math.max(34, Math.min(58, height * 0.078));
    this.physics = new PhysicsSystem(height * 2.8);
    this.rows = [];

    this.physics.addSurface(0, width, floorY);
    this.physics.addSurface(
      leftPlatformX,
      leftPlatformX + leftPlatformWidth + leftPlatformThickness * 0.62,
      height * 0.652 + leftPlatformThickness * 0.62 * 0.36,
    );
    this.physics.addSurface(
      rightPlatformX,
      rightPlatformX + rightPlatformWidth + rightPlatformThickness * 0.62,
      height * 0.616 + rightPlatformThickness * 0.62 * 0.36,
    );
    this.physics.addSurface(
      centerPlatformX,
      centerPlatformX + centerPlatformWidth + centerPlatformThickness * 0.62,
      height * 0.67 + centerPlatformThickness * 0.62 * 0.36,
    );

    this.addRow(width * 0.06, width * 0.94, floorY, dominoHeight);
    this.addRow(
      leftPlatformX,
      leftPlatformX + leftPlatformWidth,
      height * 0.652 + leftPlatformThickness * 0.62 * 0.36,
      dominoHeight,
    );
    this.addRow(
      rightPlatformX,
      rightPlatformX + rightPlatformWidth,
      height * 0.616 + rightPlatformThickness * 0.62 * 0.36,
      dominoHeight,
    );
    this.addRow(
      centerPlatformX,
      centerPlatformX + centerPlatformWidth,
      height * 0.67 + centerPlatformThickness * 0.62 * 0.36,
      dominoHeight,
    );
  }

  addRow(left, right, surfaceY, dominoHeight) {
    const spacing = this.dominoWidth * 2;
    const margin = this.dominoWidth * 1.25;
    const availableWidth = Math.max(0, right - left - margin * 2);
    const count = Math.max(2, Math.floor(availableWidth / spacing) + 1);
    const occupiedWidth = (count - 1) * spacing;
    const firstX = (left + right - occupiedWidth) / 2;
    const row = [];

    for (let index = 0; index < count; index += 1) {
      row.push(this.physics.addBody(new Domino({
        x: firstX + index * spacing,
        y: surfaceY - dominoHeight / 2,
        width: this.dominoWidth,
        height: dominoHeight,
        chainIndex: index,
        chainLength: count,
      })));
    }

    this.rows.push(row);
  }

  onPointerDown(event) {
    if (!this.game.running || !event.isPrimary || event.button !== 0) return;

    const bounds = this.game.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = (event.clientX - bounds.left) * (this.width / bounds.width);
    const y = (event.clientY - bounds.top) * (this.height / bounds.height);
    const domino = this.physics.hitTest(x, y);
    if (!domino) return;

    event.preventDefault();
    this.topple(domino);
  }

  onKeyDown(event) {
    if (!this.game.running || event.repeat) return;

    if (event.code === "Space") {
      event.preventDefault();
      this.topple(this.rows[0]?.[0]);
    } else if (event.code === "KeyR") {
      this.resetWorld();
    }
  }

  topple(domino) {
    if (!domino) return;
    const direction = domino.chainIndex < domino.chainLength - 1 ? 1 : -1;
    this.physics.applyImpulse(
      domino,
      direction * 55,
      0,
      domino.x,
      domino.y - domino.height * 0.4,
    );
  }

  render(context, width, height) {
    if (!width || !height) return;

    const time = this.elapsedTime;
    const floorY = height * 0.775;
    const backdrop = context.createLinearGradient(0, 0, 0, height);
    backdrop.addColorStop(0, "#081522");
    backdrop.addColorStop(0.48, "#102638");
    backdrop.addColorStop(1, "#101b28");
    context.fillStyle = backdrop;
    context.fillRect(0, 0, width, height);

    drawStars(context, width, height, time);
    drawWall(context, width, height, floorY, time);
    drawReactor(
      context,
      width * 0.5,
      height * 0.365,
      Math.min(width * 0.105, height * 0.165),
      time,
    );

    const beam = context.createLinearGradient(width * 0.5, height * 0.44, width * 0.5, floorY);
    beam.addColorStop(0, "rgba(91, 222, 213, 0.08)");
    beam.addColorStop(1, "rgba(91, 222, 213, 0)");
    context.fillStyle = beam;
    context.beginPath();
    context.moveTo(width * 0.44, height * 0.44);
    context.lineTo(width * 0.56, height * 0.44);
    context.lineTo(width * 0.73, floorY);
    context.lineTo(width * 0.27, floorY);
    context.closePath();
    context.fill();

    drawPlatform(context, width * 0.115, height * 0.652, width * 0.21, height * 0.021, "#64decf");
    drawPlatform(context, width * 0.665, height * 0.616, width * 0.2, height * 0.02, "#75bce4");
    drawPlatform(context, width * 0.385, height * 0.67, width * 0.23, height * 0.016, "#64decf");
    drawFloor(context, width, height, floorY);

    const dominoes = [...this.physics.bodies].sort((first, second) => first.y - second.y);
    for (const domino of dominoes) {
      domino.render(context);
    }

    context.fillStyle = "rgba(201, 229, 236, 0.66)";
    context.font = "500 10px Consolas, monospace";
    context.textAlign = "left";
    context.textBaseline = "top";
    context.fillText("REACTOR CHAMBER  /  01", width * 0.035, Math.max(height * 0.12, 72));
    context.textAlign = "right";
    context.fillStyle = "rgba(147, 182, 198, 0.52)";
    context.fillText("SECTOR  A", width * 0.965, height * 0.045);
    context.textAlign = "center";
    context.fillStyle = "rgba(150, 195, 207, 0.76)";
    context.fillText("TAP A DOMINO  ·  SPACE STARTS  ·  R RESETS", width / 2, Math.max(height * 0.12, 72) + 14);
  }
}
