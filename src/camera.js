import { VIEWPORT } from './config.js';

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.lookAheadX = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.lockBounds = null; // Optional { minX, maxX, minY, maxY } for boss arenas
  }

  addShake(duration, intensity = 10) {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  setArenaLock(bounds) {
    this.lockBounds = bounds;
  }

  clearArenaLock() {
    this.lockBounds = null;
  }

  snapTo(target, levelWidth, levelHeight) {
    this.lookAheadX = target.facing * 75;
    const goal = this._computeTarget(target, levelWidth, levelHeight);
    this.x = goal.x;
    this.y = goal.y;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  _computeTarget(target, levelWidth, levelHeight) {
    const cx = target.x + target.w / 2;
    const cy = target.y + target.h / 2;

    let minX = 0;
    let maxX = Math.max(0, levelWidth - VIEWPORT.width);
    let minY = 0;
    let maxY = Math.max(0, levelHeight - VIEWPORT.height);

    if (this.lockBounds) {
      minX = Math.max(0, this.lockBounds.minX);
      maxX = Math.max(minX, Math.min(maxX, this.lockBounds.maxX - VIEWPORT.width));
      minY = Math.max(0, this.lockBounds.minY);
      maxY = Math.max(minY, Math.min(maxY, this.lockBounds.maxY - VIEWPORT.height));
    }

    const tx = Math.max(minX, Math.min(maxX, cx + this.lookAheadX - VIEWPORT.width / 2));
    const ty = Math.max(minY, Math.min(maxY, cy - VIEWPORT.height * 0.52));
    return { x: tx, y: ty };
  }

  update(dt, target, levelWidth, levelHeight) {
    // Support either single target or array of active players (Co-op midpoint tracking!)
    let focus = target;
    if (Array.isArray(target)) {
      const alive = target.filter((p) => p && !p.isDead);
      if (alive.length === 0) return;
      if (alive.length === 1) {
        focus = alive[0];
      } else {
        const avgX = alive.reduce((s, p) => s + p.x + p.w / 2, 0) / alive.length;
        const avgY = alive.reduce((s, p) => s + p.y + p.h / 2, 0) / alive.length;
        const avgVx = alive.reduce((s, p) => s + p.vx, 0) / alive.length;
        focus = { x: avgX - 13, y: avgY - 15, w: 26, h: 30, vx: avgVx, facing: alive[0].facing };
      }
    }

    const desiredLook =
      Math.abs(focus.vx) > 25 ? Math.sign(focus.vx) * 90 : focus.facing * 50;
    this.lookAheadX += (desiredLook - this.lookAheadX) * Math.min(1, dt * 4.5);

    const goal = this._computeTarget(focus, levelWidth, levelHeight);
    const smooth = Math.min(1, dt * 7.5);
    this.x += (goal.x - this.x) * smooth;
    this.y += (goal.y - this.y) * smooth;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const mag = this.shakeIntensity * Math.min(1, this.shakeTimer * 4);
      this.offsetX = (Math.random() - 0.5) * 2 * mag;
      this.offsetY = (Math.random() - 0.5) * 2 * mag;
      if (this.shakeTimer === 0) {
        this.shakeIntensity = 0;
        this.offsetX = 0;
        this.offsetY = 0;
      }
    } else {
      this.offsetX = 0;
      this.offsetY = 0;
    }
  }

  get renderX() {
    return Math.round(this.x - this.offsetX);
  }

  get renderY() {
    return Math.round(this.y - this.offsetY);
  }
}
