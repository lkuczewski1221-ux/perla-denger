import {
  BOX_CONFIG,
  CATNIP_CONFIG,
  CAT_BOMB_CONFIG,
  GRAVITY,
  INVINCIBILITY_SNACK_CONFIG,
  MAX_FALL_SPEED,
  PLAYER_CONFIG,
  POWERS_CONFIG,
  TILE_SIZE,
  WELMA_CONFIG,
} from '../config.js';
import { audio } from '../audio.js';
import { drawWeaponSprite, WeaponInventory } from '../weapons.js';
import { CatBomb, PlayerBullet } from './Projectile.js';

export class Player {
  constructor(x, y, options = {}) {
    this.characterId = options.characterId || 'perla'; // 'perla' | 'welma'
    this.displayName = this.characterId === 'welma' ? 'Welma' : 'Perła';
    this.canWallClimb = this.characterId !== 'welma';
    this.baseJumpMult = this.characterId === 'welma' ? WELMA_CONFIG.jumpMultiplier : 1.0;
    this.jumpMult = this.baseJumpMult;
    this.speedUpgradeMult = 1.0;
    this.magnetRadius = 0;
    this.maxAirJumps = this.characterId === 'welma' ? WELMA_CONFIG.maxAirJumps : 0;
    this.airJumpsLeft = this.maxAirJumps;
    this.padAimActive = false;
    this.padAimAngle = 0;

    this.x = x;
    this.y = y;
    this.w = PLAYER_CONFIG.width;
    this.h = PLAYER_CONFIG.height;
    this.vx = 0;
    this.vy = 0;
    this.recoilVx = 0;
    this.facing = 1;

    this.onGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpBufferSource = null;
    this.onWall = 0;
    this.climbing = false;
    this.crouching = false;

    this.hp = PLAYER_CONFIG.maxHp;
    this.maxHp = PLAYER_CONFIG.maxHp;
    this.bombs = PLAYER_CONFIG.startBombs;
    this.maxBombs = PLAYER_CONFIG.maxBombs;
    this.superBombs = options.superBombs || options.superGrenades || 0;
    this.garlicAmmo = options.garlicAmmo || 0;
    this.useGarlic = false;
    this.invincSnacks = options.invincSnacks || options.invincibilitySnacks || 0;
    this.invincTimer = 0;

    this.isDead = false;
    this.respawnTimer = 0;
    this.lagTimer = 0;

    // Protective Box shelter state
    this.inBox = null;
    this.onionGasCooldown = 0;

    this.inventory = new WeaponInventory(options);
    this.applyHeroUpgrades(options.upgrades || {});

    this.fireTimer = 0;
    this.muzzleFlash = 0;
    this.minigunSpinTime = 0;
    this.minigunSpinAngle = 0;
    this.minigunSpinSfxTimer = 0;

    this.chargingBomb = false;
    this.bombChargeTime = 0;
    this.bombAimMode = 'key';

    this.iframeTimer = 0;
    this.catnipTimer = 0;
    this.poisonTimer = 0;
    this.poisonTickAccum = 0;
    this.poisonTickInterval = 1.0;
    this.poisonTickDamage = 3;

    this.hasShield = false;
    this.shieldAbsorbed = 0;
    this.hasWings = false;
    this.wingFlapTime = 0;
    this.wingSfxTimer = 0;

    this.squashX = 1;
    this.squashY = 1;
    this.runTime = 0;
    this.idleTime = 0;
    this.trailTimer = 0;
    this.trail = [];

    this.sprite = null;
    this.spriteLoaded = false;
    this._loadSprite();
  }

  _loadSprite() {
    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.onload = () => {
      this.sprite = img;
      this.spriteLoaded = true;
    };
    img.onerror = () => {
      this.sprite = null;
      this.spriteLoaded = false;
    };
    img.src = this.characterId === 'welma' ? 'assets/welma.png' : 'assets/perla.png';
  }

  respawnAt(x, y, hp = 80) {
    this.x = x;
    this.y = y;
    this.h = PLAYER_CONFIG.height;
    this.crouching = false;
    this.leaveBox();
    this.isDead = false;
    this.respawnTimer = 0;
    this.vx = 0;
    this.vy = 0;
    this.recoilVx = 0;
    this.climbing = false;
    this.onWall = 0;
    this.airJumpsLeft = this.maxAirJumps;
    this.chargingBomb = false;
    this.bombChargeTime = 0;
    this.poisonTimer = 0;
    this.poisonTickAccum = 0;
    this.hp = Math.min(this.maxHp, hp);
    this.iframeTimer = 1.6;
    this.squashX = 1;
    this.squashY = 1;
  }

