// 7 Campaign Maps (116x22) + Freeplay Sandbox Arena (32x18)
// Every jumpable platform step is <= 2 tiles (64px; Perła's jump height is ~84px).
//
// Legend:
// '#' = Solid tile           | 'B' = Cracked destructible wall (Cat-Bomb / RPG)
// 'X' = Crumbling tile       | '^' = Pressure-plate spikes
// 'P' = Player spawn         | 'K' = Checkpoint (cat bed)
// 'm' = Mouse                | 'g' = Cucumber
// 's' = Spider               | 'v' = Mini-Bat (flying melee diver)
// 'o' = Obese Rolling Cat    | 'b' = Black Rat Ally
// 'f' = Cat Food (+22 HP)    | 'r' = Fish (+12 HP)
// 'n' = Catnip (8s buff)     | 'a' = Ammo crate
// 'k' = Kitten Basket (+2)   | 'e' = Easy-mode bonus supplies
// 'S' = Defense Shield       | 'W' = Wings (flight for level)
// 'z' = Snack (random bonus) | '2'..'7' = Weapon crates (7 = secret Flamethrower!)

function makeCanvas(cols, rows) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill('.'));

  const set = (c, r, ch) => {
    if (r >= 0 && r < rows && c >= 0 && c < cols) grid[r][c] = ch;
  };
  const rect = (c1, r1, c2, r2, ch = '#') => {
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) set(c, r, ch);
    }
  };
  const plat = (c1, c2, r, ch = '#') => rect(c1, r, c2, r, ch);
  const wall = (c, r1, r2, ch = '#') => rect(c, r1, c, r2, ch);

  plat(0, cols - 1, 0, '#');
  plat(0, cols - 1, rows - 1, '#');
  wall(0, 0, rows - 1, '#');
  wall(cols - 1, 0, rows - 1, '#');

  return {
    grid,
    set,
    rect,
    plat,
    wall,
    carveBossArena(gateCol, ceilRow, floorRow) {
      rect(gateCol + 1, ceilRow + 1, cols - 2, floorRow - 1, '.');
      plat(gateCol, cols - 1, ceilRow, '#');
      plat(gateCol, cols - 1, floorRow, '#');
      if (floorRow < rows - 1) rect(gateCol, floorRow + 1, cols - 2, rows - 1, '#');
      wall(gateCol, 1, floorRow - 5, '#');
      for (let r = floorRow - 4; r <= floorRow - 1; r++) set(gateCol, r, '.');
    },
    toStrings() {
      return grid.map((row) => row.join(''));
    },
  };
}

// ============================================================================
// FREEPLAY SANDBOX ARENA (32 cols x 18 rows = 1024 x 576 px — exact single-screen!)
// 6 asymmetrically arranged floating platforms:
// Left col: upper (r=7) + lower (r=13)
// Center: higher (r=9) + lower (r=14)
// Right col: upper (r=6) + lower (r=12)
// ============================================================================
export function buildFreeplayMap() {
  const C = 32;
  const R = 18;
  const b = makeCanvas(C, R);

  // Left column platforms
  b.plat(3, 8, 7, '#');
  b.plat(2, 8, 13, '#');
  // Center platforms
  b.plat(13, 18, 9, '#');
  b.plat(12, 19, 14, '#');
  // Right column platforms
  b.plat(23, 28, 6, '#');
  b.plat(24, 29, 12, '#');

  // Spawn Perła center-bottom + starting powers, secret Flamethrower & 2 Black Rat allies
  b.set(15, 16, 'P');
  b.set(6, 16, 'b');
  b.set(25, 16, 'b');
  b.set(5, 6, 'W');   // Wings on upper-left platform
  b.set(25, 5, 'S');  // Defense Shield on upper-right platform
  b.set(15, 8, 'z');  // Snack on center-high platform
  b.set(15, 13, '7'); // Flamethrower showcase pickup on center-low platform
  b.set(5, 12, 'a');
  b.set(26, 11, 'k');
  b.set(11, 16, 'H'); // Protective Cardboard Box!
  b.set(20, 16, 'u'); // Rare Garlic Ammo!
  b.set(10, 16, 'J'); // Bouncy Trampoline in wide-open sky lane (zero platform overhead!)
  // Mario-style recessed Lava Pit carved into floor (row 17)!
  b.set(26, 17, 'L');
  b.set(27, 17, 'L');
  b.set(28, 17, 'L');

  return {
    id: -1,
    isFreeplay: true,
    name: 'FREEPLAY: Arena Treningowa',
    subtitle: 'Nieskończone fale • Klawisz C = Kocimiętka • Wszystkie bronie',
    treasureName: 'Sandbox',
    treasureStyle: 'yarn',
    theme: 'city',
    palette: {
      skyTop: '#0d152b',
      skyBottom: '#1f193d',
      tileBase: '#374159',
      tileTop: '#4c5b7d',
      tileHighlight: '#7c8fb8',
      tileBorder: '#161b29',
      crackedBase: '#6b4c57',
      crumbleBase: '#8c6d53',
      accent: '#38d9a9',
    },
    grid: b.toStrings(),
    boulders: [],
    movingPlatforms: [
      { startCol: 9, startRow: 10, endCol: 12, endRow: 10, widthTiles: 2, speed: 1.5, phase: 0 },
      { startCol: 20, startRow: 10, endCol: 23, endRow: 10, widthTiles: 2, speed: 1.5, phase: 3.14 },
    ],
    bossArena: null,
  };
}

