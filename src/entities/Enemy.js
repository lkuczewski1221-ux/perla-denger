import { ALLY_CONFIG, ENEMY_CONFIG, GRAVITY, MAX_FALL_SPEED, TILE_SIZE } from '../config.js';
import { audio } from '../audio.js';
import { getSprite } from '../assets.js';
import { MiniCucumber, PoisonSpit, TearGasCloud } from './Projectile.js';

function pickTargetPlayer(playerOrPlayers, cx, cy, ignoreHidden = true) {
  const list = Array.isArray(playerOrPlayers) ? playerOrPlayers : [playerOrPlayers];
  let best = null;
  let bestDist = Infinity;
  for (const p of list) {
    if (!p || p.isDead) continue;
    if (ignoreHidden && p.isHiddenInBox) continue;
    const d = Math.hypot(p.x + p.w / 2 - cx, p.y + p.h / 2 - cy);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

// Shared burn DoT mixin helper
export function applyBurnTo(ent, duration, interval, damage) {
  ent.burnTimer = Math.max(ent.burnTimer || 0, duration);
  ent.burnInterval = interval;
  ent.burnDamage = damage;
  if (ent.burnAccum === undefined) ent.burnAccum = 0;
}

export function tickBurn(ent, dt, world) {
  if (!ent.burnTimer || ent.burnTimer <= 0) return false;
  ent.burnTimer = Math.max(0, ent.burnTimer - dt);
  ent.burnAccum = (ent.burnAccum || 0) + dt;
  if (Math.random() < dt * 12 && world) {
    world.spawnParticles(
      ent.x + Math.random() * ent.w,
      ent.y + Math.random() * ent.h,
      Math.random() < 0.5 ? '#ff922b' : '#ffe066',
      1,
      55
    );
  }
  if (ent.burnAccum >= (ent.burnInterval || 0.4)) {
    ent.burnAccum -= ent.burnInterval || 0.4;
    return ent.takeDamage(ent.burnDamage || 4, world);
  }
  return false;
}

export class MouseEnemy {
  constructor(x, y) {
    const cfg = ENEMY_CONFIG.mouse;
    this.type = 'mouse';
    this.x = x;
    this.y = y + (TILE_SIZE - cfg.height);
    this.w = cfg.width;
    this.h = cfg.height;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.damage = cfg.damage;
    this.speed = cfg.speed;
    this.scoreValue = cfg.score;
    this.dir = 1;
    this.animTime = Math.random() * 5;
    this.hitFlash = 0;
  }

  takeDamage(amount) {
    this.hp -= amount;
    this.hitFlash = 0.12;
    return this.hp <= 0;
  }

  update(dt, level) {
    this.animTime += dt * 10;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    const nextX = this.x + this.dir * this.speed * dt;
    const frontX = this.dir > 0 ? nextX + this.w + 2 : nextX - 2;
    const frontC = Math.floor(frontX / TILE_SIZE);
    const bodyR = Math.floor((this.y + this.h / 2) / TILE_SIZE);
    const floorR = Math.floor((this.y + this.h + 2) / TILE_SIZE);

    if (level.isSolidTile(frontC, bodyR) || !level.isSolidTile(frontC, floorR)) {
      this.dir *= -1;
    } else {
      this.x = nextX;
    }
  }

  render(ctx) {
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    if (this.climbing) {
      ctx.rotate(this.onWall === 1 ? -Math.PI / 2 : Math.PI / 2);
    }
    ctx.scale(this.dir, 1);

    const flash = this.hitFlash > 0;
    const sprite = getSprite('mouse');
    if (sprite) {
      ctx.rotate(Math.sin(this.animTime) * 0.08);
      if (flash) ctx.filter = 'brightness(3)';
      ctx.drawImage(sprite, -18, -14, 36, 26);
      ctx.filter = 'none';
      ctx.restore();
      if (this.hp < this.maxHp) {
        drawMiniHealthBar(ctx, this.x, this.y - 6, this.w, this.hp / this.maxHp);
      }
      return;
    }

    const legShift = Math.sin(this.animTime) * 2;
    const tailWag = Math.sin(this.animTime * 1.4) * 2;

    ctx.fillStyle = '#f06595';
    ctx.fillRect(-19, 1 + tailWag * 0.5, 6, 2);
    ctx.fillRect(-23, -1 + tailWag, 5, 2);

    ctx.fillStyle = flash ? '#ffffff' : '#7b8494';
    ctx.fillRect(-12, -3, 20, 9);
    ctx.fillStyle = flash ? '#ffffff' : '#9aa3b2';
    ctx.fillRect(-10, -5, 16, 4);

    ctx.fillStyle = flash ? '#ffffff' : '#8d96a6';
    ctx.fillRect(6, -3, 7, 7);
    ctx.fillStyle = '#f783ac';
    ctx.fillRect(12, 0, 3, 3);

    ctx.fillStyle = flash ? '#ffffff' : '#6c757d';
    ctx.fillRect(3, -8, 6, 6);
    ctx.fillStyle = '#faa2c1';
    ctx.fillRect(5, -6, 3, 3);

    ctx.fillStyle = '#111';
    ctx.fillRect(9, -2, 2, 2);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(10, -2, 1, 1);

    ctx.fillStyle = '#f06595';
    ctx.fillRect(-8 + legShift, 6, 4, 2);
    ctx.fillRect(3 - legShift, 6, 4, 2);

    ctx.restore();

    if (this.hp < this.maxHp) {
      drawMiniHealthBar(ctx, this.x, this.y - 6, this.w, this.hp / this.maxHp);
    }
  }
}

export class CucumberEnemy {
  constructor(x, y, isBossMinion = false) {
    const cfg = ENEMY_CONFIG.cucumber;
    this.type = 'cucumber';
    this.isBossMinion = isBossMinion;
    this.originX = x + 5;
    this.x = x + 5;
    this.y = y;
    this.w = cfg.width;
    this.h = cfg.height;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.damage = cfg.damage;
    this.detectRange = cfg.detectRange;
    this.fireInterval = cfg.fireInterval;
    this.patrolRange = cfg.patrolRange;
    this.speed = cfg.speed;
    this.scoreValue = cfg.score;

    this.dir = -1;
    this.patrolDir = Math.random() < 0.5 ? 1 : -1;
    this.fireTimer = 0.8 + Math.random() * 0.7;
    this.animTime = Math.random() * 5;
    this.hitFlash = 0;
    this.throwAnim = 0;
    this.vy = 0;
  }

  takeDamage(amount) {
    this.hp -= amount;
    this.hitFlash = 0.12;
    return this.hp <= 0;
  }

  update(dt, level, player, world) {
    this.animTime += dt * 5;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.throwAnim > 0) this.throwAnim = Math.max(0, this.throwAnim - dt);

    // Apply gravity if spawned mid-air (e.g., summoned by boss)
    const floorRNow = Math.floor((this.y + this.h + 2) / TILE_SIZE);
    const midC = Math.floor((this.x + this.w / 2) / TILE_SIZE);
    if (!level.isSolidTile(midC, floorRNow)) {
      this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);
      this.y += this.vy * dt;
      const botR = Math.floor((this.y + this.h) / TILE_SIZE);
      if (level.isSolidTile(midC, botR)) {
        this.y = botR * TILE_SIZE - this.h;
        this.vy = 0;
        this.originX = this.x;
      }
    } else {
      this.vy = 0;
      const nextX = this.x + this.patrolDir * this.speed * dt;
      const frontX = this.patrolDir > 0 ? nextX + this.w + 2 : nextX - 2;
      const frontC = Math.floor(frontX / TILE_SIZE);
      const bodyR = Math.floor((this.y + this.h / 2) / TILE_SIZE);
      const floorR = Math.floor((this.y + this.h + 2) / TILE_SIZE);

      if (
        Math.abs(nextX - this.originX) > this.patrolRange ||
        level.isSolidTile(frontC, bodyR) ||
        !level.isSolidTile(frontC, floorR)
      ) {
        this.patrolDir *= -1;
      } else {
        this.x = nextX;
      }
    }

    const targetPlayer = pickTargetPlayer(player, this.x + this.w / 2, this.y + this.h / 2, true);
    if (!targetPlayer) return;

    const dx = targetPlayer.x + targetPlayer.w / 2 - (this.x + this.w / 2);
    const dy = targetPlayer.y + targetPlayer.h / 2 - (this.y + this.h / 2);
    const dist = Math.hypot(dx, dy);

    this.dir = dx < 0 ? -1 : 1;

    this.fireTimer -= dt;
    if (dist <= this.detectRange && this.fireTimer <= 0) {
      this.fireTimer = this.fireInterval;
      this.throwAnim = 0.25;

      const flightTime = Math.max(0.45, Math.min(0.95, dist / 280));
      const g = 900;
      const vx = Math.max(-280, Math.min(280, dx / flightTime));
      const vy = Math.max(-420, Math.min(-180, (dy - 0.5 * g * flightTime * flightTime) / flightTime));

      world.enemyProjectiles.push(
        new MiniCucumber(this.x + this.w / 2 - 6, this.y + 4, vx, vy, ENEMY_CONFIG.cucumber.damage, ENEMY_CONFIG.cucumber.splashRadius, this)
      );
      audio.cucumberThrow();
    }
  }

  render(ctx) {
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(this.animTime) * 0.05);
    if (this.throwAnim > 0) ctx.scale(1.12, 0.9);

    const flash = this.hitFlash > 0;
    const sprite = getSprite('cucumber');
    if (sprite) {
      ctx.scale(this.dir, 1);
      if (flash) ctx.filter = 'brightness(3)';
      ctx.drawImage(sprite, -18, -22, 36, 40);
      ctx.filter = 'none';
      ctx.restore();
      if (this.hp < this.maxHp) {
        drawMiniHealthBar(ctx, this.x - 2, this.y - 8, this.w + 4, this.hp / this.maxHp);
      }
      return;
    }

    const hw = this.w / 2;
    const hh = this.h / 2;

    ctx.fillStyle = '#74b816';
    ctx.fillRect(-2, -hh - 4, 4, 5);

    ctx.fillStyle = flash ? '#ffffff' : '#2b8a3e';
    ctx.fillRect(-hw + 2, -hh, this.w - 4, this.h);
    ctx.fillRect(-hw, -hh + 3, this.w, this.h - 6);

    ctx.fillStyle = flash ? '#ffffff' : '#40c057';
    ctx.fillRect(-hw + 4, -hh + 2, 5, this.h - 4);

    ctx.fillStyle = flash ? '#ffffff' : '#1b5e20';
    ctx.fillRect(-hw - 1, -hh + 6, 3, 3);
    ctx.fillRect(hw - 2, -hh + 12, 3, 3);
    ctx.fillRect(-hw - 1, hh - 9, 3, 3);
    ctx.fillRect(hw - 2, hh - 7, 3, 3);

    const faceOff = this.dir * 2;
    ctx.fillStyle = '#fff';
    ctx.fillRect(-6 + faceOff, -7, 5, 5);
    ctx.fillRect(2 + faceOff, -7, 5, 5);
    ctx.fillStyle = '#e03131';
    ctx.fillRect(-4 + faceOff + this.dir, -5, 2, 2);
    ctx.fillRect(4 + faceOff + this.dir, -5, 2, 2);

    ctx.fillStyle = '#111';
    ctx.fillRect(-7 + faceOff, -9, 6, 2);
    ctx.fillRect(2 + faceOff, -9, 6, 2);
    ctx.fillRect(-2 + faceOff, -8, 5, 2);

    ctx.fillStyle = '#111';
    ctx.fillRect(-5 + faceOff, 2, 11, 4);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-4 + faceOff, 3, 2, 2);
    ctx.fillRect(0 + faceOff, 3, 2, 2);
    ctx.fillRect(3 + faceOff, 3, 2, 2);

    ctx.restore();

    if (this.hp < this.maxHp) {
      drawMiniHealthBar(ctx, this.x - 2, this.y - 8, this.w + 4, this.hp / this.maxHp);
    }
  }
}