  get isWelma() { return this.characterId === 'welma'; }
  get hasCatnip() { return this.catnipTimer > 0; }
  get isPoisoned() { return this.poisonTimer > 0; }
  get isInvincible() { return this.invincTimer > 0; }
  get hasInvincibility() { return this.invincTimer > 0; }
  get invincibilityTimer() { return this.invincTimer; }
  get invincibilitySnacks() { return this.invincSnacks; }
  set invincibilitySnacks(v) { this.invincSnacks = v; }
  get superGrenades() { return this.superBombs; }
  set superGrenades(v) { this.superBombs = v; }
  get garlicActive() { return this.useGarlic; }
  set garlicActive(v) { this.useGarlic = !!v; }
  get isHiddenInBox() { return this.inBox !== null; }

  enterBox(box, world) {
    if (!box) return;
    if (this.inBox && this.inBox.occupant === this) this.inBox.occupant = null;
    this.inBox = box;
    box.occupant = this;
    this.vx = 0;
    this.vy = 0;
    this.crouching = false;
    this.h = PLAYER_CONFIG.height;
    audio.boxEnter();
    if (world) {
      world.addFloatingText(box.x + box.w / 2, box.y - 10, 'W PUDEŁKU (BEZPIECZNIE!)', '#ffe066');
      world.unlockAchievement?.('box_camper');
    }
  }

  leaveBox() {
    if (this.inBox) {
      if (this.inBox.occupant === this) this.inBox.occupant = null;
      this.inBox = null;
    }
  }

  applyPoison(duration, tickInterval, tickDamage) {
    if (this.isInvincible || this.isHiddenInBox) return;
    this.poisonTimer = Math.max(this.poisonTimer, duration);
    this.poisonTickInterval = tickInterval;
    this.poisonTickDamage = tickDamage;
  }

  activateShield() {
    this.hasShield = true;
    this.shieldAbsorbed = 0;
  }

  activateWings() {
    this.hasWings = true;
  }

