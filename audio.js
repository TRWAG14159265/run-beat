/* RunBeat Audio Engine — Live Lookahead Cadence Synthesizer + Ultra-Fast Seamless .WAV Exporter */

(() => {
  'use strict';

  function midi(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function createNoiseBuffer(ctx, durationSec = 0.35) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // ---- Musical Progressions (8 footsteps = 1 bar, 32 footsteps = 4-bar chord loop, 64 footsteps = A+B variation) ----
  // Am -> F -> C -> G (uplifting runner energy!)
  const SYNTH_CHORDS = [
    { bass: 45, notes: [57, 60, 64], arp: [69, 72, 76, 81, 76, 72, 76, 79] },
    { bass: 41, notes: [53, 57, 60], arp: [65, 69, 72, 77, 72, 69, 72, 76] },
    { bass: 48, notes: [60, 64, 67], arp: [72, 76, 79, 84, 79, 76, 79, 76] },
    { bass: 43, notes: [55, 59, 62], arp: [67, 71, 74, 79, 74, 71, 74, 76] }
  ];

  // Bright Sunny House: Fmaj7 -> G6 -> Em7 -> Am7
  const HOUSE_CHORDS = [
    { bass: 41, notes: [53, 57, 60, 64], stab: [65, 69, 72, 76] },
    { bass: 43, notes: [55, 59, 62, 64], stab: [67, 71, 74, 76] },
    { bass: 40, notes: [52, 55, 59, 62], stab: [64, 67, 71, 74] },
    { bass: 45, notes: [57, 60, 64, 67], stab: [69, 72, 76, 79] }
  ];

  // Liquid DnB: Dm -> Bb -> F -> C
  const DNB_CHORDS = [
    { bass: 38, notes: [50, 53, 57, 60], lead: [74, 77, 81, 77, 74, 72, 74, 77] },
    { bass: 34, notes: [46, 50, 53, 57], lead: [70, 74, 77, 81, 77, 74, 70, 74] },
    { bass: 41, notes: [53, 57, 60, 64], lead: [77, 81, 84, 81, 77, 76, 74, 72] },
    { bass: 36, notes: [48, 52, 55, 59], lead: [72, 76, 79, 84, 79, 76, 74, 76] }
  ];

  // ---- Shared Drum & Synth Voice Primitives ----
  function playKick(ctx, dest, t, gainAmt = 0.65, pitchHi = 142, pitchLo = 46) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchHi, t);
    osc.frequency.exponentialRampToValueAtTime(pitchLo, t + 0.085);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainAmt, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  function playSnare(ctx, dest, noiseBuf, t, gainAmt = 0.32) {
    // Crisp noise snap
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950, t);
    bp.Q.value = 0.85;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(gainAmt, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    src.start(t);
    src.stop(t + 0.16);

    // Body thump
    const osc = ctx.createOscillator();
    const bg = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(215, t);
    osc.frequency.exponentialRampToValueAtTime(115, t + 0.06);
    bg.gain.setValueAtTime(gainAmt * 0.6, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(bg);
    bg.connect(dest);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  function playHat(ctx, dest, noiseBuf, t, gainAmt = 0.12, dur = 0.045) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6800, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainAmt, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  function playGuideClick(ctx, dest, t, stepIdx, loud = false) {
    const isDownbeat = (stepIdx % 8) === 0;
    const isLeft = (stepIdx % 2) === 0;
    const freq = isDownbeat ? 1240 : (isLeft ? 880 : 710);
    const amp = (loud ? 0.38 : 0.2) * (isDownbeat ? 1.25 : 1.0);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.032);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.048);
  }

  function playBassNote(ctx, dest, t, midiNote, dur, type = 'sawtooth', cutoff = 520, amp = 0.24) {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midi(midiNote), t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff * 1.4, t);
    lp.frequency.exponentialRampToValueAtTime(cutoff * 0.55, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function playSynthPluck(ctx, dest, t, midiNote, dur, amp = 0.14, type = 'triangle') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midi(midiNote), t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function playPadChord(ctx, dest, t, midiNotes, dur, amp = 0.065) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1450, t);
    lp.connect(dest);

    for (let i = 0; i < midiNotes.length; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midi(midiNotes[i]), t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.06);
      g.gain.setValueAtTime(amp * 0.85, Math.max(t + 0.07, t + dur - 0.12));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(lp);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  // Schedule 1 footstep (stepIdx = 0..N) onto any AudioContext or OfflineAudioContext!
  function scheduleFootstep(ctx, dest, noiseBuf, t, stepIdx, stepDur, style, guideTick) {
    const barIdx = Math.floor(stepIdx / 8) % 4;
    const barStep = stepIdx % 8; // 8 footsteps = 1 musical bar (half-time groove)
    const isPhraseB = Math.floor(stepIdx / 32) % 2 === 1;

    if (style === 'metronome') {
      // Minimalist crisp cadence: deep punchy kick on Left, tighter kick on Right + woodblock guide
      playKick(ctx, dest, t, barStep === 0 ? 0.62 : (barStep % 2 === 0 ? 0.45 : 0.34), barStep % 2 === 0 ? 135 : 165, 52);
      playGuideClick(ctx, dest, t, stepIdx, true);
      if (barStep === 0) {
        playSynthPluck(ctx, dest, t, 84, 0.12, 0.12, 'sine');
      }
      return;
    }

    if (style === 'synthwave') {
      const ch = SYNTH_CHORDS[barIdx];
      // Steady footstep kick on every beat (slightly stronger on Left foot for L/R rhythm feel)
      playKick(ctx, dest, t, barStep % 2 === 0 ? 0.62 : 0.42, 145, 46);
      // Half-time retro snare on footsteps 2 & 6
      if (barStep === 2 || barStep === 6) {
        playSnare(ctx, dest, noiseBuf, t, 0.3);
      }
      // Driving crisp hi-hat on every step + upbeat shimmer
      playHat(ctx, dest, noiseBuf, t, barStep % 2 === 1 ? 0.11 : 0.055, 0.04);
      playHat(ctx, dest, noiseBuf, t + stepDur * 0.5, 0.06, 0.035);

      // Rolling octave Synthwave bass
      const bassNote = barStep % 2 === 0 ? ch.bass : ch.bass + 12;
      playBassNote(ctx, dest, t, bassNote, stepDur * 0.85, 'sawtooth', 540, 0.22);

      // Warm pad on bar start
      if (barStep === 0) {
        playPadChord(ctx, dest, t, ch.notes, stepDur * 7.8, 0.055);
      }

      // Uplifting synth arp (brighter in Phrase B!)
      const arpNote = ch.arp[barStep] + (isPhraseB && barStep % 2 === 0 ? 12 : 0);
      playSynthPluck(ctx, dest, t, arpNote, stepDur * 0.9, isPhraseB ? 0.14 : 0.105, 'triangle');
    } else if (style === 'house') {
      const ch = HOUSE_CHORDS[barIdx];
      // Punchy 4-on-the-floor footstep kick (every footstep!)
      playKick(ctx, dest, t, barStep % 2 === 0 ? 0.65 : 0.48, 150, 48);
      if (barStep === 2 || barStep === 6) {
        playSnare(ctx, dest, noiseBuf, t, 0.25);
      }
      if (barStep % 2 === 1) {
        playHat(ctx, dest, noiseBuf, t, 0.14, 0.075);
      } else {
        playHat(ctx, dest, noiseBuf, t + stepDur * 0.5, 0.08, 0.04);
      }

      // Bouncy upbeat bass
      if (barStep === 0 || barStep === 3 || barStep === 5 || barStep === 6) {
        playBassNote(ctx, dest, t, ch.bass + (barStep === 6 ? 12 : 0), stepDur * 0.9, 'triangle', 680, 0.30);
      }

      // Sunny piano/marimba stabs
      if (barStep === 0 || barStep === 3 || barStep === 6 || (isPhraseB && barStep === 4)) {
        for (let k = 0; k < ch.stab.length; k++) {
          playSynthPluck(ctx, dest, t, ch.stab[k], stepDur * 1.15, 0.085, 'triangle');
        }
      }
      // Cheerful sparkle top note in Phrase B
      if (isPhraseB && barStep % 2 === 0) {
        playSynthPluck(ctx, dest, t, ch.stab[barStep % ch.stab.length] + 12, stepDur * 0.7, 0.075, 'sine');
      }
    } else if (style === 'dnb') {
      const ch = DNB_CHORDS[barIdx];
      // Energetic Liquid Drum & Bass anchored clearly to every footstep!
      if (barStep === 0 || barStep === 4 || barStep === 5) {
        playKick(ctx, dest, t, 0.66, 155, 44);
      } else {
        // Subtle ghost footstep pulse so runner never loses cadence
        playKick(ctx, dest, t, 0.28, 128, 52);
      }
      if (barStep === 2 || barStep === 6) {
        playSnare(ctx, dest, noiseBuf, t, 0.36);
      }
      // Fast DnB hi-hat ride
      playHat(ctx, dest, noiseBuf, t, barStep % 2 === 0 ? 0.11 : 0.08, 0.04);
      playHat(ctx, dest, noiseBuf, t + stepDur * 0.5, 0.075, 0.03);

      // Deep rolling sub bass
      if (barStep === 0 || barStep === 4) {
        playBassNote(ctx, dest, t, ch.bass + 12, stepDur * 3.6, 'sine', 300, 0.38);
      }
      if (barStep === 0) {
        playPadChord(ctx, dest, t, ch.notes, stepDur * 7.8, 0.05);
      }
      // Liquid melodic arpeggio
      if (barStep % 2 === 0 || isPhraseB) {
        playSynthPluck(ctx, dest, t, ch.lead[barStep], stepDur * 1.1, isPhraseB ? 0.13 : 0.095, 'sine');
      }
    }

    if (guideTick) {
      playGuideClick(ctx, dest, t, stepIdx, false);
    }
  }

  // Transition alert chime (live)
  function playTransitionChimeLive(ctx, dest, t, isSpeedUp) {
    const notes = isSpeedUp ? [72, 76, 79, 84] : [79, 76, 72];
    notes.forEach((m, i) => {
      playSynthPluck(ctx, dest, t + i * 0.065, m, 0.28, 0.24, 'triangle');
    });
  }

  function playCountdownBeepLive(ctx, dest, t, high = false) {
    playSynthPluck(ctx, dest, t, high ? 84 : 76, 0.12, 0.26, 'sine');
  }

  // ---- Live Real-Time Scheduler Class ----
  class RunBeatEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuf = null;
      this.running = false;
      this.timerId = null;

      this.bpm = 172;
      this.style = 'synthwave';
      this.guideTick = true;

      this.stepIdx = 0;
      this.nextNoteTime = 0;
      this.onBeatVisual = null; // callback(stepIdx, bpm)
    }

    ensureCtx() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -10;
        comp.ratio.value = 4;
        comp.connect(this.ctx.destination);

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.85;
        this.master.connect(comp);
        this.noiseBuf = createNoiseBuffer(this.ctx, 0.3);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    unlock() {
      const c = this.ensureCtx();
      if (!c) return;
      try {
        const b = c.createBuffer(1, 1, 22050);
        const s = c.createBufferSource();
        s.buffer = b;
        s.connect(c.destination);
        s.start(0);
      } catch (_) {}
    }

    setParams({ bpm, style, guideTick }) {
      if (typeof bpm === 'number') this.bpm = Math.max(140, Math.min(195, bpm));
      if (typeof style === 'string') this.style = style;
      if (typeof guideTick === 'boolean') this.guideTick = guideTick;
    }

    start() {
      const c = this.ensureCtx();
      if (!c) return;
      this.unlock();
      this.stop();
      this.running = true;
      this.stepIdx = 0;
      this.nextNoteTime = c.currentTime + 0.06;
      this.timerId = setInterval(() => this.scheduler(), 25);
    }

    stop() {
      this.running = false;
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    }

    playCue(kind) {
      const c = this.ensureCtx();
      if (!c) return;
      const now = c.currentTime + 0.01;
      if (kind === 'beep') playCountdownBeepLive(c, this.master, now, false);
      else if (kind === 'up') playTransitionChimeLive(c, this.master, now, true);
      else if (kind === 'down') playTransitionChimeLive(c, this.master, now, false);
    }

    scheduler() {
      if (!this.running || !this.ctx) return;
      const lookahead = 0.12;
      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        const stepDur = 60 / this.bpm;
        const t = this.nextNoteTime;
        const idx = this.stepIdx;

        scheduleFootstep(this.ctx, this.master, this.noiseBuf, t, idx, stepDur, this.style, this.guideTick);

        if (this.onBeatVisual) {
          const delayMs = Math.max(0, (t - this.ctx.currentTime) * 1000);
          const snapBpm = this.bpm;
          setTimeout(() => {
            if (this.running && this.onBeatVisual) this.onBeatVisual(idx, snapBpm);
          }, delayMs);
        }

        this.nextNoteTime += stepDur;
        this.stepIdx++;
      }
    }
  }

  // ---- Ultra-Fast Seamless Offline .WAV Renderer ----
  // Renders a 64-footstep (8-bar) cycle per unique BPM with overlap-add tail wrap,
  // then tiles cleanly into a 22,050Hz 16-bit Mono PCM WAV Blob (blazing fast & iPhone memory safe!)
  async function renderCyclePCM(bpm, style, guideTick, sampleRate) {
    const cycleSteps = 64; // 8 full bars (A + B variation)
    const stepDur = 60 / bpm;
    const cycleDur = cycleSteps * stepDur;
    const tailSec = 0.6;
    const cycleSamples = Math.round(cycleDur * sampleRate);
    const totalSamples = Math.ceil((cycleDur + tailSec) * sampleRate);

    const OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineAC) throw new Error('OfflineAudioContext not supported');

    const off = new OfflineAC(1, totalSamples, sampleRate);
    const comp = off.createDynamicsCompressor();
    comp.threshold.value = -9;
    comp.ratio.value = 4;
    comp.connect(off.destination);

    const master = off.createGain();
    master.gain.value = 0.88;
    master.connect(comp);
    const noiseBuf = createNoiseBuffer(off, 0.3);

    for (let s = 0; s < cycleSteps; s++) {
      scheduleFootstep(off, master, noiseBuf, s * stepDur, s, stepDur, style, guideTick);
    }

    const rendered = await off.startRendering();
    const raw = rendered.getChannelData(0);

    // Circular overlap-add: wrap reverb/decay tail from end back onto start for 100% seamless loop!
    const loopBuf = new Float32Array(cycleSamples);
    for (let i = 0; i < cycleSamples; i++) {
      loopBuf[i] = raw[i];
    }
    const extra = Math.min(raw.length - cycleSamples, cycleSamples);
    for (let i = 0; i < extra; i++) {
      loopBuf[i] += raw[cycleSamples + i];
    }
    return loopBuf;
  }

  // Mix a crisp sine chime directly into Float32 PCM buffer (for workout segment transitions)
  function mixBeepIntoPCM(buf, sampleRate, startSec, freq, durSec, amp) {
    const startIdx = Math.floor(startSec * sampleRate);
    const count = Math.floor(durSec * sampleRate);
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      if (idx < 0 || idx >= buf.length) continue;
      const t = i / sampleRate;
      const env = Math.min(1, t / 0.008) * Math.exp(-t * (5.5 / durSec));
      buf[idx] += Math.sin(2 * Math.PI * freq * t) * amp * env;
    }
  }

  function encodeWav16Mono(floatSamples, sampleRate) {
    const numSamples = floatSamples.length;
    const dataBytes = numSamples * 2;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);

    function writeStr(offset, str) {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    }

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);           // PCM chunk size
    view.setUint16(20, 1, true);            // Format = PCM
    view.setUint16(22, 1, true);            // Mono (1 channel)
    view.setUint32(24, sampleRate, true);   // Sample rate
    view.setUint32(28, sampleRate * 2, true); // Byte rate
    view.setUint16(32, 2, true);            // Block align
    view.setUint16(34, 16, true);           // Bits per sample
    writeStr(36, 'data');
    view.setUint32(40, dataBytes, true);

    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      // Soft limiter (tanh) prevents harsh digital clipping
      const s = Math.tanh(floatSamples[i] * 1.05);
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
    return new Blob([buffer], { type: 'audio/wav' });
  }

  // Export Steady BPM Seamless Loop WAV
  async function exportSteadyWav({ bpm, minutes, style, guideTick, onProgress }) {
    const sampleRate = 22050;
    if (onProgress) onProgress('正在合成 8 小節母帶節拍…');
    const cycle = await renderCyclePCM(bpm, style, guideTick, sampleRate);

    // Round to exact integer number of 64-step cycles so looping is 100% seamless!
    const targetSamples = minutes * 60 * sampleRate;
    const repeats = Math.max(1, Math.round(targetSamples / cycle.length));
    const totalSamples = repeats * cycle.length;

    if (onProgress) onProgress(`正在封裝 ${Math.round(totalSamples / sampleRate)} 秒無縫 WAV…`);
    const out = new Float32Array(totalSamples);
    for (let r = 0; r < repeats; r++) {
      out.set(cycle, r * cycle.length);
    }

    const blob = encodeWav16Mono(out, sampleRate);
    return { blob, durationSec: totalSamples / sampleRate };
  }

  // Export Multi-Segment 170->180 Workout WAV (with 3-2-1 beeps + speed-change chimes!)
  async function exportWorkoutWav({ segments, style, guideTick, onProgress }) {
    const sampleRate = 22050;
    // Cache unique BPM cycles (usually only 2-4 unique BPMs -> super fast!)
    const uniqueBpms = [...new Set(segments.map((s) => s.bpm))];
    const cycleMap = new Map();

    for (let i = 0; i < uniqueBpms.length; i++) {
      const b = uniqueBpms[i];
      if (onProgress) onProgress(`正在合成 ${b} BPM 段落 (${i + 1}/${uniqueBpms.length})…`);
      cycleMap.set(b, await renderCyclePCM(b, style, guideTick, sampleRate));
    }

    // Calculate total samples
    let totalSamples = 0;
    const segSamplesList = segments.map((seg) => {
      const len = Math.round(seg.sec * sampleRate);
      totalSamples += len;
      return len;
    });

    if (onProgress) onProgress('正在拼接課表並加入換段提示音…');
    const out = new Float32Array(totalSamples);
    let cursor = 0;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const segLen = segSamplesList[i];
      const cycle = cycleMap.get(seg.bpm);
      const fadeSamples = Math.min(Math.floor(0.06 * sampleRate), Math.floor(segLen / 4));

      // Fill segment by tiling its BPM cycle (use += so transition chimes across boundaries are preserved)
      for (let j = 0; j < segLen; j++) {
        let sample = cycle[j % cycle.length];
        // Smooth 60ms micro-fade at segment boundaries
        if (i > 0 && j < fadeSamples) sample *= j / fadeSamples;
        if (i < segments.length - 1 && j >= segLen - fadeSamples) {
          sample *= (segLen - j) / fadeSamples;
        }
        out[cursor + j] += sample;
      }

      // Add 3-2-1 countdown beeps right before next segment changes BPM
      if (i < segments.length - 1) {
        const nextBpm = segments[i + 1].bpm;
        const endSec = (cursor + segLen) / sampleRate;
        mixBeepIntoPCM(out, sampleRate, endSec - 3.0, 660, 0.14, 0.35);
        mixBeepIntoPCM(out, sampleRate, endSec - 2.0, 660, 0.14, 0.35);
        mixBeepIntoPCM(out, sampleRate, endSec - 1.0, 880, 0.16, 0.40);
        // Transition chord right at segment start
        const isUp = nextBpm >= seg.bpm;
        const chimeNotes = isUp ? [72, 76, 79, 84] : [79, 76, 72];
        chimeNotes.forEach((m, k) => {
          mixBeepIntoPCM(out, sampleRate, endSec + k * 0.065, midi(m), 0.25, 0.32);
        });
      }

      cursor += segLen;
    }

    if (onProgress) onProgress('正在打包 .WAV 音檔…');
    const blob = encodeWav16Mono(out, sampleRate);
    return { blob, durationSec: totalSamples / sampleRate };
  }

  window.RunBeatAudio = {
    RunBeatEngine,
    exportSteadyWav,
    exportWorkoutWav
  };
})();
