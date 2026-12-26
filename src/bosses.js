import {
  BOSS_CONFIG,
  BOSS_INVULN_CONFIG,
  GARLIC_CONFIG,
  GRAVITY,
  MAX_FALL_SPEED,
  TILE_SIZE,
} from './config.js';
import { audio } from './audio.js';
import { getSprite } from './assets.js';
import {
  CucumberEnemy,
  MiniBatEnemy,
  MouseEnemy,
  ObeseCatEnemy,
  OnionEnemy,
  SpiderEnemy,
} from './entities/Enemy.js';
import {
  BossBomb,
  BouncingHazardBall,
  MiniCucumber,
  Shockwave,
  TearGasCloud,
} from './entities/Projectile.js';

export function createBoss(type, spawnX, spawnY, arenaBounds, difficulty, hpScale = 1.0) {
  let boss;
  switch (type) {
    case 'fat_cat':
      boss = new FatCatBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'giant_cucumber':
      boss = new GiantCucumberBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'bat':
      boss = new BatBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'cyber_cucumber':
      boss = new CyberCucumberBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'giant_onion':
      boss = new GiantOnionBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'pirate_rat':
      boss = new PirateRatBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'donald_trump':
      boss = new DonaldTrumpBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'super_dracula':
      boss = new DraculaSuperBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'super_black_knight':
      boss = new BlackKnightSuperBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'super_phantom_shadow':
      boss = new PhantomShadowSuperBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'super_gargamel':
      boss = new GargamelSuperBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'super_captain_cutler':
      boss = new CaptainCutlerSuperBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'super_elmer_tom':
      boss = new ElmerTomSuperBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    case 'super_final_trump':
      boss = new FinalTrumpSuperBoss(spawnX, spawnY, arenaBounds, difficulty);
      break;
    default:
      boss = new FatCatBoss(spawnX, spawnY, arenaBounds, difficulty);
  }
  if (hpScale && hpScale !== 1.0 && !boss.isSuperBoss) {
    boss.maxHp = Math.round(boss.maxHp * hpScale);
    boss.hp = boss.maxHp;
  }
  return boss;
}

class BossBase {
  constructor(type, cfg, x, y, arenaBounds, difficulty) {
    this.type = type;
    this.name = cfg.name;
    this.subtitle = cfg.subtitle;
    this.isSuperBoss = !!cfg.isSuperBoss;
    this.isBatLike = !!cfg.isBatLike;
    this.w = cfg.width;
    this.h = cfg.height;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = -1;

    this.maxHp = Math.round(cfg.hp * difficulty.bossHpMult);
    this.hp = this.maxHp;
    this.dmgMult = difficulty.enemyDmgMult;
    this.contactDamage = cfg.contactDamage;
    this.scoreValue = cfg.score;

    this.arena = arenaBounds; // { minX, maxX, floorY, ceilY }
    this.active = false;
    this.dead = false;
    this.phase = 1;
    this.hitFlash = 0;
    this.telegraphing = false;
    this.animTime = 0;

    // Invulnerability windows + Garlic stun
    this.invulnTimer = 0;
    this.defenseCooldown = BOSS_INVULN_CONFIG.defenseInterval;
    this.stunTimer = 0;
  }

  get isInvulnerable() {
    return this.invulnTimer > 0;
  }

  get paceMult() {
    return (this.phase === 2 ? 1.28 : 1.0) * (this.isSuperBoss ? 1.08 : 1.0);
  }

