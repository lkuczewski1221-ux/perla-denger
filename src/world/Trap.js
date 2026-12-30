import { TILE_SIZE, TRAP_CONFIG } from '../config.js';
import { audio } from '../audio.js';
import { getSprite } from '../assets.js';

export class SpikeTrap {
  constructor(c, r) {
    this.c = c;
    this.r = r;
    this.x = c * TILE_SIZE;
    this.y = r * TILE_SIZE;
    this.state = 'hidden'; // 'hidden' | 'armed' | 'active'
    this.timer = 0;
  }

  get triggerBox() {
    return {
      x: this.x + 4,
      y: this.y + 12,
      w: TILE_SIZE - 8,
      h: TILE_SIZE - 12,
    };
  }

  update(dt, playerOrPlayers, difficulty, world) {
    const players = Array.isArray(playerOrPlayers) ? playerOrPlayers : [playerOrPlayers];
    const overlapping = players.filter((p) => p && !p.isDead && rectsOverlap(p, this.triggerBox));
    const overlaps = overlapping.length > 0;

    if (this.state === 'hidden') {
      if (overlaps) {
        this.state = 'armed';
        this.timer = TRAP_CONFIG.spikes.baseDelay * difficulty.trapDelayMult;
      }
    } else if (this.state === 'armed') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'active';
        this.timer = TRAP_CONFIG.spikes.activeDuration;
        audio.spikeSnap();
      }
    } else if (this.state === 'active') {
      for (const p of overlapping) {
        world.damagePlayer(TRAP_CONFIG.spikes.damage, false, p);
      }
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'hidden';
      }
    }
  }

  render(ctx, difficulty) {
    const x = this.x;
    const y = this.y;

    if (this.state === 'hidden') {
      if (difficulty.trapHintAlpha > 0) {
        ctx.fillStyle = `rgba(255, 115, 115, ${0.38 * difficulty.trapHintAlpha})`;
        ctx.fillRect(x + 4, y + TILE_SIZE - 4, TILE_SIZE - 8, 4);
        ctx.fillStyle = `rgba(255, 224, 102, ${0.45 * difficulty.trapHintAlpha})`;
        ctx.fillRect(x + 8, y + TILE_SIZE - 3, 4, 2);
        ctx.fillRect(x + 20, y + TILE_SIZE - 3, 4, 2);
      }
    } else if (this.state === 'armed') {
      // Recessed pressure plate glowing amber before snapping up
      ctx.fillStyle = '#ff922b';
      ctx.fillRect(x + 3, y + TILE_SIZE - 6, TILE_SIZE - 6, 6);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(x + 6, y + TILE_SIZE - 8, 4, 3);
      ctx.fillRect(x + 14, y + TILE_SIZE - 8, 4, 3);
      ctx.fillRect(x + 22, y + TILE_SIZE - 8, 4, 3);
    } else if (this.state === 'active') {
      // Base plate
      ctx.fillStyle = '#495057';
      ctx.fillRect(x + 2, y + TILE_SIZE - 4, TILE_SIZE - 4, 4);
      // Three razor spikes
      for (let i = 0; i < 3; i++) {
        const sx = x + 3 + i * 9;
        ctx.fillStyle = '#ced4da';
        ctx.beginPath();
        ctx.moveTo(sx, y + TILE_SIZE - 4);
        ctx.lineTo(sx + 4.5, y + 7);
        ctx.lineTo(sx + 9, y + TILE_SIZE - 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + 3.5, y + 10, 2, 12);
      }
    }
  }
}

export class CrumblingTile {
  constructor(c, r) {
    this.c = c;
    this.r = r;
    this.state = 'idle'; // 'idle' | 'shaking' | 'gone'
    this.timer = 0;
  }

  trigger() {
    if (this.state === 'idle') {
      this.state = 'shaking';
      this.timer = TRAP_CONFIG.crumbling.shakeDuration;
    }
  }

  update(dt, level, world) {
    if (this.state === 'shaking') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'gone';
        this.timer = TRAP_CONFIG.crumbling.respawnDuration;
        level.setTile(this.c, this.r, '.');
        world.spawnParticles(
          this.c * TILE_SIZE + TILE_SIZE / 2,
          this.r * TILE_SIZE + TILE_SIZE / 2,
          '#9c7a5b',
          10,
          120
        );
        audio.crumble();
      }
    } else if (this.state === 'gone') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'idle';
        level.setTile(this.c, this.r, 'X');
      }
    }
  }
}