// Surface-crawling Spider (floor, walls, ceiling) + Poison Spit attack
// Surface index: 0 = floor, 1 = rightWall, 2 = ceiling, 3 = leftWall
const SURFACE_DOWN = [
  [0, 1],  // floor -> solid below
  [1, 0],  // rightWall -> solid on right
  [0, -1], // ceiling -> solid above
  [-1, 0], // leftWall -> solid on left
];

const SURFACE_TANGENT = [
  [1, 0],  // floor -> +x
  [0, -1], // rightWall -> -y (up)
  [-1, 0], // ceiling -> -x (left)
  [0, 1],  // leftWall -> +y (down)
];

export class SpiderEnemy {
  constructor(x, y, { startFalling = false, isBossMinion = false } = {}) {
    const cfg = ENEMY_CONFIG.spider;
    this.type = 'spider';
    this.isBossMinion = isBossMinion;
    this.w = 20;
    this.h = 20;
    this.x = x + (TILE_SIZE - this.w) / 2;
    this.y = y + (TILE_SIZE - this.h) / 2;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.damage = cfg.damage;
    this.speed = cfg.speed;
    this.detectRange = cfg.detectRange;
    this.scoreValue = cfg.score;

    this.surface = 0; // 0: floor, 1: rightWall, 2: ceiling, 3: leftWall
    this.dir = Math.random() < 0.5 ? 1 : -1;
    this.falling = startFalling;
    this.vy = 0;
    this.initialized = !startFalling;

    this.spitTimer = cfg.fireMinInterval + Math.random() * (cfg.fireMaxInterval - cfg.fireMinInterval);
    this.spitTelegraph = 0;
    this.animTime = Math.random() * 6;
    this.hitFlash = 0;
  }

