// Squirrel Shop UI ("Sklep Wiewiórki") — 3 Tabs: Zaopatrzenie, Drzewko Postaci (6), Ulepszenia Broni (7x3)
import { HERO_SKILL_TREE, SHOP_SUPPLIES, VIEWPORT, WEAPON_UPGRADE_TREE } from '../config.js';
import { audio } from '../audio.js';
import { getSprite } from '../assets.js';

const SQUIRREL_QUIPS = [
  '„Hej Perła! Sprawdź nowe Drzewko Postaci!”',
  '„Każda z 7 broni ma teraz 3 poziomy ulepszeń!”',
  '„Za 1 Skarb oddam Ci 3 Super Kocie Granaty!”',
  '„Magnes na Znajdźki i +75 Max HP robią robotę!”',
  '„Świeży czosnek w promocji — tylko 180 PKT!”',
];

function hasUpgrade(upgrades, key, legacyKey = null) {
  if (!upgrades) return false;
  return !!(upgrades[key] || (legacyKey && upgrades[legacyKey]));
}

export class SquirrelShopUI {
  constructor() {
    this.time = 0;
    this.activeTab = 'supplies'; // 'supplies' | 'hero' | 'weapons'
    this.quipIdx = 0;
    this.quipTimer = 0;
    this.feedbackText = '';
    this.feedbackColor = '#69db7c';
    this.feedbackTimer = 0;
    this.hitRegions = [];
  }

  open(defaultTab = null) {
    if (defaultTab) this.activeTab = defaultTab;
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
    this.feedbackTimer = 2.6;
  }

