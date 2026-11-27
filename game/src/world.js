// Gobble Dash — the world the turkey runs through. One job: the scrolling
// scenery for each stage (farmyard, barn, kitchen), the ground, and the stage
// the run is in, from the distance covered.

import { PALETTE, STAGES, VIEW } from './config.js';

export class World {
  constructor() {
    this.scroll = 0; // total px scrolled, drives parallax
    this.stageIndex = 0;
    this.clouds = [];
    for (let i = 0; i < 6; i++) {
      this.clouds.push({ x: i * 260 + 80, y: 60 + (i % 3) * 46, s: 0.7 + (i % 3) * 0.25 });
    }
    this.fencePosts = [];
    for (let i = 0; i < 24; i++) this.fencePosts.push(i * 90);
    this.tiles = [];
    for (let i = 0; i < 20; i++) this.tiles.push(i * 90);
  }

  stageFor(meters) {
    for (let i = 0; i < STAGES.length; i++) {
      if (meters < STAGES[i].untilMeters) return i;
    }
    return STAGES.length - 1;
  }

  get stage() { return STAGES[this.stageIndex]; }

  update(dt, speed, meters) {
    this.scroll += speed * dt;
    this.stageIndex = this.stageFor(meters);
    for (const c of this.clouds) {
      c.x -= speed * 0.08 * dt;
      if (c.x < -120) { c.x = 1400; c.y = 50 + Math.random() * 120; }
    }
  }

