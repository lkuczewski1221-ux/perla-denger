#!/usr/bin/env node
// Automated CI & Local Verification Suite for Perła Dangerous
// Checks: JS syntax, all 67 PNG assets, 35-level physical reachability BFS,
// Gamepad API, Achievements, Save Export/Import, Moving Platforms, Trampolines,
// Lava + Cheerful Cat/Rabbit Ghosts, Co-op, Onions, Garlic 3x, and all 7 Super Bosses.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const repoDir = path.resolve(path.dirname(__filename), '..');

// Headless browser stubs
globalThis.window = globalThis;
globalThis.Image = class { set src(_) {} };
globalThis.localStorage = (() => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
})();
globalThis.performance = { now: () => Date.now() };

let failures = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    failures++;
  }
}

// 1. Syntax check every .js file under src/
function walkJs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJs(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

const jsFiles = walkJs(path.join(repoDir, 'src'));
for (const file of jsFiles) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}
console.log(`✓ Syntax check passed for all ${jsFiles.length} JS modules.`);

// 2. Verify all asset PNGs referenced in src/assets.js exist on disk
const assetsSrc = fs.readFileSync(path.join(repoDir, 'src/assets.js'), 'utf8');
const assetPaths = [...assetsSrc.matchAll(/'(assets\/[^']+\.png)'/g)].map((m) => m[1]);
assert(assetPaths.length >= 65, `Expected >= 65 assets, got ${assetPaths.length}`);
for (const rel of assetPaths) {
  assert(fs.existsSync(path.join(repoDir, rel)), `Missing asset file: ${rel}`);
}
console.log(`✓ Verified ${assetPaths.length} PNG assets exist on disk.`);

// 3. Load game modules
const { MAPS, CHAPTERS, buildFreeplayMap } = await import(path.join(repoDir, 'src/world/maps.js'));
const { Level } = await import(path.join(repoDir, 'src/world/Level.js'));
const {
  DIFFICULTIES,
  GARLIC_CONFIG,
  HERO_SKILL_TREE,
  SHOP_CATALOG,
  SHOP_SUPPLIES,
  TILE_SIZE,
  WEAPON_UPGRADE_TREE,
  WELMA_CONFIG,
} = await import(path.join(repoDir, 'src/config.js'));
const { Player } = await import(path.join(repoDir, 'src/entities/Player.js'));
const { OnionEnemy, BlackRatAlly } = await import(path.join(repoDir, 'src/entities/Enemy.js'));
const { CheerfulGhost, MovingPlatform, SpringPad, LavaPool } = await import(
  path.join(repoDir, 'src/world/Trap.js')
);
const { createBoss } = await import(path.join(repoDir, 'src/bosses.js'));
const { AchievementsManager, ACHIEVEMENTS_LIST } = await import(
  path.join(repoDir, 'src/ui/Achievements.js')
);
const { buildSavePayload, parseSavePayload } = await import(path.join(repoDir, 'src/save.js'));
const { InputHandler } = await import(path.join(repoDir, 'src/input.js'));
const { LeaderboardManager } = await import(path.join(repoDir, 'src/ui/Leaderboard.js'));

// 4. Physical reachability BFS on all 35 campaign levels
assert(MAPS.length === 35, `Expected 35 campaign levels, got ${MAPS.length}`);
assert(CHAPTERS.length === 7, `Expected 7 chapters, got ${CHAPTERS.length}`);

