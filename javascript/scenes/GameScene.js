import { Scene } from "../core/Scene.js";
import { Domino } from "../entities/Domino.js";
import { Target } from "../entities/Target.js";
import { PhysicsSystem } from "../systems/PhysicsSystem.js";

const COLORS = {
  cyan: "#66e5d5",
};

const MAX_DOMINOES = 120;
const DEFAULT_PLACEMENT_STATUS =
  "Level 1: Add dominoes toward the target, then press Space to test the starter row.";
const LEVEL_TWO_PLACEMENT_STATUS =
  "Level 2: Add dominoes to the moving relay. Wait until it nears the target, then press Space.";
const LEVEL_ONE_STARTER_COUNT = 3;
const LEVEL_ONE_TARGET_SPACES = 6;
const LEVEL_TWO_STARTER_COUNT = 3;
const LEVEL_TIME_LIMITS = Object.freeze({ 1: 90, 2: 120 });
const POINTS_PER_TOPPLE = 10;
const POINTS_PER_CHAIN_LINK = 5;
const POINTS_PER_SECOND_REMAINING = 5;
const TARGET_ACTIVATION_POINTS = 100;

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

function drawLevelHeader(context, width, height, level) {
  const fontSize = Math.max(10, Math.min(14, width * 0.011));
  const x = width * 0.06;
  const y = height * 0.145;
  const title = level === 1 ? "LEVEL 1 / FIRST REACTION" : "LEVEL 2 / SHIFTING RELAY";
  const instruction = level === 1
    ? "Extend the starter row to the target."
    : "Wait for the moving platform to approach.";

  context.save();
  context.textAlign = "left";
  context.textBaseline = "top";
  context.fillStyle = "rgba(102, 229, 213, 0.94)";
  context.font = `700 ${fontSize}px "Segoe UI", sans-serif`;
  context.fillText(title, x, y);
  context.fillStyle = "rgba(213, 229, 235, 0.8)";
  context.font = `500 ${fontSize}px "Segoe UI", sans-serif`;
  context.fillText(instruction, x, y + fontSize * 1.45);
  context.restore();
}

export class GameScene extends Scene {
  constructor() {
    super();
    this.elapsedTime = 0;
    this.levelTime = 0;
    this.timeRemaining = LEVEL_TIME_LIMITS[1];
    this.lastCountdownSecond = null;
    this.score = 0;
    this.toppledDominoCount = 0;
    this.chainBonus = 0;
    this.targetBonus = 0;
    this.speedBonus = 0;
    this.gameStatus = "READY";
    this.levelFailed = false;
    this.levelComplete = false;
    this.particles = [];
    this.width = 0;
    this.height = 0;
    this.physics = this.createPhysics(0);
    this.target = new Target(0, 0, 8);
    this.currentLevel = 1;
    this.rows = [];
    this.platforms = [];
    this.movingPlatforms = [];
    this.dominoWidth = 0;
    this.dominoHeight = 0;
    this.placementMode = false;
    this.previewDomino = null;
    this.previewPose = null;
    this.pendingDrag = null;
    this.dragging = null;
    this.placementFeedback = "";
    this.onPlacementStatusChange = null;
    this.onHudChange = null;
    this.onCountdownChange = null;
    this.onLevelStart = null;
    this.onLevelFailed = null;
    this.onLevelComplete = null;
    this.handlePointerDown = this.onPointerDown.bind(this);
    this.handlePointerMove = this.onPointerMove.bind(this);
    this.handlePointerUp = this.onPointerUp.bind(this);
    this.handlePointerCancel = this.onPointerCancel.bind(this);
    this.handleContextMenu = this.onContextMenu.bind(this);
    this.handleKeyDown = this.onKeyDown.bind(this);
  }

  enter() {
    this.game.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.game.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.game.canvas.addEventListener("pointerup", this.handlePointerUp);
    this.game.canvas.addEventListener("pointercancel", this.handlePointerCancel);
    this.game.canvas.addEventListener("contextmenu", this.handleContextMenu);
    window.addEventListener("keydown", this.handleKeyDown);
  }