// ============================================================================
// MAP 1: WIOSKA (Village) — Boss: GRUBY KOT
// ============================================================================
function buildVillageMap() {
  const C = 116;
  const R = 22;
  const b = makeCanvas(C, R);
  b.rect(1, 17, 92, 20, '#');

  b.set(3, 16, 'P');
  b.set(6, 16, 'b'); // Friendly Black Rat ally!
  b.wall(10, 15, 16, '#');
  b.set(14, 16, 'm');
  b.set(18, 16, '^');
  b.plat(16, 21, 15, '#');
  b.set(18, 14, 'a');
  b.plat(22, 28, 13, '#');
  b.set(25, 12, 'm');
  b.plat(25, 31, 11, '#');
  b.set(28, 10, '2'); // REVOLVER
  b.set(23, 16, 'm');
  b.set(27, 16, 'z'); // Snack!

  b.rect(31, 17, 48, 20, '.');
  b.plat(35, 48, 17, '#');
  b.plat(31, 33, 19, '#');
  b.set(37, 20, 'm');
  b.set(40, 20, 'f');
  b.wall(43, 18, 20, '#');
  b.set(43, 19, 'B');
  b.set(43, 20, 'B');
  b.set(45, 20, 'n');
  b.set(47, 20, 'S'); // Defense Shield secret!
  b.set(36, 16, 'k');

  b.plat(38, 43, 15, '#');
  b.set(41, 14, 'm');
  b.plat(45, 51, 13, 'X');
  b.set(48, 12, 'a');
  b.set(49, 16, '^');
  b.set(53, 16, 'K');
  b.set(55, 16, 'e');

  b.plat(58, 63, 15, '#');
  b.set(60, 14, 'm');
  b.plat(65, 71, 13, '#');
  b.set(68, 12, '3'); // SHOTGUN
  b.plat(65, 71, 11, '#');
  b.wall(72, 7, 12, '#');
  b.set(72, 11, 'B');
  b.set(72, 12, 'B');
  b.plat(73, 79, 13, '#');
  b.set(76, 12, 'f');
  b.set(78, 12, 'z');

  b.rect(63, 17, 75, 19, '.');
  b.plat(65, 73, 17, 'X');
  b.set(67, 19, 'r');
  b.set(70, 19, 'm');
  b.plat(74, 75, 19, '#');

  b.plat(79, 84, 15, '#');
  b.set(82, 14, 'm');
  b.set(81, 16, '^');
  b.set(12, 16, 'J'); // Bouncy Trampoline in open sky lane!
  // Mario-style recessed Lava Pit carved into floor (row 17, solid stone below & sides at col 76 & 79)!
  b.set(77, 17, 'L');
  b.set(78, 17, 'L');
  b.set(86, 16, 'a');
  b.set(88, 16, 'k');
  b.set(84, 16, 'H'); // Protective Cardboard Box!
  b.set(40, 16, 'O'); // Onion enemy!
  b.set(60, 16, 'u'); // Garlic Ammo!
  b.set(90, 16, 'f');
  b.set(92, 16, 'K');

  b.carveBossArena(93, 6, 17);
  b.plat(97, 100, 15, '#');
  b.plat(108, 111, 15, '#');
  b.set(98, 14, 'a');
  b.set(110, 14, 'r');

  return {
    id: 0,
    name: 'Mapa 1: Wioska',
    subtitle: 'Stodoły, płoty, piwnice i Gruby Kot',
    treasureName: 'Złoty Kłębek',
    treasureStyle: 'yarn',
    theme: 'village',
    palette: {
      skyTop: '#162038',
      skyBottom: '#352736',
      tileBase: '#5b4b49',
      tileTop: '#7d6352',
      tileHighlight: '#9b7b66',
      tileBorder: '#2a2024',
      crackedBase: '#805b46',
      crumbleBase: '#b08968',
      accent: '#f4b41b',
    },
    grid: b.toStrings(),
    boulders: [],
    bossArena: {
      bossType: 'fat_cat',
      gateCol: 93,
      gateTopRow: 13,
      gateBotRow: 16,
      triggerCol: 95,
      arenaLeftCol: 94,
      arenaRightCol: 114,
      ceilRow: 6,
      floorRow: 17,
      bossSpawnCol: 108,
      treasureSpawnCol: 104,
      treasureSpawnRow: 15,
    },
  };
}

// ============================================================================
// MAP 2: LAS (Forest) — Secret Flamethrower behind B! Boss: WIELKI OGÓREK
// ============================================================================
function buildForestMap() {
  const C = 116;
  const R = 22;
  const b = makeCanvas(C, R);
  b.rect(1, 19, 92, 20, '#');

  b.set(3, 18, 'P');
  b.set(6, 18, 'b'); // Black Rat ally
  b.set(10, 18, '^');
  b.set(14, 18, 'm');
  b.plat(12, 18, 17, '#');
  b.set(15, 16, 'g');

  b.wall(20, 7, 16, '#');
  b.set(20, 10, '.');
  b.set(20, 11, '.');
  b.wall(26, 8, 18, '#');
  b.plat(21, 23, 17, '#');
  b.plat(23, 25, 15, '#');
  b.set(24, 14, 'r');
  b.plat(21, 23, 13, '#');
  b.plat(23, 25, 11, '#');
  b.set(21, 9, 's');
  b.plat(21, 23, 9, '#');
  b.set(22, 8, 'a');

  b.plat(14, 19, 12, '#');
  b.set(16, 11, '3'); // SHOTGUN

  b.plat(26, 32, 8, '#');
  b.plat(33, 41, 8, 'X');
  b.set(37, 7, 'z'); // Snack!
  b.set(38, 5, 'v'); // Mini-Bat!
  b.plat(42, 48, 8, '#');
  b.set(45, 7, 'g');

  b.set(32, 18, 's');
  b.set(38, 18, 'm');
  b.set(43, 18, '^');
  b.plat(35, 40, 17, '#');
  b.plat(42, 47, 15, '#');
  b.plat(47, 51, 13, '#');
  b.set(49, 12, 'r');

  b.plat(50, 58, 11, '#');
  b.set(53, 10, 'K');
  b.set(56, 10, 'e');
  b.wall(59, 6, 11, '#');
  b.set(59, 9, 'B');
  b.set(59, 10, 'B');
  b.plat(60, 66, 11, '#');
  b.plat(59, 66, 6, '#');
  b.wall(66, 6, 11, '#');
  b.set(61, 10, '7'); // SECRET FLAMETHROWER behind cracked ruin wall B!!
  b.set(64, 10, 'n');

  b.set(57, 18, 'k');
  b.plat(61, 66, 17, '#');
  b.set(63, 16, 'g');
  b.plat(68, 75, 15, 'X');
  b.set(71, 14, 'f');
  b.set(72, 11, 'v'); // Mini-Bat!
  b.plat(76, 82, 15, '#');
  b.set(79, 14, '5'); // MINIGUN
  b.wall(78, 16, 18, '#');
  b.set(77, 17, 's');
  b.set(84, 18, 'g');
  b.set(80, 18, '^');
  b.plat(83, 88, 17, '#');
  b.set(86, 16, 'a');
  b.set(89, 18, 'f');
  b.set(91, 18, 'K');

  b.carveBossArena(93, 6, 19);
  b.plat(97, 101, 17, '#');
  b.plat(107, 111, 17, '#');
  b.set(99, 16, 'a');
  b.set(109, 16, 'k');

  return {
    id: 1,
    name: 'Mapa 2: Las',
    subtitle: 'Wspinaczka po pniach, pająki i Wielki Ogórek',
    treasureName: 'Bursztynowa Ryba',
    treasureStyle: 'amber_fish',
    theme: 'forest',
    palette: {
      skyTop: '#0d1f1e',
      skyBottom: '#1c382c',
      tileBase: '#3d5245',
      tileTop: '#527a56',
      tileHighlight: '#74a86e',
      tileBorder: '#1a261f',
      crackedBase: '#635c4b',
      crumbleBase: '#8a7356',
      accent: '#74c0fc',
    },
    grid: b.toStrings(),
    boulders: [],
    bossArena: {
      bossType: 'giant_cucumber',
      gateCol: 93,
      gateTopRow: 15,
      gateBotRow: 18,
      triggerCol: 95,
      arenaLeftCol: 94,
      arenaRightCol: 114,
      ceilRow: 6,
      floorRow: 19,
      bossSpawnCol: 108,
      treasureSpawnCol: 104,
      treasureSpawnRow: 17,
    },
  };
}

