// Save File Export & Import (.json) for transferring progress across PCs & browsers

export function buildSavePayload({ progress, leaderboardEntries, achievements }) {
  return {
    game: 'Perla Dangerous',
    version: 2,
    exportedAt: new Date().toISOString(),
    progress: {
      unlockedLevel: Math.max(0, Math.min(34, Number(progress.unlockedLevel) || 0)),
      starsByLevel: progress.starsByLevel && typeof progress.starsByLevel === 'object' ? progress.starsByLevel : {},
      treasures: Math.max(0, Number(progress.treasures) || 0),
      upgrades: progress.upgrades && typeof progress.upgrades === 'object' ? progress.upgrades : {},
      score: Math.max(0, Number(progress.score) || 0),
      teamGarlicBonus: Math.max(0, Number(progress.teamGarlicBonus) || 0),
      teamInvincBonus: Math.max(0, Number(progress.teamInvincBonus) || 0),
      teamSuperGrenades: Math.max(0, Number(progress.teamSuperGrenades) || 0),
    },
    leaderboard: Array.isArray(leaderboardEntries) ? leaderboardEntries.slice(0, 10) : [],
    achievements: achievements && typeof achievements === 'object' ? achievements : {},
  };
}

export function parseSavePayload(jsonText) {
  try {
    const parsed = JSON.parse(String(jsonText));
    if (!parsed || typeof parsed !== 'object' || !parsed.progress) {
      return { ok: false, error: 'Nieprawidłowy format pliku zapisu Perła Dangerous.' };
    }
    const p = parsed.progress;
    return {
      ok: true,
      data: {
        progress: {
          unlockedLevel: Math.max(0, Math.min(34, Number(p.unlockedLevel) || 0)),
          starsByLevel: p.starsByLevel && typeof p.starsByLevel === 'object' ? p.starsByLevel : {},
          treasures: Math.max(0, Number(p.treasures) || 0),
          upgrades: p.upgrades && typeof p.upgrades === 'object' ? p.upgrades : {},
          score: Math.max(0, Number(p.score) || 0),
          teamGarlicBonus: Math.max(0, Number(p.teamGarlicBonus) || 0),
          teamInvincBonus: Math.max(0, Number(p.teamInvincBonus) || 0),
          teamSuperGrenades: Math.max(0, Number(p.teamSuperGrenades) || 0),
        },
        leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, 10) : [],
        achievements: parsed.achievements && typeof parsed.achievements === 'object' ? parsed.achievements : {},
      },
    };
  } catch {
    return { ok: false, error: 'Nie udało się odczytać pliku JSON.' };
  }
}

export function downloadSaveFile(payload) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `perla_dangerous_save_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
