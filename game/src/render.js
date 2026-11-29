// Tumbleyard — canvas renderer. Chunky hand-drawn look: gradients, grain
// lines on wood, spokes on wheels, a star on the prize crate, impact dust
// and a blast ring. Everything is drawn from the bodies themselves, so the
// screenshots can only ever show the real simulation.
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rings = [];
    this.trails = [];
  }

  addBurst(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 160;
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
        life: 0.5 + Math.random() * 0.4, max: 0.9, color,
        size: 2 + Math.random() * 4,
      });
    }
  }

  addRing(x, y) {
    this.rings.push({ x, y, r: 10, life: 0.45, max: 0.45 });
  }

  draw(state) {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    this.drawSky(ctx, W, H);
    this.drawBackdrop(ctx, W, H, state);
    for (const b of state.world.bodies) this.drawBody(ctx, b);
    this.drawParticles(ctx);
    this.drawRings(ctx);
    this.drawGhost(ctx, state);
    this.drawDragLine(ctx, state);
    this.drawHud(ctx, state, W, H);
  }

  drawSky(ctx, W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#8ec9e8');
    g.addColorStop(0.55, '#cfe9f5');
    g.addColorStop(1, '#f7e8c8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Sun and soft clouds, painted once per frame from fixed positions.
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.arc(1120, 90, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [[220, 90, 1], [520, 60, 0.7], [820, 130, 0.85]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
      ctx.arc(cx + 28 * s, cy - 8 * s, 20 * s, 0, Math.PI * 2);
      ctx.arc(cx + 54 * s, cy, 24 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBackdrop(ctx, W, H, state) {
    // Distant hills and the yard fence, then the ground slab.
    ctx.fillStyle = '#a8c48a';
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(300, 470, 640, 545);
    ctx.quadraticCurveTo(980, 610, 1280, 520);
    ctx.lineTo(1280, 720); ctx.lineTo(0, 720);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7c5a38';
    ctx.fillRect(0, 600, W, 8);
    for (let x = 20; x < W; x += 90) ctx.fillRect(x, 560, 10, 48);
    if (state.challengeId === 'bridge') {
      ctx.fillStyle = '#5f594f';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('GAP — span it!', 585, 520);
    }
    if (state.flag) {
      const f = state.flag;
      ctx.strokeStyle = '#3d4450'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x, f.y - 90); ctx.stroke();
      ctx.fillStyle = '#e05252';
      ctx.beginPath();
      ctx.moveTo(f.x, f.y - 90); ctx.lineTo(f.x + 52, f.y - 72); ctx.lineTo(f.x, f.y - 54);
      ctx.closePath(); ctx.fill();
    }
  }

  drawBody(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    if (b.kind === 'circle') {
      const g = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.1, 0, 0, b.r);
      g.addColorStop(0, b.color);
      g.addColorStop(1, b.dark);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; ctx.stroke();
      if (b.material === 'metal') {
        // Wheel spokes, or a cannonball shine.
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4;
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(-Math.cos(a) * (b.r - 6), -Math.sin(a) * (b.r - 6));
          ctx.lineTo(Math.cos(a) * (b.r - 6), Math.sin(a) * (b.r - 6));
          ctx.stroke();
        }
        ctx.fillStyle = '#23272e';
        ctx.beginPath(); ctx.arc(0, 0, b.r * 0.22, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(-b.r * 0.35, -b.r * 0.4, b.r * 0.28, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      const g = ctx.createLinearGradient(0, -b.h / 2, 0, b.h / 2);
      g.addColorStop(0, b.color);
      g.addColorStop(1, b.dark);
      ctx.fillStyle = g;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      if (b.label === 'star') {
        this.drawStar(ctx, 0, 0, 16);
      } else if (b.label === 'ground' || b.label === 'wall') {
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        for (let i = -b.w / 2 + 12; i < b.w / 2; i += 46) ctx.fillRect(i, -b.h / 2 + 6, 22, 5);
      } else {
        // Wood grain.
        ctx.strokeStyle = 'rgba(90,50,10,0.35)'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-b.w / 2 + 6, 0); ctx.lineTo(b.w / 2 - 6, 0);
        ctx.moveTo(-b.w / 2 + 6, -b.h / 4); ctx.lineTo(b.w / 2 - 6, -b.h / 4);
        ctx.moveTo(-b.w / 2 + 6, b.h / 4); ctx.lineTo(b.w / 2 - 6, b.h / 4);
        ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.arc(-b.w / 2 + 7, -b.h / 2 + 7, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(b.w / 2 - 7, b.h / 2 - 7, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  drawStar(ctx, x, y, r) {
    ctx.fillStyle = '#fff3b0';
    ctx.strokeStyle = '#c79a12'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  drawParticles(ctx) {
    const dt = 1 / 60;
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  drawRings(ctx) {
    const dt = 1 / 60;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const r of this.rings) {
      r.life -= dt;
      r.r += 420 * dt;
      ctx.globalAlpha = Math.max(0, r.life / r.max);
      ctx.strokeStyle = '#ff9a3d'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawGhost(ctx, state) {
    if (!state.ghost || state.tool === 'drag') return;
    const { x, y, angle } = state.ghost;
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 2;
    if (state.tool === 'ball' || state.tool === 'wheel' || state.tool === 'cannon') {
      ctx.beginPath(); ctx.arc(0, 0, state.tool === 'cannon' ? 18 : state.tool === 'ball' ? 24 : 30, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      const w = state.tool === 'plank' ? 150 : state.tool === 'ramp' ? 190 : 56;
      const h = state.tool === 'plank' ? 18 : state.tool === 'ramp' ? 20 : 56;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeRect(-w / 2, -h / 2, w, h);
    }
    ctx.restore();
  }

  drawDragLine(ctx, state) {
    if (!state.dragging || !state.dragBody) return;
    ctx.strokeStyle = 'rgba(43,43,43,0.6)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(state.dragBody.x, state.dragBody.y);
    ctx.lineTo(state.mouse.x, state.mouse.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawHud(ctx, state, W, H) {
    // Top bar: title, challenge, score, pause state.
    ctx.fillStyle = 'rgba(20,30,45,0.82)';
    ctx.fillRect(0, 0, W, 46);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('TUMBLEYARD', 16, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    const ch = state.challenge;
    ctx.fillText(`${ch.name} — ${ch.goal}`, 200, 30);
    ctx.textAlign = 'right';
    ctx.fillText(`Score ${state.score}   Parts ${state.world.bodies.length}   Shots ${state.shots}`, W - 16, 30);
    ctx.textAlign = 'left';
    if (state.paused) {
      // A small corner badge, never a full-screen veil: pausing must not
      // hide the yard the player just built.
      ctx.fillStyle = 'rgba(20,30,45,0.85)';
      const label = '❚❚ PAUSED — Space to resume';
      ctx.font = 'bold 18px sans-serif';
      const w = ctx.measureText(label).width + 28;
      ctx.fillRect(W - w - 12, 58, w, 34);
      ctx.fillStyle = '#ffd94a';
      ctx.textAlign = 'right';
      ctx.fillText(label, W - 26, 81);
      ctx.textAlign = 'left';
    }
    if (state.message) {
      ctx.fillStyle = 'rgba(20,30,45,0.85)';
      const w = ctx.measureText(state.message).width + 36;
      ctx.fillRect((W - w) / 2, 60, w, 40);
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, W / 2, 87);
      ctx.textAlign = 'left';
    }
  }
}