// ============================================================================
// MAP 3: JASKINIA (Cave) — Mini-Bats, Spiders, Obese Cat, Boss: NIETOPERZ
// ============================================================================
function buildCaveMap() {
  const C = 116;
  const R = 22;
  const b = makeCanvas(C, R);
  b.rect(1, 1, 92, 3, '#');
  b.rect(1, 19, 92, 20, '#');

  b.plat(1, 30, 9, '#');
  b.set(3, 8, 'P');
  b.set(9, 8, '^');
  b.set(13, 8, 'm');
  b.set(16, 4, 's');
  b.set(18, 6, 'v'); // Mini-Bat!
  b.set(20, 8, '^');
  b.set(24, 8, 'a');
  b.set(27, 8, 's');

  b.wall(35, 4, 10, '#');
  b.plat(24, 34, 14, '#');
  b.set(28, 13, 'f');
  b.set(25, 13, 'k');
  b.plat(14, 23, 14, '#');
  b.wall(23, 10, 13, '#');
  b.set(23, 12, 'B');
  b.set(23, 13, 'B');
  b.set(19, 13, '5'); // MINIGUN
  b.set(16, 13, '7'); // Backup Secret FLAMETHROWER!
  b.set(20, 10, 's');

  b.plat(31, 38, 14, '#');
  b.set(36, 13, 'K');
  b.set(38, 13, 'z'); // Snack!

  b.rect(42, 12, 67, 14, '#');
  b.set(48, 18, '^');
  b.set(57, 18, '^');
  b.set(62, 18, 'm');
  b.set(52, 15, 's');

  b.wall(74, 8, 18, '#');
  b.plat(68, 70, 17, '#');
  b.plat(71, 73, 15, '#');
  b.plat(68, 70, 13, '#');
  b.set(69, 12, 'r');
  b.plat(71, 73, 11, '#');
  b.plat(68, 70, 9, '#');
  b.set(72, 10, 's');
  b.plat(74, 82, 8, '#');
  b.set(78, 7, '6'); // RPG

  b.plat(75, 83, 13, 'X');
  b.set(79, 12, 'S'); // Defense Shield
  b.set(82, 9, 'v');  // Mini-Bat!
  b.set(84, 18, 'o'); // Obese Rolling Cat!
  b.set(81, 18, 's');
  b.set(86, 18, 'k');
  b.set(83, 18, 'H'); // Protective Box!
  b.set(34, 13, 'u'); // Garlic Ammo (great vs Bat Boss!)
  b.set(90, 18, 'u'); // Garlic Ammo before Bat Boss!
  b.set(88, 18, 'f');
  b.set(91, 18, 'K');

  b.carveBossArena(93, 3, 19);
  b.plat(97, 100, 17, '#');
  b.plat(107, 110, 17, '#');
  b.plat(102, 105, 15, '#');
  b.set(103, 14, 'a');
  b.set(98, 16, 'r');

  return {
    id: 2,
    name: 'Mapa 3: Jaskinia',
    subtitle: 'Tunele, pająki, mini-nietoperze i Nietoperz',
    treasureName: 'Kryształowy Pazurek',
    treasureStyle: 'crystal_claw',
    theme: 'cave',
    palette: {
      skyTop: '#100d1c',
      skyBottom: '#1f1933',
      tileBase: '#3c3b54',
      tileTop: '#525175',
      tileHighlight: '#7270a3',
      tileBorder: '#191826',
      crackedBase: '#5e4b56',
      crumbleBase: '#786259',
      accent: '#3bc9db',
    },
    grid: b.toStrings(),
    boulders: [
      {
        spawnCol: 38,
        spawnRow: 18,
        dir: 1,
        tripwireCol: 45,
        minRow: 16,
        maxRow: 19,
      },
    ],
    bossArena: {
      bossType: 'bat',
      gateCol: 93,
      gateTopRow: 15,
      gateBotRow: 18,
      triggerCol: 95,
      arenaLeftCol: 94,
      arenaRightCol: 114,
      ceilRow: 3,
      floorRow: 19,
      bossSpawnCol: 104,
      treasureSpawnCol: 104,
      treasureSpawnRow: 17,
    },
  };
}