  _pickPlayer(playerOrPlayers) {
    if (!Array.isArray(playerOrPlayers)) return playerOrPlayers;
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    let best = null;
    let bestDist = Infinity;
    for (const p of playerOrPlayers) {
      if (!p || p.isDead) continue;
      const d = Math.hypot(p.x + p.w / 2 - cx, p.y + p.h / 2 - cy);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best || playerOrPlayers[0];
  }

  _tickBossTimers(dt, world) {
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (!this.active || this.dead) return false;
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    } else {
      this.defenseCooldown -= dt;
      if (this.defenseCooldown <= 0) {
        this.defenseCooldown = BOSS_INVULN_CONFIG.defenseInterval + Math.random() * 2.5;
        this.invulnTimer = BOSS_INVULN_CONFIG.defenseDuration;
        if (world) {
          world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#b197fc', 18, 165);
          world.addFloatingText(this.x + this.w / 2, this.y - 26, 'TARCZA BOSSA!', '#d0bfff');
        }
        audio.shieldClang();
      }
    }
    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      return false;
    }
    return true;
  }

  activate(world) {
    if (this.active) return;
    this.active = true;
    audio.bossRoar();
    world.addShake(0.45, 11);
    const label = this.isSuperBoss ? `👑 SUPER BOSS: ${this.name}!` : `${this.name}!`;
    world.addFloatingText(this.x + this.w / 2, this.y - 18, label, this.isSuperBoss ? '#ffd43b' : '#ff6b6b');
  }

  takeDamage(amount, world, opts = {}) {
    if (this.dead) return false;

    // Periodic / Phase-2 Defensive Invulnerability Window!
    if (this.invulnTimer > 0) {
      audio.ricochet();
      if (world) {
        world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#e5dbff', 8, 150);
        world.addFloatingText(this.x + this.w / 2, this.y - 18, 'ODPORNY!', '#ced4da');
      }
      return false;
    }

    let finalDmg = amount;
    if (opts && opts.garlic && this.isBatLike) {
      finalDmg = Math.round(amount * GARLIC_CONFIG.batDamageMult);
      this.stunTimer = Math.max(this.stunTimer, 0.32);
      if (world) {
        world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#e5dbff', 14, 170);
        world.addFloatingText(this.x + this.w / 2, this.y - 22, `CZOSNEK 3× (-${finalDmg})!`, '#e5dbff');
      }
    }

    this.hp = Math.max(0, this.hp - finalDmg);
    this.hitFlash = 0.12;

    if (this.phase === 1 && this.hp > 0 && this.hp <= this.maxHp * 0.5) {
      this.phase = 2;
      this.invulnTimer = BOSS_INVULN_CONFIG.phase2Duration;
      this.defenseCooldown = BOSS_INVULN_CONFIG.defenseInterval;
      audio.bossRoar();
      audio.playMusic(this.isSuperBoss ? 'superboss' : 'boss', 1.12);
      if (world) {
        world.addShake(0.45, 13);
        world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ff6b6b', 28, 220);
        world.addFloatingText(this.x + this.w / 2, this.y - 28, 'FAZA II — TARCZA FURII!', '#ffd43b');
        // Gently push nearby players away on Phase 2 burst
        const list = world.players || (world.player ? [world.player] : []);
        for (const p of list) {
          if (!p || p.isDead) continue;
          const dx = p.x + p.w / 2 - (this.x + this.w / 2);
          if (Math.abs(dx) < 120) {
            p.vx = (dx >= 0 ? 1 : -1) * 260;
            p.vy = -180;
          }
        }
      }
    }

    if (this.hp <= 0) {
      this.dead = true;
      world.score += this.scoreValue;
      world.addShake(0.65, 16);
      world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ffd43b', 38, 260);
      world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ff6b6b', 28, 220);
      audio.explosion();
      return true;
    }
    return false;
  }

  _clampToArena() {
    if (this.x < this.arena.minX + 6) {
      this.x = this.arena.minX + 6;
      this.vx = 0;
    }
    if (this.x + this.w > this.arena.maxX - 6) {
      this.x = this.arena.maxX - 6 - this.w;
      this.vx = 0;
    }
  }

  _drawTelegraphOverlay(ctx) {
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;

    // Invulnerability shield dome
    if (this.invulnTimer > 0) {
      ctx.save();
      const pulse = 0.45 + Math.sin(this.animTime * 2.2) * 0.18;
      ctx.strokeStyle = `rgba(208, 191, 255, ${pulse + 0.35})`;
      ctx.fillStyle = `rgba(151, 117, 250, ${pulse * 0.32})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, this.w * 0.68, this.h * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f3f0ff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🛡 ODPORNY!', cx, this.y - 12);
      ctx.restore();
    }

    // Super Boss golden crown indicator
    if (this.isSuperBoss) {
      ctx.save();
      ctx.fillStyle = '#ffd43b';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('★ SUPER BOSS ★', cx, this.y - (this.invulnTimer > 0 ? 26 : 14));
      ctx.restore();
    }

    if (!this.telegraphing) return;
    ctx.save();
    ctx.strokeStyle = '#ffec99';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(this.x - 3, this.y - 3, this.w + 6, this.h + 6);
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, this.y - 8);
    ctx.restore();
  }
}

// =========================================================================
// BOSS 1 (Wioska): GRUBY KOT — Charges, high ground-slam jump + dual shockwaves + 1s tired window
// =========================================================================
export class FatCatBoss extends BossBase {
  constructor(x, y, arenaBounds, difficulty) {
    const cfg = BOSS_CONFIG.fat_cat;
    super('fat_cat', cfg, x, arenaBounds.floorY - cfg.height, arenaBounds, difficulty);
    this.slamDamage = cfg.slamDamage;
    this.shockwaveDamage = cfg.shockwaveDamage;

    this.aiState = 'idle';
    this.stateTimer = 0.8;
    this.attackCount = 0;
    this.onGround = true;
  }

  update(dt, playerOrPlayers, level, world) {
    this.animTime += dt * 7;
    if (!this._tickBossTimers(dt, world)) return;
    const player = this._pickPlayer(playerOrPlayers);
    if (!player) return;

    const pCenterX = player.x + player.w / 2;
    const myCenterX = this.x + this.w / 2;
    this.telegraphing = false;

    if (this.aiState === 'idle') {
      this.vx = 0;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt * this.paceMult;
      if (this.stateTimer <= 0) {
        this.attackCount++;
        if (this.attackCount % 2 === 1) {
          this.aiState = 'telegraph_charge';
          this.stateTimer = 0.55;
        } else {
          this.aiState = 'telegraph_leap';
          this.stateTimer = 0.58;
        }
      }
    } else if (this.aiState === 'telegraph_charge') {
      this.telegraphing = true;
      this.vx = 0;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'charge';
        this.vx = this.facing * (310 * this.paceMult);
        this.stateTimer = 1.2;
        audio.bossRoar();
      }
    } else if (this.aiState === 'charge') {
      this.x += this.vx * dt;
      this.stateTimer -= dt;
      if (Math.random() < dt * 16) {
        world.spawnParticles(this.x + this.w / 2, this.y + this.h, '#d0b89c', 2, 70);
      }
      if (
        this.x <= this.arena.minX + 8 ||
        this.x + this.w >= this.arena.maxX - 8 ||
        this.stateTimer <= 0
      ) {
        this._clampToArena();
        this.vx = 0;
        this.aiState = 'idle';
        this.stateTimer = 0.65;
      }
    } else if (this.aiState === 'telegraph_leap') {
      this.telegraphing = true;
      this.vx = 0;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'leap';
        this.onGround = false;
        this.vy = -590;
        const dx = pCenterX - myCenterX;
        this.vx = Math.max(-340, Math.min(340, dx * 1.15));
        audio.bossJump();
      }
    } else if (this.aiState === 'leap') {
      this.vy = Math.min(MAX_FALL_SPEED + 120, this.vy + GRAVITY * 1.05 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this._clampToArena();

      if (this.y + this.h >= this.arena.floorY) {
        this.y = this.arena.floorY - this.h;
        this.vy = 0;
        this.vx = 0;
        this.onGround = true;

        // Ground Slam! Screen shake + 2 low shockwaves
        world.addShake(0.42, 13);
        audio.bossSlam();
        world.spawnParticles(this.x + this.w / 2, this.arena.floorY, '#f4b41b', 22, 190);

        const swSpeed = 290 * this.paceMult;
        world.enemyProjectiles.push(
          new Shockwave(this.x - 10, this.arena.floorY, -1, this.shockwaveDamage, swSpeed),
          new Shockwave(this.x + this.w - 14, this.arena.floorY, 1, this.shockwaveDamage, swSpeed)
        );

        // 1s tired recovery window
        this.aiState = 'tired';
        this.stateTimer = this.phase === 2 ? 0.85 : 1.05;
      }
    } else if (this.aiState === 'tired') {
      this.vx = 0;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'idle';
        this.stateTimer = 0.5;
      }
    }
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    ctx.scale(this.facing, 1);

    if (this.aiState === 'telegraph_leap') {
      ctx.scale(1.16, 0.82);
    } else if (!this.onGround) {
      ctx.scale(0.9, 1.12);
    }

    const flash = this.hitFlash > 0;
    const enrage = this.phase === 2;
    const sprite = getSprite('boss_fat_cat');
    if (sprite) {
      if (flash) ctx.filter = 'brightness(3)';
      else if (enrage) ctx.filter = 'saturate(1.6) drop-shadow(0 0 8px #ff4d6d)';
      ctx.drawImage(sprite, -42, -38, 84, 70);
      ctx.filter = 'none';
      if (this.aiState === 'tired') {
        ctx.fillStyle = '#74c0fc';
        const dropY = -30 + (this.animTime * 8) % 14;
        ctx.fillRect(26, dropY, 4, 7);
      }
      ctx.restore();
      this._drawTelegraphOverlay(ctx);
      return;
    }

    const bodyCol = flash ? '#ffffff' : enrage ? '#d9480f' : '#e67700';
    const stripeCol = flash ? '#ffffff' : '#9c3605';
    const bellyCol = flash ? '#ffffff' : '#ffe8cc';

    // Huge round chonky cat body
    ctx.fillStyle = bodyCol;
    ctx.fillRect(-32, -20, 64, 46);
    ctx.fillRect(-26, -26, 52, 54);

    // Cream belly
    ctx.fillStyle = bellyCol;
    ctx.fillRect(-16, -2, 34, 26);

    // Tabby stripes
    ctx.fillStyle = stripeCol;
    ctx.fillRect(-28, -14, 12, 5);
    ctx.fillRect(-28, -4, 10, 5);
    ctx.fillRect(18, -14, 10, 5);

    // Ears
    ctx.fillStyle = bodyCol;
    ctx.fillRect(-22, -36, 12, 12);
    ctx.fillRect(10, -36, 12, 12);
    ctx.fillStyle = '#faa2c1';
    ctx.fillRect(-19, -33, 6, 7);
    ctx.fillRect(13, -33, 6, 7);

    // Tail
    const wag = Math.sin(this.animTime) * 5;
    ctx.fillStyle = stripeCol;
    ctx.fillRect(-42, 4 + wag * 0.4, 12, 8);

    // Eyes & angry brows
    ctx.fillStyle = '#fff';
    ctx.fillRect(-14, -18, 10, 9);
    ctx.fillRect(6, -18, 10, 9);
    ctx.fillStyle = enrage ? '#ff0000' : '#111';
    ctx.fillRect(-9, -15, 4, 5);
    ctx.fillRect(11, -15, 4, 5);
    ctx.fillStyle = '#111';
    ctx.fillRect(-15, -21, 12, 3);
    ctx.fillRect(5, -21, 12, 3);

    // Nose & grumpy mouth
    ctx.fillStyle = '#f06595';
    ctx.fillRect(-2, -9, 6, 4);
    ctx.fillStyle = '#111';
    ctx.fillRect(-7, -3, 16, 3);

    // Paws
    ctx.fillStyle = bellyCol;
    ctx.fillRect(-24, 22, 14, 7);
    ctx.fillRect(10, 22, 14, 7);

    // Sweat drop if tired
    if (this.aiState === 'tired') {
      ctx.fillStyle = '#74c0fc';
      const dropY = -28 + (this.animTime * 8) % 14;
      ctx.fillRect(24, dropY, 4, 7);
    }

    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// BOSS 2 (Las): WIELKI OGÓREK — Mini-cucumber volleys + summons up to 3 Cucumbers
// =========================================================================
export class GiantCucumberBoss extends BossBase {
  constructor(x, y, arenaBounds, difficulty) {
    const cfg = BOSS_CONFIG.giant_cucumber;
    super('giant_cucumber', cfg, x, arenaBounds.floorY - cfg.height, arenaBounds, difficulty);
    this.bombDamage = cfg.bombDamage;
    this.maxMinions = cfg.maxMinions;

    this.aiState = 'move';
    this.stateTimer = 1.0;
    this.summonCooldown = 4.5;
    this.moveDir = -1;
    this.onGround = true;
  }

  update(dt, playerOrPlayers, level, world) {
    this.animTime += dt * 6;
    if (!this._tickBossTimers(dt, world)) return;
    const player = this._pickPlayer(playerOrPlayers);
    if (!player) return;

    const pCenterX = player.x + player.w / 2;
    const myCenterX = this.x + this.w / 2;
    this.facing = pCenterX < myCenterX ? -1 : 1;
    this.telegraphing = false;
    this.summonCooldown -= dt * this.paceMult;

    if (this.aiState === 'move') {
      this.stateTimer -= dt * this.paceMult;
      this.x += this.moveDir * 85 * this.paceMult * dt;
      if (this.x <= this.arena.minX + 24) this.moveDir = 1;
      if (this.x + this.w >= this.arena.maxX - 24) this.moveDir = -1;

      if (this.stateTimer <= 0) {
        const aliveMinions = world.enemies.filter((e) => e.type === 'cucumber').length;
        if (this.summonCooldown <= 0 && aliveMinions < this.maxMinions) {
          this.aiState = 'telegraph_summon';
          this.stateTimer = 0.65;
        } else {
          this.aiState = 'telegraph_volley';
          this.stateTimer = 0.55;
        }
      }
    } else if (this.aiState === 'telegraph_volley') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const count = this.phase === 2 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 95;
          const dx = pCenterX - myCenterX;
          const vx = Math.max(-340, Math.min(340, dx * 0.75 + spread));
          const vy = -380 - (i % 2) * 70;
          world.enemyProjectiles.push(
            new MiniCucumber(myCenterX - 6, this.y + 12, vx, vy, this.bombDamage, 68, this)
          );
        }
        audio.cucumberThrow();
        world.addShake(0.18, 6);
        this.aiState = 'move';
        this.stateTimer = 1.65;
      }
    } else if (this.aiState === 'telegraph_summon') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        audio.bossRoar();
        world.addShake(0.3, 9);
        const alive = world.enemies.filter((e) => e.type === 'cucumber').length;
        const toSpawn = Math.min(this.phase === 2 ? 2 : 1, this.maxMinions - alive);
        for (let i = 0; i < toSpawn; i++) {
          const sx = this.arena.minX + 60 + Math.random() * (this.arena.maxX - this.arena.minX - 140);
          const sy = this.arena.floorY - 34;
          world.enemies.push(new CucumberEnemy(sx, sy, true));
          world.spawnParticles(sx + 11, sy + 16, '#51cf66', 14, 130);
        }
        world.addFloatingText(myCenterX, this.y - 18, 'PRZYZWANIE OGÓRKÓW!', '#69db7c');
        this.summonCooldown = 6.5;
        this.aiState = 'move';
        this.stateTimer = 1.3;
      }
    }
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    const bounce = Math.sin(this.animTime) * 0.04;
    ctx.rotate(bounce);
    if (this.telegraphing) ctx.scale(1.1, 0.92);

    const flash = this.hitFlash > 0;
    const enrage = this.phase === 2;
    const sprite = getSprite('boss_giant_cucumber');
    if (sprite) {
      ctx.scale(this.facing, 1);
      if (flash) ctx.filter = 'brightness(3)';
      else if (enrage) ctx.filter = 'saturate(1.6) drop-shadow(0 0 8px #ff4d6d)';
      ctx.drawImage(sprite, -40, -46, 80, 90);
      ctx.filter = 'none';
      ctx.restore();
      this._drawTelegraphOverlay(ctx);
      return;
    }

    const hw = this.w / 2;
    const hh = this.h / 2;

    // Thick stem
    ctx.fillStyle = '#94d82d';
    ctx.fillRect(-6, -hh - 10, 12, 12);
    ctx.fillRect(-12, -hh - 6, 24, 5);

    // Giant cucumber body
    ctx.fillStyle = flash ? '#ffffff' : enrage ? '#1f6f31' : '#2b8a3e';
    ctx.fillRect(-hw + 4, -hh, this.w - 8, this.h);
    ctx.fillRect(-hw, -hh + 8, this.w, this.h - 16);

    ctx.fillStyle = flash ? '#ffffff' : '#40c057';
    ctx.fillRect(-hw + 10, -hh + 4, 12, this.h - 8);

    // Big bumps
    ctx.fillStyle = flash ? '#ffffff' : '#145218';
    for (let y = -hh + 12; y < hh - 10; y += 16) {
      ctx.fillRect(-hw - 3, y, 6, 6);
      ctx.fillRect(hw - 3, y + 6, 6, 6);
    }

    // Angry boss face
    const off = this.facing * 4;
    ctx.fillStyle = '#fff';
    ctx.fillRect(-16 + off, -18, 12, 11);
    ctx.fillRect(4 + off, -18, 12, 11);
    ctx.fillStyle = '#e03131';
    ctx.fillRect(-11 + off + this.facing * 2, -14, 5, 5);
    ctx.fillRect(9 + off + this.facing * 2, -14, 5, 5);

    ctx.fillStyle = '#111';
    ctx.fillRect(-18 + off, -22, 15, 4);
    ctx.fillRect(3 + off, -22, 15, 4);
    ctx.fillRect(-14 + off, 4, 28, 10);
    ctx.fillStyle = '#fff';
    for (let tx = -11; tx <= 9; tx += 6) {
      ctx.fillRect(tx + off, 5, 4, 4);
    }

    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// BOSS 3 (Jaskinia): NIETOPERZ — Figure-8 flight, dive swoops, drops bombs & summons Spiders
// =========================================================================
export class BatBoss extends BossBase {
  constructor(x, y, arenaBounds, difficulty) {
    const cfg = BOSS_CONFIG.bat;
    const centerY = arenaBounds.ceilY + 90;
    super('bat', cfg, x, centerY, arenaBounds, difficulty);
    this.bombDamage = cfg.bombDamage;
    this.maxSpiders = cfg.maxSpiders;

    this.flightTime = 0;
    this.aiState = 'fly';
    this.stateTimer = 2.0;
    this.bombTimer = 1.4;
    this.summonCooldown = 5.0;
    this.diveTarget = { x: 0, y: 0 };
    this.diveStart = { x: 0, y: 0 };
    this.diveProgress = 0;
  }

  update(dt, playerOrPlayers, level, world) {
    this.animTime += dt * 13;
    if (!this._tickBossTimers(dt, world)) return;
    const player = this._pickPlayer(playerOrPlayers);
    if (!player) return;

    const arenaCenterX = (this.arena.minX + this.arena.maxX) / 2 - this.w / 2;
    const spanX = (this.arena.maxX - this.arena.minX) * 0.36;
    const baseY = this.arena.ceilY + 95;
    const spanY = 48;

    this.telegraphing = false;
    this.summonCooldown -= dt * this.paceMult;

    if (this.aiState === 'fly') {
      this.flightTime += dt * 1.35 * this.paceMult;
      const targetX = arenaCenterX + Math.sin(this.flightTime) * spanX;
      const targetY = baseY + Math.sin(this.flightTime * 2) * spanY;
      this.x += (targetX - this.x) * Math.min(1, dt * 6);
      this.y += (targetY - this.y) * Math.min(1, dt * 6);
      this.facing = player.x < this.x ? -1 : 1;

      // Drop bombs while flying
      this.bombTimer -= dt * this.paceMult;
      if (this.bombTimer <= 0) {
        this.bombTimer = this.phase === 2 ? 1.15 : 1.65;
        const leadVx = Math.max(-140, Math.min(140, (player.x - this.x) * 0.45));
        world.enemyProjectiles.push(
          new BossBomb(this.x + this.w / 2 - 7, this.y + this.h, leadVx, 40, this.bombDamage, 64, this)
        );
        audio.cucumberThrow();
      }

      this.stateTimer -= dt * this.paceMult;
      if (this.stateTimer <= 0) {
        const aliveSpiders = world.enemies.filter((e) => e.type === 'spider').length;
        if (this.summonCooldown <= 0 && aliveSpiders < this.maxSpiders) {
          this.aiState = 'telegraph_summon';
          this.stateTimer = 0.6;
        } else {
          this.aiState = 'telegraph_dive';
          this.stateTimer = 0.58;
        }
      }
    } else if (this.aiState === 'telegraph_dive') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'dive';
        this.diveStart = { x: this.x, y: this.y };
        this.diveTarget = {
          x: Math.max(this.arena.minX + 20, Math.min(this.arena.maxX - this.w - 20, player.x - 16)),
          y: Math.min(this.arena.floorY - this.h - 6, player.y - 6),
        };
        this.diveProgress = 0;
        audio.bossRoar();
      }
    } else if (this.aiState === 'dive') {
      this.diveProgress += dt * (1.25 * this.paceMult);
      const t = Math.min(1, this.diveProgress);
      // Smooth dive down then swoop back up
      const curve = Math.sin(t * Math.PI);
      this.x = this.diveStart.x + (this.diveTarget.x - this.diveStart.x) * t;
      this.y = this.diveStart.y + (this.diveTarget.y - this.diveStart.y) * curve;

      if (this.diveProgress >= 1) {
        this.aiState = 'fly';
        this.stateTimer = 2.0;
      }
    } else if (this.aiState === 'telegraph_summon') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        audio.bossRoar();
        const alive = world.enemies.filter((e) => e.type === 'spider').length;
        const count = Math.min(this.phase === 2 ? 2 : 1, this.maxSpiders - alive);
        for (let i = 0; i < count; i++) {
          const sx = this.x + this.w / 2 + (i - 0.5) * 44;
          const sy = this.y + this.h;
          world.enemies.push(new SpiderEnemy(sx, sy, { startFalling: true, isBossMinion: true }));
          world.spawnParticles(sx, sy, '#9775fa', 12, 120);
        }
        world.addFloatingText(this.x + this.w / 2, this.y - 16, 'RÓJ PAJĄKÓW!', '#b197fc');
        this.summonCooldown = 6.2;
        this.aiState = 'fly';
        this.stateTimer = 1.8;
      }
    }
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);

    const flash = this.hitFlash > 0;
    const enrage = this.phase === 2;
    const sprite = getSprite('boss_bat');
    if (sprite) {
      const flapScaleY = 1 + Math.sin(this.animTime) * 0.1;
      ctx.scale(this.facing, flapScaleY);
      if (flash) ctx.filter = 'brightness(3)';
      else if (enrage) ctx.filter = 'saturate(1.6) drop-shadow(0 0 8px #ff2a55)';
      ctx.drawImage(sprite, -48, -32, 96, 64);
      ctx.filter = 'none';
      ctx.restore();
      this._drawTelegraphOverlay(ctx);
      return;
    }

    const wingFlap = Math.sin(this.animTime) * 14;

    // Giant bat wings
    ctx.fillStyle = flash ? '#ffffff' : enrage ? '#4a1240' : '#2c1e4a';
    // Left wing
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-42, -16 + wingFlap);
    ctx.lineTo(-34, 14 + wingFlap * 0.5);
    ctx.lineTo(-18, 8);
    ctx.closePath();
    ctx.fill();
    // Right wing
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.lineTo(42, -16 + wingFlap);
    ctx.lineTo(34, 14 + wingFlap * 0.5);
    ctx.lineTo(18, 8);
    ctx.closePath();
    ctx.fill();

    // Torso & head
    ctx.fillStyle = flash ? '#ffffff' : '#1b142e';
    ctx.fillRect(-14, -14, 28, 30);
    // Pointed bat ears
    ctx.fillRect(-14, -24, 7, 12);
    ctx.fillRect(7, -24, 7, 12);
    ctx.fillStyle = '#c2255c';
    ctx.fillRect(-12, -21, 3, 6);
    ctx.fillRect(9, -21, 3, 6);

    // Glowing crimson eyes
    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(-9, -6, 6, 5);
    ctx.fillRect(3, -6, 6, 5);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-7, -5, 2, 2);
    ctx.fillRect(5, -5, 2, 2);

    // Vampire fangs
    ctx.fillStyle = '#fff';
    ctx.fillRect(-6, 5, 3, 6);
    ctx.fillRect(3, 5, 3, 6);

    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// BOSS 4 (Wielkie Miasto): CYBER-OGÓREK / KRÓL OGÓRKÓW — Final Boss combining all mechanics!
// =========================================================================
export class CyberCucumberBoss extends BossBase {
  constructor(x, y, arenaBounds, difficulty) {
    const cfg = BOSS_CONFIG.cyber_cucumber;
    super('cyber_cucumber', cfg, x, arenaBounds.floorY - cfg.height, arenaBounds, difficulty);
    this.slamDamage = cfg.slamDamage;
    this.shockwaveDamage = cfg.shockwaveDamage;
    this.bombDamage = cfg.bombDamage;
    this.maxMinions = cfg.maxMinions;

    this.aiState = 'idle';
    this.stateTimer = 0.85;
    this.cycleIndex = 0;
    this.summonToggle = 0;
    this.summonCooldown = 4.5;
    this.onGround = true;
  }

  update(dt, playerOrPlayers, level, world) {
    this.animTime += dt * 7;
    if (!this._tickBossTimers(dt, world)) return;
    const player = this._pickPlayer(playerOrPlayers);
    if (!player) return;

    const pCenterX = player.x + player.w / 2;
    const myCenterX = this.x + this.w / 2;
    this.facing = pCenterX < myCenterX ? -1 : 1;
    this.telegraphing = false;
    this.summonCooldown -= dt * this.paceMult;

    if (this.aiState === 'idle') {
      this.vx = 0;
      this.stateTimer -= dt * this.paceMult;
      if (this.stateTimer <= 0) {
        this.cycleIndex++;
        const aliveMinions = world.enemies.filter((e) => e.isBossMinion).length;
        if (this.phase === 2 && this.summonCooldown <= 0 && aliveMinions < this.maxMinions) {
          this.aiState = 'telegraph_summon';
          this.stateTimer = 0.6;
        } else if (this.cycleIndex % 2 === 1) {
          this.aiState = 'telegraph_leap';
          this.stateTimer = 0.55;
        } else {
          this.aiState = 'telegraph_volley';
          this.stateTimer = 0.55;
        }
      }
    } else if (this.aiState === 'telegraph_leap') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'leap';
        this.onGround = false;
        this.vy = -610;
        const dx = pCenterX - myCenterX;
        this.vx = Math.max(-360, Math.min(360, dx * 1.2));
        audio.bossJump();
      }
    } else if (this.aiState === 'leap') {
      this.vy = Math.min(MAX_FALL_SPEED + 140, this.vy + GRAVITY * 1.1 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this._clampToArena();

      if (this.y + this.h >= this.arena.floorY) {
        this.y = this.arena.floorY - this.h;
        this.vy = 0;
        this.vx = 0;
        this.onGround = true;

        world.addShake(0.45, 14);
        audio.bossSlam();
        world.spawnParticles(this.x + this.w / 2, this.arena.floorY, '#38d9a9', 24, 210);

        const swSpeed = 330 * this.paceMult;
        world.enemyProjectiles.push(
          new Shockwave(this.x - 10, this.arena.floorY, -1, this.shockwaveDamage, swSpeed),
          new Shockwave(this.x + this.w - 14, this.arena.floorY, 1, this.shockwaveDamage, swSpeed)
        );
        this.aiState = 'idle';
        this.stateTimer = this.phase === 2 ? 0.65 : 0.9;
      }
    } else if (this.aiState === 'telegraph_volley') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const count = this.phase === 2 ? 5 : 4;
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 100;
          const dx = pCenterX - myCenterX;
          const vx = Math.max(-360, Math.min(360, dx * 0.8 + spread));
          const vy = -390 - (i % 2) * 75;
          world.enemyProjectiles.push(
            new MiniCucumber(myCenterX - 6, this.y + 14, vx, vy, this.bombDamage, 70, this)
          );
        }
        audio.cucumberThrow();
        this.aiState = 'idle';
        this.stateTimer = 0.85;
      }
    } else if (this.aiState === 'telegraph_summon') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        audio.bossRoar();
        world.addShake(0.35, 10);
        const spawnSpider = this.summonToggle % 2 === 0;
        this.summonToggle++;
        const sx = this.arena.minX + 70 + Math.random() * (this.arena.maxX - this.arena.minX - 160);
        if (spawnSpider) {
          world.enemies.push(new SpiderEnemy(sx, this.arena.ceilY + 56, { startFalling: true, isBossMinion: true }));
          world.addFloatingText(myCenterX, this.y - 20, 'CYBER-PAJĄK!', '#b197fc');
        } else {
          world.enemies.push(new CucumberEnemy(sx, this.arena.floorY - 34, true));
          world.addFloatingText(myCenterX, this.y - 20, 'GWARDIA OGÓRKÓW!', '#69db7c');
        }
        this.summonCooldown = 5.5;
        this.aiState = 'idle';
        this.stateTimer = 0.7;
      }
    }
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    if (this.aiState === 'telegraph_leap') ctx.scale(1.14, 0.85);

    const flash = this.hitFlash > 0;
    const enrage = this.phase === 2;
    const sprite = getSprite('boss_cyber_cucumber');
    if (sprite) {
      ctx.scale(this.facing, 1);
      if (flash) ctx.filter = 'brightness(3)';
      else if (enrage) ctx.filter = 'saturate(1.6) drop-shadow(0 0 10px #ff2a55)';
      ctx.drawImage(sprite, -46, -54, 92, 102);
      ctx.filter = 'none';
      ctx.restore();
      this._drawTelegraphOverlay(ctx);
      return;
    }

    const hw = this.w / 2;
    const hh = this.h / 2;

    // Royal Crown on top
    ctx.fillStyle = '#f4b41b';
    ctx.fillRect(-16, -hh - 12, 32, 10);
    ctx.fillRect(-16, -hh - 20, 6, 9);
    ctx.fillRect(-4, -hh - 24, 8, 13);
    ctx.fillRect(10, -hh - 20, 6, 9);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(-2, -hh - 10, 4, 4);

    // Armored cyber-cucumber body
    ctx.fillStyle = flash ? '#ffffff' : '#1b5e20';
    ctx.fillRect(-hw + 4, -hh, this.w - 8, this.h);
    ctx.fillStyle = flash ? '#ffffff' : '#2f9e44';
    ctx.fillRect(-hw + 8, -hh + 4, this.w - 16, this.h - 8);

    // Metallic cyber armor plates
    ctx.fillStyle = flash ? '#ffffff' : '#495057';
    ctx.fillRect(-hw, -8, 10, 34);
    ctx.fillRect(hw - 10, -8, 10, 34);
    ctx.fillRect(-hw + 6, hh - 16, this.w - 12, 16);
    ctx.fillStyle = enrage ? '#ff4d6d' : '#38d9a9';
    ctx.fillRect(-hw + 2, 0, 5, 16);
    ctx.fillRect(hw - 7, 0, 5, 16);

    // Glowing Cyber-Visor
    const off = this.facing * 4;
    ctx.fillStyle = '#111';
    ctx.fillRect(-20 + off, -24, 40, 12);
    ctx.fillStyle = enrage ? '#ff2a55' : '#ff6b6b';
    ctx.fillRect(-17 + off, -21, 34, 6);
    const scanX = Math.sin(this.animTime * 1.6) * 12;
    ctx.fillStyle = '#fff';
    ctx.fillRect(scanX + off - 3, -21, 6, 6);

    // Gritting cyber mouth
    ctx.fillStyle = '#111';
    ctx.fillRect(-14 + off, 0, 28, 10);
    ctx.fillStyle = '#ced4da';
    for (let tx = -11; tx <= 9; tx += 6) {
      ctx.fillRect(tx + off, 2, 4, 6);
    }

    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// BOSS 5 (Farma Cebulowa): WIELKA CEBULA — Rolling charge, tear-gas onions, shockwave leap & summons
// =========================================================================
export class GiantOnionBoss extends BossBase {
  constructor(x, y, arenaBounds, difficulty) {
    const cfg = BOSS_CONFIG.giant_onion;
    super('giant_onion', cfg, x, arenaBounds.floorY - cfg.height, arenaBounds, difficulty);
    this.rollSpeed = cfg.rollSpeed;
    this.ringDamage = cfg.ringDamage;
    this.shockwaveDamage = cfg.shockwaveDamage;
    this.maxMinions = cfg.maxMinions;

    this.aiState = 'idle';
    this.stateTimer = 0.85;
    this.cycleIndex = 0;
    this.summonCooldown = 5.0;
    this.rollAngle = 0;
    this.onGround = true;
  }

  update(dt, playerOrPlayers, level, world) {
    this.animTime += dt * 7;
    if (!this._tickBossTimers(dt, world)) return;
    const player = this._pickPlayer(playerOrPlayers);
    if (!player) return;

    const pCenterX = player.x + player.w / 2;
    const myCenterX = this.x + this.w / 2;
    this.telegraphing = false;
    this.summonCooldown -= dt * this.paceMult;

    if (this.aiState === 'idle') {
      this.vx = 0;
      this.rollAngle *= 0.85;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt * this.paceMult;
      if (this.stateTimer <= 0) {
        this.cycleIndex++;
        const alive = world.enemies.filter((e) => e.isBossMinion).length;
        if (this.phase === 2 && this.summonCooldown <= 0 && alive < this.maxMinions) {
          this.aiState = 'telegraph_summon';
          this.stateTimer = 0.6;
        } else if (this.cycleIndex % 3 === 1) {
          this.aiState = 'telegraph_roll';
          this.stateTimer = 0.55;
        } else if (this.cycleIndex % 3 === 2) {
          this.aiState = 'telegraph_onion_volley';
          this.stateTimer = 0.55;
        } else {
          this.aiState = 'telegraph_leap';
          this.stateTimer = 0.55;
        }
      }
    } else if (this.aiState === 'telegraph_roll') {
      this.telegraphing = true;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'roll';
        this.vx = this.facing * this.rollSpeed * this.paceMult;
        this.stateTimer = 1.4;
        audio.obeseRoll();
      }
    } else if (this.aiState === 'roll') {
      this.x += this.vx * dt;
      this.rollAngle += this.vx * dt * 0.045;
      this.stateTimer -= dt;
      if (this.x <= this.arena.minX + 8 || this.x + this.w >= this.arena.maxX - 8 || this.stateTimer <= 0) {
        this._clampToArena();
        world.addShake(0.22, 8);
        world.enemyProjectiles.push(new TearGasCloud(this.x + this.w / 2, this.arena.floorY - 26, 14));
        this.vx = 0;
        this.aiState = 'idle';
        this.stateTimer = 0.65;
      }
    } else if (this.aiState === 'telegraph_onion_volley') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const count = this.phase === 2 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 115;
          const vx = Math.max(-360, Math.min(360, (pCenterX - myCenterX) * 0.75 + spread));
          const vy = -410 - (i % 2) * 70;
          world.enemyProjectiles.push(
            new BouncingHazardBall(myCenterX - 8, this.y + 10, vx, vy, {
              damage: this.ringDamage,
              splashRadius: 68,
              style: 'onion',
              bounces: 1,
              owner: this,
            })
          );
        }
        audio.cucumberThrow();
        this.aiState = 'idle';
        this.stateTimer = 0.85;
      }
    } else if (this.aiState === 'telegraph_leap') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'leap';
        this.onGround = false;
        this.vy = -590;
        this.vx = Math.max(-350, Math.min(350, (pCenterX - myCenterX) * 1.1));
        audio.bossJump();
      }
    } else if (this.aiState === 'leap') {
      this.vy = Math.min(MAX_FALL_SPEED + 130, this.vy + GRAVITY * 1.1 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this._clampToArena();
      if (this.y + this.h >= this.arena.floorY) {
        this.y = this.arena.floorY - this.h;
        this.vy = 0;
        this.vx = 0;
        this.onGround = true;
        world.addShake(0.42, 13);
        audio.bossSlam();
        world.enemyProjectiles.push(
          new Shockwave(this.x - 10, this.arena.floorY, -1, this.shockwaveDamage, 320 * this.paceMult),
          new Shockwave(this.x + this.w - 14, this.arena.floorY, 1, this.shockwaveDamage, 320 * this.paceMult),
          new TearGasCloud(this.x + this.w / 2, this.arena.floorY - 26, 15)
        );
        this.aiState = 'idle';
        this.stateTimer = 0.85;
      }
    } else if (this.aiState === 'telegraph_summon') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        audio.bossRoar();
        const sx = this.arena.minX + 64 + Math.random() * (this.arena.maxX - this.arena.minX - 150);
        if (Math.random() < 0.5) {
          world.enemies.push(new ObeseCatEnemy(sx, this.arena.floorY - 36, true));
        } else {
          world.enemies.push(new SpiderEnemy(sx, this.arena.ceilY + 48, { startFalling: true, isBossMinion: true }));
        }
        world.addFloatingText(myCenterX, this.y - 20, 'ŁZY CEBULI!', '#e599f7');
        this.summonCooldown = 6.0;
        this.aiState = 'idle';
        this.stateTimer = 0.7;
      }
    }
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    if (this.aiState === 'roll') ctx.rotate(this.rollAngle);
    else ctx.scale(this.facing, 1);

    const flash = this.hitFlash > 0;
    const enrage = this.phase === 2;
    const sprite = getSprite('boss_giant_onion');
    if (sprite) {
      if (flash) ctx.filter = 'brightness(3)';
      else if (enrage) ctx.filter = 'saturate(1.7) drop-shadow(0 0 10px #da77f2)';
      ctx.drawImage(sprite, -46, -48, 92, 92);
      ctx.filter = 'none';
      ctx.restore();
      this._drawTelegraphOverlay(ctx);
      return;
    }

    // Fallback purple-gold giant onion
    ctx.fillStyle = '#40c057';
    ctx.fillRect(-10, -44, 6, 16);
    ctx.fillRect(4, -42, 6, 14);
    ctx.fillStyle = flash ? '#ffffff' : '#862e9c';
    ctx.beginPath();
    ctx.arc(0, 2, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#cc5de8';
    ctx.beginPath();
    ctx.arc(-5, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-14, -10, 10, 8);
    ctx.fillRect(4, -10, 10, 8);
    ctx.fillStyle = '#e03131';
    ctx.fillRect(-10, -8, 4, 4);
    ctx.fillRect(8, -8, 4, 4);
    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// BOSS 6 (Port Piracki): SZCZUR PIRAT — Cutlass dash slash, cannonball volleys & pirate crew!
// =========================================================================
export class PirateRatBoss extends BossBase {
  constructor(x, y, arenaBounds, difficulty) {
    const cfg = BOSS_CONFIG.pirate_rat;
    super('pirate_rat', cfg, x, arenaBounds.floorY - cfg.height, arenaBounds, difficulty);
    this.dashDamage = cfg.dashDamage;
    this.cannonDamage = cfg.cannonDamage;
    this.maxMinions = cfg.maxMinions;

    this.aiState = 'idle';
    this.stateTimer = 0.8;
    this.cycleIndex = 0;
    this.summonCooldown = 4.8;
    this.onGround = true;
  }

  update(dt, playerOrPlayers, level, world) {
    this.animTime += dt * 8;
    if (!this._tickBossTimers(dt, world)) return;
    const player = this._pickPlayer(playerOrPlayers);
    if (!player) return;

    const pCenterX = player.x + player.w / 2;
    const myCenterX = this.x + this.w / 2;
    this.telegraphing = false;
    this.summonCooldown -= dt * this.paceMult;

    if (this.aiState === 'idle') {
      this.vx = 0;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt * this.paceMult;
      if (this.stateTimer <= 0) {
        this.cycleIndex++;
        const alive = world.enemies.filter((e) => e.isBossMinion).length;
        if (this.phase === 2 && this.summonCooldown <= 0 && alive < this.maxMinions) {
          this.aiState = 'telegraph_summon';
          this.stateTimer = 0.55;
        } else if (this.cycleIndex % 2 === 1) {
          this.aiState = 'telegraph_dash';
          this.stateTimer = 0.52;
        } else {
          this.aiState = 'telegraph_cannon';
          this.stateTimer = 0.55;
        }
      }
    } else if (this.aiState === 'telegraph_dash') {
      this.telegraphing = true;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'dash';
        this.vx = this.facing * (440 * this.paceMult);
        this.stateTimer = 0.72;
        audio.bossRoar();
      }
    } else if (this.aiState === 'dash') {
      this.x += this.vx * dt;
      this.stateTimer -= dt;
      if (Math.random() < dt * 20) {
        world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ffe066', 2, 120);
      }
      if (this.x <= this.arena.minX + 8 || this.x + this.w >= this.arena.maxX - 8 || this.stateTimer <= 0) {
        this._clampToArena();
        this.vx = 0;
        this.aiState = 'idle';
        this.stateTimer = 0.6;
      }
    } else if (this.aiState === 'telegraph_cannon') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const count = this.phase === 2 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const vx = this.facing * (240 + i * 95);
          const vy = -260 - i * 55;
          world.enemyProjectiles.push(
            new BouncingHazardBall(myCenterX + this.facing * 20, this.y + 18, vx, vy, {
              damage: this.cannonDamage,
              splashRadius: 72,
              style: 'cannonball',
              bounces: 2,
              owner: this,
            })
          );
        }
        audio.explosion();
        world.addShake(0.24, 8);
        this.aiState = 'idle';
        this.stateTimer = 0.85;
      }
    } else if (this.aiState === 'telegraph_summon') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        audio.bossRoar();
        const sx = this.arena.minX + 64 + Math.random() * (this.arena.maxX - this.arena.minX - 150);
        const bat = new MiniBatEnemy(sx, this.arena.ceilY + 52, true);
        const mouse = new MouseEnemy(sx, this.arena.floorY - 32);
        mouse.isBossMinion = true;
        world.enemies.push(bat, mouse);
        world.addFloatingText(myCenterX, this.y - 20, 'NA ABORDAŻ!', '#ffd43b');
        this.summonCooldown = 6.2;
        this.aiState = 'idle';
        this.stateTimer = 0.7;
      }
    }
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    ctx.scale(this.facing, 1);

    const flash = this.hitFlash > 0;
    const enrage = this.phase === 2;
    const sprite = getSprite('boss_pirate_rat');
    if (sprite) {
      if (flash) ctx.filter = 'brightness(3)';
      else if (enrage) ctx.filter = 'saturate(1.6) drop-shadow(0 0 10px #ff6b6b)';
      ctx.drawImage(sprite, -46, -48, 92, 92);
      ctx.filter = 'none';
      ctx.restore();
      this._drawTelegraphOverlay(ctx);
      return;
    }

    // Fallback Pirate Rat Captain
    ctx.fillStyle = '#1b1f29';
    ctx.fillRect(-26, -44, 52, 14); // pirate hat
    ctx.fillStyle = '#f4b41b';
    ctx.fillRect(-26, -32, 52, 3);
    ctx.fillStyle = flash ? '#ffffff' : '#5c6470';
    ctx.fillRect(-22, -28, 44, 34);
    ctx.fillStyle = '#c92a2a';
    ctx.fillRect(-24, 2, 48, 30); // pirate coat
    ctx.fillStyle = '#dee2e6';
    ctx.fillRect(22, -6, 22, 5); // cutlass sword
    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// BOSS 7 (Złota Wieża): DONALD TRUMP — "BUILD THE WALL!", Golden Golf Balls, Gold Bar Rain & Security!
// =========================================================================
export class DonaldTrumpBoss extends BossBase {
  constructor(x, y, arenaBounds, difficulty) {
    const cfg = BOSS_CONFIG.donald_trump;
    super('donald_trump', cfg, x, arenaBounds.floorY - cfg.height, arenaBounds, difficulty);
    this.slamDamage = cfg.slamDamage;
    this.golfDamage = cfg.golfDamage;
    this.shockwaveDamage = cfg.shockwaveDamage;
    this.maxMinions = cfg.maxMinions;

    this.aiState = 'idle';
    this.stateTimer = 0.85;
    this.cycleIndex = 0;
    this.summonCooldown = 5.5;
    this.wallCooldown = 6.0;
    this.onGround = true;
  }

  update(dt, playerOrPlayers, level, world) {
    this.animTime += dt * 7;
    if (!this._tickBossTimers(dt, world)) return;
    const player = this._pickPlayer(playerOrPlayers);
    if (!player) return;

    const pCenterX = player.x + player.w / 2;
    const myCenterX = this.x + this.w / 2;
    this.telegraphing = false;
    this.summonCooldown -= dt * this.paceMult;
    this.wallCooldown -= dt * this.paceMult;

    if (this.aiState === 'idle') {
      this.vx = 0;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt * this.paceMult;
      if (this.stateTimer <= 0) {
        this.cycleIndex++;
        const alive = world.enemies.filter((e) => e.isBossMinion).length;
        if (this.wallCooldown <= 0) {
          this.aiState = 'telegraph_wall';
          this.stateTimer = 0.6;
        } else if (this.phase === 2 && this.summonCooldown <= 0 && alive < this.maxMinions) {
          this.aiState = 'telegraph_summon';
          this.stateTimer = 0.58;
        } else if (this.cycleIndex % 3 === 1) {
          this.aiState = 'telegraph_golf';
          this.stateTimer = 0.52;
        } else if (this.cycleIndex % 3 === 2) {
          this.aiState = 'telegraph_leap';
          this.stateTimer = 0.55;
        } else {
          this.aiState = 'telegraph_gold_rain';
          this.stateTimer = 0.58;
        }
      }
    } else if (this.aiState === 'telegraph_wall') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        // Raises 2 destructible golden cracked-wall pillars ('B') on the arena floor!
        const floorR = Math.floor(this.arena.floorY / TILE_SIZE);
        const midCol = Math.floor(((this.arena.minX + this.arena.maxX) / 2) / TILE_SIZE);
        const pillarCols = [midCol - 3, midCol + 3];
        for (const pc of pillarCols) {
          for (let r = floorR - 2; r <= floorR - 1; r++) {
            const tileX = pc * TILE_SIZE;
            // Don't trap player inside tile
            if (Math.abs(tileX - player.x) > 40) {
              level.setTile(pc, r, 'B');
              world.spawnParticles(tileX + 16, r * TILE_SIZE + 16, '#f4b41b', 10, 130);
            }
          }
        }
        audio.wallBuild();
        world.addShake(0.32, 10);
        world.addFloatingText(myCenterX, this.y - 22, 'ZŁOTY MUR!', '#f4b41b');
        this.wallCooldown = 9.0;
        this.aiState = 'idle';
        this.stateTimer = 0.7;
      }
    } else if (this.aiState === 'telegraph_golf') {
      this.telegraphing = true;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const count = this.phase === 2 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const vx = this.facing * (250 + i * 75);
          const vy = -270 - (i % 2) * 85;
          world.enemyProjectiles.push(
            new BouncingHazardBall(myCenterX + this.facing * 20, this.y + 24, vx, vy, {
              damage: this.golfDamage,
              splashRadius: 62,
              style: 'golf',
              bounces: 2,
              owner: this,
            })
          );
        }
        audio.shootWeapon('revolver');
        this.aiState = 'idle';
        this.stateTimer = 0.75;
      }
    } else if (this.aiState === 'telegraph_gold_rain') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const drops = this.phase === 2 ? 6 : 4;
        const span = this.arena.maxX - this.arena.minX - 80;
        for (let i = 0; i < drops; i++) {
          const dx = this.arena.minX + 40 + (span * i) / Math.max(1, drops - 1) + (Math.random() - 0.5) * 30;
          world.enemyProjectiles.push(
            new BossBomb(dx, this.arena.ceilY + 12, 0, 60 + Math.random() * 50, this.golfDamage, 68, this)
          );
        }
        audio.bossRoar();
        world.addFloatingText(myCenterX, this.y - 22, 'DESZCZ ZŁOTA!', '#ffe066');
        this.aiState = 'idle';
        this.stateTimer = 0.9;
      }
    } else if (this.aiState === 'telegraph_leap') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'leap';
        this.onGround = false;
        this.vy = -610;
        this.vx = Math.max(-360, Math.min(360, (pCenterX - myCenterX) * 1.15));
        audio.bossJump();
      }
    } else if (this.aiState === 'leap') {
      this.vy = Math.min(MAX_FALL_SPEED + 140, this.vy + GRAVITY * 1.1 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this._clampToArena();
      if (this.y + this.h >= this.arena.floorY) {
        this.y = this.arena.floorY - this.h;
        this.vy = 0;
        this.vx = 0;
        this.onGround = true;
        world.addShake(0.45, 14);
        audio.bossSlam();
        world.spawnParticles(this.x + this.w / 2, this.arena.floorY, '#f4b41b', 24, 210);
        world.enemyProjectiles.push(
          new Shockwave(this.x - 10, this.arena.floorY, -1, this.shockwaveDamage, 340 * this.paceMult),
          new Shockwave(this.x + this.w - 14, this.arena.floorY, 1, this.shockwaveDamage, 340 * this.paceMult)
        );
        this.aiState = 'idle';
        this.stateTimer = 0.75;
      }
    } else if (this.aiState === 'telegraph_summon') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        audio.bossRoar();
        const sx = this.arena.minX + 64 + Math.random() * (this.arena.maxX - this.arena.minX - 150);
        world.enemies.push(
          new MiniBatEnemy(sx, this.arena.ceilY + 48, true),
          new ObeseCatEnemy(sx, this.arena.floorY - 36, true)
        );
        world.addFloatingText(myCenterX, this.y - 22, 'OCHRONA WIEŻY!', '#ffe066');
        this.summonCooldown = 6.5;
        this.aiState = 'idle';
        this.stateTimer = 0.75;
      }
    }
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);
    ctx.scale(this.facing, 1);

    const flash = this.hitFlash > 0;
    const enrage = this.phase === 2;
    const sprite = getSprite('boss_donald_trump');
    if (sprite) {
      if (flash) ctx.filter = 'brightness(3)';
      else if (enrage) ctx.filter = 'saturate(1.5) drop-shadow(0 0 12px #f4b41b)';
      ctx.drawImage(sprite, -46, -54, 92, 102);
      ctx.filter = 'none';
      ctx.restore();
      this._drawTelegraphOverlay(ctx);
      return;
    }

    // Fallback cartoon retro boss
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-18, -42, 38, 12); // golden swept hair
    ctx.fillStyle = flash ? '#ffffff' : '#ffab66';
    ctx.fillRect(-14, -30, 28, 22); // face
    ctx.fillStyle = '#1b2845';
    ctx.fillRect(-24, -8, 48, 46); // navy suit
    ctx.fillStyle = '#fff';
    ctx.fillRect(-6, -8, 12, 18); // white shirt
    ctx.fillStyle = '#e03131';
    ctx.fillRect(-3, -6, 6, 36); // long red tie
    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// SUPER BOSS 1 (Poziom 5): HRABIA DRACULA — Wampir podatny 3× na Czosnek!
// =========================================================================
export class DraculaSuperBoss extends BossBase {
  constructor(x, y, arenaBounds, difficulty) {
    const cfg = BOSS_CONFIG.super_dracula;
    super('super_dracula', cfg, x, arenaBounds.ceilY + 86, arenaBounds, difficulty);
    this.bombDamage = cfg.bombDamage;
    this.maxMinions = cfg.maxMinions;
    this.flightTime = 0;
    this.aiState = 'fly';
    this.stateTimer = 1.8;
    this.summonCooldown = 4.2;
    this.diveStart = { x, y: this.y };
    this.diveTarget = { x, y: this.y };
    this.diveProgress = 0;
  }

  update(dt, playerOrPlayers, level, world) {
    this.animTime += dt * 10;
    if (!this._tickBossTimers(dt, world)) return;
    const player = this._pickPlayer(playerOrPlayers);
    if (!player) return;

    const arenaCenterX = (this.arena.minX + this.arena.maxX) / 2 - this.w / 2;
    const spanX = (this.arena.maxX - this.arena.minX) * 0.36;
    const baseY = this.arena.ceilY + 95;
    this.telegraphing = false;
    this.summonCooldown -= dt * this.paceMult;

    if (this.aiState === 'fly') {
      this.flightTime += dt * 1.45 * this.paceMult;
      const tx = arenaCenterX + Math.sin(this.flightTime) * spanX;
      const ty = baseY + Math.sin(this.flightTime * 2) * 44;
      this.x += (tx - this.x) * Math.min(1, dt * 6);
      this.y += (ty - this.y) * Math.min(1, dt * 6);
      this.facing = player.x < this.x ? -1 : 1;

      this.stateTimer -= dt * this.paceMult;
      if (this.stateTimer <= 0) {
        const alive = world.enemies.filter((e) => e.isBossMinion).length;
        if (this.summonCooldown <= 0 && alive < this.maxMinions) {
          this.aiState = 'telegraph_summon';
          this.stateTimer = 0.55;
        } else if (Math.random() < 0.5) {
          this.aiState = 'telegraph_orbs';
          this.stateTimer = 0.52;
        } else {
          this.aiState = 'telegraph_dive';
          this.stateTimer = 0.55;
        }
      }
    } else if (this.aiState === 'telegraph_orbs') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const count = this.phase === 2 ? 5 : 3;
        const cx = this.x + this.w / 2;
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 100;
          world.enemyProjectiles.push(
            new BossBomb(cx, this.y + this.h * 0.6, (player.x - this.x) * 0.55 + spread, -90, this.bombDamage, 66, this)
          );
        }
        audio.bossRoar();
        this.aiState = 'fly';
        this.stateTimer = 1.5;
      }
    } else if (this.aiState === 'telegraph_dive') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'dive';
        this.diveStart = { x: this.x, y: this.y };
        this.diveTarget = {
          x: Math.max(this.arena.minX + 20, Math.min(this.arena.maxX - this.w - 20, player.x - 16)),
          y: Math.min(this.arena.floorY - this.h - 6, player.y - 6),
        };
        this.diveProgress = 0;
        audio.bossRoar();
      }
    } else if (this.aiState === 'dive') {
      this.diveProgress += dt * 1.4 * this.paceMult;
      const t = Math.min(1, this.diveProgress);
      this.x = this.diveStart.x + (this.diveTarget.x - this.diveStart.x) * t;
      this.y = this.diveStart.y + (this.diveTarget.y - this.diveStart.y) * Math.sin(t * Math.PI);
      if (this.diveProgress >= 1) {
        this.aiState = 'fly';
        this.stateTimer = 1.5;
      }
    } else if (this.aiState === 'telegraph_summon') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const count = this.phase === 2 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const sx = this.x + this.w / 2 + (i - 0.5) * 48;
          world.enemies.push(new MiniBatEnemy(sx, this.y + 24, true));
        }
        world.addFloatingText(this.x + this.w / 2, this.y - 16, 'DZIECI NOCY!', '#e03131');
        audio.bossRoar();
        this.summonCooldown = 5.5;
        this.aiState = 'fly';
        this.stateTimer = 1.5;
      }
    }
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
    ctx.scale(this.facing, 1);
    const sp = getSprite('boss_super_dracula');
    if (sp) {
      if (this.hitFlash > 0) ctx.filter = 'brightness(3)';
      else if (this.phase === 2) ctx.filter = 'saturate(1.6) drop-shadow(0 0 12px #e03131)';
      ctx.drawImage(sp, -46, -48, 92, 96);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = '#1b1026';
      ctx.fillRect(-30, -34, 60, 72);
    }
    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// SUPER BOSS 2 (Poziom 10): CZARNY RYCERZ (Scooby-Doo) — Szarża mieczem, fale i rój
// =========================================================================
export class BlackKnightSuperBoss extends BossBase {
  constructor(x, y, arenaBounds, difficulty) {
    const cfg = BOSS_CONFIG.super_black_knight;
    super('super_black_knight', cfg, x, arenaBounds.floorY - cfg.height, arenaBounds, difficulty);
    this.shockwaveDamage = cfg.shockwaveDamage;
    this.maxMinions = cfg.maxMinions;
    this.aiState = 'idle';
    this.stateTimer = 0.8;
    this.cycleIndex = 0;
    this.summonCooldown = 5.0;
    this.onGround = true;
  }

  update(dt, playerOrPlayers, level, world) {
    this.animTime += dt * 7;
    if (!this._tickBossTimers(dt, world)) return;
    const player = this._pickPlayer(playerOrPlayers);
    if (!player) return;

    const pCenterX = player.x + player.w / 2;
    const myCenterX = this.x + this.w / 2;
    this.telegraphing = false;
    this.summonCooldown -= dt * this.paceMult;

    if (this.aiState === 'idle') {
      this.vx = 0;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt * this.paceMult;
      if (this.stateTimer <= 0) {
        this.cycleIndex++;
        const alive = world.enemies.filter((e) => e.isBossMinion).length;
        if (this.phase === 2 && this.summonCooldown <= 0 && alive < this.maxMinions) {
          this.aiState = 'telegraph_summon';
          this.stateTimer = 0.55;
        } else if (this.cycleIndex % 2 === 1) {
          this.aiState = 'telegraph_dash';
          this.stateTimer = 0.5;
        } else {
          this.aiState = 'telegraph_leap';
          this.stateTimer = 0.55;
        }
      }
    } else if (this.aiState === 'telegraph_dash') {
      this.telegraphing = true;
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'dash';
        this.vx = this.facing * 430 * this.paceMult;
        this.stateTimer = 0.78;
        audio.bossRoar();
      }
    } else if (this.aiState === 'dash') {
      this.x += this.vx * dt;
      this.stateTimer -= dt;
      if (this.x <= this.arena.minX + 8 || this.x + this.w >= this.arena.maxX - 8 || this.stateTimer <= 0) {
        this._clampToArena();
        this.vx = 0;
        world.enemyProjectiles.push(
          new Shockwave(this.x + (this.facing > 0 ? this.w - 14 : -10), this.arena.floorY, this.facing, this.shockwaveDamage, 340 * this.paceMult)
        );
        this.aiState = 'idle';
        this.stateTimer = 0.6;
      }
    } else if (this.aiState === 'telegraph_leap') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'leap';
        this.onGround = false;
        this.vy = -610;
        this.vx = Math.max(-350, Math.min(350, (pCenterX - myCenterX) * 1.15));
        audio.bossJump();
      }
    } else if (this.aiState === 'leap') {
      this.vy = Math.min(MAX_FALL_SPEED + 140, this.vy + GRAVITY * 1.1 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this._clampToArena();
      if (this.y + this.h >= this.arena.floorY) {
        this.y = this.arena.floorY - this.h;
        this.vy = 0;
        this.vx = 0;
        this.onGround = true;
        world.addShake(0.42, 13);
        audio.bossSlam();
        world.enemyProjectiles.push(
          new Shockwave(this.x - 10, this.arena.floorY, -1, this.shockwaveDamage, 330 * this.paceMult),
          new Shockwave(this.x + this.w - 14, this.arena.floorY, 1, this.shockwaveDamage, 330 * this.paceMult)
        );
        this.aiState = 'idle';
        this.stateTimer = 0.72;
      }
    } else if (this.aiState === 'telegraph_summon') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const sx = this.arena.minX + 70 + Math.random() * (this.arena.maxX - this.arena.minX - 150);
        world.enemies.push(
          new SpiderEnemy(sx, this.arena.ceilY + 52, { startFalling: true, isBossMinion: true }),
          new MiniBatEnemy(sx, this.arena.ceilY + 60, true)
        );
        world.addFloatingText(myCenterX, this.y - 20, 'KLĄTWA ZAMKU!', '#9775fa');
        this.summonCooldown = 6.0;
        this.aiState = 'idle';
        this.stateTimer = 0.7;
      }
    }
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
    ctx.scale(this.facing, 1);
    const sp = getSprite('boss_super_black_knight');
    if (sp) {
      if (this.hitFlash > 0) ctx.filter = 'brightness(3)';
      else if (this.phase === 2) ctx.filter = 'saturate(1.5) drop-shadow(0 0 12px #ff4d6d)';
      ctx.drawImage(sp, -46, -48, 92, 96);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = '#343a40';
      ctx.fillRect(-30, -36, 60, 76);
    }
    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// SUPER BOSS 3 (Poziom 15): ZIELONE WIDMO (Scooby-Doo Phantom Shadow)
// =========================================================================
export class PhantomShadowSuperBoss extends DraculaSuperBoss {
  constructor(x, y, arenaBounds, difficulty) {
    super(x, y, arenaBounds, difficulty);
    const cfg = BOSS_CONFIG.super_phantom_shadow;
    this.type = 'super_phantom_shadow';
    this.name = cfg.name;
    this.subtitle = cfg.subtitle;
    this.maxHp = Math.round(cfg.hp * difficulty.bossHpMult);
    this.hp = this.maxHp;
    this.contactDamage = cfg.contactDamage;
    this.bombDamage = cfg.bombDamage;
    this.scoreValue = cfg.score;
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
    ctx.scale(this.facing, 1);
    const sp = getSprite('boss_super_phantom_shadow');
    if (sp) {
      if (this.hitFlash > 0) ctx.filter = 'brightness(3)';
      else ctx.filter = 'drop-shadow(0 0 12px #51cf66)';
      ctx.drawImage(sp, -46, -46, 92, 92);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = '#40c057';
      ctx.fillRect(-30, -34, 60, 68);
    }
    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// SUPER BOSS 4 (Poziom 20): GARGAMEL & KLAKIER — Eliksiry, gaz łzawiący & koty!
// =========================================================================
export class GargamelSuperBoss extends BossBase {
  constructor(x, y, arenaBounds, difficulty) {
    const cfg = BOSS_CONFIG.super_gargamel;
    super('super_gargamel', cfg, x, arenaBounds.floorY - cfg.height, arenaBounds, difficulty);
    this.bombDamage = cfg.bombDamage;
    this.shockwaveDamage = cfg.shockwaveDamage;
    this.maxMinions = cfg.maxMinions;
    this.aiState = 'idle';
    this.stateTimer = 0.8;
    this.cycleIndex = 0;
    this.summonCooldown = 4.8;
    this.onGround = true;
  }

  update(dt, playerOrPlayers, level, world) {
    this.animTime += dt * 7;
    if (!this._tickBossTimers(dt, world)) return;
    const player = this._pickPlayer(playerOrPlayers);
    if (!player) return;

    const pCenterX = player.x + player.w / 2;
    const myCenterX = this.x + this.w / 2;
    this.telegraphing = false;
    this.summonCooldown -= dt * this.paceMult;

    if (this.aiState === 'idle') {
      this.facing = pCenterX < myCenterX ? -1 : 1;
      this.stateTimer -= dt * this.paceMult;
      if (this.stateTimer <= 0) {
        this.cycleIndex++;
        const alive = world.enemies.filter((e) => e.isBossMinion).length;
        if (this.summonCooldown <= 0 && alive < this.maxMinions) {
          this.aiState = 'telegraph_summon';
          this.stateTimer = 0.55;
        } else if (this.cycleIndex % 2 === 1) {
          this.aiState = 'telegraph_potions';
          this.stateTimer = 0.52;
        } else {
          this.aiState = 'telegraph_leap';
          this.stateTimer = 0.55;
        }
      }
    } else if (this.aiState === 'telegraph_potions') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const count = this.phase === 2 ? 5 : 4;
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 110;
          const vx = Math.max(-360, Math.min(360, (pCenterX - myCenterX) * 0.8 + spread));
          world.enemyProjectiles.push(
            new BouncingHazardBall(myCenterX, this.y + 16, vx, -380 - (i % 2) * 60, {
              damage: this.bombDamage,
              splashRadius: 72,
              style: 'onion',
              bounces: 1,
              owner: this,
            })
          );
        }
        world.enemyProjectiles.push(new TearGasCloud(pCenterX, this.arena.floorY - 26, 8, 86, 3.2, true));
        audio.onionGas();
        this.aiState = 'idle';
        this.stateTimer = 0.8;
      }
    } else if (this.aiState === 'telegraph_leap') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'leap';
        this.onGround = false;
        this.vy = -590;
        this.vx = Math.max(-340, Math.min(340, (pCenterX - myCenterX) * 1.1));
        audio.bossJump();
      }
    } else if (this.aiState === 'leap') {
      this.vy = Math.min(MAX_FALL_SPEED + 130, this.vy + GRAVITY * 1.1 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this._clampToArena();
      if (this.y + this.h >= this.arena.floorY) {
        this.y = this.arena.floorY - this.h;
        this.vy = 0;
        this.vx = 0;
        this.onGround = true;
        world.addShake(0.4, 12);
        audio.bossSlam();
        world.enemyProjectiles.push(
          new Shockwave(this.x - 10, this.arena.floorY, -1, this.shockwaveDamage, 330 * this.paceMult),
          new Shockwave(this.x + this.w - 14, this.arena.floorY, 1, this.shockwaveDamage, 330 * this.paceMult)
        );
        this.aiState = 'idle';
        this.stateTimer = 0.75;
      }
    } else if (this.aiState === 'telegraph_summon') {
      this.telegraphing = true;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const sx = this.arena.minX + 64 + Math.random() * (this.arena.maxX - this.arena.minX - 150);
        world.enemies.push(
          new ObeseCatEnemy(sx, this.arena.floorY - 36, true),
          new OnionEnemy(sx + 24, this.arena.floorY - 32, true)
        );
        world.addFloatingText(myCenterX, this.y - 20, 'KLAKIER, ŁAP JE!', '#ff922b');
        audio.bossRoar();
        this.summonCooldown = 6.2;
        this.aiState = 'idle';
        this.stateTimer = 0.72;
      }
    }
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
    ctx.scale(this.facing, 1);
    const sp = getSprite('boss_super_gargamel');
    if (sp) {
      if (this.hitFlash > 0) ctx.filter = 'brightness(3)';
      else if (this.phase === 2) ctx.filter = 'saturate(1.6) drop-shadow(0 0 10px #cc5de8)';
      ctx.drawImage(sp, -46, -48, 92, 96);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = '#2b2d42';
      ctx.fillRect(-28, -36, 56, 76);
    }
    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// SUPER BOSS 5 (Poziom 25): KAPITAN CUTLER (Scooby-Doo Duch Nurka)
// =========================================================================
export class CaptainCutlerSuperBoss extends PirateRatBoss {
  constructor(x, y, arenaBounds, difficulty) {
    super(x, y, arenaBounds, difficulty);
    const cfg = BOSS_CONFIG.super_captain_cutler;
    this.type = 'super_captain_cutler';
    this.name = cfg.name;
    this.subtitle = cfg.subtitle;
    this.isSuperBoss = true;
    this.w = cfg.width;
    this.h = cfg.height;
    this.y = arenaBounds.floorY - cfg.height;
    this.maxHp = Math.round(cfg.hp * difficulty.bossHpMult);
    this.hp = this.maxHp;
    this.contactDamage = cfg.contactDamage;
    this.dashDamage = cfg.dashDamage;
    this.cannonDamage = cfg.cannonDamage;
    this.scoreValue = cfg.score;
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
    ctx.scale(this.facing, 1);
    const sp = getSprite('boss_super_captain_cutler');
    if (sp) {
      if (this.hitFlash > 0) ctx.filter = 'brightness(3)';
      else ctx.filter = 'drop-shadow(0 0 12px #38d9a9)';
      ctx.drawImage(sp, -48, -48, 96, 96);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = '#20c997';
      ctx.fillRect(-30, -38, 60, 80);
    }
    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// SUPER BOSS 6 (Poziom 30): ELMER & TOM — Kreskówkowi łowcy królików i kotów!
// =========================================================================
export class ElmerTomSuperBoss extends GargamelSuperBoss {
  constructor(x, y, arenaBounds, difficulty) {
    super(x, y, arenaBounds, difficulty);
    const cfg = BOSS_CONFIG.super_elmer_tom;
    this.type = 'super_elmer_tom';
    this.name = cfg.name;
    this.subtitle = cfg.subtitle;
    this.isSuperBoss = true;
    this.w = cfg.width;
    this.h = cfg.height;
    this.y = arenaBounds.floorY - cfg.height;
    this.maxHp = Math.round(cfg.hp * difficulty.bossHpMult);
    this.hp = this.maxHp;
    this.contactDamage = cfg.contactDamage;
    this.bombDamage = cfg.cannonDamage;
    this.shockwaveDamage = cfg.shockwaveDamage;
    this.scoreValue = cfg.score;
  }

  render(ctx) {
    if (this.dead) return;
    ctx.save();
    ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
    ctx.scale(this.facing, 1);
    const sp = getSprite('boss_super_elmer_tom');
    if (sp) {
      if (this.hitFlash > 0) ctx.filter = 'brightness(3)';
      else if (this.phase === 2) ctx.filter = 'saturate(1.6) drop-shadow(0 0 12px #ff922b)';
      ctx.drawImage(sp, -48, -48, 96, 96);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = '#e8590c';
      ctx.fillRect(-30, -38, 60, 78);
    }
    ctx.restore();
    this._drawTelegraphOverlay(ctx);
  }
}

// =========================================================================
// SUPER BOSS 7 (Poziom 35 — FINAŁ): KRÓL DONALD TRUMP — Złota Wieża Ultimate!
// =========================================================================
export class FinalTrumpSuperBoss extends DonaldTrumpBoss {
  constructor(x, y, arenaBounds, difficulty) {
    super(x, y, arenaBounds, difficulty);
    const cfg = BOSS_CONFIG.super_final_trump;
    this.type = 'super_final_trump';
    this.name = cfg.name;
    this.subtitle = cfg.subtitle;
    this.isSuperBoss = true;
    this.w = cfg.width;
    this.h = cfg.height;
    this.y = arenaBounds.floorY - cfg.height;
    this.maxHp = Math.round(cfg.hp * difficulty.bossHpMult);
    this.hp = this.maxHp;
    this.contactDamage = cfg.contactDamage;
    this.slamDamage = cfg.slamDamage;
    this.golfDamage = cfg.golfDamage;
    this.shockwaveDamage = cfg.shockwaveDamage;
    this.maxMinions = cfg.maxMinions;
    this.scoreValue = cfg.score;
  }
}
