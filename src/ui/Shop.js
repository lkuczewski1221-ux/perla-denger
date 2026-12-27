// Squirrel Shop UI ("Sklep Wiewiórki") — Between Levels & From World Map
import { SHOP_CATALOG, VIEWPORT } from '../config.js';
import { audio } from '../audio.js';
import { getSprite } from '../assets.js';

const SQUIRREL_QUIPS = [
  '„Hej Perła! Świeży czosnek prosto na Draculę!”',
  '„Za 1 Skarb oddam Ci 3 Super Kocie Granaty!”',
  '„Ulepszenie RPG namierza wrogów samo — polecam!”',
  '„Welma pytała o marchewki, ale mam Snaki Nieśmiertelności!”',
  '„Żadnych zwrotów, kociaku — tylko najlepszy orzechowy towar!”',
];

export class SquirrelShopUI {
  constructor() {
    this.time = 0;
    this.quipIdx = 0;
    this.quipTimer = 0;
    this.feedbackText = '';
    this.feedbackColor = '#69db7c';
    this.feedbackTimer = 0;
    this.hitRegions = [];
  }

  open() {
    this.quipIdx = Math.floor(Math.random() * SQUIRREL_QUIPS.length);
    this.quipTimer = 4.5;
    this.feedbackText = '';
    this.feedbackTimer = 0;
  }

  update(dt) {
    this.time += dt;
    this.quipTimer -= dt;
    if (this.quipTimer <= 0) {
      this.quipTimer = 4.5;
      this.quipIdx = (this.quipIdx + 1) % SQUIRREL_QUIPS.length;
    }
    if (this.feedbackTimer > 0) this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
  }

  setFeedback(text, color = '#69db7c') {
    this.feedbackText = text;
    this.feedbackColor = color;
    this.feedbackTimer = 2.4;
  }

