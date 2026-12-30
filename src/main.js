import {
  CATNIP_CONFIG,
  DIFFICULTIES,
  ENEMY_CONFIG,
  FIXED_DT,
  FREEPLAY_CONFIG,
  GAME_STATES,
  GARLIC_CONFIG,
  SHOP_CATALOG,
  SUPER_GRENADE_CONFIG,
  TILE_SIZE,
  VIEWPORT,
  WELMA_CONFIG,
} from './config.js';
import { InputHandler } from './input.js';
import { Camera } from './camera.js';
import { audio } from './audio.js';
import { Player } from './entities/Player.js';
import {
  applyBurnTo,
  CucumberEnemy,
  MiniBatEnemy,
  MouseEnemy,
  ObeseCatEnemy,
  OnionEnemy,
  SpiderEnemy,
  tickBurn,
} from './entities/Enemy.js';
import { Pickup } from './entities/Pickup.js';
import { TearGasCloud } from './entities/Projectile.js';
import { Level } from './world/Level.js';
import { buildFreeplayMap, MAPS } from './world/maps.js';
import { CheerfulGhost, rectsOverlap } from './world/Trap.js';
import { HUD } from './ui/HUD.js';
import { WorldMapUI } from './ui/WorldMap.js';
import { CutscenePlayer } from './ui/Cutscene.js';
import { playShopSfx, SquirrelShopUI } from './ui/Shop.js';
import { LeaderboardManager } from './ui/Leaderboard.js';
import { AchievementsManager } from './ui/Achievements.js';
import { buildSavePayload, downloadSaveFile, parseSavePayload } from './save.js';

const SAVE_KEY = 'perla_dangerous_save_v2';

class Game {
  constructor() {
    this.frameEl = document.getElementById('game-frame');
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.input = new InputHandler(this.canvas);
    this.camera = new Camera();
    this.hud = new HUD();
    this.worldMapUI = new WorldMapUI();
    this.cutscene = new CutscenePlayer();
    this.shopUI = new SquirrelShopUI();
    this.leaderboard = new LeaderboardManager();
    this.achievements = new AchievementsManager();

    this.state = GAME_STATES.MENU;
    this.prevStateBeforeLB = GAME_STATES.MENU;
    this.prevStateBeforeAch = GAME_STATES.MENU;
    this.helpVisible = false;
    this.difficultyKey = 'MEDIUM';
    this.unlockAllWeapons = false;
    this.isCoop = false;
    this.currentMapIndex = 0;
    this.isFreeplay = false;

    // Persistent campaign progression & team wallet
    this.unlockedLevel = 0;
    this.starsByLevel = {};
    this.score = 0;
    this.treasures = 0;
    this.upgrades = {};
    this.teamGarlicBonus = 0;
    this.teamInvincBonus = 0;
    this.teamSuperGrenades = 0;
    this._loadSave();

    this.time = 0;
    this._resetThisTick = false;
    this._lagTimer = 0;
    this._levelDamageTaken = 0;
    this._lbSavedThisRun = false;
    this.pendingGameOverTimer = 0;

    // Freeplay spawner timers
    this.freeplayEnemyTimer = 1.5;
    this.freeplayPickupTimer = 5.0;

    this.level = null;
    this.players = [];
    this.enemies = [];
    this.allies = [];
    this.pickups = [];
    this.bullets = [];
    this.enemyProjectiles = [];
    this.catBombs = [];
    this.particles = [];
    this.floatingTexts = [];
    this.ghosts = [];

    this._bindUI();
    this._loadLevel(0, true);
    this._startLoop();
  }

  get player() {
    return this.players[0] || null;
  }

  get difficulty() {
    return DIFFICULTIES[this.difficultyKey];
  }