// ============================================================================
// MAP 4: WIELKIE MIASTO (Big City) — Wings, Obese Cats, Black Rats, Boss: CYBER-OGÓREK
// ============================================================================
function buildCityMap() {
  const C = 116;
  const R = 22;
  const b = makeCanvas(C, R);
  b.rect(1, 20, 92, 20, '#');

  b.rect(1, 11, 12, 20, '#');
  b.set(3, 10, 'P');
  b.set(8, 10, 'a');
  b.plat(13, 18, 11, 'X');
  b.rect(19, 9, 28, 12, '#');
  b.set(22, 8, 'g');
  b.set(26, 8, 'm');
  b.plat(13, 28, 15, '#');
  b.set(16, 14, 'm');
  b.set(14, 14, 'b'); // Black Rat ally in underpass!
  b.set(21, 14, '^');
  b.set(25, 14, 'r');

  b.plat(33, 55, 14, '#');
  b.set(31, 19, 's');
  b.set(36, 19, 'o'); // Obese Cat in sewer!
  b.set(40, 19, '^');
  b.set(43, 15, 's');
  b.wall(46, 15, 19, '#');
  b.set(46, 18, 'B');
  b.set(46, 19, 'B');
  b.set(48, 19, '6'); // RPG
  b.set(50, 19, 'W'); // Rare WINGS in sewer vault!
  b.set(44, 19, 'k');

  b.plat(53, 55, 18, '#');
  b.plat(56, 58, 16, '#');
  b.plat(58, 63, 14, '#');
  b.set(60, 13, 'K');
  b.set(62, 13, 'z');

  b.set(36, 13, 'g');
  b.set(39, 9, 'v'); // Mini-Bat above avenue!
  b.plat(40, 46, 12, '#');
  b.set(43, 11, '5');
  b.set(49, 13, 'm');
  b.set(52, 13, '^');

  b.wall(63, 6, 11, '#');
  b.wall(69, 6, 11, '#');
  b.set(69, 7, '.');
  b.set(69, 8, '.');
  b.plat(63, 70, 14, '#');
  b.plat(64, 66, 12, '#');
  b.plat(66, 68, 10, '#');
  b.set(67, 9, 'S'); // Shield!
  b.plat(64, 66, 8, '#');
  b.set(65, 7, 'a');
  b.set(68, 13, 's');

  b.rect(70, 14, 92, 20, '#');
  b.set(74, 13, '^');
  b.set(80, 13, 'g');
  b.set(85, 13, 'k');
  b.set(88, 13, 'f');
  b.set(91, 13, 'K');
  b.plat(74, 80, 12, '#');
  b.set(77, 11, 'a');

  b.carveBossArena(93, 4, 14);
  b.plat(97, 100, 12, '#');
  b.plat(108, 111, 12, '#');
  b.set(98, 11, 'a');
  b.set(110, 11, 'f');

  return {
    id: 3,
    name: 'Mapa 4: Wielkie Miasto',
    subtitle: 'Wieżowce, kanały i Król Ogórków',
    treasureName: 'Diamentowa Korona Perły',
    treasureStyle: 'crown',
    theme: 'city',
    palette: {
      skyTop: '#0b1024',
      skyBottom: '#23163b',
      tileBase: '#374159',
      tileTop: '#4c5b7d',
      tileHighlight: '#7c8fb8',
      tileBorder: '#161b29',
      crackedBase: '#6b4c57',
      crumbleBase: '#8c6d53',
      accent: '#f4b41b',
    },
    grid: b.toStrings(),
    boulders: [
      {
        spawnCol: 88,
        spawnRow: 13,
        dir: -1,
        tripwireCol: 76,
        minRow: 11,
        maxRow: 14,
      },
    ],
    bossArena: {
      bossType: 'cyber_cucumber',
      gateCol: 93,
      gateTopRow: 10,
      gateBotRow: 13,
      triggerCol: 95,
      arenaLeftCol: 94,
      arenaRightCol: 114,
      ceilRow: 4,
      floorRow: 14,
      bossSpawnCol: 108,
      treasureSpawnCol: 104,
      treasureSpawnRow: 12,
    },
  };
}

// ============================================================================
// MAP 5: FARMA CEBULOWA (Onion Farm — Harder!) — Boss: WIELKA CEBULA
// ============================================================================
function buildOnionFarmMap() {
  const C = 116;
  const R = 22;
  const b = makeCanvas(C, R);
  b.rect(1, 18, 92, 20, '#');

  // Zone 1 (cols 1..34): Rolling Obese Cat Lanes & Onion Silos
  b.set(3, 17, 'P');
  b.set(6, 17, 'b'); // Black Rat ally
  b.set(13, 17, 'o'); // Obese Rolling Cat!
  b.set(19, 17, '^');
  b.plat(14, 20, 16, '#');
  b.set(17, 15, 'z');
  b.plat(22, 28, 14, '#');
  b.set(25, 13, 'g');
  b.set(27, 10, 'v'); // Mini-Bat!
  b.plat(29, 35, 12, 'X'); // Crumbling silo catwalk
  b.set(32, 11, 'S'); // Defense Shield
  b.set(28, 17, 'm');
  b.set(33, 17, '^');

  // Zone 2 (cols 35..64): Deep Onion Storage Cellar + Spiders & Secret Cracked Silo
  b.rect(36, 18, 52, 20, '.');
  b.plat(40, 52, 18, '#');
  b.plat(36, 38, 19, '#'); // step down/up cleanly
  b.set(41, 20, 's');
  b.set(45, 20, 'o'); // Rolling Cat underground!
  b.wall(48, 19, 20, 'B'); // Cracked cellar wall
  b.set(50, 20, 'n');
  b.set(51, 20, '6'); // RPG refill
  b.set(42, 17, 'k');

  b.plat(38, 44, 16, '#');
  b.set(41, 15, 'g');
  b.set(47, 13, 'v'); // Mini-Bat
  b.plat(46, 53, 14, 'X');
  b.set(50, 13, 'a');
  b.set(54, 17, 'K'); // CHECKPOINT 1
  b.set(56, 17, 'b'); // 2nd Black Rat!
  b.set(58, 17, 'z');

  // Zone 3 (cols 60..92): Twin Windmill Gauntlet + Giant Boulder Chase
  b.plat(61, 67, 16, '#');
  b.set(64, 15, 'g');
  b.set(65, 11, 'v');
  b.plat(69, 75, 14, '#');
  b.set(72, 13, 'o');
  b.set(70, 17, '^');
  b.set(76, 17, '^');
  b.set(80, 17, 'o');
  b.plat(78, 84, 16, '#');
  b.set(81, 15, 'f');
  b.set(86, 17, 'a');
  b.set(88, 17, 'k');
  b.set(35, 17, 'H'); // Protective Box against Onion gas!
  b.set(44, 17, 'O'); // Onion enemy!
  b.set(74, 17, 'O'); // Onion enemy!
  b.set(84, 17, 'H'); // Protective Box!
  b.set(91, 17, 'K'); // CHECKPOINT 2

  // Boss Arena (cols 93..114, ceiling row 5, floor row 18)
  b.carveBossArena(93, 5, 18);
  b.plat(97, 100, 16, '#');
  b.plat(108, 111, 16, '#');
  b.set(98, 15, 'a');
  b.set(110, 15, 'f');

  return {
    id: 4,
    name: 'Mapa 5: Farma Cebulowa',
    subtitle: 'Otyłe koty, silosy i Wielka Cebula',
    treasureName: 'Złoty Czosnek',
    treasureStyle: 'golden_garlic',
    theme: 'onion',
    palette: {
      skyTop: '#1d1128',
      skyBottom: '#3b1f2b',
      tileBase: '#593e52',
      tileTop: '#7d546a',
      tileHighlight: '#a6768a',
      tileBorder: '#241721',
      crackedBase: '#784e42',
      crumbleBase: '#9e7556',
      accent: '#e599f7',
    },
    grid: b.toStrings(),
    boulders: [
      {
        spawnCol: 59,
        spawnRow: 17,
        dir: 1,
        tripwireCol: 66,
        minRow: 15,
        maxRow: 18,
      },
    ],
    bossArena: {
      bossType: 'giant_onion',
      gateCol: 93,
      gateTopRow: 14,
      gateBotRow: 17,
      triggerCol: 95,
      arenaLeftCol: 94,
      arenaRightCol: 114,
      ceilRow: 5,
      floorRow: 18,
      bossSpawnCol: 108,
      treasureSpawnCol: 104,
      treasureSpawnRow: 16,
    },
  };
}

