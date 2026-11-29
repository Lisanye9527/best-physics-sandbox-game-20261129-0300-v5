// Tumbleyard — a small, stable 2D rigid-body engine written from scratch.
// Bodies are circles or rotated boxes. One fixed step, two substeps, three
// solver passes: gravity, integrate, then pairwise impulse + positional
// correction. No external physics library anywhere in this game.

export function makeBody(opts) {
  const b = {
    id: opts.id,
    kind: opts.kind, // 'circle' | 'box'
    x: opts.x, y: opts.y,
    vx: 0, vy: 0,
    angle: opts.angle ?? 0,
    angVel: 0,
    static: !!opts.static,
    material: opts.material ?? 'wood',
    restitution: opts.restitution ?? 0.2,
    friction: opts.friction ?? 0.5,
    color: opts.color ?? '#c98f4e',
    dark: opts.dark ?? '#a06a2e',
    label: opts.label ?? '',
    r: opts.r ?? 0, // circle radius
    w: opts.w ?? 0, h: opts.h ?? 0, // box half extents stored as full size
    sleeping: false,
    age: 0,
  };
  if (b.kind === 'circle') {
    b.mass = Math.PI * b.r * b.r * (opts.density ?? 1) / 1000;
  } else {
    b.mass = b.w * b.h * (opts.density ?? 1) / 1000;
  }
  b.invMass = b.static || b.mass === 0 ? 0 : 1 / b.mass;
  // Rough moment of inertia, enough for believable tipping and rolling.
  b.inertia = b.kind === 'circle'
    ? 0.5 * b.mass * b.r * b.r
    : (b.mass * (b.w * b.w + b.h * b.h)) / 12;
  b.invInertia = b.static || b.inertia === 0 ? 0 : 1 / b.inertia;
  return b;
}

export class PhysicsWorld {
  constructor(width, height, gravity) {
    this.width = width;
    this.height = height;
    this.gravity = gravity;
    this.bodies = [];
    this.nextId = 1;
    this.onImpact = null; // (bodyA, bodyB, speed) => void, for sound + particles
    this.time = 0;
  }

  add(body) { this.bodies.push(body); return body; }

  remove(body) {
    const i = this.bodies.indexOf(body);
    if (i >= 0) this.bodies.splice(i, 1);
  }

  clearDynamic() {
    this.bodies = this.bodies.filter((b) => b.static);
  }

  bodyAt(x, y) {
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (b.static && b.label === 'ground') continue;
      if (containsPoint(b, x, y)) return b;
    }
    return null;
  }

  step(dt) {
    this.time += dt;
    const sub = 2;
    const h = dt / sub;
    for (let s = 0; s < sub; s++) {
      for (const b of this.bodies) {
        if (b.static) continue;
        b.vy += this.gravity * h;
        b.vx *= 0.9995; b.vy *= 0.9995;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.angle += b.angVel * h;
        b.angVel *= 0.995;
        b.age += h;
      }
      this.collideWalls();
      for (let iter = 0; iter < 3; iter++) this.solvePairs();
    }
  }

  collideWalls() {
    for (const b of this.bodies) {
      if (b.static) continue;
      const r = b.kind === 'circle' ? b.r : Math.max(b.w, b.h) / 2;
      if (b.x - r < 0) { b.x = r; if (b.vx < 0) b.vx = -b.vx * b.restitution; }
      if (b.x + r > this.width) { b.x = this.width - r; if (b.vx > 0) b.vx = -b.vx * b.restitution; }
      if (b.y - r < 0) { b.y = r; if (b.vy < 0) b.vy = -b.vy * b.restitution; }
      // Floor is a body too, but keep a hard safety net so nothing tunnels out.
      if (b.y + r > this.height + 40) { b.y = this.height + 40; b.vy = 0; b.vx *= 0.9; b.angVel *= 0.9; }
    }
  }

  solvePairs() {
    const list = this.bodies;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (a.static && b.static) continue;
        const hit = collidePair(a, b);
        if (hit) this.resolveHit(a, b, hit);
      }
    }
  }

  resolveHit(a, b, hit) {
    const { nx, ny, depth, px, py } = hit;
    const totalInv = a.invMass + b.invMass;
    if (totalInv === 0) return;
    // Positional correction, split by inverse mass, with a little slop.
    const percent = 0.8;
    const slop = 0.5;
    const corr = Math.max(depth - slop, 0) / totalInv * percent;
    a.x -= nx * corr * a.invMass;
    a.y -= ny * corr * a.invMass;
    b.x += nx * corr * b.invMass;
    b.y += ny * corr * b.invMass;
    // Relative velocity at the contact point (angular part approximated).
    const rvx = b.vx - a.vx;
    const rvy = b.vy - a.vy;
    const velAlong = rvx * nx + rvy * ny;
    const impactSpeed = -velAlong;
    if (impactSpeed > 60 && this.onImpact) this.onImpact(a, b, impactSpeed, px, py);
    if (velAlong > 0) return; // separating already
    const rest = Math.min(a.restitution, b.restitution);
    let j = -(1 + rest) * velAlong / totalInv;
    const jx = j * nx, jy = j * ny;
    a.vx -= jx * a.invMass; a.vy -= jy * a.invMass;
    b.vx += jx * b.invMass; b.vy += jy * b.invMass;
    // Coulomb friction along the tangent.
    const tx = -ny, ty = nx;
    const vt = (b.vx - a.vx) * tx + (b.vy - a.vy) * ty;
    const mu = Math.sqrt(a.friction * b.friction);
    let jt = -vt / totalInv;
    const maxF = j * mu;
    jt = Math.max(-maxF, Math.min(maxF, jt));
    a.vx -= jt * tx * a.invMass; a.vy -= jt * ty * a.invMass;
    b.vx += jt * tx * b.invMass; b.vy += jt * ty * b.invMass;
    // A nudge of spin from off-centre hits keeps towers tipping believably.
    const rx = px - a.x, ry = py - a.y;
    const torque = (rx * jy - ry * jx) * 0.00002;
    a.angVel -= torque * a.invInertia * 1000;
    const rx2 = px - b.x, ry2 = py - b.y;
    const torque2 = (rx2 * jy - ry2 * jx) * 0.00002;
    b.angVel += torque2 * b.invInertia * 1000;
  }
}