export class RollingGiantCucumber {
  constructor(spawnX, spawnY, dir, tripwireX, tripwireMinY, tripwireMaxY) {
    this.startX = spawnX;
    this.startY = spawnY;
    this.x = spawnX;
    this.y = spawnY;
    this.dir = dir; // 1 = rolls right, -1 = rolls left
    this.radius = TRAP_CONFIG.giantCucumber.radius;
    this.speed = TRAP_CONFIG.giantCucumber.speed;
    this.damage = TRAP_CONFIG.giantCucumber.damage;

    this.tripwireX = tripwireX;
    this.tripwireMinY = tripwireMinY;
    this.tripwireMaxY = tripwireMaxY;

    this.state = 'waiting'; // 'waiting' | 'rolling' | 'smashed'
    this.angle = 0;
    this.dustTimer = 0;
  }

  reset() {
    this.x = this.startX;
    this.y = this.startY;
    this.state = 'waiting';
    this.angle = 0;
    this.dustTimer = 0;
  }

  update(dt, playerOrPlayers, level, world) {
    const players = Array.isArray(playerOrPlayers) ? playerOrPlayers : [playerOrPlayers];
    const alivePlayers = players.filter((p) => p && !p.isDead);

    if (this.state === 'waiting') {
      for (const player of alivePlayers) {
        const py = player.y + player.h / 2;
        const px = player.x + player.w / 2;
        const crossed = Math.abs(px - this.tripwireX) <= 18;
        if (crossed && py >= this.tripwireMinY && py <= this.tripwireMaxY) {
          this.state = 'rolling';
          world.addShake(0.45);
          world.addFloatingText(this.x, this.y - 36, 'OGÓREK! UCIEKAJ (SHIFT)!', '#ff6b6b');
          audio.boulderRumble();
          break;
        }
      }
      return;
    }

    if (this.state !== 'rolling') return;

    this.x += this.dir * this.speed * dt;
    this.angle += this.dir * (this.speed / this.radius) * dt;

    // Gentle camera rumble while rolling near any player
    for (const player of alivePlayers) {
      if (Math.abs(this.x - player.x) < 420) {
        world.addShake(0.06);
        break;
      }
    }

    // Dust trail
    this.dustTimer -= dt;
    if (this.dustTimer <= 0) {
      this.dustTimer = 0.06;
      world.spawnParticles(this.x - this.dir * 12, this.y + this.radius - 4, '#69db7c', 2, 75);
    }

    // Check wall collision in front
    const frontX = this.x + this.dir * (this.radius - 2);
    const frontC = Math.floor(frontX / TILE_SIZE);
    const midR = Math.floor(this.y / TILE_SIZE);
    if (level.isSolidTile(frontC, midR)) {
      this.state = 'smashed';
      world.addShake(0.4);
      world.spawnParticles(this.x, this.y, '#40c057', 28, 220);
      world.spawnParticles(this.x, this.y, '#b2f2bb', 14, 150);
      audio.explosion();
      return;
    }

    // Check player hit (circle vs AABB) for all living players
    for (const player of alivePlayers) {
      const closestX = Math.max(player.x, Math.min(this.x, player.x + player.w));
      const closestY = Math.max(player.y, Math.min(this.y, player.y + player.h));
      const dist = Math.hypot(this.x - closestX, this.y - closestY);
      if (dist < this.radius - 3) {
        if (world.damagePlayer(this.damage, false, player)) {
          player.vy = -260;
          player.vx = this.dir * 320;
        }
      }
    }

    // Squash any enemies in its path
    for (let i = world.enemies.length - 1; i >= 0; i--) {
      const en = world.enemies[i];
      const edist = Math.hypot(en.x + en.w / 2 - this.x, en.y + en.h / 2 - this.y);
      if (edist < this.radius + 10) {
        world.spawnParticles(en.x + en.w / 2, en.y + en.h / 2, '#51cf66', 12, 160);
        world.enemies.splice(i, 1);
      }
    }
  }

  render(ctx, difficulty) {
    if (this.state === 'smashed') return;

    // Subtle tripwire hint on Easy only
    if (this.state === 'waiting' && difficulty.trapHintAlpha >= 0.9) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 107, 107, 0.3)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(this.tripwireX, this.tripwireMinY);
      ctx.lineTo(this.tripwireX, this.tripwireMaxY);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const r = this.radius;
    const sprite = getSprite('giant_cucumber_boulder');
    if (sprite) {
      ctx.drawImage(sprite, -r - 2, -r - 2, (r + 2) * 2, (r + 2) * 2);
      ctx.restore();
      return;
    }

    // Outer dark green rim
    ctx.fillStyle = '#1b5e20';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright green body
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.fill();