  exit() {
    this.game.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.game.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.game.canvas.removeEventListener("pointerup", this.handlePointerUp);
    this.game.canvas.removeEventListener("pointercancel", this.handlePointerCancel);
    this.game.canvas.removeEventListener("contextmenu", this.handleContextMenu);
    window.removeEventListener("keydown", this.handleKeyDown);
    this.cancelInteractions("Placement cancelled.");
  }

  update(deltaTime) {
    this.elapsedTime += deltaTime;
    this.updateParticleEffects(deltaTime);

    if (!this.levelFailed && !this.levelComplete) {
      this.timeRemaining = Math.max(0, this.timeRemaining - deltaTime);
      this.notifyCountdown();
      if (this.timeRemaining === 0) {
        this.levelFailed = true;
        this.setGameStatus("TIME UP");
        this.cancelInteractions("Time ran out. Retry the level to try again.");
        this.onLevelFailed?.();
        return;
      }
    }

    if (!this.levelFailed && !this.target.activated) {
      const chainStarted = this.physics.bodies.some((domino) => domino.hasToppled);
      if (!chainStarted) this.updateMovingPlatforms(deltaTime);
      this.physics.step(deltaTime);
    }
    this.target.update(deltaTime);

    if (
      !this.levelFailed
      && !this.levelComplete
      && !this.target.activated
      && this.physics.bodies.some(
        (domino) => domino.hasToppled && this.target.intersectsDomino(domino),
      )
      && this.target.activate()
    ) {
      this.levelComplete = true;
      this.chainBonus = Math.max(0, this.toppledDominoCount - 1) * POINTS_PER_CHAIN_LINK;
      this.targetBonus = TARGET_ACTIVATION_POINTS;
      this.speedBonus = this.getRemainingWholeSeconds() * POINTS_PER_SECOND_REMAINING;
      this.score += this.chainBonus + this.targetBonus + this.speedBonus;
      this.setGameStatus("COMPLETE");
      this.spawnParticles(
        this.target.x,
        this.target.y,
        42,
        ["#ffe28a", "#fff4c2", "#76f4df"],
      );
      this.game?.audio?.playTargetActivation();
      this.setPlacementStatus(`Level ${this.currentLevel} complete! Target activated.`);
      this.onLevelComplete?.();
    }
  }

  notifyHud() {
    this.onHudChange?.({
      level: this.currentLevel,
      score: this.score,
      dominoCount: this.physics.bodies.length,
      dominoLimit: MAX_DOMINOES,
      status: this.gameStatus,
    });
  }

  getScoreBreakdown() {
    return {
      toppledDominoCount: this.toppledDominoCount,
      dominoPoints: this.toppledDominoCount * POINTS_PER_TOPPLE,
      chainBonus: this.chainBonus,
      targetBonus: this.targetBonus,
      remainingSeconds: this.getRemainingWholeSeconds(),
      speedBonus: this.speedBonus,
      total: this.score,
    };
  }

  getRemainingWholeSeconds() {
    return Math.floor(Math.max(
      0,
      Math.min(this.timeRemaining, LEVEL_TIME_LIMITS[this.currentLevel]),
    ));
  }

  setGameStatus(status) {
    if (this.gameStatus === status) return;
    this.gameStatus = status;
    this.notifyHud();
  }

  notifyCountdown() {
    const seconds = Math.ceil(this.timeRemaining);
    if (seconds === this.lastCountdownSecond) return;
    this.lastCountdownSecond = seconds;
    this.onCountdownChange?.(seconds);
  }

