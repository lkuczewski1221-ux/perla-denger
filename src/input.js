import { VIEWPORT } from './config.js';

export class InputHandler {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = Object.create(null);
    this.queuedPresses = Object.create(null);
    this.releasedKeys = Object.create(null);
    this.wheelDelta = 0;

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

  // Player 1 (Perła) adapter — in 1P mode arrows also work; in 2P mode WASD + mouse only
  createP1View(isCoop) {
    const self = this;
    return {
      get left() { return self.isDown('KeyA') || (!isCoop && self.isDown('ArrowLeft')); },
      get right() { return self.isDown('KeyD') || (!isCoop && self.isDown('ArrowRight')); },
      get up() { return self.isDown('KeyW') || (!isCoop && self.isDown('ArrowUp')); },
      get down() { return self.isDown('KeyS') || (!isCoop && self.isDown('ArrowDown')); },
      consumeDown() { return self.consumePress('KeyS') || (!isCoop && self.consumePress('ArrowDown')); },
      get sprint() { return self.isDown('ShiftLeft') || (!isCoop && self.isDown('ShiftRight')); },
      get jumpHeld() {
        return self.isDown('Space') || self.isDown('KeyW') || (!isCoop && self.isDown('ArrowUp'));
      },
      consumeJump() {
        const sp = self.consumePress('Space');
        const up = self.consumePress('KeyW') || (!isCoop && self.consumePress('ArrowUp'));
        if (sp) return 'space';
        if (up) return 'up';
        return false;
      },
      get shootHeld() { return self.isDown('KeyF') || self.mouse.left; },
      get aimWithMouse() { return self.mouse.left || self.mouse.leftQueued; },
      get mouse() { return self.mouse; },
      consumeShoot() {
        const key = self.consumePress('KeyF');
        const click = self.mouse.leftQueued;
        self.mouse.leftQueued = false;
        return key || click;
      },
      get bombHeld() { return self.isDown('KeyG') || self.mouse.right; },
      consumeBombStart() {
        const key = self.consumePress('KeyG');
        const click = self.mouse.rightQueued;
        self.mouse.rightQueued = false;
        return key ? 'key' : click ? 'mouse' : null;
      },
      consumeBombRelease() {
        const key = self.consumeRelease('KeyG');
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
        if (self.wheelDelta === 0) return 0;
        const step = self.wheelDelta > 0 ? 1 : -1;
        self.wheelDelta = 0;
        return step;
      },
      consumeGarlicToggle() { return self.consumePress('KeyQ'); },
      consumeInvincSnack() { return self.consumePress('KeyE'); },
    };
  }

  // Player 2 (Królik Welma) adapter — laptop-friendly, no numpad required!
  createP2View() {
    const self = this;
    return {
      get left() { return self.isDown('ArrowLeft'); },
      get right() { return self.isDown('ArrowRight'); },
      get up() { return self.isDown('ArrowUp'); },
      get down() { return self.isDown('ArrowDown'); },
      consumeDown() { return self.consumePress('ArrowDown'); },
      get sprint() { return self.isDown('ShiftRight'); },
      get jumpHeld() { return self.isDown('ArrowUp'); },
      consumeJump() { return self.consumePress('ArrowUp'); },
      get shootHeld() { return self.isDown('KeyL'); },
      get aimWithMouse() { return false; },
      get mouse() { return self.mouse; },
      consumeShoot() { return self.consumePress('KeyL'); },
      get bombHeld() { return self.isDown('Enter') || self.isDown('KeyK'); },
      consumeBombStart() {
        return (self.consumePress('Enter') || self.consumePress('KeyK')) ? 'key' : null;
      },
      consumeBombRelease() {
        return (self.consumeRelease('Enter') || self.consumeRelease('KeyK')) ? 'key' : null;
      },
      consumeWeaponSlot() { return 0; },
      consumeWheelStep() {
        if (self.consumePress('Comma')) return -1;
        if (self.consumePress('Period')) return 1;
        return 0;
      },
      consumeGarlicToggle() { return self.consumePress('Slash') || self.consumePress('KeyM'); },
      consumeInvincSnack() { return self.consumePress('KeyU'); },
    };
  }

  // Global shortcuts
  consumePause() { return this.consumePress('KeyP') || this.consumePress('Escape'); }
  consumeRestart() { return this.consumePress('KeyR'); }
  consumeHelp() { return this.consumePress('KeyH'); }
  consumeDebugSkip() { return this.consumePress('KeyN'); }
  consumeFreeplayCatnip() { return this.consumePress('KeyC'); }
  consumeCoopJoin() { return this.consumePress('Enter'); }
  consumeSkipCutscene() { return this.consumePress('Space') || this.consumePress('Escape') || this.consumePress('Enter'); }
}
