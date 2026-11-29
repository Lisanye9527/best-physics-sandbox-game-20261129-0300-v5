// Tumbleyard — mouse, touch and keyboard input. The toolbar lives in the
// DOM below the canvas; the canvas itself takes drag / place / fire clicks.
// Pointer coordinates are scaled from CSS pixels to canvas pixels.
import { TOOLS } from './config.js';

export class Input {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.mouse = { x: 0, y: 0, down: false };
    this.bindCanvas();
    this.bindKeys();
    this.buildToolbar();
  }

  toWorld(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  bindCanvas() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.game.sound.ensure();
      const p = this.toWorld(e);
      this.mouse = { x: p.x, y: p.y, down: true };
      this.game.onPress(p.x, p.y);
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      const p = this.toWorld(e);
      this.mouse.x = p.x; this.mouse.y = p.y;
      this.game.onMove(p.x, p.y);
    });
    c.addEventListener('pointerup', (e) => {
      const p = this.toWorld(e);
      this.mouse.down = false;
      this.game.onRelease(p.x, p.y);
    });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const tool = TOOLS.find((t) => t.key === e.key);
      if (tool) { this.game.setTool(tool.id); return; }
      if (e.code === 'Space') { e.preventDefault(); this.game.togglePause(); }
      if (e.key === 'r' || e.key === 'R') this.game.resetChallenge();
      if (e.key === 'c' || e.key === 'C') this.game.clearDynamic();
      if (e.key === 'Delete' || e.key === 'Backspace') this.game.clearDynamic();
    });
  }

  buildToolbar() {
    const bar = document.getElementById('toolbar');
    bar.innerHTML = '';
    for (const t of TOOLS) {
      const btn = document.createElement('button');
      btn.className = 'tool';
      btn.dataset.tool = t.id;
      btn.title = `${t.name} (${t.key}) — ${t.hint}`;
      btn.innerHTML = `<span class="k">${t.key}</span> ${t.name}`;
      btn.addEventListener('click', () => this.game.setTool(t.id));
      bar.appendChild(btn);
    }
    const mk = (label, title, fn) => {
      const btn = document.createElement('button');
      btn.className = 'act';
      btn.title = title;
      btn.textContent = label;
      btn.addEventListener('click', fn);
      bar.appendChild(btn);
      return btn;
    };
    mk('⏸ Pause', 'Space — pause / resume', () => this.game.togglePause());
    mk('↺ Reset', 'R — rebuild this challenge', () => this.game.resetChallenge());
    mk('🧹 Clear', 'C — remove all player parts', () => this.game.clearDynamic());
    const sel = document.createElement('select');
    sel.id = 'challenge';
    sel.title = 'Pick a challenge or free build';
    for (const ch of this.game.challenges) {
      const opt = document.createElement('option');
      opt.value = ch.id;
      opt.textContent = ch.name;
      sel.appendChild(opt);
    }
    sel.addEventListener('change', () => this.game.setChallenge(sel.value));
    bar.appendChild(sel);
    const snd = document.createElement('button');
    snd.className = 'act';
    snd.id = 'soundBtn';
    snd.textContent = '🔊 Sound';
    snd.addEventListener('click', () => {
      this.game.sound.enabled = !this.game.sound.enabled;
      snd.textContent = this.game.sound.enabled ? '🔊 Sound' : '🔇 Muted';
    });
    bar.appendChild(snd);
    this.refreshTool();
  }

  refreshTool() {
    for (const btn of document.querySelectorAll('#toolbar .tool')) {
      btn.classList.toggle('active', btn.dataset.tool === this.game.tool);
    }
  }
}