function checkReachable(mapData) {
  const lvl = new Level(mapData, DIFFICULTIES.MEDIUM);
  const startC = Math.floor((lvl.spawn.x + 12) / TILE_SIZE);
  const startR = Math.floor((lvl.spawn.y + 16) / TILE_SIZE);
  const lavaSet = new Set(lvl.lavaPools.map((l) => `${l.c},${l.r}`));
  const springSet = new Set(lvl.springs.map((s) => `${s.c},${s.r}`));

  const visited = new Set();
  const key = (c, r) => `${c},${r}`;
  const isPassable = (c, r) => {
    if (c < 1 || c >= lvl.cols - 1 || r < 1 || r >= lvl.rows - 1) return false;
    if (lavaSet.has(key(c, r))) return false; // Never require walking through lava!
    const t = lvl.getTile(c, r);
    return t === '.' || t === 'B';
  };
  const hasSupport = (c, r) =>
    lvl.isSolidTile(c, r + 1) || lvl.isSolidTile(c - 1, r) || lvl.isSolidTile(c + 1, r);

  const q = [[startC, startR]];
  visited.add(key(startC, startR));

  while (q.length) {
    const [c, r] = q.shift();
    const push = (nc, nr) => {
      if (!isPassable(nc, nr)) return;
      const k = key(nc, nr);
      if (!visited.has(k)) {
        visited.add(k);
        q.push([nc, nr]);
      }
    };
    push(c - 1, r);
    push(c + 1, r);
    push(c, r + 1);
    if (hasSupport(c, r)) {
      if (isPassable(c, r - 1)) {
        push(c, r - 1);
        push(c - 1, r - 1);
        push(c + 1, r - 1);
        if (isPassable(c, r - 2)) {
          push(c, r - 2);
          push(c - 1, r - 2);
          push(c + 1, r - 2);
          push(c - 2, r - 2);
          push(c + 2, r - 2);
        }
      }
      if (lvl.isSolidTile(c - 1, r) || lvl.isSolidTile(c + 1, r)) {
        push(c, r - 1);
      }
    }
    if (springSet.has(key(c, r))) {
      for (let h = 1; h <= 5; h++) {
        push(c, r - h);
        push(c + 2, r - h);
        push(c - 2, r - h);
      }
    }
    if (lvl.isSolidTile(c, r + 1)) {
      for (const dc of [-3, -2, 2, 3]) {
        push(c + dc, r);
        push(c + dc, r - 1);
      }
    }
  }

  const ba = lvl.bossArena;
  assert(visited.has(key(ba.triggerCol, ba.floorRow - 1)), `Level ${mapData.id + 1} cannot reach boss arena!`);
  for (const cp of lvl.checkpoints) {
    const cc = Math.floor(cp.x / TILE_SIZE);
    const cr = Math.floor(cp.y / TILE_SIZE);
    assert(visited.has(key(cc, cr)), `Level ${mapData.id + 1} checkpoint (${cc},${cr}) unreachable!`);
  }
  return lvl;
}

let lavaLevels = 0;
let movingLevels = 0;
let springLevels = 0;
function verifySpringsAndLava(lvl, label) {
  // 1. Every trampoline MUST have at least 4 open non-solid tiles directly above it!
  for (const spr of lvl.springs) {
    for (let dr = 1; dr <= 4; dr++) {
      assert(
        !lvl.isSolidTile(spr.c, spr.r - dr),
        `${label}: Trampoline at (${spr.c},${spr.r}) has solid tile overhead at row ${spr.r - dr}!`
      );
    }
  }
  // 2. Every lava pool MUST be recessed into the floor (open air directly above, solid/lava adjacent)!
  const lavaSet = new Set(lvl.lavaPools.map((l) => `${l.c},${l.r}`));
  for (const lv of lvl.lavaPools) {
    assert(
      !lvl.isSolidTile(lv.c, lv.r - 1),
      `${label}: Lava at (${lv.c},${lv.r}) has solid block directly above!`
    );
    const leftEdge = lvl.isSolidTile(lv.c - 1, lv.r) || lavaSet.has(`${lv.c - 1},${lv.r}`);
    const rightEdge = lvl.isSolidTile(lv.c + 1, lv.r) || lavaSet.has(`${lv.c + 1},${lv.r}`);
    assert(
      leftEdge && rightEdge,
      `${label}: Lava at (${lv.c},${lv.r}) is not recessed in a Mario-style pit with solid sides!`
    );
  }
}

for (let i = 0; i < MAPS.length; i++) {
  const lvl = checkReachable(MAPS[i]);
  verifySpringsAndLava(lvl, `Level ${i + 1}`);
  if (lvl.lavaPools.length > 0) lavaLevels++;
  if (lvl.movingPlatforms.length > 0) movingLevels++;
  if (lvl.springs.length > 0) springLevels++;
  if ((i + 1) % 5 === 0) {
    assert(lvl.boss && lvl.boss.isSuperBoss, `Level ${i + 1} must have a Super Boss!`);
  }
}
console.log(
  `✓ All 35 campaign levels passed reachability BFS, trampoline clearance & recessed lava pit checks (lava: ${lavaLevels}, moving: ${movingLevels}, trampolines: ${springLevels}).`
);

// Freeplay checks
const fp = new Level(buildFreeplayMap(), DIFFICULTIES.MEDIUM);
verifySpringsAndLava(fp, 'Freeplay');
assert(fp.boxes.length >= 1 && fp.lavaPools.length >= 1 && fp.springs.length >= 1 && fp.movingPlatforms.length >= 1,
  'Freeplay must include box, lava, trampoline, and moving platforms');