  takeDamage(amount) {
    this.hp -= amount;
    this.hitFlash = 0.12;
    return this.hp <= 0;
  }

  _snapToNearestSurface(level) {
    const c = Math.floor((this.x + this.w / 2) / TILE_SIZE);
    const r = Math.floor((this.y + this.h / 2) / TILE_SIZE);
    // Prefer ceiling if solid above, else floor, else left/right wall
    if (level.isSolidTile(c, r - 1)) {
      this.surface = 2;
      this.y = r * TILE_SIZE;
    } else if (level.isSolidTile(c, r + 1)) {
      this.surface = 0;
      this.y = (r + 1) * TILE_SIZE - this.h;
    } else if (level.isSolidTile(c + 1, r)) {
      this.surface = 1;
      this.x = (c + 1) * TILE_SIZE - this.w;
    } else if (level.isSolidTile(c - 1, r)) {
      this.surface = 3;
      this.x = c * TILE_SIZE;
    } else {
      this.falling = true;
    }
    this.initialized = true;
  }

  update(dt, level, player, world) {
    this.animTime += dt * 12;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    if (!this.initialized) {
      this._snapToNearestSurface(level);
    }

    if (this.falling) {
      this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);
      this.y += this.vy * dt;
      const midC = Math.floor((this.x + this.w / 2) / TILE_SIZE);
      const botR = Math.floor((this.y + this.h) / TILE_SIZE);
      if (level.isSolidTile(midC, botR)) {
        this.y = botR * TILE_SIZE - this.h;
        this.vy = 0;
        this.falling = false;
        this.surface = 0;
      }
    } else {
      this._crawlSurface(dt, level);
    }

    // Poison spit logic
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    const targetPlayer = pickTargetPlayer(player, cx, cy, true);
    if (!targetPlayer) {
      this.spitTelegraph = 0;
      return;
    }
    const px = targetPlayer.x + targetPlayer.w / 2;
    const py = targetPlayer.y + targetPlayer.h / 2;
    const dist = Math.hypot(px - cx, py - cy);

