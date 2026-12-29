import { CATNIP_CONFIG, FREEPLAY_CONFIG, INVINCIBILITY_SNACK_CONFIG, VIEWPORT } from '../config.js';

export class HUD {
  render(
    ctx,
    {
      players = [],
      player,
      level,
      difficulty,
      score,
      treasures = 0,
      mapIndex,
      totalMaps,
      time,
      alliesCount = 0,
      enemiesCount = 0,
      isCoop = false,
      connectedGamepads = 0,
    }
  ) {
    const p1 = players[0] || player;
    const p2 = isCoop ? players[1] : null;
    if (!p1) return;

    ctx.save();

    // =========================================================================
    // TOP-LEFT: P1 (PERŁA) STATUS PANEL
    // =========================================================================
    const panelW = 590;
    ctx.fillStyle = 'rgba(11, 14, 24, 0.86)';
    ctx.fillRect(10, 10, panelW, 44);
    ctx.strokeStyle = p1.hasInvincibility
      ? '#ffd43b'
      : p1.isPoisoned
        ? '#51cf66'
        : p1.hasShield
          ? '#74c0fc'
          : '#323c57';
    ctx.lineWidth = p1.hasInvincibility || p1.isPoisoned || p1.hasShield ? 2 : 1;
    ctx.strokeRect(10.5, 10.5, panelW - 1, 43);

    // P1 HP Bar
    const hpX = 18;
    const hpY = 18;
    const hpW = 122;
    const hpH = 22;
    const hpRatio = Math.max(0, p1.hp / p1.maxHp);

    ctx.fillStyle = '#212636';
    ctx.fillRect(hpX, hpY, hpW, hpH);

    if (p1.isDead) {
      ctx.fillStyle = '#862e9c';
      ctx.fillRect(hpX, hpY, hpW, hpH);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`RESPAWN ${p1.respawnTimer.toFixed(1)}s`, hpX + 8, hpY + 15);
    } else {
      if (p1.hasInvincibility) {
        ctx.fillStyle = '#ffd43b';
      } else if (p1.isPoisoned) {
        const pulse = 0.75 + Math.sin(time * 12) * 0.25;
        ctx.fillStyle = `rgba(81, 207, 102, ${pulse})`;
      } else {
        ctx.fillStyle = hpRatio > 0.45 ? '#40c057' : hpRatio > 0.25 ? '#fab005' : '#fa5252';
      }
      ctx.fillRect(hpX, hpY, hpW * hpRatio, hpH);
      ctx.strokeStyle = p1.hasShield ? '#74c0fc' : '#495057';
      ctx.strokeRect(hpX + 0.5, hpY + 0.5, hpW - 1, hpH - 1);

      ctx.fillStyle = p1.hasInvincibility ? '#111' : '#fff';
      ctx.font = 'bold 11px monospace';
      const hpLbl = p1.isHiddenInBox
        ? `📦 PUDŁO ${p1.hp}`
        : p1.isPoisoned
          ? `ZATRUTY ${p1.hp}`
          : `P1 HP ${p1.hp}/${p1.maxHp}`;
      ctx.fillText(hpLbl, hpX + 6, hpY + 15);
    }