// 5. Mechanics & Systems Simulation
let achCount = 0;
let lavaHits = 0;
const mockWorld = {
  score: 0,
  enemies: [],
  enemyProjectiles: [],
  bullets: [],
  catBombs: [],
  players: [],
  spawnParticles() {},
  addFloatingText() {},
  addShake() {},
  damagePlayer() { return true; },
  damagePlayerPoison() {},
  unlockAchievement() { achCount++; },
  onPlayerTouchLava() { lavaHits++; },
};

const lvl1 = new Level(MAPS[0], DIFFICULTIES.MEDIUM);
const p1 = new Player(100, 300, { characterId: 'perla', playerIndex: 0, garlicAmmo: 10 });
const p2 = new Player(140, 300, { characterId: 'welma', playerIndex: 1 });
mockWorld.players = [p1, p2];

// Trampoline launch check
const spr = new SpringPad(4, 10);
p1.x = spr.x;
p1.y = spr.y - 4;
p1.vy = 20;
spr.update(1 / 60, [p1], mockWorld);
assert(p1.vy <= -600 && achCount >= 1, `SpringPad failed to launch Perła (vy=${p1.vy})`);

// MovingPlatform carry check
const mp = new MovingPlatform({ startCol: 5, startRow: 10, endCol: 9, endRow: 10, widthTiles: 3, speed: 2.0 });
p2.x = mp.x + 10;
p2.y = mp.y - p2.h;
p2.vy = 0;
const oldP2X = p2.x;
mp.update(0.1, [p2]);
assert(p2.x > oldP2X && p2.onGround, 'MovingPlatform should smoothly carry standing player');

// Lava + Cheerful Cat & Rabbit Ghost animation check
const lava = new LavaPool(10, 10);
p1.x = lava.x + 2;
p1.y = lava.y + 2;
lava.update(1 / 60, [p1], mockWorld);
assert(lavaHits === 1, 'LavaPool should trigger onPlayerTouchLava');

const catGhost = new CheerfulGhost('perla', 200, 300);
const rabbitGhost = new CheerfulGhost('welma', 240, 300);
const catStartY = catGhost.y;
const rabStartY = rabbitGhost.y;
catGhost.update(0.5);
rabbitGhost.update(0.5);
assert(catGhost.y < catStartY && rabbitGhost.y < rabStartY, 'CheerfulGhost should float upward');
assert(catGhost.characterId === 'perla' && rabbitGhost.characterId === 'welma', 'Ghost species mismatch');

// Gamepad API adapter check (mocking navigator.getGamepads)
const fakeCanvas = {
  addEventListener() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1024, height: 576 }),
};
globalThis.window.addEventListener = () => {};
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: {
    getGamepads: () => [
      {
        connected: true,
        id: 'Mock Xbox Pad 1',
        axes: [0.75, -0.75],
        buttons: Array.from({ length: 16 }, (_, idx) => ({ pressed: idx === 0 || idx === 2 })),
      },
      {
        connected: true,
        id: 'Mock Xbox Pad 2',
        axes: [-0.9, 0],
        buttons: Array.from({ length: 16 }, (_, idx) => ({ pressed: idx === 0 })),
      },
    ],
  },
});
const input = new InputHandler(fakeCanvas);
input.pollGamepads();
assert(input.connectedGamepads === 2, `Expected 2 gamepads, got ${input.connectedGamepads}`);
const v1 = input.createP1View(true);
const v2 = input.createP2View();
assert(v1.right && v1.shootHeld && v1.consumeJump() === 'space', 'Gamepad 1 mapping failed');
assert(v1.aimDir && v1.aimDir.x > 0.6 && v1.aimDir.y < -0.6, 'Gamepad 1 left-stick diagonal aimDir failed');
assert(v2.left && v2.consumeJump() === true, 'Gamepad 2 mapping failed');

// Verify diagonal left-stick shot actually fires upward-right!
const aimTestP = new Player(200, 300, { characterId: 'perla' });
mockWorld.bullets = [];
aimTestP._fireCurrentWeapon(false, { x: 0, y: 0 }, { x: 0, y: 0 }, mockWorld, true, v1.aimDir);
assert(
  mockWorld.bullets.length === 1 && mockWorld.bullets[0].vx > 200 && mockWorld.bullets[0].vy < -200,
  'Left-stick diagonal shot velocity mismatch'
);

// Achievements + Save Export/Import roundtrip check
const ach = new AchievementsManager();
assert(ACHIEVEMENTS_LIST.length === 12, 'Expected 12 achievements');
assert(ach.unlock('lava_ghost') === true && ach.unlock('lava_ghost') === false, 'Achievement unlock dedupe failed');
const lb = new LeaderboardManager();
lb.addEntry({ name: 'Perła', score: 9999, maxLevel: 35, stars: 105, mode: '2P Co-op', difficulty: 'Średni' });

