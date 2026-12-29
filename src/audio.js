// Web Audio API procedural 16-bit retro SFX synthesizer + Adaptive Chiptune Music Engine

// Note frequencies helper (MIDI note -> Hz)
function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 9 distinct 16-bit Amiga chiptune tracks (16-step loops: MIDI notes, 0 = rest)
const MUSIC_TRACKS = {
  village: {
    bpm: 128,
    leadWave: 'square',
    bassWave: 'triangle',
    // Cheerful rural Amiga adventure jig (C major / A minor)
    lead: [72, 0, 76, 79, 76, 0, 72, 74, 76, 0, 79, 84, 81, 0, 79, 0],
    bass: [48, 0, 55, 0, 48, 0, 55, 0, 53, 0, 60, 0, 55, 0, 50, 0],
    perc: [1, 0, 2, 0, 1, 0, 2, 2, 1, 0, 2, 0, 1, 2, 2, 0],
  },
  forest: {
    bpm: 116,
    leadWave: 'triangle',
    bassWave: 'triangle',
    // Enchanted mysterious forest arpeggio (D minor)
    lead: [62, 65, 69, 0, 74, 0, 72, 69, 65, 69, 72, 0, 70, 69, 65, 0],
    bass: [38, 0, 45, 0, 41, 0, 45, 0, 43, 0, 46, 0, 45, 0, 38, 0],
    perc: [1, 0, 0, 2, 1, 0, 2, 0, 1, 0, 0, 2, 1, 0, 2, 0],
  },
  cave: {
    bpm: 112,
    leadWave: 'square',
    bassWave: 'sawtooth',
    // Spooky subterranean Rick Dangerous pulse (E minor)
    lead: [64, 0, 67, 0, 70, 69, 67, 0, 64, 0, 62, 64, 59, 0, 0, 0],
    bass: [40, 40, 0, 43, 40, 0, 47, 46, 40, 40, 0, 43, 38, 0, 35, 0],
    perc: [1, 0, 2, 0, 0, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 2],
  },
  city: {
    bpm: 134,
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    // Driving neon urban synthwave (F# minor)
    lead: [66, 0, 69, 73, 0, 73, 71, 69, 66, 0, 73, 76, 78, 0, 73, 0],
    bass: [42, 42, 54, 42, 42, 42, 52, 42, 45, 45, 57, 45, 47, 47, 54, 47],
    perc: [1, 0, 2, 0, 1, 2, 2, 0, 1, 0, 2, 0, 1, 2, 2, 2],
  },
  onion: {
    bpm: 130,
    leadWave: 'square',
    bassWave: 'triangle',
    // Quirky bouncy folk-farm minor groove (G minor)
    lead: [67, 70, 74, 73, 74, 0, 70, 67, 65, 67, 70, 0, 72, 70, 69, 0],
    bass: [43, 0, 50, 0, 43, 0, 50, 0, 41, 0, 48, 0, 46, 0, 45, 0],
    perc: [1, 2, 0, 2, 1, 0, 2, 2, 1, 2, 0, 2, 1, 0, 2, 0],
  },
  pirate: {
    bpm: 138,
    leadWave: 'square',
    bassWave: 'sawtooth',
    // Swashbuckling sea-shanty pirate tune (D minor)
    lead: [62, 65, 69, 74, 72, 69, 65, 69, 70, 69, 67, 65, 64, 67, 69, 0],
    bass: [38, 0, 45, 38, 41, 0, 48, 41, 46, 0, 43, 0, 45, 0, 45, 38],
    perc: [1, 0, 2, 1, 1, 0, 2, 0, 1, 0, 2, 1, 1, 2, 2, 0],
  },
  tower: {
    bpm: 136,
    leadWave: 'sawtooth',
    bassWave: 'square',
    // Grand regal golden tower arcade march (C minor)
    lead: [72, 0, 75, 79, 75, 79, 84, 0, 82, 79, 77, 75, 74, 79, 72, 0],
    bass: [48, 48, 55, 48, 44, 44, 51, 44, 46, 46, 53, 46, 43, 43, 50, 43],
    perc: [1, 2, 1, 2, 1, 0, 2, 2, 1, 2, 1, 2, 1, 1, 2, 2],
  },
  freeplay: {
    bpm: 140,
    leadWave: 'square',
    bassWave: 'triangle',
    // Energetic upbeat sandbox training beat (A minor)
    lead: [69, 72, 76, 0, 79, 76, 72, 74, 76, 0, 81, 79, 76, 74, 72, 0],
    bass: [45, 0, 52, 45, 48, 0, 55, 48, 50, 0, 57, 50, 52, 0, 47, 0],
    perc: [1, 0, 2, 0, 1, 2, 2, 0, 1, 0, 2, 0, 1, 2, 2, 2],
  },
  boss: {
    bpm: 158,
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    lead: [64, 65, 64, 71, 64, 65, 64, 72, 64, 71, 70, 67, 65, 64, 62, 64],
    bass: [40, 40, 41, 40, 40, 40, 43, 40, 40, 40, 47, 46, 41, 41, 38, 40],
    perc: [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 1, 2, 2],
  },
  superboss: {
    bpm: 170,
    leadWave: 'sawtooth',
    bassWave: 'square',
    // Epic fast Super Boss organ/chiptune motif (D minor harmonic!)
    lead: [74, 73, 74, 77, 76, 74, 73, 69, 70, 74, 77, 81, 79, 77, 76, 73],
    bass: [38, 38, 45, 38, 41, 41, 45, 41, 46, 46, 50, 46, 45, 45, 49, 45],
    perc: [1, 2, 1, 2, 1, 2, 1, 2, 1, 1, 2, 1, 1, 2, 2, 2],
  },
  shop: {
    bpm: 118,
    leadWave: 'triangle',
    bassWave: 'triangle',
    // Cozy whimsical Squirrel Shop jingle (G major)
    lead: [71, 74, 79, 0, 78, 74, 71, 0, 72, 76, 79, 81, 79, 76, 74, 0],
    bass: [43, 0, 50, 0, 47, 0, 50, 0, 48, 0, 55, 0, 50, 0, 43, 0],
    perc: [1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0],
  },
};

