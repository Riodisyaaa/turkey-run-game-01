// Gobble Dash — the farmer. One job: the chaser. He gains on the turkey when
// it stumbles, sprints when the turkey is spotted in the open, searches when
// it hides, and corners it when the gap closes. All art is canvas-drawn.

import { PALETTE, RUN, VIEW } from './config.js';

export class Farmer {
  constructor() {
    this.gap = RUN.farmerStartGap; // px behind the turkey
    this.state = 'chase'; // chase | search | sprint | corner
    this.stateTimer = 0;
    this.runPhase = 0;
    this.angry = 0; // 0..1, how furious he looks
    this.x = 0;
  }

  get catchGap() { return RUN.farmerCatchGap; }

  update(dt, env) {
    // env: { speed, turkeyHidden, turkeyStumbling, spotted, cleanRun }
    this.runPhase += dt * (env.speed / 30);
    if (this.stateTimer > 0) this.stateTimer -= dt;

    if (this.state === 'sprint' && this.stateTimer <= 0) {
      this.state = 'chase';
    }
    if (this.state === 'search' && !env.turkeyHidden) {
      this.state = 'chase';
    }

    if (env.turkeyHidden) {
      // He has lost the trail: he slows, looks around, falls back.
      if (this.state !== 'search') { this.state = 'search'; this.stateTimer = 1.2; }
      this.gap = Math.min(RUN.farmerMaxGap, this.gap + RUN.hidePullAway * dt);
      this.angry = Math.max(0, this.angry - dt * 0.8);
      return;
    }

    if (this.state === 'sprint') {
      this.gap -= RUN.sprintClose * dt;
      this.angry = 1;
    } else {
      // The everyday chase: he creeps closer, you pull away while clean.
      this.gap -= RUN.farmerBaseGain * dt;
      if (env.cleanRun) this.gap += RUN.cleanRunBonus * dt;
      if (env.turkeyStumbling) this.gap -= 40 * dt;
      this.angry = Math.max(0, this.angry - dt * 0.3);
    }

    if (this.gap < 130 && this.state !== 'sprint') {
      this.state = 'corner';
      this.angry = Math.min(1, this.angry + dt * 2);
    } else if (this.state === 'corner' && this.gap >= 170) {
      this.state = 'chase';
    }

    this.gap = Math.max(0, Math.min(RUN.farmerMaxGap, this.gap));
    this.x = 300 - this.gap;
  }

  startSprint() {
    if (this.state === 'sprint') return false;
    this.state = 'sprint';
    this.stateTimer = RUN.spottedSprintTime;
    this.angry = 1;
    return true;
  }

  // Instant knock-backs from hazards and stumbles.
  closeBy(px) {
    this.gap = Math.max(0, this.gap - px);
  }

  pullAway(px) {
    this.gap = Math.min(RUN.farmerMaxGap, this.gap + px);
  }

  get caught() { return this.gap <= this.catchGap; }

  draw(ctx, time) {
    // Off-screen when far behind; the HUD bar still tells you he is there.
    if (this.gap > 560) return;
    const x = this.x;
    const ground = VIEW.groundY;
    const searching = this.state === 'search';
    const sprinting = this.state === 'sprint';
    ctx.save();
    ctx.translate(x, ground);
    const lean = sprinting ? 0.22 : 0.08;
    ctx.rotate(lean);

    const legSwing = Math.sin(this.runPhase) * (searching ? 3 : 12);
    // Legs (overalls).
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -34); ctx.lineTo(-4 + legSwing, -2);
    ctx.moveTo(4, -34); ctx.lineTo(4 - legSwing, -2);
    ctx.stroke();
    // Boots.
    ctx.fillStyle = '#4a2c14';
    ctx.beginPath(); ctx.ellipse(-4 + legSwing, -3, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4 - legSwing, -3, 9, 4, 0, 0, Math.PI * 2); ctx.fill();

    // Body: red plaid shirt under blue overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-14, -72, 28, 40);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -60); ctx.lineTo(14, -60);
    ctx.moveTo(-14, -48); ctx.lineTo(14, -48);
    ctx.moveTo(-4, -72); ctx.lineTo(-4, -32);
    ctx.moveTo(6, -72); ctx.lineTo(6, -32);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-12, -52, 24, 20);

    // Arms: one pumping, one holding the pitchfork.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-12, -66); ctx.lineTo(-22, -52 + Math.sin(this.runPhase) * 6);
    ctx.stroke();
    // Pitchfork.
    ctx.save();
    ctx.translate(16, -60);
    ctx.rotate(-0.5 + Math.sin(this.runPhase) * 0.08);
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, -34); ctx.stroke();
    ctx.strokeStyle = '#b8c4cc';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * 6, -34); ctx.lineTo(i * 6, -48); ctx.stroke();
    }
    ctx.restore();

    // Head + straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath(); ctx.arc(2, -84, 13, 0, Math.PI * 2); ctx.fill();
    // Moustache.
    ctx.fillStyle = '#5d4037';
    ctx.beginPath(); ctx.ellipse(6, -78, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    // Eyes: angry brows when close.
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath(); ctx.arc(5, -87, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -87, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, -92 - this.angry * 2); ctx.lineTo(8, -90);
    ctx.moveTo(15, -92 - this.angry * 2); ctx.lineTo(9, -90);
    ctx.stroke();
    // Straw hat.
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath(); ctx.ellipse(2, -94, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(2, -98, 11, 7, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#a67c44';
    ctx.fillRect(-9, -99, 22, 3);

    ctx.restore();

    // Shout bubble when he is about to corner the turkey.
    if (this.state === 'corner' || sprinting) {
      ctx.save();
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const label = sprinting ? 'GOTCHA!' : 'COME BACK HERE!';
      const w = ctx.measureText(label).width + 22;
      const bx = x + 10;
      const by = ground - 148;
      ctx.fillStyle = '#fff3d6';
      ctx.strokeStyle = '#3a2413';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(bx - w / 2, by - 18, w, 30, 8);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 8, by + 11); ctx.lineTo(bx + 2, by + 26); ctx.lineTo(bx + 10, by + 11);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b03a2e';
      ctx.fillText(label, bx, by + 4);
      ctx.restore();
    }
  }
}