  resize(width, height) {
    if (!width || !height || (width === this.width && height === this.height)) return;

    if (!this.width || !this.height) {
      this.width = width;
      this.height = height;
      this.resetWorld();
      return;
    }

    const scaleX = width / this.width;
    const scaleY = height / this.height;
    const sizeScale = Math.sqrt(scaleX * scaleY);
    if (this.placementMode || this.dragging || this.pendingDrag) {
      this.cancelInteractions("Viewport changed. Placement cancelled.");
    }

    this.width = width;
    this.height = height;
    this.dominoWidth *= scaleX;
    this.dominoHeight *= scaleY;
    this.physics.gravity *= scaleY;

    for (const surface of this.physics.surfaces) {
      surface.left *= scaleX;
      surface.right *= scaleX;
      surface.y *= scaleY;
    }

    for (const platform of this.platforms) {
      platform.x *= scaleX;
      platform.baseX *= scaleX;
      platform.y *= scaleY;
      platform.width *= scaleX;
      platform.thickness *= scaleY;
      platform.depth *= scaleX;
      if (platform.motion) platform.motion.amplitude *= scaleX;
    }

    for (const domino of this.physics.bodies) {
      domino.x *= scaleX;
      domino.previousX *= scaleX;
      domino.width *= scaleX;
      domino.velocityX *= scaleX;
      domino.y *= scaleY;
      domino.previousY *= scaleY;
      domino.height *= scaleY;
      domino.velocityY *= scaleY;
      domino.updateMassProperties();
    }

    this.target.setPosition(
      this.target.x * scaleX,
      this.target.y * scaleY,
      this.target.radius * sizeScale,
    );

    for (const particle of this.particles) {
      particle.x *= scaleX;
      particle.velocityX *= scaleX;
      particle.y *= scaleY;
      particle.velocityY *= scaleY;
      particle.gravity *= scaleY;
      particle.size *= sizeScale;
    }
  }

  resetWorld() {
    this.cancelInteractions(this.currentLevel === 1
      ? DEFAULT_PLACEMENT_STATUS
      : LEVEL_TWO_PLACEMENT_STATUS);

    const wasComplete = this.levelComplete;
    const preserveResults = wasComplete || this.levelFailed;
    if (!preserveResults) {
      this.score = 0;
      this.toppledDominoCount = 0;
      this.chainBonus = 0;
      this.targetBonus = 0;
      this.speedBonus = 0;
      this.gameStatus = "READY";
    }
    const width = this.width;
    const height = this.height;
    const floorY = height * 0.775;

    this.dominoWidth = Math.max(6, Math.min(13, width * 0.012));
    this.dominoHeight = Math.max(34, Math.min(58, height * 0.078));
    this.physics = this.createPhysics(height * 2.8);
    this.particles.length = 0;
    this.rows = [];
    this.platforms = [];
    this.movingPlatforms = [];
    this.levelTime = 0;

    this.physics.addSurface(0, width, floorY);
    if (this.currentLevel === 1) {
      this.buildLevelOne(floorY);
    } else {
      this.buildLevelTwo(floorY);
    }

    this.target.reset();
    if (wasComplete) this.target.activate();
    this.setPlacementStatus(this.currentLevel === 1
      ? DEFAULT_PLACEMENT_STATUS
      : LEVEL_TWO_PLACEMENT_STATUS);
    this.notifyHud();
  }

  buildLevelOne(floorY) {
    const height = this.height;
    this.addPlatform(this.width * 0.115, height * 0.652, this.width * 0.21, height * 0.021, "#64decf");
    this.addPlatform(this.width * 0.665, height * 0.616, this.width * 0.2, height * 0.02, "#75bce4");
    this.addPlatform(this.width * 0.385, height * 0.67, this.width * 0.23, height * 0.016, "#64decf");

    const firstX = Math.max(this.width * 0.12, this.dominoWidth * 2.5);
    const floorRow = this.addStarterRow(floorY, firstX, LEVEL_ONE_STARTER_COUNT);
    const terminalDomino = floorRow[floorRow.length - 1];
    const targetRadius = this.getTargetRadius();
    const targetX = Math.min(
      this.width - targetRadius - 4,
      terminalDomino.x + this.dominoWidth * 2 * LEVEL_ONE_TARGET_SPACES,
    );
    this.target.setPosition(targetX, floorY - targetRadius, targetRadius);
  }

