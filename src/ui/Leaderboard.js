// Persistent LocalStorage Top-10 Leaderboard ("Tablica Wyników")

const STORAGE_KEY = 'perla_dangerous_leaderboard_v1';
const MAX_ENTRIES = 10;

export class LeaderboardManager {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, MAX_ENTRIES) : [];
    } catch {
      return [];
    }
  }

  save(entries) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  addEntry({ name, score, maxLevel = 1, stars = 0, mode = '1P', difficulty = 'Średni' }) {
    const cleanName = String(name || 'Perła').trim().slice(0, 18) || 'Perła';
    const entries = this.load();
    const today = new Date().toISOString().slice(0, 10);
    entries.push({
      name: cleanName,
      score: Math.max(0, Math.round(score || 0)),
      maxLevel,
      stars,
      mode,
      difficulty,
      date: today,
    });
    entries.sort((a, b) => b.score - a.score || b.maxLevel - a.maxLevel);
    const trimmed = entries.slice(0, MAX_ENTRIES);
    this.save(trimmed);
    return trimmed;
  }

  renderIntoElement(container) {
    if (!container) return;
    const entries = this.load();
    if (entries.length === 0) {
      container.innerHTML =
        '<p class="lb-empty">Brak zapisanych wyników! Zagraj w kampanię lub Freeplay, aby trafić na tablicę chwały.</p>';
      return;
    }

    const rows = entries
      .map((e, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
        return `
          <tr>
            <td>${medal}</td>
            <td><strong>${escapeHtml(e.name)}</strong></td>
            <td class="lb-score">${e.score}</td>
            <td>Poz. ${e.maxLevel}/35</td>
            <td>★ ${e.stars}</td>
            <td>${escapeHtml(e.mode)}</td>
            <td>${escapeHtml(e.difficulty)}</td>
          </tr>
        `;
      })
      .join('');

    container.innerHTML = `
      <table class="lb-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Gracz</th>
            <th>Wynik</th>
            <th>Poziom</th>
            <th>Gwiazdki</th>
            <th>Tryb</th>
            <th>Trudność</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
