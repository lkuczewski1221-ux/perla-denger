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