  buildLevelTwo(floorY) {
    const height = this.height;
    const stepThickness = height * 0.016;
    const relayThickness = height * 0.018;
    const relaySurfaceY = floorY - this.dominoHeight * 0.9;
    const stepSurfaceY = floorY - this.dominoHeight * 0.48;
    const relayPlatform = this.addPlatform(
      this.width * 0.25,
      relaySurfaceY - relayThickness * 0.62 * 0.36,
      this.width * 0.48,
      relayThickness,
      "#ffbd70",
      { amplitude: this.width * 0.11, period: 5.2, phase: 0 },
    );
    const destinationPlatform = this.addPlatform(
      this.width * 0.86,
      relaySurfaceY - relayThickness * 0.62 * 0.36,
      this.width * 0.1,
      relayThickness,
      "#75bce4",
    );
    this.addPlatform(
      this.width * 0.08,
      stepSurfaceY - stepThickness * 0.62 * 0.36,
      this.width * 0.18,
      stepThickness,
      "#64decf",
    );

    const starterFirstX = relayPlatform.x + relayPlatform.width * 0.55;
    this.addStarterRow(relayPlatform.surface.y, starterFirstX, LEVEL_TWO_STARTER_COUNT);

    const targetRadius = this.getTargetRadius();
    const targetX = Math.min(
      this.width - targetRadius - 4,
      this.width * 0.95,
    );
    this.target.setPosition(targetX, destinationPlatform.surface.y - targetRadius, targetRadius);
  }

  addPlatform(x, y, width, thickness, accent, motion = null) {
    const depth = thickness * 0.62;
    const platform = {
      x,
      y,
      width,
      thickness,
      depth,
      accent,
      baseX: x,
      motion,
      surface: this.physics.addSurface(x, x + width + depth, y + depth * 0.36),
    };

    this.platforms.push(platform);
    if (motion) this.movingPlatforms.push(platform);
    return platform;
  }

  addStarterRow(surfaceY, firstX, count) {
    const spacing = this.dominoWidth * 2;
    const row = [];

    for (let index = 0; index < count; index += 1) {
      row.push(this.physics.addBody(new Domino({
        x: firstX + index * spacing,
        y: surfaceY - this.dominoHeight / 2,
        width: this.dominoWidth,
        height: this.dominoHeight,
        chainIndex: index,
        chainLength: count,
      })));
    }

    this.rows.push(row);
    return row;
  }

  getTargetRadius() {
    return Math.max(7, Math.min(12, this.dominoWidth * 0.9));
  }

  updateMovingPlatforms(deltaTime) {
    this.levelTime += deltaTime;

    for (const platform of this.movingPlatforms) {
      const { amplitude, period, phase } = platform.motion;
      const angle = (this.levelTime / period) * Math.PI * 2 + phase;
      const nextX = platform.baseX + Math.sin(angle) * amplitude;
      const deltaX = nextX - platform.x;
      if (Math.abs(deltaX) < 0.001) continue;

      for (const domino of this.physics.bodies) {
        if (domino.isDragging) continue;
        const supported = domino.getVertices().some((vertex) => (
          Math.abs(vertex.y - platform.surface.y) < 2
          && vertex.x >= platform.surface.left
          && vertex.x <= platform.surface.right
        ));
        if (supported) domino.x += deltaX;
      }

      platform.x = nextX;
      platform.surface.left = nextX;
      platform.surface.right = nextX + platform.width + platform.depth;
    }
  }

  startLevel(level) {
    if (level !== 1 && level !== 2) {
      throw new RangeError(`Unknown level: ${level}`);
    }
    this.currentLevel = level;
    this.timeRemaining = LEVEL_TIME_LIMITS[level];
    this.lastCountdownSecond = null;
    this.score = 0;
    this.toppledDominoCount = 0;
    this.chainBonus = 0;
    this.targetBonus = 0;
    this.speedBonus = 0;
    this.gameStatus = "READY";
    this.levelFailed = false;
    this.levelComplete = false;
    this.notifyCountdown();
    this.resetWorld();
    this.onLevelStart?.();
  }

  advanceToNextLevel() {
    if (this.currentLevel >= 2) return false;
    this.startLevel(this.currentLevel + 1);
    return true;
  }

  createPhysics(gravity) {
    const physics = new PhysicsSystem(gravity);
    physics.onBodyImpact = (first, second, normal, impactSpeed) => {
      this.handleDominoImpact(first, second, normal, impactSpeed);
    };
    return physics;
  }