    if (this.spitTelegraph > 0) {
      this.spitTelegraph -= dt;
      if (this.spitTelegraph <= 0) {
        const ang = Math.atan2(py - cy, px - cx);
        const spd = 295;
        world.enemyProjectiles.push(
          new PoisonSpit(cx - 5, cy - 5, Math.cos(ang) * spd, Math.sin(ang) * spd - 35)
        );
        audio.poisonSpit();
      }
    } else {
      this.spitTimer -= dt;
      if (this.spitTimer <= 0 && dist <= this.detectRange && !this.falling) {
        const cfg = ENEMY_CONFIG.spider;
        this.spitTimer =
          cfg.fireMinInterval + Math.random() * (cfg.fireMaxInterval - cfg.fireMinInterval);
        this.spitTelegraph = 0.25;
      }
    }
  }

  _crawlSurface(dt, level) {
    const [tx0, ty0] = SURFACE_TANGENT[this.surface];
    const tx = tx0 * this.dir;
    const ty = ty0 * this.dir;
    const [dx, dy] = SURFACE_DOWN[this.surface];

    const step = this.speed * dt;
    const nx = this.x + tx * step;
    const ny = this.y + ty * step;

    const cx = nx + this.w / 2;
    const cy = ny + this.h / 2;

    // 1. Check for concave corner (solid wall directly ahead)
    const aheadX = cx + tx * (this.w / 2 + 1);
    const aheadY = cy + ty * (this.h / 2 + 1);
    const aheadC = Math.floor(aheadX / TILE_SIZE);
    const aheadR = Math.floor(aheadY / TILE_SIZE);

    if (level.isSolidTile(aheadC, aheadR)) {
      // Snap flush to the wall we hit and climb onto it
      if (tx > 0) this.x = aheadC * TILE_SIZE - this.w;
      else if (tx < 0) this.x = (aheadC + 1) * TILE_SIZE;
      if (ty > 0) this.y = aheadR * TILE_SIZE - this.h;
      else if (ty < 0) this.y = (aheadR + 1) * TILE_SIZE;

      this.surface = (this.surface + this.dir + 4) % 4;
      return;
    }

    // Move forward
    this.x = nx;
    this.y = ny;

    // 2. Check if surface beneath spider still exists
    const underX = cx + dx * (this.w / 2 + 3);
    const underY = cy + dy * (this.h / 2 + 3);
    const underC = Math.floor(underX / TILE_SIZE);
    const underR = Math.floor(underY / TILE_SIZE);

    if (!level.isSolidTile(underC, underR)) {
      // Check trailing edge to see if we wrapped around a convex corner
      const backUnderX = cx - tx * (this.w / 2) + dx * (this.w / 2 + 3);
      const backUnderY = cy - ty * (this.h / 2) + dy * (this.h / 2 + 3);
      const buC = Math.floor(backUnderX / TILE_SIZE);
      const buR = Math.floor(backUnderY / TILE_SIZE);

      if (level.isSolidTile(buC, buR)) {
        // Wrap around the convex corner onto the perpendicular face of tile (buC, buR)
        const nextSurface = (this.surface - this.dir + 4) % 4;
        this.surface = nextSurface;
        // Align flush against tile (buC, buR)
        if (nextSurface === 0) this.y = buR * TILE_SIZE - this.h;
        else if (nextSurface === 1) this.x = buC * TILE_SIZE - this.w;
        else if (nextSurface === 2) this.y = (buR + 1) * TILE_SIZE;
        else if (nextSurface === 3) this.x = (buC + 1) * TILE_SIZE;
      } else {
        // Surface disappeared (e.g. crumbling tile) -> fall!
        this.falling = true;
        this.vy = 0;
      }
    }
  }

  render(ctx) {
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);

    // Rotate sprite to align feet with attached surface
    const angles = [0, -Math.PI / 2, Math.PI, Math.PI / 2];
    ctx.rotate(angles[this.surface]);

    const flash = this.hitFlash > 0;
    const sprite = getSprite('spider');
    if (sprite) {
      ctx.scale(this.dir, 1);
      ctx.translate(0, Math.sin(this.animTime) * 1.2);
      if (flash) ctx.filter = 'brightness(3)';
      else if (this.spitTelegraph > 0) ctx.filter = 'brightness(1.5) drop-shadow(0 0 4px #51cf66)';
      ctx.drawImage(sprite, -16, -14, 32, 26);
      ctx.filter = 'none';
      ctx.restore();
      if (this.hp < this.maxHp) {
        drawMiniHealthBar(ctx, this.x, this.y - 7, this.w, this.hp / this.maxHp);
      }
      return;
    }

    const legWiggle = Math.sin(this.animTime) * 2.5;

    // 8 animated spider legs
    ctx.strokeStyle = flash ? '#ffffff' : '#2b2238';
    ctx.lineWidth = 2;
    for (let side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const off = -5 + i * 3.3;
        const lift = (i % 2 === 0 ? legWiggle : -legWiggle) * 0.6;
        ctx.beginPath();
        ctx.moveTo(off, 0);
        ctx.lineTo(off + side * 6, -3 + lift);
        ctx.lineTo(off + side * 9, 8);
        ctx.stroke();
      }
    }

    // Abdomen + head
    ctx.fillStyle = flash ? '#ffffff' : '#3b2447';
    ctx.beginPath();
    ctx.arc(-2, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#21152b';
    ctx.beginPath();
    ctx.arc(4, 1, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Poison sac glow (brighter when about to spit)
    ctx.fillStyle = this.spitTelegraph > 0 ? '#a9e34b' : '#51cf66';
    ctx.fillRect(-5, -2, 4, 3);

    // Glowing eyes
    ctx.fillStyle = this.spitTelegraph > 0 ? '#d8f5a2' : '#ff4d6d';
    ctx.fillRect(5, -1, 2, 2);
    ctx.fillRect(7, 1, 2, 2);

    ctx.restore();

    if (this.hp < this.maxHp) {
      drawMiniHealthBar(ctx, this.x, this.y - 7, this.w, this.hp / this.maxHp);
    }
  }
}

function drawMiniHealthBar(ctx, x, y, w, ratio, color = null) {
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = color || (ratio > 0.4 ? '#51cf66' : '#ff6b6b');
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * ratio), 2);
}

// =========================================================================
// MINI-BAT (Fast flying melee diver — NO projectiles!)
// =========================================================================
export class MiniBatEnemy {
  constructor(x, y, isBossMinion = false) {
    const cfg = ENEMY_CONFIG.minibat;
    this.type = 'minibat';
    this.isBatLike = true;
    this.isBossMinion = isBossMinion;
    this.stunTimer = 0;
    this.x = x;
    this.y = y;
    this.homeY = y;
    this.w = cfg.width;
    this.h = cfg.height;
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.damage = cfg.damage;
    this.speed = cfg.speed;
    this.diveSpeed = cfg.diveSpeed;
    this.detectRange = cfg.detectRange;
    this.scoreValue = cfg.score;

    this.vx = 0;
    this.vy = 0;
    this.dir = Math.random() < 0.5 ? 1 : -1;
    this.aiState = 'patrol'; // 'patrol' | 'dive' | 'recover'
    this.stateTimer = 0;
    this.animTime = Math.random() * 6;
    this.hitFlash = 0;
  }

  takeDamage(amount) {
    this.hp -= amount;
    this.hitFlash = 0.12;
    return this.hp <= 0;
  }

  update(dt, level, player) {
    this.animTime += dt * 16;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      this.vx *= 0.85;
      this.vy *= 0.85;
      return;
    }

    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    const targetPlayer = pickTargetPlayer(player, cx, cy, true);
    const px = targetPlayer ? targetPlayer.x + targetPlayer.w / 2 : cx + this.dir * 500;
    const py = targetPlayer ? targetPlayer.y + targetPlayer.h / 2 : cy;
    const dist = targetPlayer ? Math.hypot(px - cx, py - cy) : Infinity;

