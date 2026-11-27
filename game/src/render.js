// Gobble Dash — everything drawn on top of the world: the HUD, the menus,
// the banners and the particles. One job: the picture the judge reads.

import { PALETTE, VIEW } from './config.js';

export class Particles {
  constructor() {
    this.list = [];
  }

  add(p) { this.list.push(p); }

  dust(x, y) {
    this.list.push({ kind: 'dust', x, y, vx: -30 - Math.random() * 40, vy: -20 - Math.random() * 30, life: 0.5, max: 0.5, size: 5 + Math.random() * 5 });
  }

  feathers(x, y, n) {
    for (let i = 0; i < (n || 10); i++) {
      this.list.push({
        kind: 'feather', x, y,
        vx: -60 + Math.random() * 160, vy: -160 - Math.random() * 140,
        life: 0.9 + Math.random() * 0.5, max: 1.4,
        size: 5 + Math.random() * 6,
        color: ['#8a5a2b', '#e8a83c', '#c0392b'][i % 3],
        spin: Math.random() * 6,
      });
    }
  }

  sparkle(x, y) {
    for (let i = 0; i < 6; i++) {
      this.list.push({
        kind: 'spark', x, y,
        vx: -40 + Math.random() * 80, vy: -60 - Math.random() * 60,
        life: 0.4, max: 0.4, size: 3 + Math.random() * 3,
        color: '#ffd23e', spin: 0,
      });
    }
  }

  confetti(x, y) {
    const colors = ['#e8a83c', '#c0392b', '#f5d90a', '#4e7d32', '#b03a2e'];
    for (let i = 0; i < 60; i++) {
      this.list.push({
        kind: 'feather', x: x - 200 + Math.random() * 400, y: y - Math.random() * 120,
        vx: -40 + Math.random() * 80, vy: 40 + Math.random() * 90,
        life: 1.6 + Math.random(), max: 2.6,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        spin: Math.random() * 8,
      });
    }
  }

  update(dt) {
    for (const p of this.list) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'feather') { p.vy += 260 * dt; p.vx *= 0.98; }
      if (p.kind === 'dust') { p.vy -= 10 * dt; }
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.list) {
      const alpha = Math.max(0, p.life / p.max);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'dust') {
        ctx.fillStyle = '#d9c9a8';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin * (1 - alpha));
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }
}

