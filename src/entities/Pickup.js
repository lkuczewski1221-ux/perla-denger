import {
  CATNIP_CONFIG,
  GARLIC_CONFIG,
  INVINCIBILITY_SNACK_CONFIG,
  PICKUP_CONFIG,
  POWERS_CONFIG,
  TILE_SIZE,
  WEAPONS_CONFIG,
} from '../config.js';
import { audio } from '../audio.js';
import { getSprite } from '../assets.js';

function rollSnackReward() {
  const table = POWERS_CONFIG.snackTable;
  const total = table.reduce((sum, item) => sum + item.weight, 0);
  let r = Math.random() * total;
  for (const item of table) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return table[0];
}

export class Pickup {
  constructor(type, x, y, extra = 'yarn') {
    this.type = type; // 'f' | 'r' | 'n' | 'a' | 'k' | 'S' | 'W' | 'z' | 'T' | 'weapon'
    this.extra = extra;
    this.w = type === 'T' ? 28 : type === 'weapon' ? 28 : 22;
    this.h = type === 'T' ? 28 : type === 'weapon' ? 22 : 22;
    this.x = x + (TILE_SIZE - this.w) / 2;
    this.y = y + (TILE_SIZE - this.h) / 2;
    this.bob = Math.random() * Math.PI * 2;
    this.collected = false;
  }

  update(dt) {
    this.bob += dt * 4.2;
  }