    // Cucumber seed-ring / ridges
    ctx.fillStyle = '#69db7c';
    ctx.beginPath();
    ctx.arc(0, 0, r - 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b2f2bb';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.fillRect(Math.cos(a) * 8 - 2, Math.sin(a) * 8 - 2, 4, 4);
    }

    // Perimeter cucumber bumps
    ctx.fillStyle = '#145218';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.fillRect(Math.cos(a) * (r - 2) - 3, Math.sin(a) * (r - 2) - 3, 6, 6);
    }

    // Menacing eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(-10, -8, 7, 6);
    ctx.fillRect(3, -8, 7, 6);
    ctx.fillStyle = '#e03131';
    ctx.fillRect(-7, -6, 3, 3);
    ctx.fillRect(6, -6, 3, 3);

    ctx.restore();
  }
}

export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

// =========================================================================
// SPRING PAD / TRAMPOLINE ('J') — Launches Perła & Welma sky-high!
// =========================================================================
export class SpringPad {
  constructor(c, r) {
    this.c = c;
    this.r = r;
    this.x = c * TILE_SIZE + 2;
    this.y = r * TILE_SIZE + 14;
    this.w = TILE_SIZE - 4;
    this.h = 18;
    this.bounceAnim = 0;
  }

  update(dt, playerOrPlayers, world) {
    if (this.bounceAnim > 0) this.bounceAnim = Math.max(0, this.bounceAnim - dt);
    const players = Array.isArray(playerOrPlayers) ? playerOrPlayers : [playerOrPlayers];
    for (const p of players) {
      if (!p || p.isDead || p.isHiddenInBox) continue;
      if (p.vy >= -40 && rectsOverlap(p, this)) {
        p.vy = -650;
        p.onGround = false;
        p.airJumpsLeft = p.maxAirJumps || 0;
        p.squashX = 0.78;
        p.squashY = 1.26;
        this.bounceAnim = 0.35;
        audio.springBoing();
        if (world) {
          world.spawnParticles(this.x + this.w / 2, this.y, '#ffd43b', 12, 160);
          world.addFloatingText(this.x + this.w / 2, this.y - 12, 'BOING!', '#ffe066');
          world.unlockAchievement?.('trampoline_ace');
        }
      }
    }
  }

  render(ctx) {
    const stretch = this.bounceAnim > 0 ? Math.sin((this.bounceAnim / 0.35) * Math.PI) * 9 : 0;
    const topY = this.y - stretch;

    // Metal base
    ctx.fillStyle = '#495057';
    ctx.fillRect(this.x + 2, this.y + 13, this.w - 4, 5);

    // Zig-zag coil spring
    ctx.strokeStyle = '#ced4da';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(this.x + 7, this.y + 13);
    ctx.lineTo(this.x + this.w - 7, topY + 9);
    ctx.lineTo(this.x + 7, topY + 6);
    ctx.lineTo(this.x + this.w - 7, topY + 4);
    ctx.stroke();

    // Red & gold bouncy pad top
    ctx.fillStyle = '#e03131';
    ctx.fillRect(this.x, topY, this.w, 6);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(this.x + 4, topY + 1, this.w - 8, 2);
  }
}

// =========================================================================
// MOVING PLATFORM — Oscillates smoothly and carries standing players!
// =========================================================================
export class MovingPlatform {
  constructor({ startCol, startRow, endCol, endRow, widthTiles = 3, speed = 1.4, phase = 0 }) {
    this.startX = startCol * TILE_SIZE;
    this.startY = startRow * TILE_SIZE;
    this.endX = endCol * TILE_SIZE;
    this.endY = endRow * TILE_SIZE;
    this.w = widthTiles * TILE_SIZE;
    this.h = 14;
    this.speed = speed;
    this.phase = phase;
    this.x = this.startX;
    this.y = this.startY;
    this.dx = 0;
    this.dy = 0;
  }

  update(dt, playerOrPlayers) {
    const prevX = this.x;
    const prevY = this.y;
    this.phase += dt * this.speed;
    const t = 0.5 - 0.5 * Math.cos(this.phase);
    this.x = this.startX + (this.endX - this.startX) * t;
    this.y = this.startY + (this.endY - this.startY) * t;
    this.dx = this.x - prevX;
    this.dy = this.y - prevY;

    const players = Array.isArray(playerOrPlayers) ? playerOrPlayers : [playerOrPlayers];
    for (const p of players) {
      if (!p || p.isDead || p.isHiddenInBox) continue;
      const pBottom = p.y + p.h;
      const horizOverlap = p.x + p.w - 3 > this.x && p.x + 3 < this.x + this.w;
      const wasAbove = pBottom - p.vy * dt <= prevY + 10;
      if (horizOverlap && p.vy >= 0 && wasAbove && pBottom >= this.y - 2 && pBottom <= this.y + 18) {
        p.y = this.y - p.h;
        p.x += this.dx;
        p.vy = 0;
        p.onGround = true;
        p.coyoteTimer = 0.085;
        p.airJumpsLeft = p.maxAirJumps || 0;
      }
    }
  }