// ============================================================================
// MAP 6: PORT PIRACKI (Pirate Harbor — Very Hard!) — Boss: SZCZUR PIRAT
// ============================================================================
function buildPirateHarborMap() {
  const C = 116;
  const R = 22;
  const b = makeCanvas(C, R);
  b.rect(1, 19, 92, 20, '#');

  // Zone 1 (cols 1..32): Pier Docks & Pirate Ship Boarding
  b.set(3, 18, 'P');
  b.set(6, 18, 'b'); // Pirate-hunting Black Rat!
  b.set(11, 18, 'm');
  b.set(15, 18, '^');
  b.plat(12, 18, 17, 'X');
  b.set(15, 16, 'z');
  b.plat(20, 27, 15, '#');
  b.set(23, 14, 'g');
  b.set(25, 11, 'v'); // Ship Mast Mini-Bat!
  b.set(24, 18, 'o'); // Obese Cat on dock!
  b.plat(28, 34, 13, '#');
  b.set(31, 12, 'S'); // Defense Shield

  // Zone 2 (cols 34..64): Tall Pirate Mast Climb & Crow's Nest Wings!
  b.wall(35, 6, 15, '#');
  b.wall(41, 6, 18, '#');
  b.set(41, 12, '.');
  b.set(41, 13, '.');
  b.plat(36, 38, 17, '#');
  b.plat(38, 40, 15, '#');
  b.plat(36, 38, 13, '#');
  b.plat(38, 40, 11, '#');
  b.plat(36, 38, 9, '#');
  b.set(37, 8, 'W'); // WINGS in the Pirate Crow's Nest!!
  b.set(39, 10, 's');
  // Crumbling ship deck rigging bridge across cols 42..56
  b.plat(42, 48, 11, 'X');
  b.set(45, 9, 'v');
  b.plat(50, 56, 11, 'X');
  b.set(53, 10, 'g');
  // Lower ship hold with spikes, spiders & secret rum vault
  b.set(44, 18, '^');
  b.set(48, 18, 's');
  b.set(52, 18, 'o');
  b.wall(55, 15, 18, '#');
  b.set(55, 17, 'B');
  b.set(55, 18, 'B');
  b.plat(55, 61, 15, '#');
  b.set(57, 18, 'n');
  b.set(59, 18, '6'); // RPG!
  b.set(53, 18, 'k');
  b.set(58, 14, 'K'); // CHECKPOINT 1 (Mid-Ship)
  b.set(60, 14, 'b');

  // Zone 3 (cols 62..92): Cannon Deck Rolling Chase & Quarterdeck
  b.set(66, 18, '^');
  b.set(72, 18, 'o');
  b.set(78, 18, '^');
  b.plat(65, 71, 16, '#');
  b.set(68, 15, 'g');
  b.set(70, 12, 'v');
  b.plat(74, 80, 15, 'X');
  b.set(77, 14, 'z');
  b.plat(82, 88, 16, '#');
  b.set(85, 15, 'g');
  b.set(86, 18, 'a');
  b.set(88, 18, 'f');
  b.set(91, 18, 'K'); // CHECKPOINT 2 (Captain's Deck)

  // Boss Arena (cols 93..114, ceiling row 5, floor row 19)
  b.carveBossArena(93, 5, 19);
  b.plat(97, 100, 17, '#');
  b.plat(108, 111, 17, '#');
  b.plat(102, 105, 15, '#');
  b.set(103, 14, 'a');
  b.set(109, 16, 'f');

  return {
    id: 5,
    name: 'Mapa 6: Port Piracki',
    subtitle: 'Maszty, armaty, abordaż i Szczur Pirat',
    treasureName: 'Skrzynia Pirackiego Tuńczyka',
    treasureStyle: 'pirate_chest',
    theme: 'pirate',
    palette: {
      skyTop: '#071726',
      skyBottom: '#122f42',
      tileBase: '#4f3a2c',
      tileTop: '#6e503c',
      tileHighlight: '#8f694f',
      tileBorder: '#1f1611',
      crackedBase: '#694638',
      crumbleBase: '#997450',
      accent: '#ffd43b',
    },
    grid: b.toStrings(),
    boulders: [
      {
        spawnCol: 88,
        spawnRow: 18,
        dir: -1,
        tripwireCol: 74,
        minRow: 16,
        maxRow: 19,
      },
    ],
    bossArena: {
      bossType: 'pirate_rat',
      gateCol: 93,
      gateTopRow: 15,
      gateBotRow: 18,
      triggerCol: 95,
      arenaLeftCol: 94,
      arenaRightCol: 114,
      ceilRow: 5,
      floorRow: 19,
      bossSpawnCol: 108,
      treasureSpawnCol: 104,
      treasureSpawnRow: 17,
    },
  };
}

