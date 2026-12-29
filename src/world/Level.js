import { BOX_CONFIG, TILE_SIZE } from '../config.js';
import { audio } from '../audio.js';
import { getSprite } from '../assets.js';
import { createBoss } from '../bosses.js';
import {
  BlackRatAlly,
  CucumberEnemy,
  MiniBatEnemy,
  MouseEnemy,
  ObeseCatEnemy,
  OnionEnemy,
  SpiderEnemy,
} from '../entities/Enemy.js';
import { Pickup } from '../entities/Pickup.js';
import {
  CrumblingTile,
  LavaPool,
  MovingPlatform,
  RollingGiantCucumber,
  SpikeTrap,
  SpringPad,
} from './Trap.js';

const WEAPON_CHAR_MAP = {
  '2': 'revolver',
  '3': 'shotgun',
  '4': 'ak47',
  '5': 'minigun',
  '6': 'rpg',
  '7': 'flamethrower',
};

export class Level {
  constructor(mapData, difficulty) {
    this.mapData = mapData;
    this.difficulty = difficulty;
    this.rows = mapData.grid.length;
    this.cols = mapData.grid[0].length;
    this.pixelWidth = this.cols * TILE_SIZE;
    this.pixelHeight = this.rows * TILE_SIZE;

    this.tiles = [];
    this.crumblingTiles = [];
    this.spikes = [];
    this.boulders = [];
    this.springs = [];
    this.movingPlatforms = [];
    this.lavaPools = [];
    this.enemies = [];
    this.allies = [];
    this.pickups = [];
    this.boxes = [];
    this.transportBox = null;
    this.checkpoints = [];
    this.activeCheckpoint = null;
    this.spawn = { x: 3 * TILE_SIZE, y: 14 * TILE_SIZE };
    this.treasure = null;

    // Boss arena state
    this.bossArena = mapData.bossArena || null;
    this.arenaLocked = false;
    this.bossDefeated = false;
    this.boss = null;

    this._parseGrid();
    this._initBoulders();
    this._initMovingPlatforms();
    this._initBoss();
  }

  _parseGrid() {
    let healthPickupCounter = 0;

    for (let r = 0; r < this.rows; r++) {
      const row = [];
      const line = this.mapData.grid[r];
      for (let c = 0; c < this.cols; c++) {
        const ch = line[c] || '.';
        const wx = c * TILE_SIZE;
        const wy = r * TILE_SIZE;

        if (ch === '#' || ch === 'B' || ch === 'C') {
          row.push(ch === 'C' ? 'B' : ch);
        } else if (ch === 'X') {
          row.push('X');
          this.crumblingTiles.push(new CrumblingTile(c, r));
        } else {
          row.push('.');

          if (ch === 'P') {
            this.spawn = { x: wx + 3, y: wy + 1 };
          } else if (ch === 'K') {
            this.checkpoints.push({ x: wx, y: wy, active: false });
          } else if (ch === 'T') {
            this.treasure = new Pickup('T', wx, wy, this.mapData.treasureStyle);
            this.pickups.push(this.treasure);
          } else if (ch === '^') {
            this.spikes.push(new SpikeTrap(c, r));
          } else if (ch === 'J') {
            this.springs.push(new SpringPad(c, r));
          } else if (ch === 'L') {
            this.lavaPools.push(new LavaPool(c, r));
          } else if (ch === 'm') {
            this.enemies.push(new MouseEnemy(wx, wy));
          } else if (ch === 'g') {
            this.enemies.push(new CucumberEnemy(wx, wy));
          } else if (ch === 's') {
            this.enemies.push(new SpiderEnemy(wx, wy));
          } else if (ch === 'v') {
            this.enemies.push(new MiniBatEnemy(wx, wy));
          } else if (ch === 'o') {
            this.enemies.push(new ObeseCatEnemy(wx, wy));
          } else if (ch === 'O') {
            this.enemies.push(new OnionEnemy(wx, wy));
          } else if (ch === 'H') {
            this.boxes.push({
              x: wx - 8,
              y: wy + (TILE_SIZE - BOX_CONFIG.height),
              w: BOX_CONFIG.width,
              h: BOX_CONFIG.height,
              healRemaining: BOX_CONFIG.maxHealPerBox,
              healAccum: 0,
              occupant: null,
            });
          } else if (ch === 'b') {
            this.allies.push(new BlackRatAlly(wx, wy));
          } else if (ch === 'e') {
            if (this.difficulty.extraPickups) {
              this.pickups.push(new Pickup('f', wx, wy));
              this.pickups.push(new Pickup('a', wx + 22, wy));
            }
          } else if (ch === 'f' || ch === 'r') {
            healthPickupCounter++;
            if (!this.difficulty.reducedHealthPickups || healthPickupCounter % 2 === 1) {
              this.pickups.push(new Pickup(ch, wx, wy));
            }
          } else if (
            ch === 'n' ||
            ch === 'a' ||
            ch === 'k' ||
            ch === 'S' ||
            ch === 'W' ||
            ch === 'z' ||
            ch === 'u' ||
            ch === 'i'
          ) {
            this.pickups.push(new Pickup(ch, wx, wy));
          } else if (WEAPON_CHAR_MAP[ch]) {
            this.pickups.push(new Pickup('weapon', wx, wy, WEAPON_CHAR_MAP[ch]));
          }
        }
      }
      this.tiles.push(row);
    }
  }