  render(ctx) {
    ctx.save();
    // Subtle track guide line
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.2)';
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.startX + this.w / 2, this.startY + this.h / 2);
    ctx.lineTo(this.endX + this.w / 2, this.endY + this.h / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Retro riveted girder platform
    ctx.fillStyle = '#3b4a6b';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(this.x, this.y, this.w, 3);
    ctx.fillStyle = '#1d2436';
    ctx.fillRect(this.x, this.y + this.h - 3, this.w, 3);
    for (let rx = this.x + 8; rx < this.x + this.w - 6; rx += 16) {
      ctx.fillStyle = '#a5d8ff';
      ctx.fillRect(rx, this.y + 6, 4, 3);
    }
    ctx.strokeStyle = '#101420';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.w - 1, this.h - 1);
    ctx.restore();
  }
}

// =========================================================================
// LAVA POOL ('L') — Mario-style recessed lava trough in the floor!
// =========================================================================
export class LavaPool {
  constructor(c, r) {
    this.c = c;
    this.r = r;
    this.x = c * TILE_SIZE;
    this.y = r * TILE_SIZE + 5;
    this.w = TILE_SIZE;
    this.h = TILE_SIZE - 5;
    this.time = Math.random() * 6;
  }

  update(dt, playerOrPlayers, world) {
    this.time += dt * 4.5;
    const players = Array.isArray(playerOrPlayers) ? playerOrPlayers : [playerOrPlayers];
    for (const p of players) {
      if (!p || p.isDead || p.isHiddenInBox) continue;
      if (rectsOverlap(p, this)) {
        if (p.hasInvincibility) {
          // Golden star invincibility lets you bounce harmlessly across lava!
          p.vy = -420;
          p.y = Math.min(p.y, this.y - p.h);
          if (world) world.spawnParticles(p.x + p.w / 2, this.y, '#ffe066', 6, 120);
        } else if (world && world.onPlayerTouchLava) {
          world.onPlayerTouchLava(p, p.x + p.w / 2, this.y);
        }
      }
    }
  }

  render(ctx) {
    const x = this.x;
    const topY = this.r * TILE_SIZE;
    const y = this.y;
    const wave = Math.sin(this.time + this.c * 0.9) * 2;

    // Dark recessed pit interior shadow above liquid surface
    ctx.fillStyle = '#1b0b0c';
    ctx.fillRect(x, topY, this.w, 6);

    // Deep glowing magma filling the recessed trough
    ctx.fillStyle = '#b5171e';
    ctx.fillRect(x, y, this.w, this.h);
    ctx.fillStyle = '#f76707';
    ctx.fillRect(x, y + wave * 0.4, this.w, 10);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(x, y + wave * 0.4, this.w, 3);

    // Warm glow shining upward out of the sunken lava pit
    ctx.fillStyle = 'rgba(255, 146, 43, 0.22)';
    ctx.fillRect(x, topY - 8, this.w, 13);

    // Animated rising lava bubble
    const bPhase = (this.time * 0.65 + this.c * 0.37) % 1;
    const bx = x + 8 + ((this.c * 13) % 16);
    const by = y + 5 - bPhase * 10;
    const br = bPhase < 0.7 ? 2.2 + bPhase * 2 : 1.4;
    ctx.fillStyle = '#fff3bf';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
}

// =========================================================================
// CHEERFUL GHOST ANIMATION (Wesoły Duszek Kota Perły i Królika Welmy!)
// =========================================================================
const CAT_GHOST_QUIPS = [
  'Oj, cieplutko! 😸',
  'Miau! Lawa łaskocze!',
  'Hop do chmurek! ✨',
];
const RABBIT_GHOST_QUIPS = [
  'Kic, kic, do nieba! 🐇',
  'Gorące marchewki! 🥕',
  'Ale ciepły skok! ✨',
];

export class CheerfulGhost {
  constructor(characterId, x, y) {
    this.characterId = characterId === 'welma' ? 'welma' : 'perla';
    this.x = x;
    this.y = y - 10;
    this.baseX = x;
    this.time = 0;
    this.life = 2.4;
    this.maxLife = 2.4;
    const list = this.characterId === 'welma' ? RABBIT_GHOST_QUIPS : CAT_GHOST_QUIPS;
    this.quip = list[Math.floor(Math.random() * list.length)];
  }

