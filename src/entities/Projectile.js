import {
  CAT_BOMB_CONFIG,
  ENEMY_CONFIG,
  GRAVITY,
  MAX_FALL_SPEED,
  SUPER_GRENADE_CONFIG,
  TILE_SIZE,
} from '../config.js';
import { audio } from '../audio.js';
import { getSprite } from '../assets.js';

export class PlayerBullet {
  constructor(x, y, vx, vy, weaponCfg, { garlic = false } = {}) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.speed = Math.hypot(vx, vy) || 400;
    this.weaponId = weaponCfg.id;
    this.damage = weaponCfg.damage;
    this.isGarlic = garlic;
    this.isFlame = !!weaponCfg.isFlamethrower;
    this.blueFlame = !!weaponCfg.blueFlame;
    this.homing = !!weaponCfg.homing;
    this.burnDamage = weaponCfg.burnDamage || 0;
    this.burnInterval = weaponCfg.burnInterval || 0.4;
    this.burnDuration = weaponCfg.burnDuration || 0;
    this.pierceAny = !!weaponCfg.pierceAny;
    this.pierceRemaining = weaponCfg.pierceCount || (weaponCfg.pierceWeak ? 1 : this.isFlame ? 3 : 0);
    this.explosive = !!weaponCfg.explosive;
    this.blastRadius = weaponCfg.blastRadius || 0;
    this.selfDamage = weaponCfg.selfDamage || 0;
    this.color = garlic ? '#e5dbff' : weaponCfg.color || '#e8a849';
    this.hitEntities = new Set();

    const lifeMult = weaponCfg.lifeMult || 1;
    if (this.isFlame) {
      this.w = 16;
      this.h = 16;
      this.life = (weaponCfg.range || 180) / Math.max(100, weaponCfg.bulletSpeed || 340);
      this.maxLife = this.life;
    } else if (this.explosive) {
      this.w = 14;
      this.h = 8;
      this.life = 2.8;
    } else if (this.weaponId === 'shotgun') {
      this.w = 5;
      this.h = 5;
      this.life = 0.55 * lifeMult;
    } else if (this.weaponId === 'revolver') {
      this.w = 9;
      this.h = 5;
      this.life = 1.6;
    } else {
      this.w = 7;
      this.h = 6;
      this.life = 1.4;
    }

    this.angle = Math.atan2(vy, vx);
    this.spin = 0;
    this.smokeTimer = 0;
  }

  update(dt, world) {
    // Homing RPG guidance toward nearest enemy or active boss!
    if (this.homing && world) {
      let best = null;
      let bestDist = 420;
      const cx = this.x + this.w / 2;
      const cy = this.y + this.h / 2;
      for (const en of world.enemies || []) {
        const d = Math.hypot(en.x + en.w / 2 - cx, en.y + en.h / 2 - cy);
        if (d < bestDist) { bestDist = d; best = en; }
      }
      const boss = world.level?.boss;
      if (boss && boss.active && !boss.dead) {
        const d = Math.hypot(boss.x + boss.w / 2 - cx, boss.y + boss.h / 2 - cy);
        if (d < bestDist + 80) best = boss;
      }
      if (best) {
        const desired = Math.atan2(best.y + best.h / 2 - cy, best.x + best.w / 2 - cx);
        let diff = desired - this.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = 4.2 * dt;
        this.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    this.spin += dt * 18;

    if (this.isFlame) {
      this.vx *= Math.max(0.6, 1 - dt * 1.4);
      this.vy -= 55 * dt;
    }

    if (this.isGarlic && world && Math.random() < dt * 26) {
      world.spawnParticles(this.x + 3, this.y + 3, Math.random() < 0.5 ? '#ffffff' : '#d0bfff', 1, 35);
    }

    if (this.explosive && world) {
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0) {
        this.smokeTimer = 0.03;
        world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, this.homing ? '#74c0fc' : '#ced4da', 2, 45);
        world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ff922b', 1, 60);
      }
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x + this.w / 2, this.y + this.h / 2);

    if (this.isFlame) {
      const t = 1 - Math.max(0, this.life / (this.maxLife || 0.5));
      const r = 6 + t * 10;
      ctx.globalAlpha = Math.max(0.15, 1 - t * 0.85);
      if (this.blueFlame) {
        ctx.fillStyle = t < 0.25 ? '#e3fafc' : t < 0.55 ? '#3bc9db' : t < 0.82 ? '#1c7ed6' : '#495057';
      } else {
        ctx.fillStyle = t < 0.25 ? '#fff3bf' : t < 0.55 ? '#ff922b' : t < 0.82 ? '#e03131' : '#495057';
      }
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      if (t < 0.6) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      return;
    }

    if (this.isGarlic && !this.explosive) {
      // Glowing white-violet garlic clove bolt!
      ctx.rotate(this.angle);
      ctx.fillStyle = '#b197fc';
      ctx.fillRect(-7, -3, 14, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4, -2, 10, 4);
      ctx.restore();
      return;
    }

    if (this.explosive) {
      ctx.rotate(this.angle);
      ctx.fillStyle = this.homing ? '#1c7ed6' : '#2f9e44';
      ctx.fillRect(-6, -3, 12, 6);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(4, -2, 4, 4);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-10, -2, 4, 4);
    } else if (this.weaponId === 'ak47') {
      ctx.rotate(this.spin);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-4, -3, 8, 6);
      ctx.fillStyle = this.color;
      ctx.fillRect(-3, -2, 6, 4);
      ctx.fillStyle = '#ffe082';
      ctx.fillRect(-2, -1, 2, 2);
    } else if (this.weaponId === 'revolver') {
      ctx.rotate(this.angle);
      ctx.fillStyle = '#f59f00';
      ctx.fillRect(-5, -2.5, 10, 5);
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(-2, -1.5, 6, 3);
    } else if (this.weaponId === 'minigun') {
      ctx.rotate(this.angle);
      ctx.fillStyle = '#74c0fc';
      ctx.fillRect(-5, -1.5, 10, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, -1, 5, 2);
    } else {
      ctx.fillStyle = this.color;
      ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(-1, -1, 2, 2);
    }

    ctx.restore();
  }
}