  onPointerDown(event) {
    if (
      !this.game.running
      || this.levelFailed
      || this.levelComplete
      || this.target.activated
      || !event.isPrimary
    ) return;
    if (event.button === 2) {
      event.preventDefault();
      this.cancelInteractions("Placement cancelled.");
      return;
    }
    if (event.button !== 0) return;

    const point = this.getCanvasPoint(event);
    if (!point) return;

    if (this.placementMode) {
      event.preventDefault();
      const pose = this.getPlacementPose(point.x, point.y, this.previewDomino);
      if (pose.valid) {
        this.placeDomino(pose);
      } else {
        this.setPlacementStatus("Blocked spot. Move to a clear surface to place a domino.");
      }
      return;
    }

    const domino = this.physics.hitTest(point.x, point.y);
    if (!domino) return;

    event.preventDefault();
    this.pendingDrag = {
      domino,
      pointerId: event.pointerId,
      startX: point.x,
      startY: point.y,
      original: this.saveDominoState(domino),
    };
    this.game.canvas.setPointerCapture(event.pointerId);
  }

  onPointerMove(event) {
    if (!this.game.running || this.levelFailed || this.levelComplete || this.target.activated) return;
    const point = this.getCanvasPoint(event);
    if (!point) return;

    if (this.placementMode) {
      this.updatePlacementPreview(point.x, point.y);
      return;
    }

    if (this.pendingDrag?.pointerId === event.pointerId) {
      const distance = Math.hypot(
        point.x - this.pendingDrag.startX,
        point.y - this.pendingDrag.startY,
      );
      if (distance < 5) return;

      const pending = this.pendingDrag;
      this.pendingDrag = null;
      pending.domino.isDragging = true;
      this.dragging = pending;
    }

    if (this.dragging?.pointerId === event.pointerId) {
      event.preventDefault();
      this.updateDraggedDomino(point.x, point.y);
    }
  }

  onPointerUp(event) {
    this.finishPointer(event, false);
  }

  onPointerCancel(event) {
    this.finishPointer(event, true);
  }

  onContextMenu(event) {
    if (this.game.running) event.preventDefault();
  }

  getCanvasPoint(event) {
    const bounds = this.game.canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    return {
      x: (event.clientX - bounds.left) * (this.width / bounds.width),
      y: (event.clientY - bounds.top) * (this.height / bounds.height),
    };
  }

  finishPointer(event, cancelled) {
    if (this.pendingDrag?.pointerId === event.pointerId) {
      const domino = this.pendingDrag.domino;
      this.pendingDrag = null;
      if (!cancelled) this.topple(domino);
      return;
    }
    if (this.dragging?.pointerId !== event.pointerId) return;

    const point = this.getCanvasPoint(event);
    if (point) this.updateDraggedDomino(point.x, point.y);

    const { domino, original } = this.dragging;
    this.dragging = null;
    if (!cancelled && this.previewPose?.valid) {
      domino.x = this.previewPose.x;
      domino.y = this.previewPose.y;
      domino.angle = 0;
      domino.velocityX = 0;
      domino.velocityY = 0;
      domino.angularVelocity = 0;
      domino.hasToppled = false;
      domino.isDragging = false;
      this.setPlacementStatus("Domino moved to a clear surface.");
    } else {
      this.restoreDominoState(domino, original);
      this.setPlacementStatus("That spot is blocked. The domino returned to its original place.");
    }
    domino.syncPreviousPose();
    this.previewPose = null;
  }

  saveDominoState(domino) {
    return {
      x: domino.x,
      y: domino.y,
      angle: domino.angle,
      velocityX: domino.velocityX,
      velocityY: domino.velocityY,
      angularVelocity: domino.angularVelocity,
      hasToppled: domino.hasToppled,
    };
  }

  restoreDominoState(domino, state) {
    Object.assign(domino, state);
    domino.isDragging = false;
  }

  updateDraggedDomino(x, y) {
    const { domino } = this.dragging;
    this.previewPose = this.getPlacementPose(x, y, domino, domino);
    domino.x = this.previewPose.x;
    domino.y = this.previewPose.y;
    domino.angle = 0;
    const feedback = this.previewPose.valid
      ? "Clear surface. Release to place the domino."
      : "Blocked spot. Release to return the domino.";
    if (feedback !== this.placementFeedback) this.setPlacementStatus(feedback);
  }

