// Tumbleyard — demo scenes and challenge setups. Each builder takes the
// world and the part factories and lays out one readable situation: a tower
// to topple, a car to roll, a bridge gap to span, a busy yard in motion.
// The screenshot presets in main.js reuse these exact builders, so every
// screenshot is the real game, mid-simulation.
import { WORLD } from './config.js';
import {
  spawnBall, spawnCrate, spawnGround, spawnPlank, spawnRamp,
  spawnStarCrate, spawnWheel,
} from './parts.js';

export function buildGround(world) {
  spawnGround(world, WORLD.width, WORLD.groundY);
}

export function buildTowerScene(world) {
  // A wooden tower with a gold star crate on top, cannon on the left.
  buildGround(world);
  const cx = 880;
  const gy = WORLD.groundY;
  for (let row = 0; row < 4; row++) {
    const y = gy - 28 - row * 58;
    spawnCrate(world, cx - 58, y);
    spawnCrate(world, cx, y);
    spawnCrate(world, cx + 58, y);
    spawnPlank(world, cx, y - 38, 0);
  }
  spawnStarCrate(world, cx, gy - 28 - 4 * 58 - 40);
  spawnRamp(world, 240, gy - 60, -0.5);
  spawnWheel(world, 300, gy - 130);
  spawnBall(world, 420, gy - 120);
  spawnBall(world, 150, gy - 90);
  return { star: world.bodies.find((b) => b.label === 'star') };
}

export function buildCarScene(world) {
  // A little car, mid-roll down a ramp, with a crate pyramid ahead of it.
  buildGround(world);
  const gy = WORLD.groundY;
  spawnRamp(world, 300, gy - 90, -0.42);
  const carBody = spawnPlank(world, 330, gy - 210, -0.42);
  carBody.w = 150;
  const wheel1 = spawnWheel(world, 285, gy - 150);
  const wheel2 = spawnWheel(world, 385, gy - 150);
  wheel1.vx = 260; wheel2.vx = 260;
  carBody.vx = 260;
  const px = 950;
  spawnCrate(world, px, gy - 28);
  spawnCrate(world, px + 58, gy - 28);
  spawnCrate(world, px + 29, gy - 84);
  spawnCrate(world, px + 29, gy - 140);
  spawnStarCrate(world, px + 29, gy - 196);
  spawnBall(world, 700, gy - 200);
  spawnBall(world, 620, gy - 90);
  return { carBody, wheel1, wheel2 };
}

export function buildBusyYard(world) {
  // Free-play yard: stacks, balls and wheels already tumbling.
  buildGround(world);
  const gy = WORLD.groundY;
  spawnCrate(world, 300, gy - 28);
  spawnCrate(world, 358, gy - 28);
  spawnCrate(world, 329, gy - 84);
  spawnPlank(world, 329, gy - 122, 0.12);
  spawnCrate(world, 329, gy - 168);
  spawnStarCrate(world, 329, gy - 224);
  spawnBall(world, 520, gy - 150);
  spawnBall(world, 560, gy - 60);
  spawnWheel(world, 700, gy - 100);
  spawnWheel(world, 760, gy - 40);
  spawnPlank(world, 880, gy - 60, -0.35);
  spawnCrate(world, 980, gy - 28);
  spawnCrate(world, 1038, gy - 28);
  spawnCrate(world, 1009, gy - 84);
  spawnRamp(world, 150, gy - 70, -0.45);
  spawnBall(world, 180, gy - 160);
  return {};
}

export function buildBridgeGap(world) {
  // Two cliffs with a gap; the player must span it. A test ball waits left.
  buildGround(world);
  const gy = WORLD.groundY;
  const cliffL = spawnCrate(world, 430, gy - 60);
  cliffL.w = 260; cliffL.h = 200; cliffL.static = true; cliffL.invMass = 0; cliffL.invInertia = 0;
  const cliffR = spawnCrate(world, 850, gy - 60);
  cliffR.w = 260; cliffR.h = 200; cliffR.static = true; cliffR.invMass = 0; cliffR.invInertia = 0;
  spawnBall(world, 300, gy - 120);
  return { gapLeft: 560, gapRight: 720 };
}

export function buildChallenge(world, id) {
  if (id === 'tower') return buildTowerScene(world);
  if (id === 'bridge') return buildBridgeGap(world);
  if (id === 'car') return buildCarScene(world);
  return buildBusyYard(world);
}
