function project(vertices, axis) {
  let minimum = Infinity;
  let maximum = -Infinity;

  for (const vertex of vertices) {
    const projection = vertex.x * axis.x + vertex.y * axis.y;
    minimum = Math.min(minimum, projection);
    maximum = Math.max(maximum, projection);
  }

  return { minimum, maximum };
}

function getSupportFeature(vertices, axis, supportProjection) {
  return vertices.filter(
    (vertex) => Math.abs(
      vertex.x * axis.x + vertex.y * axis.y - supportProjection,
    ) < 1e-5,
  );
}

function averageProjection(vertices, axis) {
  return vertices.reduce(
    (sum, vertex) => sum + vertex.x * axis.x + vertex.y * axis.y,
    0,
  ) / vertices.length;
}

function getCollision(first, second) {
  const firstVertices = first.getVertices();
  const secondVertices = second.getVertices();
  const axes = [...first.getAxes(), ...second.getAxes()];
  let minimumOverlap = Infinity;
  let collisionAxis = null;

  for (const axis of axes) {
    const firstProjection = project(firstVertices, axis);
    const secondProjection = project(secondVertices, axis);
    const overlap = Math.min(firstProjection.maximum, secondProjection.maximum)
      - Math.max(firstProjection.minimum, secondProjection.minimum);

    if (overlap <= 0) return null;
    if (overlap < minimumOverlap) {
      minimumOverlap = overlap;
      collisionAxis = axis;
    }
  }

  const centerX = second.x - first.x;
  const centerY = second.y - first.y;
  if (centerX * collisionAxis.x + centerY * collisionAxis.y < 0) {
    collisionAxis = { x: -collisionAxis.x, y: -collisionAxis.y };
  }

  return {
    normal: collisionAxis,
    overlap: minimumOverlap,
    firstVertices,
    secondVertices,
  };
}

function getContactPoint(first, second, normal) {
  const firstVertices = first.getVertices();
  const secondVertices = second.getVertices();
  const tangent = { x: -normal.y, y: normal.x };
  const firstNormal = project(firstVertices, normal);
  const secondNormal = project(secondVertices, normal);
  const firstFeature = getSupportFeature(firstVertices, normal, firstNormal.maximum);
  const secondFeature = getSupportFeature(secondVertices, normal, secondNormal.minimum);
  const firstTangent = project(firstFeature, tangent);
  const secondTangent = project(secondFeature, tangent);
  const tangentMinimum = Math.max(firstTangent.minimum, secondTangent.minimum);
  const tangentMaximum = Math.min(firstTangent.maximum, secondTangent.maximum);
  const tangentPosition = tangentMinimum <= tangentMaximum
    ? (tangentMinimum + tangentMaximum) / 2
    : (
      averageProjection(firstFeature, tangent)
      + averageProjection(secondFeature, tangent)
    ) / 2;
  const normalPosition = (firstNormal.maximum + secondNormal.minimum) / 2;

  return {
    x: normal.x * normalPosition + tangent.x * tangentPosition,
    y: normal.y * normalPosition + tangent.y * tangentPosition,
  };
}

function pointVelocity(body, offsetX, offsetY) {
  return {
    x: body.velocityX - body.angularVelocity * offsetY,
    y: body.velocityY + body.angularVelocity * offsetX,
  };
}

