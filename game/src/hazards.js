// Gobble Dash — hazards, corn and hiding spots. One job: everything the
// turkey must dodge, jump, collect or hide behind, plus the spawn table that
// makes each stage harder than the last.

import { PALETTE, VIEW } from './config.js';
import { rangeRandom as rr, pickFrom as pick } from './rng.js';

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Hazard {
  constructor(kind, x, opts) {
    this.kind = kind; // fence | bale | knife | pumpkin | oven | swing
    this.x = x;
    this.passed = false;
    this.hit = false;
    this.w = 46;
    this.h = 60;
    this.telegraph = 0;
    this.phase = (opts && opts.phase) || 0;
    this.dropY = -60;
    this.dropSpeed = 0;
    this.swingAngle = 0;
    if (kind === 'fence') { this.w = 44; this.h = 62; }
    if (kind === 'bale') { this.w = 62; this.h = 56; }
    if (kind === 'knife') { this.w = 26; this.h = 92; this.telegraph = 0.55; }
    if (kind === 'pumpkin') { this.w = 54; this.h = 48; this.phase = Math.random() * 6; }
    if (kind === 'oven') { this.w = 150; this.h = 128; }
    if (kind === 'swing') { this.w = 30; this.h = 150; this.swingAngle = -0.9; }
  }

  get groundY() { return VIEW.groundY; }

  // Hit box; a falling knife only hurts once it is low, a swinging knife
  // only at the bottom of its arc.
  hitBox() {
    if (this.kind === 'knife') {
      const top = this.dropY;
      return { x: this.x - 13, y: top, w: 26, h: 92 };
    }
    if (this.kind === 'swing') {
      const pivotX = this.x;
      const pivotY = 300;
      const len = 170;
      const tipX = pivotX + Math.sin(this.swingAngle) * len;
      const tipY = pivotY + Math.cos(this.swingAngle) * len;
      return { x: tipX - 15, y: tipY - 46, w: 30, h: 52 };
    }
    return { x: this.x - this.w / 2, y: this.groundY - this.h, w: this.w, h: this.h };
  }

  update(dt, speed) {
    if (this.kind === 'pumpkin') {
      this.x -= speed * 1.35 * dt;
      this.phase += dt * 9;
    } else if (this.kind === 'knife') {
      if (this.telegraph > 0) {
        this.telegraph -= dt;
      } else {
        this.dropSpeed += 5200 * dt;
        this.dropY += this.dropSpeed * dt;
        if (this.dropY > this.groundY - 92) this.dropY = this.groundY - 92;
      }
    } else if (this.kind === 'swing') {
      this.swingAngle = Math.sin(this.phase) * 0.95;
      this.phase += dt * 2.4;
      this.x -= speed * dt;
      return;
    } else {
      this.x -= speed * dt;
    }
  }

  get offscreen() { return this.x < -180; }

  draw(ctx, time) {
    const gy = this.groundY;
    ctx.save();
    if (this.kind === 'fence') {
      ctx.fillStyle = '#8a6d3b';
      ctx.fillRect(this.x - 22, gy - 62, 8, 62);
      ctx.fillRect(this.x + 14, gy - 62, 8, 62);
      ctx.fillRect(this.x - 26, gy - 56, 52, 8);
      ctx.fillRect(this.x - 26, gy - 34, 52, 8);
      ctx.fillStyle = '#a67c44';
      ctx.fillRect(this.x - 26, gy - 56, 52, 3);
    } else if (this.kind === 'bale') {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath(); ctx.arc(this.x, gy - 28, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b8912a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.x, gy - 28, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(this.x, gy - 28, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HAY!', this.x, gy - 32);
    } else if (this.kind === 'knife') {
      if (this.telegraph > 0) {
        // Warning: a flashing red line where the knife will land.
        ctx.strokeStyle = Math.floor(time * 10) % 2 ? '#e74c3c' : '#ff9a8a';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(this.x, 90); ctx.lineTo(this.x, gy); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#e74c3c';
        ctx.font = 'bold 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', this.x, 80);
      }
      const y = this.dropY;
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(this.x - 11, y); ctx.lineTo(this.x + 11, y);
      ctx.lineTo(this.x, y + 78); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(this.x - 8, y - 16, 16, 20);
      ctx.fillStyle = '#fff';
      ctx.fillRect(this.x - 6, y + 8, 3, 44);
    } else if (this.kind === 'pumpkin') {
      ctx.save();
      ctx.translate(this.x, gy - 24);
      ctx.rotate(this.phase);
      ctx.fillStyle = PALETTE.pumpkin;
      ctx.beginPath(); ctx.ellipse(0, 0, 27, 23, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b95a12';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 22, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 21, 0, 0, Math.PI * 2); ctx.stroke();
      // Grinning face.
      ctx.fillStyle = '#3a2413';
      ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(-6, -10); ctx.lineTo(-4, -4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(12, -6); ctx.lineTo(6, -10); ctx.lineTo(4, -4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(12, 8); ctx.lineTo(6, 14); ctx.lineTo(-6, 14); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (this.kind === 'oven') {
      const x = this.x - 75;
      ctx.fillStyle = PALETTE.ovenBody;
      ctx.fillRect(x, gy - 128, 150, 128);
      ctx.fillStyle = '#3d4a57';
      ctx.fillRect(x, gy - 128, 150, 14);
      // Roaring fire window.
      ctx.fillStyle = '#2b1a10';
      ctx.fillRect(x + 18, gy - 96, 114, 62);
      const flick = Math.sin(time * 9 + this.x) * 6;
      ctx.fillStyle = PALETTE.ovenFire;
      ctx.beginPath();
      ctx.moveTo(x + 26, gy - 38);
      ctx.quadraticCurveTo(x + 40, gy - 84 + flick, x + 58, gy - 58);
      ctx.quadraticCurveTo(x + 76, gy - 88 - flick, x + 96, gy - 56);
      ctx.quadraticCurveTo(x + 112, gy - 78 + flick, x + 124, gy - 38);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.ellipse(x + 75, gy - 44, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
      // Danger sign.
      ctx.fillStyle = '#f5d90a';
      ctx.fillRect(x + 58, gy - 122, 34, 22);
      ctx.fillStyle = '#b03a2e';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', x + 75, gy - 106);
      // Chimney smoke.
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(x + 120, gy - 150 + Math.sin(time * 2) * 4, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 132, gy - 168, 13, 0, Math.PI * 2); ctx.fill();
    } else if (this.kind === 'swing') {
      const pivotX = this.x;
      const pivotY = 300;
      const len = 170;
      const tipX = pivotX + Math.sin(this.swingAngle) * len;
      const tipY = pivotY + Math.cos(this.swingAngle) * len;
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(pivotX, pivotY - 60); ctx.lineTo(pivotX, pivotY); ctx.stroke();
      ctx.strokeStyle = '#5d4037';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(tipX, tipY); ctx.stroke();
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(this.swingAngle);
      ctx.beginPath();
      ctx.moveTo(-9, -26); ctx.lineTo(9, -26); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-7, -38, 14, 14);
      ctx.restore();
      // Pivot hook.
      ctx.fillStyle = '#4a2c14';
      ctx.beginPath(); ctx.arc(pivotX, pivotY - 62, 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

export class Corn {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.taken = false;
    this.bob = Math.random() * 6;
  }

  update(dt, speed) { this.x -= speed * dt; this.bob += dt * 5; }
  get offscreen() { return this.x < -40; }

  draw(ctx, time) {
    const y = this.y + Math.sin(this.bob) * 3;
    ctx.save();
    ctx.translate(this.x, y);
    ctx.rotate(0.5);
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * 5, -14); ctx.lineTo(i * 5, 14); ctx.stroke();
    }
    ctx.fillStyle = '#4e7d32';
    ctx.beginPath(); ctx.ellipse(0, 18, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

export class HideSpot {
  constructor(kind, x) {
    this.kind = kind; // bush | haystack
    this.x = x;
    this.w = kind === 'bush' ? 110 : 120;
    this.h = kind === 'bush' ? 74 : 96;
    this.used = false;
  }

  get groundY() { return VIEW.groundY; }
  update(dt, speed) { this.x -= speed * dt; }
  get offscreen() { return this.x < -120; }

  hitBox() {
    return { x: this.x - this.w / 2, y: this.groundY - this.h, w: this.w, h: this.h };
  }

  draw(ctx, time) {
    const gy = this.groundY;
    ctx.save();
    if (this.kind === 'bush') {
      ctx.fillStyle = PALETTE.bush;
      ctx.beginPath(); ctx.arc(this.x - 30, gy - 30, 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(this.x, gy - 44, 32, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(this.x + 30, gy - 30, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6a9a44';
      ctx.beginPath(); ctx.arc(this.x - 12, gy - 52, 12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(this.x + 16, gy - 48, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath(); ctx.arc(this.x - 26, gy - 40, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(this.x + 22, gy - 34, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.moveTo(this.x - 60, gy);
      ctx.quadraticCurveTo(this.x - 50, gy - 96, this.x, gy - 96);
      ctx.quadraticCurveTo(this.x + 50, gy - 96, this.x + 60, gy);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b8912a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(this.x - 40, gy - 30); ctx.lineTo(this.x + 40, gy - 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(this.x - 28, gy - 58); ctx.lineTo(this.x + 28, gy - 58); ctx.stroke();
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HIDE', this.x, gy - 66);
    }
    ctx.restore();
  }
}

export class HazardSpawner {
  constructor(random) {
    this.random = random;
    this.timer = 1.4;
    this.lastX = 0;
  }

  reset() {
    this.timer = 1.4;
    this.lastX = 0;
  }

  // Decide what spawns next for this stage; returns { hazard, corns, spot }
  // (any of them may be null). Keeps a fair gap after the last obstacle.
  next(stage, speed) {
    this.timer -= 1 / 60;
    if (this.timer > 0) return null;
    const r = this.random;
    const interval = stage.spawnInterval * rr(r, 0.85, 1.2);
    this.timer = interval;
    const roll = r();
    const x = 1380 + rr(r, 0, 160);
    let hazard = null;
    let corns = [];
    let spot = null;
    if (roll < stage.ovenChance) {
      hazard = new Hazard('oven', x);
    } else if (roll < stage.ovenChance + stage.swingChance) {
      hazard = new Hazard('swing', x, { phase: rr(r, 0, 3) });
    } else if (roll < stage.ovenChance + stage.swingChance + stage.knifeChance) {
      hazard = new Hazard('knife', x);
    } else if (roll < stage.ovenChance + stage.swingChance + stage.knifeChance + stage.pumpkinChance) {
      hazard = new Hazard('pumpkin', x);
    } else if (r() < 0.55) {
      hazard = new Hazard('fence', x);
    } else {
      hazard = new Hazard('bale', x);
    }
    // Corn trails: a line of three, low or high, rewarding a jump.
    if (r() < 0.6) {
      const high = r() < 0.45;
      const baseX = x + rr(r, 120, 260);
      const y = high ? VIEW.groundY - 150 : VIEW.groundY - 70;
      for (let i = 0; i < 3; i++) corns.push(new Corn(baseX + i * 44, y));
    }
    // Hiding spots appear now and then, more often when the farmer is near.
    if (r() < 0.22) {
      spot = new HideSpot(r() < 0.5 ? 'bush' : 'haystack', x + rr(r, 320, 480));
    }
    return { hazard, corns, spot };
  }
}

export { overlaps };
