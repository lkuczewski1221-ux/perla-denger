// Skippable Canvas Cutscenes: Intro (~4.5s) & Between-Level Transport (~2.5s)
import { VIEWPORT } from '../config.js';
import { getSprite } from '../assets.js';

export class CutscenePlayer {
  constructor() {
    this.kind = 'intro'; // 'intro' | 'transport'
    this.timer = 0;
    this.duration = 4.5;
    this.isCoop = false;
    this.subtitle = '';
    this.onComplete = null;
  }

  start(kind, { isCoop = false, subtitle = '', onComplete = null } = {}) {
    this.kind = kind;
    this.timer = 0;
    this.duration = kind === 'intro' ? 4.6 : 2.6;
    this.isCoop = isCoop;
    this.subtitle = subtitle;
    this.onComplete = onComplete;
  }

  update(dt, skipPressed) {
    this.timer += dt;
    if (skipPressed || this.timer >= this.duration) {
      const cb = this.onComplete;
      this.onComplete = null;
      if (cb) cb();
      return true;
    }
    return false;
  }

  render(ctx) {
    const W = VIEWPORT.width;
    const H = VIEWPORT.height;
    const t = this.timer;

    if (this.kind === 'intro') {
      this._renderIntro(ctx, W, H, t);
    } else {
      this._renderTransport(ctx, W, H, t);
    }

    // Bottom-right Skip hint
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(W - 220, H - 40, 204, 26);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeRect(W - 220, H - 40, 204, 26);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SPACJA / ESC: POMIŃ ⏭', W - 118, H - 23);
    ctx.restore();
  }

  _renderIntro(ctx, W, H, t) {
    // Cozy twilight village sky
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#101830');
    grad.addColorStop(1, '#31233a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Ground & Cottage
    ctx.fillStyle = '#3c5243';
    ctx.fillRect(0, 410, W, H - 410);
    ctx.fillStyle = '#5c4033';
    ctx.fillRect(70, 240, 210, 170);
    ctx.fillStyle = '#8b2f39';
    ctx.beginPath();
    ctx.moveTo(50, 240);
    ctx.lineTo(175, 150);
    ctx.lineTo(300, 240);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(115, 290, 44, 44);

    const perla = getSprite('perla');
    const welma = getSprite('welma');
    const box = getSprite('box');
    const cuc = getSprite('cucumber');
    const treasure = getSprite('treasure_yarn');

    // Phase 1 (0..1.6s): Relaxing! Cucumber steals treasure!
    // Phase 2 (1.6..3.2s): Perła & Welma jump up outraged!
    // Phase 3 (3.2..4.6s): Hop into PERŁA EXPRESS box & zoom right!
    let caption = '';
    if (t < 1.7) {
      caption = 'Spokojne popołudnie... aż nagle gang Ogórków porwał Złote Skarby!';
      if (perla) ctx.drawImage(perla, 310, 345, 68, 68);
      if (welma) ctx.drawImage(welma, 385, 340, 66, 74);

      const thiefX = 560 + t * 240;
      if (cuc) ctx.drawImage(cuc, thiefX, 336, 56, 74);
      if (treasure) ctx.drawImage(treasure, thiefX + 38, 348, 36, 36);
    } else if (t < 3.1) {
      caption = this.isCoop
        ? 'Perła i Królik Welma chwytają za arsenał: „ODDAWAĆ NASZE SKARBY!”'
        : 'Perła chwyta za broń i pakuje Koty-Bomby: „ODDAWAĆ MOJE SKARBY!”';
      const hop = Math.abs(Math.sin(t * 14)) * 20;
      if (perla) ctx.drawImage(perla, 340 + (t - 1.7) * 60, 345 - hop, 72, 72);
      if (welma) ctx.drawImage(welma, 420 + (t - 1.7) * 55, 340 - hop * 1.2, 68, 76);
      if (box) ctx.drawImage(box, 610, 348, 108, 68);
    } else {
      caption = 'W drogę! Kurier PERŁA EXPRESS rusza przez 35 poziomów!';
      const p = (t - 3.1) / 1.5;
      const bx = 540 + p * 540;
      const bounce = Math.abs(Math.sin(t * 18)) * 14;
      if (perla) ctx.drawImage(perla, bx + 10, 316 - bounce, 46, 46);
      if (welma) ctx.drawImage(welma, bx + 54, 312 - bounce, 44, 50);
      if (box) ctx.drawImage(box, bx, 345 - bounce, 114, 72);
    }

    // Cinematic Letterbox Caption
    ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
    ctx.fillRect(0, 0, W, 66);
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PERŁA DANGEROUS — WYPRAWA PO SKARBY', W / 2, 42);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
    ctx.fillRect(0, H - 108, W, 56);
    ctx.fillStyle = '#f8f9fa';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(caption, W / 2, H - 74);
    ctx.textAlign = 'left';
  }

  _renderTransport(ctx, W, H, t) {
    // Starry speed-lines travel scene
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0c1328');
    grad.addColorStop(1, '#26183d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Animated speed lines
    ctx.fillStyle = 'rgba(255, 224, 102, 0.28)';
    for (let i = 0; i < 22; i++) {
      const lx = W - (((t * 780 + i * 113) % (W + 180)) - 90);
      const ly = 50 + ((i * 67) % (H - 120));
      ctx.fillRect(lx, ly, 60 + (i % 4) * 28, 3);
    }

    // Road
    ctx.fillStyle = '#2d3247';
    ctx.fillRect(0, 415, W, 42);
    ctx.fillStyle = '#ffd43b';
    for (let i = 0; i < 12; i++) {
      const dx = W - (((t * 620 + i * 100) % (W + 100)) - 50);
      ctx.fillRect(dx, 434, 48, 5);
    }

    // Bouncing PERŁA EXPRESS box
    const p = Math.min(1, t / this.duration);
    const bx = 120 + p * 680;
    const bounce = Math.abs(Math.sin(t * 16)) * 16;
    const perla = getSprite('perla');
    const welma = getSprite('welma');
    const box = getSprite('box');

    if (perla) ctx.drawImage(perla, bx + 14, 304 - bounce, 56, 56);
    if (this.isCoop && welma) ctx.drawImage(welma, bx + 68, 298 - bounce, 52, 62);
    if (box) {
      ctx.drawImage(box, bx, 338 - bounce, 132, 82);
    } else {
      ctx.fillStyle = '#c9935b';
      ctx.fillRect(bx, 338 - bounce, 132, 82);
    }

    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('📦 PERŁA EXPRESS W DRODZE!', W / 2, 110);
    ctx.fillStyle = '#e5dbff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(this.subtitle || 'Kierunek: Sklep Wiewiórki & kolejny poziom!', W / 2, 146);
    ctx.textAlign = 'left';
  }
}