export class MiniCucumber {
  constructor(x, y, vx, vy, damage = ENEMY_CONFIG.cucumber.damage, splashRadius = ENEMY_CONFIG.cucumber.splashRadius, owner = null) {
    this.type = 'mini_cucumber';
    this.owner = owner;
    this.age = 0;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.w = 12;
    this.h = 12;
    this.life = 2.6;
    this.spin = 0;
    this.damage = damage;
    this.splashRadius = splashRadius;
    this.explodes = true;
  }

  update(dt) {
    this.age += dt;
    this.vy += 900 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    this.spin += dt * 10;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
    ctx.rotate(this.spin);
    const sprite = getSprite('mini_cucumber');
    if (sprite) {
      ctx.drawImage(sprite, -10, -10, 20, 20);
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#2f9e44';
    ctx.fillRect(-6, -4, 12, 8);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(-2, -7, 4, 3);
    ctx.restore();
  }
}

export class PoisonSpit {
  constructor(x, y, vx, vy) {
    this.type = 'poison_spit';
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.w = 10;
    this.h = 10;
    this.life = 2.2;
    this.damage = ENEMY_CONFIG.spider.spitDamage;
    this.explodes = false;
    this.pulse = 0;
  }

  update(dt) {
    this.vy += 180 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    this.pulse += dt * 14;
  }

  render(ctx) {
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    const sprite = getSprite('poison_spit');
    if (sprite) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(this.vy, this.vx));
      ctx.drawImage(sprite, -11, -9, 22, 18);
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#51cf66';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export class BossBomb {
  constructor(x, y, vx, vy, damage = 20, splashRadius = 62, owner = null) {
    this.type = 'boss_bomb';
    this.owner = owner;
    this.age = 0;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.w = 14;
    this.h = 14;
    this.life = 2.8;
    this.damage = damage;
    this.splashRadius = splashRadius;
    this.explodes = true;
    this.pulse = 0;
  }

  update(dt) {
    this.age += dt;
    this.vy += 680 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    this.pulse += dt * 16;
  }

  render(ctx) {
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.save();
    ctx.fillStyle = Math.floor(this.pulse) % 2 === 0 ? '#2b2d42' : '#c92a2a';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff922b';
    ctx.fillRect(cx - 2, cy - 10, 4, 4);
    ctx.fillStyle = '#fff3bf';
    ctx.fillRect(cx - 1, cy - 12, 2, 3);
    ctx.restore();
  }
}

export class Shockwave {
  constructor(x, y, dir, damage = 18, speed = 320) {
    this.type = 'shockwave';
    this.x = x;
    this.y = y - 16;
    this.vx = dir * speed;
    this.vy = 0;
    this.dir = dir;
    this.w = 24;
    this.h = 16;
    this.damage = damage;
    this.life = 2.0;
    this.explodes = false;
    this.anim = 0;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.life -= dt;
    this.anim += dt * 18;
  }