export function containsPoint(b, x, y) {
  if (b.kind === 'circle') {
    const dx = x - b.x, dy = y - b.y;
    return dx * dx + dy * dy <= b.r * b.r;
  }
  const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
  const dx = x - b.x, dy = y - b.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  return Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2;
}

function collidePair(a, b) {
  if (a.kind === 'circle' && b.kind === 'circle') return circleCircle(a, b);
  // circleBox returns the normal from the box toward the circle. The
  // solver wants the normal from a toward b, so negate exactly when the
  // circle is a (the box is b).
  if (a.kind === 'circle' && b.kind === 'box') {
    const h = circleBox(a, b);
    if (!h) return null;
    return { nx: -h.nx, ny: -h.ny, depth: h.depth, px: h.px, py: h.py };
  }
  if (a.kind === 'box' && b.kind === 'circle') return circleBox(b, a);
  return boxBox(a, b);
}

function circleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = a.r + b.r;
  if (dist >= min || dist === 0) return null;
  const nx = dx / dist, ny = dy / dist;
  return { nx, ny, depth: min - dist, px: a.x + nx * a.r, py: a.y + ny * a.r };
}

function circleBox(c, box) {
  const cos = Math.cos(-box.angle), sin = Math.sin(-box.angle);
  const dx = c.x - box.x, dy = c.y - box.y;
  const lx = dx * cos - dy * sin, ly = dx * sin + dy * cos;
  const hw = box.w / 2, hh = box.h / 2;
  const cx = Math.max(-hw, Math.min(hw, lx));
  const cy = Math.max(-hh, Math.min(hh, ly));
  const ddx = lx - cx, ddy = ly - cy;
  const distSq = ddx * ddx + ddy * ddy;
  if (distSq > c.r * c.r) return null;
  let nx, ny, depth;
  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const cos2 = Math.cos(box.angle), sin2 = Math.sin(box.angle);
    nx = (ddx / dist) * cos2 - (ddy / dist) * sin2;
    ny = (ddx / dist) * sin2 + (ddy / dist) * cos2;
    depth = c.r - dist;
  } else {
    // Circle centre inside the box: push out along the shallowest axis.
    const px = hw - Math.abs(lx), py = hh - Math.abs(ly);
    const cos2 = Math.cos(box.angle), sin2 = Math.sin(box.angle);
    if (px < py) {
      const sgn = lx >= 0 ? 1 : -1;
      nx = sgn * cos2; ny = sgn * sin2; depth = px + c.r;
    } else {
      const sgn = ly >= 0 ? 1 : -1;
      nx = -sgn * sin2; ny = sgn * cos2; depth = py + c.r;
    }
  }
  return { nx, ny, depth, px: c.x - nx * c.r, py: c.y - ny * c.r };
}

function boxBox(a, b) {
  const axes = boxAxes(a).concat(boxAxes(b));
  let minOverlap = Infinity, bestNx = 0, bestNy = 0;
  for (const [ax, ay] of axes) {
    const pa = projectBox(a, ax, ay);
    const pb = projectBox(b, ax, ay);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      let nx = ax, ny = ay;
      if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
      bestNx = nx; bestNy = ny;
    }
  }
  const px = (a.x + b.x) / 2, py = (a.y + b.y) / 2;
  return { nx: bestNx, ny: bestNy, depth: minOverlap, px, py };
}

function boxAxes(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [[c, s], [-s, c]];
}

function projectBox(b, ax, ay) {
  const corners = boxCorners(b);
  let min = Infinity, max = -Infinity;
  for (const [x, y] of corners) {
    const d = x * ax + y * ay;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

export function boxCorners(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  return [
    [b.x + (-hw * c - -hh * s), b.y + (-hw * s + -hh * c)],
    [b.x + (hw * c - -hh * s), b.y + (hw * s + -hh * c)],
    [b.x + (hw * c - hh * s), b.y + (hw * s + hh * c)],
    [b.x + (-hw * c - hh * s), b.y + (-hw * s + hh * c)],
  ];
}