  applyTo(player, world) {
    if (this.collected) return false;
    this.collected = true;
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;

    switch (this.type) {
      case 'f':
        player.hp = Math.min(player.maxHp, player.hp + PICKUP_CONFIG.catFoodHp);
        world.score += PICKUP_CONFIG.pickupScore;
        world.addFloatingText(cx, cy - 8, `+${PICKUP_CONFIG.catFoodHp} HP`, '#69db7c');
        world.spawnParticles(cx, cy, '#ff922b', 10, 120);
        audio.pickup();
        break;
      case 'r':
        player.hp = Math.min(player.maxHp, player.hp + PICKUP_CONFIG.fishHp);
        world.score += PICKUP_CONFIG.pickupScore;
        world.addFloatingText(cx, cy - 8, `+${PICKUP_CONFIG.fishHp} HP`, '#74c0fc');
        world.spawnParticles(cx, cy, '#74c0fc', 10, 120);
        audio.pickup();
        break;
      case 'n':
        player.catnipTimer = CATNIP_CONFIG.duration;
        world.score += 100;
        world.addFloatingText(cx, cy - 8, 'KOCIMIĘTKA!', '#38d9a9');
        world.spawnParticles(cx, cy, '#38d9a9', 18, 165);
        audio.catnip();
        break;
      case 'a':
        player.inventory.refillAllProportional();
        world.score += PICKUP_CONFIG.pickupScore;
        world.addFloatingText(cx, cy - 8, '+AMUNICJA', '#ffd43b');
        world.spawnParticles(cx, cy, '#ffd43b', 12, 130);
        audio.pickup();
        break;
      case 'k':
        player.bombs = Math.min(player.maxBombs, player.bombs + PICKUP_CONFIG.kittenBasket);
        world.score += PICKUP_CONFIG.pickupScore;
        world.addFloatingText(cx, cy - 8, `+${PICKUP_CONFIG.kittenBasket} KOTY-BOMBY`, '#f783ac');
        world.spawnParticles(cx, cy, '#f783ac', 12, 130);
        audio.pickup();
        break;
      case 'S': // Defense Shield
        player.activateShield();
        world.score += 120;
        world.addFloatingText(cx, cy - 12, 'TARCZA OBRONNA (-50% DMG)!', '#74c0fc');
        world.spawnParticles(cx, cy, '#74c0fc', 20, 170);
        audio.shieldClang();
        break;
      case 'W': // Wings (flight for whole level)
        player.activateWings();
        world.score += 150;
        world.addFloatingText(cx, cy - 12, 'SKRZYDŁA! (TRZYMAJ SPACJĘ/W)', '#ffe066');
        world.spawnParticles(cx, cy, '#ffe066', 22, 185);
        audio.catnip();
        break;
      case 'z': { // Snack (Random Bonus!)
        const reward = rollSnackReward();
        world.score += 80;
        audio.snackRoll();
        world.spawnParticles(cx, cy, '#ffd43b', 16, 155);
        if (reward.id === 'catnip') {
          player.catnipTimer = CATNIP_CONFIG.duration;
          world.addFloatingText(cx, cy - 12, reward.label, '#38d9a9');
        } else if (reward.id === 'shield') {
          player.activateShield();
          world.addFloatingText(cx, cy - 12, reward.label, '#74c0fc');
        } else if (reward.id === 'wings') {
          player.activateWings();
          world.addFloatingText(cx, cy - 12, reward.label, '#ffe066');
        } else if (reward.id === 'heal') {
          player.hp = Math.min(player.maxHp, player.hp + (reward.heal || 25));
          world.addFloatingText(cx, cy - 12, reward.label, '#69db7c');
        } else if (reward.id === 'ammo') {
          const detail = player.inventory.refillRandomUnlocked();
          world.addFloatingText(cx, cy - 12, `SMAKOŁYK: ${detail}!`, '#ffd43b');
        } else if (reward.id === 'garlic') {
          player.garlicAmmo += reward.garlic || 8;
          world.addFloatingText(cx, cy - 12, reward.label, '#e5dbff');
        } else if (reward.id === 'bomb') {
          player.bombs = Math.min(player.maxBombs, player.bombs + (reward.bombs || 1));
          world.addFloatingText(cx, cy - 12, reward.label, '#f783ac');
        }
        break;
      }
      case 'u': // Garlic Ammo (rare)
        player.garlicAmmo += GARLIC_CONFIG.pickupAmount;
        world.score += PICKUP_CONFIG.pickupScore + 25;
        world.addFloatingText(cx, cy - 12, `+${GARLIC_CONFIG.pickupAmount} CZOSNEK (3× NIETOPERZE)!`, '#e5dbff');
        world.spawnParticles(cx, cy, '#d0bfff', 16, 150);
        audio.pickup();
        break;
      case 'i': // Invincibility Snack (6s golden shield on E / U)
        player.invincibilitySnacks += 1;
        world.score += 100;
        world.addFloatingText(cx, cy - 12, `+1 SNAK NIEŚMIERTELNOŚCI (${INVINCIBILITY_SNACK_CONFIG.duration}s)!`, '#ffe066');
        world.spawnParticles(cx, cy, '#ffd43b', 18, 165);
        audio.catnip();
        break;
      case 'weapon': {
        const res = player.inventory.unlockOrRefill(this.extra);
        world.score += 150;
        const label = res.newlyUnlocked
          ? `NOWA BROŃ: ${res.name.toUpperCase()}!`
          : `+AMMO: ${res.name.toUpperCase()}`;
        world.addFloatingText(cx, cy - 12, label, '#ff922b');
        world.spawnParticles(cx, cy, '#ff922b', 20, 175);
        audio.weaponUnlock();
        break;
      }
      case 'T':
        world.score += PICKUP_CONFIG.treasureScore;
        world.spawnParticles(cx, cy, '#f4b41b', 32, 240);
        return true;
    }
    return false;
  }