  _initBoulders() {
    for (const b of this.mapData.boulders || []) {
      const spawnX = b.spawnCol * TILE_SIZE + TILE_SIZE / 2;
      const spawnY = (b.spawnRow + 1) * TILE_SIZE - 26;
      const tripwireX = b.tripwireCol * TILE_SIZE + TILE_SIZE / 2;
      const minY = b.minRow * TILE_SIZE;
      const maxY = (b.maxRow + 1) * TILE_SIZE;
      this.boulders.push(
        new RollingGiantCucumber(spawnX, spawnY, b.dir, tripwireX, minY, maxY)
      );
    }
  }

  _initMovingPlatforms() {
    for (const mp of this.mapData.movingPlatforms || []) {
      this.movingPlatforms.push(new MovingPlatform(mp));
    }
  }

  _initBoss() {
    if (!this.bossArena) return;
    const ba = this.bossArena;
    const bounds = {
      minX: ba.arenaLeftCol * TILE_SIZE,
      maxX: (ba.arenaRightCol + 1) * TILE_SIZE,
      ceilY: (ba.ceilRow + 1) * TILE_SIZE,
      floorY: ba.floorRow * TILE_SIZE,
    };
    this.boss = createBoss(
      ba.bossType,
      ba.bossSpawnCol * TILE_SIZE,
      bounds.floorY - 64,
      bounds,
      this.difficulty,
      this.mapData.bossHpScale || 1.0
    );
  }

  findNearbyBox(player) {
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    for (const box of this.boxes) {
      if (box.occupant && box.occupant !== player) continue;
      const bx = box.x + box.w / 2;
      const by = box.y + box.h / 2;
      if (Math.abs(px - bx) <= 36 && Math.abs(py - by) <= 30) {
        return box;
      }
    }
    return null;
  }

  spawnTransportBox(x, y) {
    const floorY = this.bossArena ? this.bossArena.floorRow * TILE_SIZE : y + TILE_SIZE;
    this.transportBox = {
      x: x - 34,
      y: floorY - 46,
      w: 68,
      h: 46,
      bob: 0,
    };
  }

  resetBoulders() {
    for (const b of this.boulders) b.reset();
  }

  lockArena(camera, world) {
    if (!this.bossArena || this.arenaLocked || this.bossDefeated) return;
    this.arenaLocked = true;
    const ba = this.bossArena;
    for (let r = ba.gateTopRow; r <= ba.gateBotRow; r++) {
      this.setTile(ba.gateCol, r, 'G');
    }
    audio.gateSlam();
    audio.playMusic(this.boss?.isSuperBoss ? 'superboss' : 'boss', 1.0);
    world.addShake(0.35, 10);
    if (this.boss) {
      this.boss.activate(world);
    }
    if (camera) {
      camera.setArenaLock({
        minX: (ba.gateCol - 3) * TILE_SIZE,
        maxX: this.pixelWidth,
        minY: Math.max(0, (ba.ceilRow - 2) * TILE_SIZE),
        maxY: this.pixelHeight,
      });
    }
  }