  handleClick(x, y) {
    for (const r of this.hitRegions) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return r;
      }
    }
    return null;
  }

  render(ctx, state) {
    // state: { score, treasures, upgrades, garlicAmmo, invincibilitySnacks, superGrenades, hasNextLevel }
    const W = VIEWPORT.width;
    const H = VIEWPORT.height;
    this.hitRegions = [];

    // Warm cozy wooden tree-shop background
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1e1624');
    grad.addColorStop(1, '#36231a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Top Header
    ctx.fillStyle = 'rgba(15, 11, 20, 0.9)';
    ctx.fillRect(0, 0, W, 62);
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('🐿️ SKLEP WIEWIÓRKI KRYSKI', 22, 38);

    // Currency Badges
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`PKT: ${state.score}   |   💎 SKARBY: ${state.treasures}`, W - 24, 38);
    ctx.textAlign = 'left';

    // Left Panel: Animated Pixel-Art Squirrel Merchant behind Wooden Counter
    this._renderSquirrelPanel(ctx, 20, 76, 250, 412, state);

    // Right Panel: 2-Column Item Grid (all 10 items from SHOP_CATALOG)
    const startX = 288;
    const startY = 76;
    const cardW = 352;
    const cardH = 74;
    const gapX = 14;
    const gapY = 10;

    for (let i = 0; i < SHOP_CATALOG.length; i++) {
      const item = SHOP_CATALOG[i];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = startX + col * (cardW + gapX);
      const cy = startY + row * (cardH + gapY);

      const owned = !item.repeatable && item.upgradeKey && !!state.upgrades[item.upgradeKey];
      const canAfford =
        !owned &&
        (item.currency === 'treasures' ? state.treasures >= item.cost : state.score >= item.cost);

      ctx.fillStyle = owned
        ? 'rgba(43, 138, 62, 0.25)'
        : canAfford
          ? 'rgba(30, 39, 64, 0.94)'
          : 'rgba(20, 22, 32, 0.78)';
      ctx.fillRect(cx, cy, cardW, cardH);

      ctx.strokeStyle = owned ? '#51cf66' : canAfford ? '#ffd43b' : '#495057';
      ctx.lineWidth = canAfford ? 2 : 1.2;
      ctx.strokeRect(cx, cy, cardW, cardH);

      // Item Name
      ctx.fillStyle = owned ? '#8ce99a' : canAfford ? '#ffffff' : '#868e96';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(item.name, cx + 10, cy + 21);

      // Description
      ctx.fillStyle = '#ced4da';
      ctx.font = '10px monospace';
      ctx.fillText(item.desc.slice(0, 50), cx + 10, cy + 39);

      // Price / Status Pill
      const priceText = owned
        ? '✓ KUPIONO'
        : item.currency === 'treasures'
          ? `💎 ${item.cost} SKARB`
          : `💰 ${item.cost} PKT`;
      ctx.fillStyle = owned ? '#2b8a3e' : canAfford ? '#d9480f' : '#343a40';
      ctx.fillRect(cx + 10, cy + 48, 124, 20);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(priceText, cx + 72, cy + 62);
      ctx.textAlign = 'left';

      if (!owned) {
        this.hitRegions.push({ x: cx, y: cy, w: cardW, h: cardH, action: 'buy', itemId: item.id });
      }
    }

    // Bottom Action Bar
    ctx.fillStyle = 'rgba(15, 11, 20, 0.92)';
    ctx.fillRect(0, H - 68, W, 68);

    if (this.feedbackTimer > 0) {
      ctx.fillStyle = this.feedbackColor;
      ctx.font = 'bold 14px monospace';
      ctx.fillText(this.feedbackText, 24, H - 30);
    } else {
      ctx.fillStyle = '#adb5bd';
      ctx.font = '12px monospace';
      ctx.fillText('Kliknij dowolny przedmiot, aby kupić dla całej drużyny (P1 & P2)!', 24, H - 30);
    }

    // Action Buttons bottom-right
    const btnMap = { x: W - 390, y: H - 52, w: 175, h: 36 };
    ctx.fillStyle = '#1c7ed6';
    ctx.fillRect(btnMap.x, btnMap.y, btnMap.w, btnMap.h);
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(btnMap.x, btnMap.y, btnMap.w, btnMap.h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🗺️ MAPA ŚWIATA', btnMap.x + btnMap.w / 2, btnMap.y + 23);
    this.hitRegions.push({ ...btnMap, action: 'world_map' });

    const btnNext = { x: W - 200, y: H - 52, w: 180, h: 36 };
    ctx.fillStyle = '#2b8a3e';
    ctx.fillRect(btnNext.x, btnNext.y, btnNext.w, btnNext.h);
    ctx.strokeStyle = '#ffd43b';
    ctx.strokeRect(btnNext.x, btnNext.y, btnNext.w, btnNext.h);
    ctx.fillStyle = '#fff';
    ctx.fillText(state.hasNextLevel ? '▶ KOLEJNY POZIOM' : '▶ WRÓĆ DO GRY', btnNext.x + btnNext.w / 2, btnNext.y + 23);
    ctx.textAlign = 'left';
    this.hitRegions.push({ ...btnNext, action: 'continue' });
  }

  _renderSquirrelPanel(ctx, x, y, w, h, state) {
    ctx.fillStyle = 'rgba(26, 19, 32, 0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#d08c4a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Speech Bubble
    ctx.fillStyle = '#fff9db';
    ctx.fillRect(x + 12, y + 14, w - 24, 62);
    ctx.strokeStyle = '#d9480f';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 12, y + 14, w - 24, 62);
    ctx.fillStyle = '#1a1a2e';
    ctx.font = 'bold 11px monospace';
    const quip = SQUIRREL_QUIPS[this.quipIdx];
    const mid = Math.ceil(quip.length / 2);
    const splitAt = quip.indexOf(' ', mid - 4);
    if (splitAt > 0) {
      ctx.fillText(quip.slice(0, splitAt), x + 18, y + 36);
      ctx.fillText(quip.slice(splitAt + 1), x + 18, y + 54);
    } else {
      ctx.fillText(quip, x + 18, y + 44);
    }

    // 16-bit Amiga Squirrel Shopkeeper sprite (with gentle bobbing + procedural fallback)
    const bob = Math.sin(this.time * 4.5) * 3.5;
    const sx = x + w / 2;
    const sy = y + 165 + bob;
    const sqSprite = getSprite('npc_squirrel');

    if (sqSprite) {
      ctx.drawImage(sqSprite, x + 28, y + 88 + bob, 194, 194);
    } else {
      // Fallback procedural squirrel behind wooden counter
      const tailWag = Math.sin(this.time * 6) * 8;
      ctx.fillStyle = '#c2541a';
      ctx.beginPath();
      ctx.ellipse(sx - 44, sy + 4 + tailWag * 0.4, 26, 42, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e87d35';
      ctx.beginPath();
      ctx.ellipse(sx - 40, sy - 4 + tailWag * 0.4, 14, 24, -0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#d96b27';
      ctx.fillRect(sx - 24, sy - 10, 48, 56);
      ctx.fillStyle = '#ffe8cc';
      ctx.fillRect(sx - 14, sy + 6, 28, 36);

      ctx.fillStyle = '#e87d35';
      ctx.fillRect(sx - 26, sy - 50, 52, 44);
      ctx.fillRect(sx - 24, sy - 66, 14, 18);
      ctx.fillRect(sx + 10, sy - 66, 14, 18);
      ctx.fillStyle = '#faa2c1';
      ctx.fillRect(sx - 20, sy - 61, 6, 10);
      ctx.fillRect(sx + 14, sy - 61, 6, 10);

      const blinking = Math.sin(this.time * 1.4) > 0.94;
      ctx.fillStyle = '#111';
      if (blinking) {
        ctx.fillRect(sx - 14, sy - 32, 10, 3);
        ctx.fillRect(sx + 4, sy - 32, 10, 3);
      } else {
        ctx.fillRect(sx - 14, sy - 36, 9, 10);
        ctx.fillRect(sx + 5, sy - 36, 9, 10);
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx - 12, sy - 34, 3, 3);
        ctx.fillRect(sx + 7, sy - 34, 3, 3);
      }
      ctx.fillStyle = '#2b2d42';
      ctx.fillRect(sx - 4, sy - 23, 8, 5);
      ctx.fillStyle = '#fff';
      ctx.fillRect(sx - 4, sy - 16, 4, 6);
      ctx.fillRect(sx + 1, sy - 16, 4, 6);

      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(x + 10, y + 216, w - 20, 22);
      ctx.fillStyle = '#5c3a1d';
      ctx.fillRect(x + 14, y + 238, w - 28, 54);
      ctx.fillStyle = '#ffd43b';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ORZECHOWE OKAZJE', x + w / 2, y + 268);
      ctx.textAlign = 'left';
    }

    // Current Team Bag Summary
    ctx.fillStyle = '#e5dbff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('TWÓJ PLECAK DRUŻYNY:', x + 16, y + 320);
    ctx.fillStyle = '#f8f9fa';
    ctx.font = '12px monospace';
    ctx.fillText(`🧄 Czosnek: ${state.garlicAmmo}`, x + 18, y + 344);
    ctx.fillText(`⭐ Snaki Nieśmiert.: ${state.invincibilitySnacks}`, x + 18, y + 366);
    ctx.fillText(`💣 Super Granaty: ${state.superGrenades}`, x + 18, y + 388);
  }
}

export function playShopSfx(ok) {
  if (ok) audio.shopBuy();
  else audio.shopError();
}
