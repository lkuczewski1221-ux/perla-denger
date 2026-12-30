import { WEAPONS_CONFIG } from './config.js';
import { audio } from './audio.js';
import { getSprite } from './assets.js';

export class WeaponInventory {
  constructor({ unlockAll = false, startMapIndex = 0, isFreeplay = false, upgrades = {} } = {}) {
    this.upgrades = upgrades || {};
    this.weapons = WEAPONS_CONFIG.map((cfg) => ({
      cfg,
      unlocked: false,
      ammo: cfg.startAmmo,
    }));

    this._unlockById('m1911');
    this._unlockById('ak47');

    if (unlockAll || isFreeplay) {
      for (const w of this.weapons) {
        w.unlocked = true;
        w.ammo = this.getMaxAmmo(w);
      }
    } else {
      if (startMapIndex >= 1) {
        this._unlockById('revolver');
        this._unlockById('shotgun');
      }
      if (startMapIndex >= 2) this._unlockById('minigun');
      if (startMapIndex >= 3) this._unlockById('rpg');
    }

    this.activeIndex = 3; // AK-47 default
  }

  setUpgrades(upgrades) {
    this.upgrades = upgrades || {};
  }

  _has(key, legacyKey = null) {
    const u = this.upgrades || {};
    return !!(u[key] || (legacyKey && u[legacyKey]));
  }

  applyUpgrade(key) {
    this.upgrades[key] = true;
    if (key === 'ak47_1' || key === 'ak47_gold') {
      const ak = this.weapons.find((w) => w.cfg.id === 'ak47');
      if (ak && ak.unlocked) ak.ammo = this.getMaxAmmo(ak);
    }
    if (key === 'minigun_2') {
      const mg = this.weapons.find((w) => w.cfg.id === 'minigun');
      if (mg && mg.unlocked) mg.ammo = this.getMaxAmmo(mg);
    }
  }

  getMaxAmmo(entry) {
    if (entry.cfg.infiniteAmmo) return Infinity;
    if (entry.cfg.id === 'ak47' && this._has('ak47_1', 'ak47_gold')) {
      return Math.round(entry.cfg.maxAmmo * 1.5);
    }
    if (entry.cfg.id === 'minigun' && this._has('minigun_2')) {
      return Math.round(entry.cfg.maxAmmo * 1.5);
    }
    return entry.cfg.maxAmmo;
  }

  getEffectiveCfg(entry = this.current) {
    const base = entry.cfg;
    const eff = {
      ...base,
      maxAmmo: this.getMaxAmmo(entry),
      pierceCount: base.pierceWeak ? 1 : 0,
      homing: false,
      blueFlame: false,
      lifeMult: 1,
      flameStreams: base.isFlamethrower ? 2 : 0,
    };

    // M1911 (3 tiers)
    if (base.id === 'm1911') {
      if (this._has('m1911_1')) eff.cooldown = base.cooldown * 0.7;
      if (this._has('m1911_2')) eff.damage = base.damage + 8;
      if (this._has('m1911_3')) {
        eff.pellets = 2;
        eff.spreadDeg = 4.5;
      }
    }

    // Revolver (3 tiers)
    if (base.id === 'revolver') {
      if (this._has('revolver_1')) eff.cooldown = base.cooldown * 0.75;
      if (this._has('revolver_2', 'revolver_ap')) {
        eff.pierceCount = 3;
        eff.pierceAny = true;
      }
      if (this._has('revolver_3')) {
        eff.damage = base.damage + 25;
        eff.color = '#ffe066';
      }
    }

    // Shotgun (3 tiers)
    if (base.id === 'shotgun') {
      if (this._has('shotgun_1')) eff.cooldown = base.cooldown * 0.75;
      if (this._has('shotgun_2', 'shotgun_double')) {
        eff.pellets = 7;
        eff.lifeMult = 1.45;
      }
      if (this._has('shotgun_3')) {
        eff.burnDamage = 4;
        eff.burnInterval = 0.4;
        eff.burnDuration = 1.8;
        eff.color = '#ff6b6b';
      }
    }

    // AK-47 (3 tiers)
    if (base.id === 'ak47') {
      if (this._has('ak47_1', 'ak47_gold')) {
        eff.cooldown = base.cooldown * 0.76;
        eff.color = '#ffd43b';
      }
      if (this._has('ak47_2')) eff.damage = base.damage + 7;
      if (this._has('ak47_3')) {
        eff.spreadDeg = 0.4;
        eff.recoil = Math.round(base.recoil * 0.25);
      }
    }

    // Minigun (3 tiers)
    if (base.id === 'minigun') {
      if (this._has('minigun_1', 'minigun_turbo')) {
        eff.spinUpTime = 0;
        eff.recoil = Math.round(base.recoil * 0.35);
      }
      if (this._has('minigun_3')) {
        eff.damage = base.damage + 5;
        eff.pierceCount = 2;
        eff.color = '#a5d8ff';
      }
    }

    // RPG (3 tiers)
    if (base.id === 'rpg') {
      if (this._has('rpg_1', 'rpg_homing')) eff.homing = true;
      if (this._has('rpg_2')) {
        eff.blastRadius = Math.round(base.blastRadius * 1.4);
        eff.damage = base.damage + 35;
      }
      if (this._has('rpg_3')) {
        eff.pellets = 2;
        eff.spreadDeg = 8;
      }
    }

    // Flamethrower (3 tiers)
    if (base.id === 'flamethrower') {
      if (this._has('flame_1', 'flame_blue')) {
        eff.range = Math.round(base.range * 1.35);
        eff.burnDamage = Math.round(base.burnDamage * 1.6);
        eff.damage = base.damage + 2;
        eff.blueFlame = true;
        eff.color = '#3bc9db';
      }
      if (this._has('flame_2')) {
        eff.flameStreams = 3;
      }
      if (this._has('flame_3')) {
        eff.burnDuration = base.burnDuration * 1.5;
        eff.burnDamage = Math.round(eff.burnDamage * 1.5);
      }
    }

    return eff;
  }

