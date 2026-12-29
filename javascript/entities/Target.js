export class Target {
  constructor(x, y, radius) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.elapsedTime = 0;
    this.activationTime = 0;
    this.activated = false;
  }

  setPosition(x, y, radius = this.radius) {
    this.x = x;
    this.y = y;
    this.radius = radius;
  }

  reset() {
    this.elapsedTime = 0;
    this.activationTime = 0;
    this.activated = false;
  }

  update(deltaTime) {
    this.elapsedTime += deltaTime;
    if (this.activated) this.activationTime += deltaTime;
  }

  activate() {
    if (this.activated) return false;
    this.activated = true;
    this.activationTime = 0;
    return true;
  }

  intersectsDomino(domino, x = domino.x, y = domino.y, angle = domino.angle) {
    const offsetX = this.x - x;
    const offsetY = this.y - y;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const localX = offsetX * cosine + offsetY * sine;
    const localY = -offsetX * sine + offsetY * cosine;
    const closestX = Math.max(-domino.width / 2, Math.min(domino.width / 2, localX));
    const closestY = Math.max(-domino.height / 2, Math.min(domino.height / 2, localY));

    return Math.hypot(localX - closestX, localY - closestY) <= this.radius;
  }

  render(context) {
    const activated = this.activated;
    const pulse = 1 + Math.sin(this.elapsedTime * (activated ? 5 : 2.8)) * (activated ? 0.12 : 0.06);
    const color = activated ? "#ffe28a" : "#71e5d6";
    const glow = context.createRadialGradient(0, 0, this.radius * 0.15, 0, 0, this.radius * 3);
    glow.addColorStop(0, activated ? "rgba(255, 226, 138, 0.42)" : "rgba(91, 231, 211, 0.3)");
    glow.addColorStop(1, "rgba(25, 50, 64, 0)");

    context.save();
    context.translate(this.x, this.y);
    context.fillStyle = glow;
    context.beginPath();
    context.arc(0, 0, this.radius * 3, 0, Math.PI * 2);
    context.fill();

    context.save();
    context.rotate(this.elapsedTime * (activated ? 0.9 : 0.4));
    context.strokeStyle = color;
    context.globalAlpha = activated ? 0.95 : 0.65;
    context.lineWidth = Math.max(1, this.radius * 0.1);
    context.beginPath();
    context.arc(0, 0, this.radius * pulse, 0, Math.PI * 2);
    context.stroke();

    for (let index = 0; index < 4; index += 1) {
      context.rotate(Math.PI / 2);
      context.beginPath();
      context.moveTo(0, this.radius * 1.22);
      context.lineTo(0, this.radius * 1.55);
      context.stroke();
    }
    context.restore();

    const core = context.createRadialGradient(-this.radius * 0.2, -this.radius * 0.22, 0, 0, 0, this.radius * 0.72);
    core.addColorStop(0, "#ffffff");
    core.addColorStop(0.28, color);
    core.addColorStop(1, activated ? "#b18435" : "#1a7d82");
    context.fillStyle = core;
    context.beginPath();
    context.arc(0, 0, this.radius * 0.72 * pulse, 0, Math.PI * 2);
    context.fill();

    if (activated) {
      for (let ring = 0; ring < 2; ring += 1) {
        const progress = (this.activationTime - ring * 0.16) / 0.9;
        if (progress < 0 || progress >= 1) continue;
        context.globalAlpha = 1 - progress;
        context.strokeStyle = color;
        context.lineWidth = Math.max(1, this.radius * 0.12 * (1 - progress * 0.6));
        context.beginPath();
        context.arc(0, 0, this.radius * (1 + progress * 3.2), 0, Math.PI * 2);
        context.stroke();
      }
    }

    context.globalAlpha = 0.9;
    context.fillStyle = color;
    context.font = `700 ${Math.max(7, this.radius * 0.62)}px "Segoe UI", sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "bottom";
    context.fillText(activated ? "ACTIVE" : "TARGET", 0, -this.radius * 1.6);
    context.restore();
  }
}