  render(ctx) {
    ctx.save();
    const waveH = 12 + Math.sin(this.anim) * 4;
    ctx.fillStyle = '#ff922b';
    ctx.fillRect(this.x, this.y + (16 - waveH), this.w, waveH);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(this.x + 3, this.y + (16 - waveH) + 2, this.w - 6, Math.max(4, waveH - 5));
    ctx.restore();
  }
}

export class CatBomb {
  constructor(x, y, vx = 0, vy = 0, isSuper = false) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.isSuper = isSuper;
    this.w = isSuper ? 22 : CAT_BOMB_CONFIG.width;
    this.h = isSuper ? 22 : CAT_BOMB_CONFIG.height;
    this.fuse = CAT_BOMB_CONFIG.fuse;
    this.maxFuse = CAT_BOMB_CONFIG.fuse;
    this.radius = isSuper ? SUPER_GRENADE_CONFIG.radius : CAT_BOMB_CONFIG.radius;
    this.enemyDamage = isSuper ? SUPER_GRENADE_CONFIG.enemyDamage : CAT_BOMB_CONFIG.enemyDamage;
    this.playerDamage = isSuper ? SUPER_GRENADE_CONFIG.playerDamage : CAT_BOMB_CONFIG.playerDamage;
    this.damping = CAT_BOMB_CONFIG.bounceDamping;
    this.angle = 0;
    this.tickAccum = 0;
  }

  update(dt, level) {
    this.vy = Math.min(MAX_FALL_SPEED, this.vy + GRAVITY * dt);

    this.x += this.vx * dt;
    let leftC = Math.floor(this.x / TILE_SIZE);
    let rightC = Math.floor((this.x + this.w - 0.01) / TILE_SIZE);
    let topR = Math.floor(this.y / TILE_SIZE);
    let botR = Math.floor((this.y + this.h - 0.01) / TILE_SIZE);

    if (this.vx > 0) {
      for (let r = topR; r <= botR; r++) {
        if (level.isSolidTile(rightC, r)) {
          this.x = rightC * TILE_SIZE - this.w;
          this.vx = -this.vx * this.damping;
          if (Math.abs(this.vx) > 45) audio.bombBounce();
          break;
        }
      }
    } else if (this.vx < 0) {
      for (let r = topR; r <= botR; r++) {
        if (level.isSolidTile(leftC, r)) {
          this.x = (leftC + 1) * TILE_SIZE;
          this.vx = -this.vx * this.damping;
          if (Math.abs(this.vx) > 45) audio.bombBounce();
          break;
        }
      }
    }

    this.y += this.vy * dt;
    leftC = Math.floor(this.x / TILE_SIZE);
    rightC = Math.floor((this.x + this.w - 0.01) / TILE_SIZE);
    topR = Math.floor(this.y / TILE_SIZE);
    botR = Math.floor((this.y + this.h - 0.01) / TILE_SIZE);

    if (this.vy > 0) {
      for (let c = leftC; c <= rightC; c++) {
        if (level.isSolidTile(c, botR)) {
          this.y = botR * TILE_SIZE - this.h;
          if (Math.abs(this.vy) > 90) {
            this.vy = -this.vy * this.damping;
            this.vx *= 0.78;
            audio.bombBounce();
          } else {
            this.vy = 0;
            this.vx *= Math.max(0, 1 - dt * 7);
          }
          break;
        }
      }
    } else if (this.vy < 0) {
      for (let c = leftC; c <= rightC; c++) {
        if (level.isSolidTile(c, topR)) {
          this.y = (topR + 1) * TILE_SIZE;
          this.vy = -this.vy * this.damping;
          audio.bombBounce();
          break;
        }
      }
    }

    this.angle += this.vx * dt * 0.03;
    if (Math.abs(this.vx) < 8 && this.vy === 0) this.angle *= 0.85;

    this.fuse -= dt;
    if (this.fuse > 0 && this.fuse < 1.0) {
      this.tickAccum += dt;
      if (this.tickAccum >= 0.22) {
        this.tickAccum = 0;
        audio.bombTick();
      }
    }
    return this.fuse <= 0;
  }