  _unlockById(id) {
    const entry = this.weapons.find((w) => w.cfg.id === id);
    if (entry) {
      entry.unlocked = true;
      entry.ammo = entry.cfg.startAmmo;
    }
  }

  get current() {
    return this.weapons[this.activeIndex];
  }

  get currentCfg() {
    return this.getEffectiveCfg(this.weapons[this.activeIndex]);
  }

  selectSlot(slotNumber) {
    const idx = slotNumber - 1;
    if (idx < 0 || idx >= this.weapons.length) return false;
    if (!this.weapons[idx].unlocked) return false;
    if (this.activeIndex !== idx) {
      this.activeIndex = idx;
      audio.weaponSwitch();
    }
    return true;
  }

  cycle(step) {
    const len = this.weapons.length;
    for (let i = 1; i <= len; i++) {
      const idx = (this.activeIndex + step * i + len * 2) % len;
      if (this.weapons[idx].unlocked) {
        if (idx !== this.activeIndex) {
          this.activeIndex = idx;
          audio.weaponSwitch();
        }
        return true;
      }
    }
    return false;
  }

  unlockOrRefill(weaponId) {
    const idx = this.weapons.findIndex((w) => w.cfg.id === weaponId);
    if (idx === -1) return { newlyUnlocked: false, name: weaponId };
    const entry = this.weapons[idx];
    const maxA = this.getMaxAmmo(entry);
    if (!entry.unlocked) {
      entry.unlocked = true;
      entry.ammo = entry.cfg.infiniteAmmo ? Infinity : Math.min(maxA, entry.cfg.startAmmo);
      this.activeIndex = idx;
      return { newlyUnlocked: true, name: entry.cfg.name };
    }
    if (!entry.cfg.infiniteAmmo) {
      entry.ammo = Math.min(maxA, entry.ammo + entry.cfg.ammoRefill);
    }
    return { newlyUnlocked: false, name: entry.cfg.name };
  }

  refillAllProportional() {
    for (const entry of this.weapons) {
      if (entry.unlocked && !entry.cfg.infiniteAmmo) {
        entry.ammo = Math.min(this.getMaxAmmo(entry), entry.ammo + entry.cfg.ammoRefill);
      }
    }
  }

  refillRandomUnlocked() {
    const finite = this.weapons.filter((w) => w.unlocked && !w.cfg.infiniteAmmo);
    if (finite.length === 0) return 'AMUNICJA';
    const pick = finite[Math.floor(Math.random() * finite.length)];
    pick.ammo = Math.min(this.getMaxAmmo(pick), pick.ammo + pick.cfg.ammoRefill);
    return `${pick.cfg.name} +${pick.cfg.ammoRefill}`;
  }

  refillToFull() {
    for (const entry of this.weapons) {
      if (entry.unlocked && !entry.cfg.infiniteAmmo) {
        entry.ammo = this.getMaxAmmo(entry);
      }
    }
  }

  hasAmmoForCurrent() {
    const cur = this.current;
    return cur.cfg.infiniteAmmo || cur.ammo > 0;
  }

  consumeCurrentAmmo() {
    const cur = this.current;
    if (!cur.cfg.infiniteAmmo) {
      cur.ammo = Math.max(0, cur.ammo - 1);
    }
  }
}

export function drawWeaponSprite(ctx, weaponId, muzzleFlash, minigunSpin = 0) {
  let muzzleX = 22;
  let muzzleY = 2;

  const sprite = getSprite(`weapon_${weaponId}`);
  if (sprite) {
    const dims = {
      m1911: { x: 4, y: -4, w: 18, h: 14, mx: 21, my: 0 },
      revolver: { x: 3, y: -5, w: 22, h: 16, mx: 24, my: 0 },
      shotgun: { x: -4, y: -4, w: 30, h: 14, mx: 25, my: 1 },
      ak47: { x: -4, y: -5, w: 30, h: 16, mx: 25, my: 1 },
      minigun: { x: -4, y: -6, w: 32, h: 18, mx: 27, my: 2 },
      rpg: { x: -10, y: -6, w: 38, h: 18, mx: 28, my: 2 },
      flamethrower: { x: -6, y: -6, w: 34, h: 18, mx: 28, my: 1 },
    }[weaponId] || { x: -4, y: -5, w: 28, h: 16, mx: 24, my: 1 };

    const jitterY = weaponId === 'minigun' && minigunSpin > 0 ? Math.sin(minigunSpin * 30) * 0.9 : 0;
    ctx.drawImage(sprite, dims.x, dims.y + jitterY, dims.w, dims.h);

    if (muzzleFlash > 0) {
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(dims.mx, dims.my - 3, 6, 7);
      ctx.fillStyle = '#ff922b';
      ctx.fillRect(dims.mx + 3, dims.my - 2, 5, 5);
    }
    return;
  }

  // Fallback minimalist weapon draw
  ctx.fillStyle = '#495057';
  ctx.fillRect(4, 0, 18, 5);
  if (muzzleFlash > 0) {
    ctx.fillStyle = '#fff3bf';
    ctx.fillRect(muzzleX, muzzleY - 3, 6, 7);
  }
}