    if (this.aiState === 'patrol') {
      this.vx = this.dir * this.speed;
      this.vy = Math.sin(this.animTime * 0.4) * 35;
      const aheadC = Math.floor((this.dir > 0 ? this.x + this.w + 4 : this.x - 4) / TILE_SIZE);
      const midR = Math.floor(cy / TILE_SIZE);
      if (level.isSolidTile(aheadC, midR)) this.dir *= -1;

      if (dist <= this.detectRange) {
        this.aiState = 'dive';
        const ang = Math.atan2(py - cy, px - cx);
        this.vx = Math.cos(ang) * this.diveSpeed;
        this.vy = Math.sin(ang) * this.diveSpeed;
        this.dir = this.vx >= 0 ? 1 : -1;
        this.stateTimer = 0.95;
      }
    } else if (this.aiState === 'dive') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 || dist < 18) {
        this.aiState = 'recover';
        this.vx = -this.dir * 85;
        this.vy = -170;
        this.stateTimer = 0.7;
      }
    } else if (this.aiState === 'recover') {
      this.stateTimer -= dt;
      this.vy += 120 * dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'patrol';
      }
    }

    // Move with simple solid-tile bounce
    const nx = this.x + this.vx * dt;
    const ny = this.y + this.vy * dt;
    const tc = Math.floor((nx + this.w / 2) / TILE_SIZE);
    const tr = Math.floor((ny + this.h / 2) / TILE_SIZE);
    if (level.isSolidTile(tc, tr)) {
      this.vx = -this.vx * 0.5;
      this.vy = -Math.abs(this.vy) * 0.5 - 60;
      this.aiState = 'recover';
      this.stateTimer = 0.55;
    } else {
      this.x = nx;
      this.y = ny;
    }
  }

  render(ctx) {
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    if (this.climbing) {
      ctx.rotate(this.onWall === 1 ? -Math.PI / 2 : Math.PI / 2);
    }
    ctx.scale(this.dir, 1);

    const flash = this.hitFlash > 0;
    const sprite = getSprite('enemy_minibat');
    if (sprite) {
      ctx.scale(1, 1 + Math.sin(this.animTime) * 0.14);
      if (flash) ctx.filter = 'brightness(3)';
      ctx.drawImage(sprite, -16, -12, 32, 24);
      ctx.filter = 'none';
      ctx.restore();
      if (this.hp < this.maxHp) drawMiniHealthBar(ctx, this.x, this.y - 6, this.w, this.hp / this.maxHp);
      return;
    }

    const flap = Math.sin(this.animTime) * 6;
    ctx.fillStyle = flash ? '#ffffff' : '#3b2454';
    // Wings
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-14, -6 + flap);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(14, -6 + flap);
    ctx.lineTo(10, 5);
    ctx.closePath();
    ctx.fill();
    // Body & yellow eyes
    ctx.fillStyle = flash ? '#ffffff' : '#20132e';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(-3, -2, 2, 2);
    ctx.fillRect(1, -2, 2, 2);

    ctx.restore();
    if (this.hp < this.maxHp) drawMiniHealthBar(ctx, this.x, this.y - 6, this.w, this.hp / this.maxHp);
  }
}

// =========================================================================
// OBESE / ROLLING CAT (Heavy ground crusher with 0.5s curl telegraph + high-speed roll)
// =========================================================================
export class ObeseCatEnemy {
  constructor(x, y, isBossMinion = false) {
    const cfg = ENEMY_CONFIG.obeseCat;
    this.type = 'obese_cat';
    this.isBossMinion = isBossMinion;
    this.w = cfg.width;
    this.h = cfg.height;
    this.x = x;
    this.y = y + (TILE_SIZE - this.h);
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.damage = cfg.damage;
    this.walkSpeed = cfg.walkSpeed;
    this.rollSpeed = cfg.rollSpeed;
    this.detectRange = cfg.detectRange;
    this.scoreValue = cfg.score;

    this.dir = Math.random() < 0.5 ? 1 : -1;
    this.vx = 0;
    this.vy = 0;
    this.aiState = 'patrol'; // 'patrol' | 'telegraph' | 'roll' | 'rest'
    this.stateTimer = 0;
    this.bounces = 0;
    this.rollAngle = 0;
    this.animTime = Math.random() * 5;
    this.hitFlash = 0;
  }

  takeDamage(amount) {
    this.hp -= amount;
    this.hitFlash = 0.12;
    return this.hp <= 0;
  }

  update(dt, level, player, world) {
    this.animTime += dt * 7;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    // Gravity
    this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);
    this.y += this.vy * dt;
    const midC = Math.floor((this.x + this.w / 2) / TILE_SIZE);
    const botR = Math.floor((this.y + this.h) / TILE_SIZE);
    if (level.isSolidTile(midC, botR)) {
      this.y = botR * TILE_SIZE - this.h;
      this.vy = 0;
    }

    const targetPlayer = pickTargetPlayer(player, this.x + this.w / 2, this.y + this.h / 2, true);
    const dx = targetPlayer ? targetPlayer.x + targetPlayer.w / 2 - (this.x + this.w / 2) : 9999;
    const dy = targetPlayer ? targetPlayer.y + targetPlayer.h / 2 - (this.y + this.h / 2) : 9999;