// ============================================================================
// MAP 7: ZŁOTA WIEŻA (Golden Tower — Final Gauntlet!) — Boss: DONALD TRUMP
// ============================================================================
function buildGoldenTowerMap() {
  const C = 116;
  const R = 22;
  const b = makeCanvas(C, R);
  b.rect(1, 19, 92, 20, '#');

  // Zone 1 (cols 1..34): Grand Golden Lobby & Security Lasers/Spikes
  b.set(3, 18, 'P');
  b.set(6, 18, 'b'); // Black Rat squad #1
  b.set(8, 18, 'b'); // Black Rat squad #2
  b.set(13, 18, 'o');
  b.set(18, 18, '^');
  b.set(22, 18, 'm');
  b.plat(12, 18, 17, '#');
  b.set(15, 16, 'g');
  b.set(17, 13, 'v');
  b.plat(20, 26, 15, 'X');
  b.set(23, 14, 'S'); // Defense Shield
  b.plat(28, 34, 13, '#');
  b.set(31, 12, 'g');
  b.set(33, 9, 'v');
  b.set(29, 18, 'o');
  b.set(33, 18, 'z');

  // Zone 2 (cols 36..64): Golden Elevator Shaft & High-Security Vault
  b.wall(36, 7, 16, '#');
  b.wall(43, 6, 18, '#');
  b.set(43, 10, '.');
  b.set(43, 11, '.');
  b.plat(37, 39, 17, '#');
  b.plat(40, 42, 15, '#');
  b.plat(37, 39, 13, '#');
  b.plat(40, 42, 11, '#');
  b.set(41, 10, 's');
  b.plat(37, 39, 9, '#');
  b.set(38, 8, 'W'); // Golden Wings!

  // Mid-tower gauntlet (cols 44..64)
  b.plat(44, 51, 12, 'X');
  b.set(47, 11, 'a');
  b.set(49, 8, 'v');
  b.plat(53, 60, 12, '#');
  b.set(56, 11, 'K'); // CHECKPOINT 1
  b.set(59, 11, 'z');
  // Lower security floor
  b.set(47, 18, '^');
  b.set(51, 18, 'o');
  b.set(55, 18, '^');
  b.wall(58, 15, 18, '#');
  b.set(58, 17, 'B');
  b.set(58, 18, 'B');
  b.plat(58, 64, 15, '#');
  b.set(60, 18, 'n');
  b.set(62, 18, '6'); // RPG!
  b.set(56, 18, 'k');

  // Zone 3 (cols 64..92): Penthouse Approach & Final Rolling Gauntlet
  b.plat(65, 71, 17, '#');
  b.set(68, 16, 'g');
  b.set(70, 13, 'v');
  b.plat(73, 79, 15, 'X');
  b.set(76, 14, 'f');
  b.plat(81, 87, 17, '#');
  b.set(84, 16, 'g');
  b.set(72, 18, '^');
  b.set(78, 18, 'o');
  b.set(83, 18, '^');
  b.set(86, 18, 'a');
  b.set(88, 18, 'k');
  b.set(90, 18, 'f');
  b.set(91, 18, 'K'); // CHECKPOINT 2 (Penthouse Doors!)

  // Final Boss Arena (cols 93..114, ceiling row 4, floor row 19)
  b.carveBossArena(93, 4, 19);
  b.plat(97, 100, 17, '#');
  b.plat(108, 111, 17, '#');
  b.set(98, 16, 'a');
  b.set(110, 16, 'f');

  return {
    id: 6,
    name: 'Mapa 7: Złota Wieża',
    subtitle: 'Finałowy szturm na apartament Donalda Trumpa',
    treasureName: 'Złoty Puchar Perły',
    treasureStyle: 'golden_trophy',
    theme: 'tower',
    palette: {
      skyTop: '#161124',
      skyBottom: '#332217',
      tileBase: '#6b5324',
      tileTop: '#9c7a32',
      tileHighlight: '#f4c94b',
      tileBorder: '#261d0b',
      crackedBase: '#876335',
      crumbleBase: '#b89448',
      accent: '#f4b41b',
    },
    grid: b.toStrings(),
    boulders: [
      {
        spawnCol: 63,
        spawnRow: 18,
        dir: 1,
        tripwireCol: 71,
        minRow: 16,
        maxRow: 19,
      },
    ],
    bossArena: {
      bossType: 'donald_trump',
      gateCol: 93,
      gateTopRow: 15,
      gateBotRow: 18,
      triggerCol: 95,
      arenaLeftCol: 94,
      arenaRightCol: 114,
      ceilRow: 4,
      floorRow: 19,
      bossSpawnCol: 108,
      treasureSpawnCol: 104,
      treasureSpawnRow: 17,
    },
  };
}

// ============================================================================
// 7 CHAPTERS × 5 LEVELS = 35 ESCALATING CAMPAIGN LEVELS!
// Every 5th level (5, 10, 15, 20, 25, 30, 35) features a SUPER BOSS!
// ============================================================================
export const CHAPTERS = [
  {
    index: 0,
    name: 'Rozdział 1: Wioska',
    theme: 'village',
    color: '#e8a849',
    palette: {
      skyTop: '#162038', skyBottom: '#352736', tileBase: '#5b4b49', tileTop: '#7d6352',
      tileHighlight: '#9b7b66', tileBorder: '#2a2024', crackedBase: '#805b46', crumbleBase: '#b08968', accent: '#f4b41b',
    },
    treasureName: 'Złoty Kłębek',
    treasureStyle: 'yarn',
    stageNames: ['Wioska', 'Stodoła Grubasa', 'Płoty i Piwnice', 'Cebulowy Młyn', 'Zamek Draculi'],
    bosses: ['fat_cat', 'fat_cat', 'giant_cucumber', 'giant_onion', 'super_dracula'],
  },
  {
    index: 1,
    name: 'Rozdział 2: Las',
    theme: 'forest',
    color: '#51cf66',
    palette: {
      skyTop: '#0d1f1e', skyBottom: '#1c382c', tileBase: '#3d5245', tileTop: '#527a56',
      tileHighlight: '#74a86e', tileBorder: '#1a261f', crackedBase: '#635c4b', crumbleBase: '#8a7356', accent: '#74c0fc',
    },
    treasureName: 'Bursztynowa Ryba',
    treasureStyle: 'amber_fish',
    stageNames: ['Leśne Pnie', 'Gęstwina Pająków', 'Polana Ogórków', 'Mroczne Ruiny', 'Twierdza Czarnego Rycerza'],
    bosses: ['giant_cucumber', 'giant_cucumber', 'bat', 'fat_cat', 'super_black_knight'],
  },
  {
    index: 2,
    name: 'Rozdział 3: Jaskinia',
    theme: 'cave',
    color: '#3bc9db',
    palette: {
      skyTop: '#100d1c', skyBottom: '#1f1933', tileBase: '#3c3b54', tileTop: '#525175',
      tileHighlight: '#7270a3', tileBorder: '#191826', crackedBase: '#5e4b56', crumbleBase: '#786259', accent: '#3bc9db',
    },
    treasureName: 'Kryształowy Pazurek',
    treasureStyle: 'crystal_claw',
    stageNames: ['Tunele Jaskini', 'Kryształowe Groty', 'Głębia Nietoperzy', 'Katakumby Cienia', 'Krypta Zielonego Widma'],
    bosses: ['bat', 'bat', 'giant_onion', 'cyber_cucumber', 'super_phantom_shadow'],
  },
  {
    index: 3,
    name: 'Rozdział 4: Wielkie Miasto',
    theme: 'city',
    color: '#74c0fc',
    palette: {
      skyTop: '#0b1024', skyBottom: '#23163b', tileBase: '#374159', tileTop: '#4c5b7d',
      tileHighlight: '#7c8fb8', tileBorder: '#161b29', crackedBase: '#6b4c57', crumbleBase: '#8c6d53', accent: '#f4b41b',
    },
    treasureName: 'Diamentowa Korona Perły',
    treasureStyle: 'crown',
    stageNames: ['Wielkie Miasto', 'Podziemne Kanały', 'Neonowe Dachy', 'Stacja Metro', 'Zaułek Gargamela'],
    bosses: ['cyber_cucumber', 'cyber_cucumber', 'pirate_rat', 'fat_cat', 'super_gargamel'],
  },
  {
    index: 4,
    name: 'Rozdział 5: Farma Cebulowa',
    theme: 'onion',
    color: '#da77f2',
    palette: {
      skyTop: '#1d1128', skyBottom: '#3b1f2b', tileBase: '#593e52', tileTop: '#7d546a',
      tileHighlight: '#a6768a', tileBorder: '#241721', crackedBase: '#784e42', crumbleBase: '#9e7556', accent: '#e599f7',
    },
    treasureName: 'Złoty Czosnek',
    treasureStyle: 'golden_garlic',
    stageNames: ['Farma Cebulowa', 'Silosy Łez', 'Piwnica Cebul', 'Wiatraki Grozy', 'Zatopiony Dok Cutlera'],
    bosses: ['giant_onion', 'giant_onion', 'giant_cucumber', 'pirate_rat', 'super_captain_cutler'],
  },
  {
    index: 5,
    name: 'Rozdział 6: Port Piracki',
    theme: 'pirate',
    color: '#ffd43b',
    palette: {
      skyTop: '#071726', skyBottom: '#122f42', tileBase: '#4f3a2c', tileTop: '#6e503c',
      tileHighlight: '#8f694f', tileBorder: '#1f1611', crackedBase: '#694638', crumbleBase: '#997450', accent: '#ffd43b',
    },
    treasureName: 'Skrzynia Pirackiego Tuńczyka',
    treasureStyle: 'pirate_chest',
    stageNames: ['Port Piracki', 'Bocianie Gniazda', 'Ładownia Rumowa', 'Czarny Galeon', 'Wyspa Elmera i Toma'],
    bosses: ['pirate_rat', 'pirate_rat', 'bat', 'cyber_cucumber', 'super_elmer_tom'],
  },
  {
    index: 6,
    name: 'Rozdział 7: Złota Wieża',
    theme: 'tower',
    color: '#f4b41b',
    palette: {
      skyTop: '#161124', skyBottom: '#332217', tileBase: '#6b5324', tileTop: '#9c7a32',
      tileHighlight: '#f4c94b', tileBorder: '#261d0b', crackedBase: '#876335', crumbleBase: '#b89448', accent: '#f4b41b',
    },
    treasureName: 'Złoty Puchar Perły',
    treasureStyle: 'golden_trophy',
    stageNames: ['Złota Wieża', 'Złote Lobby', 'Skarbiec Prezesa', 'Apartamenty Ochrony', 'FINAŁ: Szczyt Wieży'],
    bosses: ['donald_trump', 'cyber_cucumber', 'pirate_rat', 'donald_trump', 'super_final_trump'],
  },
];