  draw(ctx, time) {
    const stage = this.stage;
    const w = VIEW.width;
    const h = VIEW.height;
    const gy = VIEW.groundY;

    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, stage.skyTop);
    sky.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, gy);

    // Sun with a sleepy autumn face.
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath(); ctx.arc(1080, 110, 52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + time * 0.05;
      ctx.beginPath();
      ctx.moveTo(1080 + Math.cos(a) * 62, 110 + Math.sin(a) * 62);
      ctx.lineTo(1080 + Math.cos(a) * 76, 110 + Math.sin(a) * 76);
      ctx.stroke();
    }
    ctx.fillStyle = '#d9a05a';
    ctx.beginPath(); ctx.arc(1068, 106, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1092, 106, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1080, 118, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    // Clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const c of this.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 46 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 30 * c.s, c.y + 6, 30 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.stageIndex === 0) this.drawFarmyard(ctx, time);
    else if (this.stageIndex === 1) this.drawBarn(ctx, time);
    else this.drawKitchen(ctx, time);

    // Ground.
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, gy, w, h - gy);
    ctx.fillStyle = stage.path;
    ctx.fillRect(0, gy, w, 14);
    ctx.fillStyle = stage.groundDark;
    // Scrolling ground marks.
    const offset = this.scroll % 90;
    for (let x = -offset; x < w; x += 90) {
      ctx.beginPath(); ctx.ellipse(x + 20, gy + 52, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 60, gy + 82, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Grass tufts on the farmyard, crumbs in the kitchen.
    ctx.strokeStyle = this.stageIndex === 2 ? '#d9c9a8' : '#6a9a44';
    ctx.lineWidth = 3;
    for (let x = -offset; x < w; x += 150) {
      ctx.beginPath();
      ctx.moveTo(x, gy); ctx.lineTo(x - 5, gy - 12); ctx.moveTo(x + 6, gy); ctx.lineTo(x + 10, gy - 11);
      ctx.stroke();
    }
  }

  drawFarmyard(ctx, time) {
    const gy = VIEW.groundY;
    // Rolling hills, far layer.
    ctx.fillStyle = '#b5772f';
    ctx.beginPath();
    ctx.moveTo(0, gy);
    const off1 = (this.scroll * 0.2) % 1280;
    for (let x = -off1; x <= 1280; x += 160) {
      ctx.quadraticCurveTo(x + 80, gy - 150, x + 160, gy);
    }
    ctx.lineTo(1280, gy);
    ctx.closePath(); ctx.fill();
    // The big red barn, near layer.
    const bx = 900 - ((this.scroll * 0.35) % 1600);
    ctx.save();
    ctx.translate(bx, gy);
    ctx.fillStyle = '#a93226';
    ctx.fillRect(-110, -190, 220, 190);
    ctx.fillStyle = '#7b241c';
    ctx.beginPath(); ctx.moveTo(-122, -190); ctx.lineTo(0, -250); ctx.lineTo(122, -190); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-110, -190); ctx.lineTo(110, -190); ctx.lineTo(110, 0); ctx.lineTo(-110, 0); ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = '#f5d90a';
    ctx.beginPath(); ctx.moveTo(-60, -60); ctx.lineTo(60, -60); ctx.moveTo(0, -120); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = '#2b1a10';
    ctx.beginPath(); ctx.arc(0, -200, 16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Fence posts scrolling past.
    ctx.fillStyle = '#8a6d3b';
    const off2 = (this.scroll * 0.9) % 90;
    for (let x = -off2; x < 1280; x += 90) {
      ctx.fillRect(x, gy - 46, 8, 46);
    }
    ctx.fillRect(0, gy - 42, 1280, 6);
    // A pumpkin patch sign.
    const sx = 420 - ((this.scroll * 0.5) % 1600);
    ctx.save();
    ctx.translate(sx, gy);
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-4, -70, 8, 70);
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(-70, -108, 140, 40);
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 3;
    ctx.strokeRect(-70, -108, 140, 40);
    ctx.fillStyle = '#b03a2e';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PUMPKIN PATCH', 0, -82);
    ctx.restore();
  }

  drawBarn(ctx, time) {
    const gy = VIEW.groundY;
    // Wooden barn walls.
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(0, 0, 1280, gy);
    ctx.fillStyle = '#8a5a2e';
    for (let y = 0; y < gy; y += 64) ctx.fillRect(0, y, 1280, 5);
    // Roof beams.
    ctx.fillStyle = '#5e3a1a';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(640, 120); ctx.lineTo(1280, 0); ctx.lineTo(1280, 60); ctx.lineTo(640, 180); ctx.lineTo(0, 60); ctx.closePath(); ctx.fill();
    // Hanging lanterns, swaying.
    for (let i = 0; i < 4; i++) {
      const lx = 200 + i * 300 - ((this.scroll * 0.4) % 1200);
      const sway = Math.sin(time * 1.2 + i) * 6;
      ctx.strokeStyle = '#3a2413';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx, 120); ctx.lineTo(lx + sway, 180); ctx.stroke();
      ctx.fillStyle = '#f5c542';
      ctx.beginPath(); ctx.arc(lx + sway, 192, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(245,197,66,0.25)';
      ctx.beginPath(); ctx.arc(lx + sway, 192, 30, 0, Math.PI * 2); ctx.fill();
    }
    // Hay bales stacked at the back.
    ctx.fillStyle = PALETTE.hay;
    for (let i = 0; i < 5; i++) {
      const hx = 120 + i * 260 - ((this.scroll * 0.55) % 1300);
      ctx.beginPath(); ctx.arc(hx, gy - 26, 34, 0, Math.PI * 2); ctx.fill();
    }
    // Barn window with moonlight.
    const wx = 1050 - ((this.scroll * 0.3) % 1600);
    ctx.fillStyle = '#fde9b8';
    ctx.fillRect(wx, 180, 110, 130);
    ctx.strokeStyle = '#5e3a1a';
    ctx.lineWidth = 6;
    ctx.strokeRect(wx, 180, 110, 130);
    ctx.beginPath(); ctx.moveTo(wx + 55, 180); ctx.lineTo(wx + 55, 310); ctx.moveTo(wx, 245); ctx.lineTo(wx + 110, 245); ctx.stroke();
  }

  drawKitchen(ctx, time) {
    const gy = VIEW.groundY;
    // Tiled wall.
    ctx.fillStyle = '#e8dcc3';
    ctx.fillRect(0, 0, 1280, gy);
    ctx.strokeStyle = '#c9b896';
    ctx.lineWidth = 2;
    for (let y = 0; y < gy; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
    for (let x = -((this.scroll * 0.3) % 64); x < 1280; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, gy); ctx.stroke(); }
    // Big window over the sink: night outside, the woods beyond.
    const wx = 820 - ((this.scroll * 0.25) % 1500);
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(wx, 120, 260, 200);
    ctx.fillStyle = '#f5d90a';
    ctx.beginPath(); ctx.arc(wx + 200, 160, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e5a2e';
    ctx.beginPath(); ctx.moveTo(wx + 20, 320); ctx.lineTo(wx + 60, 220); ctx.lineTo(wx + 100, 320); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(wx + 90, 320); ctx.lineTo(wx + 140, 210); ctx.lineTo(wx + 190, 320); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 8;
    ctx.strokeRect(wx, 120, 260, 200);
    ctx.beginPath(); ctx.moveTo(wx + 130, 120); ctx.lineTo(wx + 130, 320); ctx.stroke();
    // Hanging pots and a knife block on the wall.
    for (let i = 0; i < 3; i++) {
      const px = 150 + i * 120 - ((this.scroll * 0.4) % 900);
      ctx.strokeStyle = '#5d4037';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px, 90); ctx.lineTo(px, 130); ctx.stroke();
      ctx.fillStyle = '#7f8c8d';
      ctx.beginPath(); ctx.arc(px, 150, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5d6d7e';
      ctx.beginPath(); ctx.arc(px, 150, 14, 0, Math.PI * 2); ctx.fill();
    }
    // Counter with the roasting pan, waiting.
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(0, gy - 120, 1280, 18);
    ctx.fillStyle = '#5d6d7e';
    ctx.fillRect(420 - ((this.scroll * 0.5) % 1400), gy - 152, 130, 32);
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROASTING PAN', 485 - ((this.scroll * 0.5) % 1400), gy - 128);
  }
}