    // Active Weapon & Ammo
    const curW = p1.inventory.current;
    const ammoText = curW.cfg.infiniteAmmo ? '∞' : `${curW.ammo}/${p1.inventory.getMaxAmmo(curW)}`;
    ctx.fillStyle = curW.cfg.color;
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`[${curW.cfg.slot}] ${curW.cfg.name}`, 152, 26);
    ctx.fillStyle = curW.cfg.infiniteAmmo || curW.ammo > 0 ? '#eef2f7' : '#ff6b6b';
    ctx.fillText(`AMMO: ${ammoText}`, 152, 43);

    // Bombs & Super Grenades
    ctx.fillStyle = p1.superGrenades > 0 ? '#ffd43b' : p1.bombs > 0 ? '#eef2f7' : '#ff6b6b';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(
      p1.superGrenades > 0 ? `💣 SUPER:${p1.superGrenades} (+${p1.bombs})` : `💣 KOTY: ${p1.bombs}/${p1.maxBombs}`,
      268,
      26
    );

    // Garlic Ammo [Q] & Invincibility Snacks [E]
    ctx.fillStyle = p1.garlicActive ? '#e5dbff' : p1.garlicAmmo > 0 ? '#b197fc' : '#6c757d';
    ctx.fillText(`🧄[Q]:${p1.garlicAmmo}${p1.garlicActive ? ' ON' : ''}`, 268, 43);

    ctx.fillStyle = p1.invincibilitySnacks > 0 ? '#ffe066' : '#6c757d';
    ctx.fillText(`⭐[E]:${p1.invincibilitySnacks}`, 380, 43);

    // Team Score, Treasures & Difficulty
    ctx.fillStyle = '#f4b41b';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`PKT: ${score}`, 448, 26);
    ctx.fillStyle = '#66d9e8';
    ctx.fillText(`💎 ${treasures}`, 448, 43);

    ctx.fillStyle =
      difficulty.id === 'HARD' ? '#ff6b6b' : difficulty.id === 'EASY' ? '#69db7c' : '#74c0fc';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(`[${difficulty.label.toUpperCase()}]`, 528, 26);

    // =========================================================================
    // P1 WEAPON BAR (All 7 slots)
    // =========================================================================
    const slotW = 54;
    const slotGap = 4;
    const barY = 58;
    p1.inventory.weapons.forEach((entry, idx) => {
      const sx = 10 + idx * (slotW + slotGap);
      const active = idx === p1.inventory.activeIndex;
      ctx.fillStyle = active
        ? 'rgba(54, 42, 18, 0.94)'
        : entry.unlocked
          ? 'rgba(15, 19, 31, 0.82)'
          : 'rgba(15, 19, 31, 0.42)';
      ctx.fillRect(sx, barY, slotW, 24);
      ctx.strokeStyle = active ? entry.cfg.color : entry.unlocked ? '#3d4966' : '#222838';
      ctx.lineWidth = active ? 1.5 : 1;
      ctx.strokeRect(sx + 0.5, barY + 0.5, slotW - 1, 23);

      ctx.fillStyle = entry.unlocked ? entry.cfg.color : '#4b556b';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(`${entry.cfg.slot}:${entry.cfg.shortName}`, sx + 3, barY + 10);

      ctx.fillStyle = entry.unlocked
        ? entry.cfg.infiniteAmmo || entry.ammo > 0
          ? '#cbd5e1'
          : '#ff6b6b'
        : '#3c4559';
      const aStr = !entry.unlocked
        ? entry.cfg.secret
          ? 'SEKRET'
          : '---'
        : entry.cfg.infiniteAmmo
          ? 'INF'
          : String(entry.ammo);
      ctx.fillText(aStr, sx + 3, barY + 20);
    });

    // =========================================================================
    // TOP-RIGHT: Map Info / Freeplay Status
    // =========================================================================
    const rightW = 315;
    const rightX = VIEWPORT.width - rightW - 10;
    ctx.fillStyle = 'rgba(11, 14, 24, 0.86)';
    ctx.fillRect(rightX, 10, rightW, 44);
    ctx.strokeStyle = level.mapData.isFreeplay
      ? '#38d9a9'
      : level.mapData.isSuperBossLevel
        ? '#ffd43b'
        : '#323c57';
    ctx.lineWidth = level.mapData.isSuperBossLevel ? 2 : 1;
    ctx.strokeRect(rightX + 0.5, 10.5, rightW - 1, 43);

    if (level.mapData.isFreeplay) {
      ctx.fillStyle = '#38d9a9';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('FREEPLAY: ARENA TRENINGOWA', rightX + 10, 26);
      ctx.fillStyle = '#e6edf3';
      ctx.font = '11px monospace';
      ctx.fillText(
        `Wrogowie: ${enemiesCount}/${FREEPLAY_CONFIG.maxActiveEnemies} | [C] Kocimiętka`,
        rightX + 10,
        43
      );
    } else {
      ctx.fillStyle = level.mapData.isSuperBossLevel ? '#ffd43b' : '#eef2f7';
      ctx.font = 'bold 11px monospace';
      const titleStr = `${level.mapData.name} (${mapIndex + 1}/${totalMaps})`;
      ctx.fillText(titleStr.slice(0, 42), rightX + 10, 26);

      ctx.fillStyle = level.transportBox ? '#ffd43b' : level.bossDefeated ? '#69db7c' : '#f4b41b';
      ctx.font = '10px monospace';
      const goalText = level.transportBox
        ? '📦 WEJDŹ DO PUDŁA PERŁA EXPRESS!'
        : level.bossDefeated
          ? `Zbierz: ${level.mapData.treasureName}!`
          : `Cel: Pokonaj bossa -> ${level.mapData.treasureName}`;
      ctx.fillText(goalText.slice(0, 42), rightX + 10, 43);

      // Horizontal progress bar
      const progressRatio = Math.max(0, Math.min(1, p1.x / Math.max(1, level.pixelWidth - 64)));
      ctx.fillStyle = 'rgba(11, 14, 24, 0.78)';
      ctx.fillRect(rightX, 58, rightW, 8);
      ctx.fillStyle = level.arenaLocked ? '#ff6b6b' : '#4dabf7';
      ctx.fillRect(rightX + 1, 59, (rightW - 2) * progressRatio, 6);
    }

    // =========================================================================
    // P2 (KRÓLIK WELMA) COMPACT CO-OP HUD PANEL (top-right below map bar)
    // =========================================================================
    if (p2) {
      const p2Y = 72;
      ctx.fillStyle = 'rgba(18, 16, 30, 0.88)';
      ctx.fillRect(rightX, p2Y, rightW, 44);
      ctx.strokeStyle = p2.hasInvincibility ? '#ffd43b' : '#ff8787';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(rightX + 0.5, p2Y + 0.5, rightW - 1, 43);

      const p2HpX = rightX + 8;
      const p2HpY = p2Y + 7;
      const p2HpW = 112;
      ctx.fillStyle = '#212636';
      ctx.fillRect(p2HpX, p2HpY, p2HpW, 18);
      if (p2.isDead) {
        ctx.fillStyle = '#a61e4d';
        ctx.fillRect(p2HpX, p2HpY, p2HpW, 18);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`RESPAWN ${p2.respawnTimer.toFixed(1)}s`, p2HpX + 6, p2HpY + 13);
      } else {
        const r2 = Math.max(0, p2.hp / p2.maxHp);
        ctx.fillStyle = p2.hasInvincibility ? '#ffd43b' : r2 > 0.4 ? '#ff8787' : '#fa5252';
        ctx.fillRect(p2HpX, p2HpY, p2HpW * r2, 18);
        ctx.fillStyle = p2.hasInvincibility ? '#111' : '#fff';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(
          p2.isHiddenInBox ? `📦 P2 ${p2.hp}` : `🐇 WELMA ${p2.hp}`,
          p2HpX + 5,
          p2HpY + 13
        );
      }

      const w2 = p2.inventory.current;
      ctx.fillStyle = w2.cfg.color;
      ctx.font = 'bold 10px monospace';
      ctx.fillText(
        `${w2.cfg.shortName}:${w2.cfg.infiniteAmmo ? '∞' : w2.ammo}  💣:${p2.superGrenades > 0 ? 'S' + p2.superGrenades : p2.bombs}`,
        rightX + 128,
        p2Y + 19
      );
      ctx.fillStyle = p2.garlicActive ? '#e5dbff' : '#b197fc';
      ctx.fillText(
        `🧄[M]:${p2.garlicAmmo}${p2.garlicActive ? '*' : ''}  ⭐[U]:${p2.invincibilitySnacks}  [2×SKOK]`,
        rightX + 8,
        p2Y + 38
      );
    } else if (level.activeCheckpoint && !level.mapData.isFreeplay) {
      ctx.fillStyle = 'rgba(34, 139, 230, 0.25)';
      ctx.fillRect(rightX, 70, 148, 18);
      ctx.fillStyle = '#a5d8ff';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('CHECKPOINT AKTYWNY', rightX + 8, 82);
    }

    // =========================================================================
    // ACTIVE POWER & ALLY BADGES (P1)
    // =========================================================================
    let statusX = 10;
    const statusY = 88;

    if (p1.hasInvincibility) {
      const ratio = p1.invincibilityTimer / INVINCIBILITY_SNACK_CONFIG.duration;
      ctx.fillStyle = 'rgba(11, 14, 24, 0.85)';
      ctx.fillRect(statusX, statusY, 175, 20);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(statusX + 2, statusY + 2, 171 * ratio, 16);
      ctx.fillStyle = '#111';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`⭐ NIEŚMIERTELNOŚĆ ${p1.invincibilityTimer.toFixed(1)}s`, statusX + 6, statusY + 14);
      statusX += 183;
    }

    if (p1.catnipTimer > 0) {
      const ratio = p1.catnipTimer / CATNIP_CONFIG.duration;
      ctx.fillStyle = 'rgba(11, 14, 24, 0.85)';
      ctx.fillRect(statusX, statusY, 160, 20);
      ctx.fillStyle = '#38d9a9';
      ctx.fillRect(statusX + 2, statusY + 2, 156 * ratio, 16);
      ctx.fillStyle = '#0b0d14';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`KOCIMIĘTKA ${p1.catnipTimer.toFixed(1)}s`, statusX + 8, statusY + 14);
      statusX += 168;
    }

    if (p1.hasShield) {
      ctx.fillStyle = 'rgba(28, 126, 214, 0.35)';
      ctx.fillRect(statusX, statusY, 96, 20);
      ctx.strokeStyle = '#74c0fc';
      ctx.strokeRect(statusX + 0.5, statusY + 0.5, 95, 19);
      ctx.fillStyle = '#a5d8ff';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('TARCZA -50%', statusX + 6, statusY + 14);
      statusX += 104;
    }

    if (p1.hasWings) {
      ctx.fillStyle = 'rgba(245, 159, 0, 0.32)';
      ctx.fillRect(statusX, statusY, 108, 20);
      ctx.strokeStyle = '#ffe066';
      ctx.strokeRect(statusX + 0.5, statusY + 0.5, 107, 19);
      ctx.fillStyle = '#fff3bf';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('SKRZYDŁA (LOT)', statusX + 6, statusY + 14);
      statusX += 116;
    }

    if (alliesCount > 0) {
      ctx.fillStyle = 'rgba(32, 201, 151, 0.25)';
      ctx.fillRect(statusX, statusY, 106, 20);
      ctx.strokeStyle = '#38d9a9';
      ctx.strokeRect(statusX + 0.5, statusY + 0.5, 105, 19);
      ctx.fillStyle = '#96f2d7';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`SZCZURY: ${alliesCount}`, statusX + 8, statusY + 14);
    }

    // Subtle 1P drop-in co-op prompt & connected Gamepad badges in bottom-left
    let blX = 10;
    if (!isCoop) {
      ctx.fillStyle = 'rgba(11, 14, 24, 0.65)';
      ctx.fillRect(blX, VIEWPORT.height - 28, 285, 20);
      ctx.fillStyle = '#ffa8a8';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('[ENTER] Dołącz P2: Królik Welma (Co-op)', blX + 6, VIEWPORT.height - 14);
      blX += 292;
    }
    if (connectedGamepads > 0) {
      const padLabel = connectedGamepads >= 2 ? '🎮 PAD 1 + PAD 2 AKTYWNE' : '🎮 PAD 1 AKTYWNY';
      ctx.fillStyle = 'rgba(20, 42, 34, 0.8)';
      ctx.fillRect(blX, VIEWPORT.height - 28, 178, 20);
      ctx.strokeStyle = '#38d9a9';
      ctx.lineWidth = 1;
      ctx.strokeRect(blX + 0.5, VIEWPORT.height - 27.5, 177, 19);
      ctx.fillStyle = '#96f2d7';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(padLabel, blX + 8, VIEWPORT.height - 14);
    }

    // =========================================================================
    // BOTTOM-CENTER BOSS / SUPER BOSS HP BAR
    // =========================================================================
    if (level.boss && level.boss.active && !level.boss.dead) {
      const boss = level.boss;
      const bw = 560;
      const bh = 48;
      const bx = (VIEWPORT.width - bw) / 2;
      const by = VIEWPORT.height - bh - 12;

      ctx.fillStyle = 'rgba(12, 10, 20, 0.92)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = boss.invulnTimer > 0
        ? '#d0bfff'
        : boss.isSuperBoss
          ? '#ffd43b'
          : boss.phase === 2
            ? '#ff4d6d'
            : '#f4b41b';
      ctx.lineWidth = boss.isSuperBoss ? 3 : 2;
      ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);

      ctx.fillStyle = boss.isSuperBoss ? '#ffd43b' : boss.phase === 2 ? '#ff6b6b' : '#ffe066';
      ctx.font = 'bold 12px monospace';
      const title = boss.isSuperBoss ? `👑 ${boss.name} — ${boss.subtitle}` : `${boss.name} — ${boss.subtitle}`;
      ctx.fillText(title.slice(0, 56), bx + 12, by + 17);

      ctx.textAlign = 'right';
      const statusRight = boss.invulnTimer > 0
        ? '🛡 ODPORNY!'
        : boss.phase === 2
          ? 'FAZA II — FURIA!'
          : boss.isBatLike
            ? '🧄 PODATNY 3×'
            : 'FAZA I';
      ctx.fillStyle = boss.invulnTimer > 0 ? '#e5dbff' : '#ff8787';
      ctx.fillText(statusRight, bx + bw - 12, by + 17);
      ctx.textAlign = 'left';

      const barX = bx + 12;
      const barY2 = by + 24;
      const barW = bw - 24;
      const barH = 16;
      const ratio = Math.max(0, boss.hp / boss.maxHp);

      ctx.fillStyle = '#2b1c26';
      ctx.fillRect(barX, barY2, barW, barH);
      ctx.fillStyle = boss.invulnTimer > 0
        ? '#9775fa'
        : boss.hitFlash > 0
          ? '#ffffff'
          : boss.isSuperBoss
            ? '#e64980'
            : boss.phase === 2
              ? '#e03131'
              : '#f03e3e';
      ctx.fillRect(barX, barY2, barW * ratio, barH);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(barX, barY2, barW * ratio, 4);

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${boss.hp} / ${boss.maxHp} HP`, bx + bw / 2, barY2 + 12);
      ctx.textAlign = 'left';
    }

    ctx.restore();
  }
}
