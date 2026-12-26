// Angry Birds–style Illustrated Canvas World Map (7 Chapters × 5 Levels = 35 Levels)
import { VIEWPORT } from '../config.js';
import { getSprite } from '../assets.js';
import { CHAPTERS, MAPS } from '../world/maps.js';

const NODE_POSITIONS = [
  { x: 145, y: 375 },
  { x: 320, y: 270 },
  { x: 512, y: 355 },
  { x: 695, y: 255 },
  { x: 875, y: 325 }, // Every 5th level: SUPER BOSS node!
];

export class WorldMapUI {
  constructor() {
    this.chapterIdx = 0;
    this.selectedLevelIdx = 0;
    this.time = 0;
    this.boxAnim = { active: false, fromIdx: 0, toIdx: 0, t: 1 };
    this.hitRegions = [];
  }

  open(unlockedLevelIdx, focusLevelIdx = null, animateFromIdx = null) {
    const target = focusLevelIdx !== null ? focusLevelIdx : Math.min(MAPS.length - 1, unlockedLevelIdx);
    this.selectedLevelIdx = Math.max(0, Math.min(MAPS.length - 1, target));
    this.chapterIdx = Math.floor(this.selectedLevelIdx / 5);

    if (animateFromIdx !== null && Math.floor(animateFromIdx / 5) === this.chapterIdx) {
      this.boxAnim = { active: true, fromIdx: animateFromIdx % 5, toIdx: this.selectedLevelIdx % 5, t: 0 };
    } else {
      this.boxAnim = { active: false, fromIdx: this.selectedLevelIdx % 5, toIdx: this.selectedLevelIdx % 5, t: 1 };
    }
  }

  update(dt) {
    this.time += dt;
    if (this.boxAnim.active) {
      this.boxAnim.t = Math.min(1, this.boxAnim.t + dt * 1.15);
      if (this.boxAnim.t >= 1) this.boxAnim.active = false;
    }
  }