  update(dt) {
    this.time += dt;
    this.life -= dt;
    this.y -= 58 * dt;
    this.x = this.baseX + Math.sin(this.time * 5.2) * 18;
    return this.life <= 0;
  }

  render(ctx) {
    const alpha = Math.min(0.95, Math.max(0, (this.life / this.maxLife) * 1.45));
    const isRabbit = this.characterId === 'welma';
    const x = this.x;
    const y = this.y;
    const wave = Math.sin(this.time * 10);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    // Soft cheerful glowing aura
    ctx.fillStyle = isRabbit ? 'rgba(255, 222, 235, 0.34)' : 'rgba(208, 235, 255, 0.34)';
    ctx.beginPath();
    ctx.arc(0, 0, 26 + wave * 2, 0, Math.PI * 2);
    ctx.fill();

    // Tilted spinning golden halo above ears!
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, isRabbit ? -33 : -26, 12, 4, wave * 0.12, 0, Math.PI * 2);
    ctx.stroke();

    // Ears (long joyful bunny ears vs pointed cat ears!)
    ctx.fillStyle = isRabbit ? '#fff0f6' : '#f1f9ff';
    ctx.strokeStyle = isRabbit ? '#faa2c1' : '#74c0fc';
    ctx.lineWidth = 1.5;
    if (isRabbit) {
      // Left & right long bunny ears
      ctx.beginPath();
      ctx.ellipse(-7, -21, 4.5, 11, -0.22 + wave * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(7, -21, 4.5, 11, 0.22 - wave * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Inner pink ears
      ctx.fillStyle = '#ffdeeb';
      ctx.beginPath();
      ctx.ellipse(-7, -21, 2, 7, -0.22 + wave * 0.08, 0, Math.PI * 2);
      ctx.ellipse(7, -21, 2, 7, 0.22 - wave * 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Pointed cat ears
      ctx.beginPath();
      ctx.moveTo(-13, -10);
      ctx.lineTo(-10, -23);
      ctx.lineTo(-2, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(13, -10);
      ctx.lineTo(10, -23);
      ctx.lineTo(2, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Round wispy cartoon ghost body with scalloped waving hem
    ctx.fillStyle = isRabbit ? '#fff5f8' : '#f4fbff';
    ctx.beginPath();
    ctx.arc(0, -4, 15, Math.PI, 0);
    ctx.lineTo(15, 12);
    ctx.quadraticCurveTo(10, 18 + wave * 2, 5, 12);
    ctx.quadraticCurveTo(0, 19 - wave * 2, -5, 12);
    ctx.quadraticCurveTo(-10, 18 + wave * 2, -15, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Waving little cheerful paws!
    ctx.fillStyle = isRabbit ? '#fff0f6' : '#e7f5ff';
    ctx.beginPath();
    ctx.arc(-16, 1 + wave * 3, 4, 0, Math.PI * 2);
    ctx.arc(16, 1 - wave * 3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Happy smiling ^ ^ eyes!
    ctx.strokeStyle = '#2b2d42';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-5.5, -5, 3.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.5, -5, 3.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    // Rosy cheeks + happy smile (and cat whiskers / bunny nose!)
    ctx.fillStyle = '#ffa8a8';
    ctx.beginPath();
    ctx.arc(-9.5, -1, 2.4, 0, Math.PI * 2);
    ctx.arc(9.5, -1, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f06595';
    ctx.fillRect(-1.5, -3, 3, 2);

    ctx.strokeStyle = '#2b2d42';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    if (!isRabbit) {
      // Cute cat whiskers
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-12, -2); ctx.lineTo(-18, -4);
      ctx.moveTo(-12, 1);  ctx.lineTo(-18, 2);
      ctx.moveTo(12, -2);  ctx.lineTo(18, -4);
      ctx.moveTo(12, 1);   ctx.lineTo(18, 2);
      ctx.stroke();
    }

    // Playful comic speech bubble above ghost!
    ctx.font = 'bold 10px monospace';
    const textW = ctx.measureText(this.quip).width + 14;
    const bx = -textW / 2;
    const by = isRabbit ? -60 : -52;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fillRect(bx, by, textW, 18);
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, textW, 18);
    ctx.fillStyle = '#1b1e2e';
    ctx.textAlign = 'center';
    ctx.fillText(this.quip, 0, by + 13);
    ctx.textAlign = 'left';

    ctx.restore();
  }
}
