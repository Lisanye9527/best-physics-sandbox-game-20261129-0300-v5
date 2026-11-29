// Tumbleyard — part factories: every thing the player can spawn, built on
// the physics bodies from physics.js. Materials come from config.js.
import { MATERIALS } from './config.js';
import { makeBody } from './physics.js';

let uid = 1;

function spawn(world, body) {
  body.id = uid++;
  return world.add(body);
}

export function spawnCrate(world, x, y, angle = 0) {
  const m = MATERIALS.wood;
  return spawn(world, makeBody({
    kind: 'box', x, y, angle, w: 56, h: 56,
    material: 'wood', density: m.density, restitution: m.restitution,
    friction: m.friction, color: m.color, dark: m.dark,
  }));
}

export function spawnPlank(world, x, y, angle = 0) {
  const m = MATERIALS.wood;
  return spawn(world, makeBody({
    kind: 'box', x, y, angle, w: 150, h: 18,
    material: 'wood', density: m.density, restitution: m.restitution,
    friction: m.friction, color: '#d9a55f', dark: '#a06a2e',
  }));
}

export function spawnBall(world, x, y) {
  const m = MATERIALS.rubber;
  return spawn(world, makeBody({
    kind: 'circle', x, y, r: 24,
    material: 'rubber', density: m.density, restitution: m.restitution,
    friction: m.friction, color: m.color, dark: m.dark,
  }));
}

export function spawnWheel(world, x, y) {
  const m = MATERIALS.metal;
  return spawn(world, makeBody({
    kind: 'circle', x, y, r: 30,
    material: 'metal', density: m.density, restitution: m.restitution,
    friction: m.friction, color: m.color, dark: m.dark,
  }));
}

export function spawnStarCrate(world, x, y) {
  const m = MATERIALS.star;
  return spawn(world, makeBody({
    kind: 'box', x, y, w: 52, h: 52, label: 'star',
    material: 'star', density: m.density, restitution: m.restitution,
    friction: m.friction, color: m.color, dark: m.dark,
  }));
}

export function spawnRamp(world, x, y, angle) {
  // A ramp is a pinned static plank: it never moves, things slide on it.
  const m = MATERIALS.stone;
  return spawn(world, makeBody({
    kind: 'box', x, y, angle, w: 190, h: 20, static: true, label: 'ramp',
    material: 'stone', density: m.density, restitution: 0.05,
    friction: 0.35, color: '#7d7466', dark: '#5f594f',
  }));
}

export function spawnGround(world, width, groundY) {
  const ground = makeBody({
    kind: 'box', x: width / 2, y: groundY + 40, w: width + 400, h: 80,
    static: true, label: 'ground', material: 'stone',
    restitution: 0.1, friction: 0.9, color: '#6b7c5e', dark: '#4c5a42',
  });
  ground.id = uid++;
  world.add(ground);
  const leftWall = makeBody({
    kind: 'box', x: -20, y: 360, w: 40, h: 800, static: true, label: 'wall',
    material: 'stone', restitution: 0.1, friction: 0.5, color: '#6b7c5e', dark: '#4c5a42',
  });
  leftWall.id = uid++;
  world.add(leftWall);
  const rightWall = makeBody({
    kind: 'box', x: width + 20, y: 360, w: 40, h: 800, static: true, label: 'wall',
    material: 'stone', restitution: 0.1, friction: 0.5, color: '#6b7c5e', dark: '#4c5a42',
  });
  rightWall.id = uid++;
  world.add(rightWall);
  return ground;
}

export function fireCannonBall(world, fromX, fromY, toX, toY) {
  const m = MATERIALS.metal;
  const ball = spawn(world, makeBody({
    kind: 'circle', x: fromX, y: fromY, r: 18, label: 'cannonball',
    material: 'metal', density: m.density, restitution: 0.4,
    friction: 0.3, color: '#3d4450', dark: '#23272e',
  }));
  const dx = toX - fromX, dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  const speed = Math.min(1150, Math.max(420, len * 1.1));
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  return ball;
}

export function explode(world, x, y, radius = 260, power = 900) {
  // A radial blast: every dynamic body inside the radius gets shoved away.
  let hit = 0;
  for (const b of world.bodies) {
    if (b.static) continue;
    const dx = b.x - x, dy = b.y - y;
    const d = Math.hypot(dx, dy);
    if (d > radius + 40) continue;
    const f = 1 - Math.min(1, d / radius);
    const dir = d < 1 ? { x: 0, y: -1 } : { x: dx / d, y: dy / d };
    b.vx += dir.x * power * f * b.invMass * 30;
    b.vy += dir.y * power * f * b.invMass * 30 - 120 * f;
    b.angVel += (Math.random() - 0.5) * 6 * f;
    hit++;
  }
  return hit;
}