class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicMuted = false;
    this.noiseBuffer = null;

    // Background music sequencer state
    this.currentTrackKey = null;
    this.currentTempoScale = 1.0;
    this.musicStep = 0;
    this.musicTimerId = null;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _createNoiseBuffer() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 0.7;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this._clearMusicTimer();
    } else if (this.currentTrackKey && !this.musicMuted) {
      this._startMusicTimer();
    }
    return this.muted;
  }

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.musicMuted) {
      this._clearMusicTimer();
    } else if (this.currentTrackKey && !this.muted) {
      this._startMusicTimer();
    }
    return this.musicMuted;
  }

  // =========================================================================
  // ADAPTIVE CHIPTUNE BACKGROUND MUSIC
  // =========================================================================
  playMusic(trackKey, tempoScale = 1.0) {
    const resolved = MUSIC_TRACKS[trackKey] ? trackKey : 'village';
    if (this.currentTrackKey === resolved && Math.abs(this.currentTempoScale - tempoScale) < 0.02 && this.musicTimerId) {
      return;
    }
    this.currentTrackKey = resolved;
    this.currentTempoScale = tempoScale;
    this.musicStep = 0;
    this._clearMusicTimer();
    if (!this.muted && !this.musicMuted) {
      this._startMusicTimer();
    }
  }

  stopMusic() {
    this._clearMusicTimer();
    this.currentTrackKey = null;
  }

  _clearMusicTimer() {
    if (this.musicTimerId !== null) {
      clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  _startMusicTimer() {
    this._clearMusicTimer();
    if (!this.currentTrackKey || typeof setInterval === 'undefined') return;
    const track = MUSIC_TRACKS[this.currentTrackKey];
    if (!track) return;
    const stepMs = Math.max(70, Math.round((60 / (track.bpm * this.currentTempoScale) / 2) * 1000));
    this.musicTimerId = setInterval(() => this._tickMusic(), stepMs);
  }

  _tickMusic() {
    if (this.muted || this.musicMuted || !this.currentTrackKey) return;
    const ctx = this.ctx;
    // Wait silently until user gesture unlocks AudioContext
    if (!ctx || ctx.state !== 'running') return;

    const track = MUSIC_TRACKS[this.currentTrackKey];
    if (!track) return;

    const i = this.musicStep % track.lead.length;
    this.musicStep++;

    const leadNote = track.lead[i];
    const bassNote = track.bass[i];
    const perc = track.perc[i];
    const stepDur = Math.max(0.08, (60 / (track.bpm * this.currentTempoScale)) * 0.45);

    if (leadNote > 0) {
      this.tone(midiToHz(leadNote), stepDur * 0.9, track.leadWave, 0.024);
    }
    if (bassNote > 0) {
      this.tone(midiToHz(bassNote), stepDur * 0.95, track.bassWave, 0.032);
    }
    if (perc === 1) {
      // Soft retro kick thump
      this.tone(110, 0.06, 'triangle', 0.032, 42);
    } else if (perc === 2) {
      // Crisp hi-hat / snare tick
      this.noise(0.035, 3200, 0.018);
    }
  }

  // =========================================================================
  // LOW-LEVEL SYNTH PRIMITIVES & SFX
  // =========================================================================
  tone(freq, dur, type = 'square', vol = 0.08, slideTo = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  noise(dur, filterFreq = 800, vol = 0.12, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(100, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  shootWeapon(weaponId) {
    switch (weaponId) {
      case 'm1911':
        this.tone(620, 0.055, 'triangle', 0.07, 190);
        this.noise(0.045, 2200, 0.07);
        break;
      case 'revolver':
        this.tone(360, 0.14, 'sawtooth', 0.12, 70);
        this.noise(0.12, 1600, 0.14);
        break;
      case 'shotgun':
        this.tone(190, 0.16, 'sawtooth', 0.11, 45);
        this.noise(0.18, 1300, 0.18);
        break;
      case 'ak47':
        this.tone(480, 0.055, 'sawtooth', 0.06, 140);
        this.noise(0.05, 1800, 0.075);
        break;
      case 'minigun':
        this.tone(540 + Math.random() * 90, 0.035, 'square', 0.045, 160);
        this.noise(0.03, 2400, 0.05);
        break;
      case 'rpg':
        this.tone(160, 0.28, 'sawtooth', 0.09, 60);
        this.noise(0.32, 750, 0.14);
        break;
      case 'flamethrower':
        this.flamethrowerTick();
        break;
      default:
        this.tone(480, 0.055, 'sawtooth', 0.06, 140);
    }
  }

  flamethrowerTick() {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520 + Math.random() * 260, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.12);
  }

  shieldClang() {
    this.tone(920, 0.12, 'triangle', 0.09, 1380);
    this.tone(640, 0.14, 'sine', 0.07, 420, 0.03);
  }

  wingFlap() {
    this.noise(0.09, 950, 0.05);
    this.tone(240, 0.08, 'triangle', 0.03, 340);
  }

  snackRoll() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.tone(n, 0.07, 'triangle', 0.07, n * 1.06, i * 0.045);
    });
  }

  catnipZap() {
    this.tone(720, 0.08, 'sawtooth', 0.06, 1280);
  }

  obeseRoll() {
    this.noise(0.28, 360, 0.11);
    this.tone(95, 0.22, 'sawtooth', 0.07, 62);
  }

  ratBite() {
    this.tone(420, 0.06, 'square', 0.05, 190);
  }

  wallBuild() {
    this.noise(0.24, 520, 0.14);
    this.tone(140, 0.18, 'square', 0.09, 260);
  }

  ricochet() {
    this.tone(1480, 0.08, 'triangle', 0.09, 620);
    this.tone(980, 0.06, 'square', 0.05, 1650, 0.02);
  }

  garlicShot() {
    this.tone(760, 0.09, 'triangle', 0.08, 1340);
  }

  onionGas() {
    this.noise(0.32, 650, 0.09);
    this.tone(180, 0.25, 'sine', 0.06, 90);
  }

  boxEnter() {
    this.tone(260, 0.08, 'triangle', 0.07, 170);
  }

  doubleJump() {
    this.tone(360, 0.11, 'triangle', 0.07, 740);
  }

  invincibility() {
    const notes = [523, 659, 784, 1046, 1318, 1568];
    notes.forEach((n, i) => this.tone(n, 0.09, 'square', 0.07, n * 1.05, i * 0.05));
  }

  shopBuy() {
    this.tone(659, 0.08, 'square', 0.07, null, 0);
    this.tone(988, 0.14, 'square', 0.08, null, 0.07);
  }

  shopError() {
    this.tone(180, 0.14, 'sawtooth', 0.08, 120);
  }

  superExplosion() {
    this.noise(0.65, 1100, 0.24);
    this.tone(90, 0.55, 'sawtooth', 0.16, 22);
  }

  minigunSpin() {
    this.tone(140, 0.12, 'sawtooth', 0.03, 320);
  }

  weaponSwitch() {
    this.tone(340, 0.04, 'square', 0.04, 520);
  }

  emptyClick() {
    this.tone(240, 0.03, 'square', 0.04, 180);
  }

  jump() {
    this.tone(210, 0.12, 'square', 0.06, 480);
  }

  wallJump() {
    this.tone(280, 0.11, 'square', 0.06, 620);
  }

  meow() {
    this.tone(680, 0.1, 'triangle', 0.09, 920, 0);
    this.tone(920, 0.18, 'triangle', 0.08, 440, 0.09);
  }

  bombBounce() {
    this.tone(210, 0.05, 'triangle', 0.04, 120);
  }

  bombTick() {
    this.tone(980, 0.04, 'square', 0.05, 760);
  }

  explosion() {
    this.noise(0.45, 950, 0.19);
    this.tone(110, 0.36, 'sawtooth', 0.13, 28);
  }

  cucumberThrow() {
    this.tone(320, 0.12, 'triangle', 0.05, 190);
  }

  poisonSpit() {
    this.tone(860, 0.09, 'sawtooth', 0.06, 260);
    this.noise(0.06, 2000, 0.05);
  }

  poisonTick() {
    this.tone(290, 0.07, 'sine', 0.05, 170);
  }

  bossRoar() {
    this.tone(150, 0.45, 'sawtooth', 0.13, 52);
    this.tone(112, 0.42, 'square', 0.08, 40, 0.04);
    this.noise(0.35, 520, 0.12);
  }

  bossJump() {
    this.tone(120, 0.22, 'square', 0.09, 320);
  }

  bossSlam() {
    this.noise(0.38, 450, 0.2);
    this.tone(95, 0.32, 'sawtooth', 0.15, 25);
  }

  gateSlam() {
    this.noise(0.25, 420, 0.15);
    this.tone(130, 0.22, 'square', 0.1, 45);
  }

  pickup() {
    this.tone(523, 0.08, 'triangle', 0.08, 659, 0);
    this.tone(784, 0.12, 'triangle', 0.08, 1046, 0.07);
  }

  weaponUnlock() {
    const notes = [440, 554, 659, 880];
    notes.forEach((n, i) => {
      this.tone(n, 0.09, 'square', 0.07, null, i * 0.06);
    });
  }

  catnip() {
    const notes = [440, 554, 659, 880, 1108, 1318];
    notes.forEach((n, i) => {
      this.tone(n, 0.1, 'sawtooth', 0.06, n * 1.15, i * 0.05);
    });
  }

  hurt() {
    this.tone(190, 0.18, 'sawtooth', 0.11, 65);
    this.noise(0.12, 600, 0.09);
  }

  spikeSnap() {
    this.tone(720, 0.06, 'square', 0.06, 220);
  }

  crumble() {
    this.noise(0.18, 500, 0.09);
  }

  boulderRumble() {
    this.noise(0.5, 280, 0.16);
    this.tone(75, 0.45, 'sawtooth', 0.1, 42);
  }

  checkpoint() {
    this.tone(440, 0.1, 'square', 0.07, null, 0);
    this.tone(660, 0.16, 'square', 0.08, null, 0.09);
  }

  levelClear() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.tone(n, i === 3 ? 0.3 : 0.12, 'square', 0.08, null, i * 0.11);
    });
  }

  victory() {
    const notes = [523, 659, 784, 659, 784, 1046, 1318];
    notes.forEach((n, i) => {
      this.tone(n, i === 6 ? 0.45 : 0.11, 'square', 0.09, null, i * 0.1);
    });
  }

  gameOver() {
    const notes = [392, 349, 311, 261];
    notes.forEach((n, i) => {
      this.tone(n, i === 3 ? 0.38 : 0.15, 'sawtooth', 0.08, n * 0.92, i * 0.15);
    });
  }

  springBoing() {
    this.tone(200, 0.14, 'triangle', 0.11, 680, 0);
    this.tone(420, 0.16, 'sine', 0.08, 920, 0.06);
  }

  lavaGhost() {
    // Funny cartoon sizzle + cheerful heavenly harp glissando!
    this.noise(0.18, 1200, 0.11, 0);
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, i) => {
      this.tone(n, 0.14, 'sine', 0.065, n * 1.04, 0.07 + i * 0.065);
    });
  }

  achievement() {
    const notes = [587, 740, 880, 1175];
    notes.forEach((n, i) => {
      this.tone(n, i === 3 ? 0.28 : 0.09, 'triangle', 0.09, null, i * 0.08);
    });
  }
}

export const audio = new RetroAudio();