  getPlacementPose(x, y, domino, excludedDomino = null) {
    let nearestSurface = null;
    let nearestDistance = Infinity;

    for (const surface of this.physics.surfaces) {
      if (surface.right - surface.left < domino.width) continue;
      if (x < surface.left - domino.width / 2 || x > surface.right + domino.width / 2) continue;

      const distance = Math.abs(y - surface.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestSurface = surface;
      }
    }

    if (!nearestSurface || nearestDistance > Math.max(domino.height * 1.35, 48)) {
      return {
        x: Math.max(domino.width / 2, Math.min(this.width - domino.width / 2, x)),
        y: Math.max(domino.height / 2, Math.min(this.height - domino.height / 2, y)),
        surface: null,
        valid: false,
      };
    }

    const snappedX = Math.max(
      nearestSurface.left + domino.width / 2,
      Math.min(nearestSurface.right - domino.width / 2, x),
    );
    const snappedY = nearestSurface.y - domino.height / 2;
    return {
      x: snappedX,
      y: snappedY,
      surface: nearestSurface,
      valid: this.physics.canPlace(domino, snappedX, snappedY, 0, excludedDomino)
        && !this.target.intersectsDomino(domino, snappedX, snappedY, 0),
    };
  }

  updatePlacementPreview(x, y) {
    if (!this.previewDomino) return;
    this.previewPose = this.getPlacementPose(x, y, this.previewDomino);
    this.previewDomino.x = this.previewPose.x;
    this.previewDomino.y = this.previewPose.y;
    this.previewDomino.angle = 0;

    const feedback = this.previewPose.valid
      ? "Clear surface. Click to place; Esc or right-click cancels."
      : "Blocked spot. Move to a clear surface to place.";
    if (feedback !== this.placementFeedback) this.setPlacementStatus(feedback);
  }

  placeDomino(pose) {
    if (this.levelFailed || this.levelComplete || this.target.activated) return;
    if (this.physics.bodies.length >= MAX_DOMINOES) {
      this.setPlacementStatus("Placement limit reached. Press R to reset the chamber.");
      return;
    }

    this.physics.addBody(new Domino({
      x: pose.x,
      y: pose.y,
      width: this.dominoWidth,
      height: this.dominoHeight,
      chainIndex: 0,
      chainLength: 1,
    }));
    this.gameStatus = "BUILDING";
    this.notifyHud();
    this.previewPose = null;
    this.placementFeedback = "";
    this.setPlacementStatus("Domino placed. Select another clear spot or press Esc to finish.");
  }

  togglePlacementMode() {
    if (!this.game.running || this.levelFailed || this.levelComplete || this.target.activated) return;
    if (this.placementMode) {
      this.cancelInteractions("Placement cancelled.");
      return;
    }

    if (this.physics.bodies.length >= MAX_DOMINOES) {
      this.setPlacementStatus("Placement limit reached. Press R to reset the chamber.");
      return;
    }
    this.placementMode = true;
    this.setGameStatus("BUILDING");
    this.previewDomino = new Domino({
      x: 0,
      y: 0,
      width: this.dominoWidth,
      height: this.dominoHeight,
      chainIndex: 0,
      chainLength: 1,
    });
    this.placementFeedback = "";
    this.setPlacementStatus("Move over a clear surface, then click to place. Esc cancels.");
  }

  cancelInteractions(message) {
    if (this.dragging) {
      this.restoreDominoState(this.dragging.domino, this.dragging.original);
    }
    this.dragging = null;
    this.pendingDrag = null;
    this.placementMode = false;
    this.previewDomino = null;
    this.previewPose = null;
    this.placementFeedback = "";
    this.setPlacementStatus(message);
  }

  setPlacementStatus(message) {
    this.placementFeedback = message;
    this.onPlacementStatusChange?.({
      active: this.placementMode,
      message,
    });
  }

  onKeyDown(event) {
    if (
      !this.game.running
      || this.levelFailed
      || this.levelComplete
      || this.target.activated
      || event.repeat
    ) return;

    if (event.key === "Escape" && (this.placementMode || this.dragging || this.pendingDrag)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.cancelInteractions("Placement cancelled.");
    } else if (event.code === "Space" && !this.placementMode) {
      event.preventDefault();
      this.topple(this.rows[0]?.[0]);
    } else if (event.code === "KeyR") {
      this.startLevel(this.currentLevel);
    }
  }

