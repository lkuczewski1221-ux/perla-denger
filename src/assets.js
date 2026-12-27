// Central 16-bit sprite & tile asset loader with graceful fallback

const SPRITE_MANIFEST = {
  // Heroes, NPCs & Real Photos
  perla: 'assets/perla.png',
  welma: 'assets/welma.png',
  box: 'assets/box.png',
  npc_squirrel: 'assets/sprites/npc_squirrel.png',

  // Enemies, Allies & Hazards
  mouse: 'assets/sprites/mouse.png',
  cucumber: 'assets/sprites/cucumber.png',
  mini_cucumber: 'assets/sprites/mini_cucumber.png',
  giant_cucumber_boulder: 'assets/sprites/giant_cucumber_boulder.png',
  spider: 'assets/sprites/spider.png',
  poison_spit: 'assets/sprites/poison_spit.png',
  enemy_minibat: 'assets/sprites/enemy_minibat.png',
  enemy_obese_cat: 'assets/sprites/enemy_obese_cat.png',
  enemy_onion: 'assets/sprites/enemy_onion.png',
  ally_black_rat: 'assets/sprites/ally_black_rat.png',

  // Bosses & 7 Super Bosses
  boss_fat_cat: 'assets/sprites/boss_fat_cat.png',
  boss_giant_cucumber: 'assets/sprites/boss_giant_cucumber.png',
  boss_bat: 'assets/sprites/boss_bat.png',
  boss_cyber_cucumber: 'assets/sprites/boss_cyber_cucumber.png',
  boss_giant_onion: 'assets/sprites/boss_giant_onion.png',
  boss_pirate_rat: 'assets/sprites/boss_pirate_rat.png',
  boss_donald_trump: 'assets/sprites/boss_donald_trump.png',
  boss_super_dracula: 'assets/sprites/boss_super_dracula.png',
  boss_super_black_knight: 'assets/sprites/boss_super_black_knight.png',
  boss_super_phantom_shadow: 'assets/sprites/boss_super_phantom_shadow.png',
  boss_super_gargamel: 'assets/sprites/boss_super_gargamel.png',
  boss_super_captain_cutler: 'assets/sprites/boss_super_captain_cutler.png',
  boss_super_elmer_tom: 'assets/sprites/boss_super_elmer_tom.png',
  boss_super_final_trump: 'assets/sprites/boss_donald_trump.png',

  // Weapons (all 7!)
  weapon_m1911: 'assets/sprites/weapon_m1911.png',
  weapon_revolver: 'assets/sprites/weapon_revolver.png',
  weapon_shotgun: 'assets/sprites/weapon_shotgun.png',
  weapon_ak47: 'assets/sprites/weapon_ak47.png',
  weapon_minigun: 'assets/sprites/weapon_minigun.png',
  weapon_rpg: 'assets/sprites/weapon_rpg.png',
  weapon_flamethrower: 'assets/sprites/weapon_flamethrower.png',

  // Pickups, Powers, Cat-Bomb & Props
  pickup_catfood: 'assets/sprites/pickup_catfood.png',
  pickup_fish: 'assets/sprites/pickup_fish.png',
  pickup_catnip: 'assets/sprites/pickup_catnip.png',
  pickup_shield: 'assets/sprites/pickup_shield.png',
  pickup_wings: 'assets/sprites/pickup_wings.png',
  pickup_snack: 'assets/sprites/pickup_snack.png',
  pickup_garlic: 'assets/sprites/pickup_garlic.png',
  pickup_invinc_snack: 'assets/sprites/pickup_invinc_snack.png',
  cat_bomb: 'assets/sprites/cat_bomb.png',
  super_cat_bomb: 'assets/sprites/super_cat_bomb.png',
  checkpoint_bed: 'assets/sprites/checkpoint_bed.png',

  // Treasures (all 7!)
  treasure_yarn: 'assets/sprites/treasure_yarn.png',
  treasure_amber_fish: 'assets/sprites/treasure_amber_fish.png',
  treasure_crystal_claw: 'assets/sprites/treasure_crystal_claw.png',
  treasure_crown: 'assets/sprites/treasure_crown.png',
  treasure_golden_garlic: 'assets/sprites/treasure_golden_garlic.png',
  treasure_pirate_chest: 'assets/sprites/treasure_pirate_chest.png',
  treasure_golden_trophy: 'assets/sprites/treasure_golden_trophy.png',

  // Tiles (7 campaign themes + freeplay)
  tile_village: 'assets/sprites/tile_village.png',
  cracked_village: 'assets/sprites/cracked_village.png',
  tile_forest: 'assets/sprites/tile_forest.png',
  cracked_forest: 'assets/sprites/cracked_forest.png',
  tile_cave: 'assets/sprites/tile_cave.png',
  cracked_cave: 'assets/sprites/cracked_cave.png',
  tile_city: 'assets/sprites/tile_city.png',
  cracked_city: 'assets/sprites/cracked_city.png',
  tile_onion: 'assets/sprites/tile_onion.png',
  cracked_onion: 'assets/sprites/cracked_onion.png',
  tile_pirate: 'assets/sprites/tile_pirate.png',
  cracked_pirate: 'assets/sprites/cracked_pirate.png',
  tile_tower: 'assets/sprites/tile_tower.png',
  cracked_tower: 'assets/sprites/cracked_tower.png',
};

const loadedSprites = Object.create(null);

export function preloadSprites() {
  if (typeof Image === 'undefined') return;
  for (const [key, src] of Object.entries(SPRITE_MANIFEST)) {
    const img = new Image();
    img.onload = () => {
      loadedSprites[key] = img;
    };
    img.onerror = () => {
      loadedSprites[key] = null;
    };
    img.src = src;
  }
}

export function getSprite(key) {
  return loadedSprites[key] || null;
}

preloadSprites();