  applyHeroUpgrades(upgrades = {}) {
    const prevMaxHp = this.maxHp;
    const hpBonus = (upgrades.char_hp_1 ? 25 : 0) + (upgrades.char_hp_2 ? 50 : 0);
    this.maxHp = PLAYER_CONFIG.maxHp + hpBonus;
    if (this.maxHp > prevMaxHp) {
      this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMaxHp));
    }
    this.jumpMult = this.baseJumpMult * (upgrades.char_jump ? 1.15 : 1.0);
    this.speedUpgradeMult = upgrades.char_speed ? 1.15 : 1.0;
    this.maxBombs = PLAYER_CONFIG.maxBombs + (upgrades.char_bombs ? 4 : 0);
    this.magnetRadius = upgrades.char_magnet ? 135 : 0;
  }

  resetLevelPowers() {
    this.hasShield = false;
    this.shieldAbsorbed = 0;
    this.hasWings = false;
    this.catnipTimer = 0;
    this.poisonTimer = 0;
    this.invincTimer = 0;
    this.inBox = null;
  }

  update(dt, input, level, camera, world) {
    this.idleTime += dt;
    if (this.isDead) return;

    if (this.fireTimer > 0) this.fireTimer = Math.max(0, this.fireTimer - dt);
    if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);
    if (this.iframeTimer > 0) this.iframeTimer = Math.max(0, this.iframeTimer - dt);
    if (this.invincTimer > 0) this.invincTimer = Math.max(0, this.invincTimer - dt);
    if (this.onionGasCooldown > 0) this.onionGasCooldown = Math.max(0, this.onionGasCooldown - dt);

    // Toggle Garlic Ammo (Q for P1, / or M for P2)
    if (input.consumeGarlicToggle && input.consumeGarlicToggle()) {
      if (this.garlicAmmo > 0 || this.useGarlic) {
        this.useGarlic = !this.useGarlic;
        audio.weaponSwitch();
        world.addFloatingText(
          this.x + 13,
          this.y - 12,
          this.useGarlic ? 'AMUNICJA: CZOSNEK (3× NIETOPERZE)!' : 'AMUNICJA: ZWYKŁA',
          this.useGarlic ? '#d0bfff' : '#ffd43b'
        );
      } else {
        audio.emptyClick();
      }
    }
    if (this.useGarlic && this.garlicAmmo <= 0) {
      this.useGarlic = false;
    }

    // Use Invincibility Snack (E for P1, U for P2)
    if (input.consumeInvincSnack && input.consumeInvincSnack()) {
      if (this.invincSnacks > 0) {
        this.invincSnacks--;
        this.invincTimer = INVINCIBILITY_SNACK_CONFIG.duration;
        this.poisonTimer = 0;
        audio.invincibility();
        world.spawnParticles(this.x + 13, this.y + 15, '#ffd43b', 24, 180);
        world.addFloatingText(this.x + 13, this.y - 16, 'NIEŚMIERTELNOŚĆ (6s)!', '#ffd43b');
      } else {
        audio.emptyClick();
      }
    }

    // Weapon switching
    const slotReq = input.consumeWeaponSlot();
    if (slotReq > 0) {
      this.inventory.selectSlot(slotReq);
      this.minigunSpinTime = 0;
    }
    const wheelStep = input.consumeWheelStep();
    if (wheelStep !== 0) {
      this.inventory.cycle(wheelStep);
      this.minigunSpinTime = 0;
    }

    // Check Protective Box hiding & healing!
    if (this.inBox) {
      const box = this.inBox;
      this.vx = 0;
      this.vy = 0;
      this.x = box.x + (box.w - this.w) / 2;
      this.y = box.y + box.h - this.h;
      this.poisonTimer = 0;

      // Slowly heal while inside Protective Box (up to maxHealPerBox)
      if (this.hp < this.maxHp && box.healRemaining > 0) {
        const healAmt = Math.min(BOX_CONFIG.healPerSec * dt, box.healRemaining, this.maxHp - this.hp);
        box.healAccum = (box.healAccum || 0) + healAmt;
        if (box.healAccum >= 1) {
          const whole = Math.floor(box.healAccum);
          this.hp = Math.min(this.maxHp, this.hp + whole);
          box.healRemaining = Math.max(0, box.healRemaining - whole);
          box.healAccum -= whole;
          if (Math.random() < 0.35) {
            world.spawnParticles(box.x + box.w / 2, box.y + 4, '#69db7c', 2, 55);
          }
        }
      }

      // Exit box on jump, left/right movement, or shoot!
      const wantsJump = input.consumeJump();
      const wantsShoot = input.consumeShoot();
      if (wantsJump || wantsShoot || input.left || input.right) {
        this.leaveBox();
        audio.boxEnter();
        if (wantsJump) {
          this.vy = PLAYER_CONFIG.jumpVelocity * this.jumpMult * 0.85;
          this.onGround = false;
        }
      }
      return;
    }

    // Enter a nearby Protective Box when pressing Down (S / ArrowDown) on ground!
    if (this.onGround && input.consumeDown && input.consumeDown() && level.boxes) {
      const nearBox = level.findNearbyBox(this);
      if (nearBox) {
        this.enterBox(nearBox, world);
        return;
      }
    }

    // Poison DoT
    if (this.poisonTimer > 0 && !this.isInvincible) {
      this.poisonTimer = Math.max(0, this.poisonTimer - dt);
      this.poisonTickAccum += dt;
      if (Math.random() < dt * 7) {
        world.spawnParticles(this.x + Math.random() * this.w, this.y + Math.random() * this.h, '#51cf66', 1, 45);
      }
      if (this.poisonTickAccum >= this.poisonTickInterval) {
        this.poisonTickAccum -= this.poisonTickInterval;
        world.damagePlayerPoison(this.poisonTickDamage, this);
      }
    } else {
      this.poisonTickAccum = 0;
    }

    // Catnip buff & rainbow trail
    if (this.catnipTimer > 0) {
      this.catnipTimer = Math.max(0, this.catnipTimer - dt);
      this.trailTimer -= dt;
      if (this.trailTimer <= 0) {
        this.trailTimer = 0.035;
        this.trail.push({ x: this.x, y: this.y, w: this.w, h: this.h, hue: (this.idleTime * 360) % 360, alpha: 0.55 });
      }
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].alpha -= dt * 2.2;
      if (this.trail[i].alpha <= 0) this.trail.splice(i, 1);
    }

    const lerp = Math.min(1, dt * 13);
    this.squashX += (1 - this.squashX) * lerp;
    this.squashY += (1 - this.squashY) * lerp;

    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const wantsClimbUp = input.up;
    const wantsDown = input.down;
    const sprinting = input.sprint;

    // Crouching
    if (this.onGround && wantsDown && !this.climbing) {
      if (!this.crouching) {
        const diff = PLAYER_CONFIG.height - PLAYER_CONFIG.crouchHeight;
        this.y += diff;
        this.h = PLAYER_CONFIG.crouchHeight;
        this.crouching = true;
      }
    } else if (this.crouching) {
      const diff = PLAYER_CONFIG.height - PLAYER_CONFIG.crouchHeight;
      if (this._canStandUp(level, diff)) {
        this.y -= diff;
        this.h = PLAYER_CONFIG.height;
        this.crouching = false;
      }
    }

    let speed = PLAYER_CONFIG.baseSpeed * this.speedUpgradeMult;
    if (this.crouching) speed *= PLAYER_CONFIG.crouchMultiplier;
    else if (sprinting) speed *= PLAYER_CONFIG.sprintMultiplier;
    if (this.hasCatnip) speed *= CATNIP_CONFIG.speedMult;

    this.recoilVx *= Math.max(0, 1 - dt * 11);
    if (Math.abs(this.recoilVx) < 4) this.recoilVx = 0;

    this.vx = moveDir * speed + this.recoilVx;
    if (moveDir !== 0) {
      this.facing = moveDir;
      if (this.onGround) this.runTime += dt * (sprinting ? 1.35 : 1.0);
    } else {
      this.runTime = 0;
    }

    if (this.onGround) {
      this.coyoteTimer = 0.085;
      this.airJumpsLeft = this.maxAirJumps;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    const jumpReq = input.consumeJump();
    if (jumpReq) {
      this.jumpBufferTimer = 0.1;
      this.jumpBufferSource = jumpReq;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Wall climbing (Perła only! Welma uses High Jump + Double Jump instead!)
    const pushingTowardWall =
      (this.onWall === 1 && input.right) || (this.onWall === -1 && input.left);
    if (
      this.canWallClimb &&
      this.onWall !== 0 &&
      !this.crouching &&
      ((!this.onGround && (pushingTowardWall || wantsClimbUp || this.climbing)) ||
        (this.onGround && wantsClimbUp))
    ) {
      this.climbing = true;
      const climbSpeed = PLAYER_CONFIG.wallClimbSpeed * this.speedUpgradeMult * (this.hasCatnip ? 1.25 : 1);
      if (wantsClimbUp) this.vy = -climbSpeed;
      else if (wantsDown) this.vy = climbSpeed;
      else this.vy = 18;
    } else {
      this.climbing = false;
    }

    // Execute Jump / Wall-Jump / Welma Double Jump!
    if (this.jumpBufferTimer > 0) {
      const catnipJump = this.hasCatnip ? CATNIP_CONFIG.jumpMult : 1;
      if (this.climbing && this.onWall !== 0) {
        // Pressing W near a wall climbs smoothly instead of bouncing away; Space triggers Wall-Jump!
        if (this.jumpBufferSource === 'up') {
          this.jumpBufferTimer = 0;
        } else {
          this.vy = PLAYER_CONFIG.wallJumpVy * catnipJump;
          this.vx = -this.onWall * PLAYER_CONFIG.wallJumpVx;
          this.recoilVx = -this.onWall * 110;
          this.facing = -this.onWall;
          this.climbing = false;
          this.onGround = false;
          this.jumpBufferTimer = 0;
          this.coyoteTimer = 0;
          this.squashX = 0.85;
          this.squashY = 1.15;
          world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#d0d7e6', 6, 95);
          audio.wallJump();
        }
      } else if (this.coyoteTimer > 0) {
        this.vy = PLAYER_CONFIG.jumpVelocity * this.jumpMult * catnipJump;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squashX = 0.84;
        this.squashY = 1.18;
        world.spawnParticles(this.x + this.w / 2, this.y + this.h, '#c4b89b', 5, 80);
        audio.jump();
      } else if (this.airJumpsLeft > 0) {
        // Welma Double Jump!
        this.airJumpsLeft--;
        this.vy = WELMA_CONFIG.doubleJumpVelocity * catnipJump;
        this.jumpBufferTimer = 0;
        this.squashX = 0.8;
        this.squashY = 1.22;
        world.spawnParticles(this.x + this.w / 2, this.y + this.h, '#ffffff', 12, 130);
        world.spawnParticles(this.x + this.w / 2, this.y + this.h, '#a5d8ff', 6, 95);
        audio.doubleJump();
      }
    }

    // Gravity & Wings Flight
    if (!this.climbing) {
      const wantsFly = this.hasWings && (input.jumpHeld || (input.up && !this.onGround));
      if (wantsFly) {
        const wCfg = POWERS_CONFIG.wings;
        this.vy = Math.max(wCfg.maxRiseSpeed, this.vy - wCfg.liftAccel * dt);
        this.onGround = false;
        this.wingFlapTime += dt * 18;
        this.wingSfxTimer -= dt;
        if (this.wingSfxTimer <= 0) {
          this.wingSfxTimer = 0.22;
          audio.wingFlap();
          world.spawnParticles(this.x + this.w / 2, this.y + this.h, '#fff9db', 2, 55);
        }
      } else {
        const maxFall = this.hasWings ? POWERS_CONFIG.wings.maxGlideFall : MAX_FALL_SPEED;
        this.vy = Math.min(maxFall, this.vy + GRAVITY * dt);
        if (this.hasWings && !this.onGround) this.wingFlapTime += dt * 7;
      }
    }

    const wasOnGround = this.onGround;
    const preLandVy = this.vy;
    this._moveAndCollide(dt, level);

    if (!wasOnGround && this.onGround && preLandVy > 180) {
      this.squashX = 1.15;
      this.squashY = 0.85;
      world.spawnParticles(this.x + this.w / 2, this.y + this.h, '#c4b89b', 4, 65);
    }

    this._handleShooting(dt, input, camera, world);
    this._handleBombThrow(dt, input, camera, world);
  }

  _handleShooting(dt, input, camera, world) {
    const wCfg = this.inventory.currentCfg;
    const freshPress = input.consumeShoot();
    const holding = input.shootHeld;

    if (wCfg.spinUpTime > 0) {
      const reqSpin = wCfg.spinUpTime * (this.hasCatnip ? 0.55 : 1);
      if (holding && this.inventory.hasAmmoForCurrent()) {
        this.minigunSpinTime = Math.min(reqSpin, this.minigunSpinTime + dt);
        this.minigunSpinAngle += dt * (4 + (this.minigunSpinTime / reqSpin) * 14);
        if (this.minigunSpinTime < reqSpin) {
          this.minigunSpinSfxTimer -= dt;
          if (this.minigunSpinSfxTimer <= 0) {
            this.minigunSpinSfxTimer = 0.12;
            audio.minigunSpin();
          }
          return;
        }
        this._fireCurrentWeapon(input.aimWithMouse, input.mouse, camera, world, freshPress);
      } else {
        this.minigunSpinTime = Math.max(0, this.minigunSpinTime - dt * 1.5);
        if (freshPress && !this.inventory.hasAmmoForCurrent()) audio.emptyClick();
      }
      return;
    }

    // Track left-joystick 360-degree aiming direction for Pad shooting & sight reticle!
    if (input.aimDir) {
      this.padAimActive = true;
      this.padAimAngle = Math.atan2(input.aimDir.y, input.aimDir.x);
    } else {
      this.padAimActive = false;
      this.padAimAngle = this.facing >= 0 ? 0 : Math.PI;
    }

    const shouldFire = wCfg.automatic ? freshPress || holding : freshPress;
    if (shouldFire) {
      this._fireCurrentWeapon(input.aimWithMouse, input.mouse, camera, world, freshPress, input.aimDir);
    }
  }

  _fireCurrentWeapon(aimWithMouse, mouse, camera, world, isFreshPress, aimDir = null) {
    if (this.fireTimer > 0) return;
    const usingGarlic = this.useGarlic && this.garlicAmmo > 0;
    if (!usingGarlic && !this.inventory.hasAmmoForCurrent()) {
      if (isFreshPress) audio.emptyClick();
      return;
    }

    const wCfg = this.inventory.currentCfg;
    const cooldown = wCfg.cooldown * (this.hasCatnip ? CATNIP_CONFIG.fireCooldownMult : 1);
    this.fireTimer = cooldown;
    this.muzzleFlash = 0.065;

    if (usingGarlic) {
      this.garlicAmmo = Math.max(0, this.garlicAmmo - 1);
      if (this.garlicAmmo === 0) this.useGarlic = false;
    } else {
      this.inventory.consumeCurrentAmmo();
    }

    const cx = this.x + this.w / 2;
    const cy = this.y + this.h * 0.52;
    let baseAngle = this.facing >= 0 ? 0 : Math.PI;

    if (aimWithMouse) {
      const worldMouseX = mouse.x + camera.x;
      const worldMouseY = mouse.y + camera.y;
      baseAngle = Math.atan2(worldMouseY - cy, worldMouseX - cx);
      this.facing = Math.cos(baseAngle) >= 0 ? 1 : -1;
    } else if (aimDir) {
      baseAngle = Math.atan2(aimDir.y, aimDir.x);
      if (Math.abs(aimDir.x) > 0.22) this.facing = aimDir.x >= 0 ? 1 : -1;
    }

    const spreadRad = (wCfg.spreadDeg * Math.PI) / 180;
    const count = wCfg.isFlamethrower ? (wCfg.flameStreams || 2) : wCfg.pellets;
    for (let i = 0; i < count; i++) {
      let angOffset = 0;
      if (wCfg.pellets > 1) {
        const t = i / (wCfg.pellets - 1) - 0.5;
        angOffset = t * spreadRad * 2 + (Math.random() - 0.5) * 0.05;
      } else if (spreadRad > 0) {
        angOffset = (Math.random() - 0.5) * spreadRad * 2;
      }
      const ang = baseAngle + angOffset;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const bx = cx + dx * 18;
      const by = cy + dy * 18;
      world.bullets.push(
        new PlayerBullet(
          bx - (wCfg.isFlamethrower ? 8 : 3),
          by - (wCfg.isFlamethrower ? 8 : 3),
          dx * wCfg.bulletSpeed,
          dy * wCfg.bulletSpeed,
          wCfg,
          { garlic: usingGarlic }
        )
      );
    }

    const recoilDir = -Math.cos(baseAngle);
    this.recoilVx = Math.max(-220, Math.min(220, this.recoilVx + recoilDir * wCfg.recoil));
    if (wCfg.id === 'revolver' || wCfg.id === 'shotgun' || wCfg.id === 'rpg') {
      world.addShake(0.14, wCfg.id === 'rpg' ? 9 : 5);
    }

    world.spawnParticles(
      cx + Math.cos(baseAngle) * 18,
      cy + Math.sin(baseAngle) * 18,
      usingGarlic ? '#d0bfff' : wCfg.color,
      wCfg.id === 'shotgun' ? 8 : 4,
      110
    );
    if (usingGarlic) audio.garlicShot();
    else audio.shootWeapon(wCfg.id);
  }

  _computeBombThrowVelocity(aimMode, mouse, camera, chargeRatio, aimDir = null) {
    const speed =
      CAT_BOMB_CONFIG.minThrowSpeed +
      (CAT_BOMB_CONFIG.maxThrowSpeed - CAT_BOMB_CONFIG.minThrowSpeed) * chargeRatio;
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h * 0.4;

    if (aimMode === 'mouse') {
      const worldMouseX = mouse.x + camera.x;
      const worldMouseY = mouse.y + camera.y;
      const dx = worldMouseX - cx;
      const dy = worldMouseY - cy;
      const ang = Math.atan2(dy, dx);
      this.facing = dx >= 0 ? 1 : -1;
      return { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed - 95 };
    }

    if (aimDir) {
      const ang = Math.atan2(aimDir.y, aimDir.x);
      if (Math.abs(aimDir.x) > 0.22) this.facing = aimDir.x >= 0 ? 1 : -1;
      return { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed - 95 };
    }

    const angleRad = (CAT_BOMB_CONFIG.defaultAngleDeg * Math.PI) / 180;
    return {
      vx: this.facing * Math.cos(angleRad) * speed,
      vy: -Math.sin(angleRad) * speed - 60,
    };
  }

  _handleBombThrow(dt, input, camera, world) {
    const startMode = input.consumeBombStart();
    if (startMode) {
      if (this.bombs <= 0 && this.superBombs <= 0) {
        audio.emptyClick();
        return;
      }
      this.chargingBomb = true;
      this.bombChargeTime = 0;
      this.bombAimMode = startMode;
    }

    if (this.chargingBomb) {
      if (input.bombHeld) {
        this.bombChargeTime = Math.min(CAT_BOMB_CONFIG.maxChargeTime, this.bombChargeTime + dt);
      }
      const releaseMode = input.consumeBombRelease();
      if (releaseMode || !input.bombHeld) {
        const mode = releaseMode || this.bombAimMode;
        const chargeRatio = Math.min(1, this.bombChargeTime / CAT_BOMB_CONFIG.maxChargeTime);
        const vel = this._computeBombThrowVelocity(mode, input.mouse, camera, chargeRatio, input.aimDir);
        this.chargingBomb = false;
        this.bombChargeTime = 0;

        if (this.superBombs > 0) {
          this.superBombs--;
          const bx = this.x + this.w / 2 - 11;
          const by = this.y + this.h * 0.35 - 11;
          world.catBombs.push(new CatBomb(bx, by, vel.vx, vel.vy, true));
          world.addFloatingText(this.x + 13, this.y - 16, 'SUPER KOCI GRANAT!', '#ffd43b');
          audio.meow();
        } else if (this.bombs > 0) {
          this.bombs--;
          const bx = this.x + this.w / 2 - CAT_BOMB_CONFIG.width / 2;
          const by = this.y + this.h * 0.35 - CAT_BOMB_CONFIG.height / 2;
          world.catBombs.push(new CatBomb(bx, by, vel.vx, vel.vy, false));
          audio.meow();
        }
      }
    }
  }

  _canStandUp(level, diff) {
    const testY = this.y - diff;
    const leftC = Math.floor(this.x / TILE_SIZE);
    const rightC = Math.floor((this.x + this.w - 0.01) / TILE_SIZE);
    const topR = Math.floor(testY / TILE_SIZE);
    for (let c = leftC; c <= rightC; c++) {
      if (level.isSolidTile(c, topR)) return false;
    }
    return true;
  }

  _moveAndCollide(dt, level) {
    this.x += this.vx * dt;
    this.onWall = 0;

    let leftC = Math.floor(this.x / TILE_SIZE);
    let rightC = Math.floor((this.x + this.w - 0.01) / TILE_SIZE);
    let topR = Math.floor(this.y / TILE_SIZE);
    let botR = Math.floor((this.y + this.h - 0.01) / TILE_SIZE);

    if (this.vx > 0) {
      for (let r = topR; r <= botR; r++) {
        if (level.isSolidTile(rightC, r)) {
          this.x = rightC * TILE_SIZE - this.w;
          this.vx = 0;
          this.recoilVx = 0;
          this.onWall = 1;
          break;
        }
      }
    } else if (this.vx < 0) {
      for (let r = topR; r <= botR; r++) {
        if (level.isSolidTile(leftC, r)) {
          this.x = (leftC + 1) * TILE_SIZE;
          this.vx = 0;
          this.recoilVx = 0;
          this.onWall = -1;
          break;
        }
      }
    }

    if (this.onWall === 0) {
      const probeTop = Math.floor((this.y + 4) / TILE_SIZE);
      const probeBot = Math.floor((this.y + this.h - 4) / TILE_SIZE);
      const cRight = Math.floor((this.x + this.w + 1.5) / TILE_SIZE);
      const cLeft = Math.floor((this.x - 1.5) / TILE_SIZE);
      for (let r = probeTop; r <= probeBot; r++) {
        if (level.isSolidTile(cRight, r)) { this.onWall = 1; break; }
        if (level.isSolidTile(cLeft, r)) { this.onWall = -1; break; }
      }
    }

    this.y += this.vy * dt;
    this.onGround = false;

    leftC = Math.floor(this.x / TILE_SIZE);
    rightC = Math.floor((this.x + this.w - 0.01) / TILE_SIZE);
    topR = Math.floor(this.y / TILE_SIZE);
    botR = Math.floor((this.y + this.h - 0.01) / TILE_SIZE);

    if (this.vy > 0) {
      for (let c = leftC; c <= rightC; c++) {
        if (level.isSolidTile(c, botR)) {
          this.y = botR * TILE_SIZE - this.h;
          this.vy = 0;
          this.onGround = true;
          level.triggerCrumblingAt(c, botR);
          break;
        }
      }
    } else if (this.vy < 0) {
      for (let c = leftC; c <= rightC; c++) {
        if (level.isSolidTile(c, topR)) {
          this.y = (topR + 1) * TILE_SIZE;
          this.vy = 0;
          break;
        }
      }
    }
  }

  takeDamage(amount, world) {
    if (this.isDead || this.iframeTimer > 0 || this.isInvincible) return 0;
    let finalDmg = amount;
    if (this.hasShield) {
      const reduced = Math.max(1, Math.ceil(amount * POWERS_CONFIG.shield.damageMultiplier));
      const blocked = amount - reduced;
      finalDmg = reduced;
      this.shieldAbsorbed += blocked;
      audio.shieldClang();
      world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#74c0fc', 10, 145);
      if (!POWERS_CONFIG.shield.wholeLevel && this.shieldAbsorbed >= POWERS_CONFIG.shield.maxAbsorb) {
        this.hasShield = false;
        world.addFloatingText(this.x + 12, this.y - 18, 'TARCZA ROZBITA!', '#74c0fc');
      }
    }
    this.hp = Math.max(0, this.hp - finalDmg);
    this.iframeTimer = PLAYER_CONFIG.iframeDuration;
    this.squashX = 1.22;
    this.squashY = 0.78;
    world.addShake(0.28, 9);
    world.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ff6b6b', 14, 175);
    audio.hurt();
    return finalDmg;
  }

  render(ctx, input, camera) {
    if (this.isDead || this.isHiddenInBox) return;

    for (const tr of this.trail) {
      ctx.save();
      ctx.globalAlpha = tr.alpha;
      ctx.fillStyle = `hsl(${tr.hue}, 90%, 60%)`;
      ctx.beginPath();
      ctx.roundRect(tr.x + 2, tr.y + 2, tr.w - 4, tr.h - 4, 6);
      ctx.fill();
      ctx.restore();
    }

    if (this.chargingBomb && input && camera) {
      this._renderBombArc(ctx, input, camera);
    }

    // Crisp retro aiming reticle when aiming with Left Joystick on Gamepad!
    if (this.padAimActive) {
      const acx = this.x + this.w / 2;
      const acy = this.y + this.h * 0.52;
      const rx = acx + Math.cos(this.padAimAngle) * 44;
      const ry = acy + Math.sin(this.padAimAngle) * 44;
      ctx.save();
      ctx.strokeStyle = this.isWelma ? 'rgba(255, 135, 135, 0.85)' : 'rgba(255, 224, 102, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - 9, ry); ctx.lineTo(rx - 4, ry);
      ctx.moveTo(rx + 4, ry); ctx.lineTo(rx + 9, ry);
      ctx.moveTo(rx, ry - 9); ctx.lineTo(rx, ry - 4);
      ctx.moveTo(rx, ry + 4); ctx.lineTo(rx, ry + 9);
      ctx.stroke();
      ctx.restore();
    }

    if (this.iframeTimer > 0 && Math.floor(this.iframeTimer * 20) % 2 === 0) {
      return;
    }

    ctx.save();
    const cx = this.x + this.w / 2;
    const cy = this.y + this.h / 2;
    ctx.translate(cx, cy);

    let rot = 0;
    if (this.climbing) {
      rot = this.onWall === 1 ? -Math.PI / 2 : Math.PI / 2;
    } else if (Math.abs(this.vx) > 15 && this.onGround) {
      const step = Math.floor(this.runTime / 0.15) % 2 === 0 ? 1 : -1;
      rot = step * 0.14;
    }
    ctx.rotate(rot);

    let breathY = 1;
    if (Math.abs(this.vx) < 10 && this.onGround && !this.climbing) {
      breathY = 1.0 + (Math.sin(this.idleTime * 4.5) * 0.5 + 0.5) * 0.04;
    }

    const crouchScaleY = this.crouching ? 0.72 : 1.0;
    ctx.scale(this.facing * this.squashX, this.squashY * breathY * crouchScaleY);

    if (this.hasWings) {
      const flap = Math.sin(this.wingFlapTime) * 7;
      ctx.save();
      ctx.fillStyle = '#fff9db';
      ctx.strokeStyle = '#d9950b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.lineTo(-24, -12 + flap);
      ctx.lineTo(-20, 4 + flap * 0.6);
      ctx.lineTo(-8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Golden Invincibility aura!
    if (this.isInvincible) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 224, 102, ${0.28 + Math.sin(this.idleTime * 18) * 0.15})`;
      ctx.strokeStyle = '#fff3bf';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (this.hasCatnip) {
      ctx.save();
      const hue = Math.floor(this.idleTime * 360) % 360;
      ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
      ctx.shadowBlur = 14;
      ctx.strokeStyle = `hsla(${hue}, 100%, 68%, 0.75)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (this.isPoisoned) {
      ctx.save();
      ctx.strokeStyle = 'rgba(81, 207, 102, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18 + Math.sin(this.idleTime * 10) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.spriteLoaded && this.sprite) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.shadowColor = this.isInvincible
        ? '#ffd43b'
        : this.isPoisoned
          ? '#51cf66'
          : this.hasCatnip
            ? '#38d9a9'
            : this.characterId === 'welma'
              ? 'rgba(165, 216, 255, 0.65)'
              : 'rgba(255, 248, 220, 0.55)';
      ctx.shadowBlur = 5;
      const drawW = this.characterId === 'welma' ? 38 : 36;
      const drawH = this.characterId === 'welma' ? 40 : 36;
      ctx.drawImage(this.sprite, -drawW / 2, -drawH / 2 - 4, drawW, drawH);
      ctx.restore();
    } else {
      this._drawFallbackCharacter(ctx);
    }

    drawWeaponSprite(ctx, this.inventory.currentCfg.id, this.muzzleFlash, this.minigunSpinAngle);

    if (this.hasShield) {
      ctx.save();
      const pulse = 0.22 + Math.sin(this.idleTime * 6) * 0.08;
      ctx.fillStyle = `rgba(77, 171, 247, ${pulse})`;
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Small P1 / P2 badge above head in 2P co-op
    if (this.showCoopTag) {
      ctx.fillStyle = this.characterId === 'welma' ? '#74c0fc' : '#ffd43b';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.characterId === 'welma' ? 'P2 WELMA' : 'P1 PERŁA', cx, this.y - 8);
      ctx.textAlign = 'left';
    }
  }

  _renderBombArc(ctx, input, camera) {
    const chargeRatio = Math.min(1, this.bombChargeTime / CAT_BOMB_CONFIG.maxChargeTime);
    const vel = this._computeBombThrowVelocity(this.bombAimMode, input.mouse, camera, chargeRatio, input.aimDir);
    const sx = this.x + this.w / 2;
    const sy = this.y + this.h * 0.35;

    ctx.save();
    for (let i = 1; i <= 10; i++) {
      const t = i * 0.055;
      const px = sx + vel.vx * t;
      const py = sy + vel.vy * t + 0.5 * GRAVITY * t * t;
      ctx.fillStyle = this.superBombs > 0
        ? `rgba(255, 212, 59, ${0.95 - i * 0.075})`
        : `rgba(255, 224, 102, ${0.9 - i * 0.075})`;
      ctx.beginPath();
      ctx.arc(px, py, this.superBombs > 0 ? 3.2 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const bw = 28;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(this.x - 1, this.y - 12, bw, 5);
    ctx.fillStyle = this.superBombs > 0 ? '#ffd43b' : '#ff922b';
    ctx.fillRect(this.x, this.y - 11, (bw - 2) * chargeRatio, 3);
    ctx.restore();
  }

  _drawFallbackCharacter(ctx) {
    if (this.characterId === 'welma') {
      ctx.fillStyle = '#e9ecef';
      ctx.fillRect(-10, -8, 20, 20);
      ctx.fillStyle = '#868e96';
      ctx.fillRect(-8, -22, 5, 14);
      ctx.fillRect(3, -22, 5, 14);
      ctx.fillStyle = '#f783ac';
      ctx.fillRect(6, -1, 3, 2);
      ctx.fillStyle = '#111';
      ctx.fillRect(3, -5, 3, 3);
      return;
    }
    ctx.fillStyle = '#181a1f';
    ctx.fillRect(-11, -10, 22, 22);
    ctx.fillRect(-11, -16, 6, 6);
    ctx.fillRect(5, -16, 6, 6);
    ctx.fillStyle = '#f1f3f5';
    ctx.fillRect(-7, 2, 14, 9);
    ctx.fillStyle = '#c0ca33';
    ctx.fillRect(-6, -6, 4, 3);
    ctx.fillRect(3, -6, 4, 3);
  }
}
