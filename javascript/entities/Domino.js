export class Domino {
  constructor({ x, y, width, height, chainIndex, chainLength }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.angle = 0;
    this.previousX = x;
    this.previousY = y;
    this.previousAngle = 0;
    this.velocityX = 0;
    this.velocityY = 0;
    this.angularVelocity = 0;
    this.isDragging = false;
    this.hasToppled = false;
    this.mass = 1;
    this.inverseMass = 1 / this.mass;
    this.updateMassProperties();
    this.restitution = 0.04;
    this.friction = 0.72;
    this.chainIndex = chainIndex;
    this.chainLength = chainLength;
  }

  updateMassProperties() {
    this.inertia = (this.mass * (this.width ** 2 + this.height ** 2)) / 12;
    this.inverseInertia = 1 / this.inertia;
  }

  getAxes() {
    const cosine = Math.cos(this.angle);
    const sine = Math.sin(this.angle);
    return [
      { x: cosine, y: sine },
      { x: -sine, y: cosine },
    ];
  }

  getVertices() {
    const halfWidth = this.width / 2;
    const halfHeight = this.height / 2;
    const cosine = Math.cos(this.angle);
    const sine = Math.sin(this.angle);

    return [
      [-halfWidth, -halfHeight],
      [halfWidth, -halfHeight],
      [halfWidth, halfHeight],
      [-halfWidth, halfHeight],
    ].map(([localX, localY]) => ({
      x: this.x + localX * cosine - localY * sine,
      y: this.y + localX * sine + localY * cosine,
    }));
  }

  containsPoint(x, y) {
    const offsetX = x - this.x;
    const offsetY = y - this.y;
    const cosine = Math.cos(this.angle);
    const sine = Math.sin(this.angle);
    const localX = offsetX * cosine + offsetY * sine;
    const localY = -offsetX * sine + offsetY * cosine;
    return Math.abs(localX) <= this.width / 2
      && Math.abs(localY) <= this.height / 2;
  }

  syncPreviousPose() {
    this.previousX = this.x;
    this.previousY = this.y;
    this.previousAngle = this.angle;
  }

  render(context, { ghost = false, valid = true, interpolation = 1 } = {}) {
    const blend = ghost ? 1 : Math.max(0, Math.min(interpolation, 1));
    const x = this.previousX + (this.x - this.previousX) * blend;
    const y = this.previousY + (this.y - this.previousY) * blend;
    const angleDelta = Math.atan2(
      Math.sin(this.angle - this.previousAngle),
      Math.cos(this.angle - this.previousAngle),
    );
    const angle = this.previousAngle + angleDelta * blend;

    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.globalAlpha = ghost ? 0.62 : 1;

    const halfWidth = this.width / 2;
    const halfHeight = this.height / 2;
    const shell = context.createLinearGradient(-halfWidth, 0, halfWidth, 0);
    if (ghost && valid) {
      shell.addColorStop(0, "#123a32");
      shell.addColorStop(0.45, "#35a879");
      shell.addColorStop(1, "#12352f");
    } else if (ghost) {
      shell.addColorStop(0, "#471d2b");
      shell.addColorStop(0.45, "#ca5369");
      shell.addColorStop(1, "#401a28");
    } else {
      shell.addColorStop(0, "#102b39");
      shell.addColorStop(0.22, "#348091");
      shell.addColorStop(0.52, "#1c5366");
      shell.addColorStop(1, "#0b2333");
    }

    context.shadowColor = ghost
      ? valid ? "rgba(90, 255, 171, 0.65)" : "rgba(255, 86, 112, 0.65)"
      : "rgba(70, 223, 212, 0.36)";
    context.shadowBlur = 7;
    context.fillStyle = shell;
    context.beginPath();
    context.roundRect(-halfWidth, -halfHeight, this.width, this.height, Math.min(this.width * 0.2, 4));
    context.fill();
    context.shadowBlur = 0;

    context.strokeStyle = ghost
      ? valid ? "#9affcb" : "#ff9ba9"
      : "rgba(166, 255, 242, 0.8)";
    context.lineWidth = Math.max(0.7, this.width * 0.09);
    if (ghost) context.setLineDash([3, 2]);
    context.stroke();
    context.setLineDash([]);

    context.fillStyle = "rgba(188, 255, 246, 0.6)";
    context.fillRect(-halfWidth * 0.38, -halfHeight * 0.82, Math.max(1, this.width * 0.1), this.height * 0.64);

    context.beginPath();
    context.moveTo(-halfWidth * 0.76, 0);
    context.lineTo(halfWidth * 0.76, 0);
    context.strokeStyle = "rgba(179, 246, 241, 0.7)";
    context.lineWidth = Math.max(0.7, this.width * 0.07);
    context.stroke();

    const pipRadius = Math.max(1, this.width * 0.13);
    for (const pipY of [-halfHeight * 0.25, halfHeight * 0.25]) {
      context.beginPath();
      context.arc(0, pipY, pipRadius, 0, Math.PI * 2);
      context.fillStyle = "#b9fff0";
      context.shadowColor = "#62e2d2";
      context.shadowBlur = 4;
      context.fill();
      context.shadowBlur = 0;
    }

    context.restore();
  }
}