    if (this.aiState === 'patrol') {
      this.rollAngle *= 0.8;
      const nx = this.x + this.dir * this.walkSpeed * dt;
      const frontX = this.dir > 0 ? nx + this.w + 2 : nx - 2;
      const fc = Math.floor(frontX / TILE_SIZE);
      const mr = Math.floor((this.y + this.h / 2) / TILE_SIZE);
      const fr = Math.floor((this.y + this.h + 2) / TILE_SIZE);
      if (level.isSolidTile(fc, mr) || !level.isSolidTile(fc, fr)) {
        this.dir *= -1;
      } else {
        this.x = nx;
      }

      if (Math.abs(dx) <= this.detectRange && Math.abs(dy) <= 84) {
        this.dir = dx >= 0 ? 1 : -1;
        this.aiState = 'telegraph';
        this.stateTimer = ENEMY_CONFIG.obeseCat.telegraphDuration;
      }
    } else if (this.aiState === 'telegraph') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'roll';
        this.vx = this.dir * this.rollSpeed;
        this.bounces = 0;
        this.stateTimer = 1.8;
        audio.obeseRoll();
      }
    } else if (this.aiState === 'roll') {
      this.stateTimer -= dt;
      const nx = this.x + this.vx * dt;
      this.rollAngle += this.vx * dt * 0.055;
      if (Math.random() < dt * 16 && world) {
        world.spawnParticles(this.x + this.w / 2, this.y + this.h, '#d9b99b', 1, 65);
      }

      const frontX = this.vx > 0 ? nx + this.w + 2 : nx - 2;
      const fc = Math.floor(frontX / TILE_SIZE);
      const mr = Math.floor((this.y + this.h / 2) / TILE_SIZE);
      if (level.isSolidTile(fc, mr)) {
        if (this.bounces === 0) {
          // Single rebound off wall, losing momentum
          this.bounces = 1;
          this.vx = -this.vx * 0.42;
          this.dir = this.vx >= 0 ? 1 : -1;
          this.stateTimer = Math.min(this.stateTimer, 0.45);
          if (world) world.addShake(0.14, 5);
          audio.bombBounce();
        } else {
          this.vx = 0;
          this.aiState = 'rest';
          this.stateTimer = ENEMY_CONFIG.obeseCat.restDuration;
        }
      } else {
        this.x = nx;
      }

      if (this.stateTimer <= 0) {
        this.vx = 0;
        this.aiState = 'rest';
        this.stateTimer = ENEMY_CONFIG.obeseCat.restDuration;
      }
    } else if (this.aiState === 'rest') {
      this.rollAngle *= 0.85;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'patrol';
      }
    }
  }

  render(ctx) {
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);

    if (this.aiState === 'roll') {
      ctx.rotate(this.rollAngle);
    } else if (this.aiState === 'telegraph') {
      ctx.scale(this.dir * 1.15, 0.8);
    } else {
      ctx.scale(this.dir, 1);
    }

    const flash = this.hitFlash > 0;
    const sprite = getSprite('enemy_obese_cat');
    if (sprite) {
      if (flash) ctx.filter = 'brightness(3)';
      ctx.drawImage(sprite, -24, -20, 48, 40);
      ctx.filter = 'none';
      ctx.restore();
      if (this.aiState === 'telegraph') {
        ctx.fillStyle = '#ff6b6b';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('!', cx - 3, this.y - 6);
      }
      if (this.hp < this.maxHp) drawMiniHealthBar(ctx, this.x, this.y - 7, this.w, this.hp / this.maxHp);
      return;
    }

    // Fallback chubby rolling tabby ball
    ctx.fillStyle = flash ? '#ffffff' : '#d97706';
    ctx.beginPath();
    ctx.ellipse(0, 1, 19, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#fde68a';
    ctx.beginPath();
    ctx.ellipse(3, 5, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.fillRect(5, -5, 3, 3);
    ctx.fillRect(11, -5, 3, 3);
    ctx.fillStyle = '#f06595';
    ctx.fillRect(9, -1, 3, 2);

    ctx.restore();
    if (this.aiState === 'telegraph') {
      ctx.fillStyle = '#ff6b6b';
      ctx.font = 'bold 13px monospace';
      ctx.fillText('!', cx - 3, this.y - 6);
    }
    if (this.hp < this.maxHp) drawMiniHealthBar(ctx, this.x, this.y - 7, this.w, this.hp / this.maxHp);
  }
}

// =========================================================================
// ALLY: BLACK RAT (Hates Gray Mice #1, fights alongside Perła all level!)
// =========================================================================
export class BlackRatAlly {
  constructor(x, y) {
    const cfg = ALLY_CONFIG.blackRat;
    this.type = 'black_rat';
    this.isAlly = true;
    this.w = cfg.width;
    this.h = cfg.height;
    this.x = x;
    this.y = y + (TILE_SIZE - this.h);
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.damage = cfg.damage;
    this.speed = cfg.speed;
    this.detectRange = cfg.detectRange;
    this.attackCooldown = cfg.attackCooldown;

    this.dir = 1;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.climbing = false;
    this.onWall = 0; // -1 left wall, 1 right wall
    this.stuckTimer = 0;
    this.attackTimer = 0;
    this.hurtCooldown = 0;
    this.animTime = Math.random() * 6;
    this.hitFlash = 0;
  }