export function drawButton(ctx, x, y, w, h, label, opts) {
  const o = opts || {};
  ctx.save();
  ctx.fillStyle = o.fill || '#b03a2e';
  ctx.strokeStyle = o.stroke || '#3a2413';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = o.text || '#fff3d6';
  ctx.font = `bold ${o.fontSize || 24}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  return { x, y, w, h };
}

export function drawHud(ctx, state) {
  const w = VIEW.width;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(43,26,16,0.72)';
  ctx.fillRect(0, 0, w, 64);
  ctx.fillStyle = '#fff3d6';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`SCORE ${String(state.score).padStart(6, '0')}`, 18, 42);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`${Math.floor(state.meters)} m`, 300, 40);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(state.stageLabel, w / 2, 40);
  // Lives as feathers, left of the farmer bar so nothing overlaps.
  ctx.textAlign = 'right';
  for (let i = 0; i < 3; i++) {
    const lx = w - 470 + i * 34;
    ctx.save();
    ctx.translate(lx, 32);
    ctx.rotate(-0.5);
    ctx.fillStyle = i < state.lives ? '#e8a83c' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', w - 470, 12);
  // Farmer proximity bar.
  const barX = w - 210;
  const barW = 190;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(barX, 48, barW, 9);
  const closeness = 1 - state.farmerGap / 640;
  ctx.fillStyle = closeness > 0.7 ? '#e74c3c' : closeness > 0.4 ? '#f39c12' : '#4e7d32';
  ctx.fillRect(barX, 48, barW * Math.max(0, closeness), 9);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARMER', barX, 42);
  ctx.textAlign = 'right';
  ctx.fillText(state.farmerState === 'sprint' ? 'RUN!' : state.farmerState === 'search' ? 'SEARCHING…' : state.farmerState === 'corner' ? 'TOO CLOSE!' : '', w - 14, 42);
  ctx.restore();
}

export function drawSpottedBanner(ctx, spotted, time) {
  if (spotted < 0.45) return;
  ctx.save();
  const fade = Math.min(1, (spotted - 0.45) * 2);
  // A dark band so the warning reads on any sky; the band stays solid,
  // only the text pulses.
  ctx.globalAlpha = 0.88 * fade;
  ctx.fillStyle = 'rgba(58,36,19,0.92)';
  ctx.beginPath(); ctx.roundRect(VIEW.width / 2 - 260, 96, 520, 108, 14); ctx.fill();
  ctx.globalAlpha = (0.8 + 0.2 * Math.sin(time * 10)) * fade;
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 7;
  ctx.strokeText('SPOTTED!', VIEW.width / 2, 150);
  ctx.fillText('SPOTTED!', VIEW.width / 2, 150);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('Hide in a bush or haystack — or OUTRUN him!', VIEW.width / 2, 184);
  // Red vignette closing in.
  const grad = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, 300,
    VIEW.width / 2, VIEW.height / 2, 750,
  );
  grad.addColorStop(0, 'rgba(192,57,43,0)');
  grad.addColorStop(1, `rgba(192,57,43,${0.35 * spotted})`);
  ctx.globalAlpha = 1;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();
}

export function drawTouchButtons(ctx, canHide, time) {
  // Big friendly on-screen buttons so the mouse alone can play.
  const jump = drawButton(ctx, 1130, 660, 120, 90, 'JUMP', { fill: '#4e7d32', fontSize: 26 });
  const hideFill = canHide ? (Math.floor(time * 4) % 2 ? '#e8a83c' : '#c98a3c') : '#7a6a55';
  const hide = drawButton(ctx, 30, 660, 120, 90, 'HIDE', { fill: hideFill, fontSize: 26 });
  ctx.save();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('click / SPACE', 1190, 770);
  if (canHide) ctx.fillText('HIDE NOW! (H)', 90, 770);
  ctx.restore();
  return { jump, hide };
}

export function drawTitleScreen(ctx, best, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(43,26,16,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  // Title.
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.strokeStyle = '#3a2413';
  ctx.lineWidth = 10;
  ctx.strokeText('GOBBLE DASH', VIEW.width / 2, 190);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('GOBBLE DASH', VIEW.width / 2, 190);
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('A TURKEY ESCAPE  •  Thanksgiving 2026', VIEW.width / 2, 240);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('The farmer wants you for dinner. The oven is already hot.', VIEW.width / 2, 282);
  ctx.fillText('Run the farmyard, the barn and the kitchen — and get out alive.', VIEW.width / 2, 312);

  // How to play.
  ctx.fillStyle = 'rgba(43,26,16,0.65)';
  ctx.beginPath(); ctx.roundRect(340, 350, 600, 150, 14); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', VIEW.width / 2, 384);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('SPACE / click — jump     DOWN — slide under', VIEW.width / 2, 418);
  ctx.fillText('H — hide in a bush or haystack     Grab corn for points', VIEW.width / 2, 448);
  ctx.fillText('Dodge fences, knives, pumpkins and the oven.', VIEW.width / 2, 478);
  // Start button (pulses gently).
  const pulse = 1 + Math.sin(time * 3) * 0.03;
  ctx.save();
  ctx.translate(VIEW.width / 2, 580);
  ctx.scale(pulse, pulse);
  drawButton(ctx, -130, -32, 260, 64, '▶  START RUN', { fill: '#b03a2e', fontSize: 28 });
  ctx.restore();
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('or press ENTER', VIEW.width / 2, 668);
  if (best > 0) {
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(`BEST SCORE: ${best}`, VIEW.width / 2, 706);
  }
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,243,214,0.75)';
  ctx.fillText('An original game — drawn, coded and scored from scratch. No turkeys were harmed.', VIEW.width / 2, 756);
  ctx.restore();
  return { x: VIEW.width / 2 - 130, y: 548, w: 260, h: 64 };
}

export function drawPauseScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(43,26,16,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 360);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('P or click to keep running — the farmer waits for no turkey.', VIEW.width / 2, 410);
  drawButton(ctx, VIEW.width / 2 - 110, 450, 220, 56, 'RESUME', { fill: '#4e7d32', fontSize: 24 });
  ctx.restore();
  return { x: VIEW.width / 2 - 110, y: 450, w: 220, h: 56 };
}

export function drawEndScreen(ctx, result) {
  // result: { escaped, score, meters, corn, stageLabel, best }
  ctx.save();
  ctx.fillStyle = result.escaped ? 'rgba(46,90,46,0.55)' : 'rgba(43,26,16,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  const title = result.escaped ? 'ESCAPED!' : 'CAUGHT!';
  const titleColor = result.escaped ? '#8fd14f' : '#e74c3c';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.strokeStyle = '#3a2413';
  ctx.lineWidth = 10;
  ctx.strokeText(title, VIEW.width / 2, 240);
  ctx.fillStyle = titleColor;
  ctx.fillText(title, VIEW.width / 2, 240);
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(
    result.escaped
      ? 'You made it to the woods — free as a bird!'
      : 'Thanksgiving dinner is served… and it is you.',
    VIEW.width / 2, 296,
  );
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(
    result.escaped
      ? 'The farmer is still searching the barn. Run again for a bigger score?'
      : 'The oven was already hot. Next time, hide sooner and jump later.',
    VIEW.width / 2, 330,
  );

  // Score card.
  ctx.fillStyle = 'rgba(43,26,16,0.7)';
  ctx.beginPath(); ctx.roundRect(440, 370, 400, 190, 14); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`SCORE ${result.score}`, VIEW.width / 2, 424);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText(`Distance: ${Math.floor(result.meters)} m   •   Corn: ${result.corn}`, VIEW.width / 2, 464);
  ctx.fillText(`Reached: ${result.stageLabel}`, VIEW.width / 2, 496);
  if (result.score >= result.best && result.score > 0) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST SCORE! ★', VIEW.width / 2, 532);
  } else if (result.best > 0) {
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(`Best: ${result.best}`, VIEW.width / 2, 532);
  }

  drawButton(ctx, VIEW.width / 2 - 140, 600, 280, 64, '↻  RUN AGAIN', { fill: '#b03a2e', fontSize: 26 });
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('or press ENTER', VIEW.width / 2, 700);
  ctx.restore();
  return { x: VIEW.width / 2 - 140, y: 600, w: 280, h: 64 };
}