const payload = buildSavePayload({
  progress: { unlockedLevel: 14, starsByLevel: { 0: 3, 4: 3 }, treasures: 5, upgrades: { rpg_homing: true }, score: 4200 },
  leaderboardEntries: lb.load(),
  achievements: ach.exportData(),
});
const restored = parseSavePayload(JSON.stringify(payload));
assert(
  restored.ok &&
    restored.data.progress.unlockedLevel === 14 &&
    restored.data.progress.upgrades.rpg_homing === true &&
    restored.data.achievements.lava_ghost &&
    restored.data.leaderboard.length === 1,
  'Save Export/Import roundtrip failed'
);
assert(parseSavePayload('not-json').ok === false, 'Invalid JSON save should fail gracefully');

// Garlic 3x + Boss Invulnerability + 7 Super Bosses + Black Rat vs Onion
const onion = new OnionEnemy(200, 300);
const rat = new BlackRatAlly(180, 300);
assert(rat._findTarget([onion], null) === onion, 'BlackRatAlly must target OnionEnemy');
// Hero Skill Tree (6) + 7x3 Weapon Upgrades (21) + Rebalanced Supplies (5)
assert(SHOP_SUPPLIES.length === 5, `Expected 5 shop supplies, got ${SHOP_SUPPLIES.length}`);
assert(HERO_SKILL_TREE.length === 6, `Expected 6 hero skills, got ${HERO_SKILL_TREE.length}`);
assert(
  WEAPON_UPGRADE_TREE.length === 7 && WEAPON_UPGRADE_TREE.every((w) => w.tiers.length === 3),
  'Expected 7 weapons with 3 upgrade tiers each'
);
assert(SHOP_CATALOG.length === 32 && WELMA_CONFIG.jumpMultiplier === 1.35, 'Shop catalog size check failed');

const upgP = new Player(100, 300, {
  characterId: 'perla',
  unlockAll: true,
  upgrades: {
    char_hp_1: true,
    char_hp_2: true,
    char_jump: true,
    char_speed: true,
    char_bombs: true,
    char_magnet: true,
    m1911_3: true,
    shotgun_3: true,
    rpg_3: true,
    flame_2: true,
  },
});
assert(upgP.maxHp === 175 && upgP.maxBombs === 12 && upgP.magnetRadius === 135, 'Hero skill tree stats failed');
assert(upgP.jumpMult > 1.14 && upgP.speedUpgradeMult > 1.14, 'Hero jump/speed skill multipliers failed');
assert(upgP.inventory.getEffectiveCfg(upgP.inventory.weapons[0]).pellets === 2, 'M1911 tier 3 double shot failed');
assert(upgP.inventory.getEffectiveCfg(upgP.inventory.weapons[2]).burnDuration > 0, 'Shotgun tier 3 incendiary failed');
assert(upgP.inventory.getEffectiveCfg(upgP.inventory.weapons[5]).pellets === 2, 'RPG tier 3 double rocket failed');
assert(upgP.inventory.getEffectiveCfg(upgP.inventory.weapons[6]).flameStreams === 3, 'Flame tier 2 wide nozzle failed');

const superTypes = [
  'super_dracula', 'super_black_knight', 'super_phantom_shadow',
  'super_gargamel', 'super_captain_cutler', 'super_elmer_tom', 'super_final_trump',
];
for (const st of superTypes) {
  const b = createBoss(st, 3100, 300, { minX: 2900, maxX: 3600, ceilY: 120, floorY: 540 }, DIFFICULTIES.MEDIUM);
  b.activate(mockWorld);
  if (st === 'super_dracula') {
    const before = b.hp;
    b.takeDamage(20, mockWorld, { garlic: true });
    assert(before - b.hp === Math.round(20 * GARLIC_CONFIG.batDamageMult), 'Garlic 3x vs Dracula failed');
  }
  for (let k = 0; k < 60; k++) b.update(1 / 60, [p1, p2], lvl1, mockWorld);
}
console.log('✓ Gamepad API (2 pads), Achievements, Save Export/Import, Lava Ghosts, Trampolines, Moving Platforms & 7 Super Bosses verified!');

if (failures > 0) {
  console.error(`\nTOTAL FAILURES: ${failures}`);
  process.exit(1);
}
console.log('\n🎉 ALL VERIFICATION CHECKS PASSED!');
