// Gobble Dash — the turkey. One job: the player's body, physics and the way
// it looks (running, jumping, sliding, hiding, stumbling). All art is drawn
// with canvas paths, no image files.

import { PALETTE, PHYSICS, TURKEY_X, VIEW } from './config.js';

export class Turkey {
  constructor() {
    this.x = TURKEY_X;
    this.feetY = VIEW.groundY; // feet position (ground level)
    this.y = VIEW.groundY; // same as feetY; kept for the draw origin
    this.vy = 0;
    this.onGround = true;
    this.runPhase = 0;
    this.slideTimer = 0;
    this.hideTimer = 0;
    this.stumbleTimer = 0;
    this.invulnerableTimer = 0;
    this.hidden = false;
    this.hideSpot = null;
    this.facingRight = true;
    this.squash = 0; // landing squash animation, 0..1
  }

  get sliding() { return this.slideTimer > 0; }
  get jumping() { return !this.onGround; }
  get height() { return this.sliding ? 34 : 62; }
  get width() { return this.sliding ? 58 : 46; }

  // Hit box in world coordinates (x is the turkey's centre).
  hitBox() {
    return {
      x: this.x - this.width / 2,
      y: this.feetY - this.height,
      w: this.width,
      h: this.height,
    };
  }

  tryJump(sound) {
    if (!this.onGround || this.sliding || this.hidden) return false;
    this.vy = PHYSICS.jumpVelocity;
    this.onGround = false;
    this.squash = 0;
    if (sound) sound.jump();
    return true;
  }

  trySlide(sound) {
    if (!this.onGround || this.hidden) return false;
    if (this.slideTimer > 0) return false;
    this.slideTimer = PHYSICS.slideTime;
    if (sound) sound.slide();
    return true;
  }

  tryHide(spot, sound) {
    if (!this.onGround || this.hidden || !spot) return false;
    this.hidden = true;
    this.hideSpot = spot;
    this.hideTimer = PHYSICS.hideTime;
    if (sound) sound.hide();
    return true;
  }

  stumble() {
    this.stumbleTimer = PHYSICS.stumbleTime;
    this.invulnerableTimer = PHYSICS.invulnerableTime;
    this.slideTimer = 0;
    if (this.vy > 0) this.vy = 0;
  }

  update(dt, speed) {
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.slideTimer > 0) this.slideTimer -= dt;
    if (this.squash > 0) this.squash -= dt * 4;

    if (this.hidden) {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0) {
        this.hidden = false;
        this.hideSpot = null;
      }
      return;
    }

    if (!this.onGround) {
      this.vy += PHYSICS.gravity * dt;
      this.feetY += this.vy * dt;
      if (this.feetY >= VIEW.groundY) {
        this.feetY = VIEW.groundY;
        this.vy = 0;
        this.onGround = true;
        this.squash = 1;
      }
    } else if (!this.sliding) {
      this.runPhase += dt * (speed / 34);
    }
    this.y = this.feetY;
  }

  // Draw the turkey at its world position. blink hides it for a frame while
  // invulnerable (the classic "just hit" flicker).
  draw(ctx, time) {
    if (this.invulnerableTimer > 0 && Math.floor(time * 14) % 2 === 0) return;
    const x = this.x;
    const ground = this.feetY;
    ctx.save();
    ctx.translate(x, ground);
    if (this.sliding) ctx.scale(1.25, 0.62);
    else if (this.squash > 0) ctx.scale(1 + 0.18 * this.squash, 1 - 0.18 * this.squash);
    else if (!this.onGround) ctx.scale(0.96, 1.06);

    if (this.hidden) {
      // Only tail feathers and one worried eye poke out of the bush.
      this.drawTailFan(ctx, -6, -26, 0.8, time);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(6, -34, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d1d1d';
      ctx.beginPath(); ctx.arc(7, -34, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }

    const legSwing = this.onGround && !this.sliding ? Math.sin(this.runPhase) * 10 : 0;
    const wobble = this.onGround ? Math.sin(this.runPhase * 0.5) * 0.04 : 0;

    // Legs.
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -12); ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -12); ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    // Feet.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath(); ctx.ellipse(-6 + legSwing, -1, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6 - legSwing, -1, 7, 3, 0, 0, Math.PI * 2); ctx.fill();

    // Tail fan behind the body.
    this.drawTailFan(ctx, -24, -34, 1, time);

    // Body.
    ctx.save();
    ctx.rotate(wobble);
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath(); ctx.ellipse(0, -30, 26, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.turkeyLight;
    ctx.beginPath(); ctx.ellipse(4, -24, 16, 14, 0, 0, Math.PI * 2); ctx.fill();
    // Wing, flapping with the run.
    const flap = this.onGround ? Math.sin(this.runPhase) * 0.25 : -0.5;
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath(); ctx.ellipse(-4, -30 + flap * 8, 15, 10, flap, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Head.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath(); ctx.arc(20, -58, 13, 0, Math.PI * 2); ctx.fill();
    // Snood + wattle.
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath(); ctx.ellipse(24, -48, 4, 7, 0.3, 0, Math.PI * 2); ctx.fill();
    // Beak.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath(); ctx.moveTo(30, -60); ctx.lineTo(42, -55); ctx.lineTo(30, -51); ctx.closePath(); ctx.fill();
    // Eye (wide when stumbling).
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(23, -61, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath(); ctx.arc(24.5, -61, this.stumbleTimer > 0 ? 2.8 : 2, 0, Math.PI * 2); ctx.fill();
    // Little comb.
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath(); ctx.ellipse(18, -70, 5, 3, 0, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  drawTailFan(ctx, ox, oy, scale, time) {
    const colors = [PALETTE.featherBrown, PALETTE.featherGold, PALETTE.featherRed, PALETTE.featherGold, PALETTE.featherBrown];
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    for (let i = 0; i < 5; i++) {
      const angle = (-0.9 + i * 0.45) + Math.sin(time * 3 + i) * 0.03;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = colors[i];
      ctx.beginPath(); ctx.ellipse(0, -20, 7, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.ellipse(0, -32, 3, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}