  handleClick(x, y) {
    for (const r of this.hitRegions) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        if (r.action === 'tab') {
          this.activeTab = r.tab;
          audio.weaponSwitch();
          return { action: 'tab', tab: r.tab };
        }
        return r;
      }
    }
    return null;
  }

  render(ctx, state) {
    const W = VIEWPORT.width;
    const H = VIEWPORT.height;
    this.hitRegions = [];

    // Cozy wooden tree-shop background
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1e1624');
    grad.addColorStop(1, '#36231a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Top Header
    ctx.fillStyle = 'rgba(15, 11, 20, 0.92)';
    ctx.fillRect(0, 0, W, 60);
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 21px monospace';
    ctx.fillText('🐿️ SKLEP WIEWIÓRKI KRYSKI', 20, 38);

    // Currencies
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`💰 PKT: ${state.score}   |   💎 SKARBY: ${state.treasures}`, W - 22, 38);
    ctx.textAlign = 'left';

    // Left Panel: Squirrel Shopkeeper + Team Stats
    this._renderSquirrelPanel(ctx, 18, 72, 244, 424, state);

    // Right Panel: 3 Category Tabs
    const tabDefs = [
      { id: 'supplies', label: '🛒 ZAOPATRZENIE', color: '#ff922b' },
      { id: 'hero', label: '🌳 DRZEWKO POSTACI (6)', color: '#51cf66' },
      { id: 'weapons', label: '🔫 ULEPSZENIA BRONI (7×3)', color: '#74c0fc' },
    ];
    const rx = 276;
    const rw = 730;
    const tabGap = 10;
    const tabW = Math.floor((rw - tabGap * 2) / 3);
    for (let i = 0; i < tabDefs.length; i++) {
      const td = tabDefs[i];
      const tx = rx + i * (tabW + tabGap);
      const ty = 72;
      const th = 34;
      const active = this.activeTab === td.id;

      ctx.fillStyle = active ? td.color : 'rgba(22, 28, 46, 0.92)';
      ctx.fillRect(tx, ty, tabW, th);
      ctx.strokeStyle = active ? '#ffffff' : td.color;
      ctx.lineWidth = active ? 2 : 1.2;
      ctx.strokeRect(tx, ty, tabW, th);

      ctx.fillStyle = active ? '#111' : '#f8f9fa';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(td.label, tx + tabW / 2, ty + 21);
      ctx.textAlign = 'left';
      this.hitRegions.push({ x: tx, y: ty, w: tabW, h: th, action: 'tab', tab: td.id });
    }

    // Active Tab Content Area (y = 114 .. 496)
    if (this.activeTab === 'supplies') {
      this._renderSuppliesTab(ctx, rx, 118, rw, state);
    } else if (this.activeTab === 'hero') {
      this._renderHeroTreeTab(ctx, rx, 118, rw, state);
    } else {
      this._renderWeaponsTab(ctx, rx, 114, rw, state);
    }

    // Bottom Action Bar
    ctx.fillStyle = 'rgba(15, 11, 20, 0.94)';
    ctx.fillRect(0, H - 64, W, 64);

    if (this.feedbackTimer > 0) {
      ctx.fillStyle = this.feedbackColor;
      ctx.font = 'bold 13px monospace';
      ctx.fillText(this.feedbackText, 22, H - 28);
    } else {
      ctx.fillStyle = '#adb5bd';
      ctx.font = '12px monospace';
      ctx.fillText('Ulepszenia działają na stałe dla Perły (P1) i Królika Welmy (P2)!', 22, H - 28);
    }

    const btnMap = { x: W - 386, y: H - 50, w: 172, h: 36 };
    ctx.fillStyle = '#1c7ed6';
    ctx.fillRect(btnMap.x, btnMap.y, btnMap.w, btnMap.h);
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(btnMap.x, btnMap.y, btnMap.w, btnMap.h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🗺️ MAPA ŚWIATA', btnMap.x + btnMap.w / 2, btnMap.y + 23);
    this.hitRegions.push({ ...btnMap, action: 'world_map' });

    const btnNext = { x: W - 198, y: H - 50, w: 180, h: 36 };
    ctx.fillStyle = '#2b8a3e';
    ctx.fillRect(btnNext.x, btnNext.y, btnNext.w, btnNext.h);
    ctx.strokeStyle = '#ffd43b';
    ctx.strokeRect(btnNext.x, btnNext.y, btnNext.w, btnNext.h);
    ctx.fillStyle = '#fff';
    ctx.fillText(state.hasNextLevel ? '▶ KOLEJNY POZIOM' : '▶ WRÓĆ DO GRY', btnNext.x + btnNext.w / 2, btnNext.y + 23);
    ctx.textAlign = 'left';
    this.hitRegions.push({ ...btnNext, action: 'continue' });
  }

  _renderSuppliesTab(ctx, x, y, w, state) {
    const cardW = Math.floor((w - 14) / 2);
    const cardH = 104;
    const gapX = 14;
    const gapY = 14;

    for (let i = 0; i < SHOP_SUPPLIES.length; i++) {
      const item = SHOP_SUPPLIES[i];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = x + col * (cardW + gapX);
      const cy = y + row * (cardH + gapY);

      const canAfford =
        item.currency === 'treasures' ? state.treasures >= item.cost : state.score >= item.cost;

      ctx.fillStyle = canAfford ? 'rgba(30, 39, 64, 0.94)' : 'rgba(20, 22, 32, 0.78)';
      ctx.fillRect(cx, cy, cardW, cardH);
      ctx.strokeStyle = canAfford ? '#ffd43b' : '#495057';
      ctx.lineWidth = canAfford ? 2 : 1.2;
      ctx.strokeRect(cx, cy, cardW, cardH);

      ctx.fillStyle = canAfford ? '#ffffff' : '#868e96';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(item.name, cx + 12, cy + 26);

      ctx.fillStyle = '#ced4da';
      ctx.font = '11px monospace';
      ctx.fillText(item.desc.slice(0, 48), cx + 12, cy + 50);

      const priceText = item.currency === 'treasures' ? `💎 ${item.cost} SKARB` : `💰 ${item.cost} PKT`;
      ctx.fillStyle = canAfford ? '#d9480f' : '#343a40';
      ctx.fillRect(cx + 12, cy + 68, 136, 24);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(priceText, cx + 80, cy + 84);
      ctx.textAlign = 'left';

      this.hitRegions.push({ x: cx, y: cy, w: cardW, h: cardH, action: 'buy', itemId: item.id });
    }
  }

  _renderHeroTreeTab(ctx, x, y, w, state) {
    const upg = state.upgrades || {};
    const nodeW = 330;
    const nodeH = 104;
    const gapX = 68;
    const gapY = 18;

    const getPos = (node) => ({
      nx: x + node.col * (nodeW + gapX),
      ny: y + node.row * (nodeH + gapY),
    });

    // Draw prerequisite connector lines + arrows FIRST
    for (const node of HERO_SKILL_TREE) {
      if (!node.requires || node.requires.length === 0) continue;
      const to = getPos(node);
      for (const reqId of node.requires) {
        const parent = HERO_SKILL_TREE.find((n) => n.id === reqId);
        if (!parent) continue;
        const from = getPos(parent);
        const parentOwned = hasUpgrade(upg, parent.upgradeKey);
        const x1 = from.nx + nodeW;
        const y1 = from.ny + nodeH / 2;
        const x2 = to.nx;
        const y2 = to.ny + nodeH / 2;

        ctx.save();
        ctx.strokeStyle = parentOwned ? '#51cf66' : '#495057';
        ctx.lineWidth = parentOwned ? 4 : 2.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2 - 8, y2);
        ctx.stroke();

        // Arrowhead
        ctx.fillStyle = parentOwned ? '#51cf66' : '#495057';
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - 12, y2 - 7);
        ctx.lineTo(x2 - 12, y2 + 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Draw all 6 Skill Tree Cards
    for (const node of HERO_SKILL_TREE) {
      const { nx, ny } = getPos(node);
      const owned = hasUpgrade(upg, node.upgradeKey);
      const prereqsMet = (node.requires || []).every((r) => hasUpgrade(upg, r));
      const canAfford = !owned && prereqsMet && state.score >= node.cost;

      ctx.fillStyle = owned
        ? 'rgba(43, 138, 62, 0.34)'
        : !prereqsMet
          ? 'rgba(18, 20, 30, 0.72)'
          : canAfford
            ? 'rgba(30, 44, 68, 0.96)'
            : 'rgba(22, 26, 40, 0.85)';
      ctx.fillRect(nx, ny, nodeW, nodeH);
      ctx.strokeStyle = owned ? '#51cf66' : canAfford ? '#ffd43b' : '#495057';
      ctx.lineWidth = owned || canAfford ? 2 : 1.2;
      ctx.strokeRect(nx, ny, nodeW, nodeH);

      ctx.font = '26px sans-serif';
      ctx.fillText(node.icon, nx + 12, ny + 42);

      ctx.fillStyle = owned ? '#8ce99a' : prereqsMet ? '#ffffff' : '#868e96';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(node.name, nx + 50, ny + 26);

      ctx.fillStyle = '#ced4da';
      ctx.font = '11px monospace';
      ctx.fillText(node.desc, nx + 50, ny + 48);

      const badgeText = owned
        ? '✓ ODBLOKOWANO'
        : !prereqsMet
          ? '🔒 WYMAGA POPRZEDNIEGO'
          : `💰 KUP: ${node.cost} PKT`;
      ctx.fillStyle = owned ? '#2b8a3e' : !prereqsMet ? '#343a40' : canAfford ? '#d9480f' : '#495057';
      ctx.fillRect(nx + 50, ny + 66, 200, 24);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(badgeText, nx + 150, ny + 82);
      ctx.textAlign = 'left';

      if (!owned) {
        this.hitRegions.push({ x: nx, y: ny, w: nodeW, h: nodeH, action: 'buy', itemId: node.id });
      }
    }
  }

  _renderWeaponsTab(ctx, x, y, w, state) {
    const upg = state.upgrades || {};
    const rowH = 50;
    const gapY = 5;
    const labelW = 92;
    const tierGap = 14;
    const tierW = Math.floor((w - labelW - tierGap * 2) / 3);

    for (let r = 0; r < WEAPON_UPGRADE_TREE.length; r++) {
      const wep = WEAPON_UPGRADE_TREE[r];
      const ry = y + r * (rowH + gapY);

      // Weapon label pill
      ctx.fillStyle = 'rgba(18, 22, 36, 0.92)';
      ctx.fillRect(x, ry, labelW - 6, rowH);
      ctx.strokeStyle = wep.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, ry, labelW - 6, rowH);

      ctx.fillStyle = wep.color;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(wep.weaponName.toUpperCase(), x + (labelW - 6) / 2, ry + 29);
      ctx.textAlign = 'left';

      for (let t = 0; t < wep.tiers.length; t++) {
        const tier = wep.tiers[t];
        const tx = x + labelW + t * (tierW + tierGap);
        const owned = hasUpgrade(upg, tier.upgradeKey, tier.legacyKey);
        const prereqsMet = (tier.requires || []).every((reqId) => {
          const prevTier = wep.tiers.find((pt) => pt.id === reqId);
          return prevTier ? hasUpgrade(upg, prevTier.upgradeKey, prevTier.legacyKey) : hasUpgrade(upg, reqId);
        });
        const canAfford = !owned && prereqsMet && state.score >= tier.cost;

        // Arrow connecting Tier 1 -> 2 -> 3
        if (t > 0) {
          ctx.fillStyle = prereqsMet ? '#51cf66' : '#495057';
          ctx.font = 'bold 12px monospace';
          ctx.fillText('▶', tx - 11, ry + 30);
        }

        ctx.fillStyle = owned
          ? 'rgba(43, 138, 62, 0.34)'
          : !prereqsMet
            ? 'rgba(16, 18, 28, 0.72)'
            : canAfford
              ? 'rgba(30, 42, 66, 0.96)'
              : 'rgba(22, 26, 38, 0.85)';
        ctx.fillRect(tx, ry, tierW, rowH);
        ctx.strokeStyle = owned ? '#51cf66' : canAfford ? '#ffd43b' : '#3d4761';
        ctx.lineWidth = owned || canAfford ? 1.8 : 1;
        ctx.strokeRect(tx, ry, tierW, rowH);

        ctx.fillStyle = owned ? '#8ce99a' : prereqsMet ? '#ffffff' : '#868e96';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`Poz.${t + 1}: ${tier.name}`.slice(0, 26), tx + 6, ry + 14);

        ctx.fillStyle = '#ced4da';
        ctx.font = '9px monospace';
        ctx.fillText(tier.desc.slice(0, 29), tx + 6, ry + 28);

        const priceLbl = owned ? '✓ KUPIONO' : !prereqsMet ? '🔒 ZABLOK.' : `💰 ${tier.cost} PKT`;
        ctx.fillStyle = owned ? '#69db7c' : !prereqsMet ? '#6c757d' : canAfford ? '#ffd43b' : '#ff8787';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(priceLbl, tx + 6, ry + 43);

        if (!owned) {
          this.hitRegions.push({ x: tx, y: ry, w: tierW, h: rowH, action: 'buy', itemId: tier.id });
        }
      }
    }
  }

  _renderSquirrelPanel(ctx, x, y, w, h, state) {
    ctx.fillStyle = 'rgba(26, 19, 32, 0.92)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#d08c4a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Speech Bubble
    ctx.fillStyle = '#fff9db';
    ctx.fillRect(x + 10, y + 12, w - 20, 56);
    ctx.strokeStyle = '#d9480f';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 10, y + 12, w - 20, 56);
    ctx.fillStyle = '#1a1a2e';
    ctx.font = 'bold 10px monospace';
    const quip = SQUIRREL_QUIPS[this.quipIdx];
    const mid = Math.ceil(quip.length / 2);
    const splitAt = quip.indexOf(' ', mid - 4);
    if (splitAt > 0) {
      ctx.fillText(quip.slice(0, splitAt), x + 16, y + 32);
      ctx.fillText(quip.slice(splitAt + 1), x + 16, y + 50);
    } else {
      ctx.fillText(quip, x + 16, y + 40);
    }

    const bob = Math.sin(this.time * 4.5) * 3.5;
    const sqSprite = getSprite('npc_squirrel');
    if (sqSprite) {
      ctx.drawImage(sqSprite, x + 28, y + 80 + bob, 188, 188);
    } else {
      ctx.fillStyle = '#d96b27';
      ctx.fillRect(x + 86, y + 110 + bob, 72, 110);
    }

    // Current Team Stats & Bag Summary
    const upg = state.upgrades || {};
    const maxHp = 100 + (upg.char_hp_1 ? 25 : 0) + (upg.char_hp_2 ? 50 : 0);
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('STATYSTYKI DRUŻYNY:', x + 14, y + 294);
    ctx.fillStyle = '#f8f9fa';
    ctx.font = '11px monospace';
    ctx.fillText(`❤️ Max HP: ${maxHp}   🦘 Skok: ${upg.char_jump ? '+15%' : '100%'}`, x + 14, y + 316);
    ctx.fillText(`⚡ Bieg: ${upg.char_speed ? '+15%' : '100%'}    🧲 Magnes: ${upg.char_magnet ? 'TAK' : 'NIE'}`, x + 14, y + 336);
    ctx.fillText(`🧄 Czosnek: ${state.garlicAmmo}  ⭐ Snaki: ${state.invincibilitySnacks}`, x + 14, y + 360);
    ctx.fillText(`💣 Super Granaty: ${state.superGrenades}`, x + 14, y + 380);
    const totalOwned = Object.keys(upg).filter((k) => upg[k]).length;
    ctx.fillStyle = '#69db7c';
    ctx.fillText(`✓ Ulepszeń kupionych: ${totalOwned}`, x + 14, y + 404);
  }
}

export function playShopSfx(ok) {
  if (ok) audio.shopBuy();
  else audio.shopError();
}
