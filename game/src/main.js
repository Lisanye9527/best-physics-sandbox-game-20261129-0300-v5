// Tumbleyard — game controller: loop, tools, challenges, scoring and the
// deterministic screenshot presets (?shot=1..4) that build a scene, step it
// a fixed number of frames and pause, so screenshots are real renders of
// this code mid-simulation. Nothing here fetches anything: no network.
import { CHALLENGES, TOOLS, WORLD } from './config.js';
import { PhysicsWorld } from './physics.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import {
  buildBridgeGap, buildBusyYard, buildCarScene, buildChallenge, buildTowerScene,
} from './scenes.js';
import {
  explode, fireCannonBall, spawnBall, spawnCrate, spawnPlank,
  spawnRamp, spawnStarCrate, spawnWheel,
} from './parts.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot'); // '1'..'4' or null

export class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.canvas.width = WORLD.width;
    this.canvas.height = WORLD.height;
    this.world = new PhysicsWorld(WORLD.width, WORLD.height, WORLD.gravity);
    this.renderer = new Renderer(this.canvas);
    this.sound = new SoundBank();
    this.challenges = CHALLENGES;
    this.challengeId = 'tower';
    this.tool = 'drag';
    this.paused = false;
    this.score = 0;
    this.shots = 0;
    this.message = '';
    this.messageUntil = 0;
    this.mouse = { x: 0, y: 0 };
    this.ghost = null;
    this.dragBody = null;
    this.dragOffset = { x: 0, y: 0 };
    this.flag = null;
    this.starBody = null;
    this.starHome = null;
    this.won = false;
    this.lastTime = performance.now();
    this.world.onImpact = (a, b, speed, x, y) => {
      this.sound.thud(speed);
      if (speed > 260) this.renderer.addBurst(x, y, 5, '#d8c9a3');
    };
    this.input = new Input(this.canvas, this);
    this.setChallenge(SHOT ? 'free' : 'tower');
    if (SHOT) this.runShotPreset(SHOT);
    requestAnimationFrame((t) => this.frame(t));
  }

  get challenge() {
    return CHALLENGES.find((c) => c.id === this.challengeId) ?? CHALLENGES[0];
  }

  setChallenge(id) {
    this.challengeId = id;
    this.world = new PhysicsWorld(WORLD.width, WORLD.height, WORLD.gravity);
    this.world.onImpact = (a, b, speed, x, y) => {
      this.sound.thud(speed);
      if (speed > 260) this.renderer.addBurst(x, y, 5, '#d8c9a3');
    };
    this.score = 0;
    this.shots = 0;
    this.won = false;
    this.flag = null;
    this.starBody = null;
    const built = buildChallenge(this.world, id);
    this.starBody = built.star ?? this.world.bodies.find((b) => b.label === 'star') ?? null;
    if (this.starBody) this.starHome = { x: this.starBody.x, y: this.starBody.y };
    if (id === 'bridge' || id === 'car') this.flag = { x: id === 'bridge' ? 850 : 1150, y: WORLD.groundY };
    const sel = document.getElementById('challenge');
    if (sel) sel.value = id;
    this.say(`${this.challenge.name}: ${this.challenge.goal}`);
  }

  resetChallenge() { this.setChallenge(this.challengeId); this.paused = false; }

  clearDynamic() {
    this.world.clearDynamic();
    this.score = Math.max(0, this.score - 5);
    this.say('Yard cleared — build again!');
  }

  togglePause() {
    this.paused = !this.paused;
    this.say(this.paused ? 'Paused' : 'Rolling!');
  }

  setTool(id) {
    this.tool = id;
    this.ghost = null;
    this.input.refreshTool();
    const t = TOOLS.find((x) => x.id === id);
    if (t) this.say(`${t.name}: ${t.hint}`);
  }

  say(text, ms = 3200) {
    this.message = text;
    this.messageUntil = performance.now() + ms;
  }

  onPress(x, y) {
    if (this.paused) return;
    this.mouse = { x, y };
    if (this.tool === 'drag') {
      const b = this.world.bodyAt(x, y);
      if (b && !b.static) {
        this.dragBody = b;
        this.dragOffset = { x: b.x - x, y: b.y - y };
        b.vx *= 0.4; b.vy *= 0.4;
      }
      return;
    }
    if (this.tool === 'erase') {
      const b = this.world.bodyAt(x, y);
      if (b && !b.static && b.label !== 'ground') {
        this.world.remove(b);
        this.renderer.addBurst(x, y, 8, '#999999');
        this.sound.pop();
      }
      return;
    }
    if (this.tool === 'cannon') {
      fireCannonBall(this.world, 70, 90, x, y);
      this.shots++;
      this.sound.pop();
      return;
    }
    if (this.tool === 'bomb') {
      explode(this.world, x, y);
      this.renderer.addRing(x, y);
      this.renderer.addBurst(x, y, 26, '#ff9a3d');
      this.sound.boom();
      this.shots++;
      return;
    }
    if (this.world.bodies.length >= WORLD.maxBodies) {
      this.say('Too many parts — erase some first!');
      return;
    }
    const angle = this.tool === 'ramp' ? -0.45 : (Math.random() - 0.5) * 0.1;
    let made = null;
    if (this.tool === 'box') made = spawnCrate(this.world, x, y);
    else if (this.tool === 'plank') made = spawnPlank(this.world, x, y, angle);
    else if (this.tool === 'ball') made = spawnBall(this.world, x, y);
    else if (this.tool === 'wheel') made = spawnWheel(this.world, x, y);
    else if (this.tool === 'ramp') made = spawnRamp(this.world, x, y, angle);
    if (made) {
      this.score += 2;
      this.sound.click();
    }
  }

  onMove(x, y) {
    this.mouse = { x, y };
    if (this.dragBody) return;
    if (['box', 'plank', 'ball', 'wheel', 'ramp', 'cannon'].includes(this.tool)) {
      this.ghost = { x, y, angle: this.tool === 'ramp' ? -0.45 : 0 };
    } else {
      this.ghost = null;
    }
  }

  onRelease() {
    this.dragBody = null;
  }

  update(dt) {
    if (this.paused) return;
    // Dragged body follows the pointer on a stiff spring — flingable.
    if (this.dragBody) {
      const b = this.dragBody;
      const tx = this.mouse.x + this.dragOffset.x;
      const ty = this.mouse.y + this.dragOffset.y;
      b.vx += (tx - b.x) * 22 * dt;
      b.vy += (ty - b.y) * 22 * dt;
      b.vx *= 0.86; b.vy *= 0.86;
    }
    this.world.step(dt);
    this.checkWin();
  }

  checkWin() {
    if (this.won || !this.starBody) return;
    if (this.challengeId === 'tower') {
      const moved = Math.hypot(this.starBody.x - this.starHome.x, this.starBody.y - this.starHome.y);
      const fell = this.starBody.y > WORLD.groundY - 60;
      if (moved > 130 || fell) return this.win('Tower toppled! The star crate is down.');
    }
    if (this.challengeId === 'bridge' || this.challengeId === 'car') {
      const ball = this.world.bodies.find((b) => b.kind === 'circle' && !b.static);
      if (ball && this.flag && ball.x > this.flag.x - 30 && Math.abs(ball.y - WORLD.groundY) < 120) {
        return this.win('Made it to the flag!');
      }
    }
  }

  win(text) {
    this.won = true;
    this.score += 100;
    this.sound.win();
    this.say(`${text}  +100 pts — press R to play again`, 6000);
  }

  frame(t) {
    const dt = Math.min(0.05, (t - this.lastTime) / 1000);
    this.lastTime = t;
    if (performance.now() > this.messageUntil) this.message = '';
    this.update(dt);
    this.renderer.draw(this);
    requestAnimationFrame((nt) => this.frame(nt));
  }

  // ---- deterministic screenshot presets ----
  runShotPreset(shot) {
    const step = (n) => { for (let i = 0; i < n; i++) this.world.step(1 / 60); };
    if (shot === '1') {
      // Parts in motion: a busy yard, mid-tumble.
      this.world = new PhysicsWorld(WORLD.width, WORLD.height, WORLD.gravity);
      buildBusyYard(this.world);
      step(55);
      this.setTool('drag');
    } else if (shot === '2') {
      // Collapse mid-flight: tower struck by a cannonball, star crate flying.
      this.world = new PhysicsWorld(WORLD.width, WORLD.height, WORLD.gravity);
      const built = buildTowerScene(this.world);
      this.starBody = built.star;
      this.starHome = { x: this.starBody.x, y: this.starBody.y };
      fireCannonBall(this.world, 70, 120, 880, 420);
      step(48);
      fireCannonBall(this.world, 70, 120, 880, 380);
      step(26);
      this.challengeId = 'tower';
      this.setTool('cannon');
    } else if (shot === '3') {
      // The build toolbar: a half-built car on a ramp, ghost preview visible.
      this.world = new PhysicsWorld(WORLD.width, WORLD.height, WORLD.gravity);
      buildCarScene(this.world);
      step(18);
      this.setTool('wheel');
      this.ghost = { x: 640, y: 300, angle: 0 };
      this.mouse = { x: 640, y: 300 };
    } else if (shot === '4') {
      // The player's construction: a finished tower + car, standing proud.
      this.world = new PhysicsWorld(WORLD.width, WORLD.height, WORLD.gravity);
      buildBusyYard(this.world);
      const gy = WORLD.groundY;
      spawnPlank(this.world, 1009, gy - 122, 0);
      spawnCrate(this.world, 1009, gy - 168);
      spawnStarCrate(this.world, 1009, gy - 224);
      step(90);
      this.setTool('drag');
      this.score = 128;
    }
    this.paused = true;
    this.message = '';
  }
}

new Game();