  get totalStars() {
    return Object.values(this.starsByLevel).reduce((a, b) => a + b, 0);
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      this.unlockedLevel = Math.max(0, Math.min(MAPS.length - 1, d.unlockedLevel || 0));
      this.starsByLevel = d.starsByLevel || {};
      this.treasures = d.treasures || 0;
      this.upgrades = d.upgrades || {};
      this.score = d.score || 0;
      this.teamGarlicBonus = d.teamGarlicBonus || 0;
      this.teamInvincBonus = d.teamInvincBonus || 0;
      this.teamSuperGrenades = d.teamSuperGrenades || 0;
    } catch {
      // Ignore storage errors
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          unlockedLevel: this.unlockedLevel,
          starsByLevel: this.starsByLevel,
          treasures: this.treasures,
          upgrades: this.upgrades,
          score: this.score,
          teamGarlicBonus: this.teamGarlicBonus,
          teamInvincBonus: this.teamInvincBonus,
          teamSuperGrenades: this.teamSuperGrenades,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  _bindUI() {
    this.menuOverlay = document.getElementById('menu-overlay');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.helpOverlay = document.getElementById('help-overlay');
    this.resultOverlay = document.getElementById('result-overlay');
    this.lbOverlay = document.getElementById('leaderboard-overlay');
    this.lbContainer = document.getElementById('lb-table-container');
    this.achOverlay = document.getElementById('achievements-overlay');
    this.achContainer = document.getElementById('ach-container');
    this.achHeaderTitle = document.getElementById('ach-header-title');
    this.saveStatusMsg = document.getElementById('save-status-msg');
    this.resultTitle = document.getElementById('result-title');
    this.resultStats = document.getElementById('result-stats');
    this.resultNextBtn = document.getElementById('result-next-btn');
    this.resultLbForm = document.getElementById('result-lb-form');
    this.lbNameInput = document.getElementById('lb-name-input');
    this.lbSaveBtn = document.getElementById('lb-save-btn');
    this.diffDesc = document.getElementById('diff-desc');
    this.freeplayCatnipBtn = document.getElementById('freeplay-catnip-btn');
    this.freeplayToggleBtn = document.getElementById('freeplay-toggle-btn');

    const modeBtns = document.querySelectorAll('#mode-buttons .btn');
    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        modeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.isCoop = btn.dataset.coop === 'true';
      });
    });

    const diffBtns = document.querySelectorAll('#difficulty-buttons .btn');
    diffBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        diffBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.difficultyKey = btn.dataset.diff;
        this.diffDesc.textContent = this.difficulty.desc;
      });
    });
    this.diffDesc.textContent = this.difficulty.desc;

    const arsenalBtns = document.querySelectorAll('#arsenal-buttons .btn');
    arsenalBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        arsenalBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.unlockAllWeapons = btn.dataset.unlock === 'true';
      });
    });

    document.getElementById('start-btn').addEventListener('click', () => {
      audio.ensure();
      this.startIntroCutscene(() => this.startMap(0, false));
    });

    document.getElementById('menu-worldmap-btn').addEventListener('click', () => {
      audio.ensure();
      this.openWorldMap(this.unlockedLevel);
    });

    document.getElementById('menu-shop-btn').addEventListener('click', () => {
      audio.ensure();
      this.openShop();
    });

    document.getElementById('menu-lb-btn').addEventListener('click', () => {
      this.openLeaderboard(GAME_STATES.MENU);
    });

    document.getElementById('menu-ach-btn').addEventListener('click', () => {
      this.openAchievements(GAME_STATES.MENU);
    });

    document.getElementById('ach-tool-btn').addEventListener('click', () => {
      this.openAchievements(this.state);
    });

    document.getElementById('ach-close-btn').addEventListener('click', () => {
      this._setOverlayState(
        this.prevStateBeforeAch === GAME_STATES.ACHIEVEMENTS ? GAME_STATES.MENU : this.prevStateBeforeAch
      );
    });

    // Save Export / Import (.json)
    document.getElementById('export-save-btn').addEventListener('click', () => {
      const payload = buildSavePayload({
        progress: {
          unlockedLevel: this.unlockedLevel,
          starsByLevel: this.starsByLevel,
          treasures: this.treasures,
          upgrades: this.upgrades,
          score: this.score,
          teamGarlicBonus: this.teamGarlicBonus,
          teamInvincBonus: this.teamInvincBonus,
          teamSuperGrenades: this.teamSuperGrenades,
        },
        leaderboardEntries: this.leaderboard.load(),
        achievements: this.achievements.exportData(),
      });
      downloadSaveFile(payload);
      audio.pickup();
      if (this.saveStatusMsg) {
        this.saveStatusMsg.style.color = '#69db7c';
        this.saveStatusMsg.textContent = '✓ Pobrano kopię zapisu (.json)!';
      }
    });

    const importInput = document.getElementById('import-save-input');
    document.getElementById('import-save-btn').addEventListener('click', () => {
      importInput.value = '';
      importInput.click();
    });
    importInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = parseSavePayload(reader.result);
        if (!res.ok) {
          audio.shopError();
          if (this.saveStatusMsg) {
            this.saveStatusMsg.style.color = '#ff6b6b';
            this.saveStatusMsg.textContent = `✕ ${res.error}`;
          }
          return;
        }
        const p = res.data.progress;
        this.unlockedLevel = p.unlockedLevel;
        this.starsByLevel = p.starsByLevel;
        this.treasures = p.treasures;
        this.upgrades = p.upgrades;
        this.score = p.score;
        this.teamGarlicBonus = p.teamGarlicBonus;
        this.teamInvincBonus = p.teamInvincBonus;
        this.teamSuperGrenades = p.teamSuperGrenades;
        this._saveProgress();
        if (res.data.leaderboard.length > 0) this.leaderboard.save(res.data.leaderboard);
        this.achievements.importData(res.data.achievements);
        audio.levelClear();
        if (this.saveStatusMsg) {
          this.saveStatusMsg.style.color = '#69db7c';
          this.saveStatusMsg.textContent = `✓ Wczytano zapis! (Poziom ${this.unlockedLevel + 1}/35, ★ ${this.totalStars}, Odznaki: ${this.achievements.unlockedCount}/${this.achievements.totalCount})`;
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('menu-freeplay-btn').addEventListener('click', () => {
      this.startFreeplay();
    });

    // Corner Utility Toolbar
    document.getElementById('worldmap-tool-btn').addEventListener('click', () => {
      audio.ensure();
      this.openWorldMap(this.currentMapIndex);
    });
    document.getElementById('shop-tool-btn').addEventListener('click', () => {
      audio.ensure();
      this.openShop();
    });
    document.getElementById('lb-tool-btn').addEventListener('click', () => {
      this.openLeaderboard(this.state);
    });
    this.freeplayToggleBtn.addEventListener('click', () => {
      if (this.isFreeplay && this.state === GAME_STATES.PLAYING) {
        this.openWorldMap(this.unlockedLevel);
      } else {
        this.startFreeplay();
      }
    });
    this.freeplayCatnipBtn.addEventListener('click', () => this._triggerFreeplayCatnip());

    // Pause Overlay
    document.getElementById('resume-btn').addEventListener('click', () => this.resume());
    document.getElementById('pause-restart-btn').addEventListener('click', () => {
      if (this.isFreeplay) this.startFreeplay();
      else this.startMap(this.currentMapIndex, false);
    });
    document.getElementById('pause-worldmap-btn').addEventListener('click', () => {
      this.openWorldMap(this.currentMapIndex);
    });
    document.getElementById('pause-menu-btn').addEventListener('click', () => this.openMenu());

    // Leaderboard Overlay
    document.getElementById('lb-worldmap-btn').addEventListener('click', () => {
      this.openWorldMap(this.unlockedLevel);
    });
    document.getElementById('lb-close-btn').addEventListener('click', () => {
      this._setOverlayState(
        this.prevStateBeforeLB === GAME_STATES.LEADERBOARD ? GAME_STATES.MENU : this.prevStateBeforeLB
      );
    });

    // Result Overlay
    this.lbSaveBtn.addEventListener('click', () => {
      if (this._lbSavedThisRun) return;
      this._lbSavedThisRun = true;
      this.leaderboard.addEntry({
        name: this.lbNameInput.value || (this.isCoop ? 'Perła & Welma' : 'Perła'),
        score: this.score,
        maxLevel: Math.max(1, this.unlockedLevel + 1),
        stars: this.totalStars,
        mode: this.isFreeplay ? 'Freeplay' : this.isCoop ? '2P Co-op' : '1P',
        difficulty: this.difficulty.label,
      });
      this.lbSaveBtn.textContent = '✓ ZAPISANO!';
      this.lbSaveBtn.disabled = true;
      audio.shopBuy();
    });

    this.resultNextBtn.addEventListener('click', () => {
      if (this.currentMapIndex + 1 < MAPS.length) {
        this.openShop();
      } else {
        this.openWorldMap(0);
      }
    });
    document.getElementById('result-worldmap-btn').addEventListener('click', () => {
      this.openWorldMap(Math.min(MAPS.length - 1, this.unlockedLevel));
    });
    document.getElementById('result-retry-btn').addEventListener('click', () => {
      if (this.isFreeplay) this.startFreeplay();
      else this.startMap(this.currentMapIndex, false);
    });
    document.getElementById('result-menu-btn').addEventListener('click', () => this.openMenu());

    // Help / Audio / Fullscreen / Menu
    document.getElementById('help-btn').addEventListener('click', () => this.toggleHelp());
    document.getElementById('help-close-btn').addEventListener('click', () => this.toggleHelp(false));
    document.getElementById('fullscreen-btn').addEventListener('click', () => this.toggleFullscreen());

    const musicBtn = document.getElementById('music-btn');
    musicBtn.addEventListener('click', () => {
      const mMuted = audio.toggleMusic();
      musicBtn.textContent = mMuted ? '🎵✕' : '🎵';
    });

    const muteBtn = document.getElementById('mute-btn');
    muteBtn.addEventListener('click', () => {
      const muted = audio.toggleMute();
      muteBtn.textContent = muted ? '🔇' : '🔊';
    });
    document.getElementById('menu-btn').addEventListener('click', () => this.openMenu());

    window.addEventListener('keydown', (e) => {
      if (e.code === 'F11') {
        e.preventDefault();
        this.toggleFullscreen();
      }
    });

    for (const id of ['menu-cat-preview', 'menu-welma-preview']) {
      const img = document.getElementById(id);
      if (img) img.addEventListener('error', () => { img.style.display = 'none'; });
    }
  }

  _syncCornerButtons() {
    this.freeplayCatnipBtn.style.display =
      this.isFreeplay && this.state === GAME_STATES.PLAYING ? 'inline-block' : 'none';
    this.freeplayToggleBtn.textContent = this.isFreeplay ? '🗺 Mapa' : '🎮 Freeplay';
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      this.frameEl.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  toggleHelp(force) {
    this.helpVisible = typeof force === 'boolean' ? force : !this.helpVisible;
    this.helpOverlay.classList.toggle('hidden', !this.helpVisible);
    if (this.helpVisible) this.input.reset();
  }

  _setOverlayState(newState) {
    this.state = newState;
    this.menuOverlay.classList.toggle('hidden', newState !== GAME_STATES.MENU);
    this.pauseOverlay.classList.toggle('hidden', newState !== GAME_STATES.PAUSED);
    this.lbOverlay.classList.toggle('hidden', newState !== GAME_STATES.LEADERBOARD);
    if (this.achOverlay) {
      this.achOverlay.classList.toggle('hidden', newState !== GAME_STATES.ACHIEVEMENTS);
    }
    const showResult =
      newState === GAME_STATES.LEVEL_CLEAR ||
      newState === GAME_STATES.GAMEOVER ||
      newState === GAME_STATES.VICTORY;
    this.resultOverlay.classList.toggle('hidden', !showResult);
    this._syncCornerButtons();
  }

  openMenu() {
    this.helpVisible = false;
    this.helpOverlay.classList.add('hidden');
    this.input.reset();
    audio.stopMusic();
    this._setOverlayState(GAME_STATES.MENU);
  }

  openWorldMap(focusIdx = null, animateFromIdx = null) {
    this.helpVisible = false;
    this.helpOverlay.classList.add('hidden');
    this.input.clearQueued();
    this.worldMapUI.open(this.unlockedLevel, focusIdx, animateFromIdx);
    audio.playMusic('village', 0.92);
    this._setOverlayState(GAME_STATES.WORLD_MAP);
  }

  openShop() {
    this.helpVisible = false;
    this.helpOverlay.classList.add('hidden');
    this.input.clearQueued();
    this.shopUI.open();
    audio.playMusic('shop', 1.0);
    this._setOverlayState(GAME_STATES.SHOP);
  }

  openLeaderboard(returnState = GAME_STATES.MENU) {
    this.prevStateBeforeLB = returnState;
    this.leaderboard.renderIntoElement(this.lbContainer);
    this._setOverlayState(GAME_STATES.LEADERBOARD);
  }

  openAchievements(returnState = GAME_STATES.MENU) {
    this.prevStateBeforeAch = returnState;
    if (this.achHeaderTitle) {
      this.achHeaderTitle.textContent = `🏅 OSIĄGNIĘCIA (${this.achievements.unlockedCount}/${this.achievements.totalCount})`;
    }
    this.achievements.renderIntoElement(this.achContainer);
    this._setOverlayState(GAME_STATES.ACHIEVEMENTS);
  }

  unlockAchievement(id) {
    this.achievements.unlock(id);
  }

  startIntroCutscene(onDone) {
    this.input.clearQueued();
    audio.playMusic('village', 1.0);
    this.cutscene.start('intro', { isCoop: this.isCoop, onComplete: onDone });
    this._setOverlayState(GAME_STATES.CUTSCENE);
  }

  startTransportCutscene(subtitle, onDone) {
    this.input.clearQueued();
    audio.playMusic('shop', 1.08);
    this.cutscene.start('transport', { isCoop: this.isCoop, subtitle, onComplete: onDone });
    this._setOverlayState(GAME_STATES.CUTSCENE);
  }

  pause() {
    if (this.state !== GAME_STATES.PLAYING) return;
    this.input.reset();
    audio.stopMusic();
    this._setOverlayState(GAME_STATES.PAUSED);
  }

  resume() {
    if (this.state !== GAME_STATES.PAUSED) return;
    this.input.clearQueued();
    this._resumeCurrentMusic();
    this._setOverlayState(GAME_STATES.PLAYING);
  }

  _resumeCurrentMusic() {
    if (this.isFreeplay) {
      audio.playMusic('freeplay', 1.0);
    } else if (this.level?.boss?.active && !this.level.boss.dead) {
      const track = this.level.boss.isSuperBoss ? 'superboss' : 'boss';
      audio.playMusic(track, this.level.boss.phase === 2 ? 1.12 : 1.0);
    } else if (this.level?.mapData?.theme) {
      audio.playMusic(this.level.mapData.theme, 1.0);
    }
  }

  _spawnPlayers(unlockAll, startMapIndex, isFreeplay, prevInventories = []) {
    const sx = this.level.spawn.x;
    const sy = this.level.spawn.y;

    const makePlayer = (idx, charId) => {
      const p = new Player(sx + idx * 28, sy, {
        characterId: charId,
        playerIndex: idx,
        unlockAll,
        startMapIndex,
        isFreeplay,
        upgrades: this.upgrades,
        garlicAmmo: this.teamGarlicBonus,
        invincibilitySnacks: this.teamInvincBonus,
        superGrenades: this.teamSuperGrenades,
      });
      p.resetLevelPowers();
      const prev = prevInventories[idx];
      if (prev) {
        prev.weapons.forEach((w, wIdx) => {
          if (w.unlocked) {
            p.inventory.weapons[wIdx].unlocked = true;
            p.inventory.weapons[wIdx].ammo = Math.max(p.inventory.weapons[wIdx].ammo, w.ammo);
          }
        });
        p.inventory.activeIndex = prev.activeIndex;
        p.inventory.refillAllProportional();
      }
      return p;
    };

    const list = [makePlayer(0, 'perla')];
    if (this.isCoop) {
      list.push(makePlayer(1, 'welma'));
    }
    return list;
  }

  _joinCoopInGame() {
    if (this.isCoop || this.state !== GAME_STATES.PLAYING || !this.player) return;
    this.isCoop = true;
    const p1 = this.player;
    const p2 = new Player(p1.x - p1.facing * 26, p1.y, {
      characterId: 'welma',
      playerIndex: 1,
      unlockAll: this.unlockAllWeapons || this.isFreeplay,
      startMapIndex: this.currentMapIndex,
      isFreeplay: this.isFreeplay,
      upgrades: this.upgrades,
      garlicAmmo: p1.garlicAmmo,
      invincibilitySnacks: p1.invincibilitySnacks,
      superGrenades: p1.superGrenades,
    });
    // Sync currently unlocked weapons from P1
    p1.inventory.weapons.forEach((w, idx) => {
      if (w.unlocked) {
        p2.inventory.weapons[idx].unlocked = true;
        p2.inventory.weapons[idx].ammo = w.ammo;
      }
    });
    this.players.push(p2);
    this.spawnParticles(p2.x + 13, p2.y + 15, '#ff8787', 20, 170);
    this.addFloatingText(p2.x + 13, p2.y - 16, '🐇 KRÓLIK WELMA DOŁĄCZYŁA!', '#ff8787');
    this.unlockAchievement('coop_team');
    audio.weaponUnlock();
  }

  startFreeplay() {
    this.isFreeplay = true;
    this._resetThisTick = true;
    const mapData = buildFreeplayMap();
    this.level = new Level(mapData, this.difficulty);
    this.players = this._spawnPlayers(true, 0, true);

    this.enemies = this.level.enemies;
    this.allies = this.level.allies;
    this.pickups = this.level.pickups;
    this.bullets = [];
    this.enemyProjectiles = [];
    this.catBombs = [];
    this.particles = [];
    this.floatingTexts = [];
    this.freeplayEnemyTimer = 1.2;
    this.freeplayPickupTimer = 6.0;

    this.camera.clearArenaLock();
    this.camera.snapTo(this.player, this.level.pixelWidth, this.level.pixelHeight);

    this.helpVisible = false;
    this.helpOverlay.classList.add('hidden');
    this.input.clearQueued();
    audio.ensure();
    audio.playMusic('freeplay', 1.0);
    this._setOverlayState(GAME_STATES.PLAYING);
    this.addFloatingText(VIEWPORT.width / 2, 160, 'FREEPLAY — KLAWISZ C = KOCIMIĘTKA!', '#38d9a9');
  }

  startMap(mapIndex, carryWeapons = false) {
    const prevInventories = !this.isFreeplay && carryWeapons
      ? this.players.map((p) => p.inventory)
      : [];
    this.isFreeplay = false;
    this.currentMapIndex = Math.max(0, Math.min(MAPS.length - 1, mapIndex));
    this._levelDamageTaken = 0;
    this._loadLevel(this.currentMapIndex, false, prevInventories);
    this.helpVisible = false;
    this.helpOverlay.classList.add('hidden');
    this.input.clearQueued();
    audio.ensure();
    audio.playMusic(MAPS[this.currentMapIndex].theme, 1.0);
    this._setOverlayState(GAME_STATES.PLAYING);
  }

  _loadLevel(mapIndex, isPreview, prevInventories = []) {
    const mapData = MAPS[mapIndex];
    this.level = new Level(mapData, this.difficulty);
    this.players = this._spawnPlayers(this.unlockAllWeapons, mapIndex, false, prevInventories);

    this.enemies = this.level.enemies;
    this.allies = this.level.allies;
    this.pickups = this.level.pickups;
    this.bullets = [];
    this.enemyProjectiles = [];
    this.catBombs = [];
    this.particles = [];
    this.floatingTexts = [];
    this.ghosts = [];
    this.pendingGameOverTimer = 0;
    this._lagTimer = 0;

    if (!isPreview && this.isCoop) {
      this.unlockAchievement('coop_team');
    }

    this.camera.clearArenaLock();
    this.camera.snapTo(this.player, this.level.pixelWidth, this.level.pixelHeight);

    if (!isPreview) {
      this.addFloatingText(
        this.player.x + 14,
        this.player.y - 16,
        mapData.name.toUpperCase(),
        mapData.palette.accent
      );
    }
  }

  _buyShopItem(itemId) {
    const item = SHOP_CATALOG.find((i) => i.id === itemId);
    if (!item) return;

    const alreadyOwned =
      !item.repeatable &&
      item.upgradeKey &&
      (this.upgrades[item.upgradeKey] || (item.legacyKey && this.upgrades[item.legacyKey]));
    if (alreadyOwned) {
      this.shopUI.setFeedback('To ulepszenie jest już wykupione!', '#ffd43b');
      playShopSfx(false);
      return;
    }

    // Enforce skill-tree / weapon-tier prerequisites
    if (item.requires && item.requires.length > 0) {
      const missing = item.requires.some((reqId) => {
        const reqItem = SHOP_CATALOG.find((c) => c.id === reqId);
        const key = reqItem?.upgradeKey || reqId;
        const legacy = reqItem?.legacyKey || null;
        return !(this.upgrades[key] || (legacy && this.upgrades[legacy]));
      });
      if (missing) {
        this.shopUI.setFeedback('🔒 Najpierw odblokuj poprzedni poziom w drzewku!', '#ff922b');
        playShopSfx(false);
        return;
      }
    }

    const canAfford =
      item.currency === 'treasures' ? this.treasures >= item.cost : this.score >= item.cost;
    if (!canAfford) {
      this.shopUI.setFeedback(
        item.currency === 'treasures'
          ? 'Brakuje Ci Skarbów! Pokonaj bossa, aby zdobyć Skarb.'
          : 'Za mało punktów (PKT)! Pokonuj wrogów i zbieraj znajdźki.',
        '#ff6b6b'
      );
      playShopSfx(false);
      return;
    }

    if (item.currency === 'treasures') this.treasures -= item.cost;
    else this.score -= item.cost;

    if (item.id === 'ammo_pack') {
      for (const p of this.players) p.inventory.refillToFull();
      this.shopUI.setFeedback('✓ Pełna amunicja uzupełniona dla drużyny!', '#69db7c');
    } else if (item.id === 'team_heal') {
      for (const p of this.players) {
        p.hp = p.maxHp;
        p.bombs = Math.min(p.maxBombs, p.bombs + 2);
      }
      this.shopUI.setFeedback('✓ Drużyna w pełni uleczona (+2 Koty-Bomby)!', '#69db7c');
    } else if (item.id === 'garlic_ammo') {
      this.teamGarlicBonus += GARLIC_CONFIG.shopAmount;
      for (const p of this.players) p.garlicAmmo += GARLIC_CONFIG.shopAmount;
      this.shopUI.setFeedback(`✓ +${GARLIC_CONFIG.shopAmount} Amunicji Czosnkowej (klawisz Q / M / Y)!`, '#e5dbff');
    } else if (item.id === 'invinc_snack') {
      this.teamInvincBonus += 1;
      for (const p of this.players) p.invincibilitySnacks += 1;
      this.shopUI.setFeedback('✓ +1 Snak Nieśmiertelności (klawisz E / U / Select)!', '#ffe066');
    } else if (item.id === 'super_grenade') {
      this.teamSuperGrenades += SUPER_GRENADE_CONFIG.chargesPerTreasure;
      for (const p of this.players) p.superGrenades += SUPER_GRENADE_CONFIG.chargesPerTreasure;
      this.shopUI.setFeedback('✓ +3 SUPER KOCIE GRANATY! (Rzut: G / K / B)', '#ffd43b');
    } else if (item.upgradeKey) {
      this.upgrades[item.upgradeKey] = true;
      if (item.legacyKey) this.upgrades[item.legacyKey] = true;
      for (const p of this.players) {
        p.applyHeroUpgrades(this.upgrades);
        p.inventory.applyUpgrade(item.upgradeKey);
      }
      this.shopUI.setFeedback(`✓ Odblokowano ulepszenie: ${item.name}!`, '#69db7c');
    }

    playShopSfx(true);
    this.unlockAchievement('shop_first');
    this._saveProgress();
  }

  _triggerFreeplayCatnip() {
    if (!this.isFreeplay || this.state !== GAME_STATES.PLAYING) return;
    for (const p of this.players) {
      if (p.isDead) continue;
      p.catnipTimer = CATNIP_CONFIG.duration;
      this.spawnParticles(p.x + 13, p.y + 15, '#38d9a9', 20, 175);
      this.addFloatingText(p.x + 13, p.y - 16, 'KOCIMIĘTKA NA ŻĄDANIE!', '#38d9a9');
    }
    audio.catnip();
  }

  _updateFreeplay(dt) {
    this.freeplayEnemyTimer -= dt;
    if (this.freeplayEnemyTimer <= 0 && this.enemies.length < FREEPLAY_CONFIG.maxActiveEnemies) {
      this.freeplayEnemyTimer = FREEPLAY_CONFIG.spawnInterval;
      this._spawnFreeplayEnemy();
    }

    this.freeplayPickupTimer -= dt;
    if (this.freeplayPickupTimer <= 0 && this.pickups.length < FREEPLAY_CONFIG.maxActivePickups) {
      this.freeplayPickupTimer = FREEPLAY_CONFIG.pickupSpawnInterval;
      const spots = [
        [5, 6], [25, 5], [15, 8], [15, 13], [5, 12], [26, 11], [10, 16], [22, 16],
      ];
      const [sc, sr] = spots[Math.floor(Math.random() * spots.length)];
      const r = Math.random();
      const type = r < 0.4 ? 'z' : r < 0.62 ? 'a' : r < 0.8 ? 'u' : r < 0.92 ? 'k' : 'i';
      this.pickups.push(new Pickup(type, sc * TILE_SIZE, sr * TILE_SIZE));
      this.spawnParticles(sc * TILE_SIZE + 16, sr * TILE_SIZE + 16, '#ffd43b', 10, 110);
    }
  }

  _spawnFreeplayEnemy() {
    const groundSpots = [
      [3, 16], [28, 16], [5, 12], [26, 11], [15, 13], [15, 8], [5, 6], [25, 5],
    ];
    const p1 = this.player;
    const far = groundSpots.filter(
      ([c, r]) => Math.hypot(c * TILE_SIZE - p1.x, r * TILE_SIZE - p1.y) > 150
    );
    const [sc, sr] = (far.length ? far : groundSpots)[
      Math.floor(Math.random() * (far.length || groundSpots.length))
    ];
    const wx = sc * TILE_SIZE;
    const wy = sr * TILE_SIZE;

    const roll = Math.random();
    let en;
    if (roll < 0.2) en = new MouseEnemy(wx, wy);
    else if (roll < 0.38) en = new CucumberEnemy(wx, wy);
    else if (roll < 0.55) en = new SpiderEnemy(wx, wy);
    else if (roll < 0.72) en = new MiniBatEnemy(wx, Math.max(2 * TILE_SIZE, wy - 96));
    else if (roll < 0.88) en = new OnionEnemy(wx, wy);
    else en = new ObeseCatEnemy(wx, wy);

    this.enemies.push(en);
    this.spawnParticles(wx + 16, wy + 16, '#ff6b6b', 10, 120);
  }

  _debugSkip() {
    if (this.state !== GAME_STATES.PLAYING || !this.level || this.isFreeplay) return;
    const ba = this.level.bossArena;
    const p1 = this.player;
    if (ba && !this.level.arenaLocked && !this.level.bossDefeated && p1.x < (ba.gateCol - 6) * TILE_SIZE) {
      const targetX = (ba.gateCol - 3) * TILE_SIZE;
      const targetY = (ba.floorRow - 1) * TILE_SIZE - p1.h;
      this.players.forEach((p, idx) => {
        p.x = targetX - idx * 24;
        p.y = targetY;
        p.vx = 0;
        p.vy = 0;
        p.hp = p.maxHp;
        p.bombs = p.maxBombs;
        p.inventory.refillToFull();
      });
      this.camera.snapTo(p1, this.level.pixelWidth, this.level.pixelHeight);
      this.addFloatingText(targetX, targetY - 18, '[DEBUG] ARENA BOSSA!', '#ffe066');
    } else {
      const nextMap = (this.currentMapIndex + 1) % MAPS.length;
      this.startMap(nextMap, true);
    }
  }

  addShake(duration, intensity = 10) {
    this.camera.addShake(duration, intensity);
  }

  spawnParticles(x, y, color, count = 10, speed = 150) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.25 + Math.random() * 0.75) * speed;
      const life = 0.25 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        life,
        maxLife: life,
        size: 2.5 + Math.random() * 3.5,
        color,
      });
    }
  }

  addFloatingText(x, y, text, color = '#fff') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.3,
      maxLife: 1.3,
    });
  }

  damagePlayerPoison(dmg, targetPlayer = null) {
    if (this.state !== GAME_STATES.PLAYING) return;
    const p = targetPlayer || this.player;
    if (!p || p.isDead || p.hasInvincibility) return;
    const finalDmg = p.hasShield ? Math.max(1, Math.ceil(dmg * 0.5)) : dmg;
    p.hp = Math.max(0, p.hp - finalDmg);
    this._levelDamageTaken += finalDmg;
    audio.poisonTick();
    this.addFloatingText(p.x + 12, p.y - 12, `-${finalDmg} TRUCIZNA`, '#51cf66');
    if (p.hp <= 0) {
      this._handleSinglePlayerDeath(p);
    }
  }

  damagePlayer(rawDamage, scaleByDifficulty = true, targetPlayer = null) {
    if (this.state !== GAME_STATES.PLAYING) return false;
    const p = targetPlayer || this.player;
    if (!p || p.isDead) return false;
    const dmg = scaleByDifficulty
      ? Math.round(rawDamage * this.difficulty.enemyDmgMult)
      : Math.round(rawDamage);
    const appliedDmg = p.takeDamage(dmg, this);
    if (!appliedDmg) return false;

    this._levelDamageTaken += appliedDmg;
    const label = p.hasShield ? `-${appliedDmg} HP (TARCZA)` : `-${appliedDmg} HP`;
    this.addFloatingText(p.x + 12, p.y - 10, label, p.hasShield ? '#74c0fc' : '#ff6b6b');

    if (p.hp <= 0) {
      this._handleSinglePlayerDeath(p);
    }
    return true;
  }

  // Lava hazard + joyful smiling Cat / Rabbit Ghost animation!
  onPlayerTouchLava(player, cx, cy) {
    if (this.state !== GAME_STATES.PLAYING || !player || player.isDead || player.iframeTimer > 0) return;

    // Spawn funny smiling Cat or Rabbit Ghost floating happily up!
    this.ghosts.push(new CheerfulGhost(player.characterId, cx, cy));
    audio.lavaGhost();
    this.addShake(0.28, 9);
    this.spawnParticles(cx, cy, '#ff922b', 18, 190);
    this.spawnParticles(cx, cy, '#ffe066', 12, 160);
    this.unlockAchievement('lava_ghost');

    const lavaDmg = Math.round(45 * this.difficulty.enemyDmgMult);
    const applied = player.takeDamage(lavaDmg, this);
    this._levelDamageTaken += applied || 0;
    player.iframeTimer = 1.15;

    if (player.hp > 0) {
      // Playful cartoon bounce out of the lava while the cheerful ghost floats upward!
      player.vy = -540;
      player.onGround = false;
      player.airJumpsLeft = player.maxAirJumps || 0;
      this.addFloatingText(cx, cy - 16, player.isWelma ? 'GORĄCO! 🐇' : 'GORĄCO! 😸', '#ffd43b');
      return;
    }

    // Fatal lava splash: keep the cheerful ghost floating on screen!
    if (this.isFreeplay) {
      player.respawnAt(this.level.spawn.x, this.level.spawn.y, 100);
      this.addFloatingText(player.x + 14, player.y - 16, 'FREEPLAY RESPAWN!', '#38d9a9');
      return;
    }

    const livingPartner = this.players.find((p) => p !== player && !p.isDead);
    if (livingPartner) {
      player.leaveBox();
      player.isDead = true;
      player.respawnTimer = WELMA_CONFIG.respawnDelay;
      return;
    }

    if (this.level.activeCheckpoint) {
      this._resetThisTick = true;
      const cp = this.level.activeCheckpoint;
      this.players.forEach((p, idx) => {
        p.respawnAt(cp.x + 3 + idx * 24, cp.y + 1, 80);
      });
      this.level.resetBoulders();
      this.level.resetBossArena(this.camera, this);
      this.bullets = [];
      this.enemyProjectiles = [];
      this.catBombs = [];
      this.camera.snapTo(this.player, this.level.pixelWidth, this.level.pixelHeight);
    } else {
      // Pause ~1.4s so the player watches the joyful floating Cat/Rabbit Ghost before Game Over!
      player.leaveBox();
      player.isDead = true;
      this.pendingGameOverTimer = 1.45;
      this._resetThisTick = true;
    }
  }

  _handleSinglePlayerDeath(deadPlayer) {
    if (this.isFreeplay) {
      deadPlayer.respawnAt(this.level.spawn.x, this.level.spawn.y, 100);
      this.addFloatingText(deadPlayer.x + 14, deadPlayer.y - 16, 'FREEPLAY RESPAWN!', '#38d9a9');
      return;
    }

    // In Co-op: if partner is still alive, enter 5s respawn countdown!
    const livingPartner = this.players.find((p) => p !== deadPlayer && !p.isDead);
    if (livingPartner) {
      deadPlayer.leaveBox();
      deadPlayer.isDead = true;
      deadPlayer.respawnTimer = WELMA_CONFIG.respawnDelay;
      this.spawnParticles(deadPlayer.x + 13, deadPlayer.y + 15, '#ff6b6b', 20, 170);
      this.addFloatingText(
        deadPlayer.x + 13,
        deadPlayer.y - 18,
        `${deadPlayer.displayName} POLEGŁA! RESPAWN ZA 5s`,
        '#ff8787'
      );
      return;
    }

    // All players dead -> Checkpoint respawn or Game Over!
    this._resetThisTick = true;
    if (this.level.activeCheckpoint) {
      const cp = this.level.activeCheckpoint;
      this.players.forEach((p, idx) => {
        p.respawnAt(cp.x + 3 + idx * 24, cp.y + 1, 80);
      });
      this.level.resetBoulders();
      this.level.resetBossArena(this.camera, this);
      this.bullets = [];
      this.enemyProjectiles = [];
      this.catBombs = [];
      this.addFloatingText(cp.x + 14, cp.y - 16, 'RESPAWN DRUŻYNY!', '#74c0fc');
      this.camera.snapTo(this.player, this.level.pixelWidth, this.level.pixelHeight);
    } else {
      this._triggerGameOver();
    }
  }

  explodeAt(
    cx,
    cy,
    radius,
    enemyDmg,
    playerDmg,
    destroyWalls = false,
    scalePlayerDmg = false,
    ignoreEntity = null,
    isSuper = false
  ) {
    this.addShake(isSuper ? 0.55 : 0.36, isSuper ? 17 : 12);
    if (isSuper) audio.superExplosion();
    else audio.explosion();

    this.spawnParticles(cx, cy, isSuper ? '#ffd43b' : '#ff922b', isSuper ? 36 : 24, isSuper ? 290 : 240);
    this.spawnParticles(cx, cy, '#ffe066', isSuper ? 22 : 14, 185);
    this.spawnParticles(cx, cy, '#ffffff', 8, 120);

    if (destroyWalls) {
      const broken = this.level.destroyCrackedInRadius(cx, cy, radius, this);
      if (broken > 0) {
        this.addFloatingText(cx, cy - 18, 'SEKRET ODKRYTY!', '#ffe066');
      }
    }

    if (enemyDmg > 0) {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const en = this.enemies[i];
        if (!en || en === ignoreEntity) continue;
        const dist = Math.hypot(en.x + en.w / 2 - cx, en.y + en.h / 2 - cy);
        if (dist <= radius + 12) {
          if (en.takeDamage(enemyDmg)) {
            this.score += en.scoreValue;
            this.spawnParticles(en.x + en.w / 2, en.y + en.h / 2, '#51cf66', 16, 170);
            this.addFloatingText(en.x + en.w / 2, en.y - 6, `+${en.scoreValue}`, '#ffd43b');
            this.enemies.splice(i, 1);
          }
        }
      }

      const boss = this.level.boss;
      if (boss && boss !== ignoreEntity && boss.active && !boss.dead) {
        const dist = Math.hypot(boss.x + boss.w / 2 - cx, boss.y + boss.h / 2 - cy);
        if (dist <= radius + Math.max(boss.w, boss.h) * 0.45) {
          if (boss.takeDamage(enemyDmg, this)) {
            this.level.onBossDefeated(this.camera, this);
          }
        }
      }
    }

    if (playerDmg > 0) {
      for (const p of this.players) {
        if (!p || p.isDead) continue;
        const pDist = Math.hypot(p.x + p.w / 2 - cx, p.y + p.h / 2 - cy);
        if (pDist <= radius) {
          this.damagePlayer(playerDmg, scalePlayerDmg, p);
          if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
        }
      }
    }

    // Super Cat Grenade spawns 4 secondary cluster explosions!
    if (isSuper) {
      this.unlockAchievement('super_boom');
      for (let k = 0; k < SUPER_GRENADE_CONFIG.clusterCount; k++) {
        const ang = (k / SUPER_GRENADE_CONFIG.clusterCount) * Math.PI * 2 + 0.4;
        const ox = cx + Math.cos(ang) * 76;
        const oy = cy + Math.sin(ang) * 56;
        this.explodeAt(
          ox,
          oy,
          SUPER_GRENADE_CONFIG.clusterRadius,
          SUPER_GRENADE_CONFIG.clusterDamage,
          0,
          true,
          false,
          ignoreEntity,
          false
        );
      }
    }
  }

  _completeCurrentLevel() {
    // Award stars (3 = <=30 dmg taken, 2 = <=90 dmg, 1 = cleared), Treasure, unlock next level!
    const stars = this._levelDamageTaken <= 30 ? 3 : this._levelDamageTaken <= 90 ? 2 : 1;
    this.starsByLevel[this.currentMapIndex] = Math.max(this.starsByLevel[this.currentMapIndex] || 0, stars);
    this.treasures += 1;
    if (this.currentMapIndex + 1 < MAPS.length) {
      this.unlockedLevel = Math.max(this.unlockedLevel, this.currentMapIndex + 1);
    }
    if (stars === 3) this.unlockAchievement('perfect_level');
    if (this.currentMapIndex === 4) this.unlockAchievement('chapter_1');
    if (this.totalStars >= 30) this.unlockAchievement('star_collector');
    if (this.currentMapIndex >= MAPS.length - 1) this.unlockAchievement('champion_35');
    this._saveProgress();

    const isFinalMap = this.currentMapIndex >= MAPS.length - 1;
    if (isFinalMap) {
      audio.stopMusic();
      audio.victory();
      this._lbSavedThisRun = false;
      this.lbSaveBtn.textContent = '🏆 ZAPISZ WYNIK';
      this.lbSaveBtn.disabled = false;
      this.resultLbForm.classList.remove('hidden');
      this.resultTitle.textContent = '👑 WIELKIE ZWYCIĘSTWO! WSZYSTKIE 35 POZIOMÓW!';
      this.resultTitle.className = 'overlay-title win';
      this.resultStats.innerHTML = `Pokonano wszystkich 7 Super Bossów i zdobyto <strong>${this.level.mapData.treasureName}</strong>!<br/>Gwiazdki: <strong>★ ${this.totalStars}/105</strong> &bull; Wynik: <strong>${this.score} pkt</strong>`;
      this.resultNextBtn.textContent = '🗺️ MAPA ŚWIATA';
      this.resultNextBtn.style.display = 'inline-block';
      this._setOverlayState(GAME_STATES.VICTORY);
    } else {
      audio.levelClear();
      const nextMap = MAPS[this.currentMapIndex + 1];
      this.startTransportCutscene(
        `Ukończono (${'★'.repeat(stars)})! +1 Skarb! Kierunek: Sklep Wiewiórki -> ${nextMap.name}`,
        () => {
          this.currentMapIndex += 1;
          this.openShop();
        }
      );
    }
  }

  _triggerGameOver() {
    audio.stopMusic();
    audio.gameOver();
    this._lbSavedThisRun = false;
    this.lbSaveBtn.textContent = '🏆 ZAPISZ WYNIK';
    this.lbSaveBtn.disabled = false;
    this.resultLbForm.classList.remove('hidden');
    this.resultTitle.textContent = this.isCoop ? 'DRUŻYNA POLEGŁA' : 'PERŁA POLEGŁA';
    this.resultTitle.className = 'overlay-title dead';
    this.resultStats.innerHTML = `Poziom: <strong>${this.level.mapData.name}</strong><br/>Wynik: <strong>${this.score} pkt</strong> &bull; Zapisz swój wynik lub naciśnij <strong>R</strong>!`;
    this.resultNextBtn.style.display = 'none';
    this._setOverlayState(GAME_STATES.GAMEOVER);
  }

  update(dt) {
    this.time += dt;
    this._resetThisTick = false;
    this.input.pollGamepads();
    this.achievements.update(dt);

    // Update joyful lava ghosts across frames
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      if (this.ghosts[i].update(dt)) this.ghosts.splice(i, 1);
    }

    if (this.pendingGameOverTimer > 0) {
      this.pendingGameOverTimer -= dt;
      if (this.pendingGameOverTimer <= 0) {
        this._triggerGameOver();
      }
      return;
    }

    if (this.input.consumeHelp()) {
      this.toggleHelp();
      return;
    }

    if (this.helpVisible) {
      if (this.input.consumePause()) this.toggleHelp(false);
      this.input.clearQueued();
      return;
    }

    // ===== CUTSCENE STATE =====
    if (this.state === GAME_STATES.CUTSCENE) {
      const skip = this.input.consumeSkipCutscene() || !!this.input.consumeCanvasClick();
      this.cutscene.update(dt, skip);
      this.input.clearQueued();
      return;
    }

    // ===== WORLD MAP STATE =====
    if (this.state === GAME_STATES.WORLD_MAP) {
      this.worldMapUI.update(dt);
      const click = this.input.consumeCanvasClick();
      if (click) {
        const res = this.worldMapUI.handleClick(click.x, click.y, {
          unlockedLevel: this.unlockedLevel,
          starsByLevel: this.starsByLevel,
        });
        if (res) {
          if (res.type === 'play_level') this.startMap(res.levelIdx, false);
          else if (res.type === 'play_selected') this.startMap(this.worldMapUI.selectedLevelIdx, false);
          else if (res.type === 'shop') this.openShop();
          else if (res.type === 'freeplay') this.startFreeplay();
          else if (res.type === 'leaderboard') this.openLeaderboard(GAME_STATES.WORLD_MAP);
          else if (res.type === 'menu') this.openMenu();
          else if (res.type === 'locked') audio.shopError();
        }
      }
      if (this.input.consumePause()) this.openMenu();
      this.input.clearQueued();
      return;
    }

    // ===== SQUIRREL SHOP STATE =====
    if (this.state === GAME_STATES.SHOP) {
      this.shopUI.update(dt);
      const click = this.input.consumeCanvasClick();
      if (click) {
        const hit = this.shopUI.handleClick(click.x, click.y);
        if (hit) {
          if (hit.action === 'buy') this._buyShopItem(hit.itemId);
          else if (hit.action === 'world_map') this.openWorldMap(this.currentMapIndex);
          else if (hit.action === 'continue') this.startMap(this.currentMapIndex, true);
        }
      }
      if (this.input.consumePause()) this.openWorldMap(this.currentMapIndex);
      this.input.clearQueued();
      return;
    }

    if (this.input.consumePause()) {
      if (this.state === GAME_STATES.PLAYING) {
        this.pause();
        return;
      } else if (this.state === GAME_STATES.PAUSED) {
        this.resume();
        return;
      } else if (this.state === GAME_STATES.LEADERBOARD) {
        this._setOverlayState(
          this.prevStateBeforeLB === GAME_STATES.LEADERBOARD ? GAME_STATES.MENU : this.prevStateBeforeLB
        );
        return;
      } else if (this.state === GAME_STATES.ACHIEVEMENTS) {
        this._setOverlayState(
          this.prevStateBeforeAch === GAME_STATES.ACHIEVEMENTS ? GAME_STATES.MENU : this.prevStateBeforeAch
        );
        return;
      }
    }

    if (this.input.consumeRestart()) {
      if (
        this.state === GAME_STATES.PLAYING ||
        this.state === GAME_STATES.PAUSED ||
        this.state === GAME_STATES.GAMEOVER ||
        this.state === GAME_STATES.LEVEL_CLEAR
      ) {
        if (this.isFreeplay) this.startFreeplay();
        else this.startMap(this.currentMapIndex, false);
        return;
      }
    }

    if (this.input.consumeDebugSkip()) {
      this._debugSkip();
      return;
    }

    if (this.input.consumeFreeplayCatnip()) {
      this._triggerFreeplayCatnip();
    }

    if (this.state !== GAME_STATES.PLAYING) {
      this.input.clearQueued();
      return;
    }

    // Drop-in Co-op via Enter!
    if (!this.isCoop && this.input.consumeCoopJoin()) {
      this._joinCoopInGame();
    }

    // Freeplay endless waves
    if (this.isFreeplay) {
      this._updateFreeplay(dt);
    }

    // Update Players (P1 & optional P2 Welma)
    const p1View = this.input.createP1View(this.isCoop);
    const p2View = this.isCoop ? this.input.createP2View() : null;

    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      if (p.isDead) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          const partner = this.players.find((o) => o !== p && !o.isDead) || this.level.spawn;
          p.respawnAt(partner.x, partner.y - 10, 80);
          this.spawnParticles(p.x + 13, p.y + 15, '#74c0fc', 18, 160);
          this.addFloatingText(p.x + 13, p.y - 16, `${p.displayName} WRÓCIŁA!`, '#74c0fc');
        }
        continue;
      }
      const view = i === 0 ? p1View : p2View;
      p.update(dt, view, this.level, this.camera, this);
      if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
    }

    // Co-op Catch-up Teleport if lagging > 680px behind for 3 seconds
    const livingPlayers = this.players.filter((p) => !p.isDead);
    if (livingPlayers.length === 2) {
      const [a, b] = livingPlayers;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist > WELMA_CONFIG.catchupDistance) {
        this._lagTimer += dt;
        if (this._lagTimer >= WELMA_CONFIG.catchupDelay) {
          this._lagTimer = 0;
          const leader = a.x >= b.x ? a : b;
          const lagger = leader === a ? b : a;
          lagger.leaveBox();
          lagger.x = leader.x - leader.facing * 24;
          lagger.y = leader.y - 4;
          lagger.vx = 0;
          lagger.vy = 0;
          this.spawnParticles(lagger.x + 13, lagger.y + 15, '#74c0fc', 16, 150);
          this.addFloatingText(lagger.x + 13, lagger.y - 16, 'TELEPORT DO PARTNERA!', '#74c0fc');
        }
      } else {
        this._lagTimer = 0;
      }
    }

    // Update Midpoint Camera
    this.camera.update(dt, livingPlayers.length ? livingPlayers : this.player, this.level.pixelWidth, this.level.pixelHeight);

    // Checkpoints activation (any living player)
    for (const cp of this.level.checkpoints) {
      if (cp.active) continue;
      for (const p of livingPlayers) {
        if (rectsOverlap(p, { x: cp.x, y: cp.y, w: TILE_SIZE, h: TILE_SIZE })) {
          cp.active = true;
          this.level.activeCheckpoint = cp;
          audio.checkpoint();
          this.spawnParticles(cp.x + 16, cp.y + 16, '#74c0fc', 16, 140);
          this.addFloatingText(cp.x + 16, cp.y - 10, 'CHECKPOINT!', '#74c0fc');
          break;
        }
      }
    }

    // Boss Arena trigger (when leading player crosses triggerCol -> pull partner inside too!)
    if (this.level.bossArena && !this.level.arenaLocked && !this.level.bossDefeated) {
      const triggerX = this.level.bossArena.triggerCol * TILE_SIZE;
      const entered = livingPlayers.some((p) => p.x >= triggerX);
      if (entered) {
        // Pull lagging co-op partner cleanly inside the boss arena so gate never locks them out!
        for (const p of livingPlayers) {
          if (p.x < triggerX - 8) {
            p.x = triggerX + 12;
            p.y = (this.level.bossArena.floorRow - 1) * TILE_SIZE - p.h;
          }
        }
        this.level.lockArena(this.camera, this);
      }
    }

    // Update Traps
    this.level.updateTraps(dt, livingPlayers, this);
    if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;

    // Update Pickups & Treasure (+ Hero Skill Tree Magnet pull!)
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.update(dt);
      // Magnet pulls non-treasure pickups gently toward players with char_magnet!
      if (pk.type !== 'T') {
        for (const p of livingPlayers) {
          if (p.magnetRadius > 0) {
            const dx = p.x + p.w / 2 - (pk.x + pk.w / 2);
            const dy = p.y + p.h / 2 - (pk.y + pk.h / 2);
            const dist = Math.hypot(dx, dy);
            if (dist > 4 && dist <= p.magnetRadius) {
              const pull = 240 * dt;
              pk.x += (dx / dist) * pull;
              pk.y += (dy / dist) * pull;
              break;
            }
          }
        }
      }
      for (const p of livingPlayers) {
        if (rectsOverlap(p, pk)) {
          const isTreasure = pk.applyTo(p, this);
          this.pickups.splice(i, 1);
          if (isTreasure) {
            // Spawn PERŁA EXPRESS Transport Box!
            const bx = this.level.bossArena
              ? this.level.bossArena.treasureSpawnCol * TILE_SIZE
              : p.x + 24;
            this.level.spawnTransportBox(bx, p.y);
            audio.levelClear();
            this.addFloatingText(bx, p.y - 26, '📦 WSKOCZ DO PUDŁA PERŁA EXPRESS!', '#ffd43b');
          }
          break;
        }
      }
    }

    // Transport Box Entry -> Complete Level + Transport Cutscene -> Shop!
    if (this.level.transportBox) {
      const tb = this.level.transportBox;
      for (const p of livingPlayers) {
        if (rectsOverlap(p, tb)) {
          this._completeCurrentLevel();
          return;
        }
      }
    }

    // Update Player Bullets, Homing Rockets, Garlic Rounds & Flames
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.update(dt, this);
      const c = Math.floor((b.x + b.w / 2) / TILE_SIZE);
      const r = Math.floor((b.y + b.h / 2) / TILE_SIZE);

      if (b.life <= 0 || this.level.isSolidTile(c, r)) {
        if (b.explosive) {
          this.bullets.splice(i, 1);
          this.explodeAt(b.x + b.w / 2, b.y + b.h / 2, b.blastRadius, b.damage, b.selfDamage, true, false);
          if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
          continue;
        }
        if (!b.isFlame) this.spawnParticles(b.x + 3, b.y + 3, b.color, 4, 85);
        this.bullets.splice(i, 1);
        continue;
      }

      let consumed = false;

      // Hit regular enemies
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const en = this.enemies[j];
        if (!en || b.hitEntities.has(en)) continue;
        if (rectsOverlap(b, en)) {
          b.hitEntities.add(en);
          if (b.explosive) {
            this.bullets.splice(i, 1);
            this.explodeAt(b.x + b.w / 2, b.y + b.h / 2, b.blastRadius, b.damage, b.selfDamage, true, false);
            if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
            consumed = true;
            break;
          }

          if (b.burnDuration > 0) {
            applyBurnTo(en, b.burnDuration, b.burnInterval, b.burnDamage);
          }

          let dmg = b.damage;
          if (b.isGarlic && en.isBatLike) {
            dmg = Math.round(dmg * GARLIC_CONFIG.batDamageMult);
            en.stunTimer = Math.max(en.stunTimer || 0, GARLIC_CONFIG.stunDuration);
            this.addFloatingText(en.x + en.w / 2, en.y - 12, `CZOSNEK 3×!`, '#e5dbff');
            this.unlockAchievement('garlic_slayer');
          }

          this.spawnParticles(b.x + 3, b.y + 3, b.isGarlic ? '#d0bfff' : b.isFlame ? '#ff922b' : '#ffa94d', 5, 110);
          const wasWeak = en.maxHp <= 35;
          if (en.takeDamage(dmg)) {
            this.score += en.scoreValue;
            this.spawnParticles(en.x + en.w / 2, en.y + en.h / 2, '#51cf66', 14, 160);
            this.addFloatingText(en.x + en.w / 2, en.y - 6, `+${en.scoreValue}`, '#ffd43b');
            this.enemies.splice(j, 1);
            this.unlockAchievement('first_blood');
          }

          if (b.pierceRemaining > 0 && (b.isFlame || wasWeak || b.pierceRemaining >= 2)) {
            b.pierceRemaining--;
          } else {
            consumed = true;
            break;
          }
        }
      }

      // Hit active Boss
      if (!consumed && this.level.boss && this.level.boss.active && !this.level.boss.dead) {
        const boss = this.level.boss;
        if (!b.hitEntities.has(boss) && rectsOverlap(b, boss)) {
          b.hitEntities.add(boss);
          if (b.explosive) {
            this.bullets.splice(i, 1);
            this.explodeAt(b.x + b.w / 2, b.y + b.h / 2, b.blastRadius, b.damage, b.selfDamage, true, false);
            if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
            continue;
          }
          if (b.burnDuration > 0 && !boss.isInvulnerable) {
            applyBurnTo(boss, b.burnDuration, b.burnInterval, b.burnDamage);
          }
          this.spawnParticles(b.x + 3, b.y + 3, b.isGarlic ? '#d0bfff' : '#ffa94d', 6, 120);
          if (b.isGarlic && boss.isBatLike) this.unlockAchievement('garlic_slayer');
          if (boss.takeDamage(b.damage, this, { garlic: b.isGarlic })) {
            if (boss.type === 'super_dracula') this.unlockAchievement('chapter_1');
            this.level.onBossDefeated(this.camera, this);
          }
          consumed = true;
        }
      }

      if (consumed) this.bullets.splice(i, 1);
    }

    // Update Throwable Cat-Bombs & Super Cat Grenades
    for (let i = this.catBombs.length - 1; i >= 0; i--) {
      const cb = this.catBombs[i];
      if (!cb) continue;
      if (cb.update(dt, this.level)) {
        this.catBombs.splice(i, 1);
        this.explodeAt(
          cb.x + cb.w / 2,
          cb.y + cb.h / 2,
          cb.radius,
          cb.enemyDamage,
          cb.playerDamage,
          true,
          false,
          null,
          !!cb.isSuper
        );
        if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
      }
    }

    // Update Allied Black Rats
    for (let i = this.allies.length - 1; i >= 0; i--) {
      const ally = this.allies[i];
      if (!ally) continue;
      ally.update(dt, this.level, livingPlayers, this);
      if (ally.hp <= 0) {
        this.spawnParticles(ally.x + ally.w / 2, ally.y + ally.h / 2, '#adb5bd', 12, 130);
        this.addFloatingText(ally.x + 12, ally.y - 8, 'SZCZUR POLEGŁ!', '#adb5bd');
        this.allies.splice(i, 1);
      }
    }

    // Update Enemies (Mouse, Cucumber, Spider, MiniBat, ObeseCat, Onion) + Burn + Catnip Aura
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      if (!en) continue;

      if (tickBurn(en, dt, this)) {
        this.score += en.scoreValue;
        this.spawnParticles(en.x + en.w / 2, en.y + en.h / 2, '#ff922b', 14, 150);
        this.addFloatingText(en.x + en.w / 2, en.y - 6, `+${en.scoreValue}`, '#ffd43b');
        this.enemies.splice(i, 1);
        continue;
      }

      if (en.type === 'mouse') {
        en.update(dt, this.level);
      } else {
        en.update(dt, this.level, livingPlayers, this);
      }

      if (en._catnipCd > 0) en._catnipCd = Math.max(0, en._catnipCd - dt);
      let enemyKilled = false;

      for (const p of livingPlayers) {
        if (p.hasCatnip && (!en._catnipCd || en._catnipCd <= 0)) {
          const auraBox = { x: p.x - 6, y: p.y - 6, w: p.w + 12, h: p.h + 12 };
          if (rectsOverlap(auraBox, en)) {
            en._catnipCd = CATNIP_CONFIG.contactCooldown;
            audio.catnipZap();
            this.spawnParticles(en.x + en.w / 2, en.y + en.h / 2, '#38d9a9', 8, 130);
            this.addFloatingText(en.x + en.w / 2, en.y - 8, `${CATNIP_CONFIG.contactDamage}!`, '#38d9a9');
            if (en.takeDamage(CATNIP_CONFIG.contactDamage)) {
              this.score += en.scoreValue;
              this.spawnParticles(en.x + en.w / 2, en.y + en.h / 2, '#51cf66', 14, 160);
              this.enemies.splice(i, 1);
              enemyKilled = true;
              break;
            }
          }
        }
        if (!p.isHiddenInBox && rectsOverlap(p, en)) {
          this.damagePlayer(en.damage, true, p);
          if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
        }
      }
      if (enemyKilled) continue;
    }

    // Update Active Boss + Burn + Catnip Aura
    if (this.level.boss && this.level.boss.active && !this.level.boss.dead) {
      const boss = this.level.boss;
      if (boss._catnipCd > 0) boss._catnipCd = Math.max(0, boss._catnipCd - dt);
      if (tickBurn(boss, dt, this)) {
        this.level.onBossDefeated(this.camera, this);
      } else {
        boss.update(dt, livingPlayers, this.level, this);
        for (const p of livingPlayers) {
          if (p.hasCatnip && (!boss._catnipCd || boss._catnipCd <= 0)) {
            const auraBox = { x: p.x - 6, y: p.y - 6, w: p.w + 12, h: p.h + 12 };
            if (rectsOverlap(auraBox, boss)) {
              boss._catnipCd = 0.35;
              audio.catnipZap();
              this.spawnParticles(p.x + 13, p.y + 15, '#38d9a9', 8, 140);
              if (boss.takeDamage(CATNIP_CONFIG.bossContactDamage, this)) {
                this.level.onBossDefeated(this.camera, this);
                break;
              }
            }
          }
          if (!boss.dead && rectsOverlap(p, boss)) {
            const dmg =
              boss.aiState === 'leap'
                ? boss.slamDamage || boss.contactDamage
                : boss.aiState === 'dash'
                  ? boss.dashDamage || boss.contactDamage
                  : boss.contactDamage;
            this.damagePlayer(dmg, true, p);
            if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
          }
        }
      }
    }

    // Update Enemy & Boss Projectiles (including Onion Corrosive Tear-Gas Clouds!)
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      if (!ep) continue;
      if (ep.type === 'bouncing_ball') ep.update(dt, this.level);
      else ep.update(dt);

      const c = Math.floor((ep.x + ep.w / 2) / TILE_SIZE);
      const r = Math.floor((ep.y + ep.h / 2) / TILE_SIZE);
      const hitWall = this.level.isSolidTile(c, r);

      if (ep.type === 'tear_gas') {
        ep.tickAccum = (ep.tickAccum || 0) + dt;
        const tickInterval = ep.isCorrosive ? ENEMY_CONFIG.onion.gasTick : 0.7;
        if (ep.tickAccum >= tickInterval) {
          ep.tickAccum -= tickInterval;
          for (const p of livingPlayers) {
            if (p.isHiddenInBox) continue; // Protective Cardboard Box gives 100% gas immunity!
            const dist = Math.hypot(p.x + p.w / 2 - ep.cx, p.y + p.h / 2 - ep.cy);
            if (dist <= ep.radius) {
              this.damagePlayer(ep.damage, true, p);
              if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
            }
          }
        }
        if (ep.life <= 0) this.enemyProjectiles.splice(i, 1);
      } else if (ep.type === 'poison_spit') {
        const hitP = livingPlayers.find((p) => !p.isHiddenInBox && rectsOverlap(ep, p));
        if (hitP) {
          this.enemyProjectiles.splice(i, 1);
          this.spawnParticles(ep.x + 5, ep.y + 5, '#51cf66', 10, 120);
          this.damagePlayer(ep.damage, true, hitP);
          if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
          const sc = ENEMY_CONFIG.spider;
          hitP.applyPoison(sc.poisonDuration, sc.poisonTickInterval, sc.poisonTickDamage);
        } else if (ep.life <= 0 || hitWall) {
          this.spawnParticles(ep.x + 5, ep.y + 5, '#51cf66', 6, 80);
          this.enemyProjectiles.splice(i, 1);
        }
      } else if (ep.type === 'shockwave') {
        const hitP = livingPlayers.find((p) => rectsOverlap(ep, p));
        if (hitP) {
          this.enemyProjectiles.splice(i, 1);
          this.damagePlayer(ep.damage, true, hitP);
          if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
        } else if (ep.life <= 0 || hitWall) {
          this.spawnParticles(ep.x + 12, ep.y + 8, '#ff922b', 6, 90);
          this.enemyProjectiles.splice(i, 1);
        }
      } else {
        const hitP = livingPlayers.find((p) => !p.isHiddenInBox && rectsOverlap(ep, p));
        let hitOtherEnemy = false;
        if ((ep.age || 0) >= 0.14) {
          for (const en of this.enemies) {
            if (en !== ep.owner && rectsOverlap(ep, en)) {
              hitOtherEnemy = true;
              break;
            }
          }
        }
        if (ep.life <= 0 || hitWall || hitP || hitOtherEnemy) {
          const cx = ep.x + ep.w / 2;
          const cy = ep.y + ep.h / 2;
          const isOnion = ep.type === 'bouncing_ball' && ep.style === 'onion';
          const ignoreSelf = (ep.age || 0) < 0.35 ? ep.owner : null;
          const friendlyFireDmg = Math.round((ep.damage || 20) * 0.9);
          this.enemyProjectiles.splice(i, 1);
          if (isOnion) {
            this.enemyProjectiles.push(new TearGasCloud(cx, cy, 10, 86, 3.2, true));
          }
          this.explodeAt(cx, cy, ep.splashRadius || 64, friendlyFireDmg, ep.damage, false, true, ignoreSelf);
          if (this._resetThisTick || this.state !== GAME_STATES.PLAYING) return;
        }
      }
    }

    // Update Particles & Floating Texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.vy += 420 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 26 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    if (this.state === GAME_STATES.CUTSCENE) {
      this.cutscene.render(ctx);
      ctx.restore();
      return;
    }

    if (this.state === GAME_STATES.WORLD_MAP) {
      this.worldMapUI.render(ctx, {
        unlockedLevel: this.unlockedLevel,
        starsByLevel: this.starsByLevel,
        score: this.score,
        treasures: this.treasures,
        isCoop: this.isCoop,
      });
      this.achievements.renderToast(ctx);
      ctx.restore();
      return;
    }

    if (this.state === GAME_STATES.SHOP) {
      const p1 = this.player;
      this.shopUI.render(ctx, {
        score: this.score,
        treasures: this.treasures,
        upgrades: this.upgrades,
        garlicAmmo: p1 ? p1.garlicAmmo : this.teamGarlicBonus,
        invincibilitySnacks: p1 ? p1.invincibilitySnacks : this.teamInvincBonus,
        superGrenades: p1 ? p1.superGrenades : this.teamSuperGrenades,
        hasNextLevel: this.currentMapIndex < MAPS.length,
      });
      this.achievements.renderToast(ctx);
      ctx.restore();
      return;
    }

    // Standard Gameplay / Menu Preview Background
    this.level.renderBackground(ctx, this.camera, VIEWPORT.width, VIEWPORT.height, this.time);

    ctx.save();
    ctx.translate(-this.camera.renderX, -this.camera.renderY);

    this.level.renderTiles(ctx, this.camera, VIEWPORT.width, VIEWPORT.height);

    for (const pk of this.pickups) pk.render(ctx, this.time);
    for (const ally of this.allies) ally.render(ctx);
    for (const en of this.enemies) en.render(ctx);

    if (this.level.boss && !this.level.boss.dead) {
      this.level.boss.render(ctx);
    }

    for (const cb of this.catBombs) cb.render(ctx);
    for (const b of this.bullets) b.render(ctx);
    for (const ep of this.enemyProjectiles) ep.render(ctx);

    const p1View = this.input.createP1View(this.isCoop);
    const p2View = this.isCoop ? this.input.createP2View() : null;
    for (let i = 0; i < this.players.length; i++) {
      this.players[i].render(ctx, i === 0 ? p1View : p2View, this.camera, this.isCoop);
    }

    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // Cheerful Cat & Rabbit Ghosts floating playfully out of lava!
    for (const g of this.ghosts) {
      g.render(ctx);
    }

    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = '#000';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;

    ctx.restore();

    if (
      this.state !== GAME_STATES.MENU &&
      this.state !== GAME_STATES.LEADERBOARD &&
      this.state !== GAME_STATES.ACHIEVEMENTS
    ) {
      this.hud.render(ctx, {
        players: this.players,
        player: this.player,
        level: this.level,
        difficulty: this.difficulty,
        score: this.score,
        treasures: this.treasures,
        mapIndex: this.currentMapIndex,
        totalMaps: MAPS.length,
        time: this.time,
        alliesCount: this.allies.length,
        enemiesCount: this.enemies.length,
        isCoop: this.isCoop,
        connectedGamepads: this.input.connectedGamepads,
      });
    }

    // Golden retro achievement toast banner on top of everything!
    this.achievements.renderToast(ctx);

    ctx.restore();
  }

  _startLoop() {
    let lastTime = performance.now();
    let accumulator = 0;

    const frame = (now) => {
      requestAnimationFrame(frame);
      const frameDt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      accumulator += frameDt;

      try {
        while (accumulator >= FIXED_DT) {
          this.update(FIXED_DT);
          accumulator -= FIXED_DT;
        }
        this.render();
      } catch (err) {
        console.error('Perła Dangerous loop error:', err);
      }
    };

    requestAnimationFrame(frame);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__perlaGame = new Game();
});
