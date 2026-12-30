import { VIEWPORT } from './config.js';

function createPadSlot() {
  return {
    connected: false,
    id: '',
    aimX: 0,
    aimY: 0,
    hasAim: false,
    cur: Object.create(null),
    pressed: Object.create(null),
    released: Object.create(null),
    consumePress(btn) {
      if (this.pressed[btn]) {
        this.pressed[btn] = false;
        return true;
      }
      return false;
    },
    consumeRelease(btn) {
      if (this.released[btn]) {
        this.released[btn] = false;
        return true;
      }
      return false;
    },
  };
}

export class InputHandler {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = Object.create(null);
    this.queuedPresses = Object.create(null);
    this.releasedKeys = Object.create(null);
    this.wheelDelta = 0;
    this.pads = [createPadSlot(), createPadSlot()];

    this.mouse = {
      x: VIEWPORT.width / 2,
      y: VIEWPORT.height / 2,
      left: false,
      right: false,
      leftQueued: false,
      rightQueued: false,
      rightReleased: false,
      clicked: false,
    };

    this._onKeyDown = (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys[e.code]) {
        this.queuedPresses[e.code] = true;
      }
      this.keys[e.code] = true;
    };

    this._onKeyUp = (e) => {
      if (this.keys[e.code]) {
        this.releasedKeys[e.code] = true;
      }
      this.keys[e.code] = false;
    };

    this._onBlur = () => {
      this.reset();
    };

    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * VIEWPORT.width;
      this.mouse.y = ((e.clientY - rect.top) / rect.height) * VIEWPORT.height;
    };

    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      if (e.button === 0) {
        this.mouse.left = true;
        this.mouse.leftQueued = true;
        this.mouse.clicked = true;
      } else if (e.button === 2) {
        this.mouse.right = true;
        this.mouse.rightQueued = true;
      }
    };

    this._onMouseUp = (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) {
        if (this.mouse.right) this.mouse.rightReleased = true;
        this.mouse.right = false;
      }
    };

    this._onWheel = (e) => {
      e.preventDefault();
      this.wheelDelta += e.deltaY > 0 ? 1 : -1;
    };

    this._onContextMenu = (e) => e.preventDefault();

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.canvas.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', this._onContextMenu);
  }

  reset() {
    for (const k of Object.keys(this.keys)) this.keys[k] = false;
    this.clearQueued();
    this.mouse.left = false;
    this.mouse.right = false;
  }

  clearQueued() {
    for (const k of Object.keys(this.queuedPresses)) delete this.queuedPresses[k];
    for (const k of Object.keys(this.releasedKeys)) delete this.releasedKeys[k];
    this.mouse.leftQueued = false;
    this.mouse.rightQueued = false;
    this.mouse.rightReleased = false;
    this.mouse.clicked = false;
    this.wheelDelta = 0;
    for (const pad of this.pads) {
      for (const k of Object.keys(pad.pressed)) pad.pressed[k] = false;
      for (const k of Object.keys(pad.released)) pad.released[k] = false;
    }
  }

  get connectedGamepads() {
    return this.pads.filter((p) => p.connected).length;
  }

  // Poll browser Gamepad API (Xbox / PlayStation / Switch / USB controllers)
  // Pad 0 -> P1 (Perła), Pad 1 -> P2 (Królik Welma)
  pollGamepads() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const raw = navigator.getGamepads() || [];
    const activePads = [];
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] && raw[i].connected) activePads.push(raw[i]);
    }

    const DZ = 0.35;
    for (let slotIdx = 0; slotIdx < 2; slotIdx++) {
      const slot = this.pads[slotIdx];
      const gp = activePads[slotIdx] || null;
      if (!gp) {
        slot.connected = false;
        slot.id = '';
        slot.aimX = 0;
        slot.aimY = 0;
        slot.hasAim = false;
        for (const k of Object.keys(slot.cur)) slot.cur[k] = false;
        continue;
      }

      slot.connected = true;
      slot.id = gp.id || `Pad ${slotIdx + 1}`;
      const b = (idx) => !!(gp.buttons && gp.buttons[idx] && gp.buttons[idx].pressed);
      const ax0 = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
      const ax1 = gp.axes && gp.axes.length > 1 ? gp.axes[1] : 0;

      // Left joystick 360-degree aiming (plus 8-way D-Pad fallback when stick is neutral!)
      const mag = Math.hypot(ax0, ax1);
      if (mag >= 0.32) {
        slot.aimX = ax0 / mag;
        slot.aimY = ax1 / mag;
        slot.hasAim = true;
      } else {
        const dx = (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
        const dy = (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
        const dmag = Math.hypot(dx, dy);
        if (dmag > 0) {
          slot.aimX = dx / dmag;
          slot.aimY = dy / dmag;
          slot.hasAim = true;
        } else {
          slot.aimX = 0;
          slot.aimY = 0;
          slot.hasAim = false;
        }
      }

      const next = {
        left: ax0 < -DZ || b(14),
        right: ax0 > DZ || b(15),
        up: ax1 < -DZ || b(12),
        down: ax1 > DZ || b(13),
        jump: b(0),                  // A / Cross
        bomb: b(1) || b(6),          // B / Circle or L2
        shoot: b(2) || b(7),         // X / Square or R2
        garlic: b(3),                // Y / Triangle
        weaponPrev: b(4),            // L1 / LB
        weaponNext: b(5),            // R1 / RB
        invinc: b(8) || b(10),       // Back / Select or L3
        start: b(9),                 // Start / Options
        sprint: b(10) || Math.abs(ax0) > 0.88,
      };

      for (const [k, val] of Object.entries(next)) {
        const was = !!slot.cur[k];
        if (val && !was) slot.pressed[k] = true;
        if (!val && was) slot.released[k] = true;
        slot.cur[k] = val;
      }
    }
  }

  isDown(code) {
    return !!this.keys[code];
  }

  consumePress(code) {
    if (this.queuedPresses[code]) {
      delete this.queuedPresses[code];
      return true;
    }
    return false;
  }

  consumeRelease(code) {
    if (this.releasedKeys[code]) {
      delete this.releasedKeys[code];
      return true;
    }
    return false;
  }

  consumeCanvasClick() {
    if (this.mouse.clicked) {
      this.mouse.clicked = false;
      return { x: this.mouse.x, y: this.mouse.y };
    }
    return null;
  }

  // Player 1 (Perła) adapter — keyboard + mouse + Gamepad 1 (Pad 0)
  createP1View(isCoop) {
    const self = this;
    const pad = this.pads[0];
    return {
      get left() { return self.isDown('KeyA') || (!isCoop && self.isDown('ArrowLeft')) || !!pad.cur.left; },
      get right() { return self.isDown('KeyD') || (!isCoop && self.isDown('ArrowRight')) || !!pad.cur.right; },
      get up() { return self.isDown('KeyW') || (!isCoop && self.isDown('ArrowUp')) || !!pad.cur.up; },
      get down() { return self.isDown('KeyS') || (!isCoop && self.isDown('ArrowDown')) || !!pad.cur.down; },
      consumeDown() {
        return self.consumePress('KeyS') || (!isCoop && self.consumePress('ArrowDown')) || pad.consumePress('down');
      },
      get sprint() {
        return self.isDown('ShiftLeft') || (!isCoop && self.isDown('ShiftRight')) || !!pad.cur.sprint;
      },
      get jumpHeld() {
        return (
          self.isDown('Space') ||
          self.isDown('KeyW') ||
          (!isCoop && self.isDown('ArrowUp')) ||
          !!pad.cur.jump ||
          !!pad.cur.up
        );
      },
      consumeJump() {
        const sp = self.consumePress('Space') || pad.consumePress('jump');
        const up = self.consumePress('KeyW') || (!isCoop && self.consumePress('ArrowUp')) || pad.consumePress('up');
        if (sp) return 'space';
        if (up) return 'up';
        return false;
      },
      get shootHeld() { return self.isDown('KeyF') || self.mouse.left || !!pad.cur.shoot; },
      get aimWithMouse() { return self.mouse.left || self.mouse.leftQueued; },
      get aimDir() { return pad.hasAim ? { x: pad.aimX, y: pad.aimY } : null; },
      get mouse() { return self.mouse; },
      consumeShoot() {
        const key = self.consumePress('KeyF') || pad.consumePress('shoot');
        const click = self.mouse.leftQueued;
        self.mouse.leftQueued = false;
        return key || click;
      },
      get bombHeld() { return self.isDown('KeyG') || self.mouse.right || !!pad.cur.bomb; },
      consumeBombStart() {
        const key = self.consumePress('KeyG') || pad.consumePress('bomb');
        const click = self.mouse.rightQueued;
        self.mouse.rightQueued = false;
        return key ? 'key' : click ? 'mouse' : null;
      },
      consumeBombRelease() {
        const key = self.consumeRelease('KeyG') || pad.consumeRelease('bomb');
        const mouse = self.mouse.rightReleased;
        self.mouse.rightReleased = false;
        return mouse ? 'mouse' : key ? 'key' : null;
      },
      consumeWeaponSlot() {
        for (let i = 1; i <= 7; i++) {
          if (self.consumePress(`Digit${i}`)) return i;
        }
        return 0;
      },
      consumeWheelStep() {
        if (pad.consumePress('weaponPrev')) return -1;
        if (pad.consumePress('weaponNext')) return 1;
        if (self.wheelDelta === 0) return 0;
        const step = self.wheelDelta > 0 ? 1 : -1;
        self.wheelDelta = 0;
        return step;
      },
      consumeGarlicToggle() { return self.consumePress('KeyQ') || pad.consumePress('garlic'); },
      consumeInvincSnack() { return self.consumePress('KeyE') || pad.consumePress('invinc'); },
    };
  }

  // Player 2 (Królik Welma) adapter — laptop-friendly keyboard + Gamepad 2 (Pad 1)!
  createP2View() {
    const self = this;
    const pad = this.pads[1];
    return {
      get left() { return self.isDown('ArrowLeft') || !!pad.cur.left; },
      get right() { return self.isDown('ArrowRight') || !!pad.cur.right; },
      get up() { return self.isDown('ArrowUp') || !!pad.cur.up; },
      get down() { return self.isDown('ArrowDown') || !!pad.cur.down; },
      consumeDown() { return self.consumePress('ArrowDown') || pad.consumePress('down'); },
      get sprint() { return self.isDown('ShiftRight') || !!pad.cur.sprint; },
      get jumpHeld() { return self.isDown('ArrowUp') || !!pad.cur.jump || !!pad.cur.up; },
      consumeJump() { return self.consumePress('ArrowUp') || pad.consumePress('jump') || pad.consumePress('up'); },
      get shootHeld() { return self.isDown('KeyL') || !!pad.cur.shoot; },
      get aimWithMouse() { return false; },
      get aimDir() { return pad.hasAim ? { x: pad.aimX, y: pad.aimY } : null; },
      get mouse() { return self.mouse; },
      consumeShoot() { return self.consumePress('KeyL') || pad.consumePress('shoot'); },
      get bombHeld() { return self.isDown('Enter') || self.isDown('KeyK') || !!pad.cur.bomb; },
      consumeBombStart() {
        return (self.consumePress('Enter') || self.consumePress('KeyK') || pad.consumePress('bomb')) ? 'key' : null;
      },
      consumeBombRelease() {
        return (self.consumeRelease('Enter') || self.consumeRelease('KeyK') || pad.consumeRelease('bomb')) ? 'key' : null;
      },
      consumeWeaponSlot() { return 0; },
      consumeWheelStep() {
        if (self.consumePress('Comma') || pad.consumePress('weaponPrev')) return -1;
        if (self.consumePress('Period') || pad.consumePress('weaponNext')) return 1;
        return 0;
      },
      consumeGarlicToggle() { return self.consumePress('Slash') || self.consumePress('KeyM') || pad.consumePress('garlic'); },
      consumeInvincSnack() { return self.consumePress('KeyU') || pad.consumePress('invinc'); },
    };
  }

  // Global shortcuts (Keyboard + Gamepad Start/A)
  consumePause() { return this.consumePress('KeyP') || this.consumePress('Escape') || this.pads[0].consumePress('start'); }
  consumeRestart() { return this.consumePress('KeyR'); }
  consumeHelp() { return this.consumePress('KeyH'); }
  consumeDebugSkip() { return this.consumePress('KeyN'); }
  consumeFreeplayCatnip() { return this.consumePress('KeyC'); }
  consumeCoopJoin() {
    return this.consumePress('Enter') || this.pads[1].consumePress('start') || this.pads[1].consumePress('jump');
  }
  consumeSkipCutscene() {
    return (
      this.consumePress('Space') ||
      this.consumePress('Escape') ||
      this.consumePress('Enter') ||
      this.pads[0].consumePress('jump') ||
      this.pads[0].consumePress('start')
    );
  }
}