function applyImpulse(body, impulseX, impulseY, offsetX, offsetY) {
  body.velocityX += impulseX * body.inverseMass;
  body.velocityY += impulseY * body.inverseMass;
  body.angularVelocity += (offsetX * impulseY - offsetY * impulseX) * body.inverseInertia;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

const POSITIONAL_SLOP = 0.01;
const POSITIONAL_CORRECTION = 0.8;
const MAX_ACCUMULATED_TIME = 0.12;
const MIN_RESTITUTION_SPEED = 20;

export class PhysicsSystem {
  constructor(gravity) {
    this.gravity = gravity;
    this.bodies = [];
    this.surfaces = [];
    this.fixedStep = 1 / 120;
    this.accumulator = 0;
    this.interpolationAlpha = 0;
    this.solverIterations = 3;
  }

  addBody(body) {
    this.bodies.push(body);
    return body;
  }

  addSurface(left, right, y) {
    const surface = { left, right, y, friction: 0.82, restitution: 0.025 };
    this.surfaces.push(surface);
    return surface;
  }

  hitTest(x, y) {
    for (let index = this.bodies.length - 1; index >= 0; index -= 1) {
      if (this.bodies[index].containsPoint(x, y)) return this.bodies[index];
    }
    return null;
  }

  applyImpulse(body, impulseX, impulseY, pointX, pointY) {
    applyImpulse(body, impulseX, impulseY, pointX - body.x, pointY - body.y);
  }

  canPlace(body, x, y, angle = 0, excludedBody = null) {
    const previousPosition = { x: body.x, y: body.y, angle: body.angle };
    let canPlace = true;

    try {
      body.x = x;
      body.y = y;
      body.angle = angle;

      for (const other of this.bodies) {
        if (other === body || other === excludedBody || other.isDragging) continue;
        if (getCollision(body, other)) {
          canPlace = false;
          break;
        }
      }
    } finally {
      body.x = previousPosition.x;
      body.y = previousPosition.y;
      body.angle = previousPosition.angle;
    }

    return canPlace;
  }

  step(deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime <= 0) return;
    this.accumulator = Math.min(
      this.accumulator + deltaTime,
      MAX_ACCUMULATED_TIME,
    );
    while (this.accumulator >= this.fixedStep) {
      this.simulate(this.fixedStep);
      this.accumulator -= this.fixedStep;
    }
    this.interpolationAlpha = this.accumulator / this.fixedStep;
  }

  simulate(deltaTime) {
    for (const body of this.bodies) {
      if (body.isDragging) {
        body.previousX = body.x;
        body.previousY = body.y;
        body.previousAngle = body.angle;
        continue;
      }
      body.previousX = body.x;
      body.previousY = body.y;
      body.previousAngle = body.angle;
      body.velocityY += this.gravity * deltaTime;
      body.x += body.velocityX * deltaTime;
      body.y += body.velocityY * deltaTime;
      body.angularVelocity = clamp(body.angularVelocity, -20, 20);
      body.angle += body.angularVelocity * deltaTime;
      body.angle = ((body.angle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      body.velocityX *= 0.9995;
      body.angularVelocity *= 0.9997;
    }

    for (let iteration = 0; iteration < this.solverIterations; iteration += 1) {
      this.resolveBodyCollisions();
      this.resolveSurfaces();
    }

    for (const body of this.bodies) {
      body.angularVelocity = clamp(body.angularVelocity, -20, 20);
      if (Math.abs(body.velocityX) < 0.03) body.velocityX = 0;
      if (Math.abs(body.velocityY) < 0.03) body.velocityY = 0;
      if (Math.abs(body.angularVelocity) < 0.002) body.angularVelocity = 0;
    }
  }

  resolveBodyCollisions() {
    for (let firstIndex = 0; firstIndex < this.bodies.length; firstIndex += 1) {
      const first = this.bodies[firstIndex];
      if (first.isDragging) continue;
      const firstRadius = Math.hypot(first.width, first.height) / 2;

      for (let secondIndex = firstIndex + 1; secondIndex < this.bodies.length; secondIndex += 1) {
        const second = this.bodies[secondIndex];
        if (second.isDragging) continue;
        const radiusSum = firstRadius + Math.hypot(second.width, second.height) / 2;
        if (Math.abs(first.x - second.x) > radiusSum || Math.abs(first.y - second.y) > radiusSum) {
          continue;
        }

        const collision = getCollision(first, second);
        if (collision) this.resolveCollision(first, second, collision);
      }
    }
  }

  resolveCollision(first, second, collision) {
    const { normal, overlap } = collision;
    const contact = getContactPoint(first, second, normal);
    const contactX = contact.x;
    const contactY = contact.y;
    const firstOffsetX = contactX - first.x;
    const firstOffsetY = contactY - first.y;
    const secondOffsetX = contactX - second.x;
    const secondOffsetY = contactY - second.y;
    const firstVelocity = pointVelocity(first, firstOffsetX, firstOffsetY);
    const secondVelocity = pointVelocity(second, secondOffsetX, secondOffsetY);
    const relativeVelocity = {
      x: secondVelocity.x - firstVelocity.x,
      y: secondVelocity.y - firstVelocity.y,
    };
    const normalVelocity = relativeVelocity.x * normal.x + relativeVelocity.y * normal.y;
    const firstCross = firstOffsetX * normal.y - firstOffsetY * normal.x;
    const secondCross = secondOffsetX * normal.y - secondOffsetY * normal.x;
    const normalMass = first.inverseMass + second.inverseMass
      + firstCross ** 2 * first.inverseInertia
      + secondCross ** 2 * second.inverseInertia;

    if (normalVelocity < 0 && normalMass > 0) {
      const restitution = -normalVelocity > MIN_RESTITUTION_SPEED
        ? Math.min(first.restitution, second.restitution)
        : 0;
      const impulseMagnitude = -(1 + restitution) * normalVelocity / normalMass;
      const impulseX = normal.x * impulseMagnitude;
      const impulseY = normal.y * impulseMagnitude;
      applyImpulse(first, -impulseX, -impulseY, firstOffsetX, firstOffsetY);
      applyImpulse(second, impulseX, impulseY, secondOffsetX, secondOffsetY);

      const firstVelocity = pointVelocity(first, firstOffsetX, firstOffsetY);
      const secondVelocity = pointVelocity(second, secondOffsetX, secondOffsetY);
      const tangentVelocity = {
        x: secondVelocity.x - firstVelocity.x,
        y: secondVelocity.y - firstVelocity.y,
      };
      const normalComponent = tangentVelocity.x * normal.x + tangentVelocity.y * normal.y;
      tangentVelocity.x -= normal.x * normalComponent;
      tangentVelocity.y -= normal.y * normalComponent;
      const tangentLength = Math.hypot(tangentVelocity.x, tangentVelocity.y);

      if (tangentLength > 0.0001) {
        const tangentX = tangentVelocity.x / tangentLength;
        const tangentY = tangentVelocity.y / tangentLength;
        const firstTangentCross = firstOffsetX * tangentY - firstOffsetY * tangentX;
        const secondTangentCross = secondOffsetX * tangentY - secondOffsetY * tangentX;
        const tangentMass = first.inverseMass + second.inverseMass
          + firstTangentCross ** 2 * first.inverseInertia
          + secondTangentCross ** 2 * second.inverseInertia;
        const frictionImpulse = clamp(
          -(tangentVelocity.x * tangentX + tangentVelocity.y * tangentY) / tangentMass,
          -impulseMagnitude * Math.sqrt(first.friction * second.friction),
          impulseMagnitude * Math.sqrt(first.friction * second.friction),
        );
        applyImpulse(first, -tangentX * frictionImpulse, -tangentY * frictionImpulse, firstOffsetX, firstOffsetY);
        applyImpulse(second, tangentX * frictionImpulse, tangentY * frictionImpulse, secondOffsetX, secondOffsetY);
      }

      this.onBodyImpact?.(first, second, normal, -normalVelocity);
    }

    const inverseMass = first.inverseMass + second.inverseMass;
    if (inverseMass <= 0) return;
    const correctionMagnitude = (
      Math.max(overlap - POSITIONAL_SLOP, 0) * POSITIONAL_CORRECTION
    ) / inverseMass;
    const correctionX = normal.x * correctionMagnitude;
    const correctionY = normal.y * correctionMagnitude;
    first.x -= correctionX * first.inverseMass;
    first.y -= correctionY * first.inverseMass;
    second.x += correctionX * second.inverseMass;
    second.y += correctionY * second.inverseMass;
  }

  resolveSurfaces() {
    for (const body of this.bodies) {
      if (body.isDragging) continue;

      for (const surface of this.surfaces) {
        const vertices = body.getVertices();
        if (vertices.every((vertex) => vertex.y > surface.y)) continue;

        let penetration = 0;
        const contacts = [];

        for (const vertex of vertices) {
          if (vertex.x < surface.left || vertex.x > surface.right) continue;
          const currentPenetration = vertex.y - surface.y;
          if (currentPenetration > penetration) penetration = currentPenetration;
        }
        if (penetration <= 0) continue;

        for (const vertex of vertices) {
          if (
            vertex.x >= surface.left
            && vertex.x <= surface.right
            && penetration - (vertex.y - surface.y) < 0.5
          ) {
            contacts.push(vertex);
          }
        }
        if (!contacts.length) continue;

        const contactX = contacts.reduce((sum, point) => sum + point.x, 0) / contacts.length;
        const offsetX = contactX - body.x;
        const offsetY = surface.y - body.y;
        body.y -= Math.max(penetration - POSITIONAL_SLOP, 0) * POSITIONAL_CORRECTION;

        const velocity = pointVelocity(body, offsetX, offsetY);
        const normalVelocity = -velocity.y;
        let normalImpulse = 0;

        if (normalVelocity < 0) {
          const normalMass = body.inverseMass + offsetX ** 2 * body.inverseInertia;
          const restitution = -normalVelocity > MIN_RESTITUTION_SPEED
            ? surface.restitution
            : 0;
          normalImpulse = -(1 + restitution) * normalVelocity / normalMass;
          applyImpulse(body, 0, -normalImpulse, offsetX, offsetY);

          const contactVelocity = pointVelocity(body, offsetX, offsetY);
          const frictionMass = body.inverseMass + offsetY ** 2 * body.inverseInertia;
          const frictionImpulse = clamp(
            -contactVelocity.x / frictionMass,
            -normalImpulse * body.friction * surface.friction,
            normalImpulse * body.friction * surface.friction,
          );
          applyImpulse(body, frictionImpulse, 0, offsetX, offsetY);
        }
      }
    }
  }
}