  unlockArena(camera) {
    if (!this.bossArena) return;
    this.arenaLocked = false;
    const ba = this.bossArena;
    for (let r = ba.gateTopRow; r <= ba.gateBotRow; r++) {
      if (this.getTile(ba.gateCol, r) === 'G') {
        this.setTile(ba.gateCol, r, '.');
      }
    }
    if (camera) camera.clearArenaLock();
  }

  resetBossArena(camera, world) {
    if (!this.bossArena || this.bossDefeated) return;
    this.unlockArena(camera);
    audio.playMusic(this.mapData.theme, 1.0);
    // Remove summoned boss minions
    const remaining = world.enemies.filter((e) => !e.isBossMinion);
    world.enemies = remaining;
    this.enemies = remaining;
    this._initBoss();
  }

  onBossDefeated(camera, world) {
    if (this.bossDefeated) return;
    this.bossDefeated = true;
    this.unlockArena(camera);
    audio.playMusic(this.mapData.theme, 1.04);
    // Clear remaining boss minions & enemy projectiles
    const remaining = world.enemies.filter((e) => !e.isBossMinion);
    world.enemies = remaining;
    this.enemies = remaining;
    world.enemyProjectiles = [];

    // Spawn Main Treasure in center of the Boss Arena!
    const ba = this.bossArena;
    const tx = ba.treasureSpawnCol * TILE_SIZE;
    const ty = ba.treasureSpawnRow * TILE_SIZE;
    this.treasure = new Pickup('T', tx, ty, this.mapData.treasureStyle);
    world.pickups.push(this.treasure);
    world.spawnParticles(tx + 16, ty + 16, '#f4b41b', 34, 210);
    world.addFloatingText(tx + 16, ty - 16, `POJAWIŁ SIĘ SKARB: ${this.mapData.treasureName.toUpperCase()}!`, '#f4b41b');
  }

  getTile(c, r) {
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return '#';
    return this.tiles[r][c];
  }

  setTile(c, r, val) {
    if (c >= 0 && c < this.cols && r >= 0 && r < this.rows) {
      this.tiles[r][c] = val;
    }
  }

  isSolidTile(c, r) {
    const t = this.getTile(c, r);
    return t === '#' || t === 'B' || t === 'C' || t === 'X' || t === 'G';
  }

  triggerCrumblingAt(c, r) {
    if (this.getTile(c, r) !== 'X') return;
    const tile = this.crumblingTiles.find((ct) => ct.c === c && ct.r === r);
    if (tile) tile.trigger();
  }