  handleClick(x, y, progress) {
    for (const r of this.hitRegions) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        if (r.action === 'chapter') {
          this.chapterIdx = r.chapterIdx;
          const firstInCh = this.chapterIdx * 5;
          this.selectedLevelIdx = Math.min(progress.unlockedLevel, firstInCh + 4);
          if (this.selectedLevelIdx < firstInCh) this.selectedLevelIdx = firstInCh;
          return { type: 'redraw' };
        }
        if (r.action === 'level') {
          if (r.levelIdx <= progress.unlockedLevel) {
            this.selectedLevelIdx = r.levelIdx;
            return { type: 'play_level', levelIdx: r.levelIdx };
          }
          return { type: 'locked' };
        }
        return { type: r.action };
      }
    }
    return null;
  }

  render(ctx, progress) {
    const W = VIEWPORT.width;
    const H = VIEWPORT.height;
    const ch = CHAPTERS[this.chapterIdx];
    this.hitRegions = [];

    // Scenic Biome Sky Gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, ch.palette.skyTop);
    grad.addColorStop(1, ch.palette.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Rolling illustrated hills / silhouettes
    ctx.fillStyle = ch.palette.tileBase;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 40) {
      const y = 395 + Math.sin(x * 0.008 + this.chapterIdx * 1.7) * 42 + Math.cos(x * 0.017) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = ch.palette.tileTop;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 36) {
      const y = 440 + Math.cos(x * 0.01 + this.chapterIdx) * 28;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Top Header Banner
    ctx.fillStyle = 'rgba(10, 14, 26, 0.88)';
    ctx.fillRect(0, 0, W, 108);
    ctx.strokeStyle = ch.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 108);
    ctx.lineTo(W, 108);
    ctx.stroke();

    ctx.fillStyle = '#f4b41b';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`MAPA ŚWIATA • ${ch.name.toUpperCase()}`, 22, 32);

    // Stats top-right (Stars, PKT, Skarby, Mode)
    const totalStars = Object.values(progress.starsByLevel || {}).reduce((a, b) => a + b, 0);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      `★ ${totalStars}/105   •   PKT: ${progress.score}   •   SKARBY: ${progress.treasures}   •   TRYB: ${progress.isCoop ? '2P CO-OP' : '1P'}`,
      W - 22,
      30
    );
    ctx.textAlign = 'left';

    // 7 Chapter Selector Tabs
    const tabW = 132;
    const tabGap = 9;
    const startTabX = (W - (7 * tabW + 6 * tabGap)) / 2;
    for (let i = 0; i < CHAPTERS.length; i++) {
      const c = CHAPTERS[i];
      const tx = startTabX + i * (tabW + tabGap);
      const ty = 48;
      const th = 46;
      const unlocked = progress.unlockedLevel >= i * 5;
      const active = i === this.chapterIdx;

      ctx.fillStyle = active ? c.color : unlocked ? 'rgba(30, 39, 64, 0.92)' : 'rgba(18, 22, 34, 0.72)';
      ctx.fillRect(tx, ty, tabW, th);
      ctx.strokeStyle = active ? '#fff' : unlocked ? c.color : '#495057';
      ctx.lineWidth = active ? 2.5 : 1.2;
      ctx.strokeRect(tx, ty, tabW, th);

      ctx.fillStyle = active ? '#111' : unlocked ? '#f8f9fa' : '#868e96';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`ROZDZIAŁ ${i + 1}`, tx + tabW / 2, ty + 18);
      ctx.font = '10px monospace';
      const shortBiome = c.name.split(': ')[1] || c.name;
      ctx.fillText(unlocked ? shortBiome.slice(0, 15) : '🔒 ZABLOK.', tx + tabW / 2, ty + 35);
      ctx.textAlign = 'left';

      this.hitRegions.push({ x: tx, y: ty, w: tabW, h: th, action: 'chapter', chapterIdx: i });
    }

    // Winding dotted road connecting the 5 level nodes in this chapter
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 243, 191, 0.72)';
    ctx.lineWidth = 6;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(NODE_POSITIONS[0].x, NODE_POSITIONS[0].y);
    for (let i = 1; i < NODE_POSITIONS.length; i++) {
      const prev = NODE_POSITIONS[i - 1];
      const cur = NODE_POSITIONS[i];
      const midX = (prev.x + cur.x) / 2;
      const midY = (prev.y + cur.y) / 2 + (i % 2 === 0 ? 32 : -32);
      ctx.quadraticCurveTo(midX, midY, cur.x, cur.y);
    }
    ctx.stroke();
    ctx.restore();

    // Draw the 5 Level Nodes for the current chapter
    for (let s = 0; s < 5; s++) {
      const levelIdx = this.chapterIdx * 5 + s;
      const map = MAPS[levelIdx];
      const pos = NODE_POSITIONS[s];
      const isSuper = s === 4;
      const unlocked = levelIdx <= progress.unlockedLevel;
      const stars = (progress.starsByLevel && progress.starsByLevel[levelIdx]) || 0;
      const selected = levelIdx === this.selectedLevelIdx;
      const r = isSuper ? 40 : 32;

      // Pulsing halo on unlocked/selected node
      if (selected || (unlocked && stars === 0)) {
        ctx.fillStyle = isSuper ? 'rgba(244, 180, 27, 0.34)' : 'rgba(116, 192, 252, 0.28)';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r + 9 + Math.sin(this.time * 5) * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Node medallion
      ctx.fillStyle = !unlocked ? '#2b3042' : isSuper ? '#a61e4d' : stars > 0 ? '#2b8a3e' : '#1c7ed6';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isSuper ? '#ffd43b' : selected ? '#ffffff' : '#dee2e6';
      ctx.lineWidth = selected ? 4 : 2.5;
      ctx.stroke();

      // Super Boss Crown badge above node 5
      if (isSuper) {
        ctx.fillStyle = '#ffd43b';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('👑 SUPER BOSS', pos.x, pos.y - r - 12);
      }

      // Level number or lock
      ctx.fillStyle = unlocked ? '#ffffff' : '#868e96';
      ctx.font = `bold ${isSuper ? 22 : 18}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(unlocked ? `${levelIdx + 1}` : '🔒', pos.x, pos.y + 7);

      // Level name pill below
      ctx.fillStyle = 'rgba(10, 14, 26, 0.86)';
      ctx.fillRect(pos.x - 74, pos.y + r + 8, 148, 40);
      ctx.strokeStyle = unlocked ? ch.color : '#495057';
      ctx.lineWidth = 1;
      ctx.strokeRect(pos.x - 74, pos.y + r + 8, 148, 40);

      const cleanTitle = map.name.replace(/^Poziom \d+:\s*/, '');
      ctx.fillStyle = unlocked ? '#f8f9fa' : '#868e96';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(cleanTitle.slice(0, 22), pos.x, pos.y + r + 23);

      // 3 Stars indicator
      const starStr = `${stars >= 1 ? '★' : '☆'}${stars >= 2 ? '★' : '☆'}${stars >= 3 ? '★' : '☆'}`;
      ctx.fillStyle = stars > 0 ? '#ffd43b' : '#495057';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(starStr, pos.x, pos.y + r + 41);
      ctx.textAlign = 'left';

      this.hitRegions.push({
        x: pos.x - r - 10,
        y: pos.y - r - 10,
        w: (r + 10) * 2,
        h: (r + 10) * 2 + 44,
        action: 'level',
        levelIdx,
      });
    }

    // Animated Transport Box ("PERŁA EXPRESS") sitting near / sliding to selected node!
    const fromPos = NODE_POSITIONS[this.boxAnim.fromIdx] || NODE_POSITIONS[0];
    const toPos = NODE_POSITIONS[this.boxAnim.toIdx] || NODE_POSITIONS[0];
    const t = this.boxAnim.t;
    const bx = fromPos.x + (toPos.x - fromPos.x) * t;
    const by = fromPos.y + (toPos.y - fromPos.y) * t - 56 - Math.sin(t * Math.PI) * 38 + Math.sin(this.time * 6) * 3;
    const boxSprite = getSprite('box');
    const perlaSprite = getSprite('perla');
    const welmaSprite = getSprite('welma');
    if (perlaSprite) ctx.drawImage(perlaSprite, bx - 22, by - 16, 26, 26);
    if (progress.isCoop && welmaSprite) ctx.drawImage(welmaSprite, bx + 2, by - 18, 24, 28);
    if (boxSprite) {
      ctx.drawImage(boxSprite, bx - 28, by, 56, 36);
    } else {
      ctx.fillStyle = '#c9935b';
      ctx.fillRect(bx - 26, by, 52, 32);
    }

    // Bottom Action Toolbar
    ctx.fillStyle = 'rgba(10, 14, 26, 0.9)';
    ctx.fillRect(0, H - 68, W, 68);
    const buttons = [
      { label: '▶ GRAJ WYBRANY POZIOM', action: 'play_selected', color: '#2b8a3e', w: 220 },
      { label: '🛒 SKLEP WIEWIÓRKI', action: 'shop', color: '#d9480f', w: 195 },
      { label: '🎮 FREEPLAY', action: 'freeplay', color: '#1c7ed6', w: 145 },
      { label: '🏆 TABLICA WYNIKÓW', action: 'leaderboard', color: '#9c36b5', w: 185 },
      { label: '◀ MENU', action: 'menu', color: '#495057', w: 115 },
    ];
    let curX = 48;
    for (const btn of buttons) {
      const byBtn = H - 52;
      ctx.fillStyle = btn.color;
      ctx.fillRect(curX, byBtn, btn.w, 36);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(curX, byBtn, btn.w, 36);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(btn.label, curX + btn.w / 2, byBtn + 22);
      ctx.textAlign = 'left';
      this.hitRegions.push({ x: curX, y: byBtn, w: btn.w, h: 36, action: btn.action });
      curX += btn.w + 16;
    }
  }
}