  takeDamage(amount) {
    if (this.hurtCooldown > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtCooldown = 0.5;
    this.hitFlash = 0.14;
    return this.hp <= 0;
  }

  _findTarget(enemies, boss) {
    let bestTarget = null;
    let bestScore = Infinity;

    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;

    for (const en of enemies) {
      if (en.type === 'minibat') continue; // Black Rat hunts ground enemies & bosses
      const dist = Math.hypot(en.x + en.w / 2 - cx, en.y + en.h / 2 - cy);
      if (dist > this.detectRange) continue;
      // Slight priority bonus for Gray Mice, but attacks Onions, Cucumbers, Spiders, Obese Cats too!
      const priorityScore = en.type === 'mouse' ? dist * 0.72 : dist;
      if (priorityScore < bestScore) {
        bestScore = priorityScore;
        bestTarget = en;
      }
    }

    if (bestTarget) return bestTarget;

    if (boss && boss.active && !boss.dead) {
      const dist = Math.hypot(boss.x + boss.w / 2 - cx, boss.y + boss.h / 2 - cy);
      if (dist < this.detectRange * 1.35) return boss;
    }
    return null;
  }

  update(dt, level, playerOrPlayers, world) {
    this.animTime += dt * 13;
    if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
    if (this.hurtCooldown > 0) this.hurtCooldown = Math.max(0, this.hurtCooldown - dt);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    const followPlayer = pickTargetPlayer(playerOrPlayers, this.x + this.w / 2, this.y + this.h / 2, false);
    const target = this._findTarget(world.enemies, level.boss);
    let desiredX = null;
    let desiredY = null;
    if (target) {
      desiredX = target.x + target.w / 2;
      desiredY = target.y + target.h / 2;
    } else if (followPlayer) {
      const distPlayer = Math.hypot(followPlayer.x - this.x, followPlayer.y - this.y);
      if (distPlayer > 68 && distPlayer < 640) {
        desiredX = followPlayer.x + followPlayer.w / 2;
        desiredY = followPlayer.y + followPlayer.h / 2;
      } else if (distPlayer >= 640 && !level.arenaLocked) {
        this.stuckTimer += dt;
        if (this.stuckTimer > 2.5) {
          this.stuckTimer = 0;
          this.x = followPlayer.x - followPlayer.facing * 24;
          this.y = followPlayer.y;
          this.vy = 0;
          this.climbing = false;
        }
      }
    }

    if (desiredX !== null) {
      const dx = desiredX - (this.x + this.w / 2);
      if (Math.abs(dx) > 10) {
        this.dir = dx > 0 ? 1 : -1;
        this.vx = this.dir * (target ? this.speed : this.speed * 0.88);
      } else {
        this.vx = 0;
      }
    } else {
      this.vx = this.dir * 58;
    }

    // Horizontal movement & wall-climbing detection!
    this.onWall = 0;
    const nx = this.x + this.vx * dt;
    const frontX = this.dir > 0 ? nx + this.w + 2 : nx - 2;
    const fc = Math.floor(frontX / TILE_SIZE);
    const topR = Math.floor((this.y + 2) / TILE_SIZE);
    const botRCheck = Math.floor((this.y + this.h - 2) / TILE_SIZE);
    const fr = Math.floor((this.y + this.h + 2) / TILE_SIZE);

    let hitWallAhead = false;
    for (let r = topR; r <= botRCheck; r++) {
      if (level.isSolidTile(fc, r)) {
        hitWallAhead = true;
        break;
      }
    }

    if (hitWallAhead) {
      // Snap flush to wall & always climb UP to crest cleanly over any obstacle wall!
      this.x = this.dir > 0 ? fc * TILE_SIZE - this.w : (fc + 1) * TILE_SIZE;
      this.onWall = this.dir;
      this.climbing = true;
      this.vy = -185;
    } else {
      if (this.climbing) {
        // Just cleared the top edge of the wall -> hop cleanly onto the ledge!
        this.climbing = false;
        this.vy = -190;
        this.x = nx + this.dir * 8;
      } else if (
        desiredX !== null &&
        desiredY !== null &&
        desiredY <= this.y + 24 &&
        this.onGround &&
        !level.isSolidTile(fc, fr)
      ) {
        // Jump across small gaps when chasing target/Perła!
        this.vy = -370;
        this.onGround = false;
        this.x = nx;
      } else if (!target && desiredX === null && this.onGround && !level.isSolidTile(fc, fr)) {
        this.dir *= -1;
      } else {
        this.x = nx;
      }
    }

    // Vertical movement & ceiling/floor collision
    if (!this.climbing) {
      this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);
    }
    this.y += this.vy * dt;
    this.onGround = false;
    const midC = Math.floor((this.x + this.w / 2) / TILE_SIZE);
    const botR = Math.floor((this.y + this.h) / TILE_SIZE);
    const headR = Math.floor(this.y / TILE_SIZE);

    if (this.vy >= 0 && level.isSolidTile(midC, botR)) {
      this.y = botR * TILE_SIZE - this.h;
      this.vy = 0;
      this.onGround = true;
    } else if (this.vy < 0 && level.isSolidTile(midC, headR)) {
      this.y = (headR + 1) * TILE_SIZE;
      this.vy = 0;
      // Hit ceiling while climbing -> wall-jump away!
      if (this.climbing) {
        this.climbing = false;
        this.dir *= -1;
        this.vx = this.dir * 160;
      }
    }

    // Melee bite attacks against target enemy/boss
    if (target && this.attackTimer <= 0) {
      const overlaps =
        this.x < target.x + target.w + 6 &&
        this.x + this.w + 6 > target.x &&
        this.y < target.y + target.h + 6 &&
        this.y + this.h + 6 > target.y;

      if (overlaps) {
        this.attackTimer = this.attackCooldown;
        audio.ratBite();
        world.spawnParticles(target.x + target.w / 2, target.y + target.h / 2, '#ff6b6b', 6, 110);

        if (target === level.boss) {
          if (target.takeDamage(this.damage, world)) {
            level.onBossDefeated(world.camera, world);
          }
          this.takeDamage(Math.round((target.contactDamage || 16) * 0.6));
        } else {
          const idx = world.enemies.indexOf(target);
          if (target.takeDamage(this.damage)) {
            if (idx !== -1) world.enemies.splice(idx, 1);
            world.score += target.scoreValue || 50;
            world.addFloatingText(target.x + target.w / 2, target.y - 6, `+${target.scoreValue || 50}`, '#69db7c');
          } else {
            this.takeDamage(Math.round((target.damage || 10) * 0.6));
          }
        }
      }
    }
  }

  render(ctx) {
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    if (this.climbing) {
      ctx.rotate(this.onWall === 1 ? -Math.PI / 2 : Math.PI / 2);
    }
    ctx.scale(this.dir, 1);

    const flash = this.hitFlash > 0;
    const sprite = getSprite('ally_black_rat');
    if (sprite) {
      ctx.rotate(Math.sin(this.animTime) * 0.08);
      if (flash) ctx.filter = 'brightness(3)';
      ctx.drawImage(sprite, -18, -14, 36, 26);
      ctx.filter = 'none';
      ctx.restore();
      // Ally green indicator bar above head
      drawMiniHealthBar(ctx, this.x, this.y - 7, this.w, this.hp / this.maxHp, '#38d9a9');
      return;
    }

    // Fallback dark sleek Black Rat with glowing red eye
    ctx.fillStyle = '#495057';
    ctx.fillRect(-18, 2, 7, 2);
    ctx.fillStyle = flash ? '#ffffff' : '#1a1b24';
    ctx.fillRect(-12, -4, 21, 10);
    ctx.fillRect(7, -3, 7, 7);
    ctx.fillStyle = '#343a40';
    ctx.fillRect(3, -8, 6, 5);
    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(10, -2, 2, 2); // glowing red eye
    ctx.fillStyle = '#ced4da';
    ctx.fillRect(13, 1, 2, 2); // nose
    ctx.restore();

    drawMiniHealthBar(ctx, this.x, this.y - 7, this.w, this.hp / this.maxHp, '#38d9a9');
  }
}