  destroyCrackedInRadius(cx, cy, radius, world) {
    let destroyed = 0;
    const minC = Math.max(1, Math.floor((cx - radius) / TILE_SIZE));
    const maxC = Math.min(this.cols - 2, Math.floor((cx + radius) / TILE_SIZE));
    const minR = Math.max(1, Math.floor((cy - radius) / TILE_SIZE));
    const maxR = Math.min(this.rows - 2, Math.floor((cy + radius) / TILE_SIZE));

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const t = this.tiles[r][c];
        if (t === 'B' || t === 'C') {
          const tx = c * TILE_SIZE + TILE_SIZE / 2;
          const ty = r * TILE_SIZE + TILE_SIZE / 2;
          if (Math.hypot(tx - cx, ty - cy) <= radius + 18) {
            this.tiles[r][c] = '.';
            destroyed++;
            world.spawnParticles(tx, ty, '#c9b39b', 16, 185);
            world.score += 100;
          }
        }
      }
    }
    return destroyed;
  }

  updateTraps(dt, player, world) {
    for (const ct of this.crumblingTiles) {
      ct.update(dt, this, world);
    }
    for (const mp of this.movingPlatforms) {
      mp.update(dt, player);
    }
    for (const spr of this.springs) {
      spr.update(dt, player, world);
    }
    for (const lava of this.lavaPools) {
      lava.update(dt, player, world);
    }
    for (const sp of this.spikes) {
      sp.update(dt, player, this.difficulty, world);
    }
    for (const b of this.boulders) {
      b.update(dt, player, this, world);
    }
  }

  renderBackground(ctx, camera, viewW, viewH, time) {
    const pal = this.mapData.palette;
    const grad = ctx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    const theme = this.mapData.theme;
    const px = camera.x * 0.22;
    const pxNear = camera.x * 0.42;

    if (theme === 'village') {
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.arc(840 - (px * 0.1) % 240, 82, 26, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 79 + 29) % (viewW + 80)) - ((px * 0.08) % 80);
        const sy = (i * 37 + 18) % 220;
        ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.4 * Math.sin(time * 2 + i)})`;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.fillStyle = '#201e2e';
      for (let i = -1; i < 7; i++) {
        const bx = i * 240 - (px % 240);
        ctx.fillRect(bx + 40, 320, 104, 260);
        ctx.beginPath();
        ctx.moveTo(bx + 28, 320);
        ctx.lineTo(bx + 92, 268);
        ctx.lineTo(bx + 156, 320);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(244, 180, 27, 0.35)';
        ctx.fillRect(bx + 80, 338, 24, 24);
        ctx.fillStyle = '#201e2e';
      }
      ctx.fillStyle = '#2c2228';
      for (let x = -32; x < viewW + 32; x += 28) {
        const fx = x - (pxNear % 28);
        ctx.fillRect(fx, 440, 6, 136);
      }
      ctx.fillRect(0, 462, viewW, 6);
      ctx.fillRect(0, 502, viewW, 6);
    } else if (theme === 'forest') {
      ctx.fillStyle = '#112921';
      for (let i = -1; i < 14; i++) {
        const tx = i * 96 - (px % 96);
        ctx.fillRect(tx + 40, 320, 14, 260);
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo(tx + 47, 190 + k * 52);
          ctx.lineTo(tx + 8 - k * 6, 275 + k * 52);
          ctx.lineTo(tx + 86 + k * 6, 275 + k * 52);
          ctx.closePath();
          ctx.fill();
        }
      }
      for (let i = 0; i < 24; i++) {
        const fx = (((i * 107 + Math.sin(time + i) * 32) % viewW) + viewW) % viewW;
        const fy = 80 + ((i * 61 + Math.cos(time * 1.3 + i) * 24) % 390);
        ctx.fillStyle = `rgba(180, 255, 160, ${0.25 + 0.45 * Math.sin(time * 4 + i)})`;
        ctx.fillRect(fx, fy, 3, 3);
      }
    } else if (theme === 'cave') {
      ctx.fillStyle = '#19142b';
      for (let i = -1; i < 16; i++) {
        const sx = i * 76 - (px % 76);
        const h = 55 + ((i * 31) % 75);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + 24, h);
        ctx.lineTo(sx + 48, 0);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 14; i++) {
        const cx = (((i * 137 - pxNear * 0.4) % viewW) + viewW) % viewW;
        const cy = 120 + ((i * 73) % 340);
        ctx.fillStyle = `rgba(59, 201, 219, ${0.22 + 0.16 * Math.sin(time * 3 + i)})`;
        ctx.fillRect(cx, cy, 5, 16);
        ctx.fillRect(cx + 6, cy + 5, 4, 11);
      }
      // Ambient fluttering cave bat silhouettes in background
      ctx.fillStyle = 'rgba(18, 12, 32, 0.7)';
      for (let i = 0; i < 6; i++) {
        const bx = (((i * 210 + time * 42) % (viewW + 60)) - 30);
        const by = 110 + i * 48 + Math.sin(time * 4 + i) * 14;
        const flap = Math.sin(time * 14 + i) * 4;
        ctx.fillRect(bx - 5, by + flap * 0.5, 4, 2);
        ctx.fillRect(bx - 1, by, 3, 3);
        ctx.fillRect(bx + 2, by + flap * 0.5, 4, 2);
      }
    } else if (theme === 'onion') {
      // Autumn onion farm silos & purple mist
      ctx.fillStyle = '#2d1829';
      for (let i = -1; i < 7; i++) {
        const sx = i * 210 - (px % 210);
        ctx.fillRect(sx + 40, 290, 74, 290);
        ctx.beginPath();
        ctx.arc(sx + 77, 290, 37, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(229, 153, 247, 0.25)';
        ctx.fillRect(sx + 66, 320, 22, 18);
        ctx.fillStyle = '#2d1829';
      }
      ctx.fillStyle = 'rgba(186, 104, 200, 0.08)';
      ctx.fillRect(0, viewH - 160, viewW, 160);
    } else if (theme === 'pirate') {
      // Stormy midnight harbor, ship masts & animated ocean waves
      ctx.fillStyle = '#0c2336';
      for (let i = -1; i < 8; i++) {
        const mx = i * 190 - (px % 190);
        ctx.fillRect(mx + 80, 120, 10, 380); // mast
        ctx.fillRect(mx + 30, 180, 110, 8);  // yardarm
        ctx.fillStyle = 'rgba(220, 230, 240, 0.08)';
        ctx.fillRect(mx + 36, 188, 98, 92);  // tattered sail silhouette
        ctx.fillStyle = '#0c2336';
      }
      // Rolling sea waves near bottom
      ctx.fillStyle = 'rgba(28, 126, 214, 0.2)';
      for (let x = 0; x < viewW; x += 48) {
        const wy = viewH - 65 + Math.sin(time * 3 + x * 0.04) * 8;
        ctx.fillRect(x, wy, 48, 80);
      }
    } else if (theme === 'tower') {
      // Golden luxury skyscraper skyline & chandeliers
      for (let i = -1; i < 14; i++) {
        const bx = i * 92 - (px % 92);
        const bh = 180 + ((Math.abs(i) * 53) % 160);
        ctx.fillStyle = '#241a14';
        ctx.fillRect(bx, viewH - bh, 82, bh);
        ctx.fillStyle = 'rgba(244, 180, 27, 0.24)';
        for (let wy = viewH - bh + 16; wy < viewH - 20; wy += 20) {
          for (let wx = bx + 10; wx < bx + 70; wx += 16) {
            ctx.fillRect(wx, wy, 8, 10);
          }
        }
      }
      // Hanging golden chandeliers along top
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 220 - (pxNear % 220)) + viewW) % viewW;
        ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
        ctx.fillRect(cx - 2, 0, 4, 34);
        ctx.fillRect(cx - 22, 34, 44, 6);
        ctx.fillStyle = 'rgba(255, 243, 191, 0.55)';
        ctx.fillRect(cx - 18, 28, 4, 6);
        ctx.fillRect(cx - 2, 26, 4, 8);
        ctx.fillRect(cx + 14, 28, 4, 6);
      }
    } else {
      const buildings = [150, 230, 170, 280, 195, 260, 165, 240, 210, 295, 180, 250];
      for (let i = -1; i < 15; i++) {
        const bx = i * 86 - (px % 86);
        const bh = buildings[Math.abs(i) % buildings.length];
        const by = viewH - bh;
        ctx.fillStyle = '#141a33';
        ctx.fillRect(bx, by, 78, bh);
        // Neon rooftop sign accent
        if (Math.abs(i) % 3 === 0) {
          ctx.fillStyle = 'rgba(247, 131, 172, 0.32)';
          ctx.fillRect(bx + 12, by - 8, 52, 6);
        }
        for (let wy = by + 12; wy < viewH - 20; wy += 18) {
          for (let wx = bx + 10; wx < bx + 66; wx += 14) {
            if ((wx + wy + i) % 3 !== 0) {
              ctx.fillStyle =
                (wx + i) % 5 === 0
                  ? 'rgba(56, 217, 169, 0.35)'
                  : 'rgba(255, 224, 102, 0.3)';
              ctx.fillRect(wx, wy, 7, 9);
            }
          }
        }
      }
    }
  }

  renderTiles(ctx, camera, viewW, viewH) {
    const pal = this.mapData.palette;
    const solidSprite = getSprite(`tile_${this.mapData.theme}`);
    const crackedSprite = getSprite(`cracked_${this.mapData.theme}`);
    const bedSprite = getSprite('checkpoint_bed');
    const minC = Math.max(0, Math.floor(camera.x / TILE_SIZE) - 1);
    const maxC = Math.min(this.cols - 1, Math.ceil((camera.x + viewW) / TILE_SIZE) + 1);
    const minR = Math.max(0, Math.floor(camera.y / TILE_SIZE) - 1);
    const maxR = Math.min(this.rows - 1, Math.ceil((camera.y + viewH) / TILE_SIZE) + 1);

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const t = this.tiles[r][c];
        if (t === '.') continue;
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;

        if (t === '#') {
          if (solidSprite) {
            ctx.drawImage(solidSprite, x, y, TILE_SIZE, TILE_SIZE);
            const openAbove = r > 0 && this.tiles[r - 1][c] === '.';
            if (openAbove) {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
              ctx.fillRect(x, y, TILE_SIZE, 3);
            }
          } else {
            ctx.fillStyle = pal.tileBase;
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

            const openAbove = r > 0 && this.tiles[r - 1][c] === '.';
            if (openAbove) {
              ctx.fillStyle = pal.tileTop;
              ctx.fillRect(x, y, TILE_SIZE, 6);
              ctx.fillStyle = pal.tileHighlight;
              ctx.fillRect(x + 2, y + 1, TILE_SIZE - 4, 2);
            } else {
              ctx.fillStyle = pal.tileTop;
              ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, 4);
              ctx.fillRect(x + 2, y + 16, TILE_SIZE / 2 - 3, 4);
              ctx.fillRect(x + TILE_SIZE / 2 + 1, y + 16, TILE_SIZE / 2 - 3, 4);
            }

            ctx.strokeStyle = pal.tileBorder;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
          }
        } else if (t === 'B' || t === 'C') {
          if (crackedSprite) {
            ctx.drawImage(crackedSprite, x, y, TILE_SIZE, TILE_SIZE);
          } else {
            ctx.fillStyle = pal.crackedBase;
            ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = 'rgba(255, 224, 102, 0.16)';
            ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, 5);
            ctx.strokeStyle = '#18141a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + 5, y + 3);
            ctx.lineTo(x + 15, y + 14);
            ctx.lineTo(x + 10, y + 28);
            ctx.moveTo(x + 15, y + 14);
            ctx.lineTo(x + 27, y + 19);
            ctx.moveTo(x + 21, y + 5);
            ctx.lineTo(x + 15, y + 14);
            ctx.stroke();
            ctx.lineWidth = 1;
            ctx.strokeStyle = '#2d2427';
            ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
          }
        } else if (t === 'X') {
          const ct = this.crumblingTiles.find((k) => k.c === c && k.r === r);
          const ox = ct && ct.state === 'shaking' ? (Math.random() - 0.5) * 5 : 0;
          const oy = ct && ct.state === 'shaking' ? (Math.random() - 0.5) * 3 : 0;
          ctx.fillStyle = pal.crumbleBase;
          ctx.fillRect(x + ox, y + oy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(x + ox, y + oy + TILE_SIZE - 6, TILE_SIZE, 6);
          ctx.fillStyle = '#4a3525';
          ctx.fillRect(x + ox + 5, y + oy + 8, 8, 2);
          ctx.fillRect(x + ox + 17, y + oy + 15, 9, 2);
          ctx.strokeStyle = '#2a1d15';
          ctx.strokeRect(x + ox + 0.5, y + oy + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
        } else if (t === 'G') {
          // Locked Boss Arena Iron Gate
          ctx.fillStyle = '#2b2d42';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#8d99ae';
          ctx.fillRect(x + 4, y, 5, TILE_SIZE);
          ctx.fillRect(x + 14, y, 5, TILE_SIZE);
          ctx.fillRect(x + 24, y, 5, TILE_SIZE);
          ctx.fillStyle = '#ff6b6b';
          ctx.fillRect(x + 2, y + 13, TILE_SIZE - 4, 6);
        }
      }
    }

    // Checkpoints (cat beds)
    for (const cp of this.checkpoints) {
      if (bedSprite) {
        ctx.save();
        if (!cp.active) ctx.filter = 'grayscale(0.75) brightness(0.75)';
        else ctx.filter = 'drop-shadow(0 0 6px #4dabf7)';
        ctx.drawImage(bedSprite, cp.x - 4, cp.y + 6, TILE_SIZE + 8, TILE_SIZE - 4);
        ctx.restore();
      } else {
        ctx.fillStyle = cp.active ? '#228be6' : '#495057';
        ctx.fillRect(cp.x + 2, cp.y + 18, TILE_SIZE - 4, 14);
        ctx.fillStyle = cp.active ? '#a5d8ff' : '#868e96';
        ctx.fillRect(cp.x + 6, cp.y + 20, TILE_SIZE - 12, 8);
      }
      ctx.fillStyle = '#dee2e6';
      ctx.fillRect(cp.x + TILE_SIZE - 6, cp.y + 2, 2, 18);
      ctx.fillStyle = cp.active ? '#38d9a9' : '#fa5252';
      ctx.fillRect(cp.x + TILE_SIZE - 4, cp.y + 3, 10, 7);
    }

    // Boss Arena entrance warning sign before entering
    if (this.bossArena && !this.arenaLocked && !this.bossDefeated) {
      const gx = this.bossArena.gateCol * TILE_SIZE;
      const gy = (this.bossArena.gateTopRow - 1) * TILE_SIZE;
      ctx.fillStyle = 'rgba(224, 49, 49, 0.85)';
      ctx.fillRect(gx - 22, gy + 4, 54, 16);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('BOSS ->', gx - 18, gy + 15);
    }

    // Protective Cardboard Boxes ('H' — real cutout assets/box.png)
    const boxSprite = getSprite('box');
    for (const box of this.boxes) {
      ctx.save();
      if (box.occupant) {
        ctx.filter = 'drop-shadow(0 0 6px #69db7c)';
      }
      if (boxSprite) {
        ctx.drawImage(boxSprite, box.x, box.y, box.w, box.h);
      } else {
        ctx.fillStyle = '#b08968';
        ctx.fillRect(box.x, box.y, box.w, box.h);
        ctx.strokeStyle = '#5c4028';
        ctx.strokeRect(box.x, box.y, box.w, box.h);
      }
      ctx.restore();

      // Peeking glowing eyes when a player is hiding inside!
      if (box.occupant) {
        ctx.fillStyle = '#111';
        ctx.fillRect(box.x + 14, box.y + 8, 20, 6);
        ctx.fillStyle = box.occupant.characterId === 'welma' ? '#ff8787' : '#69db7c';
        ctx.fillRect(box.x + 18, box.y + 9, 4, 4);
        ctx.fillRect(box.x + 27, box.y + 9, 4, 4);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('S/↓ SCHOWAJ', box.x + box.w / 2, box.y - 3);
        ctx.textAlign = 'left';
      }

      // Remaining healing bar
      if (box.healRemaining > 0 && box.healRemaining < BOX_CONFIG.maxHealPerBox) {
        const ratio = box.healRemaining / BOX_CONFIG.maxHealPerBox;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(box.x + 6, box.y - 10, box.w - 12, 4);
        ctx.fillStyle = '#69db7c';
        ctx.fillRect(box.x + 7, box.y - 9, (box.w - 14) * ratio, 2);
      }
    }

    // Transport Box ("PERŁA EXPRESS") spawned after collecting Treasure!
    if (this.transportBox) {
      const tb = this.transportBox;
      const bounce = Math.sin(performance.now() * 0.008) * 3;
      ctx.save();
      ctx.fillStyle = 'rgba(244, 180, 27, 0.32)';
      ctx.beginPath();
      ctx.ellipse(tb.x + tb.w / 2, tb.y + tb.h / 2 + bounce, 46, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      if (boxSprite) {
        ctx.drawImage(boxSprite, tb.x, tb.y + bounce, tb.w, tb.h);
      } else {
        ctx.fillStyle = '#c9935b';
        ctx.fillRect(tb.x, tb.y + bounce, tb.w, tb.h);
      }
      ctx.fillStyle = '#181825';
      ctx.fillRect(tb.x - 10, tb.y - 22 + bounce, tb.w + 20, 16);
      ctx.strokeStyle = '#ffd43b';
      ctx.strokeRect(tb.x - 10, tb.y - 22 + bounce, tb.w + 20, 16);
      ctx.fillStyle = '#ffd43b';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PERŁA EXPRESS! WEJDŹ ↓', tb.x + tb.w / 2, tb.y - 11 + bounce);
      ctx.textAlign = 'left';
      ctx.restore();
    }

    // Lava Pools, Moving Platforms, Trampolines, Spikes & Giant Rolling Cucumbers
    for (const lava of this.lavaPools) {
      lava.render(ctx);
    }
    for (const mp of this.movingPlatforms) {
      mp.render(ctx);
    }
    for (const spr of this.springs) {
      spr.render(ctx);
    }
    for (const sp of this.spikes) {
      sp.render(ctx, this.difficulty);
    }
    for (const b of this.boulders) {
      b.render(ctx, this.difficulty);
    }
  }
}
