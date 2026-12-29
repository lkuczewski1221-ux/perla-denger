// Local Steam-style Achievements with Retro Canvas Toast Banner
import { VIEWPORT } from '../config.js';
import { audio } from '../audio.js';

const ACH_STORAGE_KEY = 'perla_dangerous_achievements_v1';

export const ACHIEVEMENTS_LIST = [
  { id: 'first_blood', icon: '🐾', title: 'Pierwsze Łowy', desc: 'Pokonaj pierwszego wroga' },
  { id: 'box_camper', icon: '📦', title: 'Kartoniarz', desc: 'Schowaj się w Pudełku Ochronnym' },
  { id: 'garlic_slayer', icon: '🧄', title: 'Pogromca Wampirów', desc: 'Traf nietoperza lub Draculę Czosnkiem' },
  { id: 'shop_first', icon: '🐿️', title: 'Klient Wiewiórki', desc: 'Kup pierwszy przedmiot w Sklepie' },
  { id: 'super_boom', icon: '💥', title: 'Super Eksplozja!', desc: 'Użyj Super Kociego Granatu' },
  { id: 'trampoline_ace', icon: '🌀', title: 'Sprężysty Skok', desc: 'Odbij się od trampoliny' },
  { id: 'lava_ghost', icon: '👻', title: 'Wesoły Duszek!', desc: 'Wpadnij do lawy i zobacz wesołego duszka' },
  { id: 'coop_team', icon: '🐇', title: 'Kocio-Króliczy Duet', desc: 'Zagraj w 2P Co-op z Królikiem Welmą' },
  { id: 'chapter_1', icon: '🧛', title: 'Bohater Wioski', desc: 'Pokonaj Hrabiego Draculę (Poziom 5)' },
  { id: 'perfect_level', icon: '⭐', title: 'Nietykalny Kot', desc: 'Zdobądź 3 ★ na dowolnym poziomie' },
  { id: 'star_collector', icon: '🌟', title: 'Łowca Gwiazdek', desc: 'Zbierz łącznie 30 ★ w kampanii' },
  { id: 'champion_35', icon: '👑', title: 'Legenda Złotej Wieży', desc: 'Ukończ wszystkie 35 poziomów!' },
];

export class AchievementsManager {
  constructor() {
    this.unlocked = this.load();
    this.toastQueue = [];
    this.activeToast = null;
  }

  load() {
    try {
      const raw = localStorage.getItem(ACH_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  save() {
    try {
      localStorage.setItem(ACH_STORAGE_KEY, JSON.stringify(this.unlocked));
    } catch {
      // Ignore storage quota errors
    }
  }

  get unlockedCount() {
    return ACHIEVEMENTS_LIST.filter((a) => !!this.unlocked[a.id]).length;
  }

  get totalCount() {
    return ACHIEVEMENTS_LIST.length;
  }

  unlock(id) {
    if (this.unlocked[id]) return false;
    const def = ACHIEVEMENTS_LIST.find((a) => a.id === id);
    if (!def) return false;
    this.unlocked[id] = new Date().toISOString().slice(0, 10);
    this.save();
    this.toastQueue.push({ def, timer: 3.4, maxTimer: 3.4 });
    audio.achievement();
    return true;
  }

  exportData() {
    return { ...this.unlocked };
  }

  importData(data) {
    if (!data || typeof data !== 'object') return;
    for (const def of ACHIEVEMENTS_LIST) {
      if (data[def.id]) this.unlocked[def.id] = data[def.id];
    }
    this.save();
  }

  update(dt) {
    if (!this.activeToast && this.toastQueue.length > 0) {
      this.activeToast = this.toastQueue.shift();
    }
    if (this.activeToast) {
      this.activeToast.timer -= dt;
      if (this.activeToast.timer <= 0) {
        this.activeToast = null;
      }
    }
  }

  renderToast(ctx) {
    if (!this.activeToast) return;
    const { def, timer, maxTimer } = this.activeToast;
    const elapsed = maxTimer - timer;

    let slide = 1;
    if (elapsed < 0.3) slide = elapsed / 0.3;
    else if (timer < 0.35) slide = Math.max(0, timer / 0.35);

    const w = 330;
    const h = 54;
    const x = (VIEWPORT.width - w) / 2;
    const y = -h + slide * (h + 14);

    ctx.save();
    ctx.fillStyle = 'rgba(16, 20, 34, 0.95)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

    ctx.fillStyle = 'rgba(244, 180, 27, 0.2)';
    ctx.fillRect(x + 6, y + 6, 42, 42);
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.icon, x + 27, y + 36);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('🏆 OSIĄGNIĘCIE ODBLOKOWANE!', x + 58, y + 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(def.title, x + 58, y + 34);
    ctx.fillStyle = '#ced4da';
    ctx.font = '10px monospace';
    ctx.fillText(def.desc.slice(0, 38), x + 58, y + 48);
    ctx.restore();
  }

  renderIntoElement(container) {
    if (!container) return;
    const cards = ACHIEVEMENTS_LIST.map((a) => {
      const date = this.unlocked[a.id];
      const unlocked = !!date;
      return `
        <div class="ach-card ${unlocked ? 'unlocked' : 'locked'}">
          <div class="ach-icon">${unlocked ? a.icon : '🔒'}</div>
          <div class="ach-body">
            <div class="ach-title">${a.title}</div>
            <div class="ach-desc">${a.desc}</div>
            ${unlocked ? `<div class="ach-date">✓ Odblokowano (${date})</div>` : '<div class="ach-date">Zablokowane</div>'}
          </div>
        </div>
      `;
    }).join('');
    container.innerHTML = `<div class="ach-grid">${cards}</div>`;
  }
}
