/* ============================================================================
   Guitar Scale Tuner — Studio Features Module (v2.8.0)
   1. WebAmpEngine       : Built-in zero-install Web Audio tube/cab/reverb amp
   2. EarTrainer         : Call-and-Response / Interval ear-copy training mode
   3. PracticeAnalytics  : Local streak grass, BPM trend, weak-fret heatmap
   STRICT SECURITY: Pure DOM/SVG only, no dynamic HTML injection or external URLs.
   ============================================================================ */
(function (global) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => node.setAttribute(k, String(attrs[k])));
    }
    return node;
  }

  function fmtTemplate(tpl, vars) {
    let out = String(tpl || "");
    if (!vars) return out;
    Object.keys(vars).forEach((k) => {
      out = out.split("{" + k + "}").join(String(vars[k]));
    });
    return out;
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function isoDaysAgo(daysAgo) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - daysAgo);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  // ============================================================================
  // 1. BUILT-IN WEB AUDIO AMP SIMULATOR (WebAmpEngine)
  // ============================================================================
  const WEBAMP_STORAGE_KEY = "gst_webamp_v1";
  const WEBAMP_PRESETS = {
    clean: { drive: 14, tone: 72, reverb: 28, level: 78 },
    overdrive: { drive: 48, tone: 62, reverb: 22, level: 74 },
    crunch: { drive: 68, tone: 58, reverb: 16, level: 68 },
    lead: { drive: 88, tone: 66, reverb: 38, level: 64 },
  };

  function makeTubeCurve(drivePct) {
    const n = 2048;
    const curve = new Float32Array(n);
    const k = 1.2 + Math.pow(Math.max(0, Math.min(100, drivePct)) / 100, 1.55) * 42;
    const asym = 0.08 + (drivePct / 100) * 0.14;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      const biased = x + asym * (1 - x * x) * 0.25;
      curve[i] = Math.tanh(k * biased) / Math.tanh(k);
    }
    return curve;
  }

  function createRoomImpulse(ctx, seconds = 1.65, decay = 2.6) {
    const sr = ctx.sampleRate || 48000;
    const len = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        prev = prev * 0.45 + white * 0.55; // Warm damped tail
        data[i] = prev * env * 0.85;
      }
    }
    return buf;
  }

  const WebAmpEngine = {
    preset: "overdrive",
    drive: 48,
    tone: 62,
    reverb: 22,
    level: 74,
    _ctx: null,
    _nodes: null,
    _connectedSource: null,
    _connectedRecDest: null,
    _meterBufIn: null,
    _meterBufOut: null,
    _meterTimer: null,
    _onMeter: null,

    init() {
      try {
        const raw = localStorage.getItem(WEBAMP_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            if (WEBAMP_PRESETS[parsed.preset]) this.preset = parsed.preset;
            ["drive", "tone", "reverb", "level"].forEach((k) => {
              const v = Number(parsed[k]);
              if (Number.isFinite(v)) this[k] = Math.max(0, Math.min(100, Math.round(v)));
            });
          }
        }
      } catch (e) { }
    },

    _save() {
      try {
        localStorage.setItem(
          WEBAMP_STORAGE_KEY,
          JSON.stringify({
            preset: this.preset,
            drive: this.drive,
            tone: this.tone,
            reverb: this.reverb,
            level: this.level,
          })
        );
      } catch (e) { }
    },

    ensureGraph(ctx) {
      if (!ctx) return null;
      if (this._nodes && this._ctx === ctx) return this._nodes;
      this._ctx = ctx;

      const input = ctx.createGain();
      const inAnalyser = ctx.createAnalyser();
      inAnalyser.fftSize = 256;
      const highPass = ctx.createBiquadFilter();
      highPass.type = "highpass";
      highPass.frequency.value = 85;
      highPass.Q.value = 0.7;

      const midBoost = ctx.createBiquadFilter();
      midBoost.type = "peaking";
      midBoost.frequency.value = 820;
      midBoost.Q.value = 1.1;
      midBoost.gain.value = 3.5;

      const preGain = ctx.createGain();
      const shaper = ctx.createWaveShaper();
      shaper.oversample = "4x";

      const toneFilter = ctx.createBiquadFilter();
      toneFilter.type = "lowpass";
      toneFilter.Q.value = 0.85;

      // 3-band Cabinet IR approximation (warm 4x12/1x12 speaker voicing)
      const cabHp = ctx.createBiquadFilter();
      cabHp.type = "highpass";
      cabHp.frequency.value = 82;
      cabHp.Q.value = 0.75;

      const cabPeak = ctx.createBiquadFilter();
      cabPeak.type = "peaking";
      cabPeak.frequency.value = 2450;
      cabPeak.Q.value = 1.4;
      cabPeak.gain.value = 3.0;

      const cabLp = ctx.createBiquadFilter();
      cabLp.type = "lowpass";
      cabLp.frequency.value = 4600;
      cabLp.Q.value = 0.9;

      const dryGain = ctx.createGain();
      const wetGain = ctx.createGain();
      const convolver = ctx.createConvolver();
      convolver.buffer = createRoomImpulse(ctx);

      const master = ctx.createGain();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 8;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.08;

      const outAnalyser = ctx.createAnalyser();
      outAnalyser.fftSize = 256;

      input.connect(inAnalyser);
      input.connect(highPass);
      highPass.connect(midBoost);
      midBoost.connect(preGain);
      preGain.connect(shaper);
      shaper.connect(toneFilter);
      toneFilter.connect(cabHp);
      cabHp.connect(cabPeak);
      cabPeak.connect(cabLp);

      cabLp.connect(dryGain);
      cabLp.connect(convolver);
      convolver.connect(wetGain);

      dryGain.connect(master);
      wetGain.connect(master);
      master.connect(limiter);
      limiter.connect(outAnalyser);
      limiter.connect(ctx.destination);

      this._nodes = {
        input,
        inAnalyser,
        preGain,
        midBoost,
        shaper,
        toneFilter,
        cabPeak,
        dryGain,
        wetGain,
        master,
        limiter,
        outAnalyser,
      };
      this._meterBufIn = new Float32Array(inAnalyser.fftSize);
      this._meterBufOut = new Float32Array(outAnalyser.fftSize);
      this._applyParams();
      return this._nodes;
    },

    _applyParams() {
      if (!this._nodes || !this._ctx) return;
      const now = this._ctx.currentTime;
      const drv = this.drive / 100;
      this._nodes.preGain.gain.setTargetAtTime(0.85 + drv * 3.1, now, 0.02);
      this._nodes.midBoost.gain.setTargetAtTime(1.0 + drv * 5.2, now, 0.02);
      this._nodes.shaper.curve = makeTubeCurve(this.drive);

      const toneHz = 1200 + Math.pow(this.tone / 100, 1.4) * 5200;
      this._nodes.toneFilter.frequency.setTargetAtTime(toneHz, now, 0.02);
      this._nodes.cabPeak.gain.setTargetAtTime(1.2 + (this.tone / 100) * 3.6, now, 0.02);

      const rev = this.reverb / 100;
      this._nodes.dryGain.gain.setTargetAtTime(1.0 - rev * 0.25, now, 0.02);
      this._nodes.wetGain.gain.setTargetAtTime(rev * 0.72, now, 0.02);

      const lvl = (this.level / 100) * 0.72;
      this._nodes.master.gain.setTargetAtTime(lvl, now, 0.02);
    },

    setPreset(name) {
      const p = WEBAMP_PRESETS[name];
      if (!p) return;
      this.preset = name;
      this.drive = p.drive;
      this.tone = p.tone;
      this.reverb = p.reverb;
      this.level = p.level;
      this._applyParams();
      this._save();
    },

    setParam(key, value) {
      if (!["drive", "tone", "reverb", "level"].includes(key)) return;
      const num = Number(value);
      if (!Number.isFinite(num)) return;
      this[key] = Math.max(0, Math.min(100, Math.round(num)));
      this._applyParams();
      this._save();
    },

    connectSource(sourceNode, ctx, recDestNode) {
      this.disconnectSource();
      if (!sourceNode || !ctx) return;
      const n = this.ensureGraph(ctx);
      try {
        sourceNode.connect(n.input);
        this._connectedSource = sourceNode;
      } catch (e) { }
      if (recDestNode) {
        try {
          n.limiter.connect(recDestNode);
          this._connectedRecDest = recDestNode;
        } catch (e) { }
      }
    },

    disconnectSource() {
      if (this._connectedSource && this._nodes) {
        try { this._connectedSource.disconnect(this._nodes.input); } catch (e) { }
      }
      if (this._connectedRecDest && this._nodes) {
        try { this._nodes.limiter.disconnect(this._connectedRecDest); } catch (e) { }
      }
      this._connectedSource = null;
      this._connectedRecDest = null;
    },

    getInputNode(ctx) {
      const n = this.ensureGraph(ctx);
      return n ? n.input : (ctx ? ctx.destination : null);
    },

    readMeters() {
      if (!this._nodes || !this._meterBufIn || !this._meterBufOut) {
        return { in_db: -60, out_db: -60, clip: false };
      }
      this._nodes.inAnalyser.getFloatTimeDomainData(this._meterBufIn);
      this._nodes.outAnalyser.getFloatTimeDomainData(this._meterBufOut);
      let sumIn = 0, sumOut = 0, peakOut = 0;
      for (let i = 0; i < this._meterBufIn.length; i++) sumIn += this._meterBufIn[i] * this._meterBufIn[i];
      for (let i = 0; i < this._meterBufOut.length; i++) {
        const v = this._meterBufOut[i];
        sumOut += v * v;
        if (Math.abs(v) > peakOut) peakOut = Math.abs(v);
      }
      const rmsIn = Math.sqrt(sumIn / this._meterBufIn.length);
      const rmsOut = Math.sqrt(sumOut / this._meterBufOut.length);
      const toDb = (r) => Math.max(-60, Math.min(0, r > 1e-5 ? 20 * Math.log10(r) : -60));
      return {
        in_db: toDb(rmsIn),
        out_db: toDb(rmsOut),
        clip: peakOut > 0.96,
      };
    },

    startMeterLoop(cb) {
      this._onMeter = cb;
      if (this._meterTimer) return;
      this._meterTimer = setInterval(() => {
        if (typeof this._onMeter === "function") {
          this._onMeter(this.readMeters());
        }
      }, 66);
    },

    stopMeterLoop() {
      if (this._meterTimer) {
        clearInterval(this._meterTimer);
        this._meterTimer = null;
      }
      this._onMeter = null;
    },

    playGuitarSynth(ctx, midi, opts = {}) {
      if (!ctx) return;
      const now = Math.max(ctx.currentTime, opts.startAt || ctx.currentTime);
      const dur = opts.duration || 0.85;
      const freq = 440 * Math.pow(2, (midi - 69) / 12);
      const peak = opts.gain || 0.24;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const amp = ctx.createGain();

      osc1.type = "sawtooth";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.0025, now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(5800, freq * 7.5), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 2.1), now + dur * 0.65);
      filter.Q.value = 1.1;

      amp.gain.setValueAtTime(0.001, now);
      amp.gain.exponentialRampToValueAtTime(peak, now + 0.012);
      amp.gain.exponentialRampToValueAtTime(peak * 0.52, now + 0.14);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(amp);

      const useAmp = !!opts.throughWebAmp;
      const dest = useAmp ? this.getInputNode(ctx) : (opts.dest || ctx.destination);
      amp.connect(dest);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.04);
      osc2.stop(now + dur + 0.04);
      osc1.onended = () => {
        try { osc1.disconnect(); osc2.disconnect(); filter.disconnect(); amp.disconnect(); } catch (e) { }
      };
    },

    auditionRiff(ctx, rootPc = 9) {
      if (!ctx) return;
      const baseMidi = 48 + ((rootPc % 12) + 12) % 12; // e.g., A3=57 or A2=45
      const riff = [
        [0, 0.00, 0.34],
        [3, 0.24, 0.32],
        [5, 0.48, 0.28],
        [7, 0.72, 0.45],
        [5, 1.02, 0.28],
        [3, 1.24, 0.32],
        [0, 1.48, 0.90],
      ];
      const t0 = ctx.currentTime + 0.04;
      riff.forEach(([iv, off, dur]) => {
        this.playGuitarSynth(ctx, baseMidi + iv - (baseMidi >= 55 ? 12 : 0), {
          startAt: t0 + off,
          duration: dur,
          gain: 0.26,
          throughWebAmp: true,
        });
      });
    },
  };

  // ============================================================================
  // 2. EAR TRAINING & CALL-AND-RESPONSE (EarTrainer)
  // ============================================================================
  const EarTrainer = {
    level: "phrase3", // "interval" | "phrase3" | "phrase4"
    callSteps: [],
    matchedCount: 0,
    hintStage: 0,
    solved: false,
    score: 0,
    streak: 0,
    statusKey: "earStatusListen",
    statusTone: "idle", // "idle" | "listen" | "ok" | "miss"
    _lastMatchMidi: null,
    _lastMatchAt: 0,
    _timers: [],
    _nextRoundTimer: null,
    _getCtx: null,

    bindContext(getterFn) {
      this._getCtx = typeof getterFn === "function" ? getterFn : () => getterFn;
    },

    _clearTimers() {
      this._timers.forEach((id) => clearTimeout(id));
      this._timers = [];
      if (this._nextRoundTimer) {
        clearTimeout(this._nextRoundTimer);
        this._nextRoundTimer = null;
      }
    },

    setLevel(lvl) {
      if (!["interval", "phrase3", "phrase4"].includes(lvl)) return;
      this.level = lvl;
      this.newQuestion(true);
    },

    _collectPool() {
      const ctx = this._getCtx ? this._getCtx() : null;
      if (!ctx) return [];
      const { strings, frets, rootPc, scaleIntervals, boxMin, boxMax, getFinger } = ctx;
      const set = new Set((scaleIntervals || [0, 3, 5, 7, 10]).map((iv) => ((iv % 12) + 12) % 12));
      const minF = Math.max(0, boxMin || 0);
      const maxF = Math.min(frets || 24, boxMax || 12);
      const pool = [];
      for (let s = 0; s < strings.length; s++) {
        for (let f = minF; f <= maxF; f++) {
          const midi = strings[s] + f;
          const notePc = ((midi % 12) + 12) % 12;
          const interval = ((notePc - rootPc) % 12 + 12) % 12;
          if (set.has(interval)) {
            pool.push({
              s,
              fret: f,
              midi,
              pc: notePc,
              interval,
              finger: typeof getFinger === "function" ? getFinger(s, f) : 1,
            });
          }
        }
      }
      // Fallback to wider range if box is sparse
      if (pool.length < 4) {
        for (let s = 0; s < strings.length; s++) {
          for (let f = 0; f <= Math.min(frets || 12, 12); f++) {
            const midi = strings[s] + f;
            const notePc = ((midi % 12) + 12) % 12;
            const interval = ((notePc - rootPc) % 12 + 12) % 12;
            if (set.has(interval)) {
              pool.push({
                s,
                fret: f,
                midi,
                pc: notePc,
                interval,
                finger: typeof getFinger === "function" ? getFinger(s, f) : 1,
              });
            }
          }
        }
      }
      return pool;
    },

    newQuestion(autoPlay = true) {
      this._clearTimers();
      const pool = this._collectPool();
      if (pool.length < 2) return;

      const targetLen = this.level === "interval" ? 2 : (this.level === "phrase3" ? 3 : 4);
      const roots = pool.filter((p) => p.interval === 0);
      const anchor = roots.length > 0
        ? roots[Math.floor(Math.random() * roots.length)]
        : pool[Math.floor(Math.random() * pool.length)];

      const steps = [anchor];
      for (let i = 1; i < targetLen; i++) {
        const prev = steps[i - 1];
        const near = pool.filter((c) => {
          const d = Math.abs(c.midi - prev.midi);
          return d >= 2 && d <= 7 && (this.level !== "interval" || c.pc !== anchor.pc);
        });
        const candidates = near.length > 0
          ? near
          : pool.filter((c) => c.midi !== prev.midi);
        const pick = candidates.length > 0
          ? candidates[Math.floor(Math.random() * candidates.length)]
          : pool[Math.floor(Math.random() * pool.length)];
        steps.push(pick);
      }

      this.callSteps = steps;
      this.matchedCount = this.level === "interval" ? 1 : 0;
      this.hintStage = 0;
      this.solved = false;
      this._lastMatchMidi = null;
      this._lastMatchAt = 0;
      this.statusKey = "earStatusListen";
      this.statusTone = "listen";

      const ctx = this._getCtx ? this._getCtx() : null;
      if (ctx && typeof ctx.onStateChange === "function") ctx.onStateChange();
      this.renderUI();
      if (autoPlay) this.playCall(false);
    },

    playCall(slow = false) {
      this._timers.forEach((id) => clearTimeout(id));
      this._timers = [];
      const ctx = this._getCtx ? this._getCtx() : null;
      if (!ctx || this.callSteps.length === 0) return;

      const audioCtx = ctx.ensureAudio();
      const stepMs = slow ? 780 : 480;
      this.statusKey = "earStatusListen";
      this.statusTone = "listen";
      this.renderUI();

      this.callSteps.forEach((st, idx) => {
        const tid = setTimeout(() => {
          if (audioCtx) {
            WebAmpEngine.playGuitarSynth(audioCtx, st.midi, {
              duration: slow ? 0.92 : 0.62,
              gain: 0.28,
              throughWebAmp: !!ctx.useWebAmp,
            });
          }
          const slots = document.querySelectorAll("#earSlotRow .ear-slot-pill");
          slots.forEach((elNode, sIdx) => elNode.classList.toggle("is-sounding", sIdx === idx));
        }, idx * stepMs + 40);
        this._timers.push(tid);
      });

      const doneTid = setTimeout(() => {
        document.querySelectorAll("#earSlotRow .ear-slot-pill").forEach((n) => n.classList.remove("is-sounding"));
        if (!this.solved) {
          this.statusKey = "earStatusYourTurn";
          this.statusTone = "idle";
          this.renderUI();
        }
      }, this.callSteps.length * stepMs + 220);
      this._timers.push(doneTid);
    },

    revealHint() {
      if (this.callSteps.length === 0) return;
      this.hintStage = Math.min(2, this.hintStage + 1);
      const ctx = this._getCtx ? this._getCtx() : null;
      if (ctx && typeof ctx.onStateChange === "function") ctx.onStateChange();
      this.renderUI();
    },

    onCandidateMidi(midi, isClick = false) {
      if (this.solved || this.callSteps.length === 0) return false;
      const target = this.callSteps[this.matchedCount];
      if (!target) return false;

      const now = performance.now();
      const notePc = ((midi % 12) + 12) % 12;

      // Smart debounce for live mic sustained notes
      if (!isClick && this._lastMatchMidi === notePc && now - this._lastMatchAt < 480) {
        return false;
      }

      if (notePc === target.pc) {
        this._lastMatchMidi = notePc;
        this._lastMatchAt = now;
        this.matchedCount++;
        PracticeAnalytics.recordAttempt({ s: target.s, fret: target.fret, finger: target.finger, ok: true });

        if (this.matchedCount >= this.callSteps.length) {
          this.solved = true;
          this.score++;
          this.streak++;
          this.statusKey = "earStatusSolved";
          this.statusTone = "ok";
          PracticeAnalytics.recordSolved();
          const ctx = this._getCtx ? this._getCtx() : null;
          if (ctx && typeof ctx.onSolved === "function") ctx.onSolved(this.callSteps);
          if (ctx && typeof ctx.onStateChange === "function") ctx.onStateChange();
          this.renderUI();
          this._nextRoundTimer = setTimeout(() => {
            const c2 = this._getCtx ? this._getCtx() : null;
            if (c2 && c2.isActive && c2.isActive()) this.newQuestion(true);
          }, 1350);
        } else {
          this.statusKey = "earStatusYourTurn";
          this.statusTone = "ok";
          const ctx = this._getCtx ? this._getCtx() : null;
          if (ctx && typeof ctx.onStateChange === "function") ctx.onStateChange();
          this.renderUI();
        }
        return true;
      }

      // Only penalize explicit clicks or clearly new wrong pitches (avoid spamming on transients)
      if (isClick || (this._lastMatchMidi !== notePc && now - this._lastMatchAt > 260)) {
        this._lastMatchMidi = notePc;
        this._lastMatchAt = now;
        this.streak = 0;
        this.statusKey = "earStatusTryAgain";
        this.statusTone = "miss";
        PracticeAnalytics.recordAttempt({ s: target.s, fret: target.fret, finger: target.finger, ok: false });
        this.renderUI();
      }
      return false;
    },

    shouldMaskPuck(s, fret, midi, notePc, isRoot) {
      if (this.solved) return false;
      if (this.level === "interval" && isRoot) return false;
      for (let i = 0; i < this.matchedCount; i++) {
        if (this.callSteps[i] && this.callSteps[i].pc === notePc) return false;
      }
      if (this.hintStage >= 1 && this.callSteps[0] && this.callSteps[0].s === s && this.callSteps[0].fret === fret) {
        return false;
      }
      return true;
    },

    stop() {
      this._clearTimers();
    },

    _contourHintText(tFn) {
      if (this.callSteps.length < 2) return "";
      let up = 0, down = 0;
      for (let i = 1; i < this.callSteps.length; i++) {
        if (this.callSteps[i].midi > this.callSteps[i - 1].midi) up++;
        else if (this.callSteps[i].midi < this.callSteps[i - 1].midi) down++;
      }
      if (up > 0 && down === 0) return tFn("earHintContourUp");
      if (down > 0 && up === 0) return tFn("earHintContourDown");
      return tFn("earHintContourMix");
    },

    renderUI() {
      const ctx = this._getCtx ? this._getCtx() : null;
      const tFn = ctx && ctx.t ? ctx.t : (k) => k;
      const noteNames = ctx && ctx.noteNames ? ctx.noteNames : ["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"];
      const degNames = ctx && ctx.degNames ? ctx.degNames : ["1","b2","2","b3","3","4","b5","5","b6","6","b7","7"];

      const slotRow = document.getElementById("earSlotRow");
      if (slotRow) {
        const nodes = this.callSteps.map((st, idx) => {
          const isAnchor = this.level === "interval" && idx === 0;
          const isDone = idx < this.matchedCount || this.solved;
          const isNow = !this.solved && idx === this.matchedCount;
          const cls = "ear-slot-pill" +
            (isDone ? " is-done" : "") +
            (isNow ? " is-now" : "") +
            (isAnchor ? " is-anchor" : "");
          const pill = el("div", cls);
          let mainLbl = tFn("earMysteryLbl");
          if (isDone) mainLbl = `${noteNames[st.pc]} (${degNames[st.interval]})`;
          else if (this.hintStage >= 1 && idx === 0) mainLbl = noteNames[st.pc];
          const subLbl = isAnchor ? tFn("earAnchorLbl") : `#${idx + 1}`;
          pill.appendChild(el("span", "ear-slot-idx", subLbl));
          pill.appendChild(el("strong", "ear-slot-note", mainLbl));
          return pill;
        });
        slotRow.replaceChildren(...nodes);
      }

      const statusEl = document.getElementById("earStatusTxt");
      if (statusEl) {
        let msg = tFn(this.statusKey);
        if (this.hintStage >= 1 && this.callSteps[0] && !this.solved) {
          const s0 = this.callSteps[0];
          const h1 = fmtTemplate(tFn("earHintFirst"), {
            note: noteNames[s0.pc],
            str: s0.s + 1,
            fret: s0.fret,
          });
          msg = this.hintStage >= 2 ? `${h1} · ${this._contourHintText(tFn)}` : h1;
        }
        statusEl.textContent = msg;
        statusEl.className = "ear-status-txt is-" + this.statusTone;
      }

      const scoreEl = document.getElementById("earScoreVal");
      const streakEl = document.getElementById("earStreakVal");
      if (scoreEl) scoreEl.textContent = String(this.score);
      if (streakEl) streakEl.textContent = String(this.streak);
    },
  };

  // ============================================================================
  // 3. PRACTICE ANALYTICS (Streak Grass, BPM Trend, Weak-Fret Heatmap)
  // ============================================================================
  const ANALYTICS_KEY = "gst_analytics_v1";

  function defaultAnalyticsState() {
    return {
      days: {},
      bpmHistory: [],
      fretStats: {},
      fingerStats: {
        1: { hit: 0, miss: 0 },
        2: { hit: 0, miss: 0 },
        3: { hit: 0, miss: 0 },
        4: { hit: 0, miss: 0 },
      },
    };
  }

  const PracticeAnalytics = {
    data: defaultAnalyticsState(),
    _dirty: false,
    _lastSaveAt: 0,
    _resetArmed: false,
    _resetTimer: null,
    _getCtx: null,

    init(getterFn) {
      this._getCtx = typeof getterFn === "function" ? getterFn : () => getterFn;
      try {
        const raw = localStorage.getItem(ANALYTICS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            this.data = {
              days: (parsed.days && typeof parsed.days === "object") ? parsed.days : {},
              bpmHistory: Array.isArray(parsed.bpmHistory) ? parsed.bpmHistory.slice(-40) : [],
              fretStats: (parsed.fretStats && typeof parsed.fretStats === "object") ? parsed.fretStats : {},
              fingerStats: Object.assign(
                defaultAnalyticsState().fingerStats,
                (parsed.fingerStats && typeof parsed.fingerStats === "object") ? parsed.fingerStats : {}
              ),
            };
          }
        }
      } catch (e) { }
      this.updateStageBadge();
    },

    _save(force = false) {
      const now = Date.now();
      if (!force && now - this._lastSaveAt < 4000) {
        this._dirty = true;
        return;
      }
      this._dirty = false;
      this._lastSaveAt = now;
      try {
        localStorage.setItem(ANALYTICS_KEY, JSON.stringify(this.data));
      } catch (e) { }
    },

    _ensureToday() {
      const key = todayIso();
      if (!this.data.days[key]) {
        this.data.days[key] = { sec: 0, solved: 0, bestBpm: 0 };
      }
      return this.data.days[key];
    },

    recordActivity(secDelta = 1) {
      const d = this._ensureToday();
      d.sec = (d.sec || 0) + Math.max(0, secDelta);
      this._save(false);
      this.updateStageBadge();
    },

    recordSolved() {
      const d = this._ensureToday();
      d.solved = (d.solved || 0) + 1;
      this._save(true);
      this.updateStageBadge();
    },

    recordAttempt({ s, fret, finger, ok }) {
      const sIdx = Number(s);
      const fIdx = Number(fret);
      if (Number.isFinite(sIdx) && Number.isFinite(fIdx) && sIdx >= 0 && sIdx <= 5 && fIdx >= 0 && fIdx <= 24) {
        const key = `${sIdx}_${fIdx}`;
        if (!this.data.fretStats[key]) this.data.fretStats[key] = { hit: 0, miss: 0 };
        if (ok) this.data.fretStats[key].hit++;
        else this.data.fretStats[key].miss++;
      }
      const fin = Number(finger);
      if (fin >= 1 && fin <= 4) {
        if (!this.data.fingerStats[fin]) this.data.fingerStats[fin] = { hit: 0, miss: 0 };
        if (ok) this.data.fingerStats[fin].hit++;
        else this.data.fingerStats[fin].miss++;
      }
      this._save(false);
    },

    recordBpmClear({ kind, label, bpm, acc }) {
      const bpmNum = Math.round(Number(bpm) || 0);
      if (bpmNum <= 0) return;
      const d = this._ensureToday();
      if (bpmNum > (d.bestBpm || 0)) d.bestBpm = bpmNum;
      this.data.bpmHistory.push({
        ts: Date.now(),
        date: todayIso(),
        kind: kind || "rhythm",
        label: String(label || "Drill").slice(0, 32),
        bpm: bpmNum,
        acc: Math.round(Number(acc) || 0),
      });
      if (this.data.bpmHistory.length > 40) {
        this.data.bpmHistory = this.data.bpmHistory.slice(-40);
      }
      this._save(true);
      this.updateStageBadge();
    },

    computeStreak() {
      let streak = 0;
      for (let i = 0; i < 365; i++) {
        const d = this.data.days[isoDaysAgo(i)];
        const active = d && ((d.sec || 0) >= 15 || (d.solved || 0) > 0 || (d.bestBpm || 0) > 0);
        if (active) {
          streak++;
        } else if (i === 0) {
          continue; // Keep yesterday's streak alive until end of today
        } else {
          break;
        }
      }
      return streak;
    },

    computeTotals() {
      const today = this.data.days[todayIso()] || { sec: 0, solved: 0, bestBpm: 0 };
      let bestBpm = today.bestBpm || 0;
      Object.values(this.data.days).forEach((d) => {
        if (d && (d.bestBpm || 0) > bestBpm) bestBpm = d.bestBpm;
      });
      let hits = 0, misses = 0;
      Object.values(this.data.fretStats).forEach((fs) => {
        if (fs) { hits += fs.hit || 0; misses += fs.miss || 0; }
      });
      const acc = (hits + misses) > 0 ? Math.round((hits / (hits + misses)) * 100) : 100;
      return {
        streak: this.computeStreak(),
        todayMin: Math.round(((today.sec || 0) / 60) * 10) / 10,
        bestBpm,
        acc,
      };
    },

    findWeakestBox() {
      let worst = null;
      Object.keys(this.data.fretStats).forEach((k) => {
        const fs = this.data.fretStats[k];
        if (!fs || !fs.miss) return;
        const total = (fs.hit || 0) + fs.miss;
        const rate = fs.miss / Math.max(1, total);
        const score = fs.miss * (0.5 + rate);
        if (!worst || score > worst.score) {
          const parts = k.split("_");
          worst = { s: Number(parts[0]), fret: Number(parts[1]), miss: fs.miss, score };
        }
      });
      if (!worst) return null;
      let box = "box1";
      if (worst.fret <= 4) box = "open";
      else if (worst.fret <= 8) box = "box1";
      else if (worst.fret <= 10) box = "box2";
      else if (worst.fret <= 12) box = "box3";
      else if (worst.fret <= 16) box = "high";
      else box = "oct";
      return { ...worst, box };
    },

    updateStageBadge() {
      const badge = document.getElementById("statsStreakBadge");
      if (!badge) return;
      const ctx = this._getCtx ? this._getCtx() : null;
      const tFn = ctx && ctx.t ? ctx.t : () => "d";
      badge.textContent = `${this.computeStreak()}${tFn("statsDaysUnit")}`;
    },

    exportJson() {
      const blob = new Blob([JSON.stringify(this.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `guitar-scale-tuner-stats-${todayIso()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },

    importJsonFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          if (parsed && typeof parsed === "object" && parsed.days) {
            this.data = {
              days: parsed.days || {},
              bpmHistory: Array.isArray(parsed.bpmHistory) ? parsed.bpmHistory.slice(-40) : [],
              fretStats: parsed.fretStats || {},
              fingerStats: Object.assign(defaultAnalyticsState().fingerStats, parsed.fingerStats || {}),
            };
            this._save(true);
            this.updateStageBadge();
            this.renderDashboard();
          }
        } catch (e) { }
      };
      reader.readAsText(file);
    },

    renderDashboard() {
      const pane = document.getElementById("dtabPane_stats");
      if (!pane) return;
      const ctx = this._getCtx ? this._getCtx() : null;
      const tFn = ctx && ctx.t ? ctx.t : (k) => k;
      const numStrings = (ctx && ctx.numStrings) ? ctx.numStrings : 6;
      const totals = this.computeTotals();

      const wrap = el("div", "stats-dashboard");

      // Header Card
      const head = el("div", "studio-tool-card stats-head-card");
      const hdr = el("div", "card-header");
      hdr.appendChild(el("div", "card-h", tFn("statsTitle")));
      hdr.appendChild(el("div", "card-sub", tFn("statsSub")));
      head.appendChild(hdr);

      // 4 KPI Pills
      const kpiGrid = el("div", "stats-kpi-grid");
      const makeKpi = (lbl, val, accent) => {
        const box = el("div", "stats-kpi-box" + (accent ? " " + accent : ""));
        box.appendChild(el("small", "stats-kpi-lbl", lbl));
        box.appendChild(el("strong", "stats-kpi-val", val));
        return box;
      };
      kpiGrid.appendChild(makeKpi(tFn("statsKpiStreak"), `${totals.streak}${tFn("statsDaysUnit")}`, "is-emerald"));
      kpiGrid.appendChild(makeKpi(tFn("statsKpiToday"), `${totals.todayMin}${tFn("statsMinUnit")}`, ""));
      kpiGrid.appendChild(makeKpi(tFn("statsKpiBestBpm"), totals.bestBpm > 0 ? String(totals.bestBpm) : "–", "is-sky"));
      kpiGrid.appendChild(makeKpi(tFn("statsKpiAcc"), `${totals.acc}%`, ""));
      head.appendChild(kpiGrid);
      wrap.appendChild(head);

      // 12-Week Practice Grass Card
      const grassCard = el("div", "studio-tool-card");
      const gHdr = el("div", "stats-card-row");
      const gTitles = el("div", "");
      gTitles.appendChild(el("div", "card-h", tFn("statsGrassTitle")));
      gTitles.appendChild(el("div", "card-sub", tFn("statsGrassSub")));
      gHdr.appendChild(gTitles);
      const gLegend = el("div", "stats-grass-legend");
      gLegend.appendChild(el("span", "", tFn("statsGrassLess")));
      ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"].forEach((c) => {
        const sw = el("i", "grass-sw");
        sw.style.backgroundColor = c;
        gLegend.appendChild(sw);
      });
      gLegend.appendChild(el("span", "", tFn("statsGrassMore")));
      gHdr.appendChild(gLegend);
      grassCard.appendChild(gHdr);

      const grassSvg = svgEl("svg", { viewBox: "0 0 216 118", class: "stats-grass-svg", role: "img" });
      for (let col = 0; col < 12; col++) {
        for (let row = 0; row < 7; row++) {
          const daysAgo = (11 - col) * 7 + (6 - row);
          const dateKey = isoDaysAgo(daysAgo);
          const entry = this.data.days[dateKey];
          const score = entry ? ((entry.sec || 0) / 60) + (entry.solved || 0) * 1.5 : 0;
          let fill = "#161b22";
          if (score >= 20) fill = "#39d353";
          else if (score >= 10) fill = "#26a641";
          else if (score >= 4) fill = "#006d32";
          else if (score > 0) fill = "#0e4429";
          const rect = svgEl("rect", {
            x: col * 18 + 2,
            y: row * 16 + 4,
            width: 13,
            height: 12,
            rx: 2.5,
            fill,
            stroke: "rgba(255,255,255,0.06)",
            "stroke-width": 0.6,
          });
          const tip = svgEl("title");
          tip.textContent = `${dateKey}: ${entry ? Math.round((entry.sec || 0) / 60) : 0}m · ${entry ? (entry.solved || 0) : 0} solved`;
          rect.appendChild(tip);
          grassSvg.appendChild(rect);
        }
      }
      grassCard.appendChild(grassSvg);
      wrap.appendChild(grassCard);

      // BPM Progress Trend Card
      const bpmCard = el("div", "studio-tool-card");
      bpmCard.appendChild(el("div", "card-h", tFn("statsBpmTitle")));
      bpmCard.appendChild(el("div", "card-sub", tFn("statsBpmSub")));
      const hist = this.data.bpmHistory || [];
      if (hist.length === 0) {
        bpmCard.appendChild(el("div", "stats-empty-note", tFn("statsBpmEmpty")));
      } else {
        const w = 340, h = 92, padL = 28, padR = 10, padT = 12, padB = 18;
        const minB = Math.max(40, Math.min(...hist.map((x) => x.bpm)) - 10);
        const maxB = Math.max(minB + 20, Math.max(...hist.map((x) => x.bpm)) + 10);
        const svg = svgEl("svg", { viewBox: `0 0 ${w} ${h}`, class: "stats-bpm-svg" });
        // Grid lines
        [0, 0.5, 1].forEach((f) => {
          const gy = padT + (h - padT - padB) * f;
          svg.appendChild(svgEl("line", { x1: padL, y1: gy, x2: w - padR, y2: gy, stroke: "#232833", "stroke-width": 1 }));
          const lbl = svgEl("text", { x: 2, y: gy + 3, fill: "#71717a", "font-size": 8.5 });
          lbl.textContent = String(Math.round(maxB - (maxB - minB) * f));
          svg.appendChild(lbl);
        });
        const pts = hist.map((item, idx) => {
          const x = hist.length === 1 ? (padL + w - padR) / 2 : padL + (idx / (hist.length - 1)) * (w - padL - padR);
          const y = padT + (1 - (item.bpm - minB) / (maxB - minB)) * (h - padT - padB);
          return { x, y, item };
        });
        if (pts.length >= 2) {
          const polyPts = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
          svg.appendChild(svgEl("polyline", { points: polyPts, fill: "none", stroke: "#38bdf8", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }));
        }
        pts.forEach((p) => {
          const c = svgEl("circle", { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: 3.2, fill: "#38bdf8", stroke: "#0c0f16", "stroke-width": 1 });
          const tip = svgEl("title");
          tip.textContent = `${p.item.date}: ${p.item.bpm} BPM (${p.item.acc}%)`;
          c.appendChild(tip);
          svg.appendChild(c);
        });
        bpmCard.appendChild(svg);
      }
      wrap.appendChild(bpmCard);

      // Weak-Fret Heatmap + Finger Accuracy Card
      const weakCard = el("div", "studio-tool-card");
      weakCard.appendChild(el("div", "card-h", tFn("statsWeakTitle")));
      weakCard.appendChild(el("div", "card-sub", tFn("statsWeakSub")));

      const hmW = 350, cellW = hmW / 25, cellH = 10, hmH = numStrings * cellH + 14;
      const hmSvg = svgEl("svg", { viewBox: `0 0 ${hmW} ${hmH}`, class: "stats-fret-svg" });
      for (let s = 0; s < numStrings; s++) {
        for (let f = 0; f <= 24; f++) {
          const fs = this.data.fretStats[`${s}_${f}`];
          let fill = "#171b22";
          if (fs) {
            const tot = (fs.hit || 0) + (fs.miss || 0);
            if (tot > 0) {
              const mr = (fs.miss || 0) / tot;
              if (mr >= 0.55) fill = "#ef4444";
              else if (mr >= 0.30) fill = "#f97316";
              else if (mr > 0) fill = "#f59e0b";
              else fill = "#14532d";
            }
          }
          const cell = svgEl("rect", {
            x: (f * cellW + 0.6).toFixed(1),
            y: (s * cellH + 0.8).toFixed(1),
            width: Math.max(2, cellW - 1.2).toFixed(1),
            height: cellH - 1.6,
            rx: 1.5,
            fill,
          });
          if (fs) {
            const tip = svgEl("title");
            tip.textContent = `${s + 1}st · ${f}F: ${fs.hit || 0} hit / ${fs.miss || 0} miss`;
            cell.appendChild(tip);
          }
          hmSvg.appendChild(cell);
        }
      }
      [0, 5, 12, 17, 24].forEach((f) => {
        const txt = svgEl("text", { x: (f * cellW + cellW * 0.5).toFixed(1), y: numStrings * cellH + 11, fill: "#71717a", "font-size": 7.5, "text-anchor": "middle" });
        txt.textContent = `${f}F`;
        hmSvg.appendChild(txt);
      });
      weakCard.appendChild(hmSvg);

      // Finger accuracy bars
      const finTitle = el("div", "stats-mini-title", tFn("statsFingerTitle"));
      weakCard.appendChild(finTitle);
      const finGrid = el("div", "stats-finger-grid");
      const finColors = { 1: "#38bdf8", 2: "#34d399", 3: "#fbbf24", 4: "#f472b6" };
      [1, 2, 3, 4].forEach((fn) => {
        const fs = this.data.fingerStats[fn] || { hit: 0, miss: 0 };
        const tot = (fs.hit || 0) + (fs.miss || 0);
        const pct = tot > 0 ? Math.round(((fs.hit || 0) / tot) * 100) : 100;
        const row = el("div", "stats-fin-row");
        row.appendChild(el("span", "stats-fin-badge", ["①", "②", "③", "④"][fn - 1]));
        const track = el("div", "stats-fin-track");
        const bar = el("div", "stats-fin-fill");
        bar.style.width = `${pct}%`;
        bar.style.backgroundColor = finColors[fn];
        track.appendChild(bar);
        row.appendChild(track);
        row.appendChild(el("span", "stats-fin-pct", tot > 0 ? `${pct}%` : "–"));
        finGrid.appendChild(row);
      });
      weakCard.appendChild(finGrid);

      const weak = this.findWeakestBox();
      if (weak) {
        const drillBtn = el("button", "btn-primary-action stats-drill-btn", `${tFn("statsWeakDrillBtn")} (${weak.fret}F)`);
        drillBtn.type = "button";
        drillBtn.addEventListener("click", () => {
          if (ctx && typeof ctx.onDrillWeakBox === "function") ctx.onDrillWeakBox(weak.box);
        });
        weakCard.appendChild(drillBtn);
      } else {
        weakCard.appendChild(el("div", "stats-empty-note", tFn("statsWeakClean")));
      }
      wrap.appendChild(weakCard);

      // Backup / Import / Reset Footer
      const foot = el("div", "stats-footer-actions");
      const expBtn = el("button", "btn-ghost-sm", tFn("statsExportBtn"));
      expBtn.type = "button";
      expBtn.addEventListener("click", () => this.exportJson());

      const impInput = document.createElement("input");
      impInput.type = "file";
      impInput.accept = "application/json,.json";
      impInput.style.display = "none";
      impInput.addEventListener("change", (e) => {
        if (e.target.files && e.target.files[0]) this.importJsonFile(e.target.files[0]);
      });
      const impBtn = el("button", "btn-ghost-sm", tFn("statsImportBtn"));
      impBtn.type = "button";
      impBtn.addEventListener("click", () => impInput.click());

      const rstBtn = el("button", "btn-ghost-sm danger-outline", tFn(this._resetArmed ? "statsResetConfirm" : "statsResetBtn"));
      rstBtn.type = "button";
      rstBtn.addEventListener("click", () => {
        if (!this._resetArmed) {
          this._resetArmed = true;
          rstBtn.textContent = tFn("statsResetConfirm");
          if (this._resetTimer) clearTimeout(this._resetTimer);
          this._resetTimer = setTimeout(() => {
            this._resetArmed = false;
            rstBtn.textContent = tFn("statsResetBtn");
          }, 3000);
          return;
        }
        this._resetArmed = false;
        this.data = defaultAnalyticsState();
        this._save(true);
        this.updateStageBadge();
        this.renderDashboard();
      });

      foot.appendChild(expBtn);
      foot.appendChild(impBtn);
      foot.appendChild(impInput);
      foot.appendChild(rstBtn);
      wrap.appendChild(foot);

      pane.replaceChildren(wrap);
    },
  };

  WebAmpEngine.init();

  global.StudioFeatures = {
    webAmp: WebAmpEngine,
    ear: EarTrainer,
    stats: PracticeAnalytics,
    fmtTemplate,
  };
})(window);