  render(ctx, time) {
    if (this.collected) return;
    const py = this.y + Math.sin(this.bob) * 3;
    const x = this.x;

    if (this.type === 'T') {
      this._renderTreasure(ctx, x, py, time);
      return;
    }

    if (this.type === 'weapon') {
      this._renderWeaponCrate(ctx, x, py, time);
      return;
    }

    switch (this.type) {
      case 'f': {
        const sp = getSprite('pickup_catfood');
        if (sp) {
          ctx.drawImage(sp, x - 3, py - 3, 28, 28);
          break;
        }
        ctx.fillStyle = '#c92a2a';
        ctx.fillRect(x + 3, py + 2, 16, 18);
        ctx.fillStyle = '#ff922b';
        ctx.fillRect(x + 4, py + 3, 14, 15);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + 6, py + 7, 10, 7);
        break;
      }
      case 'r': {
        const sp = getSprite('pickup_fish');
        if (sp) {
          ctx.drawImage(sp, x - 3, py - 2, 28, 26);
          break;
        }
        ctx.fillStyle = '#339af0';
        ctx.fillRect(x + 2, py + 7, 14, 8);
        ctx.fillStyle = '#a5d8ff';
        ctx.fillRect(x + 4, py + 8, 10, 4);
        ctx.fillStyle = '#1c7ed6';
        ctx.fillRect(x + 15, py + 5, 5, 12);
        break;
      }
      case 'n': {
        ctx.fillStyle = 'rgba(56, 217, 169, 0.28)';
        ctx.beginPath();
        ctx.arc(x + 11, py + 10, 14 + Math.sin(time * 7) * 2, 0, Math.PI * 2);
        ctx.fill();
        const sp = getSprite('pickup_catnip');
        if (sp) {
          ctx.drawImage(sp, x - 4, py - 4, 30, 30);
          break;
        }
        ctx.fillStyle = '#9c6644';
        ctx.fillRect(x + 5, py + 12, 12, 9);
        ctx.fillStyle = '#20c997';
        ctx.fillRect(x + 4, py + 4, 14, 8);
        break;
      }
      case 'a':
        ctx.fillStyle = '#6c4928';
        ctx.fillRect(x + 2, py + 4, 18, 15);
        ctx.fillStyle = '#d08c4a';
        ctx.fillRect(x + 4, py + 6, 14, 11);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(x + 6, py + 9, 4, 4);
        ctx.fillRect(x + 12, py + 9, 4, 4);
        ctx.fillRect(x + 9, py + 7, 4, 4);
        break;
      case 'k':
        ctx.fillStyle = '#b07246';
        ctx.fillRect(x + 2, py + 9, 18, 11);
        ctx.fillStyle = '#d99b66';
        ctx.fillRect(x + 3, py + 10, 16, 4);
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(x + 4, py + 4, 6, 6);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(x + 12, py + 4, 6, 6);
        break;
      case 'S': {
        ctx.fillStyle = 'rgba(77, 171, 247, 0.28)';
        ctx.beginPath();
        ctx.arc(x + 11, py + 11, 15 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.fill();
        const sp = getSprite('pickup_shield');
        if (sp) {
          ctx.drawImage(sp, x - 3, py - 3, 28, 28);
          break;
        }
        ctx.fillStyle = '#339af0';
        ctx.fillRect(x + 3, py + 2, 16, 14);
        ctx.fillRect(x + 6, py + 16, 10, 4);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(x + 6, py + 5, 10, 8);
        break;
      }
      case 'W': {
        ctx.fillStyle = 'rgba(255, 224, 102, 0.28)';
        ctx.beginPath();
        ctx.arc(x + 11, py + 11, 15 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.fill();
        const sp = getSprite('pickup_wings');
        if (sp) {
          ctx.drawImage(sp, x - 5, py - 3, 32, 28);
          break;
        }
        ctx.fillStyle = '#fff9db';
        ctx.fillRect(x, py + 4, 9, 11);
        ctx.fillRect(x + 13, py + 4, 9, 11);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(x + 8, py + 8, 6, 6);
        break;
      }
      case 'z': {
        ctx.fillStyle = 'rgba(255, 169, 77, 0.24)';
        ctx.beginPath();
        ctx.arc(x + 11, py + 11, 13 + Math.sin(time * 7) * 2, 0, Math.PI * 2);
        ctx.fill();
        const sp = getSprite('pickup_snack');
        if (sp) {
          ctx.drawImage(sp, x - 3, py - 3, 28, 28);
          break;
        }
        ctx.fillStyle = '#e64980';
        ctx.fillRect(x + 3, py + 3, 16, 16);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(x + 6, py + 6, 10, 10);
        ctx.fillStyle = '#111';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('?', x + 8, py + 15);
        break;
      }
      case 'u': { // Garlic bulb pickup
        ctx.fillStyle = 'rgba(208, 191, 255, 0.34)';
        ctx.beginPath();
        ctx.arc(x + 11, py + 11, 14 + Math.sin(time * 7) * 2, 0, Math.PI * 2);
        ctx.fill();
        const sp = getSprite('pickup_garlic');
        if (sp) {
          ctx.drawImage(sp, x - 4, py - 4, 30, 30);
          break;
        }
        ctx.fillStyle = '#f8f0fc';
        ctx.beginPath();
        ctx.arc(x + 11, py + 13, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d0bfff';
        ctx.fillRect(x + 9, py + 2, 4, 6);
        ctx.strokeStyle = '#9775fa';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x + 11, py + 13, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#7950f2';
        ctx.fillRect(x + 10, py + 8, 2, 10);
        break;
      }
      case 'i': { // Golden Invincibility Snack
        ctx.fillStyle = 'rgba(255, 212, 59, 0.36)';
        ctx.beginPath();
        ctx.arc(x + 11, py + 11, 15 + Math.sin(time * 8) * 2.5, 0, Math.PI * 2);
        ctx.fill();
        const sp = getSprite('pickup_invinc_snack');
        if (sp) {
          ctx.drawImage(sp, x - 4, py - 4, 30, 30);
          break;
        }
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath();
        ctx.moveTo(x + 11, py + 2);
        ctx.lineTo(x + 14, py + 8);
        ctx.lineTo(x + 20, py + 9);
        ctx.lineTo(x + 15, py + 14);
        ctx.lineTo(x + 17, py + 20);
        ctx.lineTo(x + 11, py + 16);
        ctx.lineTo(x + 5, py + 20);
        ctx.lineTo(x + 7, py + 14);
        ctx.lineTo(x + 2, py + 9);
        ctx.lineTo(x + 8, py + 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff9db';
        ctx.fillRect(x + 9, py + 9, 4, 4);
        break;
      }
    }
  }

  _renderWeaponCrate(ctx, x, py, time) {
    const wCfg = WEAPONS_CONFIG.find((w) => w.id === this.extra) || WEAPONS_CONFIG[0];
    const cx = x + this.w / 2;
    const cy = py + this.h / 2;

    ctx.save();
    ctx.fillStyle = wCfg.secret ? 'rgba(255, 123, 0, 0.34)' : 'rgba(116, 192, 252, 0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, 17 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b263b';
    ctx.fillRect(x, py + 2, this.w, this.h - 2);
    ctx.strokeStyle = wCfg.color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, py + 2.5, this.w - 1, this.h - 3);

    ctx.fillStyle = wCfg.color;
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(wCfg.shortName, cx, py + 15);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  _renderTreasure(ctx, x, py, time) {
    const cx = x + this.w / 2;
    const cy = py + this.h / 2;
    const glowR = 20 + Math.sin(time * 5.5) * 3;

    ctx.save();
    ctx.fillStyle = 'rgba(244, 180, 27, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();

    const tSprite = getSprite(`treasure_${this.extra}`);
    if (tSprite) {
      ctx.drawImage(tSprite, cx - 18, cy - 18, 36, 36);
    } else {
      ctx.fillStyle = '#f4b41b';
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(cx - 4, cy - 5, 6, 5);
    }

    const sparkX = cx + Math.cos(time * 3.2) * 15;
    const sparkY = cy + Math.sin(time * 4.1) * 12;
    ctx.fillStyle = '#fff9db';
    ctx.fillRect(sparkX - 1, sparkY - 3, 2, 6);
    ctx.fillRect(sparkX - 3, sparkY - 1, 6, 2);
    ctx.restore();
  }
}