  topple(domino) {
    if (!domino || this.levelFailed || this.levelComplete || this.target.activated) return;
    const direction = domino.chainIndex < domino.chainLength - 1 ? 1 : -1;
    this.startTopple(domino, direction, 55);
  }

  handleDominoImpact(first, second, normal, impactSpeed) {
    if (impactSpeed >= 4) this.game?.audio?.playCollision(impactSpeed);
    if (first.hasToppled === second.hasToppled || impactSpeed < 4) return;
    const source = first.hasToppled ? first : second;
    const target = source === first ? second : first;
    if (target.isDragging) return;
    const direction = Math.sign(normal.x) * (source === first ? 1 : -1);
    const fallDirection = direction || Math.sign(target.x - source.x) || 1;
    const impulse = Math.min(55, Math.max(20, impactSpeed * 1.5));
    this.startTopple(target, fallDirection, impulse);
  }

  startTopple(domino, direction, impulse) {
    if (!domino || domino.hasToppled || domino.isDragging) return;
    domino.hasToppled = true;
    this.toppledDominoCount += 1;
    this.score += POINTS_PER_TOPPLE;
    this.gameStatus = "CHAIN ACTIVE";
    this.notifyHud();
    this.spawnParticles(
      domino.x,
      domino.y - domino.height * 0.24,
      8,
      ["#66e5d5", "#b7fff5", "#ffe28a"],
    );
    this.game?.audio?.playDominoFall();
    this.physics.applyImpulse(
      domino,
      direction * impulse,
      0,
      domino.x,
      domino.y - domino.height * 0.4,
    );
  }

  spawnParticles(x, y, count, colors) {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 34 + Math.random() * 116;
      const life = 0.32 + Math.random() * 0.58;
      this.particles.push({
        x,
        y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        gravity: 24 + Math.random() * 76,
        life,
        maxLife: life,
        size: 1.2 + Math.random() * 2.1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    if (this.particles.length > 120) {
      this.particles.splice(0, this.particles.length - 120);
    }
  }

  updateParticleEffects(deltaTime) {
    for (let index = this.particles.length - 1; index >= 0; index -= 1) {
      const particle = this.particles[index];
      particle.life -= deltaTime;
      if (particle.life <= 0) {
        this.particles.splice(index, 1);
        continue;
      }

      particle.velocityY += particle.gravity * deltaTime;
      particle.velocityX *= Math.max(0, 1 - deltaTime * 1.4);
      particle.velocityY *= Math.max(0, 1 - deltaTime * 0.45);
      particle.x += particle.velocityX * deltaTime;
      particle.y += particle.velocityY * deltaTime;
    }
  }

  renderParticleEffects(context) {
    if (!this.particles.length) return;

    context.save();
    context.globalCompositeOperation = "lighter";
    for (const particle of this.particles) {
      const alpha = particle.life / particle.maxLife;
      context.globalAlpha = alpha;
      context.strokeStyle = particle.color;
      context.fillStyle = particle.color;
      context.lineWidth = Math.max(0.7, particle.size * 0.55);
      context.shadowColor = particle.color;
      context.shadowBlur = particle.size * 2;
      context.beginPath();
      context.moveTo(
        particle.x - particle.velocityX * 0.025,
        particle.y - particle.velocityY * 0.025,
      );
      context.lineTo(particle.x, particle.y);
      context.stroke();
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size * 0.55, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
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

    for (const platform of this.platforms) {
      drawPlatform(
        context,
        platform.x,
        platform.y,
        platform.width,
        platform.thickness,
        platform.accent,
      );
    }
    drawFloor(context, width, height, floorY);
    drawLevelHeader(context, width, height, this.currentLevel);

    const dominoes = [...this.physics.bodies].sort((first, second) => first.y - second.y);
    for (const domino of dominoes) {
      domino.render(context, {
        ghost: domino.isDragging,
        valid: this.previewPose?.valid ?? false,
        interpolation: this.physics.interpolationAlpha,
      });
    }

    this.target.render(context);

    if (this.placementMode && this.previewDomino && this.previewPose) {
      this.previewDomino.render(context, {
        ghost: true,
        valid: this.previewPose.valid,
      });
    }

    this.renderParticleEffects(context);
  }
}
