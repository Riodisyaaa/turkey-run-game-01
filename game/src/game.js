// Gobble Dash — the game itself. One job: the state machine (title, playing,
// paused, caught, escaped), the run's rules (speed, distance, stages, score,
// lives, the farmer's chase, collisions) and the staged screenshot driver.

import { RUN, SCORE, STAGES, VIEW } from './config.js';
import { mulberry32 } from './rng.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { Corn, Hazard, HazardSpawner, HideSpot, overlaps } from './hazards.js';
import { World } from './world.js';
import {
  Particles,
  drawEndScreen,
  drawHud,
  drawPauseScreen,
  drawSpottedBanner,
  drawTitleScreen,
  drawTouchButtons,
} from './render.js';

function pointInRect(px, py, rect) {
  return rect && px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export class Game {
  constructor(canvas, input, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sound = sound;
    this.world = new World();
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.particles = new Particles();
    this.spawner = new HazardSpawner(mulberry32((Date.now() % 2147483647) || 1));
    this.mode = 'title'; // title | playing | paused | caught | escaped
    this.time = 0;
    this.meters = 0;
    this.distancePx = 0;
    this.score = 0;
    this.corn = 0;
    this.lives = 3;
    this.speed = RUN.baseSpeed;
    this.spotted = 0;
    this.spottedAlarmed = false;
    this.hazards = [];
    this.corns = [];
    this.spots = [];
    this.shake = 0;
    this.stageIndex = 0;
    this.best = 0;
    this.cleanTimer = 0; // seconds since the last stumble
    this.dustTimer = 0;
    this.endResult = null;
    this.frozen = false; // screenshot driver: render a staged frame, never advance
    this.godMode = false; // screenshot driver only: hazards cannot hurt
    this.buttons = { start: null, resume: null, restart: null, jump: null, hide: null };
    this.floaters = []; // {x, y, text, life}
    this.stageAnnounce = 0;
    this.stageAnnounceText = '';
  }

  get stage() { return STAGES[this.stageIndex]; }

  startRun(seed) {
    this.spawner = new HazardSpawner(mulberry32(seed || ((Date.now() % 2147483647) || 1)));
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World();
    this.hazards = [];
    this.corns = [];
    this.spots = [];
    this.particles = new Particles();
    this.floaters = [];
    this.mode = 'playing';
    this.meters = 0;
    this.distancePx = 0;
    this.score = 0;
    this.corn = 0;
    this.lives = 3;
    this.speed = RUN.baseSpeed;
    this.spotted = 0;
    this.spottedAlarmed = false;
    this.shake = 0;
    this.stageIndex = 0;
    this.cleanTimer = 0;
    this.endResult = null;
    this.frozen = false;
    this.stageAnnounce = 0;
    this.sound.startMusic();
    this.sound.gobble();
  }

  endRun(escaped) {
    this.mode = escaped ? 'escaped' : 'caught';
    if (escaped) this.score += SCORE.escapeBonus;
    this.best = Math.max(this.best, this.score);
    this.endResult = {
      escaped,
      score: this.score,
      meters: this.meters,
      corn: this.corn,
      stageLabel: this.stage.label,
      best: this.best,
    };
    this.sound.stopMusic();
    if (escaped) {
      this.sound.escapeFanfare();
      this.particles.confetti(640, 300);
    } else {
      this.sound.caughtTune();
      this.sound.squawk();
    }
  }

  // ---- per-frame input -------------------------------------------------
  handleInput(actions, clicks) {
    if (this.mode === 'title') {
      if (actions.has('start') || actions.has('tap')) {
        for (const c of clicks) {
          if (pointInRect(c.x, c.y, this.buttons.start)) { this.sound.unlock(); this.sound.click(); this.startRun(); return; }
        }
        if (actions.has('start')) { this.sound.unlock(); this.sound.click(); this.startRun(); return; }
        if (clicks.length > 0) { this.sound.unlock(); this.sound.click(); this.startRun(); return; }
      }
      if (actions.has('mute')) this.toggleMute();
      return;
    }
    if (this.mode === 'paused') {
      if (actions.has('pause') || actions.has('start')) { this.mode = 'playing'; this.sound.click(); return; }
      for (const c of clicks) {
        if (pointInRect(c.x, c.y, this.buttons.resume)) { this.mode = 'playing'; this.sound.click(); return; }
      }
      if (actions.has('mute')) this.toggleMute();
      return;
    }
    if (this.mode === 'caught' || this.mode === 'escaped') {
      if (actions.has('start')) { this.sound.click(); this.startRun(); return; }
      for (const c of clicks) {
        if (pointInRect(c.x, c.y, this.buttons.restart)) { this.sound.unlock(); this.sound.click(); this.startRun(); return; }
      }
      if (actions.has('mute')) this.toggleMute();
      return;
    }
    // playing
    if (actions.has('pause')) { this.mode = 'paused'; this.sound.click(); return; }
    if (actions.has('mute')) { this.toggleMute(); return; }
    this.sound.unlock();
    if (actions.has('jump') || actions.has('tap')) {
      // A tap on the HIDE button hides; anywhere else jumps.
      let hid = false;
      for (const c of clicks) {
        if (pointInRect(c.x, c.y, this.buttons.hide)) {
          hid = this.tryHideNow();
          break;
        }
      }
      if (!hid) {
        for (const c of clicks) {
          if (pointInRect(c.x, c.y, this.buttons.jump)) { this.turkey.tryJump(this.sound); break; }
        }
        if (actions.has('jump')) this.turkey.tryJump(this.sound);
        else if (clicks.length > 0 && !this.buttons.hide) this.turkey.tryJump(this.sound);
        else if (clicks.length > 0) {
          const onButton = clicks.some((c) => pointInRect(c.x, c.y, this.buttons.jump));
          if (onButton) this.turkey.tryJump(this.sound);
          else if (!clicks.some((c) => pointInRect(c.x, c.y, this.buttons.hide))) this.turkey.tryJump(this.sound);
        }
      }
    }
    if (actions.has('slide')) this.turkey.trySlide(this.sound);
    if (actions.has('hide')) this.tryHideNow();
    if (this.input.slideHeld() && this.turkey.onGround && !this.turkey.hidden) {
      this.turkey.slideTimer = Math.max(this.turkey.slideTimer, 0.12);
    }
  }

  toggleMute() {
    this.sound.setMuted(!this.sound.muted);
  }

  nearestHideSpot() {
    for (const spot of this.spots) {
      if (Math.abs(spot.x - this.turkey.x) < 110) return spot;
    }
    return null;
  }

  tryHideNow() {
    const spot = this.nearestHideSpot();
    if (!spot) return false;
    const ok = this.turkey.tryHide(spot, this.sound);
    if (ok) {
      spot.used = true;
      this.spotted = 0;
      this.spottedAlarmed = false;
      this.addFloater(this.turkey.x, VIEW.groundY - 130, 'HIDDEN!');
    }
    return ok;
  }

  addFloater(x, y, text) {
    this.floaters.push({ x, y, text, life: 1.1 });
  }

  // ---- per-frame update ------------------------------------------------
  update(dt) {
    this.time += dt;
    if (this.mode !== 'playing') {
      this.particles.update(dt);
      return;
    }
    if (this.frozen) return;

    const prevStage = this.stageIndex;
    this.speed = Math.min(
      RUN.maxSpeed,
      RUN.baseSpeed + this.stageIndex * RUN.stageSpeedBonus + this.meters * RUN.distanceSpeedBonus,
    );
    this.distancePx += this.speed * dt;
    this.meters = this.distancePx / 50;
    this.stageIndex = this.world.stageFor(this.meters);
    if (this.stageIndex !== prevStage) {
      this.score += SCORE.stageBonus;
      this.stageAnnounce = 2.2;
      this.stageAnnounceText = this.stage.label;
      this.sound.stageChime();
      this.addFloater(this.turkey.x + 120, 300, `${this.stage.label}  +${SCORE.stageBonus}`);
    }
    this.score = Math.floor(this.meters) * SCORE.perMeter + this.corn * SCORE.perCorn
      + this.stageIndex * SCORE.stageBonus + (this.mode === 'escaped' ? SCORE.escapeBonus : 0);
    if (this.cleanTimer < 10) this.cleanTimer += dt;

    this.world.update(dt, this.speed, this.meters);
    this.turkey.update(dt, this.speed);
    this.farmer.update(dt, {
      speed: this.speed,
      turkeyHidden: this.turkey.hidden,
      turkeyStumbling: this.turkey.stumbleTimer > 0,
      spotted: this.spotted,
      cleanRun: this.cleanTimer > 3 && this.turkey.stumbleTimer <= 0,
    });

    // Spotted meter: the farmer sees you in the open when he is close.
    if (!this.turkey.hidden && this.farmer.gap < RUN.spottedNear) {
      const closeness = 1 + (RUN.spottedNear - this.farmer.gap) / RUN.spottedNear;
      this.spotted = Math.min(1, this.spotted + RUN.spottedRise * closeness * dt);
    } else {
      this.spotted = Math.max(0, this.spotted - RUN.spottedFall * dt);
    }
    if (this.spotted >= 1 && !this.spottedAlarmed) {
      this.spottedAlarmed = true;
      this.sound.spottedAlarm();
      if (this.farmer.startSprint()) this.addFloater(this.turkey.x + 60, 260, 'HE SAW YOU — RUN!');
    }
    if (this.spotted < 0.3) this.spottedAlarmed = false;

    // Spawning.
    const spawn = this.spawner.next(this.stage, this.speed);
    if (spawn) {
      if (spawn.hazard) this.hazards.push(spawn.hazard);
      for (const c of spawn.corns) this.corns.push(c);
      if (spawn.spot) this.spots.push(spawn.spot);
    }

    // Move everything.
    for (const h of this.hazards) h.update(dt, this.speed);
    for (const c of this.corns) c.update(dt, this.speed);
    for (const s of this.spots) s.update(dt, this.speed);
    this.hazards = this.hazards.filter((h) => !h.offscreen);
    this.corns = this.corns.filter((c) => !c.offscreen);
    this.spots = this.spots.filter((s) => !s.offscreen);

    // Running dust.
    this.dustTimer -= dt;
    if (this.dustTimer <= 0 && this.turkey.onGround && !this.turkey.hidden) {
      this.dustTimer = 0.09;
      this.particles.dust(this.turkey.x - 20, VIEW.groundY - 4);
    }

    // Collisions with hazards.
    const tb = this.turkey.hitBox();
    if (!this.turkey.hidden && this.turkey.invulnerableTimer <= 0 && !this.godMode) {
      for (const h of this.hazards) {
        if (h.hit) continue;
        if (overlaps(tb, h.hitBox())) {
          h.hit = true;
          this.onHazardHit(h);
          break;
        }
      }
    }

    // Corn pickups.
    for (const c of this.corns) {
      if (c.taken) continue;
      const dx = c.x - this.turkey.x;
      const dy = c.y - (this.turkey.feetY - 34);
      if (Math.abs(dx) < 36 && Math.abs(dy) < 44) {
        c.taken = true;
        this.corn += 1;
        this.farmer.pullAway(RUN.cornPullAway);
        this.sound.corn();
        this.particles.sparkle(c.x, c.y);
        this.addFloater(c.x, c.y - 20, '+25');
      }
    }
    this.corns = this.corns.filter((c) => !c.taken);

    // Floaters and particles.
    for (const f of this.floaters) { f.life -= dt; f.y -= 30 * dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    this.particles.update(dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.stageAnnounce > 0) this.stageAnnounce -= dt;

    // Caught? Escaped?
    if (this.farmer.caught) {
      this.endRun(false);
      return;
    }
    if (this.meters >= RUN.escapeMeters) {
      this.endRun(true);
    }
    this.sound.updateMusic(this.time);
  }

  onHazardHit(hazard) {
    this.lives -= 1;
    this.cleanTimer = 0;
    this.turkey.stumble();
    this.farmer.closeBy(RUN.hitKnockback);
    this.shake = 10;
    this.sound.hit();
    this.sound.squawk();
    this.particles.feathers(this.turkey.x, this.turkey.feetY - 40, 12);
    this.addFloater(this.turkey.x, VIEW.groundY - 140, hazard.kind === 'oven' ? 'BURNED!' : 'OUCH!');
    if (this.lives <= 0) {
      this.endRun(false);
    }
  }

  // ---- rendering -------------------------------------------------------
  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.world.draw(ctx, this.time);

    // Hiding spots sit behind the turkey; hazards and corn in front of them.
    for (const s of this.spots) s.draw(ctx, this.time);
    for (const h of this.hazards) h.draw(ctx, this.time);
    for (const c of this.corns) c.draw(ctx, this.time);

    if (this.mode !== 'title') {
      this.farmer.draw(ctx, this.time);
      this.turkey.draw(ctx, this.time);
    } else {
      // Title scene: the turkey poses centre-stage, the farmer lurks.
      const idle = new Turkey();
      idle.x = 600;
      idle.runPhase = Math.sin(this.time * 2) * 0.4;
      idle.draw(ctx, this.time);
      const lurker = new Farmer();
      lurker.gap = 300;
      lurker.x = 170;
      lurker.runPhase = 0;
      lurker.draw(ctx, this.time);
    }

    this.particles.draw(ctx);

    // Floating score texts.
    ctx.save();
    ctx.textAlign = 'center';
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.strokeStyle = '#3a2413';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();

    if (this.mode === 'playing' || this.mode === 'paused') {
      drawHud(ctx, {
        score: this.score,
        meters: this.meters,
        stageLabel: this.stage.name,
        lives: this.lives,
        farmerGap: this.farmer.gap,
        farmerState: this.farmer.state,
      });
      drawSpottedBanner(ctx, this.spotted, this.time);
      if (this.stageAnnounce > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.stageAnnounce);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff3d6';
        ctx.font = 'bold 40px system-ui, sans-serif';
        ctx.strokeStyle = '#3a2413';
        ctx.lineWidth = 7;
        ctx.strokeText(this.stageAnnounceText, VIEW.width / 2, 130);
        ctx.fillText(this.stageAnnounceText, VIEW.width / 2, 130);
        ctx.restore();
      }
      if (this.mode === 'playing') {
        const canHide = !!this.nearestHideSpot() && !this.turkey.hidden;
        const btns = drawTouchButtons(ctx, canHide, this.time);
        this.buttons.jump = btns.jump;
        this.buttons.hide = btns.hide;
        // Mute + pause chips, top right under the HUD bar.
        ctx.save();
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(43,26,16,0.6)';
        ctx.beginPath(); ctx.roundRect(1130, 74, 130, 28, 8); ctx.fill();
        ctx.fillStyle = '#fff3d6';
        ctx.fillText(this.sound.muted ? '🔇 MUTED (M)' : '🔊 SOUND (M)', 1195, 93);
        ctx.restore();
        this.buttons.muteChip = { x: 1130, y: 74, w: 130, h: 28 };
      }
      if (this.mode === 'paused') {
        this.buttons.resume = drawPauseScreen(ctx);
      }
    } else if (this.mode === 'title') {
      this.buttons.start = drawTitleScreen(ctx, this.best, this.time);
    } else if (this.mode === 'caught' || this.mode === 'escaped') {
      this.buttons.restart = drawEndScreen(ctx, this.endResult);
    }
    ctx.restore();
  }

  // ---- staged screenshots ----------------------------------------------
  // Runs the real game headlessly for a scripted stretch, then freezes the
  // frame so a screenshot captures a real render of the game's own code.
  startShot(kind) {
    if (kind === 'title') {
      this.mode = 'title';
      this.frozen = true;
      return;
    }
    if (kind === 'play') {
      this.godMode = false;
      this.startRun(1337);
      this.simulate(430, true);
      // Stage a lively mid-run frame: farmer closing in, a knife falling,
      // the turkey mid-jump over a fence, corn ahead.
      this.farmer.gap = 195;
      this.spotted = 1.0;
      this.farmer.state = 'chase';
      this.farmer.angry = 0.8;
      this.hazards.push(new Hazard('fence', 335));
      const knife = new Hazard('knife', 720);
      knife.telegraph = 0;
      knife.dropY = 240;
      knife.dropSpeed = 500;
      this.hazards.push(knife);
      this.corns.push(new Corn(940, VIEW.groundY - 150));
      this.corns.push(new Corn(984, VIEW.groundY - 150));
      this.floaters = [];
      if (this.turkey.onGround) this.turkey.tryJump(null);
      this.turkey.feetY = VIEW.groundY - 70;
      this.turkey.vy = -260;
      this.turkey.onGround = false;
      this.frozen = true;
      this.mode = 'playing';
      return;
    }
    if (kind === 'end') {
      this.godMode = false;
      this.startRun(42);
      this.simulate(6000, false);
      if (this.mode !== 'caught') {
        // Force the honest ending: the farmer finally grabs the turkey.
        this.farmer.gap = 20;
        this.endRun(false);
      }
      this.floaters = [];
      this.frozen = true;
      return;
    }
    if (kind === 'escaped') {
      this.godMode = true;
      this.startRun(7);
      this.simulate(30000, true);
      this.godMode = false;
      if (this.mode !== 'escaped') {
        this.meters = RUN.escapeMeters;
        this.distancePx = RUN.escapeMeters * 50;
        this.endRun(true);
      }
      this.floaters = [];
      this.frozen = true;
      return;
    }
    this.mode = 'title';
    this.frozen = true;
  }

  // Advance the game logic without rendering; autoPlayer jumps and hides.
  simulate(maxTicks, autoPlayer) {
    const dt = 1 / 60;
    for (let i = 0; i < maxTicks; i++) {
      if (this.mode !== 'playing') break;
      if (autoPlayer) this.autoPlay();
      this.update(dt);
    }
  }

  autoPlay() {
    if (this.turkey.hidden) return;
    // Jump when the nearest hazard is close and we are on the ground.
    let nearest = null;
    let nearestDist = Infinity;
    for (const h of this.hazards) {
      const d = h.x - this.turkey.x;
      if (d > 0 && d < nearestDist) { nearestDist = d; nearest = h; }
    }
    if (nearest && nearestDist < 300 && this.turkey.onGround) {
      this.turkey.tryJump(null);
      return;
    }
    // Hide when spotted and a spot is near.
    if (this.spotted > 0.4) {
      const spot = this.nearestHideSpot();
      if (spot) this.tryHideNow();
    }
  }
}