function seededRand(seed) {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Guaranteed jumpable (every step <= 2 tiles!) procedural escalating level generator
function buildProceduralLevel(levelIdx, chapter, stageIdx) {
  const C = 116;
  const R = 22;
  const b = makeCanvas(C, R);
  const rand = seededRand(levelIdx * 97 + 13);
  const floorRow = 18 + (stageIdx % 2); // 18 or 19
  const isSuper = stageIdx === 4;
  const bossType = chapter.bosses[stageIdx];
  const weaponChoices = ['2', '3', '4', '5', '6', '7'];

  // Solid base ground from col 1..92
  b.rect(1, floorRow, 92, 20, '#');
  b.set(3, floorRow - 1, 'P');
  b.set(6, floorRow - 1, 'b'); // Black Rat ally!
  if (levelIdx >= 14) b.set(8, floorRow - 1, 'b'); // 2nd Black Rat on higher levels!

  // Pool of escalating enemies for this level
  const groundPool = ['m', 'g', 'O'];
  if (levelIdx >= 3) groundPool.push('o');
  if (levelIdx >= 5) groundPool.push('s', 'O');
  if (levelIdx >= 10) groundPool.push('g', 'o');

  // Build 4 distinct platforming segments across cols 11..90 (every step <= 2 tiles high!)
  const segments = [
    { start: 11, end: 29, hasCP: false },
    { start: 31, end: 50, hasCP: false },
    { start: 53, end: 71, hasCP: true },
    { start: 73, end: 89, hasCP: false },
  ];

  const secretSeg = stageIdx % 2 === 0 ? 1 : 2;
  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    const mid = Math.floor((seg.start + seg.end) / 2);

    // Lower platform (2 tiles above floor -> easily jumpable!)
    const lowR = floorRow - 2;
    const isCrumbleLow = rand() < 0.25 + levelIdx * 0.01;
    b.plat(seg.start + 1, seg.start + 6, lowR, isCrumbleLow ? 'X' : '#');

    // Upper platform (2 tiles above lower -> easily jumpable!)
    const highR = lowR - 2;
    b.plat(mid, mid + 6, highR, rand() < 0.35 ? 'X' : '#');

    // Optional peak platform (2 tiles above upper)
    if (s % 2 === (stageIdx % 2)) {
      b.plat(mid + 3, mid + 8, highR - 2, '#');
      const highItem = s === 0 ? 'S' : s === 2 ? 'W' : 'z';
      b.set(mid + 5, highR - 3, highItem);
    }

    // Place enemies on floor & platforms (density escalates with levelIdx!)
    const pickGroundEnemy = () => groundPool[Math.floor(rand() * groundPool.length)];
    b.set(seg.start + 3, lowR - 1, pickGroundEnemy());
    b.set(mid + 3, highR - 1, rand() < 0.45 ? 'g' : 'O');
    b.set(seg.start + 5, floorRow - 1, pickGroundEnemy());
    if (levelIdx >= 4 || rand() < 0.65) {
      b.set(mid + 2, floorRow - 1, pickGroundEnemy());
    }
    if (levelIdx >= 2 && rand() < 0.65) {
      // Flying Mini-Bat above segment
      b.set(mid + 1, Math.max(4, highR - 3), 'v');
    }

    // Mario-style recessed Lava Pit carved INTO floorRow (with open air above & stone sides/floor!)
    if (s === 1 && levelIdx >= 2) {
      b.set(seg.start + 7, floorRow, 'L');
      b.set(seg.start + 8, floorRow, 'L');
      b.set(seg.start + 7, floorRow - 1, '.');
      b.set(seg.start + 8, floorRow - 1, '.');
    } else if (rand() < 0.55 + levelIdx * 0.01) {
      b.set(seg.end - 2, floorRow - 1, '^');
    }

    // Bouncy Trampolines placed strictly in open-sky lanes BETWEEN segments (zero platforms overhead!)
    if (s === 0 && levelIdx >= 1) {
      b.set(30, floorRow - 1, 'J');
    }
    if (s === 1 && levelIdx >= 2) {
      b.set(51, floorRow - 1, 'J');
    }

    // Protective Box ('H') near Onion zones so players can hide & heal!
    if (s === 0 || s === 2) {
      b.set(seg.start + 1, floorRow - 1, 'H');
    }

    // Weapon / utility pickup
    if (s === 0) {
      const wChar = weaponChoices[Math.min(weaponChoices.length - 1, Math.floor((levelIdx + 2) / 5))];
      b.set(seg.start + 4, lowR - 1, wChar);
    } else if (s === 1) {
      b.set(mid + 1, highR - 1, rand() < 0.5 ? 'a' : 'k');
    } else if (s === 3) {
      b.set(mid + 2, highR - 1, isSuper || bossType === 'bat' ? 'u' : 'z');
    }

    // Secret cracked vault ('B') in one segment
    if (s === secretSeg) {
      const vx = seg.end - 5;
      b.wall(vx, floorRow - 3, floorRow - 1, '#');
      b.set(vx, floorRow - 2, 'B');
      b.set(vx, floorRow - 1, 'B');
      b.plat(vx, vx + 4, floorRow - 3, '#');
      b.wall(vx + 4, floorRow - 3, floorRow - 1, '#');
      b.set(vx + 2, floorRow - 1, isSuper ? 'i' : 'n'); // Invincibility Snack or Catnip!
      b.set(vx + 3, floorRow - 1, 'u'); // Rare Garlic Ammo!
    }

    // Mid-level Checkpoint 1
    if (seg.hasCP) {
      b.set(seg.start - 1, floorRow - 1, 'K');
      b.set(seg.start, floorRow - 1, 'e');
    }
  }

  // Pre-boss supply station & Checkpoint 2
  b.set(85, floorRow - 1, 'a');
  b.set(87, floorRow - 1, 'k');
  b.set(88, floorRow - 1, 'f');
  if (isSuper || bossType === 'bat' || bossType === 'super_dracula' || bossType === 'super_phantom_shadow') {
    b.set(89, floorRow - 1, 'u'); // Guaranteed Garlic before Vampire/Bat/Super Boss!
  } else {
    b.set(89, floorRow - 1, 'z');
  }
  b.set(91, floorRow - 1, 'K');

  // Boss Arena (cols 93..114)
  const ceilRow = bossType === 'bat' || bossType === 'super_dracula' || bossType === 'super_phantom_shadow' ? 3 : 5;
  b.carveBossArena(93, ceilRow, floorRow);
  b.plat(97, 100, floorRow - 2, '#');
  b.plat(108, 111, floorRow - 2, '#');
  b.set(98, floorRow - 3, 'a');
  b.set(110, floorRow - 3, isSuper ? 'u' : 'f');
  b.set(103, floorRow - 1, 'H'); // Protective Box inside boss arena!

  // Rolling boulder on harder levels
  const boulders = [];
  if (levelIdx >= 6 && stageIdx >= 2) {
    boulders.push({
      spawnCol: 88,
      spawnRow: floorRow - 1,
      dir: -1,
      tripwireCol: 75,
      minRow: floorRow - 3,
      maxRow: floorRow,
    });
  }

  // Moving Platforms in Chapters 2..7 (adds dynamic vertical/horizontal traversal!)
  const movingPlatforms = [];
  if (levelIdx >= 3) {
    movingPlatforms.push({
      startCol: 26,
      startRow: floorRow - 3,
      endCol: 32,
      endRow: floorRow - 3,
      widthTiles: 3,
      speed: 1.25 + (levelIdx % 4) * 0.18,
      phase: 0,
    });
  }
  if (levelIdx >= 8) {
    movingPlatforms.push({
      startCol: 66,
      startRow: floorRow - 2,
      endCol: 66,
      endRow: floorRow - 5,
      widthTiles: 3,
      speed: 1.35 + (levelIdx % 3) * 0.2,
      phase: 1.5,
    });
  }

  const levelNum = levelIdx + 1;
  const stageName = chapter.stageNames[stageIdx] || `Strefa ${stageIdx + 1}`;
  return {
    id: levelIdx,
    levelNumber: levelNum,
    chapterIndex: chapter.index,
    isSuperBossLevel: isSuper,
    bossHpScale: Number((1 + levelIdx * 0.045).toFixed(2)),
    name: `Poziom ${levelNum}: ${stageName}`,
    subtitle: isSuper
      ? `★ SUPER BOSS ROZDZIAŁU ${chapter.index + 1} ★`
      : `${chapter.name} • Etap ${stageIdx + 1}/5`,
    treasureName: isSuper ? `Super Skarb: ${chapter.treasureName}` : chapter.treasureName,
    treasureStyle: chapter.treasureStyle,
    theme: chapter.theme,
    palette: chapter.palette,
    grid: b.toStrings(),
    boulders,
    movingPlatforms,
    bossArena: {
      bossType,
      gateCol: 93,
      gateTopRow: floorRow - 4,
      gateBotRow: floorRow - 1,
      triggerCol: 95,
      arenaLeftCol: 94,
      arenaRightCol: 114,
      ceilRow,
      floorRow,
      bossSpawnCol: 107,
      treasureSpawnCol: 104,
      treasureSpawnRow: floorRow - 2,
    },
  };
}

function buildAll35Maps() {
  const handcraftedStarters = [
    buildVillageMap,
    buildForestMap,
    buildCaveMap,
    buildCityMap,
    buildOnionFarmMap,
    buildPirateHarborMap,
    buildGoldenTowerMap,
  ];

  const all = [];
  for (let chIdx = 0; chIdx < CHAPTERS.length; chIdx++) {
    const chapter = CHAPTERS[chIdx];
    for (let stIdx = 0; stIdx < 5; stIdx++) {
      const levelIdx = chIdx * 5 + stIdx;
      const levelNum = levelIdx + 1;
      if (stIdx === 0) {
        // Use handcrafted signature biome map as Stage 1 of each chapter!
        const m = handcraftedStarters[chIdx]();
        m.id = levelIdx;
        m.levelNumber = levelNum;
        m.chapterIndex = chIdx;
        m.isSuperBossLevel = false;
        m.bossHpScale = Number((1 + levelIdx * 0.035).toFixed(2));
        m.name = `Poziom ${levelNum}: ${chapter.stageNames[0]}`;
        all.push(m);
      } else {
        all.push(buildProceduralLevel(levelIdx, chapter, stIdx));
      }
    }
  }
  return all;
}

export const MAPS = buildAll35Maps();