  render(ctx) {
    const progress = 1 - Math.max(0, this.fuse / this.maxFuse);
    const pulse = 1 + Math.sin(progress * Math.PI * 12) * (0.06 + progress * 0.14);
    const urgent = this.fuse < 0.7 && Math.floor(this.fuse * 14) % 2 === 0;

    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;

    if (this.fuse < 0.75 || this.isSuper) {
      ctx.strokeStyle = this.isSuper
        ? `rgba(244, 180, 27, ${0.35 + progress * 0.4})`
        : `rgba(255, 107, 107, ${0.25 + progress * 0.3})`;
      ctx.lineWidth = this.isSuper ? 2 : 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, this.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.translate(cx, cy);
    ctx.rotate(this.angle);
    ctx.scale(pulse, pulse);

    if (this.isSuper) {
      ctx.fillStyle = 'rgba(255, 212, 59, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
    }

    const sprite = getSprite(this.isSuper ? 'super_cat_bomb' : 'cat_bomb') || getSprite('cat_bomb');
    if (sprite) {
      if (urgent) ctx.filter = 'brightness(1.5) sepia(1) saturate(5) hue-rotate(-30deg)';
      else if (this.isSuper) ctx.filter = 'drop-shadow(0 0 6px #ffd43b)';
      const sz = this.isSuper ? 34 : 26;
      ctx.drawImage(sprite, -sz / 2, -sz / 2 - 2, sz, sz);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = this.isSuper ? '#ffd43b' : urgent ? '#ff6b6b' : '#f8f9fa';
      ctx.fillRect(-8, -5, 16, 14);
    }

    ctx.restore();

    ctx.fillStyle = this.isSuper ? '#ffd43b' : urgent ? '#ff8787' : '#ffe066';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText((this.isSuper ? 'SUPER ' : '') + Math.max(0, this.fuse).toFixed(1), cx, this.y - 8);
    ctx.textAlign = 'left';
  }
}

export class BouncingHazardBall {
  constructor(x, y, vx, vy, { damage = 22, splashRadius = 64, style = 'cannonball', bounces = 1, owner = null } = {}) {
    this.type = 'bouncing_ball';
    this.owner = owner;
    this.age = 0;
    this.style = style;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.w = style === 'golf' ? 12 : 16;
    this.h = style === 'golf' ? 12 : 16;
    this.damage = damage;
    this.splashRadius = splashRadius;
    this.bouncesLeft = bounces;
    this.life = 3.2;
    this.spin = 0;
  }

  update(dt, level) {
    this.age += dt;
    this.vy += 860 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    this.spin += dt * 12;

    if (level && this.bouncesLeft > 0) {
      const c = Math.floor((this.x + this.w / 2) / TILE_SIZE);
      const botR = Math.floor((this.y + this.h) / TILE_SIZE);
      if (this.vy > 0 && level.isSolidTile(c, botR)) {
        this.y = botR * TILE_SIZE - this.h;
        this.vy = -Math.abs(this.vy) * 0.65;
        this.bouncesLeft--;
        audio.bombBounce();
      }
    }
  }

  render(ctx) {
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.spin);

    if (this.style === 'golf') {
      ctx.fillStyle = '#f4b41b';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(-3, -3, 3, 3);
    } else if (this.style === 'onion') {
      ctx.fillStyle = '#9c36b5';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#51cf66';
      ctx.fillRect(-2, -11, 4, 4);
    } else {
      ctx.fillStyle = '#1b1f29';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff922b';
      ctx.fillRect(-1, -11, 3, 4);
    }
    ctx.restore();
  }
}

export class TearGasCloud {
  constructor(x, y, damage = 6, radius = 90, duration = 3.5, isOnionGas = true) {
    this.type = 'tear_gas';
    this.isOnionGas = isOnionGas;
    this.isCorrosive = isOnionGas;
    this.cx = x;
    this.cy = y;
    this.radius = radius;
    this.x = x - radius;
    this.y = y - radius;
    this.w = radius * 2;
    this.h = radius * 2;
    this.damage = damage;
    this.life = duration;
    this.maxLife = duration;
    this.pulse = 0;
  }

  update(dt) {
    this.life -= dt;
    this.pulse += dt * 7;
  }

  render(ctx) {
    const alpha = Math.min(0.42, (this.life / this.maxLife) * 0.52);
    ctx.save();
    // Yellow-green corrosive onion tear-gas cloud!
    ctx.fillStyle = `rgba(192, 224, 64, ${alpha})`;
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.radius * 0.92 + Math.sin(this.pulse) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(148, 216, 45, ${alpha * 0.85})`;
    ctx.beginPath();
    ctx.arc(this.cx - this.radius * 0.28, this.cy - 8, this.radius * 0.45, 0, Math.PI * 2);
    ctx.arc(this.cx + this.radius * 0.25, this.cy + 10, this.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