// =========================================================================
// ONION ENEMY (Cebula — hops toward player & releases corrosive tear-gas cloud!)
// =========================================================================
export class OnionEnemy {
  constructor(x, y, isBossMinion = false) {
    const cfg = ENEMY_CONFIG.onion;
    this.type = 'onion';
    this.isBossMinion = isBossMinion;
    this.w = cfg.width;
    this.h = cfg.height;
    this.x = x + (TILE_SIZE - this.w) / 2;
    this.y = y + (TILE_SIZE - this.h);
    this.hp = cfg.hp;
    this.maxHp = cfg.hp;
    this.damage = cfg.damage;
    this.speed = cfg.speed;
    this.detectRange = cfg.detectRange;
    this.scoreValue = cfg.score;

    this.dir = Math.random() < 0.5 ? 1 : -1;
    this.vy = 0;
    this.onGround = false;
    this.hopTimer = 0.6 + Math.random() * 0.8;
    this.gasCooldown = 1.2 + Math.random() * 1.2;
    this.puffAnim = 0;
    this.animTime = Math.random() * 6;
    this.hitFlash = 0;
  }

  takeDamage(amount) {
    this.hp -= amount;
    this.hitFlash = 0.12;
    return this.hp <= 0;
  }

  update(dt, level, playerOrPlayers, world) {
    this.animTime += dt * 7;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.puffAnim > 0) this.puffAnim = Math.max(0, this.puffAnim - dt);
    if (this.gasCooldown > 0) this.gasCooldown = Math.max(0, this.gasCooldown - dt);

    // Gravity
    this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);
    this.y += this.vy * dt;
    this.onGround = false;
    const midC = Math.floor((this.x + this.w / 2) / TILE_SIZE);
    const botR = Math.floor((this.y + this.h) / TILE_SIZE);
    if (this.vy >= 0 && level.isSolidTile(midC, botR)) {
      this.y = botR * TILE_SIZE - this.h;
      this.vy = 0;
      this.onGround = true;
    }

    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    const targetPlayer = pickTargetPlayer(playerOrPlayers, cx, cy, true);

    if (targetPlayer) {
      const dx = targetPlayer.x + targetPlayer.w / 2 - cx;
      const dy = targetPlayer.y + targetPlayer.h / 2 - cy;
      const dist = Math.hypot(dx, dy);

      if (Math.abs(dx) > 10 && dist < 340) {
        this.dir = dx > 0 ? 1 : -1;
      }

      // Corrosive tear-gas release!
      if (this.gasCooldown <= 0 && dist <= this.detectRange) {
        const cfg = ENEMY_CONFIG.onion;
        this.gasCooldown = cfg.gasCooldown;
        this.puffAnim = 0.35;
        world.enemyProjectiles.push(
          new TearGasCloud(cx, cy - 4, cfg.gasDamage, cfg.gasRadius, cfg.gasDuration, true)
        );
        world.spawnParticles(cx, cy, '#c0eb75', 14, 110);
        audio.onionGas();
      }
    }

    // Slow hop movement
    const nx = this.x + this.dir * this.speed * dt;
    const frontX = this.dir > 0 ? nx + this.w + 2 : nx - 2;
    const fc = Math.floor(frontX / TILE_SIZE);
    const mr = Math.floor((this.y + this.h / 2) / TILE_SIZE);
    const fr = Math.floor((this.y + this.h + 2) / TILE_SIZE);

    if (level.isSolidTile(fc, mr) || (this.onGround && !level.isSolidTile(fc, fr))) {
      this.dir *= -1;
    } else {
      this.x = nx;
    }

    this.hopTimer -= dt;
    if (this.onGround && this.hopTimer <= 0) {
      this.hopTimer = 1.05 + Math.random() * 0.5;
      this.vy = -210;
      this.onGround = false;
    }
  }

  render(ctx) {
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    if (this.puffAnim > 0) ctx.scale(1.18, 0.88);
    ctx.scale(this.dir, 1);

    const flash = this.hitFlash > 0;
    const sprite = getSprite('enemy_onion');
    if (sprite) {
      if (flash) ctx.filter = 'brightness(3)';
      else if (this.puffAnim > 0) ctx.filter = 'drop-shadow(0 0 6px #a9e34b)';
      ctx.drawImage(sprite, -18, -20, 36, 38);
      ctx.filter = 'none';
      ctx.restore();
      if (this.hp < this.maxHp) drawMiniHealthBar(ctx, this.x, this.y - 7, this.w, this.hp / this.maxHp);
      return;
    }

    // Fallback angry onion bulb
    ctx.fillStyle = '#51cf66';
    ctx.fillRect(-3, -18, 6, 7);
    ctx.fillStyle = flash ? '#ffffff' : '#9c36b5';
    ctx.beginPath();
    ctx.arc(0, 1, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-6, -4, 4, 4);
    ctx.fillRect(2, -4, 4, 4);
    ctx.fillStyle = '#e03131';
    ctx.fillRect(-4, -3, 2, 2);
    ctx.fillRect(4, -3, 2, 2);
    ctx.restore();
    if (this.hp < this.maxHp) drawMiniHealthBar(ctx, this.x, this.y - 7, this.w, this.hp / this.maxHp);
  }
}
