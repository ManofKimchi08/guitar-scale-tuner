/* ============================================================
   Scales, heard. — main application logic
   Pure vanilla JS, compatible with file:// and http(s)://
   ============================================================ */

// ---------- music data ----------
const NOTE = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const DEG = { 0: "1", 1: "b2", 2: "2", 3: "b3", 4: "3", 5: "4", 6: "b5", 7: "5", 8: "b6", 9: "6", 10: "b7", 11: "7" };
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  natural_minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
  melodic_minor: [0, 2, 3, 5, 7, 9, 11],
  major_pent: [0, 2, 4, 7, 9],
  minor_pent: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  ...(globalThis.GuitarContentPack ? globalThis.GuitarContentPack.EXTRA_SCALES : {})
};
const SCALE_IDS = globalThis.GuitarContentPack
  ? [
      ...globalThis.GuitarContentPack.SCALE_GROUPS.core,
      ...globalThis.GuitarContentPack.SCALE_GROUPS.modes,
      ...globalThis.GuitarContentPack.SCALE_GROUPS.arpeggios
    ].filter(id => Boolean(SCALES[id]))
  : Object.keys(SCALES);

const GUITAR_TUNINGS = {
  standard: [64, 59, 55, 50, 45, 40],
  half_down: [63, 58, 54, 49, 44, 39],
  whole_down: [62, 57, 53, 48, 43, 38],
  drop_d: [64, 59, 55, 50, 45, 38],
  double_drop_d: [62, 59, 55, 50, 45, 38],
  drop_c: [62, 57, 53, 48, 43, 36],
  dadgad: [62, 57, 55, 50, 45, 38],
  open_g: [62, 59, 55, 50, 43, 38],
  open_d: [62, 57, 54, 50, 45, 38],
  facgce: [64, 60, 55, 48, 45, 41]
};

const BASS_TUNINGS = {
  bass_standard: [43, 38, 33, 28],      // G2, D2, A1, E1 (41.2Hz)
  bass_drop_d: [43, 38, 33, 26],        // G2, D2, A1, D1 (36.7Hz)
  bass_half_down: [42, 37, 32, 27],     // Gb2, Db2, Ab1, Eb1
  bass_d_standard: [41, 36, 31, 26]     // F2, C2, G1, D1
};

let currentInstrument = "guitar"; // "guitar" | "bass"

function getTuningsForInstrument() {
  return (currentInstrument === "bass") ? BASS_TUNINGS : GUITAR_TUNINGS;
}

const TUNINGS = new Proxy({}, {
  get(target, prop) {
    const tDict = getTuningsForInstrument();
    return tDict[prop] || GUITAR_TUNINGS[prop] || BASS_TUNINGS[prop];
  },
  has(target, prop) {
    const tDict = getTuningsForInstrument();
    return prop in tDict || prop in GUITAR_TUNINGS || prop in BASS_TUNINGS;
  },
  ownKeys() {
    return Object.keys(getTuningsForInstrument());
  },
  getOwnPropertyDescriptor(target, prop) {
    return { enumerable: true, configurable: true, value: this.get(target, prop) };
  }
});

const CIRCLE_MAJOR = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
const CIRCLE_MINOR = ["Am", "Em", "Bm", "F#m", "C#m", "G#m", "D#m", "Bbm", "Fm", "Cm", "Gm", "Dm"];
const CIRCLE_KEY_PC = {
  "C": 0, "G": 7, "D": 2, "A": 9, "E": 4, "B": 11,
  "F#": 6, "Db": 1, "Ab": 8, "Eb": 3, "Bb": 10, "F": 5
};

const JAM_PROGRESSIONS = (globalThis.GuitarContentPack && globalThis.GuitarContentPack.JAM_PROGRESSIONS_V2)
  ? globalThis.GuitarContentPack.JAM_PROGRESSIONS_V2
  : {
      pop: [
        { deg: 0, quality: "maj" },
        { deg: 7, quality: "maj" },
        { deg: 9, quality: "m7" },
        { deg: 5, quality: "maj" }
      ],
      jazz: [
        { deg: 2, quality: "m7" },
        { deg: 7, quality: "7" },
        { deg: 0, quality: "maj7" },
        { deg: 9, quality: "7" }
      ],
      blues: [
        { deg: 0, quality: "7" },
        { deg: 5, quality: "7" },
        { deg: 0, quality: "7" },
        { deg: 7, quality: "7" }
      ],
      sad: [
        { deg: 0, quality: "m7" },
        { deg: 8, quality: "maj7" },
        { deg: 3, quality: "maj7" },
        { deg: 10, quality: "7" }
      ]
    };

let currentTuningId = "standard";
let baseStrings = [...GUITAR_TUNINGS[currentTuningId]];
let capoFret = 0;
let strings = [...baseStrings];
function applyEffectiveStrings() {
  const shift = (currentInstrument === "bass") ? 0 : capoFret;
  strings = baseStrings.map(m => m + shift);
}
let tuningMode = "preset"; // "preset" | "custom"
let guideMode = "scale"; // "scale" | "chord" | "lick"
let chordTypeVal = "major"; // 17+ expanded chord types in GuitarContentPack
let isLeftHand = false;
let practiceBoxId = "box1"; // "all" | "open" | "box1" | "box2" | "box3" | "high"
let isAutoDemoPlaying = false;
let autoDemoTimers = [];
let coachHudMode = "compact"; // "detailed" | "compact" | "off"
let showDetailedCoachHud = false; // Kept synced with coachHudMode === "detailed"
let camHudFadeTimer = null;
let activeDrawerTab = "settings";
let fb3dEngine = null;

// ---------- DOM & Math Helpers ----------
const $ = id => document.getElementById(id);
const pc = m => ((m % 12) + 12) % 12;
const freqToMidi = f => Math.round(69 + 12 * Math.log2(f / refPitch));
const midiToFreq = m => refPitch * Math.pow(2, (m - 69) / 12);
const centsOff = (f, m) => Math.round(1200 * Math.log2(f / midiToFreq(m)));
const inScale = m => SCALES[scaleId].includes(pc(m - rootPc));

// ---------- i18n ----------
let LANG = "en";
function t(key) {
  const dict = window.I18N || {};
  return (dict[LANG] && dict[LANG][key]) || (dict.en && dict.en[key]) || key;
}
function applyStaticI18n() {
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.documentElement.lang = LANG;
  if (typeof syncHandOpacityUI === "function") syncHandOpacityUI();
}
function initLang() {
  let saved = null;
  try { saved = localStorage.getItem("ehyo_lang"); } catch (e) { }
  LANG = saved || (navigator.language || "en").slice(0, 2);
  const dict = window.I18N || {};
  if (!dict[LANG]) LANG = "en";
  const sel = $("langSel");
  if (!sel) return;
  sel.innerHTML = "";
  const names = window.LANG_NAMES || {};
  Object.keys(dict).forEach(code => {
    const o = document.createElement("option");
    o.value = code; o.textContent = names[code] || code;
    sel.appendChild(o);
  });
  sel.value = LANG;
  sel.onchange = e => setLang(e.target.value);
}
function setLang(l) {
  LANG = l;
  try { localStorage.setItem("ehyo_lang", l); } catch (e) { }
  applyStaticI18n();
  rebuildScaleSel();
  if (typeof rebuildChordTypeSel === "function") rebuildChordTypeSel();
  if (typeof rebuildJamProgSel === "function") rebuildJamProgSel();
  if (typeof rebuildLickSelectors === "function") rebuildLickSelectors();
  if (typeof renderRoutineArena === "function") renderRoutineArena();
  rebuildTuningSel();
  rebuildDeviceDropdown();
  updateAsioStatusBadge();
  if (typeof refreshAsioDiagnosticView === "function") refreshAsioDiagnosticView(asioBridgeAvailable);
  if ($("outputDeviceSel") && $("outputDeviceSel").options.length > 0 && $("outputDeviceSel").options[0].value === "") {
    $("outputDeviceSel").options[0].textContent = t("optDefaultOutput");
  }
  listOutputDevices();
  refreshDynamic();
  if (!isJamPlaying && $("jamBarCounter")) {
    const prog = JAM_PROGRESSIONS[jamProgressionKey] || JAM_PROGRESSIONS.pop;
    $("jamBarCounter").textContent = `${t("lblBar")} 1/${prog.length}`;
  }
  if (typeof syncJamStageBanner === "function") syncJamStageBanner();
  rebuildVoicingSel();
  if (typeof syncHarmonyConsoleUI === "function") syncHarmonyConsoleUI();
  if (typeof renderVstAmpUI === "function") renderVstAmpUI();
  if (window.StudioFeatures) {
    if (window.StudioFeatures.ear && appMode === "ear") window.StudioFeatures.ear.renderUI();
    if (window.StudioFeatures.stats) {
      window.StudioFeatures.stats.updateStageBadge();
      if (activeDrawerTab === "stats") window.StudioFeatures.stats.renderDashboard();
    }
  }
  drawFB();
  if (typeof updateMusicTheoryCoach === "function") updateMusicTheoryCoach(true);
}

// ---------- HMM 25-State Viterbi Chord Decoder ----------
const HMM_STATES = 25;
let hmmLogProbs = Array(HMM_STATES).fill(-Math.log(HMM_STATES));
let HMM_TEMPLATES = [];

function initHMMTemplates() {
  HMM_TEMPLATES = [];
  // 0..11 Major
  for (let r = 0; r < 12; r++) {
    const t = Array(12).fill(0.02);
    t[r] = 1.0; t[(r + 4) % 12] = 0.8; t[(r + 7) % 12] = 0.8;
    const sum = t.reduce((a, b) => a + b, 0);
    HMM_TEMPLATES.push(t.map(v => v / sum));
  }
  // 12..23 Minor
  for (let r = 0; r < 12; r++) {
    const t = Array(12).fill(0.02);
    t[r] = 1.0; t[(r + 3) % 12] = 0.8; t[(r + 7) % 12] = 0.8;
    const sum = t.reduce((a, b) => a + b, 0);
    HMM_TEMPLATES.push(t.map(v => v / sum));
  }
  // 24 No Chord
  HMM_TEMPLATES.push(Array(12).fill(1 / 12));
}
initHMMTemplates();

function runHMM(chroma, rms) {
  if (!chroma || chroma.length < 12) return 24;
  const P_SELF = 0.96;
  const P_OTHER = (1.0 - P_SELF) / (HMM_STATES - 1);
  const logP_SELF = Math.log(P_SELF);
  const logP_OTHER = Math.log(P_OTHER);

  const chromaSum = chroma.reduce((a, b) => a + b, 0);
  const normChroma = chromaSum > 0 ? chroma.map(v => v / chromaSum) : Array(12).fill(1 / 12);

  const logEmissions = Array(HMM_STATES);
  if (rms < 0.005) {
    for (let s = 0; s < 24; s++) logEmissions[s] = -10.0;
    logEmissions[24] = 0.0;
  } else {
    for (let s = 0; s < HMM_STATES; s++) {
      const tmpl = HMM_TEMPLATES[s];
      let dot = 0.0;
      for (let i = 0; i < 12; i++) dot += normChroma[i] * tmpl[i];
      logEmissions[s] = Math.log(Math.max(1e-6, dot));
    }
  }

  const newLogProbs = Array(HMM_STATES);
  for (let j = 0; j < HMM_STATES; j++) {
    let maxTrans = -Infinity;
    for (let i = 0; i < HMM_STATES; i++) {
      const trans = (i === j) ? logP_SELF : logP_OTHER;
      const score = hmmLogProbs[i] + trans;
      if (score > maxTrans) maxTrans = score;
    }
    newLogProbs[j] = maxTrans + logEmissions[j];
  }

  const normMax = Math.max(...newLogProbs);
  for (let s = 0; s < HMM_STATES; s++) hmmLogProbs[s] = newLogProbs[s] - normMax;

  let bestState = 24, bestScore = -Infinity;
  for (let s = 0; s < HMM_STATES; s++) {
    if (hmmLogProbs[s] > bestScore) {
      bestScore = hmmLogProbs[s];
      bestState = s;
    }
  }
  return bestState;
}

// ---------- Audio State & Engine ----------
let audioCtx = null, analyser = null, source = null, stream = null, raf = null, buf = null;
let running = false;
let rootPc = 9;                 // default A
let scaleId = "minor_pent";
let labelMode = "name";         // "name" | "deg" | "finger"
let appMode = "practice";       // "practice" | "quiz" | "rhythm"
let quizMode = false;
let targetInterval = 0;
let score = 0, streak = 0, lock = false;
let sensitivity = 0.015;
let stabNeeded = 4;
let history = [];
let litPcs = [];
let refPitch = 440;
let ws = null;

let monitorGainNode = null;
let isMonitoringEnabled = false;
let monitorVolume = 0.7;
let nextAsioPcmTime = 0;

// Scale Scanner State
let isScanning = false;
let scanInterval = null;
let scanDuration = 12000;
let scanTimeElapsed = 0;
let scanChromaHistory = Array(12).fill(0);

// Quiz & Arpeggio State
let targetChordName = "";
let targetChordPcs = [];
let detectedPcs = [];
let currentChordPcs = [];

// Voicing Guide State
let voicingMode = false;
let currentVoicingsList = [];
let currentVoicingIdx = 0;
let currentVoicing = null;

// Pitch Trajectory State
let pitchHistory = [];

// Jam Assistant State
let isJamPlaying = false;
let jamTimer = null;
let jamProgressionKey = "pop";
let jamBpm = 90;
let jamBarIndex = 0;
let jamTargetChordPcs = [];
let jamGuideTonePcs = [];
let jamCurrentRootPc = null;
let jamStepSpec = null;

// Signature Lick Studio State
let activeLickStyle = "all";
let activeLickId = "blues_texas_turn";
let lickBpm = 84;
let isLickChallengeActive = false;
let lickChallengeStepIdx = 0;
let lickChallengeLastStepAt = 0;
let lickPreviewStepIdx = 0;
const LICK_STORAGE_KEY = "ehyo_lick_clears_v1";
let clearedLickIds = (() => {
  try {
    const raw = localStorage.getItem(LICK_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch (e) {
    return new Set();
  }
})();

// Daily 10-Min Routine & Guided Course State
const ROUTINE_STORAGE_KEY = "ehyo_routine_progress_v1";
let routineDrawerOpen = false;
let activeRoutineCourseId = "daily_10m";
let activeRoutineStageIdx = null;
let routineStageSolves = 0;
let routineSessionElapsedSec = 0;
let routineSessionTimerId = null;
let routineProgress = (() => {
  try {
    const raw = localStorage.getItem(ROUTINE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
})();

// Metronome State
let isMetroPlaying = false;
let metroTimer = null;
let metroBpm = 100;
let metroBeatCount = 0;
let metroBarCount = 0;
let isAutoSpeedUp = true;

// Rhythm Game & Smart Fingering State
const FINGER_BADGES = ["⓪", "①", "②", "③", "④"];
const FINGER_COLORS = ["#94a3b8", "#38bdf8", "#22c55e", "#f59e0b", "#ec4899"];
let rhythmBoxId = "box1";       // "open" | "box1" | "box2" | "box3" | "high" | "full"
let rhythmDrillId = "run";      // "run" | "seq" | "chord" | "random"
let rhythmMeterId = "4_4";      // "4_4" | "3_4" | "6_8" | "12_8" | "2_4" | "5_4" | "7_8"
let rhythmSubdivId = "quarter"; // "quarter" | "eighth" | "triplet" | "sixteenth" | "shuffle" | ...
let rhythmBpm = 90;
let rhythmNoteCount = 24;
let rhythmLatencyMs = 45;
let isRhythmPlaying = false;
let rhythmRaf = null;
let rhythmStartTime = 0;
let rhythmChart = [];
let rhythmScore = 0;
let rhythmCombo = 0;
let rhythmMaxCombo = 0;
let rhythmCounts = { perfect: 0, great: 0, good: 0, miss: 0 };
let rhythmOffsets = [];
let rhythmParticles = [];
let rhythmScheduledClickBeat = -4;
let rhythmTotalBeats = 0;
let rhythmLastHitTime = 0;
let rhythmLastHitMidi = -1;
let rhythmCurrentTarget = null;
let rhythmNextTarget = null;

function getFretBoxRange(boxId) {
  switch (boxId) {
    case "open": return [0, 4];
    case "box1": return [5, 8];
    case "box2": return [7, 10];
    case "box3": return [9, 12];
    case "high": return [12, 16];
    case "oct": return [17, 24];
    case "diag": return [2, 19];
    case "full": return [0, 24];
    default: return [5, 8];
  }
}

function isFretInPracticeBox(sIdx, fret, boxId) {
  if (!boxId || boxId === "all" || boxId === "full") return fret >= 0 && fret <= 24;
  if (boxId === "diag") {
    const lowStrMidi = strings[strings.length - 1] || 40;
    const r6 = ((rootPc - pc(lowStrMidi)) + 12) % 12;
    const baseLo = (r6 >= 3 && r6 <= 9) ? Math.max(1, r6 - 2) : 3;
    if (sIdx >= 4) return fret >= baseLo && fret <= Math.min(24, baseLo + 3);
    if (sIdx >= 2) return fret >= baseLo + 2 && fret <= Math.min(24, baseLo + 5);
    return fret >= baseLo + 5 && fret <= Math.min(24, baseLo + 8);
  }
  const [bMin, bMax] = getFretBoxRange(boxId);
  return fret >= bMin && fret <= bMax;
}

function getRecommendedFinger(sIdx, fret, boxIdOverride = null) {
  if (fret <= 0) return 0; // Open string

  // 1. If in Chord mode with an active CAGED voicing, use the exact chord voicing finger
  if (guideMode === "chord" && voicingMode && currentVoicing && currentInstrument !== "bass") {
    if (currentVoicing.frets[sIdx] === fret && currentVoicing.fingers && currentVoicing.fingers[sIdx] !== null) {
      return currentVoicing.fingers[sIdx];
    }
  }

  // 2. Determine the active 4-fret hand box window
  let minF = 1, maxF = 4;
  const effectiveBox = boxIdOverride || (appMode === "rhythm" ? rhythmBoxId : (practiceBoxId === "all" ? "full" : practiceBoxId));
  if (effectiveBox && effectiveBox !== "full") {
    const [bMin, bMax] = getFretBoxRange(effectiveBox);
    if (fret >= Math.max(1, bMin) && fret <= bMax) {
      minF = Math.max(1, bMin);
      maxF = bMax;
    } else if (fret <= 4) { minF = 1; maxF = 4; }
    else if (fret <= 8) { minF = 5; maxF = 8; }
    else if (fret <= 12) { minF = 9; maxF = 12; }
    else { minF = 12; maxF = 15; }
  } else {
    if (fret <= 4) { minF = 1; maxF = 4; }
    else if (fret <= 8) { minF = 5; maxF = 8; }
    else if (fret <= 12) { minF = 9; maxF = 12; }
    else { minF = 12; maxF = 15; }
  }

  // 3. Inspect active scale/chord notes on this string inside [minF, maxF] for ergonomic 2-note / 3NPS rules
  const openMidi = strings[sIdx] || 40;
  const isChordMode = (guideMode === "chord");
  const chordPcs = isChordMode ? getChordPcs(rootPc, chordTypeVal) : [];
  const activeFrets = [];
  for (let f = minF; f <= maxF; f++) {
    const m = openMidi + f;
    const ok = isChordMode ? chordPcs.includes(pc(m)) : inScale(m);
    if (ok) activeFrets.push(f);
  }

  if (activeFrets.includes(fret)) {
    if (activeFrets.length === 2) {
      const [f1, f2] = activeFrets;
      const f1Finger = (f1 > minF && (f2 - f1) <= 2) ? 2 : 1;
      if (fret === f1) return f1Finger;
      const span = f2 - f1;
      return Math.max(2, Math.min(4, f1Finger + span));
    } else if (activeFrets.length === 3) {
      const [f1, f2, f3] = activeFrets;
      if (fret === f1) return 1;
      if (fret === f3) return 4;
      if (fret === f2) {
        return (f2 - f1 <= 1 || f3 - f1 >= 4) ? 2 : 3;
      }
    }
  }

  // 4. Standard 1-Finger-Per-Fret fallback relative to minF
  return Math.max(1, Math.min(4, fret - minF + 1));
}

function ensureAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function updateMonitoring() {
  if (monitorGainNode && audioCtx) {
    monitorGainNode.gain.setValueAtTime(isMonitoringEnabled ? monitorVolume : 0, audioCtx.currentTime);
  }
  sendMonitoringState();
}

function sendMonitoringState() {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify({
        type: "set_monitoring",
        enabled: isMonitoringEnabled,
        volume: monitorVolume
      }));
    } catch (e) { }
  }
}

function sendRefPitch() {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: "set_ref_pitch", value: refPitch }));
  }
}

let currentAsioSampleRate = 44100;

function playAsioPcmChunk(pcmData, sampleRate = (currentAsioSampleRate || 44100)) {
  if (!pcmData || pcmData.length === 0) return;
  const needMonitor = isMonitoringEnabled && (!vstAmpState || vstAmpState.mode === "off");
  const needRec = isRecording && !!recDestNode;
  if (!needMonitor && !needRec) return;
  ensureAudioCtx();

  if (needMonitor && !monitorGainNode && audioCtx) {
    monitorGainNode = audioCtx.createGain();
    monitorGainNode.gain.setValueAtTime(monitorVolume, audioCtx.currentTime);
    monitorGainNode.connect(audioCtx.destination);
  }

  const effectiveSr = sampleRate > 0 ? sampleRate : 44100;
  const buffer = audioCtx.createBuffer(1, pcmData.length, effectiveSr);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < pcmData.length; i++) {
    channelData[i] = pcmData[i];
  }

  const sourceNode = audioCtx.createBufferSource();
  sourceNode.buffer = buffer;

  // Resource Cleanup on Completion
  sourceNode.onended = () => {
    try { sourceNode.disconnect(); } catch (e) { }
  };

  if (needMonitor && monitorGainNode) {
    sourceNode.connect(monitorGainNode);
  }
  if (needRec && recDestNode) {
    try { sourceNode.connect(recDestNode); } catch (e) { }
  }

  const now = audioCtx.currentTime;
  const MAX_PCM_LATENCY = 0.050; // Maximum allowed queue latency
  if (nextAsioPcmTime < now || (nextAsioPcmTime - now) > MAX_PCM_LATENCY) {
    nextAsioPcmTime = now + 0.005;
  }
  sourceNode.start(nextAsioPcmTime);
  nextAsioPcmTime += buffer.duration;
}

async function setAudioOutputDevice(deviceId) {
  ensureAudioCtx();
  if (typeof audioCtx.setSinkId === "function") {
    try {
      await audioCtx.setSinkId(deviceId);
      console.log("Audio output device set to:", deviceId);
    } catch (e) {
      console.warn("Failed to set audio output device:", e);
    }
  }
}

async function listOutputDevices() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const outputs = devices.filter(d => d.kind === "audiooutput");
    const sel = $("outputDeviceSel");
    if (!sel) return;
    const curVal = sel.value;
    sel.innerHTML = "";

    const defOpt = document.createElement("option");
    defOpt.value = "";
    defOpt.textContent = t("optDefaultOutput");
    sel.appendChild(defOpt);

    outputs.forEach((d, i) => {
      const opt = document.createElement("option");
      opt.value = d.deviceId;
      opt.textContent = d.label || (`Output ${i + 1}`);
      sel.appendChild(opt);
    });

    if (curVal && Array.from(sel.options).some(o => o.value === curVal)) {
      sel.value = curVal;
    }
  } catch (e) {
    console.warn("Error listing output devices:", e);
  }
}

async function getStream(id) {
  let cleanId = id;
  if (cleanId && cleanId.startsWith("mic_dev_")) {
    cleanId = cleanId.slice("mic_dev_".length);
  }
  const isSpecificId = cleanId && cleanId !== "mic_default" && cleanId !== "asio_ws" && !cleanId.startsWith("asio_dev_");
  return navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false, noiseSuppression: false, autoGainControl: false,
      ...(isSpecificId ? { deviceId: { exact: cleanId } } : {})
    }
  });
}

let currentAsioDevices = [];
let currentAsioDeviceId = null;
let asioBridgeAvailable = false;
let asioAutoDetectTimer = null;
let asioPopoverOpen = false;
let asioInstallExpanded = null;
let currentAsioBadgeState = "warn";

function getWebMicDefaultLabel() {
  if (LANG === "ko") return "브라우저 기본 마이크 / USB 인터페이스 (무설치)";
  if (LANG === "ja") return "ブラウザ標準マイク / USBインターフェース (インストール不要)";
  return "Browser Default Mic / USB Interface (No Install)";
}

async function rebuildDeviceDropdown() {
  const sel = $("deviceSel");
  if (!sel) return;

  const prevValue = sel.value;
  sel.innerHTML = "";

  // 1. ASIO & Audio Interfaces (Local Bridge)
  if (currentAsioDevices && currentAsioDevices.length > 0) {
    const asioGroup = document.createElement("optgroup");
    asioGroup.label = t("optAsioDeviceGroup");

    currentAsioDevices.forEach(d => {
      const o = document.createElement("option");
      o.value = "asio_dev_" + d.id;
      o.textContent = `${d.name} [${d.api}]`;
      asioGroup.appendChild(o);
    });
    sel.appendChild(asioGroup);
  } else {
    const asioOpt = document.createElement("option");
    asioOpt.value = "asio_ws";
    asioOpt.textContent = t("optAsioWebsocket");
    sel.appendChild(asioOpt);
  }

  // 2. Web Audio Direct Microphones (Browser - Always Available Without Install)
  const micGroup = document.createElement("optgroup");
  micGroup.label = t("optMicDeviceGroup");

  const defaultMicOpt = document.createElement("option");
  defaultMicOpt.value = "mic_default";
  defaultMicOpt.textContent = getWebMicDefaultLabel();
  micGroup.appendChild(defaultMicOpt);
  sel.appendChild(micGroup);

  if (currentAsioDeviceId !== null && currentAsioDeviceId !== undefined && (!prevValue || prevValue === "asio_ws" || prevValue.startsWith("asio_dev_"))) {
    sel.value = "asio_dev_" + currentAsioDeviceId;
  } else if (prevValue && Array.from(sel.options).some(o => o.value === prevValue)) {
    sel.value = prevValue;
  } else if (sel.options.length > 0) {
    sel.value = sel.options[0].value;
  }
  sel.disabled = false;

  let micDevices = [];
  if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
    try {
      const d = await Promise.race([
        navigator.mediaDevices.enumerateDevices(),
        new Promise(r => setTimeout(() => r([]), 500))
      ]);
      micDevices = (d || []).filter(x => x.kind === "audioinput");
    } catch (e) { }
  }

  micDevices.forEach((x, i) => {
    if (!x.deviceId || x.deviceId === "default") return;
    const o = document.createElement("option");
    o.value = "mic_dev_" + x.deviceId;
    o.textContent = x.label || ("Microphone " + (i + 1));
    micGroup.appendChild(o);
  });

  if (prevValue && Array.from(sel.options).some(o => o.value === prevValue)) {
    sel.value = prevValue;
  }
}

function updateAsioStatusBadge(state = currentAsioBadgeState) {
  currentAsioBadgeState = state;
  const pill = $("asioStatusBadge");
  const txt = $("asioStatusTxt");
  if (!pill || !txt) return;

  pill.classList.remove("is-ok", "is-warn", "is-web");
  if (state === "ok") {
    pill.classList.add("is-ok");
    txt.textContent = t("asioBadgeOk");
  } else if (state === "web") {
    pill.classList.add("is-web");
    txt.textContent = t("asioBadgeWeb");
  } else {
    pill.classList.add("is-warn");
    txt.textContent = t("asioBadgeWarn");
  }
}

function refreshAsioDiagnosticView(bridgeOk) {
  const pop = $("asioSmartPopover");
  if (!pop) return;
  const card = pop.querySelector(".asio-smart-popover-card");
  const diagBadge = $("asioDiagBadge");
  const rowDriver = $("asioRowDriver");
  const valDriver = $("asioValDriver");
  const lblBridge = $("asioLblBridge");
  const valBridge = $("asioValBridge");
  const lblWeb = $("asioLblWeb");
  const valWeb = $("asioValWeb");
  const installSection = $("asioInstallSection");
  const btnWebMic = $("btnAsioUseWebMic");
  const autoFallbackWrap = $("asioAutoFallbackWrap");
  const installToggle = $("btnAsioInstallToggle");
  const installChevron = $("asioInstallChevron");

  const asioHwDevs = (currentAsioDevices || []).filter(d => d.is_asio);

  if (bridgeOk) {
    if (card) card.classList.add("is-connected");
    if (diagBadge) {
      diagBadge.className = "asio-diag-badge is-ok";
      diagBadge.textContent = t("asioDiagOk");
    }
    if (rowDriver) rowDriver.style.display = "flex";
    if (valDriver) {
      if (asioHwDevs.length > 0) {
        valDriver.className = "asio-kv-v ok";
        const tpl = t("asioDevicesFound");
        valDriver.textContent = window.StudioFeatures ? window.StudioFeatures.fmtTemplate(tpl, { n: asioHwDevs.length }) : tpl.replace("{n}", String(asioHwDevs.length));
      } else {
        valDriver.className = "asio-kv-v warn";
        valDriver.textContent = t("asioNoDriver");
      }
    }
    if (lblBridge) lblBridge.textContent = t("asioLblBridgeOk");
    if (valBridge) {
      valBridge.className = "asio-kv-v ok";
      valBridge.textContent = t("asioValBridgeOk");
    }
    if (lblWeb) lblWeb.textContent = t("asioLblWebOk");
    if (valWeb) {
      valWeb.className = "asio-kv-v info";
      valWeb.textContent = t("asioValWebOk");
    }
    if (btnWebMic) btnWebMic.textContent = t("asioBtnSwitchWeb");

    const showInstall = asioInstallExpanded !== null ? asioInstallExpanded : (asioHwDevs.length === 0);
    if (installSection) installSection.style.display = showInstall ? "block" : "none";
    if (autoFallbackWrap) autoFallbackWrap.style.display = showInstall ? "inline-flex" : "none";
    if (installToggle) {
      installToggle.style.display = "flex";
      installToggle.setAttribute("aria-expanded", showInstall ? "true" : "false");
    }
    if (installChevron) installChevron.textContent = showInstall ? "▴" : "▾";
  } else {
    if (card) card.classList.remove("is-connected");
    if (diagBadge) {
      diagBadge.className = "asio-diag-badge is-missing";
      diagBadge.textContent = t("asioDiagMissing");
    }
    if (rowDriver) rowDriver.style.display = "none";
    if (lblBridge) lblBridge.textContent = t("asioLblBridgeMiss");
    if (valBridge) {
      valBridge.className = "asio-kv-v warn";
      valBridge.textContent = t("asioValBridgeMiss");
    }
    if (lblWeb) lblWeb.textContent = t("asioLblWebMiss");
    if (valWeb) {
      valWeb.className = "asio-kv-v info";
      valWeb.textContent = t("asioValWebMiss");
    }
    if (btnWebMic) btnWebMic.textContent = t("asioBtnStartWeb");
    if (installSection) installSection.style.display = "block";
    if (autoFallbackWrap) autoFallbackWrap.style.display = "inline-flex";
    if (installToggle) installToggle.style.display = "none";
  }
}

function probeAsioBridgeSilent(timeoutMs = 700) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    asioBridgeAvailable = true;
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    let settled = false;
    let testWs = null;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      asioBridgeAvailable = ok;
      if (testWs && testWs.readyState <= WebSocket.OPEN) {
        try { testWs.close(); } catch (e) { }
      }
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    try {
      testWs = new WebSocket("ws://127.0.0.1:8765");
      testWs.onopen = () => {
        setTimeout(() => {
          clearTimeout(timer);
          finish(true);
        }, 120);
      };
      testWs.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data);
          if (data.type === "asio_device_list") {
            currentAsioDevices = data.devices || [];
            currentAsioDeviceId = data.current_device_id;
            rebuildDeviceDropdown();
            clearTimeout(timer);
            finish(true);
          }
        } catch (e) { }
      };
      testWs.onerror = () => {
        clearTimeout(timer);
        finish(false);
      };
    } catch (e) {
      clearTimeout(timer);
      finish(false);
    }
  });
}

function positionAsioSmartPopover() {
  const pop = $("asioSmartPopover");
  const arrow = $("asioPopoverArrow");
  const sel = $("asioFieldWrap") || $("deviceSel");
  if (!pop || pop.style.display === "none" || !sel) return;

  const r = sel.getBoundingClientRect();
  const popW = Math.min(410, window.innerWidth - 24);
  pop.style.width = `${popW}px`;
  const selCenterX = r.left + r.width / 2;
  const wrapEl = document.querySelector(".wrap");
  const minLeft = wrapEl ? Math.max(12, Math.round(wrapEl.getBoundingClientRect().left)) : 12;
  const maxLeft = wrapEl
    ? Math.min(window.innerWidth - popW - 12, Math.round(wrapEl.getBoundingClientRect().right - popW))
    : window.innerWidth - popW - 12;
  const left = Math.max(minLeft, Math.min(maxLeft, selCenterX - popW * 0.62));
  const top = Math.round(r.bottom + 10);

  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${top}px`;
  if (arrow) {
    const arrowLeft = Math.max(18, Math.min(popW - 32, selCenterX - left - 7));
    arrow.style.left = `${Math.round(arrowLeft)}px`;
  }
}

const VERIFIED_EXTERNAL_LINKS = Object.freeze({
  btnDownloadAsioBridge: "https://github.com/ManofKimchi08/guitar-scale-tuner/releases/latest",
  btnOpenAsio4All: "https://asio4all.org/"
});

function guardVerifiedExternalLinks() {
  Object.entries(VERIFIED_EXTERNAL_LINKS).forEach(([id, expectedUrl]) => {
    const el = $(id);
    if (!el) return;
    el.setAttribute("href", expectedUrl);
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener noreferrer nofollow");
    el.setAttribute("referrerpolicy", "no-referrer");
    if (!el.dataset.linkGuarded) {
      el.dataset.linkGuarded = "1";
      el.addEventListener("click", (e) => {
        if (el.getAttribute("href") !== expectedUrl) {
          e.preventDefault();
          e.stopImmediatePropagation();
          el.setAttribute("href", expectedUrl);
          if ($("err")) {
            $("err").textContent = "보안 경고: 검증되지 않은 외부 링크 변경이 차단되었습니다.";
          }
        }
      }, true);
    }
  });
}

function openAsioSmartPopover() {
  const pop = $("asioSmartPopover");
  const sel = $("deviceSel");
  if (!pop) return;
  if (typeof closeVstAmpPopover === "function") closeVstAmpPopover();

  guardVerifiedExternalLinks();
  asioPopoverOpen = true;
  asioInstallExpanded = null;
  if ($("btnAsioRescan")) $("btnAsioRescan").textContent = t("asioBtnRescan");
  pop.style.display = "block";
  if (sel) sel.classList.add("asio-alert-ring");
  refreshAsioDiagnosticView(asioBridgeAvailable);
  requestAnimationFrame(positionAsioSmartPopover);

  if (asioAutoDetectTimer) clearInterval(asioAutoDetectTimer);
  asioAutoDetectTimer = setInterval(async () => {
    if (!asioPopoverOpen) return;
    const wasAvail = asioBridgeAvailable;
    const ok = await probeAsioBridgeSilent(600);
    refreshAsioDiagnosticView(ok);
    if (ok) {
      updateAsioStatusBadge("ok");
      if (!wasAvail && running) {
        try { await connect($("deviceSel") ? $("deviceSel").value : "asio_ws"); } catch (e) { }
      }
    }
  }, 2200);
}

function closeAsioSmartPopover() {
  const pop = $("asioSmartPopover");
  const sel = $("deviceSel");
  asioPopoverOpen = false;
  if (pop) pop.style.display = "none";
  if (sel) sel.classList.remove("asio-alert-ring");
  if (asioAutoDetectTimer) {
    clearInterval(asioAutoDetectTimer);
    asioAutoDetectTimer = null;
  }
}

function toggleAsioSmartPopover() {
  if (asioPopoverOpen) {
    closeAsioSmartPopover();
    return;
  }
  openAsioSmartPopover();
  probeAsioBridgeSilent(650).then(ok => {
    refreshAsioDiagnosticView(ok);
    const selVal = $("deviceSel") ? $("deviceSel").value : "";
    if (ok) updateAsioStatusBadge("ok");
    else if (selVal.startsWith("mic_")) updateAsioStatusBadge("web");
    else updateAsioStatusBadge("warn");
  });
}

async function switchToBrowserMicAndStart(shouldStart = true) {
  const sel = $("deviceSel");
  if (sel) {
    if (!Array.from(sel.options).some(o => o.value === "mic_default")) {
      await rebuildDeviceDropdown();
    }
    const firstMic = Array.from(sel.options).find(o => o.value === "mic_default" || o.value.startsWith("mic_dev_"));
    if (firstMic) sel.value = firstMic.value;
  }
  updateAsioStatusBadge("web");
  closeAsioSmartPopover();
  if ($("err")) $("err").textContent = "";

  if (shouldStart) {
    if (running) {
      try { await connect($("deviceSel").value); } catch (e) { if ($("err")) $("err").textContent = e.message; }
    } else {
      await start();
    }
  }
}

async function listDevices() {
  await rebuildDeviceDropdown();
}

// ---------- Guitar Rig 7 / AmpliTube 5 VST3 & External Coexistence Rack ----------
let vstPopoverOpen = false;
let vstCtrlWs = null;
const vstPendingCmds = [];
const vstAmpState = {
  connected: false,
  pedalboard_available: true,
  mode: "off", // "off" | "vst3" | "external"
  bypass: false,
  loading: false,
  editor_open: false,
  error: "",
  active_plugin: null,
  plugins: [],
  snapshots: {},
  hw: {
    input_channel: 0,
    block_size: 128,
    rec_source: "both",
    max_in_channels: 2,
    max_out_channels: 2
  },
  meter: {
    in_db: -60.0,
    out_db: -60.0,
    clip: false
  }
};

function _ensureLedSegs(containerEl) {
  if (!containerEl) return [];
  if (containerEl.children.length === 7) return Array.from(containerEl.children);
  const segs = [];
  for (let i = 0; i < 7; i++) {
    const d = document.createElement("span");
    d.className = "vst-led-seg";
    segs.push(d);
  }
  containerEl.replaceChildren(...segs);
  return segs;
}

function _paintLedMeter(containerEl, dbVal, clipFlag) {
  const segs = _ensureLedSegs(containerEl);
  const thresholds = [-54, -42, -30, -20, -12, -5, -1.5];
  segs.forEach((seg, idx) => {
    seg.className = "vst-led-seg";
    if (dbVal >= thresholds[idx] || (idx === 6 && clipFlag)) {
      if (idx === 6 && (clipFlag || dbVal >= -1.5)) seg.classList.add("on-red");
      else if (idx >= 4) seg.classList.add("on-amber");
      else seg.classList.add("on-green");
    }
  });
}

function updateVstMetersUI() {
  const inDb = Number(vstAmpState.meter.in_db ?? -60);
  const outDb = Number(vstAmpState.meter.out_db ?? -60);
  const clipped = !!vstAmpState.meter.clip;
  _paintLedMeter($("vstInMeterSegs"), inDb, false);
  _paintLedMeter($("vstOutMeterSegs"), outDb, clipped);
  if ($("vstInDbTxt")) $("vstInDbTxt").textContent = `${Math.round(inDb)} dB`;
  if ($("vstOutDbTxt")) $("vstOutDbTxt").textContent = `${Math.round(outDb)} dB`;
}

function renderVstAmpUI() {
  const topBtn = $("vstAmpTopBtn");
  const topTxt = $("vstAmpTopTxt");
  const popLed = $("vstPopLed");
  const subBadge = $("vstPopSampleBadge");
  const offlineNote = $("vstOfflineNote");
  const extBox = $("vstExternalBox");
  const errBox = $("vstInlineErr");
  const listEl = $("vstPluginList");
  const branch2El = $("vstBranch2Val");

  const mode = vstAmpState.mode || "off";
  const active = vstAmpState.active_plugin;
  const connected = !!(vstAmpState.connected || (ws && ws.readyState === WebSocket.OPEN));

  if (topBtn && topTxt) {
    topBtn.classList.remove("is-off", "is-webamp", "is-vst3", "is-external", "is-bypass");
    if (mode === "webamp") {
      topBtn.classList.add("is-webamp");
      const pr = (window.StudioFeatures && window.StudioFeatures.webAmp) ? window.StudioFeatures.webAmp.preset.toUpperCase() : "OD";
      topTxt.textContent = `${t("ampTopWeb")} · ${pr}`;
    } else if (mode === "vst3") {
      topBtn.classList.add("is-vst3");
      if (vstAmpState.bypass) topBtn.classList.add("is-bypass");
      const pName = active && active.name ? active.name : t("ampTopVst");
      topTxt.textContent = vstAmpState.bypass ? `${pName} (BYP)` : pName;
    } else if (mode === "external") {
      topBtn.classList.add("is-external");
      topTxt.textContent = t("ampTopExt") + " · ON";
    } else {
      topBtn.classList.add("is-off");
      topTxt.textContent = t("ampTopOff");
    }
  }

  if (popLed) {
    popLed.className = "vst-pop-led" + (mode === "webamp" ? " is-webamp" : (mode === "vst3" ? " is-vst3" : (mode === "external" ? " is-external" : "")));
  }
  if (subBadge) {
    const khz = Math.round((currentAsioSampleRate || 48000) / 100) / 10;
    const bs = (vstAmpState.hw && vstAmpState.hw.block_size) ? vstAmpState.hw.block_size : 128;
    subBadge.textContent = `${khz}kHz · ${bs}`;
  }

  document.querySelectorAll(".vst-mode-btn[data-vst-mode]").forEach(btn => {
    btn.classList.toggle("is-active", btn.getAttribute("data-vst-mode") === mode);
  });

  const webAmpPanel = $("webAmpPanel");
  const vstRackBody = $("vstRackBody");
  if (webAmpPanel) webAmpPanel.style.display = (mode === "webamp") ? "flex" : "none";
  if (vstRackBody) vstRackBody.style.display = (mode === "webamp") ? "none" : "flex";
  if (offlineNote) offlineNote.style.display = (connected || mode === "webamp") ? "none" : "block";
  if (extBox) extBox.style.display = (mode === "external") ? "block" : "none";

  if (mode === "webamp" && window.StudioFeatures && window.StudioFeatures.webAmp) {
    const wa = window.StudioFeatures.webAmp;
    document.querySelectorAll(".webamp-preset-btn[data-wamp-preset]").forEach(b => {
      b.classList.toggle("is-active", b.getAttribute("data-wamp-preset") === wa.preset);
    });
    if ($("webAmpDrive")) $("webAmpDrive").value = String(wa.drive);
    if ($("webAmpDriveVal")) $("webAmpDriveVal").textContent = `${wa.drive}%`;
    if ($("webAmpTone")) $("webAmpTone").value = String(wa.tone);
    if ($("webAmpToneVal")) $("webAmpToneVal").textContent = `${wa.tone}%`;
    if ($("webAmpReverb")) $("webAmpReverb").value = String(wa.reverb);
    if ($("webAmpReverbVal")) $("webAmpReverbVal").textContent = `${wa.reverb}%`;
    if ($("webAmpLevel")) $("webAmpLevel").value = String(wa.level);
    if ($("webAmpLevelVal")) $("webAmpLevelVal").textContent = `${wa.level}%`;
    wa.startMeterLoop((m) => {
      vstAmpState.meter = m;
      if (vstPopoverOpen) updateVstMetersUI();
    });
  } else if (window.StudioFeatures && window.StudioFeatures.webAmp) {
    window.StudioFeatures.webAmp.stopMeterLoop();
  }

  if (errBox) {
    if (vstAmpState.error) {
      errBox.style.display = "block";
      errBox.textContent = vstAmpState.error;
    } else {
      errBox.style.display = "none";
      errBox.textContent = "";
    }
  }

  if (branch2El) {
    if (mode === "webamp") {
      const pr = (window.StudioFeatures && window.StudioFeatures.webAmp) ? window.StudioFeatures.webAmp.preset.toUpperCase() : "OD";
      branch2El.textContent = `Web Amp (${pr}) → Output`;
    } else if (mode === "external") {
      branch2El.textContent = t("ampModeExt");
    } else if (mode === "vst3" && active) {
      branch2El.textContent = vstAmpState.bypass
        ? `${active.name} (${t("ampBypassOn")})`
        : `${active.name} → ASIO Out`;
    } else if (mode === "vst3") {
      branch2El.textContent = "ASIO Direct (No Plugin)";
    } else {
      branch2El.textContent = "Off / Tuner Direct";
    }
  }

  if (listEl) {
    const plugins = Array.isArray(vstAmpState.plugins) ? vstAmpState.plugins : [];
    if (plugins.length === 0) {
      const empty = document.createElement("div");
      empty.className = "vst-empty-note";
      empty.textContent = t("ampNoPlugins");
      listEl.replaceChildren(empty);
    } else {
      const cards = plugins.map(plg => {
        const isActive = !!(active && (active.path === plg.path || active.name === plg.name));
        const card = document.createElement("div");
        card.className = "vst-plugin-card" + (isActive ? " is-loaded" : "");

        const topRow = document.createElement("div");
        topRow.className = "vst-plugin-top";

        const meta = document.createElement("div");
        meta.className = "vst-plugin-meta";
        const nm = document.createElement("div");
        nm.className = "vst-plugin-name";
        nm.textContent = plg.name || "VST3 Plugin";
        const vnd = document.createElement("div");
        vnd.className = "vst-plugin-vendor";
        vnd.textContent = plg.vendor || "VST3";
        meta.appendChild(nm);
        meta.appendChild(vnd);

        const badge = document.createElement("span");
        badge.className = "vst-plugin-badge";
        if (vstAmpState.loading && isActive) badge.textContent = t("ampLoadingPlugin");
        else if (isActive) badge.textContent = vstAmpState.bypass ? t("ampBypassOn") : t("ampLoadedPlugin");
        else badge.textContent = "VST3";

        topRow.appendChild(meta);
        topRow.appendChild(badge);
        card.appendChild(topRow);

        const actRow = document.createElement("div");
        actRow.className = "vst-plugin-actions";

        if (isActive) {
          const bypBtn = document.createElement("button");
          bypBtn.type = "button";
          bypBtn.className = "vst-act-btn" + (vstAmpState.bypass ? " is-bypass-on" : "");
          bypBtn.textContent = vstAmpState.bypass ? t("ampBypassOn") : t("ampBypass");
          bypBtn.addEventListener("click", () => {
            sendVstWsCommand({ type: "vst_set_bypass", enabled: !vstAmpState.bypass });
          });

          const guiBtn = document.createElement("button");
          guiBtn.type = "button";
          guiBtn.className = "vst-act-btn is-primary";
          guiBtn.textContent = vstAmpState.editor_open ? t("ampCloseGui") : `${t("ampOpenGui")} ↗`;
          guiBtn.addEventListener("click", () => {
            sendVstWsCommand({ type: vstAmpState.editor_open ? "vst_close_editor" : "vst_open_editor" });
          });

          actRow.appendChild(bypBtn);
          actRow.appendChild(guiBtn);
        } else {
          const loadBtn = document.createElement("button");
          loadBtn.type = "button";
          loadBtn.className = "vst-act-btn" + (plg.is_amp ? " is-primary" : "");
          loadBtn.textContent = vstAmpState.loading ? t("ampLoadingPlugin") : t("ampLoadPlugin");
          loadBtn.disabled = !!vstAmpState.loading;
          loadBtn.addEventListener("click", () => {
            sendVstWsCommand({ type: "vst_load_plugin", path: plg.path });
          });
          actRow.appendChild(loadBtn);
        }

        card.appendChild(actRow);
        return card;
      });
      listEl.replaceChildren(...cards);
    }
  }

  // Tone Snapshots
  document.querySelectorAll(".vst-snap-btn[data-snap-slot]").forEach(btn => {
    const slot = btn.getAttribute("data-snap-slot");
    const snap = vstAmpState.snapshots ? vstAmpState.snapshots[slot] : null;
    const saved = !!(snap && snap.saved);
    btn.classList.toggle("is-saved", saved);
    btn.title = saved ? `${snap.plugin_name} (${t("ampSnapshotsLbl")})` : t("ampSnapEmpty");
  });

  // Hardware selectors
  const inSel = $("vstInChSel");
  if (inSel && vstAmpState.hw) {
    const maxCh = Math.max(2, Math.min(16, Number(vstAmpState.hw.max_in_channels || 2)));
    if (inSel.options.length !== maxCh) {
      const opts = [];
      for (let i = 0; i < maxCh; i++) {
        const o = document.createElement("option");
        o.value = String(i);
        o.textContent = i === 1 ? "In 2 (Hi-Z)" : `In ${i + 1}`;
        opts.push(o);
      }
      inSel.replaceChildren(...opts);
    }
    inSel.value = String(vstAmpState.hw.input_channel ?? 0);
  }
  if ($("vstBufferSel") && vstAmpState.hw) {
    $("vstBufferSel").value = String(vstAmpState.hw.block_size ?? 128);
  }
  if ($("vstRecSrcSel") && vstAmpState.hw) {
    $("vstRecSrcSel").value = String(vstAmpState.hw.rec_source ?? "both");
  }

  updateVstMetersUI();
}

function handleIncomingVstData(data) {
  if (!data || typeof data !== "object") return false;
  if (data.type === "vst_state") {
    vstAmpState.connected = true;
    vstAmpState.pedalboard_available = data.pedalboard_available !== false;
    if (vstAmpState.mode !== "webamp") {
      vstAmpState.mode = data.amp_mode || "off";
    }
    vstAmpState.bypass = !!data.bypass;
    vstAmpState.loading = !!data.loading;
    vstAmpState.editor_open = !!data.editor_open;
    vstAmpState.error = data.error || "";
    vstAmpState.active_plugin = data.active_plugin || null;
    vstAmpState.plugins = Array.isArray(data.plugins) ? data.plugins : [];
    vstAmpState.snapshots = data.snapshots || {};
    if (data.hw) vstAmpState.hw = { ...vstAmpState.hw, ...data.hw };
    renderVstAmpUI();
    return true;
  }
  if (data.amp_meter) {
    vstAmpState.connected = true;
    vstAmpState.meter = {
      in_db: Number(data.amp_meter.in_db ?? -60),
      out_db: Number(data.amp_meter.out_db ?? -60),
      clip: !!data.amp_meter.clip
    };
    if (vstPopoverOpen) updateVstMetersUI();
  }
  return false;
}

function _flushVstPendingCmds(sock) {
  if (!sock || sock.readyState !== WebSocket.OPEN) return;
  while (vstPendingCmds.length > 0) {
    const cmd = vstPendingCmds.shift();
    try { sock.send(JSON.stringify(cmd)); } catch (e) { break; }
  }
}

function ensureVstControlSocket(silentProbe = false) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    vstAmpState.connected = true;
    _flushVstPendingCmds(ws);
    return ws;
  }
  if (vstCtrlWs && (vstCtrlWs.readyState === WebSocket.OPEN || vstCtrlWs.readyState === WebSocket.CONNECTING)) {
    return vstCtrlWs;
  }
  try {
    const sock = new WebSocket("ws://127.0.0.1:8765");
    vstCtrlWs = sock;
    sock.onopen = () => {
      vstAmpState.connected = true;
      _flushVstPendingCmds(sock);
      try { sock.send(JSON.stringify({ type: "vst_get_state" })); } catch (e) { }
    };
    sock.onmessage = (ev) => {
      try {
        const d = JSON.parse(ev.data);
        if (d.type === "asio_device_list") {
          currentAsioDevices = d.devices || [];
          currentAsioDeviceId = d.current_device_id;
          if (d.sample_rate) currentAsioSampleRate = d.sample_rate;
          rebuildDeviceDropdown();
        } else {
          handleIncomingVstData(d);
        }
      } catch (e) { }
    };
    sock.onclose = () => {
      if (vstCtrlWs === sock) vstCtrlWs = null;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        vstAmpState.connected = false;
        if (!silentProbe) renderVstAmpUI();
      }
    };
    sock.onerror = () => {
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        vstAmpState.connected = false;
      }
    };
    return sock;
  } catch (e) {
    return null;
  }
}

function sendVstWsCommand(payloadObj) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try { ws.send(JSON.stringify(payloadObj)); return true; } catch (e) { }
  }
  const sock = ensureVstControlSocket(false);
  if (sock && sock.readyState === WebSocket.OPEN) {
    try { sock.send(JSON.stringify(payloadObj)); return true; } catch (e) { }
  }
  vstPendingCmds.push(payloadObj);
  return false;
}

function positionVstAmpPopover() {
  const pop = $("vstAmpPopover");
  const arrow = $("vstPopoverArrow");
  const btn = $("vstAmpTopBtn");
  if (!pop || pop.style.display === "none" || !btn) return;

  const r = btn.getBoundingClientRect();
  const popW = Math.min(392, window.innerWidth - 24);
  pop.style.width = `${popW}px`;
  const btnCenterX = r.left + r.width / 2;
  const wrapEl = document.querySelector(".wrap");
  const minLeft = wrapEl ? Math.max(12, Math.round(wrapEl.getBoundingClientRect().left)) : 12;
  const maxLeft = wrapEl
    ? Math.min(window.innerWidth - popW - 12, Math.round(wrapEl.getBoundingClientRect().right - popW))
    : window.innerWidth - popW - 12;
  const left = Math.max(minLeft, Math.min(maxLeft, btnCenterX - popW * 0.7));
  const top = Math.round(r.bottom + 10);

  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${top}px`;
  if (arrow) {
    const arrowLeft = Math.max(18, Math.min(popW - 32, btnCenterX - left - 5));
    arrow.style.left = `${Math.round(arrowLeft)}px`;
  }
}

function openVstAmpPopover() {
  const pop = $("vstAmpPopover");
  const btn = $("vstAmpTopBtn");
  if (!pop) return;
  if (typeof closeAsioSmartPopover === "function") closeAsioSmartPopover();

  vstPopoverOpen = true;
  pop.style.display = "block";
  if (btn) btn.setAttribute("aria-expanded", "true");
  ensureVstControlSocket(false);
  sendVstWsCommand({ type: "vst_get_state" });
  renderVstAmpUI();
  requestAnimationFrame(positionVstAmpPopover);
}

function closeVstAmpPopover() {
  const pop = $("vstAmpPopover");
  const btn = $("vstAmpTopBtn");
  vstPopoverOpen = false;
  if (pop) pop.style.display = "none";
  if (btn) btn.setAttribute("aria-expanded", "false");
}

function toggleVstAmpPopover() {
  if (vstPopoverOpen) closeVstAmpPopover();
  else openVstAmpPopover();
}

function connectAsioWs() {
  ensureAudioCtx();
  if (!monitorGainNode && audioCtx) {
    monitorGainNode = audioCtx.createGain();
    monitorGainNode.gain.setValueAtTime(isMonitoringEnabled ? monitorVolume : 0, audioCtx.currentTime);
    monitorGainNode.connect(audioCtx.destination);
  }
  return new Promise((resolve, reject) => {
    if (ws) {
      try { ws.close(); } catch (e) { }
    }
    $("verdict").textContent = t("verdictAsioConnecting");
    $("verdict").className = "verdict idle";

    ws = new WebSocket("ws://127.0.0.1:8765");
    let resolved = false;

    ws.onopen = () => {
      resolved = true;
      $("verdict").textContent = t("verdictAsioConnected");
      $("verdict").className = "verdict ok";
      $("err").textContent = "";
      sendRefPitch();
      sendMonitoringState();
      try {
        ws.send(JSON.stringify({ type: "set_sensitivity", value: sensitivity }));
        if (isRecording) {
          ws.send(JSON.stringify({ type: "set_browser_recording", enabled: true }));
        }
      } catch (e) { }
      resolve();
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "asio_device_list") {
          currentAsioDevices = data.devices || [];
          currentAsioDeviceId = data.current_device_id;
          rebuildDeviceDropdown();
        }
        if (handleIncomingVstData(data)) {
          return;
        }
        if (data.type === "asio_recording_saved") {
          const asioNotice = $("asioRecNotice");
          if (asioNotice) {
            asioNotice.style.display = "flex";
            const fileTxt = $("asioRecFileTxt");
            if (fileTxt) {
              const label = (Array.isArray(data.files) && data.files.length > 1)
                ? data.files.join(" + ")
                : data.filename;
              fileTxt.textContent = `${label} (${data.duration}s)`;
            }
          }
          return;
        }
        if (data.type === "asio_stream_started") {
          $("err").textContent = "";
          $("verdict").textContent = t("verdictAsioConnected");
          $("verdict").className = "verdict ok";
          if (data.sample_rate) {
            currentAsioSampleRate = data.sample_rate;
          }
          return;
        }
        if (data.type === "asio_error") {
          $("err").textContent = data.message;
          return;
        }
        if (data.sample_rate) {
          currentAsioSampleRate = data.sample_rate;
        }
        if (data.pcm) {
          playAsioPcmChunk(data.pcm, data.sample_rate || currentAsioSampleRate);
        }
        updatePoly(data);
      } catch (e) {
        console.error("Error parsing WebSocket message:", e);
      }
    };

    ws.onerror = (error) => {
      if (!resolved) {
        resolved = true;
        reject(new Error(t("verdictAsioError")));
      } else {
        $("err").textContent = t("verdictAsioError");
        $("verdict").textContent = t("verdictIdle");
        $("verdict").className = "verdict idle";
      }
    };
  });
}

function autoCorrelate(inputBuf, sr) {
  const SIZE = inputBuf.length;
  let rms = 0;
  for (let i = 0; i < SIZE; i++) rms += inputBuf[i] * inputBuf[i];
  rms = Math.sqrt(rms / SIZE);
  if (rms < sensitivity) return { f: -1, rms };

  let r1 = 0, r2 = SIZE - 1, th = 0.2;
  for (let i = 0; i < SIZE / 2; i++) { if (Math.abs(inputBuf[i]) < th) { r1 = i; break; } }
  for (let i = 1; i < SIZE / 2; i++) { if (Math.abs(inputBuf[SIZE - i]) < th) { r2 = SIZE - i; break; } }
  const b = inputBuf.slice(r1, r2), N = b.length;
  if (N < 64) return { f: -1, rms };

  const minFreq = (currentInstrument === "bass") ? 30.0 : 65.0;
  const maxFreq = 1400.0;
  const minLag = Math.max(2, Math.floor(sr / maxFreq));
  const maxLag = Math.min(N - 2, Math.ceil(sr / minFreq));

  const c = new Float32Array(maxLag + 2);
  for (let i = 0; i <= maxLag + 1; i++) {
    let s = 0;
    const limit = N - i;
    for (let j = 0; j < limit; j++) s += b[j] * b[j + i];
    c[i] = limit > 0 ? (s / limit) * (1.0 - 0.12 * (i / maxLag)) : 0;
  }

  let d = minLag;
  while (d + 1 <= maxLag && c[d] > c[d + 1]) d++;

  let mv = -1, mp = -1;
  for (let i = d; i <= maxLag; i++) {
    if (c[i] > mv) { mv = c[i]; mp = i; }
  }

  let T = mp;
  if (T <= 0 || T < minLag || T > maxLag) return { f: -1, rms };

  const x1 = c[T - 1] || 0, x2 = c[T], x3 = c[T + 1] || 0;
  const a = (x1 + x3 - 2 * x2) / 2, bb = (x3 - x1) / 2;
  if (a) T = T - bb / (2 * a);
  const f = sr / T;

  if (f < minFreq || f > maxFreq) return { f: -1, rms };
  return { f, rms };
}

// ---------- Pitch Tracker & Canvas ----------
function updatePitchTracker(cents) {
  const now = Date.now();
  pitchHistory.push({ time: now, cents: cents });
  while (pitchHistory.length > 0 && now - pitchHistory[0].time > 5000) {
    pitchHistory.shift();
  }

  drawPitchCanvas();

  if (pitchHistory.length > 10) {
    const centsArr = pitchHistory.map(x => x.cents);
    const mean = centsArr.reduce((a, b) => a + b, 0) / centsArr.length;
    const variance = centsArr.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / centsArr.length;
    const stdDev = Math.sqrt(variance);

    const stabPct = Math.max(0, Math.min(100, Math.round(100 - stdDev * 3)));
    const stabEl = $("pitchStabilityVal");
    if (stabEl) {
      stabEl.textContent = stabPct + "%";
      if (stabPct > 80) stabEl.style.color = "var(--ok)";
      else if (stabPct > 50) stabEl.style.color = "#f59e0b";
      else stabEl.style.color = "var(--no)";
    }
  }
}

function drawPitchCanvas() {
  const canvas = $("pitchCanvas");
  if (!canvas) return;
  const drawer = $("sideDrawer");
  if (drawer && !drawer.classList.contains("open")) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;

  ctx.clearRect(0, 0, W, H);

  const centsToY = (c) => H / 2 - (c / 250) * (H / 2);

  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);

  [0, 100, 200, -100, -200].forEach(cVal => {
    const y = centsToY(cVal);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();

    ctx.fillStyle = cVal === 0 ? "#38bdf8" : (cVal > 0 ? "#f59e0b" : "#94a3b8");
    ctx.font = "10px sans-serif";
    ctx.fillText((cVal > 0 ? "+" + cVal : cVal) + "c", 6, y - 3);
  });

  ctx.setLineDash([]);
  if (pitchHistory.length < 2) return;

  const now = Date.now();
  const timeWindow = 5000;

  ctx.beginPath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#38bdf8";

  for (let i = 0; i < pitchHistory.length; i++) {
    const item = pitchHistory[i];
    const age = now - item.time;
    const x = W - (age / timeWindow) * W;
    const y = centsToY(item.cents);

    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

// ---------- Fretboard Drawing & DOM Optimization ----------
let fretboardNoteElements = [];
let fretboardGeom = null;
let hoveredFretNote = null;
let handAnchorFretSmoothed = null;
let theoryCalloutEnabled = false;
let theoryDeepExpanded = false;
try {
  const savedCallout = localStorage.getItem("ehyo_theory_callout");
  if (savedCallout !== null) theoryCalloutEnabled = savedCallout === "1";
  const savedDeep = localStorage.getItem("ehyo_theory_deep");
  if (savedDeep !== null) theoryDeepExpanded = savedDeep === "1";
} catch (e) { }
let selectedTheoryPc = null;
let lastCoachActiveTarget = null;
let lastTheoryRenderKey = "";
let currentNeckWood = "ebony";
let currentGuitarBody = "electric";
try {
  const savedBody = localStorage.getItem("ehyo_guitar_body");
  if (savedBody === "acoustic" || savedBody === "electric") currentGuitarBody = savedBody;
} catch (e) { }
let currentHandOpacity = 0.60;
try {
  const savedOp = localStorage.getItem("ehyo_hand_opacity");
  if (savedOp !== null && savedOp !== "") {
    const parsedOp = parseFloat(savedOp);
    if (Number.isFinite(parsedOp)) currentHandOpacity = Math.max(0, Math.min(1, parsedOp));
  }
} catch (e) { }
const FB_TILT_MIN = -35, FB_TILT_MAX = 78;
const FB_YAW_MIN = -80, FB_YAW_MAX = 80;
const FB_ZOOM_MIN = 0.50, FB_ZOOM_MAX = 2.50;
let fbViewMode = "studio"; // "2d" | "player" | "studio" | "deep" | "custom"
let fbTiltDeg = 38;
let fbYawDeg = 10;
let fbZoom = 1.04;
let fbPanX = 0;
let fbPanY = 0;
let isDragging3dCam = false;
let isPanningCam = false;
let wasDragged3d = false;
let dragStartX = 0, dragStartY = 0, dragStartTilt = 38, dragStartYaw = 10;
let dragStartPanX = 0, dragStartPanY = 0;

function initWebGL3DEngine() {
  if (fb3dEngine) return fb3dEngine;
  const glEl = $("fb3dGl");
  const hudEl = $("fb3dHud");
  if (!glEl || !hudEl || typeof window.Fretboard3DHandGL !== "function") return null;
  try {
    fb3dEngine = new window.Fretboard3DHandGL(glEl, hudEl, {
      frets: 24,
      numStrings: strings.length,
      guitarType: currentGuitarBody,
      tiltDeg: fbTiltDeg,
      yawDeg: fbYawDeg,
      zoom: fbZoom,
      wood: currentNeckWood,
      leftHand: isLeftHand,
      capoFret,
      hudMode: coachHudMode,
      handOpacity: currentHandOpacity,
      bindGestures: false,
    });
    const wrap = $("fretboardWrap");
    if (wrap) wrap.classList.toggle("is-webgl3d", !!(fb3dEngine && fb3dEngine.ready));
    if (fb3dEngine && fb3dEngine.ready && typeof ResizeObserver === "function" && $("fretboardStageInner")) {
      const ro = new ResizeObserver(() => {
        if (fb3dEngine && fb3dEngine.ready) drawFB();
      });
      ro.observe($("fretboardStageInner"));
    }
  } catch (e) {
    console.error("WebGL2 3D engine init error:", e);
    fb3dEngine = null;
  }
  return fb3dEngine;
}

function flashCamReadout() {
  const readout = $("fbCamReadout");
  if (!readout) return;
  readout.classList.add("is-visible");
  if (camHudFadeTimer) clearTimeout(camHudFadeTimer);
  camHudFadeTimer = setTimeout(() => {
    if (!isDragging3dCam && !isPanningCam) {
      readout.classList.remove("is-visible");
    }
  }, 1250);
}

function updateCam3dUI() {
  const zoomPct = Math.round(fbZoom * 100);
  const readout = $("fbCamReadout");
  if (readout) {
    const yawVal = Math.round(fbYawDeg);
    const yawStr = yawVal > 0 ? `+${yawVal}` : `${yawVal}`;
    readout.textContent = (Math.abs(fbTiltDeg) <= 1.5 && Math.abs(fbYawDeg) <= 1.5)
      ? `2D FLAT (0°) · ${zoomPct}%`
      : `PITCH ${Math.round(fbTiltDeg)}° · YAW ${yawStr}° · ${zoomPct}%`;
    if (isDragging3dCam || isPanningCam) {
      flashCamReadout();
    }
  }
  const zoomSlider = $("fbZoomSlider");
  if (zoomSlider) zoomSlider.value = String(zoomPct);
  const zoomValEl = $("fbZoomVal");
  if (zoomValEl) zoomValEl.textContent = `${zoomPct}%`;

  document.querySelectorAll(".v3d-preset-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-view3d") === fbViewMode);
  });
  const fb = $("fb");
  if (fb) {
    fb.classList.toggle("is-3d-orbit", Math.abs(fbTiltDeg) > 1.5 || Math.abs(fbYawDeg) > 1.5 || fbZoom !== 1);
  }
}

function setFbZoom(nextZoom, focusSvgX = null, focusSvgY = null) {
  const clamped = Math.max(FB_ZOOM_MIN, Math.min(FB_ZOOM_MAX, nextZoom));
  if (focusSvgX !== null && focusSvgY !== null && fbZoom > 0) {
    const ratio = clamped / fbZoom;
    fbPanX = (focusSvgX - 535) * (1 - ratio) + fbPanX * ratio;
    fbPanY = (focusSvgY - 200) * (1 - ratio) + fbPanY * ratio;
  }
  if (clamped <= 1.0 && Math.abs(fbPanX) + Math.abs(fbPanY) > 0) {
    fbPanX *= 0.5;
    fbPanY *= 0.5;
    if (Math.abs(fbPanX) < 1) fbPanX = 0;
    if (Math.abs(fbPanY) < 1) fbPanY = 0;
  }
  fbPanX = Math.max(-340, Math.min(340, fbPanX));
  fbPanY = Math.max(-190, Math.min(190, fbPanY));
  fbZoom = clamped;
  updateCam3dUI();
  flashCamReadout();
  drawFB();
}

function setFbViewMode(mode) {
  fbViewMode = mode;
  fbPanX = 0;
  fbPanY = 0;
  const s = isLeftHand ? -1 : 1;
  if (mode === "2d") {
    fbTiltDeg = 0;
    fbYawDeg = 0;
    fbZoom = 1.02;
  } else if (mode === "player") {
    fbTiltDeg = 28;
    fbYawDeg = 6 * s;
    fbZoom = 1.06;
  } else if (mode === "deep") {
    fbTiltDeg = 56;
    fbYawDeg = 16 * s;
    fbZoom = 1.12;
  } else {
    fbViewMode = "studio";
    fbTiltDeg = 38;
    fbYawDeg = 10 * s;
    fbZoom = 1.04;
  }
  flashCamReadout();
  updateCam3dUI();
  drawFB();
}

function setNeckWood(wood) {
  currentNeckWood = (wood === "maple") ? "maple" : "ebony";
  document.body.setAttribute("data-neck-wood", currentNeckWood);
  document.querySelectorAll(".neck-theme-btn:not(.guitar-body-btn), .stage-wood-btn:not(.stage-body-btn)").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-wood") === currentNeckWood);
  });
  if (fb3dEngine) {
    fb3dEngine.wood = currentNeckWood;
  }
  drawFB();
}

function syncGuitarBodyUI() {
  document.querySelectorAll(".stage-body-btn, .guitar-body-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-gbody") === currentGuitarBody);
  });
}

function setGuitarBody(bodyType) {
  currentGuitarBody = (bodyType === "acoustic") ? "acoustic" : "electric";
  try { localStorage.setItem("ehyo_guitar_body", currentGuitarBody); } catch (e) { }
  syncGuitarBodyUI();
  if (fb3dEngine) {
    if (typeof fb3dEngine.setGuitarType === "function") fb3dEngine.setGuitarType(currentGuitarBody);
    else fb3dEngine.guitarType = currentGuitarBody;
  }
  drawFB();
}

function syncHandOpacityUI() {
  const pct = Math.round(currentHandOpacity * 100);
  const btn = $("btnHandOpacity");
  const btnTxt = $("handOpacityBtnTxt");
  if (btnTxt) {
    btnTxt.textContent = pct === 0 ? t("handOpacityOff") : `${t("handOpacityPill")}: ${pct}%`;
  }
  if (btn) {
    btn.classList.toggle("is-off", pct === 0);
  }
  const slider = $("handOpacitySlider");
  if (slider) slider.value = String(pct);
  const valEl = $("handOpacityVal");
  if (valEl) valEl.textContent = `${pct}%`;
}

function setHandOpacity(nextOpacity) {
  const num = Number(nextOpacity);
  currentHandOpacity = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : 0.60;
  try { localStorage.setItem("ehyo_hand_opacity", String(currentHandOpacity)); } catch (e) { }
  if (fb3dEngine) {
    if (typeof fb3dEngine.setHandOpacity === "function") fb3dEngine.setHandOpacity(currentHandOpacity);
    else fb3dEngine.handOpacity = currentHandOpacity;
  }
  syncHandOpacityUI();
  renderFretboardHandOverlay(0);
}

function cycleHandOpacity() {
  const presets = [0.60, 0.30, 0.0, 1.0];
  let idx = -1;
  for (let i = 0; i < presets.length; i++) {
    if (Math.abs(currentHandOpacity - presets[i]) < 0.03) {
      idx = i;
      break;
    }
  }
  const nextVal = idx >= 0 ? presets[(idx + 1) % presets.length] : 0.60;
  setHandOpacity(nextVal);
}

function renderStaticFretboard() {
  const fb = $("fb"); if (!fb) return;
  fb.innerHTML = "";
  fretboardNoteElements = [];
  updateCam3dUI();

  const frets = 24;
  const numStrings = strings.length;
  const W = 1060, H = 430;
  fb.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const ns = "http://www.w3.org/2000/svg";
  const is3D = (Math.abs(fbTiltDeg) > 1.5 || Math.abs(fbYawDeg) > 1.5);
  const tiltRad = is3D ? (fbTiltDeg * Math.PI) / 180 : 0;
  const yawRad = is3D ? (fbYawDeg * Math.PI) / 180 : 0;
  const camDist = 920;
  const useWebGL = !!(fb3dEngine && fb3dEngine.ready);
  const wrap = $("fretboardWrap");
  if (wrap) wrap.classList.toggle("is-webgl3d", useWebGL);

  const showHandArea = is3D || (appMode === "rhythm") || (labelMode === "finger") || (guideMode === "lick") || (guideMode === "chord" && voicingMode && currentInstrument !== "bass") || (hoveredFretNote !== null);
  const cxScreen = 535;
  const cyScreen = is3D ? (showHandArea ? 204 : 185) : (showHandArea ? 172 : 185);
  const dirSign = isLeftHand ? -1 : 1;

  if (useWebGL) {
    fb3dEngine.setMaxFrets(frets);
    fb3dEngine.setNumStrings(numStrings);
    if (typeof fb3dEngine.setGuitarType === "function") fb3dEngine.setGuitarType(currentGuitarBody);
    else fb3dEngine.guitarType = currentGuitarBody;
    fb3dEngine.wood = currentNeckWood;
    fb3dEngine.leftHand = isLeftHand;
    fb3dEngine.capoFret = currentInstrument === "bass" ? 0 : capoFret;
    fb3dEngine.tiltDeg = fbTiltDeg;
    fb3dEngine.yawDeg = fbYawDeg;
    fb3dEngine.zoom = fbZoom;
    fb3dEngine.panX = fbPanX;
    fb3dEngine.panY = fbPanY;
    fb3dEngine.hudMode = coachHudMode;
    if (typeof fb3dEngine.setHandOpacity === "function") fb3dEngine.setHandOpacity(currentHandOpacity);
    else fb3dEngine.handOpacity = currentHandOpacity;

    const { VP } = fb3dEngine.computeVP(W, H, null);
    fb3dEngine.lastVP = VP;

    const ratioOfFret = (f) => fb3dEngine.ratioOfFret(f);
    const fretRatio = fb3dEngine.fretRatio.slice();
    const neckHalfLen = fb3dEngine.neckHalfLen;
    const nutHalfNeck = fb3dEngine.nutHalfNeck;
    const endHalfNeck = fb3dEngine.endHalfNeck;
    const wxAtRatio = (t) => fb3dEngine.wxAtRatio(t);
    const halfNeckAt = (t) => fb3dEngine.halfNeckAt(t);
    const halfStrAt = (t) => fb3dEngine.halfStrAt(t);
    const strYWorld = (sIdx, t) => fb3dEngine.strY(sIdx, t);

    const project3D = (wx, wy, wz = 0) => {
      const p = fb3dEngine.projectWorld(wx, wy, wz, W, H, true);
      return { x: p.x, y: p.y, scale: p.scale, depth: p.z, p3: [wx, wy, wz] };
    };
    const noteWorldCoord = (sIdx, fNum) => {
      if (fNum <= 0) {
        return { wx: wxAtRatio(0) + dirSign * -18, wy: strYWorld(sIdx, 0), t: 0 };
      }
      const clamped = Math.min(frets, fNum);
      const lo = Math.floor(clamped);
      const hi = Math.min(frets, lo + 1);
      const frac = clamped - lo;
      const tLo = lo === 0 ? 0 : (ratioOfFret(lo - 1) + ratioOfFret(lo)) / 2;
      const tHi = (ratioOfFret(hi - 1) + ratioOfFret(hi)) / 2;
      const t = tLo + (tHi - tLo) * frac;
      return { wx: wxAtRatio(t), wy: strYWorld(sIdx, t), t };
    };
    const projectNote = (sIdx, fNum, wz = 2.0) => {
      const { wx, wy, t } = noteWorldCoord(sIdx, fNum);
      const p = project3D(wx, wy, wz);
      return { cx: p.x, cy: p.y, scale: p.scale, wx, wy, t };
    };
    const fretX = fretRatio.map(t => project3D(wxAtRatio(t), 0, 0).x);
    const stringY = (sIdx, fNum = 7) => projectNote(sIdx, fNum, 2.0).cy;
    const fretCenterX = (fNum) => projectNote(Math.floor(numStrings / 2), fNum, 2.0).cx;

    fretboardGeom = {
      fretX, fretRatio, stringY, fretCenterX, project3D, projectNote, noteWorldCoord,
      wxAtRatio, halfNeckAt, halfStrAt, strYWorld, ratioOfFret, dirSign,
      nutHalfNeck, endHalfNeck, neckHalfLen,
      is3D, tiltRad, yawRad, fbZoom, fbPanX, fbPanY, W, H, neckH: H, fullH: H, frets, numStrings, cyScreen, showHandArea,
      isWebGL: true
    };

    const defs = document.createElementNS(ns, "defs");
    defs.innerHTML = `
      <linearGradient id="rhythmPillarGrad" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#facc15" stop-opacity="0.52"/>
        <stop offset="55%" stop-color="#facc15" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#facc15" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="rhythmLaserGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#facc15"/>
        <stop offset="55%" stop-color="#38bdf8"/>
        <stop offset="100%" stop-color="#c084fc"/>
      </linearGradient>
      <filter id="glow3dSoft" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="3.5" result="blur"/>
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    `;
    fb.appendChild(defs);

    const rhythmBackLayer = document.createElementNS(ns, "g");
    rhythmBackLayer.setAttribute("id", "fretboardRhythmBackLayer");
    rhythmBackLayer.style.pointerEvents = "none";
    fb.appendChild(rhythmBackLayer);

    const isChordMode = (guideMode === "chord");
    const isLickMode = (guideMode === "lick" && currentInstrument !== "bass");
    if (!isChordMode) {
      voicingMode = false;
      currentVoicing = null;
    }
    currentChordPcs = isChordMode ? getChordPcs(rootPc, chordTypeVal) : [];

    const activeLickSteps = (isLickMode && typeof getResolvedLickSteps === "function") ? getResolvedLickSteps() : [];
    const lickStepAtPos = new Map();
    activeLickSteps.forEach(st => {
      const k = `${st.s}_${st.fret}`;
      if (!lickStepAtPos.has(k)) lickStepAtPos.set(k, st);
    });

    const spiderRhythmRange = (appMode === "rhythm" && rhythmDrillId === "spider")
      ? (() => {
          const sf = Math.max(1, getFretBoxRange(rhythmBoxId)[0]);
          return [sf, Math.min(24, sf + 3)];
        })()
      : null;

    const puckRyScale = is3D ? Math.max(0.48, Math.abs(Math.cos(tiltRad)) * 0.88) : 1.0;

    for (let s = 0; s < numStrings; s++) {
      const openMidi = strings[s];
      for (let f = 0; f <= frets; f++) {
        const midi = openMidi + f;
        const notePc = pc(midi);
        const isRoot = (notePc === rootPc);
        const inCurrentScale = inScale(midi);
        const inCurrentChord = isChordMode && currentChordPcs.includes(notePc);
        const lickStepHere = lickStepAtPos.get(`${s}_${f}`) || null;
        const inSpiderDrill = spiderRhythmRange && f >= spiderRhythmRange[0] && f <= spiderRhythmRange[1];
        const inJamGuideHere = isJamPlaying && !isLickMode && jamGuideTonePcs.includes(notePc);
        const isVisibleTone = isChordMode
          ? inCurrentChord
          : (inCurrentScale || Boolean(lickStepHere) || Boolean(inSpiderDrill) || inJamGuideHere);

        let isVoicingNote = false;
        if (voicingMode && currentVoicing && currentInstrument !== "bass") {
          const targetFret = currentVoicing.frets[s];
          if (targetFret !== null && targetFret === f) isVoicingNote = true;
        }
        if (voicingMode && !isVoicingNote) continue;
        if (!isVisibleTone && !voicingMode) continue;

        const pTop = projectNote(s, f, 2.0);
        const rMm = f >= 21 ? 3.4 : (f >= 16 ? 3.9 : (f >= 11 ? 4.4 : 4.9));
        const rx = rMm * 1.45 * pTop.scale;
        const ry = rx * puckRyScale * (numStrings === 4 ? 1.16 : 0.94);
        const fingerNum = lickStepHere
          ? lickStepHere.finger
          : (inSpiderDrill ? Math.min(4, Math.max(1, f - spiderRhythmRange[0] + 1)) : getRecommendedFinger(s, f));

        const g = document.createElementNS(ns, "g");
        let classes = "note-dot";
        if (isRoot) classes += " is-root";
        const interval = pc(midi - rootPc);
        if (currentInstrument === "bass" && interval === 7) classes += " is-fifth";
        g.setAttribute("class", classes);
        g.setAttribute("data-midi", midi);
        g.setAttribute("data-pc", notePc);
        g.setAttribute("data-str", s);
        g.setAttribute("data-fret", f);
        g.setAttribute("data-cx", pTop.cx.toFixed(1));
        g.setAttribute("data-cy", pTop.cy.toFixed(1));
        g.setAttribute("data-finger", fingerNum);

        const cap = document.createElementNS(ns, "ellipse");
        cap.setAttribute("class", "note-cap");
        cap.setAttribute("cx", pTop.cx.toFixed(1));
        cap.setAttribute("cy", pTop.cy.toFixed(1));
        cap.setAttribute("rx", rx.toFixed(1));
        cap.setAttribute("ry", ry.toFixed(1));
        cap.setAttribute("fill", "transparent");
        g.appendChild(cap);

        const text = document.createElementNS(ns, "text");
        text.setAttribute("x", pTop.cx.toFixed(1));
        text.setAttribute("y", (pTop.cy + 3.4).toFixed(1));
        let label = NOTE[notePc];
        if (labelMode === "deg") label = DEG[interval];
        else if (labelMode === "finger") label = FINGER_BADGES[fingerNum] || String(fingerNum);
        text.textContent = label;
        g.appendChild(text);

        fb.appendChild(g);
        fretboardNoteElements.push(g);
      }
    }

    const approachRing = document.createElementNS(ns, "ellipse");
    approachRing.setAttribute("id", "rhythmApproachRing");
    approachRing.setAttribute("class", "rhythm-approach-ring");
    approachRing.style.display = "none";
    fb.appendChild(approachRing);

    const rhythmFrontLayer = document.createElementNS(ns, "g");
    rhythmFrontLayer.setAttribute("id", "fretboardRhythmFrontLayer");
    rhythmFrontLayer.style.pointerEvents = "none";
    fb.appendChild(rhythmFrontLayer);
    return;
  }

  // SVG <defs> for 3D Guitar Neck Woods, Pearloid Inlays, Lighting, & Rhythm Gradients
  const defs = document.createElementNS(ns, "defs");
  defs.innerHTML = `
    <linearGradient id="woodGrad_ebony" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#222229"/>
      <stop offset="28%" stop-color="#141418"/>
      <stop offset="68%" stop-color="#19191f"/>
      <stop offset="100%" stop-color="#0d0d10"/>
    </linearGradient>
    <linearGradient id="woodGrad_rosewood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#542c1c"/>
      <stop offset="32%" stop-color="#3a1c10"/>
      <stop offset="72%" stop-color="#472315"/>
      <stop offset="100%" stop-color="#28120a"/>
    </linearGradient>
    <linearGradient id="woodGrad_maple" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#efd49c"/>
      <stop offset="35%" stop-color="#e1ba70"/>
      <stop offset="72%" stop-color="#e8c788"/>
      <stop offset="100%" stop-color="#cfa256"/>
    </linearGradient>
    <linearGradient id="woodGrad_cyber" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#22193c"/>
      <stop offset="38%" stop-color="#110c21"/>
      <stop offset="75%" stop-color="#1b1332"/>
      <stop offset="100%" stop-color="#0a0714"/>
    </linearGradient>
    <linearGradient id="bodyCutawayGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1c1c23"/>
      <stop offset="55%" stop-color="#111115"/>
      <stop offset="100%" stop-color="#08080a"/>
    </linearGradient>
    <linearGradient id="neckBackWoodGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#52525b"/>
      <stop offset="45%" stop-color="#27272e"/>
      <stop offset="100%" stop-color="#0e0e11"/>
    </linearGradient>
    <radialGradient id="pearlInlayGrad" cx="35%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="55%" stop-color="#cbd5e1"/>
      <stop offset="100%" stop-color="#64748b"/>
    </radialGradient>
    <linearGradient id="rhythmPillarGrad" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#facc15" stop-opacity="0.52"/>
      <stop offset="55%" stop-color="#facc15" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#facc15" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="rhythmLaserGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#facc15"/>
      <stop offset="55%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#c084fc"/>
    </linearGradient>
    <linearGradient id="palmDorsalGrad" gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="0" y2="300">
      <stop offset="0%" stop-color="#73ccf8"/>
      <stop offset="45%" stop-color="#338ec4"/>
      <stop offset="100%" stop-color="#114d75"/>
    </linearGradient>
    <linearGradient id="thumbSideGrad" gradientUnits="userSpaceOnUse" x1="0" y1="250" x2="0" y2="320">
      <stop offset="0%" stop-color="#7cd0fa"/>
      <stop offset="55%" stop-color="#3d97cc"/>
      <stop offset="100%" stop-color="#15547d"/>
    </linearGradient>
    <linearGradient id="coachFingerGrad1" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
      <stop offset="0%" stop-color="#5cb6ea"/>
      <stop offset="32%" stop-color="#9ce0ff"/>
      <stop offset="66%" stop-color="#459cd0"/>
      <stop offset="100%" stop-color="#195a86"/>
    </linearGradient>
    <linearGradient id="coachFingerGrad2" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
      <stop offset="0%" stop-color="#5cb6ea"/>
      <stop offset="32%" stop-color="#9ce0ff"/>
      <stop offset="66%" stop-color="#459cd0"/>
      <stop offset="100%" stop-color="#195a86"/>
    </linearGradient>
    <linearGradient id="coachFingerGrad3" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
      <stop offset="0%" stop-color="#5cb6ea"/>
      <stop offset="32%" stop-color="#9ce0ff"/>
      <stop offset="66%" stop-color="#459cd0"/>
      <stop offset="100%" stop-color="#195a86"/>
    </linearGradient>
    <linearGradient id="coachFingerGrad4" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
      <stop offset="0%" stop-color="#5cb6ea"/>
      <stop offset="32%" stop-color="#9ce0ff"/>
      <stop offset="66%" stop-color="#459cd0"/>
      <stop offset="100%" stop-color="#195a86"/>
    </linearGradient>
    <linearGradient id="coachBehind" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="rgba(56, 189, 248, 0.46)"/>
      <stop offset="100%" stop-color="rgba(14, 116, 144, 0.16)"/>
    </linearGradient>
    <filter id="glowYellowHand" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="5.0" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="glow3dSoft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3.5" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  `;
  ["forearmFadeMaskRect", "thumbBlendMaskRect"].forEach(id => {
    const rEl = defs.querySelector("#" + id);
    if (rEl) {
      rEl.setAttribute("width", String(W + 3000));
      rEl.setAttribute("height", String(H + 3000));
    }
  });
  fb.appendChild(defs);

  const neckThemes = {
    ebony:    { fill: "url(#woodGrad_ebony)",    binding: "#dfd4bc", border: "#3f3f4a", sideWall: "#18181f", sideDot: "#181512", fret: "#d4d4d8", nut: "#fef3c7", inlayAlpha: "0.52", numCol: "#71717a" },
    rosewood: { fill: "url(#woodGrad_rosewood)", binding: "#fef3c7", border: "#b45309", sideWall: "#451a03", sideDot: "#18181b", fret: "#e4e4e7", nut: "#fef3c7", inlayAlpha: "0.85", numCol: "#a8a29e" },
    maple:    { fill: "url(#woodGrad_maple)",    binding: "#92400e", border: "#92400e", sideWall: "#b45309", sideDot: "#18181b", fret: "#71717a", nut: "#fef9c3", inlayAlpha: "0.55", numCol: "#a1a1aa" },
    cyber:    { fill: "url(#woodGrad_cyber)",    binding: "#a78bfa", border: "#7c3aed", sideWall: "#2e1065", sideDot: "#38bdf8", fret: "#67e8f9", nut: "#e9d5ff", inlayAlpha: "0.65", numCol: "#a78bfa" }
  };
  const nt = neckThemes[currentNeckWood] || neckThemes.ebony;

  // 12-TET Logarithmic Fret Ratios (0..15)
  const physMax = 1 - Math.pow(2, -frets / 12);
  const fretRatio = [];
  const ratioOfFret = (f) => {
    const p = (1 - Math.pow(2, -Math.max(0, Math.min(frets, f)) / 12)) / physMax;
    return 0.88 * p + 0.12 * (Math.max(0, Math.min(frets, f)) / frets);
  };
  for (let i = 0; i <= frets; i++) {
    fretRatio.push(ratioOfFret(i));
  }

  // World Coordinate Geometry (wx along neck -370..+370, wy across strings, wz height)
  const neckHalfLen = 370;
  const nutHalfNeck = 54;
  const endHalfNeck = 66;
  const nutHalfStr = 46;
  const endHalfStr = 58;

  const wxAtRatio = (t) => dirSign * (-neckHalfLen + (neckHalfLen * 2) * t);
  const halfNeckAt = (t) => nutHalfNeck + (endHalfNeck - nutHalfNeck) * t;
  const halfStrAt = (t) => nutHalfStr + (endHalfStr - nutHalfStr) * t;
  const strYWorld = (sIdx, t) => {
    const hs = halfStrAt(t);
    return -hs + sIdx * ((hs * 2) / Math.max(1, numStrings - 1));
  };

  // True 3D Perspective Camera Projection (collapses cleanly to 2D Flat when !is3D)
  const project3D = (wx, wy, wz = 0) => {
    if (!is3D) {
      return {
        x: cxScreen + fbPanX + wx * fbZoom,
        y: cyScreen + fbPanY + wy * fbZoom,
        scale: fbZoom,
        depth: wz,
        p3: [wx, wy, wz]
      };
    }
    const normY = Math.max(-1, Math.min(1, wy / 68));
    const archZ = 10 * (1 - normY * normY);
    const zTotal = wz + archZ;

    const x1 = wx * Math.cos(yawRad) - wy * Math.sin(yawRad);
    const y1 = wx * Math.sin(yawRad) + wy * Math.cos(yawRad);
    const z1 = zTotal;

    const y2 = y1 * Math.cos(tiltRad) - z1 * Math.sin(tiltRad);
    const z2 = y1 * Math.sin(tiltRad) + z1 * Math.cos(tiltRad);

    const persp = (camDist / Math.max(240, camDist - z2)) * fbZoom;
    return {
      x: cxScreen + fbPanX + x1 * persp,
      y: cyScreen + fbPanY + y2 * persp,
      scale: persp,
      depth: z2,
      p3: [x1, y2, z2]
    };
  };

  const noteWorldCoord = (sIdx, fNum) => {
    if (fNum <= 0) {
      return { wx: dirSign * (-neckHalfLen - 19), wy: strYWorld(sIdx, 0), t: 0 };
    }
    const clamped = Math.min(frets, fNum);
    const lo = Math.floor(clamped);
    const hi = Math.min(frets, lo + 1);
    const frac = clamped - lo;
    const tLo = lo === 0 ? 0 : (ratioOfFret(lo - 1) + ratioOfFret(lo)) / 2;
    const tHi = (ratioOfFret(hi - 1) + ratioOfFret(hi)) / 2;
    const t = tLo + (tHi - tLo) * frac;
    return { wx: wxAtRatio(t), wy: strYWorld(sIdx, t), t };
  };

  const projectNote = (sIdx, fNum, wz = 7) => {
    const { wx, wy, t } = noteWorldCoord(sIdx, fNum);
    const p = project3D(wx, wy, wz);
    return { cx: p.x, cy: p.y, scale: p.scale, wx, wy, t };
  };

  const fretX = fretRatio.map(t => project3D(wxAtRatio(t), 0, 0).x);
  const stringY = (sIdx, fNum = 7) => projectNote(sIdx, fNum, is3D ? 7 : 0).cy;
  const fretCenterX = (fNum) => projectNote(Math.floor(numStrings / 2), fNum, is3D ? 7 : 0).cx;

  fretboardGeom = {
    fretX, fretRatio, stringY, fretCenterX, project3D, projectNote, noteWorldCoord,
    wxAtRatio, halfNeckAt, halfStrAt, strYWorld, ratioOfFret, dirSign,
    nutHalfNeck, endHalfNeck, neckHalfLen,
    is3D, tiltRad, yawRad, fbZoom, fbPanX, fbPanY, W, H, neckH: H, fullH: H, frets, numStrings, cyScreen, showHandArea
  };

  // ==============================================================
  // LAYER 0 (3D ONLY): Floor Shadow, Cutaway Body -> Behind-Neck Hand Layer -> Headstock, Side Slab & Dots
  // ==============================================================
  if (is3D) {
    // 0a. Ambient studio drop-shadow below 3D neck
    const shPts = [
      project3D(wxAtRatio(0), -nutHalfNeck - 2, -24),
      project3D(wxAtRatio(1), -endHalfNeck - 2, -24),
      project3D(wxAtRatio(1), endHalfNeck + 4, -24),
      project3D(wxAtRatio(0), nutHalfNeck + 4, -24)
    ];
    const shPoly = document.createElementNS(ns, "polygon");
    shPoly.setAttribute("points", shPts.map(p => `${p.x.toFixed(1)},${(p.y + 14).toFixed(1)}`).join(" "));
    shPoly.setAttribute("fill", "rgba(0,0,0,0.52)");
    shPoly.setAttribute("filter", "url(#glow3dSoft)");
    fb.appendChild(shPoly);

    // 0b. Guitar Body Cutaway Silhouette & Neck Pickup at High-Fret End (15F+)
    const xCut = dirSign * (neckHalfLen - 26);
    const pNT = project3D(xCut, -endHalfNeck + 1, -2);
    const pNB = project3D(xCut, endHalfNeck - 1, -2);
    const pH1 = project3D(dirSign * (neckHalfLen + 78), -128, -8);
    const pH2 = project3D(dirSign * (neckHalfLen + 115), -110, -10);
    const pH3 = project3D(dirSign * (neckHalfLen + 115), 118, -10);
    const pH4 = project3D(dirSign * (neckHalfLen + 45), 98, -8);
    const bodyPath = document.createElementNS(ns, "path");
    bodyPath.setAttribute(
      "d",
      `M ${pNT.x.toFixed(1)} ${pNT.y.toFixed(1)} ` +
      `Q ${(pNT.x + dirSign * 24).toFixed(1)} ${(pNT.y - 54).toFixed(1)} ${pH1.x.toFixed(1)} ${pH1.y.toFixed(1)} ` +
      `L ${pH2.x.toFixed(1)} ${pH2.y.toFixed(1)} L ${pH3.x.toFixed(1)} ${pH3.y.toFixed(1)} ` +
      `Q ${pH4.x.toFixed(1)} ${pH4.y.toFixed(1)} ${pNB.x.toFixed(1)} ${pNB.y.toFixed(1)} Z`
    );
    bodyPath.setAttribute("fill", "url(#bodyCutawayGrad)");
    bodyPath.setAttribute("stroke", "#2a2a33");
    bodyPath.setAttribute("stroke-width", "1.4");
    fb.appendChild(bodyPath);

    // Neck Pickup Silhouette
    const pkX1 = dirSign * (neckHalfLen + 26);
    const pkX2 = dirSign * (neckHalfLen + 56);
    const pkPts = [
      project3D(pkX1, -50, 2), project3D(pkX2, -50, 2),
      project3D(pkX2, 50, 2), project3D(pkX1, 50, 2)
    ];
    const pkPoly = document.createElementNS(ns, "polygon");
    pkPoly.setAttribute("points", pkPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
    pkPoly.setAttribute("fill", "#15151a");
    pkPoly.setAttribute("stroke", "#3f3f4a");
    pkPoly.setAttribute("stroke-width", "1.2");
    fb.appendChild(pkPoly);
    for (let s = 0; s < numStrings; s++) {
      const pp = project3D((pkX1 + pkX2) / 2, -40 + s * (80 / Math.max(1, numStrings - 1)), 3);
      const pole = document.createElementNS(ns, "ellipse");
      pole.setAttribute("cx", pp.x.toFixed(1));
      pole.setAttribute("cy", pp.y.toFixed(1));
      pole.setAttribute("rx", (3 * pp.scale).toFixed(1));
      pole.setAttribute("ry", (2.8 * Math.abs(Math.cos(tiltRad)) * pp.scale).toFixed(1));
      pole.setAttribute("fill", "#a1a1aa");
      fb.appendChild(pole);
    }
  }

  // Behind-Neck 3D Left-Hand Layer (Top inner palm cushion + bottom thenar & faded wrist rendered under neck/binding)
  const handBehindNeckLayer = document.createElementNS(ns, "g");
  handBehindNeckLayer.setAttribute("id", "fretboardHandBehindNeckLayer");
  handBehindNeckLayer.style.pointerEvents = "none";
  fb.appendChild(handBehindNeckLayer);

  if (is3D) {
    // 0c. Angled Left/Right Headstock Transition & Tuning Pegs + String Labels at Nut (0F-)
    const xNut = wxAtRatio(0);
    const pNT0 = project3D(xNut, -nutHalfNeck, 0);
    const pNB0 = project3D(xNut, nutHalfNeck, 0);
    const pHT = project3D(dirSign * (-neckHalfLen - 92), -nutHalfNeck - 16, -24);
    const pHB = project3D(dirSign * (-neckHalfLen - 92), nutHalfNeck + 4, -24);
    const headPoly = document.createElementNS(ns, "polygon");
    headPoly.setAttribute("points", `${pNT0.x.toFixed(1)},${pNT0.y.toFixed(1)} ${pHT.x.toFixed(1)},${pHT.y.toFixed(1)} ${pHB.x.toFixed(1)},${pHB.y.toFixed(1)} ${pNB0.x.toFixed(1)},${pNB0.y.toFixed(1)}`);
    headPoly.setAttribute("fill", currentNeckWood === "rosewood" ? "#2e160d" : (currentNeckWood === "maple" ? "#b48a46" : "#141418"));
    headPoly.setAttribute("stroke", "#32323c");
    headPoly.setAttribute("stroke-width", "1.4");
    fb.appendChild(headPoly);

    for (let s = 0; s < numStrings; s++) {
      const p0 = project3D(xNut, strYWorld(s, 0), 4.5);
      const pPeg = project3D(dirSign * (-neckHalfLen - 25 - s * 10.5), -nutHalfNeck - 2, -16);
      const stHead = document.createElementNS(ns, "line");
      stHead.setAttribute("x1", p0.x.toFixed(1)); stHead.setAttribute("y1", p0.y.toFixed(1));
      stHead.setAttribute("x2", pPeg.x.toFixed(1)); stHead.setAttribute("y2", pPeg.y.toFixed(1));
      stHead.setAttribute("stroke", "#71717a"); stHead.setAttribute("stroke-width", "1.05");
      fb.appendChild(stHead);

      const pegC = document.createElementNS(ns, "ellipse");
      pegC.setAttribute("cx", pPeg.x.toFixed(1)); pegC.setAttribute("cy", pPeg.y.toFixed(1));
      pegC.setAttribute("rx", "4.2"); pegC.setAttribute("ry", "2.8");
      pegC.setAttribute("fill", "#d4d4d8"); pegC.setAttribute("stroke", "#27272a"); pegC.setAttribute("stroke-width", "0.9");
      fb.appendChild(pegC);

      const sLblP = project3D(dirSign * (-neckHalfLen - 96), strYWorld(s, 0), 1.5);
      const sLbl = document.createElementNS(ns, "text");
      sLbl.setAttribute("x", sLblP.x.toFixed(1));
      sLbl.setAttribute("y", (sLblP.y + 3.5).toFixed(1));
      sLbl.setAttribute("text-anchor", dirSign > 0 ? "end" : "start");
      sLbl.setAttribute("font-size", "10.5");
      sLbl.setAttribute("font-weight", "700");
      sLbl.setAttribute("font-family", "var(--mono, ui-monospace, monospace)");
      sLbl.setAttribute("fill", s === numStrings - 1 ? "#fdba74" : "#94a3b8");
      sLbl.textContent = `${s + 1}${NOTE[pc(strings[s])]}`;
      fb.appendChild(sLbl);
    }

    // 0d. 3D Front Neck Thickness Slab + Binding + Glowing Side Position Dots facing the player!
    const segs = 26;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs, t1 = (i + 1) / segs;
      const x0 = wxAtRatio(t0), x1 = wxAtRatio(t1);
      const y0 = halfNeckAt(t0), y1 = halfNeckAt(t1);
      const tl = project3D(x0, y0, 0), tr = project3D(x1, y1, 0);
      const bl = project3D(x0, y0, -6.5), br = project3D(x1, y1, -6.5);
      const wBL = project3D(x0, y0 - 2, -19), wBR = project3D(x1, y1 - 2, -19);

      const bindPoly = document.createElementNS(ns, "polygon");
      bindPoly.setAttribute("points", `${tl.x.toFixed(1)},${tl.y.toFixed(1)} ${tr.x.toFixed(1)},${tr.y.toFixed(1)} ${br.x.toFixed(1)},${br.y.toFixed(1)} ${bl.x.toFixed(1)},${bl.y.toFixed(1)}`);
      bindPoly.setAttribute("fill", nt.binding);
      bindPoly.setAttribute("fill-opacity", (currentNeckWood === "rosewood" || currentNeckWood === "ebony") ? "0.88" : "0.62");
      fb.appendChild(bindPoly);

      const wallPoly = document.createElementNS(ns, "polygon");
      wallPoly.setAttribute("points", `${bl.x.toFixed(1)},${bl.y.toFixed(1)} ${br.x.toFixed(1)},${br.y.toFixed(1)} ${wBR.x.toFixed(1)},${wBR.y.toFixed(1)} ${wBL.x.toFixed(1)},${wBL.y.toFixed(1)}`);
      wallPoly.setAttribute("fill", nt.sideWall);
      fb.appendChild(wallPoly);
    }

    // Side Position Dots along the front binding strip (3, 5, 7, 9, 12 double, 15)
    [3, 5, 7, 9, 15].forEach(f => {
      const mr = (fretRatio[f - 1] + fretRatio[f]) / 2;
      const sp = project3D(wxAtRatio(mr), halfNeckAt(mr), -3.3);
      const sd = document.createElementNS(ns, "circle");
      sd.setAttribute("cx", sp.x.toFixed(1)); sd.setAttribute("cy", sp.y.toFixed(1));
      sd.setAttribute("r", "2.1"); sd.setAttribute("fill", nt.sideDot); sd.setAttribute("opacity", "0.92");
      fb.appendChild(sd);
    });
    {
      const mr = (fretRatio[11] + fretRatio[12]) / 2;
      [-4, 4].forEach(dx => {
        const sp = project3D(wxAtRatio(mr) + dx, halfNeckAt(mr), -3.3);
        const sd = document.createElementNS(ns, "circle");
        sd.setAttribute("cx", sp.x.toFixed(1)); sd.setAttribute("cy", sp.y.toFixed(1));
        sd.setAttribute("r", "2.0"); sd.setAttribute("fill", nt.sideDot);
        fb.appendChild(sd);
      });
    }

    // 15F C-Shape Curved Cross-Section End-Cap
    const xEndCap = wxAtRatio(1);
    const hwCap = halfNeckAt(1);
    const capPts = [];
    for (let k = 0; k <= 12; k++) {
      const yy = -hwCap + (2 * hwCap * k) / 12;
      capPts.push(project3D(xEndCap, yy, 0));
    }
    capPts.push(project3D(xEndCap, hwCap - 2, -19));
    capPts.push(project3D(xEndCap, -hwCap + 2, -19));
    const capPoly = document.createElementNS(ns, "polygon");
    capPoly.setAttribute("points", capPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
    capPoly.setAttribute("fill", nt.sideWall);
    capPoly.setAttribute("stroke", nt.border);
    capPoly.setAttribute("stroke-width", "1.1");
    fb.appendChild(capPoly);
  }

  // ==============================================================
  // LAYER 1: Tapered & Curved Fingerboard Surface
  // ==============================================================
  {
    const topPts = [], botPts = [];
    const boardSegs = is3D ? 20 : 2;
    for (let i = 0; i <= boardSegs; i++) {
      const t = i / boardSegs;
      const wx = wxAtRatio(t);
      const hw = halfNeckAt(t);
      topPts.push(project3D(wx, -hw, 0));
      botPts.unshift(project3D(wx, hw, 0));
    }
    const boardPoly = document.createElementNS(ns, "polygon");
    boardPoly.setAttribute("points", [...topPts, ...botPts].map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
    boardPoly.setAttribute("fill", nt.fill);
    boardPoly.setAttribute("stroke", nt.border);
    boardPoly.setAttribute("stroke-width", "1.5");
    boardPoly.setAttribute("stroke-linejoin", "round");
    fb.appendChild(boardPoly);

    // Specular arch crest sheen in 3D mode
    if (is3D && currentNeckWood !== "maple") {
      const cr1 = project3D(wxAtRatio(0), -11, 0.4);
      const cr2 = project3D(wxAtRatio(1), -11, 0.4);
      const cr3 = project3D(wxAtRatio(1), 11, 0.4);
      const cr4 = project3D(wxAtRatio(0), 11, 0.4);
      const crest = document.createElementNS(ns, "polygon");
      crest.setAttribute("points", [cr1, cr2, cr3, cr4].map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
      crest.setAttribute("fill", "rgba(255,255,255,0.035)");
      fb.appendChild(crest);
    }
  }

  // ==============================================================
  // LAYER 2: 3D Slotted Bone Nut (0F), Arched Metallic Frets, & Fret Numbers
  // ==============================================================
  for (let i = 0; i <= frets; i++) {
    const t = fretRatio[i];
    const wx = wxAtRatio(t);
    const hw = halfNeckAt(t);

    if (i === 0) {
      if (is3D) {
        const dxN = dirSign * 4.5;
        const nTL = project3D(wx - dxN, -hw, 4.5), nTR = project3D(wx + dxN * 0.4, -hw, 4.5);
        const nBR = project3D(wx + dxN * 0.4, hw, 4.5), nBL = project3D(wx - dxN, hw, 4.5);
        const nFB = project3D(wx + dxN * 0.4, hw, 0), nFBL = project3D(wx - dxN, hw, 0);
        const nutTop = document.createElementNS(ns, "polygon");
        nutTop.setAttribute("points", `${nTL.x.toFixed(1)},${nTL.y.toFixed(1)} ${nTR.x.toFixed(1)},${nTR.y.toFixed(1)} ${nBR.x.toFixed(1)},${nBR.y.toFixed(1)} ${nBL.x.toFixed(1)},${nBL.y.toFixed(1)}`);
        nutTop.setAttribute("fill", nt.nut); nutTop.setAttribute("stroke", "#a8a29e"); nutTop.setAttribute("stroke-width", "0.8");
        fb.appendChild(nutTop);
        const nutFront = document.createElementNS(ns, "polygon");
        nutFront.setAttribute("points", `${nBL.x.toFixed(1)},${nBL.y.toFixed(1)} ${nBR.x.toFixed(1)},${nBR.y.toFixed(1)} ${nFB.x.toFixed(1)},${nFB.y.toFixed(1)} ${nFBL.x.toFixed(1)},${nFBL.y.toFixed(1)}`);
        nutFront.setAttribute("fill", "#d6d3d1");
        fb.appendChild(nutFront);
      } else {
        const pT = project3D(wx, -hw, 0), pB = project3D(wx, hw, 0);
        const nut = document.createElementNS(ns, "line");
        nut.setAttribute("x1", pT.x); nut.setAttribute("y1", pT.y);
        nut.setAttribute("x2", pB.x); nut.setAttribute("y2", pB.y);
        nut.setAttribute("stroke", nt.nut); nut.setAttribute("stroke-width", "5.2");
        fb.appendChild(nut);
      }
    } else {
      const steps = is3D ? 8 : 1;
      let dWire = "", dShadow = "";
      for (let k = 0; k <= steps; k++) {
        const yy = -hw + (2 * hw * k) / steps;
        const pW = project3D(wx, yy, is3D ? 1.5 : 0);
        const pS = project3D(wx + dirSign * 2, yy, 0.2);
        dWire += (k === 0 ? "M " : "L ") + `${pW.x.toFixed(1)} ${pW.y.toFixed(1)} `;
        dShadow += (k === 0 ? "M " : "L ") + `${pS.x.toFixed(1)} ${pS.y.toFixed(1)} `;
      }
      const fShad = document.createElementNS(ns, "path");
      fShad.setAttribute("d", dShadow); fShad.setAttribute("fill", "none");
      fShad.setAttribute("stroke", "rgba(0,0,0,0.58)"); fShad.setAttribute("stroke-width", (2.2 * Math.pow(fbZoom, 0.5)).toFixed(2));
      fb.appendChild(fShad);

      const fLine = document.createElementNS(ns, "path");
      fLine.setAttribute("d", dWire); fLine.setAttribute("fill", "none");
      fLine.setAttribute("stroke", nt.fret); fLine.setAttribute("stroke-width", (1.95 * Math.pow(fbZoom, 0.5)).toFixed(2));
      fLine.setAttribute("stroke-opacity", "0.75"); fLine.setAttribute("stroke-linecap", "round");
      fb.appendChild(fLine);

      // Fret numbers along elevated top edge (above finger badges in 3D, and bottom edge in flat 2D)
      const mt = (fretRatio[i - 1] + t) / 2;
      const mpTop = project3D(wxAtRatio(mt), -halfNeckAt(mt) - (is3D ? (showHandArea ? 88 : 22) : 13), is3D && showHandArea ? 14 : 0);
      const numTop = document.createElementNS(ns, "text");
      numTop.setAttribute("x", mpTop.x.toFixed(1));
      numTop.setAttribute("y", mpTop.y.toFixed(1));
      numTop.setAttribute("class", "fret-num");
      numTop.setAttribute("data-fret", i);
      numTop.setAttribute("fill", nt.numCol);
      numTop.setAttribute("font-size", ((is3D && showHandArea ? 11.5 : 10.5) * mpTop.scale).toFixed(1));
      numTop.textContent = i;
      fb.appendChild(numTop);

      if (!is3D) {
        const mpBot = project3D(wxAtRatio(mt), halfNeckAt(mt) + 13, 0);
        const numBot = document.createElementNS(ns, "text");
        numBot.setAttribute("x", mpBot.x.toFixed(1));
        numBot.setAttribute("y", mpBot.y.toFixed(1));
        numBot.setAttribute("class", "fret-num");
        numBot.setAttribute("data-fret", i);
        numBot.setAttribute("fill", nt.numCol);
        numBot.textContent = i;
        fb.appendChild(numBot);
      }
    }
  }

  // ==============================================================
  // LAYER 3: Pearloid Inlays & Tapered Rhythm Box Zone
  // ==============================================================
  const inlayFill = currentNeckWood === "maple" ? "#27272a" : "url(#pearlInlayGrad)";
  const ryRatio = is3D ? Math.max(0.35, Math.abs(Math.cos(tiltRad))) : 1.0;

  [3, 5, 7, 9, 15].forEach(f => {
    if (f <= frets) {
      const mt = (fretRatio[f - 1] + fretRatio[f]) / 2;
      const p = project3D(wxAtRatio(mt), 0, 0.2);
      const rx = (f >= 15 ? 4.5 : 5.3) * p.scale;
      const el = document.createElementNS(ns, "ellipse");
      el.setAttribute("cx", p.x.toFixed(1)); el.setAttribute("cy", p.y.toFixed(1));
      el.setAttribute("rx", rx.toFixed(1)); el.setAttribute("ry", (rx * ryRatio).toFixed(1));
      el.setAttribute("fill", inlayFill); el.setAttribute("fill-opacity", nt.inlayAlpha);
      fb.appendChild(el);
    }
  });
  {
    const mt = (fretRatio[11] + fretRatio[12]) / 2;
    const wx12 = wxAtRatio(mt);
    const y1W = strYWorld(Math.min(1, numStrings - 1), mt);
    const y2W = strYWorld(Math.max(0, numStrings - 2), mt);
    const offset1 = (strYWorld(1, mt) + strYWorld(2, mt)) / 2;
    const offset2 = (strYWorld(Math.max(0, numStrings - 3), mt) + strYWorld(numStrings - 2, mt)) / 2;
    const ys = numStrings <= 4 ? [-18, 18] : [offset1, offset2];
    ys.forEach(yy => {
      const p = project3D(wx12, yy, 0.2);
      const rx = 4.8 * p.scale;
      const el = document.createElementNS(ns, "ellipse");
      el.setAttribute("cx", p.x.toFixed(1)); el.setAttribute("cy", p.y.toFixed(1));
      el.setAttribute("rx", rx.toFixed(1)); el.setAttribute("ry", (rx * ryRatio).toFixed(1));
      el.setAttribute("fill", inlayFill); el.setAttribute("fill-opacity", nt.inlayAlpha);
      fb.appendChild(el);
    });
  }

  // Highlight active Tapered 3D Fret Box Zone when in Rhythm Mode
  if (appMode === "rhythm") {
    const [bMin, bMax] = getFretBoxRange(rhythmBoxId);
    const tA = bMin === 0 ? 0 : fretRatio[bMin - 1];
    const tB = fretRatio[Math.min(frets, bMax)];
    const xA = wxAtRatio(tA), xB = wxAtRatio(tB);
    const hA = halfNeckAt(tA) - 2, hB = halfNeckAt(tB) - 2;
    const p1 = project3D(xA, -hA, 0.6), p2 = project3D(xB, -hB, 0.6);
    const p3 = project3D(xB, hB, 0.6), p4 = project3D(xA, hA, 0.6);
    const boxPath = document.createElementNS(ns, "polygon");
    boxPath.setAttribute("id", "rhythmBoxZoneRect");
    boxPath.setAttribute("points", [p1, p2, p3, p4].map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
    boxPath.setAttribute("fill", "rgba(56, 189, 248, 0.08)");
    boxPath.setAttribute("stroke", "rgba(56, 189, 248, 0.45)");
    boxPath.setAttribute("stroke-dasharray", "4 3");
    fb.appendChild(boxPath);
  }

  // On-Fretboard Rhythm Back Layer (Fret Cell Energy Fill & Column Pulse rendered under strings/notes)
  const rhythmBackLayer = document.createElementNS(ns, "g");
  rhythmBackLayer.setAttribute("id", "fretboardRhythmBackLayer");
  rhythmBackLayer.style.pointerEvents = "none";
  fb.appendChild(rhythmBackLayer);

  // ==============================================================
  // LAYER 4: Floating 3D Strings Casting Real Wood Surface Shadows
  // ==============================================================
  for (let s = 0; s < numStrings; s++) {
    const x0W = wxAtRatio(0), x1W = wxAtRatio(1);
    const y0W = strYWorld(s, 0), y1W = strYWorld(s, 1);
    const strokeW = ((currentInstrument === "bass") ? (2.1 + s * 1.05) : (1.0 + s * 0.45)) * Math.pow(fbZoom, 0.55);
    const isWound = (currentInstrument === "bass") || (s >= 3);

    if (is3D) {
      const sh0 = project3D(x0W, y0W + 1.5, 0.2);
      const sh1 = project3D(x1W, y1W + 1.5, 0.2);
      const sShadow = document.createElementNS(ns, "line");
      sShadow.setAttribute("x1", sh0.x.toFixed(1)); sShadow.setAttribute("y1", (sh0.y + 3).toFixed(1));
      sShadow.setAttribute("x2", sh1.x.toFixed(1)); sShadow.setAttribute("y2", (sh1.y + 3).toFixed(1));
      sShadow.setAttribute("stroke", "rgba(0,0,0,0.48)"); sShadow.setAttribute("stroke-width", strokeW + 0.5);
      fb.appendChild(sShadow);
    }

    const p0 = project3D(x0W, y0W, is3D ? 4.5 : 0);
    const p1 = project3D(x1W, y1W, is3D ? 4.5 : 0);
    const line = document.createElementNS(ns, "line");
    line.setAttribute("x1", p0.x.toFixed(1)); line.setAttribute("y1", p0.y.toFixed(1));
    line.setAttribute("x2", p1.x.toFixed(1)); line.setAttribute("y2", p1.y.toFixed(1));
    line.setAttribute("stroke", currentNeckWood === "maple" ? "#52525b" : (isWound ? "#cbd5e1" : "#f4f4f5"));
    line.setAttribute("stroke-width", strokeW);
    line.setAttribute("stroke-opacity", isWound ? "0.8" : "0.88");
    fb.appendChild(line);

    if (isWound) {
      const coil = document.createElementNS(ns, "line");
      coil.setAttribute("x1", p0.x.toFixed(1)); coil.setAttribute("y1", p0.y.toFixed(1));
      coil.setAttribute("x2", p1.x.toFixed(1)); coil.setAttribute("y2", p1.y.toFixed(1));
      coil.setAttribute("stroke", currentNeckWood === "rosewood" ? "#d97706" : "#71717a");
      coil.setAttribute("stroke-width", strokeW * 0.7);
      coil.setAttribute("stroke-dasharray", "2.2 1.4");
      coil.setAttribute("stroke-opacity", "0.62");
      fb.appendChild(coil);
    }
  }

  // Dynamic 3D String Vibration Layer
  const stringVibeLayer = document.createElementNS(ns, "g");
  stringVibeLayer.setAttribute("id", "fretboardStringVibeLayer");
  stringVibeLayer.style.pointerEvents = "none";
  fb.appendChild(stringVibeLayer);

  // Hybrid Hand Back Layer (Palm, Knuckles, and 2-Segment Finger Bones rendered UNDER note pucks)
  const handBackLayer = document.createElementNS(ns, "g");
  handBackLayer.setAttribute("id", "fretboardHandBackLayer");
  handBackLayer.style.pointerEvents = "none";
  fb.appendChild(handBackLayer);

  // ==============================================================
  // LAYER 5: Scale/Chord Notes as 3D Beveled Cylinder Pucks (Sorted Back -> Front)
  // ==============================================================
  const isChordMode = (guideMode === "chord");
  const isLickMode = (guideMode === "lick" && currentInstrument !== "bass");
  if (!isChordMode) {
    voicingMode = false;
    currentVoicing = null;
  }
  currentChordPcs = isChordMode ? getChordPcs(rootPc, chordTypeVal) : [];

  const activeLickSteps = (isLickMode && typeof getResolvedLickSteps === "function") ? getResolvedLickSteps() : [];
  const lickStepAtPos = new Map();
  activeLickSteps.forEach(st => {
    const k = `${st.s}_${st.fret}`;
    if (!lickStepAtPos.has(k)) lickStepAtPos.set(k, st);
  });

  const spiderRhythmRange = (appMode === "rhythm" && rhythmDrillId === "spider")
    ? (() => {
        const sf = Math.max(1, getFretBoxRange(rhythmBoxId)[0]);
        return [sf, Math.min(24, sf + 3)];
      })()
    : null;

  const puckRyScale = is3D ? Math.max(0.48, Math.abs(Math.cos(tiltRad)) * 0.84) : 1.0;

  for (let s = 0; s < numStrings; s++) {
    const openMidi = strings[s];

    for (let f = 0; f <= frets; f++) {
      const midi = openMidi + f;
      const notePc = pc(midi);
      const isRoot = (notePc === rootPc);
      const inCurrentScale = inScale(midi);
      const inCurrentChord = isChordMode && currentChordPcs.includes(notePc);
      const lickStepHere = lickStepAtPos.get(`${s}_${f}`) || null;
      const inSpiderDrill = spiderRhythmRange && f >= spiderRhythmRange[0] && f <= spiderRhythmRange[1];
      const inJamGuideHere = isJamPlaying && !isLickMode && jamGuideTonePcs.includes(notePc);
      const isVisibleTone = isChordMode
        ? inCurrentChord
        : (inCurrentScale || Boolean(lickStepHere) || Boolean(inSpiderDrill) || inJamGuideHere);

      let isVoicingNote = false;
      if (voicingMode && currentVoicing && currentInstrument !== "bass") {
        const targetFret = currentVoicing.frets[s];
        if (targetFret !== null && targetFret === f) isVoicingNote = true;
      }

      if (voicingMode && !isVoicingNote) continue;
      if (!isVisibleTone && !voicingMode) continue;

      const pBase = projectNote(s, f, is3D ? 2.2 : 0);
      const pTop = projectNote(s, f, is3D ? 7.2 : 0);
      const rx = (f >= 12 ? 9.2 : 10.2) * pTop.scale;
      const ry = rx * puckRyScale;
      const fingerNum = lickStepHere
        ? lickStepHere.finger
        : (inSpiderDrill ? Math.min(4, Math.max(1, f - spiderRhythmRange[0] + 1)) : getRecommendedFinger(s, f));

      const g = document.createElementNS(ns, "g");
      const earMask = (appMode === "ear" && window.StudioFeatures && window.StudioFeatures.ear)
        ? window.StudioFeatures.ear.shouldMaskPuck(s, f, midi, notePc, isRoot)
        : false;
      let classes = "note-dot";
      if (isRoot && !earMask) classes += " is-root";
      if (earMask) classes += " is-ear-masked";
      const interval = pc(midi - rootPc);
      if (currentInstrument === "bass" && interval === 7 && !earMask) classes += " is-fifth";

      g.setAttribute("class", classes);
      g.setAttribute("data-midi", midi);
      g.setAttribute("data-pc", notePc);
      g.setAttribute("data-str", s);
      g.setAttribute("data-fret", f);
      g.setAttribute("data-cx", pTop.cx.toFixed(1));
      g.setAttribute("data-cy", pTop.cy.toFixed(1));
      g.setAttribute("data-finger", fingerNum);

      let fill = isRoot ? "var(--root)" : "var(--tone)";
      let rimFill = isRoot ? "#991b1b" : "#0369a1";

      if (is3D) {
        const rim = document.createElementNS(ns, "ellipse");
        rim.setAttribute("class", "note-rim");
        rim.setAttribute("cx", pBase.cx.toFixed(1));
        rim.setAttribute("cy", (pBase.cy + 1.4).toFixed(1));
        rim.setAttribute("rx", rx.toFixed(1));
        rim.setAttribute("ry", ry.toFixed(1));
        rim.setAttribute("fill", rimFill);
        rim.setAttribute("stroke", "rgba(0,0,0,0.65)");
        rim.setAttribute("stroke-width", "1");
        g.appendChild(rim);
      }

      const cap = document.createElementNS(ns, "ellipse");
      cap.setAttribute("class", "note-cap");
      cap.setAttribute("cx", pTop.cx.toFixed(1));
      cap.setAttribute("cy", pTop.cy.toFixed(1));
      cap.setAttribute("rx", rx.toFixed(1));
      cap.setAttribute("ry", ry.toFixed(1));
      cap.setAttribute("fill", fill);
      if (labelMode === "finger") {
        cap.setAttribute("stroke", FINGER_COLORS[fingerNum] || "#ffffff");
        cap.setAttribute("stroke-width", "2.1");
      } else if (currentNeckWood === "maple") {
        cap.setAttribute("stroke", "#18181b");
        cap.setAttribute("stroke-width", "1.5");
      }
      g.appendChild(cap);

      const text = document.createElementNS(ns, "text");
      text.setAttribute("x", pTop.cx.toFixed(1));
      text.setAttribute("y", (pTop.cy + 3.4).toFixed(1));
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("fill", "#ffffff");
      text.setAttribute("font-size", `${((f >= 12 ? 9.2 : (labelMode === "finger" ? 10.6 : 10.0)) * pTop.scale).toFixed(1)}px`);
      text.setAttribute("font-weight", "bold");

      let label = NOTE[notePc];
      if (earMask) label = "?";
      else if (labelMode === "deg") label = DEG[interval];
      else if (labelMode === "finger") label = FINGER_BADGES[fingerNum] || String(fingerNum);
      text.textContent = label;
      g.appendChild(text);

      fb.appendChild(g);
      fretboardNoteElements.push(g);
    }
  }

  // Hybrid Hand Tip Layer (Fingertip Pads, Nail Crescents, Barre Bars)
  const handTipLayer = document.createElementNS(ns, "g");
  handTipLayer.setAttribute("id", "fretboardHandTipLayer");
  handTipLayer.style.pointerEvents = "none";
  fb.appendChild(handTipLayer);

  const approachRing = document.createElementNS(ns, "ellipse");
  approachRing.setAttribute("id", "rhythmApproachRing");
  approachRing.setAttribute("class", "rhythm-approach-ring");
  approachRing.style.display = "none";
  fb.appendChild(approachRing);

  // On-Fretboard Rhythm Front Layer (3D Z-Pillar, Trajectory Arc + Ground Shadow, Orb, Popups)
  const rhythmFrontLayer = document.createElementNS(ns, "g");
  rhythmFrontLayer.setAttribute("id", "fretboardRhythmFrontLayer");
  rhythmFrontLayer.style.pointerEvents = "none";
  fb.appendChild(rhythmFrontLayer);

  // 3D Camera Orbit Axis Gizmo in top-right corner when Detailed Coach HUD is enabled
  if (is3D && showDetailedCoachHud) {
    const gx = 1016, gy = 40;
    const gBox = document.createElementNS(ns, "g");
    gBox.setAttribute("opacity", "0.9");
    gBox.style.pointerEvents = "none";
    const bg = document.createElementNS(ns, "circle");
    bg.setAttribute("cx", gx); bg.setAttribute("cy", gy); bg.setAttribute("r", "24");
    bg.setAttribute("fill", "rgba(16,16,20,0.8)"); bg.setAttribute("stroke", "#2e2e38"); bg.setAttribute("stroke-width", "1.2");
    gBox.appendChild(bg);

    const ring = document.createElementNS(ns, "ellipse");
    ring.setAttribute("cx", gx); ring.setAttribute("cy", gy);
    ring.setAttribute("rx", "17"); ring.setAttribute("ry", (17 * Math.max(0.35, Math.abs(Math.cos(tiltRad)))).toFixed(1));
    ring.setAttribute("fill", "none"); ring.setAttribute("stroke", "#38bdf8");
    ring.setAttribute("stroke-width", "1"); ring.setAttribute("stroke-dasharray", "3 2"); ring.setAttribute("opacity", "0.65");
    gBox.appendChild(ring);

    const axes = [
      [gx + 15 * Math.cos(yawRad), gy + 15 * Math.sin(yawRad) * Math.cos(tiltRad), "#ef4444"],
      [gx, gy - 16 * Math.sin(tiltRad), "#22c55e"],
      [gx - 12 * Math.sin(yawRad), gy + 12 * Math.cos(yawRad) * Math.cos(tiltRad), "#38bdf8"]
    ];
    axes.forEach(([ax, ay, col]) => {
      const ln = document.createElementNS(ns, "line");
      ln.setAttribute("x1", gx); ln.setAttribute("y1", gy);
      ln.setAttribute("x2", ax.toFixed(1)); ln.setAttribute("y2", ay.toFixed(1));
      ln.setAttribute("stroke", col); ln.setAttribute("stroke-width", "2"); ln.setAttribute("stroke-linecap", "round");
      gBox.appendChild(ln);
    });
    fb.appendChild(gBox);
  }
}

function updateStringVibrationOverlay(rNow) {
  const layer = $("fretboardStringVibeLayer");
  if (!layer || !fretboardGeom || fretboardGeom.isWebGL) return;
  layer.innerHTML = "";
  if (!fretboardGeom.is3D) return;

  let activeS = null, activeFret = 0, vibeColor = currentNeckWood === "maple" ? "#1d4ed8" : "#facc15";
  if (appMode === "rhythm" && rNow) {
    activeS = rNow.s;
    activeFret = rNow.fret;
    vibeColor = currentNeckWood === "maple" ? "#1d4ed8" : (FINGER_COLORS[rNow.finger] || "#facc15");
  } else if (litPcs.length > 0) {
    const hitDot = fretboardNoteElements.find(g => litPcs.includes(parseInt(g.getAttribute("data-pc"), 10)));
    if (hitDot) {
      activeS = parseInt(hitDot.getAttribute("data-str"), 10);
      activeFret = parseInt(hitDot.getAttribute("data-fret"), 10);
      vibeColor = currentNeckWood === "maple" ? "#1d4ed8" : "#38bdf8";
    }
  }
  if (activeS === null || activeS === undefined) return;

  const { project3D, wxAtRatio, strYWorld, ratioOfFret } = fretboardGeom;
  const ns = "http://www.w3.org/2000/svg";
  const tStart = activeFret <= 0 ? 0 : (ratioOfFret(activeFret - 1) + ratioOfFret(activeFret)) / 2;
  const wxStart = wxAtRatio(tStart), wxEnd = wxAtRatio(1);

  let dTop = "", dBot = "";
  const steps = 16;
  for (let k = 0; k <= steps; k++) {
    const u = k / steps;
    const t = tStart + (1 - tStart) * u;
    const wx = wxStart + (wxEnd - wxStart) * u;
    const wy = strYWorld(activeS, t);
    const amp = Math.sin(u * Math.PI) * 5.2;
    const ptT = project3D(wx, wy, 4.5 + amp);
    const ptB = project3D(wx, wy, 4.5 - amp);
    dTop += (k === 0 ? "M " : "L ") + `${ptT.x.toFixed(1)} ${ptT.y.toFixed(1)} `;
    dBot += (k === 0 ? "M " : "L ") + `${ptB.x.toFixed(1)} ${ptB.y.toFixed(1)} `;
  }
  const pT = document.createElementNS(ns, "path");
  pT.setAttribute("d", dTop); pT.setAttribute("fill", "none");
  pT.setAttribute("stroke", vibeColor); pT.setAttribute("stroke-width", "2.1"); pT.setAttribute("opacity", "0.75");
  layer.appendChild(pT);

  const pB = document.createElementNS(ns, "path");
  pB.setAttribute("d", dBot); pB.setAttribute("fill", "none");
  pB.setAttribute("stroke", "#38bdf8"); pB.setAttribute("stroke-width", "2.1"); pB.setAttribute("opacity", "0.68");
  layer.appendChild(pB);
}

function syncWebGL3DFretboard(nowRel = 0) {
  if (!fb3dEngine || !fb3dEngine.ready || !fretboardGeom || !fretboardGeom.isWebGL) return;

  const isChordVoicingActive = (guideMode === "chord" && voicingMode && currentVoicing && currentInstrument !== "bass");
  const isLickHandActive = (guideMode === "lick" && currentInstrument !== "bass");
  const showHand = (currentInstrument !== "bass") && (
    fretboardGeom.is3D ||
    (appMode === "rhythm") ||
    (labelMode === "finger") ||
    isChordVoicingActive ||
    isLickHandActive ||
    (hoveredFretNote !== null)
  );

  const activeBoxId = appMode === "rhythm" ? rhythmBoxId : (practiceBoxId === "all" ? "box1" : practiceBoxId);
  const [boxMin, boxMax] = getFretBoxRange(activeBoxId);
  const numStrings = strings.length;
  const frets = fretboardGeom.frets || 24;

  const activeNotes = [];
  let visionIsBarre = false;
  let primaryActive = null;

  if (isRhythmPlaying && rhythmCurrentTarget) {
    primaryActive = rhythmCurrentTarget;
    activeNotes.push({
      string: rhythmCurrentTarget.s + 1,
      fret: rhythmCurrentTarget.fret,
      finger: rhythmCurrentTarget.finger || 1,
    });
  } else if (isChordVoicingActive) {
    const f1Frets = [];
    for (let s = 0; s < numStrings; s++) {
      const f = currentVoicing.frets[s];
      if (f === null || f === undefined || f < 0) continue;
      const fNum = (currentVoicing.fingers && currentVoicing.fingers[s]) ? currentVoicing.fingers[s] : getRecommendedFinger(s, f);
      if (f > 0 && fNum === 1) f1Frets.push(f);
      activeNotes.push({
        string: s + 1,
        fret: f,
        finger: fNum,
      });
    }
    if (f1Frets.length >= 2) {
      const minF = Math.min(...f1Frets);
      if (f1Frets.filter(x => x === minF).length >= 2) {
        visionIsBarre = true;
        activeNotes.forEach(n => {
          if (n.fret === minF && n.finger === 1) n.is_barre = true;
        });
      }
    }
    primaryActive = hoveredFretNote || activeNotes.find(n => n.fret > 0) || activeNotes[0] || null;
  } else if (appMode === "rhythm") {
    const previewChart = getCachedRhythmPreviewChart();
    const cand = hoveredFretNote || previewChart[0] || null;
    if (cand) {
      primaryActive = cand;
      activeNotes.push({ string: cand.s + 1, fret: cand.fret, finger: cand.finger || 1 });
    }
  } else if (hoveredFretNote) {
    primaryActive = hoveredFretNote;
    activeNotes.push({
      string: hoveredFretNote.s + 1,
      fret: hoveredFretNote.fret,
      finger: hoveredFretNote.finger || 1,
    });
  } else if (isLickHandActive && typeof getResolvedLickSteps === "function") {
    const lSteps = getResolvedLickSteps();
    const sIdx = isLickChallengeActive
      ? Math.min(lickChallengeStepIdx, Math.max(0, lSteps.length - 1))
      : Math.min(lickPreviewStepIdx, Math.max(0, lSteps.length - 1));
    const st = lSteps[sIdx] || lSteps[0] || null;
    if (st) {
      primaryActive = st;
      activeNotes.push({ string: st.s + 1, fret: st.fret, finger: st.finger || 1 });
    }
  } else if (litPcs && litPcs.length > 0) {
    const playedPc = litPcs[0];
    const matchDot = fretboardNoteElements.find(g => parseInt(g.getAttribute("data-pc"), 10) === playedPc);
    if (matchDot) {
      const s = parseInt(matchDot.getAttribute("data-str"), 10);
      const fret = parseInt(matchDot.getAttribute("data-fret"), 10);
      const finger = parseInt(matchDot.getAttribute("data-finger"), 10);
      primaryActive = { s, fret, finger, pc: playedPc };
      activeNotes.push({ string: s + 1, fret, finger: finger || 1 });
    }
  } else if (selectedTheoryPc !== null) {
    const bStart = Math.max(1, boxMin === 0 ? 1 : boxMin);
    const bEnd = Math.min(frets, Math.max(bStart + 3, boxMax));
    const strPref = [2, 3, 1, 4, 5, 0].filter(s => s < numStrings);
    let selCand = null;
    for (const s of strPref) {
      for (let f = bStart; f <= bEnd; f++) {
        if (pc(strings[s] + f) === selectedTheoryPc) {
          const recF = getRecommendedFinger(s, f, activeBoxId);
          selCand = { s, fret: f, finger: (recF >= 1 && recF <= 4) ? recF : 1, pc: selectedTheoryPc };
          break;
        }
      }
      if (selCand) break;
    }
    if (selCand) {
      primaryActive = selCand;
      activeNotes.push({ string: selCand.s + 1, fret: selCand.fret, finger: selCand.finger });
    }
  }

  // Idle 3D Coach Preview on guitar so hand shows naturally inside active box
  if (!primaryActive && !isChordVoicingActive && showHand) {
    const bStart = Math.max(1, boxMin === 0 ? 1 : boxMin);
    const bEnd = Math.min(frets, Math.max(bStart + 3, boxMax));
    const strPref = [2, 3, 1, 4, 5, 0].filter(s => s < numStrings);
    let bestCand = null;
    for (const wantRoot of [true, false]) {
      for (const s of strPref) {
        for (let f = bStart; f <= bEnd; f++) {
          const m = strings[s] + f;
          if (!inScale(m)) continue;
          const p = pc(m);
          if (wantRoot && p !== rootPc) continue;
          const recF = getRecommendedFinger(s, f, activeBoxId);
          bestCand = { s, fret: f, finger: (recF >= 1 && recF <= 4) ? recF : 1, pc: p, isIdlePreview: true };
          break;
        }
        if (bestCand) break;
      }
      if (bestCand) break;
    }
    if (bestCand) {
      primaryActive = bestCand;
      activeNotes.push({ string: bestCand.s + 1, fret: bestCand.fret, finger: bestCand.finger });
    }
  }

  if (primaryActive) {
    const sIdx = primaryActive.s !== undefined ? primaryActive.s : (primaryActive.string - 1);
    const fVal = primaryActive.fret;
    lastCoachActiveTarget = {
      s: sIdx,
      fret: fVal,
      finger: primaryActive.finger,
      pc: primaryActive.pc !== undefined ? primaryActive.pc : (strings[sIdx] !== undefined ? pc(strings[sIdx] + fVal) : 0),
      midi: (strings[sIdx] !== undefined && fVal !== undefined) ? (strings[sIdx] + fVal) : primaryActive.midi,
    };
  } else {
    lastCoachActiveTarget = null;
  }

  // Build 3D puck descriptors directly from current fretboardNoteElements
  const pucks = [];
  for (let i = 0; i < fretboardNoteElements.length; i++) {
    const g = fretboardNoteElements[i];
    const s = parseInt(g.getAttribute("data-str"), 10);
    const fret = parseInt(g.getAttribute("data-fret"), 10);
    const fingerNum = parseInt(g.getAttribute("data-finger"), 10);
    const tEl = g.querySelector("text");
    pucks.push({
      s,
      fret,
      label: tEl ? tEl.textContent : "",
      isRoot: g.classList.contains("is-root"),
      isLit: g.classList.contains("is-lit"),
      isJamGuide: g.classList.contains("is-jam-guide") || g.classList.contains("is-jam-root"),
      isRhythmNow: g.classList.contains("is-rhythm-target"),
      isRhythmNext: g.classList.contains("is-rhythm-next"),
      isBoxDim: g.classList.contains("is-box-dim"),
      fingerColor: (labelMode === "finger" && FINGER_COLORS[fingerNum]) ? FINGER_COLORS[fingerNum] : null,
    });
  }

  fb3dEngine.setMaxFrets(frets);
  fb3dEngine.setNumStrings(numStrings);
  if (typeof fb3dEngine.setGuitarType === "function") fb3dEngine.setGuitarType(currentGuitarBody);
  else fb3dEngine.guitarType = currentGuitarBody;
  fb3dEngine.wood = currentNeckWood;
  fb3dEngine.leftHand = isLeftHand;
  fb3dEngine.capoFret = currentInstrument === "bass" ? 0 : capoFret;
  fb3dEngine.tiltDeg = fbTiltDeg;
  fb3dEngine.yawDeg = fbYawDeg;
  fb3dEngine.zoom = fbZoom;
  fb3dEngine.panX = fbPanX;
  fb3dEngine.panY = fbPanY;
  fb3dEngine.hudMode = coachHudMode;
  if (typeof fb3dEngine.setHandOpacity === "function") fb3dEngine.setHandOpacity(currentHandOpacity);
  else fb3dEngine.handOpacity = currentHandOpacity;

  fb3dEngine.render({
    activeNotes,
    pucks,
    tuningMidi: strings,
    guitarType: currentGuitarBody,
    handOpacity: currentHandOpacity,
    tSec: nowRel || (performance.now() * 0.001),
    isPlaying: isRhythmPlaying || isAutoDemoPlaying || litPcs.length > 0,
    showHand,
    visionIsBarre,
    visionFretWindow: [Math.max(1, boxMin === 0 ? 1 : boxMin), Math.min(frets, boxMax)],
    labels: {
      thumbGrip: t("thumbGripNeck"),
      thumbBehind: t("thumbBehindNeck"),
    },
  });
}

function renderFretboardHandOverlay(nowRel = 0) {
  if (fretboardGeom && fretboardGeom.isWebGL && fb3dEngine && fb3dEngine.ready) {
    syncWebGL3DFretboard(nowRel);
    return;
  }
  const behindLayer = $("fretboardHandBehindNeckLayer");
  const backLayer = $("fretboardHandBackLayer");
  const tipLayer = $("fretboardHandTipLayer");
  const fb = $("fb");
  if (!backLayer || !tipLayer || !fretboardGeom) return;

  if (behindLayer) behindLayer.innerHTML = "";
  backLayer.innerHTML = "";
  tipLayer.innerHTML = "";

  const isChordVoicingActive = (guideMode === "chord" && voicingMode && currentVoicing && currentInstrument !== "bass");
  const isLickHandActive = (guideMode === "lick" && currentInstrument !== "bass");
  const shouldShowHand = (fretboardGeom.is3D && currentInstrument !== "bass") || (appMode === "rhythm") || (labelMode === "finger") || isChordVoicingActive || isLickHandActive || (hoveredFretNote !== null);

  if (fb) {
    fb.querySelectorAll(".fret-num").forEach(el => {
      el.removeAttribute("data-inbox");
      el.style.fill = "";
      el.style.fontWeight = "";
    });
  }
  if (!shouldShowHand) {
    lastCoachActiveTarget = null;
    return;
  }

  const {
    W = 1060, H = 430, frets, numStrings, dirSign = 1, neckHalfLen = 370,
    project3D, projectNote, noteWorldCoord, wxAtRatio, halfNeckAt, strYWorld, ratioOfFret,
    is3D, tiltRad
  } = fretboardGeom;
  const ns = "http://www.w3.org/2000/svg";
  const zNoteTop = is3D ? 7.2 : 0;
  const ryScale3d = is3D ? Math.max(0.48, Math.abs(Math.cos(tiltRad)) * 0.84) : 1.0;

  const svgEl = (tag, attrs, parent) => {
    const node = document.createElementNS(ns, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  };

  // Highlight active box range or fall back cleanly for Scale / Chord / Rhythm
  const activeBoxId = appMode === "rhythm" ? rhythmBoxId : (practiceBoxId === "all" ? "box1" : practiceBoxId);
  let [boxMin, boxMax] = getFretBoxRange(activeBoxId);

  // 1. Determine active finger target(s), next target, and optional Barre chord info
  const activeByFinger = { 1: null, 2: null, 3: null, 4: null };
  let primaryActive = null;
  let nextTarget = null;
  let barreInfo = null; // { fret, minS, maxS, finger: 1 }
  let openStringTarget = null;

  if (isRhythmPlaying) {
    primaryActive = rhythmCurrentTarget;
    nextTarget = rhythmNextTarget;
    if (primaryActive) {
      if (primaryActive.fret === 0) openStringTarget = primaryActive;
      else if (primaryActive.finger >= 1 && primaryActive.finger <= 4) activeByFinger[primaryActive.finger] = primaryActive;
    }
  } else if (isChordVoicingActive) {
    const f1Strings = [];
    let f1Fret = null;
    for (let s = 0; s < numStrings; s++) {
      const f = currentVoicing.frets[s];
      if (f === null || f === undefined || f <= 0) continue;
      const fNum = (currentVoicing.fingers && currentVoicing.fingers[s]) ? currentVoicing.fingers[s] : getRecommendedFinger(s, f);
      if (fNum === 1) {
        f1Strings.push(s);
        f1Fret = f;
      }
      if (fNum >= 1 && fNum <= 4) {
        if (!activeByFinger[fNum] || s > activeByFinger[fNum].s) {
          activeByFinger[fNum] = { s, fret: f, finger: fNum, pc: pc(strings[s] + f) };
        }
      }
    }
    if (f1Strings.length >= 2 && f1Fret > 0) {
      barreInfo = {
        fret: f1Fret,
        minS: Math.min(...f1Strings),
        maxS: Math.max(...f1Strings),
        finger: 1
      };
    }
    if (hoveredFretNote) {
      primaryActive = hoveredFretNote;
      if (hoveredFretNote.fret > 0 && hoveredFretNote.finger >= 1 && hoveredFretNote.finger <= 4) {
        activeByFinger[hoveredFretNote.finger] = hoveredFretNote;
      }
    } else if (litPcs && litPcs.length > 0) {
      const playedPc = litPcs[0];
      for (let s = numStrings - 1; s >= 0; s--) {
        const f = currentVoicing.frets[s];
        if (f === null || f === undefined || f < 0) continue;
        if (pc(strings[s] + f) === playedPc) {
          const fNum = (currentVoicing.fingers && currentVoicing.fingers[s]) ? currentVoicing.fingers[s] : getRecommendedFinger(s, f);
          primaryActive = { s, fret: f, finger: fNum, pc: playedPc };
          break;
        }
      }
    } else if (selectedTheoryPc !== null) {
      for (let s = numStrings - 1; s >= 0; s--) {
        const f = currentVoicing.frets[s];
        if (f === null || f === undefined || f < 0) continue;
        if (pc(strings[s] + f) === selectedTheoryPc) {
          const fNum = (currentVoicing.fingers && currentVoicing.fingers[s]) ? currentVoicing.fingers[s] : getRecommendedFinger(s, f);
          primaryActive = { s, fret: f, finger: fNum, pc: selectedTheoryPc };
          break;
        }
      }
    }
  } else if (appMode === "rhythm") {
    const previewChart = getCachedRhythmPreviewChart();
    primaryActive = hoveredFretNote || previewChart[0] || null;
    nextTarget = hoveredFretNote ? null : (previewChart[1] || null);
    if (primaryActive) {
      if (primaryActive.fret === 0) openStringTarget = primaryActive;
      else if (primaryActive.finger >= 1 && primaryActive.finger <= 4) activeByFinger[primaryActive.finger] = primaryActive;
    }
  } else if (hoveredFretNote) {
    primaryActive = hoveredFretNote;
    if (primaryActive.fret === 0) openStringTarget = primaryActive;
    else if (primaryActive.finger >= 1 && primaryActive.finger <= 4) activeByFinger[primaryActive.finger] = primaryActive;
  } else if (isLickHandActive && typeof getResolvedLickSteps === "function") {
    const lSteps = getResolvedLickSteps();
    const sIdx = isLickChallengeActive
      ? Math.min(lickChallengeStepIdx, Math.max(0, lSteps.length - 1))
      : Math.min(lickPreviewStepIdx, Math.max(0, lSteps.length - 1));
    primaryActive = lSteps[sIdx] || lSteps[0] || null;
    nextTarget = lSteps[sIdx + 1] || null;
    if (primaryActive) {
      if (primaryActive.fret === 0) openStringTarget = primaryActive;
      else if (primaryActive.finger >= 1 && primaryActive.finger <= 4) activeByFinger[primaryActive.finger] = primaryActive;
    }
  } else if (litPcs && litPcs.length > 0) {
    const playedPc = litPcs[0];
    const matchDot = fretboardNoteElements.find(g => parseInt(g.getAttribute("data-pc"), 10) === playedPc);
    if (matchDot) {
      const s = parseInt(matchDot.getAttribute("data-str"), 10);
      const fret = parseInt(matchDot.getAttribute("data-fret"), 10);
      const finger = parseInt(matchDot.getAttribute("data-finger"), 10);
      primaryActive = { s, fret, finger, pc: playedPc };
      if (fret === 0) openStringTarget = primaryActive;
      else if (finger >= 1 && finger <= 4) activeByFinger[finger] = primaryActive;
    }
  } else if (selectedTheoryPc !== null) {
    const bStart = Math.max(1, boxMin === 0 ? 1 : boxMin);
    const bEnd = Math.min(frets, Math.max(bStart + 3, boxMax));
    const strPref = [2, 3, 1, 4, 5, 0].filter(s => s < numStrings);
    let selCand = null;
    for (const s of strPref) {
      for (let f = bStart; f <= bEnd; f++) {
        if (pc(strings[s] + f) === selectedTheoryPc) {
          const recF = getRecommendedFinger(s, f, activeBoxId);
          selCand = { s, fret: f, finger: (recF >= 1 && recF <= 4) ? recF : 1, pc: selectedTheoryPc };
          break;
        }
      }
      if (selCand) break;
    }
    if (!selCand) {
      const matchDot = fretboardNoteElements.find(g => parseInt(g.getAttribute("data-pc"), 10) === selectedTheoryPc);
      if (matchDot) {
        const s = parseInt(matchDot.getAttribute("data-str"), 10);
        const fret = parseInt(matchDot.getAttribute("data-fret"), 10);
        const finger = parseInt(matchDot.getAttribute("data-finger"), 10);
        selCand = { s, fret, finger, pc: selectedTheoryPc };
      }
    }
    if (selCand) {
      primaryActive = selCand;
      if (selCand.fret === 0) openStringTarget = primaryActive;
      else if (selCand.finger >= 1 && selCand.finger <= 4) activeByFinger[selCand.finger] = primaryActive;
    }
  }

  // Idle 3D Coach Preview: find a natural scale/root position inside active box so the 3D hand displays cleanly on load
  if (!primaryActive && !isChordVoicingActive) {
    const bStart = Math.max(1, boxMin === 0 ? 1 : boxMin);
    const bEnd = Math.min(frets, Math.max(bStart + 3, boxMax));
    const strPref = [2, 3, 1, 4, 5, 0].filter(s => s < numStrings);
    let bestCand = null;
    for (const wantRoot of [true, false]) {
      for (const s of strPref) {
        for (let f = bStart; f <= bEnd; f++) {
          const m = strings[s] + f;
          if (!inScale(m)) continue;
          const p = pc(m);
          if (wantRoot && p !== rootPc) continue;
          const recF = getRecommendedFinger(s, f, activeBoxId);
          bestCand = { s, fret: f, finger: (recF >= 1 && recF <= 4) ? recF : 1, pc: p, isIdlePreview: true };
          break;
        }
        if (bestCand) break;
      }
      if (bestCand) break;
    }
    if (bestCand) {
      primaryActive = bestCand;
      activeByFinger[bestCand.finger] = bestCand;
      for (let nf = bestCand.fret + 1; nf <= bEnd; nf++) {
        if (inScale(strings[bestCand.s] + nf)) {
          const recN = getRecommendedFinger(bestCand.s, nf, activeBoxId);
          nextTarget = { s: bestCand.s, fret: nf, finger: (recN >= 1 && recN <= 4) ? recN : Math.min(4, bestCand.finger + 1), pc: pc(strings[bestCand.s] + nf) };
          break;
        }
      }
    }
  }

  // Record resolved target for live Music Theory Coach
  if (primaryActive) {
    lastCoachActiveTarget = {
      ...primaryActive,
      midi: (strings[primaryActive.s] !== undefined && primaryActive.fret !== undefined)
        ? (strings[primaryActive.s] + primaryActive.fret)
        : primaryActive.midi
    };
  } else if (isChordVoicingActive) {
    let chordCand = null;
    for (const wantRoot of [true, false]) {
      for (let s = numStrings - 1; s >= 0; s--) {
        const f = currentVoicing.frets[s];
        if (f === null || f === undefined || f < 0) continue;
        const m = strings[s] + f;
        if (wantRoot && pc(m) !== rootPc) continue;
        const fNum = (currentVoicing.fingers && currentVoicing.fingers[s]) ? currentVoicing.fingers[s] : getRecommendedFinger(s, f);
        chordCand = { s, fret: f, finger: fNum, pc: pc(m), midi: m };
        break;
      }
      if (chordCand) break;
    }
    lastCoachActiveTarget = chordCand;
  } else {
    lastCoachActiveTarget = null;
  }

  // 2. Compute Target 4-Fret Hand Anchor (Fret of Index Finger ①)
  let targetAnchorFret = Math.max(1, boxMin === 0 ? 1 : boxMin);
  if (isChordVoicingActive) {
    const validFrets = currentVoicing.frets.filter(f => f !== null && f > 0);
    if (validFrets.length > 0) {
      targetAnchorFret = Math.max(1, Math.min(frets - 3, Math.min(...validFrets)));
    }
  } else if (primaryActive && primaryActive.fret > 0 && primaryActive.finger >= 1) {
    targetAnchorFret = Math.max(1, Math.min(frets - 3, primaryActive.fret - (primaryActive.finger - 1)));
  }

  if (handAnchorFretSmoothed === null || !isRhythmPlaying) {
    handAnchorFretSmoothed = targetAnchorFret;
  } else {
    handAnchorFretSmoothed += (targetAnchorFret - handAnchorFretSmoothed) * 0.25;
  }

  const anchorF = handAnchorFretSmoothed;
  const minDispF = Math.round(anchorF);
  const maxDispF = Math.min(frets, minDispF + 3);

  // Highlight active fret numbers in top rail (3D)
  if (fb && is3D) {
    fb.querySelectorAll(".fret-num").forEach(el => {
      const fVal = parseInt(el.getAttribute("data-fret"), 10);
      if (fVal >= minDispF && fVal <= maxDispF) {
        el.style.fill = "#7dd3fc";
        el.style.fontWeight = "800";
      }
    });
  }

  // Smooth continuous fret coordinate helper supporting negative frets (below nut) and > frets
  const firstCellCenterT = (ratioOfFret(0) + ratioOfFret(1)) * 0.5;
  const lastCellCenterT = (ratioOfFret(frets - 1) + ratioOfFret(frets)) * 0.5;
  const lastCellStepT = lastCellCenterT - (ratioOfFret(frets - 2) + ratioOfFret(frets - 1)) * 0.5;
  const fretCoord = (sIdx, fCont) => {
    if (fCont < 0) {
      const t = fCont * firstCellCenterT;
      return { wx: wxAtRatio(t), wy: strYWorld(sIdx, Math.max(0, t)), t };
    }
    if (fCont > frets) {
      const t = lastCellCenterT + (fCont - frets) * lastCellStepT;
      return { wx: wxAtRatio(t), wy: strYWorld(sIdx, Math.min(1, t)), t };
    }
    return noteWorldCoord(sIdx, fCont);
  };

  // Scale digit radii gently with local fret width while preserving natural human thickness
  const anchorInt = Math.max(1, Math.min(frets - 1, Math.round(anchorF)));
  const localFretSpan = Math.abs(wxAtRatio(ratioOfFret(anchorInt)) - wxAtRatio(ratioOfFret(anchorInt - 1)));
  const rScale = Math.max(0.78, Math.min(1.04, localFretSpan / 58));
  const wScale = 0.52 + 0.48 * rScale;

  // 3. Twist-Free Tangent-Capsule & Joint-Sphere Union + Smooth Bezier Helpers
  const drawCapsuleSegment = (parent, p1, r1, p2, r2, fill) => {
    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    const d = Math.hypot(dx, dy);
    if (d > Math.abs(r1 - r2) + 0.25) {
      const ux = dx / d, uy = dy / d, vx = -uy, vy = ux;
      const cosB = Math.max(-0.98, Math.min(0.98, (r1 - r2) / d));
      const sinB = Math.sqrt(Math.max(0, 1 - cosB * cosB));
      const n1x = ux * cosB + vx * sinB, n1y = uy * cosB + vy * sinB;
      const n2x = ux * cosB - vx * sinB, n2y = uy * cosB - vy * sinB;
      svgEl("polygon", {
        points: `${(p1.x + r1 * n1x).toFixed(1)},${(p1.y + r1 * n1y).toFixed(1)} ${(p2.x + r2 * n1x).toFixed(1)},${(p2.y + r2 * n1y).toFixed(1)} ${(p2.x + r2 * n2x).toFixed(1)},${(p2.y + r2 * n2y).toFixed(1)} ${(p1.x + r1 * n2x).toFixed(1)},${(p1.y + r1 * n2y).toFixed(1)}`,
        fill
      }, parent);
    }
    svgEl("circle", { cx: p1.x.toFixed(1), cy: p1.y.toFixed(1), r: Math.max(0.5, r1).toFixed(1), fill }, parent);
    svgEl("circle", { cx: p2.x.toFixed(1), cy: p2.y.toFixed(1), r: Math.max(0.5, r2).toFixed(1), fill }, parent);
  };

  const drawUnifiedChain = (parentGroup, projPts, fillMain, rimColor, rimW) => {
    if (rimW > 0 && rimColor) {
      for (let i = 0; i < projPts.length - 1; i++) {
        drawCapsuleSegment(parentGroup, projPts[i], projPts[i].pr + rimW, projPts[i + 1], projPts[i + 1].pr + rimW, rimColor);
      }
    }
    for (let i = 0; i < projPts.length - 1; i++) {
      drawCapsuleSegment(parentGroup, projPts[i], projPts[i].pr, projPts[i + 1], projPts[i + 1].pr, fillMain);
    }
  };

  const smoothPath2D = (pts, closed = false) => {
    if (!pts || pts.length < 2) return "";
    const n = pts.length;
    const getP = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} `;
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = getP(i - 1), p1 = getP(i), p2 = getP(i + 1), p3 = getP(i + 2);
      const cp1x = p1.x + (p2.x - p0.x) / 6, cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6, cp2y = p2.y - (p3.y - p1.y) / 6;
      d += `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} `;
    }
    return closed ? d + "Z" : d;
  };

  // 4. Plan Finger Targets & Anatomical MCP Knuckle Bridge BEFORE drawing dorsal bridge
  const fingerPlans = {};
  const sameFretGroups = {};

  for (let fIdx = 1; fIdx <= 4; fIdx++) {
    const activeTarget = activeByFinger[fIdx];
    const isBarreF1 = (fIdx === 1 && !!barreInfo);
    const isActive = isBarreF1 || !!(activeTarget && activeTarget.fret > 0);
    if (isActive) {
      if (isBarreF1) {
        fingerPlans[fIdx] = {
          id: fIdx,
          isActive: true,
          isBarreF1: true,
          tipF: barreInfo.fret,
          tipS: barreInfo.maxS
        };
      } else {
        const fKey = activeTarget.fret;
        if (!sameFretGroups[fKey]) sameFretGroups[fKey] = [];
        sameFretGroups[fKey].push({ id: fIdx, target: activeTarget });
      }
    } else {
      fingerPlans[fIdx] = { id: fIdx, isActive: false, isBarreF1: false };
    }
  }

  Object.keys(sameFretGroups).forEach(fKey => {
    const grp = sameFretGroups[fKey].sort((a, b) => a.id - b.id);
    const fretVal = Number(fKey);
    if (grp.length >= 2) {
      grp.forEach((item, idxInGrp) => {
        const pos = idxInGrp - (grp.length - 1) * 0.5;
        const spread = grp.length >= 3 ? 0.16 : 0.12;
        fingerPlans[item.id] = {
          id: item.id,
          isActive: true,
          isBarreF1: false,
          tipF: Math.max(0.55, Math.min(frets, fretVal + pos * spread)),
          tipS: item.target.s
        };
      });
    } else {
      const item = grp[0];
      fingerPlans[item.id] = {
        id: item.id,
        isActive: true,
        isBarreF1: false,
        tipF: item.target.fret,
        tipS: item.target.s
      };
    }
  });

  // Pass 2: Unused (!isActive) fingers hover naturally at normal length over middle strings
  const activeList = [1, 2, 3, 4].filter(id => fingerPlans[id].isActive).map(id => fingerPlans[id]);
  const meanActiveS = activeList.length > 0
    ? activeList.reduce((acc, p) => acc + p.tipS, 0) / activeList.length
    : 2.2;
  const hoverS = Math.max(1.8, Math.min(numStrings - 1.7, meanActiveS * 0.62 + 0.85));

  for (let fIdx = 1; fIdx <= 4; fIdx++) {
    const plan = fingerPlans[fIdx];
    if (plan.isActive) continue;
    const lo = activeList.filter(a => a.id < fIdx).pop() || null;
    const hi = activeList.find(a => a.id > fIdx) || null;
    if (lo && hi) {
      const frac = (fIdx - lo.id) / (hi.id - lo.id);
      plan.tipF = lo.tipF + (hi.tipF - lo.tipF) * frac;
    } else if (lo) {
      plan.tipF = Math.min(frets, lo.tipF + (fIdx - lo.id) * 0.82);
    } else if (hi) {
      plan.tipF = Math.max(0.65, hi.tipF - (hi.id - fIdx) * 0.82);
    } else {
      plan.tipF = Math.min(frets, anchorF + (fIdx - 1) * 0.82);
    }
    plan.tipS = hoverS;
  }

  // Compute 21-Joint Anthropometric Skeleton, GuiFiR Posture Prior & Tendon-Coupled 3-Bone IK
  const tipMinF = Math.min(fingerPlans[1].tipF, fingerPlans[2].tipF, fingerPlans[3].tipF, fingerPlans[4].tipF);
  const tipMaxF = Math.max(fingerPlans[1].tipF, fingerPlans[2].tipF, fingerPlans[3].tipF, fingerPlans[4].tipF);
  const mcpCenterF = Math.max(0.55, Math.min(frets - 0.5, (tipMinF + tipMaxF) * 0.5 + 0.08));
  const fcCenter = fretCoord(0, mcpCenterF);
  const reachRatio = barreInfo
    ? 0.48
    : Math.max(0, Math.min(1, meanActiveS / Math.max(1, numStrings - 1)));
  const reachShiftWy = (-4.5 + 16.0 * reachRatio) * rScale;

  const fcSpan1 = fretCoord(0, fingerPlans[1].tipF);
  const fcSpan4 = fretCoord(0, fingerPlans[4].tipF);
  const spanWx = Math.abs(fcSpan4.wx - fcSpan1.wx);
  const mcpStepWx = Math.max(25.0 * rScale, Math.min(30.0 * rScale, spanWx / 2.85));

  const mcpIndexOffset = [0, -1.46, -0.48, 0.48, 1.44];
  const mcpWyArch = [0, -7.5, -10.0, -7.0, -3.5];
  const mcpNodes = {};

  for (let fIdx = 1; fIdx <= 4; fIdx++) {
    const plan = fingerPlans[fIdx];
    const fcTip = fretCoord(plan.tipS, plan.tipF);
    const nomWx = fcCenter.wx + dirSign * mcpIndexOffset[fIdx] * mcpStepWx;
    const mcpWx = plan.isBarreF1
      ? fretCoord(0, barreInfo.fret - 0.06).wx
      : (nomWx + 0.16 * (fcTip.wx - nomWx));
    const tApprox = Math.max(0, Math.min(1, (mcpWx / dirSign + neckHalfLen) / (neckHalfLen * 2)));
    const hwHere = halfNeckAt(tApprox);
    const mcpWy = -hwHere + mcpWyArch[fIdx] * rScale + reachShiftWy;
    const mcpWz = (plan.isBarreF1 ? 2.5 : 0.8) + (-1.0 + 3.0 * reachRatio);
    mcpNodes[fIdx] = { wx: mcpWx, wy: mcpWy, wz: mcpWz, hw: hwHere };

    plan.knuckleWx = mcpWx;
    plan.knuckleF = Math.max(0.25, Math.min(frets, tipMinF + (fIdx - 1) * ((tipMaxF - tipMinF) / 3) + 0.06));
  }

  // MediaPipe 21-Landmark Osteology Proportions + Fuller Fleshy Finger Proportions
  const L_midRef = 114 * rScale;
  const digitLenScale = [0, 0.92, 1.00, 0.95, 0.81];
  const mcpRadii = [0, 13.2, 14.0, 13.0, 11.2];

  // Biomechanical 3-Bone Tendon-Coupled IK Solver (DIP flexion = 0.68 * PIP flexion)
  const solveFinger3BoneIK = (mcp, tip, L1, L2, L3, isBarreFlat = false) => {
    const vx = tip.wx - mcp.wx;
    const vy = tip.wy - mcp.wy;
    const vz = tip.wz - mcp.wz;
    const dRaw = Math.hypot(vx, vy, vz) || 1;
    const d = Math.max(8, dRaw);
    const Lsum = L1 + L2 + L3;
    const lenScale = d > Lsum * 0.99 ? (d / (Lsum * 0.99)) : 1.0;
    const l1 = L1 * lenScale, l2 = L2 * lenScale, l3 = L3 * lenScale;

    const ex = vx / dRaw, ey = vy / dRaw, ez = vz / dRaw;
    const ux0 = isBarreFlat ? 0 : (dirSign * -0.04), uy0 = -0.15, uz0 = 1.0;
    const uDot = ux0 * ex + uy0 * ey + uz0 * ez;
    let ux = ux0 - uDot * ex, uy = uy0 - uDot * ey, uz = uz0 - uDot * ez;
    let uLen = Math.hypot(ux, uy, uz);
    if (uLen < 1e-4) {
      ux = 0; uy = 0; uz = 1;
      uLen = 1;
    }
    ux /= uLen; uy /= uLen; uz /= uLen;

    const dipRatioBase = isBarreFlat ? 0.30 : 0.68;
    const evalChain = (pipRad, dipRatio) => {
      const phi = dipRatio * pipRad;
      const rx = l1 + l2 * Math.cos(pipRad) + l3 * Math.cos(pipRad + phi);
      const ry = -(l2 * Math.sin(pipRad) + l3 * Math.sin(pipRad + phi));
      return { rx, ry, dist: Math.hypot(rx, ry), phi };
    };

    let lo = 0.05, hi = 1.90;
    const minTest = evalChain(hi, dipRatioBase);
    let dipRatio = dipRatioBase;
    if (!isBarreFlat && d < minTest.dist) {
      const clawK = Math.max(0, Math.min(1, (minTest.dist - d) / Math.max(6, minTest.dist * 0.45)));
      dipRatio = dipRatioBase + clawK * 0.22;
    }

    for (let it = 0; it < 12; it++) {
      const mid = (lo + hi) * 0.5;
      const res = evalChain(mid, dipRatio);
      if (res.dist > d) lo = mid;
      else hi = mid;
    }
    const pipRad = (lo + hi) * 0.5;
    const solved = evalChain(pipRad, dipRatio);
    const alpha = -Math.atan2(solved.ry, solved.rx);

    const p1x = l1 * Math.cos(alpha), p1y = l1 * Math.sin(alpha);
    const p2x = p1x + l2 * Math.cos(alpha - pipRad), p2y = p1y + l2 * Math.sin(alpha - pipRad);

    const pip = {
      wx: mcp.wx + p1x * ex + p1y * ux,
      wy: mcp.wy + p1x * ey + p1y * uy,
      wz: mcp.wz + p1x * ez + p1y * uz
    };
    const dip = {
      wx: mcp.wx + p2x * ex + p2y * ux,
      wy: mcp.wy + p2x * ey + p2y * uy,
      wz: mcp.wz + p2x * ez + p2y * uz
    };
    return { pip, dip, pipRad, phiRad: solved.phi, alpha, boneLenSum: l1 + l2 + l3 };
  };

  // Solve All 4 Fingers (Active Fret Press + Natural-Length Middle-String Standby Hover)
  const fingerBones = {};
  const hoverLengthOffset = [0, -3.0, 4.0, 0.5, -8.0];
  for (let fIdx = 1; fIdx <= 4; fIdx++) {
    const plan = fingerPlans[fIdx];
    const totalL = L_midRef * digitLenScale[fIdx];
    const L1 = totalL * 0.48, L2 = totalL * 0.31, L3 = totalL * 0.21;
    const fcTip = fretCoord(plan.tipS, plan.tipF);
    let tipPt;
    if (plan.isActive) {
      const targetWx = plan.isBarreF1 ? fretCoord(plan.tipS, barreInfo.fret - 0.06).wx : fcTip.wx;
      tipPt = { wx: targetWx, wy: fcTip.wy - (plan.isBarreF1 ? 1.5 : 2.5), wz: plan.isBarreF1 ? 6.8 : 5.2 };
    } else {
      const wyRef = strYWorld(Math.min(numStrings - 1, Math.round(hoverS)), Math.max(0, Math.min(1, fcTip.t)));
      tipPt = {
        wx: fcTip.wx,
        wy: wyRef + hoverLengthOffset[fIdx] * rScale,
        wz: 19.5 + (fIdx === 1 ? -1.5 : (fIdx - 2) * 1.0)
      };
    }
    const ik = solveFinger3BoneIK(mcpNodes[fIdx], tipPt, L1, L2, L3, plan.isBarreF1);
    fingerBones[fIdx] = { mcp: mcpNodes[fIdx], tip: tipPt, tipWyVal: tipPt.wy, fcTip, ...ik };
  }

  // Live Coaching Arch Angle derived from solved active IK flexion
  const solvedActive = [1, 2, 3, 4].filter(id => fingerPlans[id].isActive && !fingerPlans[id].isBarreF1).map(id => fingerBones[id]);
  const avgPipDeg = solvedActive.length > 0
    ? (solvedActive.reduce((acc, b) => acc + b.pipRad + b.phiRad, 0) / solvedActive.length) * (180 / Math.PI)
    : 120;
  const archDisplayDeg = barreInfo ? 72 : Math.round(Math.max(62, Math.min(84, 46 + avgPipDeg * 0.24)));

  // 5. No-Wrist Compact Dorsal Knuckle Bridge (behindLayer) + Snug 6E-Hugging Thumb Side-Pad
  const m1 = mcpNodes[1], m2 = mcpNodes[2], m3 = mcpNodes[3], m4 = mcpNodes[4];
  const m1t = Math.max(0, Math.min(1, (m1.wx / dirSign + neckHalfLen) / (neckHalfLen * 2)));
  const hwM1 = halfNeckAt(m1t);

  if (behindLayer) {
    const pTopP = project3D(m2.wx, m2.wy, 2);
    const pBotP = project3D(m2.wx, hwM1 + 12, -14);
    const pGrad = $("palmDorsalGrad");
    if (pGrad) {
      pGrad.setAttribute("x1", pTopP.x.toFixed(1));
      pGrad.setAttribute("y1", pTopP.y.toFixed(1));
      pGrad.setAttribute("x2", pBotP.x.toFixed(1));
      pGrad.setAttribute("y2", pBotP.y.toFixed(1));
    }

    const dorsalPts = [
      { wx: m4.wx + dirSign * (11.8 * rScale), wy: hwM1 + 4 * wScale, wz: -14 },
      { wx: m4.wx + dirSign * (11.5 * rScale), wy: m4.wy + 10, wz: m4.wz - 3 },
      { wx: m4.wx + dirSign * (5.2 * rScale), wy: m4.wy + 2.5, wz: m4.wz - 0.5 },
      { wx: (m4.wx + m3.wx) * 0.5, wy: (m4.wy + m3.wy) * 0.5 + 3.5 * rScale, wz: -1.5 },
      { wx: m3.wx, wy: m3.wy + 2.0, wz: m3.wz },
      { wx: (m3.wx + m2.wx) * 0.5, wy: (m3.wy + m2.wy) * 0.5 + 3.5 * rScale, wz: -1.2 },
      { wx: m2.wx, wy: m2.wy + 2.0, wz: m2.wz },
      { wx: (m2.wx + m1.wx) * 0.5, wy: (m2.wy + m1.wy) * 0.5 + 4.0 * rScale, wz: -1.5 },
      { wx: m1.wx, wy: m1.wy + 2.5, wz: m1.wz - 0.5 },
      { wx: m1.wx - dirSign * (11.5 * rScale), wy: m1.wy + 11, wz: -4 },
      { wx: m1.wx - dirSign * (13.2 * rScale), wy: hwM1 * 0.15, wz: -10 },
      { wx: m1.wx - dirSign * (11.0 * rScale), wy: hwM1 + 11 * wScale, wz: -8 }
    ];
    const gBehind = svgEl("g", { opacity: "0.78" }, behindLayer);
    svgEl("path", {
      d: smoothPath2D(dorsalPts.map(p => project3D(p.wx, p.wy, p.wz)), true),
      fill: "url(#palmDorsalGrad)", stroke: "rgba(186, 230, 253, 0.28)", "stroke-width": "0.6"
    }, gBehind);
  }

  const thBaseF = Math.max(0.4, mcpCenterF - 0.75);
  const fcTh = fretCoord(numStrings - 1, thBaseF);
  const tTh = Math.max(0, Math.min(1, fcTh.t));
  const hwTh = halfNeckAt(tTh);
  const thSegs = barreInfo
    ? [
        { wx: m1.wx - dirSign * (14 * rScale), wy: hwTh + 12.0 * wScale, wz: -7, r: 12.2 * rScale },
        { wx: m1.wx - dirSign * (3 * rScale), wy: hwTh + 9.5 * wScale, wz: -2, r: 11.2 * rScale },
        { wx: m1.wx + dirSign * (9 * rScale), wy: hwTh + 7.2 * wScale, wz: 1.5, r: 9.6 * rScale }
      ]
    : [
        { wx: m1.wx - dirSign * (16 * rScale), wy: hwTh + 11.5 * wScale, wz: -6, r: 13.4 * rScale },
        { wx: m1.wx - dirSign * (4 * rScale), wy: hwTh + 5.5 * wScale, wz: 4.5, r: 12.2 * rScale },
        { wx: m1.wx + dirSign * (10 * rScale), wy: hwTh + 1.2 * wScale, wz: 8.5, r: 10.4 * rScale }
      ];
  const thProj = thSegs.map(pt => {
    const pr = project3D(pt.wx, pt.wy, pt.wz);
    return { ...pr, pr: pt.r * pr.scale };
  });
  const thGrad = $("thumbSideGrad");
  if (thGrad) {
    thGrad.setAttribute("x1", thProj[2].x.toFixed(1));
    thGrad.setAttribute("y1", (thProj[2].y - 16).toFixed(1));
    thGrad.setAttribute("x2", thProj[0].x.toFixed(1));
    thGrad.setAttribute("y2", (thProj[0].y + 20).toFixed(1));
  }
  const thParent = barreInfo && behindLayer ? behindLayer : tipLayer;
  const thGroup = svgEl("g", { opacity: barreInfo ? "0.84" : "0.86" }, thParent);
  drawUnifiedChain(thGroup, thProj, "url(#thumbSideGrad)", "rgba(186, 230, 253, 0.30)", 0.65);

  // 6. Pack Solved Skeleton Definitions
  const fingerDefs = [];
  for (let fIdx = 4; fIdx >= 1; fIdx--) {
    const fColor = FINGER_COLORS[fIdx] || "#38bdf8";
    const plan = fingerPlans[fIdx];
    const b = fingerBones[fIdx];
    const rM = mcpRadii[fIdx] * rScale;
    const isBarreF1 = plan.isBarreF1;
    const isActive = plan.isActive;
    const nodes = [
      { wx: b.mcp.wx, wy: b.mcp.wy + 2.5 * rScale, wz: b.mcp.wz, r: rM * 0.97 },
      { wx: b.pip.wx, wy: b.pip.wy, wz: b.pip.wz, r: rM * 0.90 },
      { wx: b.dip.wx, wy: b.dip.wy, wz: b.dip.wz, r: rM * 0.83 },
      { wx: b.tip.wx, wy: b.tip.wy, wz: b.tip.wz, r: rM * (isBarreF1 ? 0.80 : 0.76) }
    ];

    fingerDefs.push({
      id: fIdx,
      color: fColor,
      isActive,
      isBarreF1,
      tipF: plan.tipF,
      knuckleF: plan.knuckleF,
      tipWx: b.fcTip.wx,
      tipWy: b.tipWyVal,
      knuckleWx: plan.knuckleWx,
      pipFlex: b.pipRad,
      boneLenSum: b.boneLenSum,
      nodes
    });
  }

  // 7. Cast Shadows on Fretboard (backLayer under note pucks)
  const drawCastShadow = (wx, wy, rx, ry, rotDeg, isLifted = false) => {
    const dx = isLifted ? dirSign * 4 : dirSign * 1.5;
    const dy = isLifted ? 12.5 : 3.5;
    const scaleMul = isLifted ? 1.15 : 1.0;
    const p = project3D(wx + dx, wy + dy, 2.1);
    svgEl("ellipse", {
      cx: p.x.toFixed(1), cy: p.y.toFixed(1),
      rx: (rx * scaleMul * p.scale).toFixed(1), ry: (ry * scaleMul * p.scale).toFixed(1),
      transform: `rotate(${rotDeg} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`,
      fill: isLifted ? "rgba(0, 0, 0, 0.16)" : "rgba(0, 0, 0, 0.36)",
      filter: "url(#glow3dSoft)"
    }, backLayer);
  };
  if (!barreInfo) {
    drawCastShadow(thSegs[2].wx, thSegs[2].wy - 1, 14 * rScale, 7.5 * rScale, dirSign * -12, false);
  }
  fingerDefs.forEach(fg => {
    const tip = fg.nodes[fg.nodes.length - 1];
    drawCastShadow(tip.wx, tip.wy, (fg.isActive ? 11.2 : 12.8) * rScale, (fg.isActive ? 6.8 : 7.8) * rScale, dirSign * -10, !fg.isActive);
  });

  // 8. Render 4 Thicker Matte Articulated Fingers (painter order ④ -> ①) + Straight Barre Indicator
  const fingerRenderInfo = [];
  fingerDefs.forEach(fg => {
    if (fg.isBarreF1) {
      const pBTop = projectNote(barreInfo.minS, barreInfo.fret, zNoteTop);
      const pBBot = projectNote(barreInfo.maxS, barreInfo.fret, zNoteTop);
      const bw = 14 * ((pBTop.scale + pBBot.scale) * 0.5);
      svgEl("line", {
        x1: pBTop.cx.toFixed(1), y1: pBTop.cy.toFixed(1), x2: pBBot.cx.toFixed(1), y2: pBBot.cy.toFixed(1),
        stroke: "#38bdf8", "stroke-width": bw.toFixed(1), "stroke-linecap": "round", opacity: "0.26"
      }, tipLayer);
      svgEl("line", {
        x1: pBTop.cx.toFixed(1), y1: pBTop.cy.toFixed(1), x2: pBBot.cx.toFixed(1), y2: pBBot.cy.toFixed(1),
        stroke: "#38bdf8", "stroke-width": "2.4", "stroke-linecap": "round"
      }, tipLayer);
    }

    const proj = fg.nodes.map(pt => {
      const pr = project3D(pt.wx, pt.wy, pt.wz);
      return { ...pr, pr: pt.r * pr.scale };
    });

    const gf = $(`coachFingerGrad${fg.id}`);
    if (gf) {
      const gx1 = (proj[0].x + proj[1].x) * 0.5;
      const gy1 = Math.min(proj[0].y, proj[1].y) - proj[1].pr * 0.55;
      const gx2 = proj[3].x;
      const gy2 = Math.max(proj[3].y + proj[3].pr * 0.75, gy1 + 28);
      gf.setAttribute("x1", gx1.toFixed(1));
      gf.setAttribute("y1", gy1.toFixed(1));
      gf.setAttribute("x2", gx2.toFixed(1));
      gf.setAttribute("y2", gy2.toFixed(1));
    }

    const fgG = svgEl("g", { opacity: fg.isActive ? "0.88" : "0.48" }, tipLayer);
    drawUnifiedChain(fgG, proj, `url(#coachFingerGrad${fg.id})`, "rgba(186, 230, 253, 0.34)", 0.70);

    // Subtle dorsal PIP & DIP skin crease arcs
    [1, 2].forEach((jIdx, ci) => {
      const jp = proj[jIdx], jn = proj[jIdx + 1];
      const ang = Math.atan2(jn.y - jp.y, jn.x - jp.x);
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      const hs = jp.pr * (ci === 0 ? 0.56 : 0.45);
      svgEl("path", {
        d: `M ${(jp.x - nx * hs).toFixed(1)} ${(jp.y - ny * hs).toFixed(1)} Q ${(jp.x + Math.cos(ang) * 1.4).toFixed(1)} ${(jp.y + Math.sin(ang) * 1.4).toFixed(1)} ${(jp.x + nx * hs).toFixed(1)} ${(jp.y + ny * hs).toFixed(1)}`,
        fill: "none", stroke: "rgba(224, 242, 254, 0.48)",
        "stroke-width": ci === 0 ? "1.15" : "0.95", "stroke-linecap": "round",
        opacity: fg.isActive ? "0.75" : "0.40"
      }, fgG);
    });

    // Proportional rounded fingernail near distal pad
    const pDip = proj[2], pTip = proj[3];
    const nAng = Math.atan2(pTip.y - pDip.y, pTip.x - pDip.x) * 180 / Math.PI;
    const fnX = pDip.x * 0.28 + pTip.x * 0.72, fnY = pDip.y * 0.28 + pTip.y * 0.72;
    const nr = pTip.pr * 0.86;
    svgEl("rect", {
      x: (-nr * 0.52).toFixed(1), y: (-nr * 0.46).toFixed(1),
      width: (nr * 1.04).toFixed(1), height: (nr * 0.92).toFixed(1), rx: (nr * 0.40).toFixed(1),
      transform: `translate(${fnX.toFixed(1)} ${fnY.toFixed(1)}) rotate(${nAng.toFixed(1)})`,
      fill: "rgba(224, 242, 254, 0.26)", stroke: "rgba(224, 242, 254, 0.42)", "stroke-width": "0.8"
    }, fgG);

    fingerRenderInfo.push({ fg, pts: proj });
  });

  // 8. Next-Note Ghost Ring & Target Active Glow Ring + Crisp Puck (on top of translucent fingers so always legible!)
  if (nextTarget && nextTarget.fret > 0 && nextTarget.finger >= 1 && nextTarget.finger <= 4) {
    const isSameAsActive = primaryActive && primaryActive.s === nextTarget.s && primaryActive.fret === nextTarget.fret;
    if (!isSameAsActive) {
      const pNext = projectNote(nextTarget.s, nextTarget.fret, zNoteTop);
      svgEl("ellipse", {
        cx: pNext.cx.toFixed(1), cy: pNext.cy.toFixed(1),
        rx: (13.5 * pNext.scale).toFixed(1), ry: (13.5 * ryScale3d * pNext.scale).toFixed(1),
        fill: "rgba(34, 211, 238, 0.14)", stroke: "#67e8f9",
        "stroke-width": "1.9", "stroke-dasharray": "4 3"
      }, tipLayer);
      if (!isRhythmPlaying && appMode !== "rhythm" && primaryActive && primaryActive.fret > 0) {
        const pCur = projectNote(primaryActive.s, primaryActive.fret, zNoteTop);
        const ctrlX = (pCur.cx + pNext.cx) * 0.5;
        const ctrlY = Math.min(pCur.cy, pNext.cy) - 18;
        svgEl("path", {
          d: `M ${pCur.cx.toFixed(1)} ${pCur.cy.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${pNext.cx.toFixed(1)} ${pNext.cy.toFixed(1)}`,
          fill: "none", stroke: "#67e8f9", "stroke-width": "1.7", "stroke-dasharray": "4 3", opacity: "0.78"
        }, tipLayer);
      }
    }
  }

  if (primaryActive && primaryActive.fret > 0) {
    const ap = projectNote(primaryActive.s, primaryActive.fret, zNoteTop);
    svgEl("circle", {
      cx: ap.cx.toFixed(1), cy: ap.cy.toFixed(1), r: (14.2 * ap.scale).toFixed(1),
      fill: "rgba(250, 204, 21, 0.22)", stroke: "#fde047", "stroke-width": "2.1",
      filter: "url(#glowYellowHand)"
    }, tipLayer);
    svgEl("circle", {
      cx: ap.cx.toFixed(1), cy: ap.cy.toFixed(1), r: (9.2 * ap.scale).toFixed(1),
      fill: "#facc15", stroke: "#ffffff", "stroke-width": "1.5", opacity: "0.95"
    }, tipLayer);
    const lblPc = (primaryActive.pc !== undefined) ? primaryActive.pc : pc(strings[primaryActive.s] + primaryActive.fret);
    svgEl("text", {
      x: ap.cx.toFixed(1), y: (ap.cy + 3.5 * ap.scale).toFixed(1),
      "text-anchor": "middle", "font-size": (10.2 * ap.scale).toFixed(1), "font-weight": "900", fill: "#0f172a"
    }, tipLayer).textContent = NOTE[lblPc];
  }

  if (openStringTarget && openStringTarget.fret === 0) {
    const pOpen = projectNote(openStringTarget.s, 0, zNoteTop);
    svgEl("ellipse", {
      cx: pOpen.cx.toFixed(1), cy: pOpen.cy.toFixed(1),
      rx: (15 * pOpen.scale).toFixed(1), ry: (15 * ryScale3d * pOpen.scale).toFixed(1),
      fill: "none", stroke: "#cbd5e1", "stroke-width": "2.2", "stroke-dasharray": "4 2"
    }, tipLayer);
  }

  // 9. Coaching HUD Callouts (Top ①②③④ Badges, 👍 하단 6E 엄지, ARCH 74° OK, HAND POS Dock)
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // 9a. ①..④ Finger Badges cleanly ABOVE top 1E edge with horizontal de-collision
  const minBadgeX = 16, maxBadgeX = W - 16, minBadgeGap = 24;
  const badgeItems = fingerRenderInfo.map(({ fg, pts }) => {
    const kT = Math.max(0, Math.min(1, fretCoord(0, fg.knuckleF).t));
    const bp = project3D(fg.knuckleWx, -halfNeckAt(kT) - 56, fg.isActive ? 6 : 12);
    return {
      fg,
      pts,
      bx: clamp(bp.x, minBadgeX, maxBadgeX),
      by: clamp(bp.y, 28, H - 16)
    };
  }).sort((a, b) => (a.bx - b.bx) || (dirSign > 0 ? a.fg.id - b.fg.id : b.fg.id - a.fg.id));

  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < badgeItems.length - 1; i++) {
      const diff = badgeItems[i + 1].bx - badgeItems[i].bx;
      if (diff < minBadgeGap) {
        const push = (minBadgeGap - diff) * 0.5;
        badgeItems[i].bx -= push;
        badgeItems[i + 1].bx += push;
      }
    }
    badgeItems[0].bx = Math.max(minBadgeX, badgeItems[0].bx);
    for (let i = 1; i < badgeItems.length; i++) {
      badgeItems[i].bx = Math.max(badgeItems[i].bx, badgeItems[i - 1].bx + minBadgeGap);
    }
    badgeItems[badgeItems.length - 1].bx = Math.min(maxBadgeX, badgeItems[badgeItems.length - 1].bx);
    for (let i = badgeItems.length - 2; i >= 0; i--) {
      badgeItems[i].bx = Math.min(badgeItems[i].bx, badgeItems[i + 1].bx - minBadgeGap);
    }
  }

  badgeItems.forEach(({ fg, pts, bx, by }) => {
    const kp = pts[0];
    if (fg.isActive) {
      svgEl("line", {
        x1: bx.toFixed(1), y1: (by + 10).toFixed(1),
        x2: kp.x.toFixed(1), y2: (kp.y - kp.pr * 0.82).toFixed(1),
        stroke: fg.color, "stroke-width": "1.2", opacity: "0.75"
      }, tipLayer);
      svgEl("circle", {
        cx: bx.toFixed(1), cy: by.toFixed(1), r: "11.2",
        fill: fg.color, stroke: fg.color, "stroke-width": "2.1"
      }, tipLayer);
      svgEl("text", {
        x: bx.toFixed(1), y: (by + 3.8).toFixed(1),
        "text-anchor": "middle", "font-size": "11.2", "font-weight": "800",
        fill: "#090c10"
      }, tipLayer).textContent = String(fg.id);
    } else {
      svgEl("line", {
        x1: bx.toFixed(1), y1: (by + 9).toFixed(1),
        x2: kp.x.toFixed(1), y2: (kp.y - kp.pr * 0.78).toFixed(1),
        stroke: fg.color, "stroke-width": "1.1", "stroke-dasharray": "3 2", opacity: "0.42"
      }, tipLayer);
      svgEl("circle", {
        cx: bx.toFixed(1), cy: by.toFixed(1), r: "9.2",
        fill: "rgba(15, 23, 42, 0.85)", stroke: fg.color, "stroke-width": "1.4", opacity: "0.62"
      }, tipLayer);
      svgEl("text", {
        x: bx.toFixed(1), y: (by + 3.5).toFixed(1),
        "text-anchor": "middle", "font-size": "10.2", "font-weight": "800",
        fill: fg.color, opacity: "0.75"
      }, tipLayer).textContent = String(fg.id);
    }
  });

  // 9b–9d. Detailed Biomechanical Callout Pills (Displayed only when Detailed Coach HUD is toggled ON)
  if (showDetailedCoachHud) {
    // 9b. Thumb Callout Pill safely on the Nut side of the Snug 6E Thumb Pad
    {
      const thEdgeStartX = thProj[0].x - dirSign * (thProj[0].pr * 0.85);
      const thEdgeStartY = thProj[0].y + 2;
      const thPillAnchor = fretCoord(numStrings - 1, Math.max(0.15, thBaseF - 1.25));
      const tPill = project3D(thPillAnchor.wx, halfNeckAt(Math.max(0, Math.min(1, thPillAnchor.t))) + 46, 6);
      const pillW = 108;
      const rawCenterX = tPill.x - dirSign * (pillW * 0.5 + 8);
      const pillCx = clamp(rawCenterX, pillW * 0.5 + 8, W - pillW * 0.5 - 8);
      const pillCy = clamp(tPill.y, 18, H - 18);
      const edgeToThumbX = dirSign > 0 ? pillCx + pillW * 0.5 - 4 : pillCx - pillW * 0.5 + 4;
      svgEl("path", {
        d: `M ${thEdgeStartX.toFixed(1)} ${thEdgeStartY.toFixed(1)} Q ${((thEdgeStartX + edgeToThumbX) * 0.5).toFixed(1)} ${(pillCy + 6).toFixed(1)} ${edgeToThumbX.toFixed(1)} ${pillCy.toFixed(1)}`,
        fill: "none", stroke: "rgba(251, 146, 60, 0.65)", "stroke-width": "1.3", "stroke-dasharray": "4 3"
      }, tipLayer);
      svgEl("rect", {
        x: (pillCx - pillW * 0.5).toFixed(1), y: (pillCy - 11).toFixed(1),
        width: pillW, height: "22", rx: "10",
        fill: "rgba(15, 23, 42, 0.92)", stroke: "rgba(251, 146, 60, 0.55)", "stroke-width": "1.1"
      }, tipLayer);
      svgEl("text", {
        x: pillCx.toFixed(1), y: (pillCy + 3.5).toFixed(1),
        "text-anchor": "middle", "font-size": "10.5", "font-weight": "700", fill: "#fdba74"
      }, tipLayer).textContent = "6E 엄지 지지";
    }

    // 9c. ARCH 74° OK Curve & Badge cleanly beside ④ 소지 (flips Left when anchorF > 9)
    const coachBodySide = anchorF <= 9;
    {
      const maxFingerF = Math.max(...fingerDefs.map(f => f.tipF));
      const minFingerF = Math.min(...fingerDefs.map(f => f.tipF));
      const fArcBase = coachBodySide
        ? Math.min(frets - 0.6, maxFingerF + 0.60)
        : Math.max(0.6, minFingerF - 0.55);
      const fcA0 = fretCoord(0, fArcBase);
      const fcA1 = fretCoord(0, fArcBase + (coachBodySide ? 0.30 : -0.30));
      const fcA2 = fretCoord(0, fArcBase + (coachBodySide ? 0.55 : -0.55));
      const hw0 = halfNeckAt(Math.max(0, Math.min(1, fcA0.t)));
      const hw1 = halfNeckAt(Math.max(0, Math.min(1, fcA1.t)));
      const hw2 = halfNeckAt(Math.max(0, Math.min(1, fcA2.t)));
      const aOrig = project3D(fcA0.wx, -hw0 - 20, 4);
      const aPeak = project3D(fcA1.wx, -hw1 - 30, 20);
      const aTip = project3D(fcA2.wx, -hw2 + 16, 4);
      svgEl("path", {
        d: `M ${aOrig.x.toFixed(1)} ${aOrig.y.toFixed(1)} Q ${aPeak.x.toFixed(1)} ${aPeak.y.toFixed(1)} ${aTip.x.toFixed(1)} ${aTip.y.toFixed(1)}`,
        fill: "none", stroke: "#38bdf8", "stroke-width": "1.75", "stroke-dasharray": "4 3"
      }, tipLayer);

      const bFret = coachBodySide
        ? Math.min(frets - 0.5, fArcBase + 2.35)
        : Math.max(0.8, fArcBase - 1.95);
      const fcB = fretCoord(0, bFret);
      const badgeTop = project3D(fcB.wx, -halfNeckAt(Math.max(0, Math.min(1, fcB.t))) - 42, 6);
      const bW = 108;
      const bCx = clamp(badgeTop.x, bW * 0.5 + 8, W - bW * 0.5 - 8);
      const bCy = clamp(badgeTop.y, 26, H - 20);
      svgEl("line", {
        x1: aPeak.x.toFixed(1), y1: (aPeak.y - 2).toFixed(1),
        x2: (bCx + (aPeak.x < bCx ? -bW * 0.5 + 2 : bW * 0.5 - 2)).toFixed(1), y2: bCy.toFixed(1),
        stroke: "rgba(56, 189, 248, 0.45)", "stroke-width": "1.2", "stroke-dasharray": "3 3"
      }, tipLayer);
      svgEl("rect", {
        x: (bCx - bW * 0.5).toFixed(1), y: (bCy - 12).toFixed(1),
        width: bW, height: "24", rx: "12",
        fill: "rgba(15, 23, 42, 0.94)", stroke: "rgba(56, 189, 248, 0.6)", "stroke-width": "1.2"
      }, tipLayer);
      svgEl("text", {
        x: bCx.toFixed(1), y: (bCy + 4).toFixed(1),
        "text-anchor": "middle", "font-size": "11.2", "font-weight": "800", fill: "#7dd3fc"
      }, tipLayer).textContent = `ARCH ${archDisplayDeg}° OK`;
    }

    // 9d. HAND POS Dock cleanly below open frets away from the Thumb & Wrist
    {
      const dFret = coachBodySide ? Math.min(frets - 1.5, anchorF + 6.4) : Math.max(1.2, anchorF - 2.4);
      const fcD = fretCoord(numStrings - 1, dFret);
      const dockAnchor = project3D(fcD.wx, halfNeckAt(Math.max(0, Math.min(1, fcD.t))) + 54, -4);
      const dText = barreInfo
        ? `BARRE ${barreInfo.fret}F (${currentVoicing ? currentVoicing.name : ""})`
        : isLeftHand
          ? `HAND POS: ${minDispF}F~${maxDispF}F · 오른손(④소지 ← ①검지)`
          : `HAND POS: ${minDispF}F~${maxDispF}F · 왼손(①검지 → ④소지)`;
      const dockW = barreInfo ? 236 : 268;
      const dockCx = clamp(dockAnchor.x, dockW * 0.5 + 10, W - dockW * 0.5 - 10);
      const dockCy = clamp(dockAnchor.y, 24, H - 22);
      svgEl("rect", {
        x: (dockCx - dockW * 0.5).toFixed(1), y: (dockCy - 15).toFixed(1),
        width: dockW, height: "30", rx: "10",
        fill: "rgba(15, 23, 42, 0.92)", stroke: "rgba(148, 163, 184, 0.38)", "stroke-width": "1.2"
      }, tipLayer);
      svgEl("text", {
        x: dockCx.toFixed(1), y: (dockCy + 4).toFixed(1),
        "text-anchor": "middle", "font-size": "11.2", "font-weight": "700", fill: "#e2e8f0"
      }, tipLayer).textContent = dText;
    }
  }
}

function selectTheoryPc(nextPc) {
  selectedTheoryPc = (nextPc === null || nextPc === undefined) ? null : pc(nextPc);
  hoveredFretNote = null;
  updateFretboardLit();
}

function positionTheoryCallout(targetNote, noteInfo, theory) {
  const card = $("theoryCalloutCard");
  const svg = $("theoryCalloutSvg");
  const wrap = $("fretboardWrap");
  const fb = $("fb");
  if (!card || !svg) return;

  svg.textContent = "";
  const shouldShowCallout = theoryCalloutEnabled && !isRhythmPlaying && appMode !== "quiz" && fretboardGeom && wrap && fb;
  if (!shouldShowCallout) {
    card.style.display = "none";
    return;
  }

  let locTarget = (targetNote && typeof targetNote.s === "number" && typeof targetNote.fret === "number")
    ? targetNote
    : null;

  if (!locTarget && fretboardNoteElements.length > 0) {
    const match = fretboardNoteElements.find(g => parseInt(g.getAttribute("data-pc"), 10) === noteInfo.notePc)
      || fretboardNoteElements.find(g => parseInt(g.getAttribute("data-pc"), 10) === rootPc)
      || fretboardNoteElements[0];
    if (match) {
      locTarget = {
        s: parseInt(match.getAttribute("data-str"), 10),
        fret: parseInt(match.getAttribute("data-fret"), 10),
        finger: parseInt(match.getAttribute("data-finger"), 10),
        pc: parseInt(match.getAttribute("data-pc"), 10)
      };
    }
  }

  if (!locTarget) {
    card.style.display = "none";
    return;
  }

  const wrapRect = wrap.getBoundingClientRect();
  const fbRect = fb.getBoundingClientRect();
  if (wrapRect.width < 200 || fbRect.width < 200) {
    card.style.display = "none";
    return;
  }

  // Render card contents cleanly via pure DOM APIs
  card.textContent = "";
  const hdr = document.createElement("div");
  hdr.className = "theory-hdr-row";
  hdr.style.marginBottom = "4px";
  const titleEl = document.createElement("div");
  titleEl.className = "theory-card-title";
  titleEl.style.color = "#fef08a";
  titleEl.textContent = `${noteInfo.displayNote} · ${noteInfo.intervalTitle} (${noteInfo.deg})`;
  hdr.appendChild(titleEl);

  const badgeTxt = noteInfo.locLabel || noteInfo.role;
  const locPill = document.createElement("span");
  locPill.className = noteInfo.inContext ? "theory-pill active" : "theory-pill outside";
  locPill.textContent = badgeTxt;
  hdr.appendChild(locPill);
  card.appendChild(hdr);

  const bodyEl = document.createElement("p");
  bodyEl.className = "theory-body-txt";
  bodyEl.textContent = noteInfo.explanation;
  card.appendChild(bodyEl);

  if (noteInfo.nextMoves && noteInfo.nextMoves.length > 0) {
    const nextRow = document.createElement("div");
    nextRow.className = "theory-pills-row";
    nextRow.style.marginTop = "6px";
    noteInfo.nextMoves.forEach(mv => {
      const sp = document.createElement("span");
      sp.className = `theory-pill ${mv.cls}`;
      sp.textContent = mv.label;
      nextRow.appendChild(sp);
    });
    card.appendChild(nextRow);
  }

  card.style.display = "block";

  const zTop = fretboardGeom.is3D ? 7.2 : 0;
  const proj = fretboardGeom.projectNote(locTarget.s, locTarget.fret, zTop);
  const offX = fbRect.left - wrapRect.left;
  const offY = fbRect.top - wrapRect.top;
  const ax = offX + (proj.cx / fretboardGeom.W) * fbRect.width;
  const ay = offY + (proj.cy / fretboardGeom.H) * fbRect.height;

  const cardRect = card.getBoundingClientRect();
  const cardW = cardRect.width || 274;
  const cardH = cardRect.height || 112;
  const maxX = Math.max(12, wrapRect.width - cardW - 68);
  const minLeftNut = isLeftHand ? 14 : Math.min(168, Math.max(12, wrapRect.width * 0.175));

  let tx;
  const placeLeft = ax >= wrapRect.width * 0.39;
  if (placeLeft) {
    tx = Math.max(minLeftNut, Math.min(maxX, ax - cardW - 36));
  } else {
    tx = Math.max(minLeftNut, Math.min(maxX, Math.max(ax + 145, wrapRect.width * 0.52)));
  }
  const ty = Math.max(2, Math.min(4, ay - cardH - 34));
  card.style.left = `${tx.toFixed(0)}px`;
  card.style.top = `${ty.toFixed(0)}px`;

  // Re-read placed card rect for accurate curved pointer anchor
  const cRect = card.getBoundingClientRect();
  const onLeftSide = (cRect.left + cRect.width * 0.5) < ax;
  const x1 = onLeftSide ? (cRect.right - wrapRect.left - 4) : (cRect.left - wrapRect.left + 4);
  const y1 = Math.max(12, (cRect.bottom - wrapRect.top) - 20);
  const ctrlX = (x1 + ax) * 0.5 + (onLeftSide ? 16 : -16);
  const ctrlY = Math.min(y1, ay) - 18;

  const ns = "http://www.w3.org/2000/svg";
  svg.setAttribute("viewBox", `0 0 ${Math.round(wrapRect.width)} ${Math.round(wrapRect.height)}`);

  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}`);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", noteInfo.inContext ? "#facc15" : "#fb7185");
  path.setAttribute("stroke-width", "2");
  path.setAttribute("stroke-dasharray", "5 3");
  path.setAttribute("opacity", "0.92");
  svg.appendChild(path);

  const ring = document.createElementNS(ns, "circle");
  ring.setAttribute("cx", ax.toFixed(1));
  ring.setAttribute("cy", ay.toFixed(1));
  ring.setAttribute("r", "4.5");
  ring.setAttribute("fill", noteInfo.inContext ? "#facc15" : "#fb7185");
  ring.setAttribute("stroke", "#090c10");
  ring.setAttribute("stroke-width", "1.4");
  svg.appendChild(ring);
}

function updateMusicTheoryCoach(force = false) {
  const coach = globalThis.MusicTheoryCoach;
  const section = $("theoryCoachSection");
  if (!coach || !section) return;

  const lang = (coach.UI_STRINGS && coach.UI_STRINGS[LANG]) ? LANG : "en";
  const ui = coach.UI_STRINGS[lang];
  const isChord = guideMode === "chord";
  const activeVoicing = (isChord && voicingMode && currentVoicing && currentInstrument !== "bass") ? currentVoicing : null;

  // Resolve priority target note: live audio -> hover -> user click -> hand coach preview -> root
  let resolvedNotePc = rootPc;
  let resolvedTarget = null;
  if (litPcs && litPcs.length > 0) {
    resolvedNotePc = litPcs[0];
    resolvedTarget = (lastCoachActiveTarget && lastCoachActiveTarget.pc === resolvedNotePc)
      ? lastCoachActiveTarget
      : null;
    if (!resolvedTarget && fretboardNoteElements.length > 0) {
      const mDot = fretboardNoteElements.find(g => parseInt(g.getAttribute("data-pc"), 10) === resolvedNotePc);
      if (mDot) {
        resolvedTarget = {
          s: parseInt(mDot.getAttribute("data-str"), 10),
          fret: parseInt(mDot.getAttribute("data-fret"), 10),
          finger: parseInt(mDot.getAttribute("data-finger"), 10),
          pc: resolvedNotePc,
          midi: parseInt(mDot.getAttribute("data-midi"), 10)
        };
      }
    }
  } else if (hoveredFretNote) {
    resolvedTarget = {
      ...hoveredFretNote,
      midi: (strings[hoveredFretNote.s] !== undefined && hoveredFretNote.fret !== undefined)
        ? (strings[hoveredFretNote.s] + hoveredFretNote.fret)
        : hoveredFretNote.midi
    };
    resolvedNotePc = resolvedTarget.pc !== undefined ? resolvedTarget.pc : pc(strings[resolvedTarget.s] + resolvedTarget.fret);
  } else if (selectedTheoryPc !== null) {
    resolvedNotePc = selectedTheoryPc;
    resolvedTarget = (lastCoachActiveTarget && lastCoachActiveTarget.pc === resolvedNotePc)
      ? lastCoachActiveTarget
      : null;
  } else if (lastCoachActiveTarget) {
    resolvedTarget = lastCoachActiveTarget;
    resolvedNotePc = resolvedTarget.pc !== undefined ? resolvedTarget.pc : pc(strings[resolvedTarget.s] + resolvedTarget.fret);
  }

  const theory = isChord
    ? coach.getChordTheory(rootPc, chordTypeVal, activeVoicing, lang)
    : coach.getScaleTheory(rootPc, scaleId, lang);

  const noteInfo = coach.analyzeNoteInContext({
    rootPc,
    scaleId,
    guideMode,
    chordTypeVal,
    theory,
    notePc: resolvedNotePc,
    midi: resolvedTarget ? resolvedTarget.midi : undefined,
    s: resolvedTarget ? resolvedTarget.s : undefined,
    fret: resolvedTarget ? resolvedTarget.fret : undefined,
    finger: resolvedTarget ? resolvedTarget.finger : undefined,
    strings,
    lang
  });

  // Button states
  const btnCallout = $("btnTheoryCalloutToggle");
  if (btnCallout) {
    btnCallout.textContent = theoryCalloutEnabled ? ui.btnCalloutOn : ui.btnCalloutOff;
    btnCallout.classList.toggle("is-active", theoryCalloutEnabled);
    btnCallout.style.display = (appMode === "quiz" || isRhythmPlaying) ? "none" : "inline-flex";
  }
  const btnDeep = $("btnTheoryDeepToggle");
  if (btnDeep) {
    btnDeep.textContent = theoryDeepExpanded ? ui.btnDeepOpen : ui.btnDeepClosed;
    btnDeep.classList.toggle("is-open", theoryDeepExpanded);
    btnDeep.style.display = appMode === "quiz" ? "none" : "inline-flex";
  }

  const drawer = $("theoryDeepDrawer");
  if (drawer) {
    drawer.style.display = (theoryDeepExpanded && appMode !== "quiz") ? "grid" : "none";
  }

  const isLick = guideMode === "lick";
  const activeLickObj = (isLick && typeof getActiveLick === "function") ? getActiveLick() : null;
  const renderKey = [
    lang, appMode, rootPc, scaleId, guideMode, chordTypeVal,
    isLick && activeLickObj ? activeLickObj.id : "",
    activeVoicing ? activeVoicing.name : "",
    noteInfo.notePc, noteInfo.locLabel,
    theoryCalloutEnabled ? 1 : 0, theoryDeepExpanded ? 1 : 0
  ].join("|");

  if (force || renderKey !== lastTheoryRenderKey) {
    lastTheoryRenderKey = renderKey;

    const rBadge = $("theoryRibbonBadge");
    if (rBadge) rBadge.textContent = ui.badgeLive;

    const rTitle = $("theoryRibbonTitle");
    const rPills = $("theoryRibbonPills");
    const rInsight = $("theoryRibbonInsight");

    if (appMode === "quiz") {
      if (rTitle) rTitle.textContent = "";
      if (rPills) rPills.textContent = "";
      if (rInsight) rInsight.textContent = ui.quizHidden;
    } else {
      const lTitle = (isLick && activeLickObj && activeLickObj.title)
        ? (activeLickObj.title[LANG] || activeLickObj.title.en)
        : "";
      const lInsight = (isLick && activeLickObj && activeLickObj.insight)
        ? (activeLickObj.insight[LANG] || activeLickObj.insight.en)
        : "";
      const ctxTitle = isChord
        ? `${NOTE[rootPc]} ${t("chord_" + chordTypeVal)}`
        : (isLick && lTitle ? `${NOTE[rootPc]} · ${lTitle}` : `${NOTE[rootPc]} ${t("scale_" + scaleId)}`);
      if (rTitle) rTitle.textContent = ctxTitle;

      if (rPills) {
        rPills.textContent = "";
        theory.notes.forEach(n => {
          const btn = document.createElement("button");
          btn.type = "button";
          let cls = "theory-pill is-clickable ";
          if (n.pc === noteInfo.notePc) cls += "active";
          else if (n.semi === 0) cls += "root";
          else cls += "tone";
          btn.className = cls;
          btn.textContent = `${n.deg}(${n.name})`;
          btn.addEventListener("click", () => selectTheoryPc(n.pc));
          rPills.appendChild(btn);
        });
      }

      if (rInsight) {
        rInsight.textContent = (isLick && lInsight)
          ? lInsight
          : `${noteInfo.displayNote} · ${noteInfo.intervalTitle}(${noteInfo.deg}) · ${noteInfo.role}`;
      }

      if (theoryDeepExpanded) {
        // Card 1: Formula & 12-Tone Mini Piano
        const c1 = $("theoryCardFormula");
        if (c1) {
          c1.textContent = "";
          const h1 = document.createElement("div");
          h1.className = "theory-hdr-row";
          const t1 = document.createElement("div");
          t1.className = "theory-card-title";
          t1.textContent = ui.cardFormulaTitle;
          h1.appendChild(t1);
          const fBadge = document.createElement("span");
          fBadge.className = "theory-badge-sm";
          fBadge.textContent = theory.formulaStr;
          h1.appendChild(fBadge);
          c1.appendChild(h1);

          c1.appendChild(coach.buildMiniPianoSvg(theory, noteInfo.semi, (clickedPc) => selectTheoryPc(clickedPc)));

          const meta1 = document.createElement("div");
          meta1.className = "theory-meta-txt";
          meta1.textContent = `${theory.relativeBadge} (${theory.stepStr})\n${theory.expansion}`;
          meta1.style.whiteSpace = "pre-line";
          c1.appendChild(meta1);
        }

        // Card 2: Active Note Live Insight + Stability Meter
        const c2 = $("theoryCardNote");
        if (c2) {
          c2.textContent = "";
          const h2 = document.createElement("div");
          h2.className = "theory-hdr-row";
          const t2 = document.createElement("div");
          t2.className = "theory-card-title";
          t2.textContent = `${ui.cardNoteTitlePrefix}: ${noteInfo.displayNote} · ${noteInfo.intervalTitle}(${noteInfo.deg})`;
          h2.appendChild(t2);
          const sBadge = document.createElement("span");
          sBadge.className = noteInfo.inContext ? "theory-pill active" : "theory-pill outside";
          sBadge.textContent = noteInfo.role;
          h2.appendChild(sBadge);
          c2.appendChild(h2);

          const mWrap = document.createElement("div");
          mWrap.className = "theory-meter-wrap";
          const mLbl = document.createElement("div");
          mLbl.className = "theory-meter-lbl";
          const l1 = document.createElement("span");
          l1.textContent = ui.lblStability;
          const l2 = document.createElement("strong");
          l2.style.color = "#fde047";
          l2.textContent = `${noteInfo.stabilityLabel} (${noteInfo.stabilityPct}%)`;
          mLbl.appendChild(l1);
          mLbl.appendChild(l2);
          const track = document.createElement("div");
          track.className = "theory-meter-track";
          const fill = document.createElement("div");
          fill.className = "theory-meter-fill";
          fill.style.width = `${noteInfo.stabilityPct}%`;
          track.appendChild(fill);
          mWrap.appendChild(mLbl);
          mWrap.appendChild(track);
          c2.appendChild(mWrap);

          const desc2 = document.createElement("p");
          desc2.className = "theory-body-txt";
          desc2.textContent = noteInfo.explanation;
          c2.appendChild(desc2);

          if (noteInfo.nextMoves && noteInfo.nextMoves.length > 0) {
            const nxtRow = document.createElement("div");
            nxtRow.className = "theory-pills-row";
            const nLbl = document.createElement("span");
            nLbl.className = "theory-meta-txt";
            nLbl.textContent = ui.lblNext;
            nxtRow.appendChild(nLbl);
            noteInfo.nextMoves.forEach(mv => {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = `theory-pill is-clickable ${mv.cls}`;
              btn.textContent = mv.label;
              btn.addEventListener("click", () => selectTheoryPc(mv.pc));
              nxtRow.appendChild(btn);
            });
            c2.appendChild(nxtRow);
          }
        }

        // Card 3: Backing Chords, Progression & Phrasing Tips
        const c3 = $("theoryCardChords");
        if (c3) {
          c3.textContent = "";
          const h3 = document.createElement("div");
          h3.className = "theory-hdr-row";
          const t3 = document.createElement("div");
          t3.className = "theory-card-title";
          t3.textContent = ui.cardChordsTitle;
          h3.appendChild(t3);
          const pBadge = document.createElement("span");
          pBadge.className = "theory-pill chord";
          pBadge.textContent = `${ui.lblProgression}: ${theory.progression}`;
          h3.appendChild(pBadge);
          c3.appendChild(h3);

          const cRow = document.createElement("div");
          cRow.className = "theory-pills-row";
          const tags = (isChord && theory.soloScales && theory.soloScales.length > 0)
            ? theory.soloScales
            : theory.backingChords;
          tags.forEach(lbl => {
            const sp = document.createElement("span");
            sp.className = isChord ? "theory-pill tone" : "theory-pill chord";
            sp.textContent = lbl;
            cRow.appendChild(sp);
          });
          c3.appendChild(cRow);

          const pSum = document.createElement("p");
          pSum.className = "theory-body-txt";
          pSum.textContent = theory.summary;
          c3.appendChild(pSum);

          const pTip = document.createElement("div");
          pTip.className = "theory-meta-txt";
          pTip.style.color = "#bae6fd";
          pTip.textContent = theory.tip;
          c3.appendChild(pTip);
        }
      }
    }
  }

  positionTheoryCallout(resolvedTarget, noteInfo, theory);
}

function updateFretboardLit() {
  let rNow = null, rNext = null, rNext2 = null;
  if (appMode === "rhythm") {
    if (isRhythmPlaying) {
      rNow = rhythmCurrentTarget;
      rNext = rhythmNextTarget;
      const pendIdx = rhythmChart.findIndex(n => n.status === "pending");
      if (pendIdx !== -1 && pendIdx + 2 < rhythmChart.length) {
        rNext2 = rhythmChart[pendIdx + 2];
      }
    } else {
      const pChart = getCachedRhythmPreviewChart();
      rNow = pChart[0] || null;
      rNext = pChart[1] || null;
      rNext2 = pChart[2] || null;
    }
  }

  const isLickMode = (appMode !== "rhythm") && (guideMode === "lick" && currentInstrument !== "bass");
  const lSteps = (isLickMode && typeof getResolvedLickSteps === "function") ? getResolvedLickSteps() : [];
  const activeLickIdx = isLickChallengeActive
    ? Math.min(lickChallengeStepIdx, Math.max(0, lSteps.length - 1))
    : (isAutoDemoPlaying ? lickPreviewStepIdx : lickPreviewStepIdx);
  const lNow = isLickMode ? (lSteps[activeLickIdx] || null) : null;
  const lNext = isLickMode ? (lSteps[activeLickIdx + 1] || null) : null;

  const applyBoxFocus = (appMode !== "rhythm") && (guideMode === "scale") && (practiceBoxId !== "all");

  for (let i = 0; i < fretboardNoteElements.length; i++) {
    const g = fretboardNoteElements[i];
    const notePc = parseInt(g.getAttribute("data-pc"), 10);
    const sIdx = parseInt(g.getAttribute("data-str"), 10);
    const fret = parseInt(g.getAttribute("data-fret"), 10);
    const isLit = litPcs.includes(notePc);
    const isJamTarget = isJamPlaying && jamTargetChordPcs.includes(notePc);
    const isJamGuide = isJamPlaying && jamGuideTonePcs.includes(notePc);
    const isJamRoot = isJamPlaying && jamCurrentRootPc === notePc;
    const isLickStep = isLickMode && lSteps.some(st => st.s === sIdx && st.fret === fret);
    const isRhythmNow = (rNow && rNow.s === sIdx && rNow.fret === fret) || (isLickMode && lNow && lNow.s === sIdx && lNow.fret === fret);
    const isRhythmNext = ((rNext && rNext.s === sIdx && rNext.fret === fret) || (isLickMode && lNext && lNext.s === sIdx && lNext.fret === fret)) && !isRhythmNow;
    const isRhythmNext2 = rNext2 && rNext2.s === sIdx && rNext2.fret === fret && !isRhythmNow && !isRhythmNext;
    const outOfFocusBox = (applyBoxFocus && !isFretInPracticeBox(sIdx, fret, practiceBoxId)) || (isLickMode && !isLickStep);

    g.classList.toggle("is-lit", isLit);
    g.classList.toggle("is-jam", isJamTarget && !isLit);
    g.classList.toggle("is-jam-guide", isJamGuide && !isLit);
    g.classList.toggle("is-jam-root", isJamRoot && !isLit);
    g.classList.toggle("is-lick-step", isLickStep);
    g.classList.toggle("is-rhythm-target", !!isRhythmNow);
    g.classList.toggle("is-rhythm-next", !!isRhythmNext);
    g.classList.toggle("is-rhythm-next2", !!isRhythmNext2);
    g.classList.toggle("is-box-dim", outOfFocusBox && !isLit);
  }
  const nowRel = isRhythmPlaying && audioCtx ? (audioCtx.currentTime - rhythmStartTime) - (rhythmLatencyMs / 1000) : 0;
  updateStringVibrationOverlay(rNow || lNow);
  renderFretboardHandOverlay(nowRel);
  if (appMode === "rhythm") {
    drawRhythmHighway(nowRel);
  }
  updateMusicTheoryCoach();
}

function drawFB() {
  renderStaticFretboard();
  updateFretboardLit();
  if (appMode === "rhythm" && !isRhythmPlaying) {
    drawRhythmHighway(0);
  }
}

function rebuildTunerUI() {
  const tunerLayout = $("tunerLayout");
  if (!tunerLayout) return;
  tunerLayout.innerHTML = "";
  const numStrings = strings.length;
  for (let i = 0; i < numStrings; i++) {
    const stringDiv = document.createElement("div");
    stringDiv.className = "tuner-string";
    stringDiv.setAttribute("data-string-idx", i);

    const peg = document.createElement("div");
    peg.className = "tuning-peg";

    const label = document.createElement("span");
    label.className = "string-label";
    const midi = strings[i];
    label.textContent = `${i + 1}${NOTE[pc(midi)]}`;

    stringDiv.appendChild(peg);
    stringDiv.appendChild(label);
    tunerLayout.appendChild(stringDiv);
  }
}

function updateTunerLabels() {
  rebuildTunerUI();
}

function updateTunerUI(detected) {
  const tunerLayout = $("tunerLayout");
  if (!tunerLayout) return;
  const tunerStrings = tunerLayout.querySelectorAll(".tuner-string");
  tunerStrings.forEach(el => { el.className = "tuner-string"; });

  if (!detected || detected.length === 0) return;

  const numStrings = strings.length;
  detected.forEach(n => {
    let minDiff = Infinity;
    let closestIdx = -1;
    for (let i = 0; i < numStrings; i++) {
      const diff = Math.abs(n.midi - strings[i]);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = i;
      }
    }

    if (closestIdx !== -1 && minDiff <= 1.5) {
      const targetMidi = strings[closestIdx];
      const cents = centsOff(n.f, targetMidi);
      const el = tunerLayout.querySelector(`.tuner-string[data-string-idx="${closestIdx}"]`);
      if (el) {
        el.classList.add("active");
        if (Math.abs(cents) < 10) {
          el.classList.add("in-tune");
          el.classList.add("tuned");
        } else if (cents < 0) {
          el.classList.add("flat");
        } else {
          el.classList.add("sharp");
        }
      }
    }
  });
}

function isCurrentModeMinor() {
  if (guideMode === "lick" && currentInstrument !== "bass") {
    if (isLickChallengeActive) stopLickChallenge();
    const lSteps = getResolvedLickSteps();
    if (lSteps.length === 0) return;

    isAutoDemoPlaying = true;
    lickPreviewStepIdx = 0;
    syncHarmonyConsoleUI();

    const msPerBeat = 60000 / Math.max(50, lickBpm || 84);
    let elapsedMs = 0;
    lSteps.forEach((st, idx) => {
      const tid = setTimeout(() => {
        if (!isAutoDemoPlaying) return;
        playMidiNote(st.midi);
        lickPreviewStepIdx = idx;
        hoveredFretNote = { s: st.s, fret: st.fret, finger: st.finger, pc: st.pc, midi: st.midi };
        litPcs = [st.pc];
        if ($("bigNote")) $("bigNote").textContent = NOTE[st.pc];
        if ($("degTxt")) $("degTxt").textContent = t("degPrefix") + (DEG[pc(st.midi - rootPc)] || "");
        if ($("hz")) $("hz").textContent = `${Math.round(midiToFreq(st.midi))}Hz`;
        updateHudArcGauge(0, false);
        const v = $("verdict");
        if (v) { v.textContent = t("verdictInScale"); v.className = "verdict ok"; }
        renderLickTracker(idx);
        updateFretboardLit();
      }, elapsedMs);
      autoDemoTimers.push(tid);
      elapsedMs += Math.round((st.beats || 0.5) * msPerBeat);
    });

    const endTid = setTimeout(() => {
      stopAutoDemo();
      renderLickTracker(-1);
    }, elapsedMs + 420);
    autoDemoTimers.push(endTid);
    return;
  }

  if (guideMode === "chord") {
    if (typeof onRoutineEvent === "function") onRoutineEvent("chord_demo", { chordTypeVal, currentVoicingIdx });
    return chordTypeVal === "minor" || chordTypeVal === "min7";
  }
  return ["natural_minor", "harmonic_minor", "melodic_minor", "minor_pent", "blues", "dorian", "phrygian"].includes(scaleId);
}

function renderCircleOfFifths() {
  const svg = $("circleSvg"); if (!svg) return;
  svg.innerHTML = "";

  const cx = 150, cy = 150, rOuter = 135, rMid = 95, rInner = 55;
  const minorActive = isCurrentModeMinor();
  const lookupMajorPc = minorActive ? pc(rootPc + 3) : rootPc;
  const rootIndex = CIRCLE_MAJOR.findIndex(k => CIRCLE_KEY_PC[k] === lookupMajorPc);
  const activeIdx = rootIndex !== -1 ? rootIndex : 0;

  for (let i = 0; i < 12; i++) {
    const startAngle = (i * 30 - 105) * (Math.PI / 180);
    const endAngle = ((i + 1) * 30 - 105) * (Math.PI / 180);
    const midAngle = (startAngle + endAngle) / 2;

    let classOuter = "circle-sector";
    let classInner = "circle-sector";

    if (i === activeIdx) {
      if (minorActive) {
        classInner += " active-root";
        classOuter += " relative-key";
      } else {
        classOuter += " active-root";
        classInner += " relative-key";
      }
    } else if (i === (activeIdx + 11) % 12 || i === (activeIdx + 1) % 12) {
      classOuter += " related-key";
    }

    const notePcVal = CIRCLE_KEY_PC[CIRCLE_MAJOR[i]];
    const minorPcVal = pc(notePcVal + 9);

    const x1 = cx + rOuter * Math.cos(startAngle), y1 = cy + rOuter * Math.sin(startAngle);
    const x2 = cx + rOuter * Math.cos(endAngle), y2 = cy + rOuter * Math.sin(endAngle);
    const x3 = cx + rMid * Math.cos(endAngle), y3 = cy + rMid * Math.sin(endAngle);
    const x4 = cx + rMid * Math.cos(startAngle), y4 = cy + rMid * Math.sin(startAngle);

    const pathOuter = document.createElementNS("http://www.w3.org/2000/svg", "path");
    pathOuter.setAttribute("d", `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rMid} ${rMid} 0 0 0 ${x4} ${y4} Z`);
    pathOuter.setAttribute("class", classOuter);
    pathOuter.setAttribute("data-pc", notePcVal);
    pathOuter.setAttribute("data-minor", "0");
    svg.appendChild(pathOuter);

    const txOuter = cx + ((rOuter + rMid) / 2) * Math.cos(midAngle);
    const tyOuter = cy + ((rOuter + rMid) / 2) * Math.sin(midAngle);

    const txtOuter = document.createElementNS("http://www.w3.org/2000/svg", "text");
    txtOuter.setAttribute("x", txOuter); txtOuter.setAttribute("y", tyOuter + 4);
    txtOuter.setAttribute("class", "circle-text");
    txtOuter.textContent = CIRCLE_MAJOR[i];
    svg.appendChild(txtOuter);

    const mx1 = cx + rMid * Math.cos(startAngle), my1 = cy + rMid * Math.sin(startAngle);
    const mx2 = cx + rMid * Math.cos(endAngle), my2 = cy + rMid * Math.sin(endAngle);
    const mx3 = cx + rInner * Math.cos(endAngle), my3 = cy + rInner * Math.sin(endAngle);
    const mx4 = cx + rInner * Math.cos(startAngle), my4 = cy + rInner * Math.sin(startAngle);

    const pathInner = document.createElementNS("http://www.w3.org/2000/svg", "path");
    pathInner.setAttribute("d", `M ${mx1} ${my1} A ${rMid} ${rMid} 0 0 1 ${mx2} ${my2} L ${mx3} ${my3} A ${rInner} ${rInner} 0 0 0 ${mx4} ${my4} Z`);
    pathInner.setAttribute("class", classInner);
    pathInner.setAttribute("data-pc", minorPcVal);
    pathInner.setAttribute("data-minor", "1");
    svg.appendChild(pathInner);

    const txInner = cx + ((rMid + rInner) / 2) * Math.cos(midAngle);
    const tyInner = cy + ((rMid + rInner) / 2) * Math.sin(midAngle);

    const txtInner = document.createElementNS("http://www.w3.org/2000/svg", "text");
    txtInner.setAttribute("x", txInner); txtInner.setAttribute("y", tyInner + 3);
    txtInner.setAttribute("class", "circle-text minor");
    txtInner.textContent = CIRCLE_MINOR[i];
    svg.appendChild(txtInner);
  }
}

// ---------- HUD Arc / Inline Pitch Cents Helper ----------
function updateHudArcGauge(cents, isIdle = false) {
  const inlineCents = $("hudInlineCents");
  if (inlineCents) {
    if (isIdle) {
      inlineCents.textContent = "";
      inlineCents.style.color = "";
    } else {
      const absC = Math.abs(cents);
      const col = absC <= 12 ? "#4ade80" : (absC <= 28 ? "#facc15" : "#f87171");
      const rounded = Math.round(cents);
      inlineCents.textContent = `· ${rounded > 0 ? "+" : ""}${rounded}¢`;
      inlineCents.style.color = col;
    }
  }
}

// ---------- Update Poly & Single Note Handlers ----------
function updatePoly(data) {
  const v = $("verdict");
  const activeNotes = data.notes || [];
  const chroma = data.chroma || [];
  const rms = data.rms || 0;

  if (isAutoDemoPlaying) {
    if (activeNotes.length === 0 && (!data.f || data.f <= 0)) return;
    stopAutoDemo(true);
  }

  // 1. Accumulate chroma for Scale Scanner if scanning
  if (isScanning && chroma && chroma.length === 12) {
    for (let i = 0; i < 12; i++) {
      scanChromaHistory[i] += chroma[i];
    }
  }

  if (activeNotes.length > 0) {
    selectedTheoryPc = null;
    litPcs = activeNotes.map(n => pc(n.midi));
  } else {
    litPcs = [];
  }

  updateFretboardLit();
  updateTunerUI(activeNotes);

  if (activeNotes.length === 0 && (!data.f || data.f <= 0)) {
    $("bigNote").textContent = "––";
    $("degTxt").textContent = "";
    $("hz").textContent = "";
    $("needle").style.left = "50%";
    updateHudArcGauge(0, true);
    v.textContent = (guideMode === "chord") ? t("verdictOutChord") : t("verdictOutScale");
    v.className = "verdict idle";
    return;
  }

  // Determine dominant/primary note and accurate cents
  let firstMidi = 69;
  let cents = 0;
  let primaryF = -1;

  if (data.f && data.f > 0) {
    primaryF = data.f;
    firstMidi = freqToMidi(data.f);
    cents = centsOff(data.f, firstMidi);
  } else if (activeNotes.length > 0) {
    const sortedNotes = [...activeNotes].sort((a, b) => (b.amp || 0) - (a.amp || 0));
    const dominant = sortedNotes[0];
    firstMidi = dominant.midi;
    primaryF = dominant.f;
    cents = centsOff(dominant.f, firstMidi);
  }

  updatePitchTracker(cents);
  if (primaryF > 0) {
    $("hz").textContent = `${Math.round(primaryF)}Hz`;
  } else {
    $("hz").textContent = activeNotes.map(n => `${Math.round(n.f)}Hz`).join(" · ");
  }
  $("needle").style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
  updateHudArcGauge(cents, false);

  if (isRecording) {
    const elapsed = (Date.now() - recStartTime) / 1000;
    const allMidis = activeNotes.length > 0 ? activeNotes.map(n => n.midi) : [firstMidi];
    const displayNote = activeNotes.length > 1
      ? activeNotes.map(n => NOTE[pc(n.midi)]).join(" · ")
      : NOTE[pc(firstMidi)];
    const chordPcsNow = (guideMode === "chord") ? (currentChordPcs.length > 0 ? currentChordPcs : getChordPcs(rootPc, chordTypeVal)) : [];
    const inTargetNow = (guideMode === "chord")
      ? allMidis.every(m => chordPcsNow.includes(pc(m)))
      : allMidis.every(m => inScale(m));
    recordingTimeline.push({
      t: elapsed,
      note: displayNote,
      midi: firstMidi,
      midis: allMidis,
      cents: cents,
      inScale: inTargetNow,
      deg: allMidis.map(m => DEG[pc(m - rootPc)]).filter(Boolean).join(" · ")
    });
  }

  if (isRhythmPlaying) {
    checkRhythmHit(activeNotes.length > 0 ? activeNotes : [{ f: primaryF, midi: firstMidi }], primaryF, firstMidi, cents);
  }
  if (isLickChallengeActive && typeof checkLickChallengeHit === "function") {
    checkLickChallengeHit(firstMidi, cents);
  }
  if (appMode === "ear" && window.StudioFeatures && window.StudioFeatures.ear) {
    window.StudioFeatures.ear.onCandidateMidi(firstMidi, false);
    if (window.StudioFeatures.stats) window.StudioFeatures.stats.recordActivity(0.12);
    return;
  }
  if (window.StudioFeatures && window.StudioFeatures.stats) {
    window.StudioFeatures.stats.recordActivity(0.08);
  }

  if (quizMode) {
    const p = pc(firstMidi);
    if (guideMode === "chord") {
    if (typeof onRoutineEvent === "function") onRoutineEvent("chord_demo", { chordTypeVal, currentVoicingIdx });
      const noteNames = activeNotes.map(n => NOTE[pc(n.midi)]).join(" · ");
      $("bigNote").textContent = noteNames || NOTE[p];
      if (!lock) {
        const hmmState = runHMM(chroma, rms);
        if (hmmState < 24) {
          const rootIndex = hmmState % 12;
          const isMinor = (hmmState >= 12);
          const targetIsMinor = ["minor", "min7", "min6", "min9", "m7b5", "dim7"].includes(chordTypeVal);
          const rootMatches = (rootIndex === pc(rootPc + targetInterval));
          const qualityMatches = (isMinor === targetIsMinor);
          if (rootMatches && qualityMatches) {
            detectedPcs = [...targetChordPcs];
            updateChordQuizPrompt();
            quizSolved();
          }
        }
      }
    } else {
      $("bigNote").textContent = labelMode === "deg" ? DEG[targetInterval] : NOTE[pc(rootPc + targetInterval)];
      const hit = (pc(firstMidi - rootPc) === targetInterval);
      if (!lock && hit && Math.abs(cents) < 40) {
        history.push(p); if (history.length > stabNeeded) history.shift();
        if (history.length >= stabNeeded && history.every(x => x === p)) quizSolved();
      } else if (!hit) {
        history = [];
      }
    }
  } else {
    const noteNames = activeNotes.map(n => NOTE[pc(n.midi)]).join(" · ");
    $("bigNote").textContent = (data.f > 0 && activeNotes.length <= 1) ? NOTE[pc(firstMidi)] : (noteNames || NOTE[pc(firstMidi)]);
    const activeChordPcs = (currentChordPcs && currentChordPcs.length > 0) ? currentChordPcs : getChordPcs(rootPc, chordTypeVal);
    const evalNotes = activeNotes.length > 0 ? activeNotes : [{ midi: firstMidi }];
    const allInTarget = (guideMode === "chord")
      ? evalNotes.every(n => activeChordPcs.includes(pc(n.midi)))
      : evalNotes.every(n => inScale(n.midi));
    const degrees = evalNotes.map(n => DEG[pc(n.midi - rootPc)]).filter(x => x).join(" · ");
    $("degTxt").textContent = degrees ? (t("degPrefix") + degrees) : "";
    if (allInTarget) {
      v.textContent = (guideMode === "chord") ? t("verdictInChord") : t("verdictInScale");
      v.className = "verdict ok";
    } else {
      v.textContent = (guideMode === "chord") ? t("verdictOutChord") : t("verdictOutScale");
      v.className = "verdict no";
    }
  }
}

function update(res) {
  const v = $("verdict");
  if (isAutoDemoPlaying) {
    if (res.f < 0) return;
    stopAutoDemo(true);
  }
  if (res.f < 0) {
    $("bigNote").textContent = "––";
    $("degTxt").textContent = "";
    $("hz").textContent = "";
    $("needle").style.left = "50%";
    updateHudArcGauge(0, true);
    v.textContent = (guideMode === "chord") ? t("verdictOutChord") : t("verdictOutScale");
    v.className = "verdict idle";
    litPcs = [];
    updateFretboardLit();
    updateTunerUI([]);
    return;
  }

  const m = freqToMidi(res.f);
  const p = pc(m);
  const cents = centsOff(res.f, m);

  if (isScanning) {
    scanChromaHistory[p] += 1.0;
  }

  updatePitchTracker(cents);
  litPcs = [p];
  updateFretboardLit();
  updateTunerUI([{ f: res.f, midi: m }]);
  $("hz").textContent = `${Math.round(res.f)}Hz`;
  $("needle").style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
  updateHudArcGauge(cents, false);

  const activeChordPcs = (currentChordPcs && currentChordPcs.length > 0) ? currentChordPcs : getChordPcs(rootPc, chordTypeVal);

  if (isRecording) {
    const elapsed = (Date.now() - recStartTime) / 1000;
    recordingTimeline.push({
      t: elapsed,
      note: NOTE[p],
      midi: m,
      midis: [m],
      cents: cents,
      inScale: (guideMode === "chord") ? activeChordPcs.includes(p) : inScale(m),
      deg: DEG[pc(m - rootPc)]
    });
  }

  if (isRhythmPlaying) {
    checkRhythmHit([{ f: res.f, midi: m }], res.f, m, cents);
  }
  if (isLickChallengeActive && typeof checkLickChallengeHit === "function") {
    checkLickChallengeHit(m, cents);
  }
  if (appMode === "ear" && window.StudioFeatures && window.StudioFeatures.ear) {
    window.StudioFeatures.ear.onCandidateMidi(m, false);
    if (window.StudioFeatures.stats) window.StudioFeatures.stats.recordActivity(0.10);
    return;
  }
  if (window.StudioFeatures && window.StudioFeatures.stats) {
    window.StudioFeatures.stats.recordActivity(0.05);
  }

  if (quizMode) {
    if (guideMode === "chord") {
    if (typeof onRoutineEvent === "function") onRoutineEvent("chord_demo", { chordTypeVal, currentVoicingIdx });
      $("bigNote").textContent = NOTE[p];
      const hit = targetChordPcs.includes(p);
      if (!lock && hit && Math.abs(cents) < 40) {
        history.push(p); if (history.length > stabNeeded) history.shift();
        if (history.length >= stabNeeded && history.every(x => x === p)) {
          if (!detectedPcs.includes(p)) {
            detectedPcs.push(p);
            updateChordQuizPrompt();
          }
          if (detectedPcs.length === targetChordPcs.length) quizSolved();
        }
      } else if (!hit) { history = []; }
    } else {
      $("bigNote").textContent = labelMode === "deg" ? DEG[targetInterval] : NOTE[pc(rootPc + targetInterval)];
      const hit = (pc(m - rootPc) === targetInterval);
      if (!lock && hit && Math.abs(cents) < 40) {
        history.push(p); if (history.length > stabNeeded) history.shift();
        if (history.length >= stabNeeded && history.every(x => x === p)) quizSolved();
      } else if (!hit) { history = []; }
    }
  } else {
    $("bigNote").textContent = NOTE[p];
    const interval = pc(m - rootPc);
    const isChordTarget = (guideMode === "chord");
    const isToneOk = isChordTarget ? activeChordPcs.includes(p) : inScale(m);
    if (isToneOk) {
      $("degTxt").textContent = t("degPrefix") + DEG[interval];
      v.textContent = isChordTarget ? t("verdictInChord") : t("verdictInScale");
      v.className = "verdict ok";
    } else {
      $("degTxt").textContent = "";
      v.textContent = isChordTarget ? t("verdictOutChord") : t("verdictOutScale");
      v.className = "verdict no";
    }
  }
}

function loop() {
  if (!running) return;
  if (ws && ws.readyState === WebSocket.OPEN) {
    raf = null;
    return;
  }
  if (!analyser || !buf) return;
  analyser.getFloatTimeDomainData(buf);
  update(autoCorrelate(buf, audioCtx.sampleRate));
  raf = requestAnimationFrame(loop);
}

// ---------- Audio Lifecycle ----------
async function connect(id) {
  ensureAudioCtx();
  if (!monitorGainNode && audioCtx) {
    monitorGainNode = audioCtx.createGain();
    monitorGainNode.gain.setValueAtTime(isMonitoringEnabled ? monitorVolume : 0, audioCtx.currentTime);
    monitorGainNode.connect(audioCtx.destination);
  }

  if (ws) {
    try { ws.close(); } catch (e) { }
    ws = null;
  }
  if (id === "asio_ws" || (id && id.startsWith("asio_dev_"))) {
    if (source) { source.disconnect(); source = null; }
    if (stream) { stream.getTracks().forEach(tk => tk.stop()); stream = null; }
    await connectAsioWs();
    if (id && id.startsWith("asio_dev_")) {
      const devId = parseInt(id.slice("asio_dev_".length), 10);
      currentAsioDeviceId = devId;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "select_asio_device", device_id: devId }));
      }
    }
    return;
  }
  if (source) source.disconnect();
  if (stream) stream.getTracks().forEach(tk => tk.stop());
  stream = await getStream(id);
  source = audioCtx.createMediaStreamSource(stream);
  analyser = audioCtx.createAnalyser(); 
  analyser.fftSize = (currentInstrument === "bass") ? 4096 : 2048;
  buf = new Float32Array(analyser.fftSize);
  source.connect(analyser);

  syncWebAmpRouting();
  if (running) {
    if (raf) cancelAnimationFrame(raf);
    loop();
  }
}

async function start() {
  if (isAutoDemoPlaying) stopAutoDemo();
  $("err").textContent = "";
  const devId = $("deviceSel") ? $("deviceSel").value : "mic_default";
  try {
    await connect(devId);
    if (devId && !devId.startsWith("asio_")) {
      await listDevices();
      updateAsioStatusBadge("web");
    } else {
      updateAsioStatusBadge("ok");
      closeAsioSmartPopover();
    }
    running = true;
    $("led").classList.add("on"); $("powerTxt").textContent = t("powerOn");
    $("startBtn").textContent = t("btnStop");
    $("startBtn").classList.add("danger");
    if (quizMode) {
      newQuiz();
    } else {
      $("prompt").textContent = (guideMode === "chord") ? t("promptChordHover") : t("promptPlay");
    }
    loop();
  } catch (e) {
    const isAsioChoice = (devId === "asio_ws" || (devId && devId.startsWith("asio_dev_")));
    if (isAsioChoice) {
      updateAsioStatusBadge("warn");
      stop();
      $("err").textContent = "";
      openAsioSmartPopover();
    } else {
      $("err").textContent = e.message;
      stop();
    }
  }
}

function stop() {
  if (isAutoDemoPlaying) stopAutoDemo();
  running = false; if (raf) cancelAnimationFrame(raf);
  if (isRecording) {
    try { stopRecording(); } catch (e) { }
  }
  if (isScanning) {
    try { stopScan(); } catch (e) { }
  }
  if (source) {
    try { source.disconnect(); } catch (e) { }
    source = null;
  }
  if (analyser) {
    try { analyser.disconnect(); } catch (e) { }
    analyser = null;
  }
  if (stream) {
    stream.getTracks().forEach(tk => tk.stop());
    stream = null;
  }
  if (ws) {
    try { ws.close(); } catch (e) { }
    ws = null;
  }
  $("led").classList.remove("on"); $("powerTxt").textContent = t("powerOff");
  $("startBtn").textContent = t("btnStart");
  $("startBtn").classList.remove("danger");
  $("bigNote").textContent = "––"; litPcs = []; updateFretboardLit();
  updateTunerUI([]);
  updateHudArcGauge(0, true);
  refreshDynamic();
}

function refreshDynamic() {
  if ($("powerTxt")) $("powerTxt").textContent = running ? t("powerOn") : t("powerOff");
  if ($("startBtn")) {
    $("startBtn").textContent = running ? t("btnStop") : t("btnStart");
    $("startBtn").classList.toggle("danger", running);
  }
  if ($("modeSub")) {
    $("modeSub").textContent = appMode === "rhythm" ? t("subRhythm") : (quizMode ? t("subQuiz") : t("subPractice"));
  }
  if ($("btnRhythmToggle")) {
    $("btnRhythmToggle").textContent = isRhythmPlaying ? t("btnRhythmStop") : t("btnRhythmStart");
    $("btnRhythmToggle").classList.toggle("danger", isRhythmPlaying);
  }
  if (!isRhythmPlaying && $("rhythmJudgeBanner")) {
    $("rhythmJudgeBanner").textContent = t("rhythmReady");
  }
  if (isRhythmPlaying || appMode === "rhythm") {
    drawRhythmHighway(audioCtx ? audioCtx.currentTime : 0);
  }
}

// ---------- Practice Tools & Quiz ----------
function newQuiz() {
  lock = false; history = []; detectedPcs = [];
  const set = SCALES[scaleId];
  targetInterval = set[Math.floor(Math.random() * set.length)];

  if (guideMode === "lick" && currentInstrument !== "bass") {
    if (isLickChallengeActive) stopLickChallenge();
    const lSteps = getResolvedLickSteps();
    if (lSteps.length === 0) return;

    isAutoDemoPlaying = true;
    lickPreviewStepIdx = 0;
    syncHarmonyConsoleUI();

    const msPerBeat = 60000 / Math.max(50, lickBpm || 84);
    let elapsedMs = 0;
    lSteps.forEach((st, idx) => {
      const tid = setTimeout(() => {
        if (!isAutoDemoPlaying) return;
        playMidiNote(st.midi);
        lickPreviewStepIdx = idx;
        hoveredFretNote = { s: st.s, fret: st.fret, finger: st.finger, pc: st.pc, midi: st.midi };
        litPcs = [st.pc];
        if ($("bigNote")) $("bigNote").textContent = NOTE[st.pc];
        if ($("degTxt")) $("degTxt").textContent = t("degPrefix") + (DEG[pc(st.midi - rootPc)] || "");
        if ($("hz")) $("hz").textContent = `${Math.round(midiToFreq(st.midi))}Hz`;
        updateHudArcGauge(0, false);
        const v = $("verdict");
        if (v) { v.textContent = t("verdictInScale"); v.className = "verdict ok"; }
        renderLickTracker(idx);
        updateFretboardLit();
      }, elapsedMs);
      autoDemoTimers.push(tid);
      elapsedMs += Math.round((st.beats || 0.5) * msPerBeat);
    });

    const endTid = setTimeout(() => {
      stopAutoDemo();
      renderLickTracker(-1);
    }, elapsedMs + 420);
    autoDemoTimers.push(endTid);
    return;
  }

  if (guideMode === "chord") {
    if (typeof onRoutineEvent === "function") onRoutineEvent("chord_demo", { chordTypeVal, currentVoicingIdx });
    const chordTypes = ["major", "minor", "dom7", "maj7", "min7", "sus2", "sus4", "maj6", "m7b5"];
    const selectedType = chordTypes[Math.floor(Math.random() * chordTypes.length)];
    const targetRootPc = pc(rootPc + targetInterval);
    const rootName = NOTE[targetRootPc];
    const typeLabel = t("chord_" + selectedType);

    targetChordName = `${rootName} ${typeLabel}`;
    targetChordPcs = getChordPcs(targetRootPc, selectedType);
    updateChordQuizPrompt();
  } else {
    const targetNoteName = labelMode === "deg" ? DEG[targetInterval] : NOTE[pc(rootPc + targetInterval)];
    $("prompt").textContent = t("promptTarget") + " " + targetNoteName;
  }
  $("verdict").textContent = t("verdictWait"); $("verdict").className = "verdict wait";
}

function updateChordQuizPrompt() {
  const missingPcs = targetChordPcs.filter(p => !detectedPcs.includes(p));
  const missingNames = missingPcs.map(p => NOTE[p]).join(", ");
  if (missingPcs.length === 0) {
    $("prompt").textContent = `✓ ${targetChordName} ${t("promptChordComplete")}`;
  } else {
    $("prompt").textContent = `${t("promptPlayChord")}: ${targetChordName} (${t("promptMissing")}: ${missingNames})`;
  }
}

function quizSolved() {
  lock = true; score++; streak++;
  $("scoreEl").textContent = score; $("streakEl").textContent = streak;
  $("verdict").textContent = t("verdictOk"); $("verdict").className = "verdict ok";
  if (typeof onRoutineEvent === "function") onRoutineEvent("quiz_solved");
  if (window.StudioFeatures && window.StudioFeatures.stats) window.StudioFeatures.stats.recordSolved();
  setTimeout(() => { if (running && quizMode) newQuiz(); }, 900);
}

let masterSynthBus = null;
function getMasterSynthBus() {
  if (!masterSynthBus && audioCtx) {
    masterSynthBus = audioCtx.createGain();
    masterSynthBus.gain.setValueAtTime(1.0, audioCtx.currentTime);
    masterSynthBus.connect(audioCtx.destination);
  }
  return masterSynthBus || (audioCtx ? audioCtx.destination : null);
}

function playMidiNote(midi) {
  try { ensureAudioCtx(); } catch (e) { return; }
  const freq = midiToFreq(midi);
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.3, audioCtx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.2);

  osc.connect(gain);
  const dest = getMasterSynthBus();
  if (dest) gain.connect(dest);

  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + 1.2);

  osc.onended = () => { try { osc.disconnect(); gain.disconnect(); } catch (e) { } };
}

function playJamSynthChord(chordSpecOrRootPc, isMinorLegacy = false, durationSec = 2.0, time = (audioCtx ? audioCtx.currentTime : 0)) {
  try { ensureAudioCtx(); } catch (e) { return; }
  const isSpec = chordSpecOrRootPc && typeof chordSpecOrRootPc === "object";
  const rPc = isSpec ? chordSpecOrRootPc.chordRootPc : chordSpecOrRootPc;
  const ivs = isSpec && Array.isArray(chordSpecOrRootPc.intervals)
    ? chordSpecOrRootPc.intervals
    : [0, isMinorLegacy ? 3 : 4, 7];

  const bassMidi = rPc + 36;
  const chordMidis = [bassMidi, ...ivs.map(iv => rPc + 48 + iv)];
  const baseTime = Math.max(audioCtx.currentTime, time);

  const scheduleVoice = (midi, startAt, dur, peakGain, oscType) => {
    const freq = midiToFreq(midi);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = oscType;
    osc.frequency.setValueAtTime(freq, startAt);

    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    osc.connect(gain);
    const dest = getMasterSynthBus();
    if (dest) gain.connect(dest);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.02);
    osc.onended = () => { try { osc.disconnect(); gain.disconnect(); } catch (e) { } };
  };

  chordMidis.forEach((midi, idx) => {
    const startTime = baseTime + (idx * 0.022);
    const g = idx === 0 ? 0.14 : 0.095;
    scheduleVoice(midi, startTime, durationSec * 0.92, g, idx === 0 ? "sine" : "triangle");
  });

  // Soft beat-3 comping re-articulation for richer 4/4 groove
  if (durationSec >= 1.2) {
    const halfTime = baseTime + durationSec * 0.5;
    ivs.slice(0, 3).forEach((iv, idx) => {
      scheduleVoice(rPc + 48 + iv, halfTime + idx * 0.015, durationSec * 0.45, 0.06, "triangle");
    });
  }
}

function playMetronomeClick(accentLevel, time = (audioCtx ? audioCtx.currentTime : 0)) {
  try { ensureAudioCtx(); } catch (e) { return; }
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  // accentLevel: true/2 = Downbeat (강박), 1 = Sub-accent (중강박, e.g. 4th pulse in 6/8 or 3rd beat in 4/4), false/0 = Weak pulse (약박)
  const level = (accentLevel === true) ? 2 : (accentLevel === false ? 0 : (accentLevel || 0));
  const freq = level === 2 ? 1320 : (level === 1 ? 980 : 740);
  const peakGain = level === 2 ? 0.35 : (level === 1 ? 0.25 : 0.16);
  const clickTime = Math.max(audioCtx.currentTime, time);
  osc.frequency.setValueAtTime(freq, clickTime);

  gain.gain.setValueAtTime(peakGain, clickTime);
  gain.gain.exponentialRampToValueAtTime(0.001, clickTime + 0.05);

  osc.connect(gain);
  const dest = getMasterSynthBus();
  if (dest) gain.connect(dest);

  osc.start(clickTime);
  osc.stop(clickTime + 0.05);

  osc.onended = () => { try { osc.disconnect(); gain.disconnect(); } catch (e) { } };
}

function startScan() {
  if (isScanning) return;
  isScanning = true;
  scanTimeElapsed = 0;
  scanChromaHistory = Array(12).fill(0);

  const setScanMessage = (msg) => {
    const resBox = $("scanResults");
    if (!resBox) return;
    resBox.textContent = "";
    const div = document.createElement("div");
    div.style.cssText = "text-align:center; padding:12px; color:var(--sub);";
    div.textContent = msg;
    resBox.appendChild(div);
  };

  $("btnScanStart").style.display = "none";
  $("btnScanStop").style.display = "inline-block";
  $("scanProgress").style.display = "block";
  $("scanBar").style.width = "0%";
  setScanMessage(t("scanListening"));

  scanInterval = setInterval(() => {
    scanTimeElapsed += 200;
    const pct = Math.min(100, (scanTimeElapsed / scanDuration) * 100);
    $("scanBar").style.width = pct + "%";

    if (scanTimeElapsed >= scanDuration) {
      finishScan();
    }
  }, 200);
}

function stopScan() {
  if (!isScanning) return;
  isScanning = false;
  if (scanInterval) clearInterval(scanInterval);
  scanInterval = null;
  $("btnScanStart").style.display = "inline-block";
  $("btnScanStop").style.display = "none";
  $("scanProgress").style.display = "none";
}

function finishScan() {
  stopScan();
  const resBox = $("scanResults");
  const sumHist = scanChromaHistory.reduce((a, b) => a + b, 0);
  if (sumHist === 0) {
    if (resBox) {
      resBox.textContent = "";
      const div = document.createElement("div");
      div.style.cssText = "text-align:center; padding:12px; color:var(--sub);";
      div.textContent = t("scanNoNotes");
      resBox.appendChild(div);
    }
    return;
  }

  const normHist = scanChromaHistory.map(v => v / sumHist);
  const candidates = [];

  SCALE_IDS.forEach(sId => {
    const scaleTmpl = SCALES[sId];
    for (let r = 0; r < 12; r++) {
      const vec = Array(12).fill(0);
      scaleTmpl.forEach(interval => { vec[(r + interval) % 12] = 1.0; });

      let dot = 0, normVec = 0, normHistSq = 0;
      for (let i = 0; i < 12; i++) {
        dot += normHist[i] * vec[i];
        normVec += vec[i] * vec[i];
        normHistSq += normHist[i] * normHist[i];
      }

      const sim = (normVec > 0 && normHistSq > 0) ? (dot / (Math.sqrt(normVec) * Math.sqrt(normHistSq))) : 0;
      candidates.push({ rootPc: r, scaleId: sId, score: sim });
    }
  });

  candidates.sort((a, b) => b.score - a.score);
  const topResults = candidates.slice(0, 5);

  if (!resBox) return;
  resBox.textContent = "";
  const hdr = document.createElement("div");
  hdr.style.cssText = "margin-bottom:8px; font-weight:bold; font-size:12px; color:var(--tone);";
  hdr.textContent = `${t("scanTopMatches")}:`;
  resBox.appendChild(hdr);

  topResults.forEach((res, idx) => {
    const rootName = NOTE[res.rootPc];
    const scaleName = t("scale_" + res.scaleId);
    const scorePct = Math.round(res.score * 100);

    const row = document.createElement("div");
    row.className = "scan-result-item";
    row.style.cssText = "display:flex; justify-content: space-between; align-items:center; padding:8px 12px; margin-bottom:6px; background:var(--bg); border:1px solid #334155; border-radius:6px; cursor:pointer;";

    const left = document.createElement("div");
    const titleSpan = document.createElement("span");
    titleSpan.style.cssText = "font-weight:bold; font-size:13px; color:#ffffff;";
    titleSpan.textContent = `${idx + 1}. ${rootName} ${scaleName}`;
    left.appendChild(titleSpan);

    const right = document.createElement("div");
    right.style.cssText = "display:flex; align-items:center; gap:8px;";
    const pctSpan = document.createElement("span");
    pctSpan.style.cssText = "font-size:12px; color:var(--ok); font-weight:bold;";
    pctSpan.textContent = `${scorePct}%`;
    const applySpan = document.createElement("span");
    applySpan.style.cssText = "font-size:11px; padding:2px 6px; background:var(--tone); color:#0f172a; border-radius:4px; font-weight:bold;";
    applySpan.textContent = t("scanApply");
    right.appendChild(pctSpan);
    right.appendChild(applySpan);

    row.appendChild(left);
    row.appendChild(right);
    row.addEventListener("click", () => {
      rootPc = res.rootPc;
      scaleId = res.scaleId;
      $("keySel").value = res.rootPc;
      $("scaleSel").value = res.scaleId;
      drawFB();
      if (quizMode) newQuiz();
    });
    resBox.appendChild(row);
  });
}

let nextJamTime = 0;

function rebuildJamProgSel() {
  const sel = $("jamProgSel");
  if (!sel) return;
  const prev = jamProgressionKey;
  sel.textContent = "";
  const order = [
    "pop", "blues12", "minor_blues", "citypop", "jpop_royal",
    "neosoul", "jazz", "minor_251", "dorian_vamp",
    "mixolydian_vamp", "andalusian", "ballad_canon", "sad"
  ];
  order.forEach(k => {
    if (!JAM_PROGRESSIONS[k]) return;
    const o = document.createElement("option");
    o.value = k;
    o.textContent = t("jamProg_" + k);
    sel.appendChild(o);
  });
  jamProgressionKey = JAM_PROGRESSIONS[prev] ? prev : "pop";
  sel.value = jamProgressionKey;
}

function syncJamStageBanner(nextChordLabel = "") {
  const pill = $("liveJamStagePill");
  const legendWrap = $("legendJamWrap");
  if (legendWrap) legendWrap.style.display = isJamPlaying ? "inline-flex" : "none";
  if (!pill) return;

  if (!isJamPlaying || !jamStepSpec) {
    pill.style.display = "none";
    return;
  }
  pill.style.display = "inline-flex";
  const chordName = `${NOTE[jamStepSpec.chordRootPc]}${jamStepSpec.suffix}`;
  const guideNames = jamGuideTonePcs.map(p => NOTE[p]).join(" · ");
  const prog = JAM_PROGRESSIONS[jamProgressionKey] || JAM_PROGRESSIONS.pop;
  const curBar = ((jamBarIndex % prog.length) + prog.length) % prog.length + 1;

  if ($("liveJamChordTxt")) $("liveJamChordTxt").textContent = chordName;
  if ($("liveJamNextTxt")) $("liveJamNextTxt").textContent = nextChordLabel ? `→ ${nextChordLabel}` : "";
  if ($("liveJamGuideTxt")) $("liveJamGuideTxt").textContent = `${t("jamGuideTonesLbl")}: ${guideNames}`;
  if ($("liveJamBarTxt")) $("liveJamBarTxt").textContent = `${curBar}/${prog.length}`;
}

function startJamTrack() {
  if (isJamPlaying) return;
  ensureAudioCtx();
  isJamPlaying = true;
  jamBarIndex = 0;
  nextJamTime = audioCtx.currentTime + 0.05;
  if ($("btnJam")) {
    $("btnJam").textContent = t("btnJamStop");
    $("btnJam").className = "btn-primary-action danger";
  }
  stepJamTrack();
}

function stopJamTrack() {
  isJamPlaying = false;
  if (jamTimer) clearTimeout(jamTimer);
  jamTimer = null;
  jamTargetChordPcs = [];
  jamGuideTonePcs = [];
  jamCurrentRootPc = null;
  jamStepSpec = null;
  if ($("btnJam")) {
    $("btnJam").textContent = t("btnJamPlay");
    $("btnJam").className = "btn-primary-action";
  }
  if ($("jamCurrentChord")) $("jamCurrentChord").textContent = "––";
  if ($("jamGuideTonesTxt")) $("jamGuideTonesTxt").textContent = "";
  const prog = JAM_PROGRESSIONS[jamProgressionKey] || JAM_PROGRESSIONS.pop;
  if ($("jamBarCounter")) $("jamBarCounter").textContent = `${t("lblBar")} 1/${prog.length}`;
  syncJamStageBanner();
  drawFB();
}

function stepJamTrack() {
  if (!isJamPlaying) return;
  ensureAudioCtx();

  const prog = JAM_PROGRESSIONS[jamProgressionKey] || JAM_PROGRESSIONS.pop;
  const barIdxInProg = jamBarIndex % prog.length;
  const chordItem = prog[barIdxInProg];
  const nextItem = prog[(barIdxInProg + 1) % prog.length];

  const getSpec = (item) => {
    if (globalThis.GuitarContentPack && globalThis.GuitarContentPack.getJamChordSpec) {
      return globalThis.GuitarContentPack.getJamChordSpec(rootPc, item);
    }
    const r = pc(rootPc + (item.deg || 0));
    const isM = !!item.isMinor || item.quality === "min" || item.quality === "m7";
    return {
      chordRootPc: r,
      suffix: isM ? "m" : "",
      intervals: [0, isM ? 3 : 4, 7],
      guideIntervals: [isM ? 3 : 4],
      chordPcs: [r, pc(r + (isM ? 3 : 4)), pc(r + 7)],
      guidePcs: [pc(r + (isM ? 3 : 4))]
    };
  };

  const spec = getSpec(chordItem);
  const nextSpec = getSpec(nextItem);
  jamStepSpec = spec;
  jamCurrentRootPc = spec.chordRootPc;
  jamTargetChordPcs = spec.chordPcs;
  jamGuideTonePcs = spec.guidePcs;

  const chordName = `${NOTE[spec.chordRootPc]}${spec.suffix}`;
  const nextChordName = `${NOTE[nextSpec.chordRootPc]}${nextSpec.suffix}`;
  const guideNames = spec.guidePcs.map(p => NOTE[p]).join(" · ");

  if ($("jamCurrentChord")) $("jamCurrentChord").textContent = chordName;
  if ($("jamGuideTonesTxt")) $("jamGuideTonesTxt").textContent = `${t("jamGuideTonesLbl")}: ${guideNames}`;
  if ($("jamBarCounter")) $("jamBarCounter").textContent = `${t("lblBar")} ${barIdxInProg + 1}/${prog.length}`;
  syncJamStageBanner(nextChordName);

  const barDurationSec = (60 / jamBpm) * 4;
  playJamSynthChord(spec, false, barDurationSec, nextJamTime);
  drawFB();

  jamBarIndex++;
  nextJamTime += barDurationSec;
  const delayMs = Math.max(25, (nextJamTime - audioCtx.currentTime - 0.05) * 1000);
  jamTimer = setTimeout(stepJamTrack, delayMs);
}

let nextMetroTime = 0;

function startMetronome() {
  if (isMetroPlaying) return;
  ensureAudioCtx();
  isMetroPlaying = true;
  metroBeatCount = 0;
  metroBarCount = 0;
  nextMetroTime = audioCtx.currentTime + 0.05;
  $("btnMetro").textContent = t("btnMetroStop");
  $("btnMetro").className = "btn-primary-action danger";
  stepMetronome();
}

function stopMetronome() {
  isMetroPlaying = false;
  if (metroTimer) clearTimeout(metroTimer);
  metroTimer = null;
  $("btnMetro").textContent = t("btnMetroStart");
  $("btnMetro").className = "btn-primary-action";
  document.querySelectorAll(".metro-dot").forEach(d => d.className = "metro-dot");
}

function stepMetronome() {
  if (!isMetroPlaying) return;
  ensureAudioCtx();

  const currentBeatInBar = metroBeatCount % 4;
  const isDownbeat = (currentBeatInBar === 0);

  playMetronomeClick(isDownbeat, nextMetroTime);

  const dots = document.querySelectorAll(".metro-dot");
  dots.forEach((d, idx) => {
    if (idx === currentBeatInBar) {
      d.className = isDownbeat ? "metro-dot active downbeat" : "metro-dot active";
    } else {
      d.className = "metro-dot";
    }
  });

  metroBeatCount++;
  if (currentBeatInBar === 3) {
    metroBarCount++;
    if (isAutoSpeedUp && metroBarCount % 4 === 0) {
      metroBpm = Math.min(240, metroBpm + 5);
      $("metroBpm").value = metroBpm;
      $("metroBpmVal").textContent = metroBpm;
    }
  }

  const intervalSec = 60 / metroBpm;
  nextMetroTime += intervalSec;
  const delayMs = Math.max(15, (nextMetroTime - audioCtx.currentTime - 0.02) * 1000);
  metroTimer = setTimeout(stepMetronome, delayMs);
}

function rebuildScaleSel() {
  const sel = $("scaleSel"); if (!sel) return;
  sel.textContent = "";
  const cp = globalThis.GuitarContentPack;
  if (cp && cp.SCALE_GROUPS) {
    Object.entries(cp.SCALE_GROUPS).forEach(([grpKey, ids]) => {
      const og = document.createElement("optgroup");
      og.label = t("scale_cat_" + grpKey);
      ids.forEach(id => {
        if (!SCALES[id]) return;
        const o = document.createElement("option");
        o.value = id;
        o.textContent = t("scale_" + id);
        og.appendChild(o);
      });
      if (og.children.length > 0) sel.appendChild(og);
    });
  } else {
    SCALE_IDS.forEach(id => {
      const o = document.createElement("option");
      o.value = id; o.textContent = t("scale_" + id);
      sel.appendChild(o);
    });
  }
  if (!SCALES[scaleId]) scaleId = "minor_pent";
  sel.value = scaleId;
}

function rebuildChordTypeSel() {
  const sel = $("chordTypeSel"); if (!sel) return;
  sel.textContent = "";
  const cp = globalThis.GuitarContentPack;
  if (cp && cp.CHORD_GROUPS) {
    Object.entries(cp.CHORD_GROUPS).forEach(([grpKey, ids]) => {
      const og = document.createElement("optgroup");
      og.label = t("chord_cat_" + grpKey);
      ids.forEach(id => {
        const o = document.createElement("option");
        o.value = id;
        o.textContent = t("chord_" + id);
        og.appendChild(o);
      });
      if (og.children.length > 0) sel.appendChild(og);
    });
  } else {
    ["major", "minor", "dom7", "maj7", "min7"].forEach(id => {
      const o = document.createElement("option");
      o.value = id; o.textContent = t("chord_" + id);
      sel.appendChild(o);
    });
  }
  sel.value = chordTypeVal;
}

function rebuildTuningSel() {
  const sel = $("tuningSel"); if (!sel) return;
  sel.innerHTML = "";
  const tDict = getTuningsForInstrument();
  Object.keys(tDict).forEach(id => {
    const o = document.createElement("option");
    o.value = id; o.textContent = t("tuning_" + id);
    sel.appendChild(o);
  });
  if (!tDict[currentTuningId]) {
    currentTuningId = Object.keys(tDict)[0];
  }
  sel.value = currentTuningId;
}

function setInstrument(instr) {
  currentInstrument = instr;
  const tDict = getTuningsForInstrument();
  currentTuningId = Object.keys(tDict)[0];
  baseStrings = [...tDict[currentTuningId]];
  if (instr === "bass") {
    capoFret = 0;
    if ($("capoSel")) $("capoSel").value = "0";
  }
  applyEffectiveStrings();
  if ($("capoField")) $("capoField").style.display = (instr === "bass") ? "none" : "block";

  if (analyser) {
    analyser.fftSize = (currentInstrument === "bass") ? 4096 : 2048;
    buf = new Float32Array(analyser.fftSize);
  }

  const accTunerTitle = document.querySelector("#accItemTuner .acc-title");
  if (accTunerTitle) {
    accTunerTitle.textContent = (currentInstrument === "bass") ? t("accTunerBass") : t("accTuner");
  }

  const bassBox = $("bassGrooveHintBox");
  if (bassBox) {
    bassBox.style.display = (currentInstrument === "bass") ? "block" : "none";
  }

  const isBass = (currentInstrument === "bass");
  if ($("toggleLick")) $("toggleLick").style.display = isBass ? "none" : "inline-flex";
  if ($("guideToggle")) $("guideToggle").classList.toggle("three-way", !isBass);
  if ($("btnToggleRoutine")) $("btnToggleRoutine").style.display = isBass ? "none" : "inline-flex";
  if ($("stageBodyCapsule")) $("stageBodyCapsule").style.display = isBass ? "none" : "inline-flex";
  if ($("guitarBodyField")) $("guitarBodyField").style.display = isBass ? "none" : "block";
  if ($("btnHandOpacity")) $("btnHandOpacity").style.display = isBass ? "none" : "inline-flex";
  if ($("handOpacityField")) $("handOpacityField").style.display = isBass ? "none" : "block";
  if (isBass) {
    if (guideMode === "lick") {
      if (typeof setGuideMode === "function") setGuideMode("scale");
      else guideMode = "scale";
    }
    if (typeof toggleRoutineArena === "function") toggleRoutineArena(false);
  }

  rebuildTuningSel();
  rebuildCustomTuningUI();
  rebuildTunerUI();
  drawFB();
}

// ---------- 3-Tier Recording Studio & Smart Replay Engine ----------
let isRecording = false;
let recStartTime = 0;
let recTimerInterval = null;
let mediaRecorder = null;
let recDestNode = null;
let recordedAudioChunks = [];
let recordedAudioBlob = null;
let recordedAudioUrl = null;
let recordingTimeline = [];
let replayRaf = null;

function audioBufferToWav(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const dataLength = buffer.length * blockAlign;
  const bufferLength = 44 + dataLength;

  const arrayBuffer = new ArrayBuffer(bufferLength);
  const view = new DataView(arrayBuffer);

  function writeString(offset, string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      let sample = buffer.getChannelData(ch)[i];
      sample = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
      offset += 2;
    }
  }

  return new Blob([view], { type: 'audio/wav' });
}

let activeRecMode = "browser";

function startRecording() {
  activeRecMode = $("recModeSel") ? $("recModeSel").value : "browser";
  const shouldMix = $("recMixCheck") ? $("recMixCheck").checked : true;

  isRecording = true;
  recStartTime = Date.now();
  recordingTimeline = [];

  const btn = $("btnRecordToggle");
  if (btn) btn.classList.add("recording");
  if ($("btnRecordTxt")) $("btnRecordTxt").textContent = t("btnRecStop");
  const timerBadge = $("recTimerBadge");
  if (timerBadge) timerBadge.style.display = "inline-flex";
  if ($("recTimerTxt")) $("recTimerTxt").textContent = "00:00";
  if ($("asioRecNotice")) $("asioRecNotice").style.display = "none";
  if ($("recResultsSection")) $("recResultsSection").style.display = "none";

  recTimerInterval = setInterval(() => {
    const elapsedSec = Math.floor((Date.now() - recStartTime) / 1000);
    const mins = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
    const secs = String(elapsedSec % 60).padStart(2, "0");
    if ($("recTimerTxt")) $("recTimerTxt").textContent = `${mins}:${secs}`;
  }, 500);

  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify({ type: "set_browser_recording", enabled: true }));
      if (activeRecMode === "asio") {
        ws.send(JSON.stringify({ type: "start_asio_recording" }));
      }
    } catch (e) { }
  }

  try {
    ensureAudioCtx();
    recDestNode = audioCtx.createMediaStreamDestination();

    if (source) {
      try { source.connect(recDestNode); } catch (e) { }
    }
    if (shouldMix) {
      const bus = getMasterSynthBus();
      if (bus) {
        try { bus.connect(recDestNode); } catch (e) { }
      }
    }

    recordedAudioChunks = [];
    const options = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? { mimeType: "audio/webm;codecs=opus" }
      : {};
    mediaRecorder = new MediaRecorder(recDestNode.stream, options);

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        recordedAudioChunks.push(e.data);
      }
    };

    mediaRecorder.onstop = async () => {
      if (recordedAudioChunks.length === 0) {
        finishRecordingAnalysis();
        return;
      }
      const rawBlob = new Blob(recordedAudioChunks, { type: mediaRecorder.mimeType || "audio/webm" });
      try {
        const arrayBuf = await rawBlob.arrayBuffer();
        const audioBuf = await audioCtx.decodeAudioData(arrayBuf);
        recordedAudioBlob = audioBufferToWav(audioBuf);
      } catch (e) {
        recordedAudioBlob = rawBlob;
      }

      if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
      recordedAudioUrl = URL.createObjectURL(recordedAudioBlob);

      const player = $("recAudioPlayer");
      if (player) {
        player.src = recordedAudioUrl;
        player.load();
      }

      finishRecordingAnalysis();
    };

    mediaRecorder.start(200);
  } catch (err) {
    console.error("Failed to start MediaRecorder:", err);
    $("err").textContent = `${t("errRecStartFailed")}${err.message}`;
  }
}

function stopRecording() {
  if (!isRecording) return;
  isRecording = false;

  if (recTimerInterval) {
    clearInterval(recTimerInterval);
    recTimerInterval = null;
  }

  const btn = $("btnRecordToggle");
  if (btn) btn.classList.remove("recording");
  if ($("btnRecordTxt")) $("btnRecordTxt").textContent = t("btnRecStart");
  const timerBadge = $("recTimerBadge");
  if (timerBadge) timerBadge.style.display = "none";

  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify({ type: "set_browser_recording", enabled: false }));
      if (activeRecMode === "asio") {
        ws.send(JSON.stringify({ type: "stop_asio_recording" }));
      }
    } catch (e) { }
  }

  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    try { mediaRecorder.stop(); } catch (e) { finishRecordingAnalysis(); }
  } else {
    finishRecordingAnalysis();
  }
  if (recDestNode) {
    if (source) { try { source.disconnect(recDestNode); } catch (e) { } }
    const bus = getMasterSynthBus();
    if (bus) { try { bus.disconnect(recDestNode); } catch (e) { } }
    recDestNode = null;
  }
}

function finishRecordingAnalysis() {
  if ($("recResultsSection")) $("recResultsSection").style.display = "flex";

  let totalNotes = 0;
  let inScaleCount = 0;
  let totalCentsAbs = 0;

  let lastMidi = null;
  for (let i = 0; i < recordingTimeline.length; i++) {
    const ev = recordingTimeline[i];
    if (ev.midi !== lastMidi) {
      totalNotes++;
      if (ev.inScale) inScaleCount++;
      totalCentsAbs += Math.abs(ev.cents);
      lastMidi = ev.midi;
    }
  }

  const accuracyPct = totalNotes > 0 ? Math.round((inScaleCount / totalNotes) * 100) : 100;
  const avgCents = totalNotes > 0 ? (totalCentsAbs / totalNotes) : 0;
  const stabilityPct = Math.max(0, Math.min(100, Math.round(100 - avgCents * 2.5)));

  if ($("repTotalNotes")) $("repTotalNotes").textContent = totalNotes;
  if ($("repAccuracy")) {
    $("repAccuracy").textContent = `${accuracyPct}%`;
    $("repAccuracy").className = `stat-val ${accuracyPct >= 80 ? "ok" : "tone"}`;
  }
  if ($("repStability")) {
    $("repStability").textContent = `${stabilityPct}%`;
    $("repStability").className = `stat-val ${stabilityPct >= 80 ? "ok" : "tone"}`;
  }
}

function startSyncReplay() {
  const player = $("recAudioPlayer");
  if (!player || !player.src) return;

  if (replayRaf) {
    cancelAnimationFrame(replayRaf);
    replayRaf = null;
  }

  player.currentTime = 0;
  player.play();

  const v = $("verdict");
  function syncTick() {
    if (player.paused || player.ended) {
      litPcs = [];
      updateFretboardLit();
      $("needle").style.left = "50%";
      return;
    }

    const currentT = player.currentTime;
    let currentEvent = null;
    let lo = 0, hi = recordingTimeline.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (recordingTimeline[mid].t <= currentT) {
        currentEvent = recordingTimeline[mid];
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (currentEvent && (currentT - currentEvent.t >= 0.25)) {
      currentEvent = null;
    }

    if (currentEvent) {
      litPcs = currentEvent.midis ? currentEvent.midis.map(m => pc(m)) : [pc(currentEvent.midi)];
      updateFretboardLit();
      $("bigNote").textContent = currentEvent.note;
      $("degTxt").textContent = currentEvent.deg ? `${t("degPrefix")}${currentEvent.deg}` : "";
      $("needle").style.left = `${50 + Math.max(-50, Math.min(50, currentEvent.cents))}%`;
      if (v) {
        v.textContent = currentEvent.inScale ? t("verdictInScale") : t("verdictOutScale");
        v.className = `verdict ${currentEvent.inScale ? "ok" : "no"}`;
      }
    } else {
      litPcs = [];
      updateFretboardLit();
      $("needle").style.left = "50%";
    }

    replayRaf = requestAnimationFrame(syncTick);
  }

  player.onended = () => {
    litPcs = [];
    updateFretboardLit();
    if ($("bigNote")) $("bigNote").textContent = "––";
    if ($("degTxt")) $("degTxt").textContent = "";
    if ($("needle")) $("needle").style.left = "50%";
    if (v) {
      v.textContent = t("verdictIdle");
      v.className = "verdict idle";
    }
  };

  syncTick();
}

function buildKeySel() {
  const sel = $("keySel"); if (!sel) return;
  sel.innerHTML = "";
  NOTE.forEach((n, i) => {
    const o = document.createElement("option");
    o.value = i; o.textContent = n;
    sel.appendChild(o);
  });
  sel.value = rootPc;
}

function updateToggleVisuals(toggleEl, isRightActive, leftLabelId, rightLabelId) {
  if (!toggleEl) return;
  toggleEl.classList.toggle("active-right", isRightActive);
  const leftL = $(leftLabelId);
  const rightL = $(rightLabelId);
  if (leftL) leftL.classList.toggle("active", !isRightActive);
  if (rightL) rightL.classList.toggle("active", isRightActive);
}

function syncWebAmpRouting() {
  if (!audioCtx) return;
  const useWebAmp = (vstAmpState && vstAmpState.mode === "webamp");
  if (monitorGainNode) {
    monitorGainNode.gain.setValueAtTime((isMonitoringEnabled && !useWebAmp) ? monitorVolume : 0, audioCtx.currentTime);
  }
  if (window.StudioFeatures && window.StudioFeatures.webAmp) {
    if (useWebAmp && source) {
      window.StudioFeatures.webAmp.connectSource(source, audioCtx, isRecording ? recDestNode : null);
    } else {
      window.StudioFeatures.webAmp.disconnectSource();
    }
  }
  if (source && monitorGainNode) {
    try { source.disconnect(monitorGainNode); } catch (e) { }
    if (!useWebAmp) {
      try { source.connect(monitorGainNode); } catch (e) { }
    }
  }
}

function updateThreeWayToggleVisuals(toggleEl, posIdx, btnIds) {
  if (!toggleEl) return;
  toggleEl.classList.remove("pos-0", "pos-1", "pos-2", "pos-3");
  toggleEl.classList.add(`pos-${posIdx}`);
  btnIds.forEach((id, idx) => {
    const el = $(id);
    if (el) el.classList.toggle("active", idx === posIdx);
  });
}

// ---------- Signature Lick Library & Follow-Along Grader ----------
function getAllSignatureLicks() {
  const cp = globalThis.GuitarContentPack;
  return (cp && Array.isArray(cp.SIGNATURE_LICKS)) ? cp.SIGNATURE_LICKS : [];
}

function getFilteredSignatureLicks() {
  const all = getAllSignatureLicks();
  if (activeLickStyle === "all") return all;
  return all.filter(lk => lk.style === activeLickStyle);
}

function getActiveLick() {
  const all = getAllSignatureLicks();
  return all.find(lk => lk.id === activeLickId) || all[0] || null;
}

function getResolvedLickSteps() {
  const lk = getActiveLick();
  const cp = globalThis.GuitarContentPack;
  if (!lk || !cp || !cp.resolveLickForKey) return [];
  return cp.resolveLickForKey(lk, rootPc, strings);
}

function saveClearedLicks() {
  try {
    localStorage.setItem(LICK_STORAGE_KEY, JSON.stringify([...clearedLickIds]));
  } catch (e) { }
}

function rebuildLickSelectors() {
  const styleSel = $("lickStyleSel");
  const lickSel = $("lickSel");
  const cp = globalThis.GuitarContentPack;
  const styles = (cp && cp.LICK_STYLES) ? cp.LICK_STYLES : ["all"];

  if (styleSel) {
    styleSel.textContent = "";
    styles.forEach(st => {
      const o = document.createElement("option");
      o.value = st;
      o.textContent = t("lickStyle_" + st);
      styleSel.appendChild(o);
    });
    if (!styles.includes(activeLickStyle)) activeLickStyle = "all";
    styleSel.value = activeLickStyle;
  }

  const list = getFilteredSignatureLicks();
  if (lickSel) {
    lickSel.textContent = "";
    list.forEach(lk => {
      const o = document.createElement("option");
      o.value = lk.id;
      const titleStr = (lk.title && (lk.title[LANG] || lk.title.en)) || lk.id;
      o.textContent = clearedLickIds.has(lk.id) ? `✓ ${titleStr}` : titleStr;
      lickSel.appendChild(o);
    });
    if (!list.some(lk => lk.id === activeLickId) && list.length > 0) {
      activeLickId = list[0].id;
    }
    lickSel.value = activeLickId;
  }

  const lk = getActiveLick();
  if (lk) {
    if (guideMode === "lick" && SCALES[lk.scaleId]) {
      scaleId = lk.scaleId;
      if ($("scaleSel")) $("scaleSel").value = scaleId;
    }
    if ($("lickLevelBadge")) {
      $("lickLevelBadge").textContent = `LV.${lk.level || 1} · ${(lk.style || "blues").toUpperCase()}`;
    }
  }
  renderLickTracker();
}

function renderLickTracker(playingIdx = -1) {
  const stepList = $("lickStepList");
  const statusEl = $("lickChallengeStatus");
  const lk = getActiveLick();
  const steps = getResolvedLickSteps();

  if (stepList) {
    stepList.textContent = "";
    steps.forEach((st, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      let cls = "lick-step-chip";
      if (isLickChallengeActive) {
        if (idx < lickChallengeStepIdx) cls += " is-done";
        else if (idx === lickChallengeStepIdx) cls += " is-target";
      } else if (playingIdx >= 0 && idx === playingIdx) {
        cls += " is-playing";
      } else if (playingIdx < 0 && idx === lickPreviewStepIdx) {
        cls += " is-target";
      }
      btn.className = cls;
      const strNum = st.s + 1;
      btn.textContent = `${idx + 1}. ${strNum}:${st.fret}F (${NOTE[st.pc]})`;
      btn.onclick = () => {
        if (isAutoDemoPlaying) stopAutoDemo();
        lickPreviewStepIdx = idx;
        hoveredFretNote = { s: st.s, fret: st.fret, finger: st.finger, pc: st.pc, midi: st.midi };
        playMidiNote(st.midi);
        renderLickTracker();
        updateFretboardLit();
        if (isLickChallengeActive) checkLickChallengeHit(st.midi, 0);
      };
      stepList.appendChild(btn);
    });
  }

  if (statusEl && lk) {
    const isMastered = clearedLickIds.has(lk.id);
    if (isLickChallengeActive && lickChallengeStepIdx < steps.length) {
      const cur = steps[lickChallengeStepIdx];
      statusEl.className = "lick-status-pill";
      statusEl.textContent = `${t("lickStatusStep")} ${lickChallengeStepIdx + 1}/${steps.length} · ${NOTE[cur.pc]} (${cur.s + 1}현 ${cur.fret}F)`;
    } else if (isMastered && !isLickChallengeActive) {
      statusEl.className = "lick-status-pill is-clear";
      statusEl.textContent = t("lickStatusClear");
    } else {
      statusEl.className = "lick-status-pill";
      statusEl.textContent = t("lickStatusIdle");
    }
  }
}

function stopLickChallenge() {
  if (!isLickChallengeActive) return;
  isLickChallengeActive = false;
  lickChallengeStepIdx = 0;
  renderLickTracker();
  syncHarmonyConsoleUI();
  updateFretboardLit();
}

function startLickChallenge() {
  if (guideMode !== "lick") setGuideMode("lick");
  if (isAutoDemoPlaying) stopAutoDemo();
  const steps = getResolvedLickSteps();
  if (steps.length === 0) return;

  isLickChallengeActive = true;
  lickChallengeStepIdx = 0;
  lickChallengeLastStepAt = 0;
  lickPreviewStepIdx = 0;
  hoveredFretNote = null;

  syncHarmonyConsoleUI();
  renderLickTracker();
  updateFretboardLit();
}

function completeLickChallenge() {
  const lk = getActiveLick();
  isLickChallengeActive = false;
  lickChallengeStepIdx = 0;
  if (lk) {
    clearedLickIds.add(lk.id);
    saveClearedLicks();
    rebuildLickSelectors();
  }
  const v = $("verdict");
  if (v) {
    v.textContent = t("lickStatusClear");
    v.className = "verdict ok";
  }
  syncHarmonyConsoleUI();
  renderLickTracker();
  updateFretboardLit();
  if (lk && typeof onRoutineEvent === "function") {
    onRoutineEvent("lick_cleared", { lickId: lk.id });
  }
  if (lk && window.StudioFeatures && window.StudioFeatures.stats) {
    window.StudioFeatures.stats.recordBpmClear({ kind: "lick", label: lk.id || "lick", bpm: lickBpm || 84, acc: 100 });
    window.StudioFeatures.stats.recordSolved();
    if (activeDrawerTab === "stats") window.StudioFeatures.stats.renderDashboard();
  }
}

function checkLickChallengeHit(midi, cents = 0) {
  if (!isLickChallengeActive || guideMode !== "lick") return;
  if (Math.abs(cents) > 45) return;
  const now = performance.now();
  if (now - lickChallengeLastStepAt < 130) return;

  const steps = getResolvedLickSteps();
  const target = steps[lickChallengeStepIdx];
  if (!target) return;

  if (pc(midi) === target.pc) {
    lickChallengeLastStepAt = now;
    lickChallengeStepIdx++;
    if (lickChallengeStepIdx >= steps.length) {
      completeLickChallenge();
    } else {
      lickPreviewStepIdx = lickChallengeStepIdx;
      renderLickTracker();
      updateFretboardLit();
    }
  }
}

// ---------- Guided 10-Min Daily Routine Engine ----------
function getRoutineCourses() {
  const cp = globalThis.GuitarContentPack;
  return (cp && Array.isArray(cp.DAILY_ROUTINE_COURSES)) ? cp.DAILY_ROUTINE_COURSES : [];
}

function saveRoutineProgress() {
  try {
    localStorage.setItem(ROUTINE_STORAGE_KEY, JSON.stringify(routineProgress));
  } catch (e) { }
}

function isRoutineStageDone(courseId, stageId) {
  const map = routineProgress[courseId];
  return !!(map && map[stageId]);
}

function markRoutineStageDone(courseId, stageId) {
  if (!routineProgress[courseId]) routineProgress[courseId] = {};
  routineProgress[courseId][stageId] = true;
  saveRoutineProgress();
  renderRoutineArena();
}

function ensureRoutineTimerRunning() {
  if (routineSessionTimerId) return;
  routineSessionTimerId = setInterval(() => {
    routineSessionElapsedSec++;
    const courses = getRoutineCourses();
    const course = courses.find(c => c.id === activeRoutineCourseId) || courses[0];
    const totalSec = (course ? course.durationMin : 10) * 60;
    const rem = Math.max(0, totalSec - routineSessionElapsedSec);
    const mm = String(Math.floor(rem / 60)).padStart(2, "0");
    const ss = String(rem % 60).padStart(2, "0");
    if ($("routineTimerTxt")) $("routineTimerTxt").textContent = `${mm}:${ss}`;
  }, 1000);
}

function stopRoutineTimer() {
  if (routineSessionTimerId) {
    clearInterval(routineSessionTimerId);
    routineSessionTimerId = null;
  }
}

function toggleRoutineArena(forceState = null) {
  const next = (forceState !== null) ? Boolean(forceState) : !routineDrawerOpen;
  routineDrawerOpen = next;
  if ($("routineArenaDock")) $("routineArenaDock").style.display = routineDrawerOpen ? "block" : "none";
  if ($("btnToggleRoutine")) $("btnToggleRoutine").classList.toggle("is-open", routineDrawerOpen);
  renderRoutineArena();
}

function renderRoutineArena() {
  const courses = getRoutineCourses();
  if (courses.length === 0) return;

  const sel = $("routineCourseSel");
  if (sel) {
    sel.textContent = "";
    courses.forEach(c => {
      const o = document.createElement("option");
      o.value = c.id;
      o.textContent = (c.title && (c.title[LANG] || c.title.en)) || c.id;
      sel.appendChild(o);
    });
    if (!courses.some(c => c.id === activeRoutineCourseId)) activeRoutineCourseId = courses[0].id;
    sel.value = activeRoutineCourseId;
  }

  const course = courses.find(c => c.id === activeRoutineCourseId) || courses[0];
  const stages = course.stages || [];
  let doneCount = 0;
  stages.forEach(st => { if (isRoutineStageDone(course.id, st.id)) doneCount++; });

  if ($("routineProgressBadge")) $("routineProgressBadge").textContent = `${doneCount}/${stages.length}`;
  if ($("routineSummaryTxt")) $("routineSummaryTxt").textContent = `${doneCount} / ${stages.length}`;

  if ($("routineTimerTxt") && !routineSessionTimerId) {
    const mm = String(course.durationMin || 10).padStart(2, "0");
    $("routineTimerTxt").textContent = `${mm}:00`;
  }

  const collapseForRhythm = (appMode === "rhythm" && activeRoutineStageIdx !== null);
  const gridEl = $("routineStageGrid");
  const miniEl = $("routineMiniBanner");
  if (gridEl) gridEl.style.display = collapseForRhythm ? "none" : "grid";
  if (miniEl) {
    if (collapseForRhythm && stages[activeRoutineStageIdx]) {
      const st = stages[activeRoutineStageIdx];
      miniEl.style.display = "flex";
      if ($("routineMiniBadge")) $("routineMiniBadge").textContent = `${t("routineActiveBannerPrefix")} · ${st.badge}`;
      if ($("routineMiniTitle")) $("routineMiniTitle").textContent = (st.title && (st.title[LANG] || st.title.en)) || st.id;
      if ($("routineMiniDesc")) $("routineMiniDesc").textContent = (st.desc && (st.desc[LANG] || st.desc.en)) || "";
    } else {
      miniEl.style.display = "none";
    }
  }

  if (!gridEl) return;
  gridEl.textContent = "";
  stages.forEach((st, idx) => {
    const isDone = isRoutineStageDone(course.id, st.id);
    const isActive = (activeRoutineStageIdx === idx);
    const card = document.createElement("div");
    card.className = "routine-stage-card" + (isDone ? " is-done" : "") + (isActive ? " is-active" : "");

    const top = document.createElement("div");
    top.className = "routine-stage-top";
    const stepNum = document.createElement("span");
    stepNum.className = "routine-stage-badge";
    stepNum.textContent = `${idx + 1}. ${st.badge}`;
    top.appendChild(stepNum);
    if (isDone) {
      const okTag = document.createElement("span");
      okTag.className = "routine-stage-badge";
      okTag.textContent = "✓";
      top.appendChild(okTag);
    }

    const titleEl = document.createElement("div");
    titleEl.className = "routine-stage-title";
    titleEl.textContent = (st.title && (st.title[LANG] || st.title.en)) || st.id;

    const descEl = document.createElement("div");
    descEl.className = "routine-stage-desc";
    descEl.textContent = (st.desc && (st.desc[LANG] || st.desc.en)) || "";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "routine-stage-btn";
    btn.textContent = isDone ? t("btnRoutineReplayStage") : t("btnRoutineStartStage");
    btn.onclick = () => startRoutineStage(course.id, idx);

    card.appendChild(top);
    card.appendChild(titleEl);
    card.appendChild(descEl);
    card.appendChild(btn);
    gridEl.appendChild(card);
  });
}

function startRoutineStage(courseId, stageIdx) {
  const courses = getRoutineCourses();
  const course = courses.find(c => c.id === courseId) || courses[0];
  if (!course || !course.stages[stageIdx]) return;
  const st = course.stages[stageIdx];

  activeRoutineCourseId = course.id;
  activeRoutineStageIdx = stageIdx;
  routineStageSolves = 0;
  ensureRoutineTimerRunning();

  if (st.type === "rhythm") {
    setGuideMode("scale");
    if (st.scaleId && SCALES[st.scaleId]) {
      scaleId = st.scaleId;
      if ($("scaleSel")) $("scaleSel").value = scaleId;
    }
    if (st.box) {
      rhythmBoxId = st.box === "diag" ? "box1" : st.box;
      if ($("rhythmBoxSel")) $("rhythmBoxSel").value = rhythmBoxId;
      practiceBoxId = st.box;
    }
    rhythmDrillId = st.drill || "run";
    if ($("rhythmDrillSel")) $("rhythmDrillSel").value = rhythmDrillId;
    if (st.subdiv) {
      rhythmSubdivId = st.subdiv;
      if ($("rhythmSubdivSel")) $("rhythmSubdivSel").value = rhythmSubdivId;
    }
    if (st.bpm) {
      rhythmBpm = st.bpm;
      if ($("rhythmBpm")) $("rhythmBpm").value = rhythmBpm;
      if ($("rhythmBpmVal")) $("rhythmBpmVal").textContent = rhythmBpm;
    }
    if (st.len) {
      rhythmNoteCount = st.len;
      if ($("rhythmLenSel")) $("rhythmLenSel").value = String(rhythmNoteCount);
    }
    setAppMode("rhythm");
  } else if (st.type === "quiz") {
    setAppMode("quiz");
    setGuideMode(st.guide || "scale");
    if (st.scaleId && SCALES[st.scaleId]) {
      scaleId = st.scaleId;
      if ($("scaleSel")) $("scaleSel").value = scaleId;
    }
    newQuiz();
    drawFB();
  } else if (st.type === "lick") {
    setAppMode("practice");
    activeLickStyle = "all";
    activeLickId = st.lickId;
    setGuideMode("lick");
    rebuildLickSelectors();
    drawFB();
  } else if (st.type === "chord_demo") {
    setAppMode("practice");
    chordTypeVal = st.chordType || "major";
    if ($("chordTypeSel")) $("chordTypeSel").value = chordTypeVal;
    setGuideMode("chord");
    rebuildVoicingSel();
    if (typeof st.voicingIdx === "number" && currentVoicingsList[st.voicingIdx]) {
      currentVoicingIdx = st.voicingIdx;
      currentVoicing = currentVoicingsList[currentVoicingIdx];
      voicingMode = true;
      if ($("voicingSel")) $("voicingSel").value = String(currentVoicingIdx);
      rebuildVoicingQuickChips();
      drawFB();
    }
    startAutoDemo();
  }
  renderRoutineArena();
}

function onRoutineEvent(eventType, payload = {}) {
  const courses = getRoutineCourses();
  const course = courses.find(c => c.id === activeRoutineCourseId);
  if (!course || activeRoutineStageIdx === null) {
    if (eventType === "lick_cleared" && payload.lickId) {
      courses.forEach(c => {
        const m = (c.stages || []).find(s => s.type === "lick" && s.lickId === payload.lickId);
        if (m) markRoutineStageDone(c.id, m.id);
      });
    }
    return;
  }
  const st = course.stages[activeRoutineStageIdx];
  if (!st) return;

  if (eventType === "rhythm_finished" && st.type === "rhythm") {
    if ((payload.accPct || 0) >= 55) {
      markRoutineStageDone(course.id, st.id);
    }
  } else if (eventType === "quiz_solved" && st.type === "quiz") {
    routineStageSolves++;
    if (routineStageSolves >= (st.targetSolves || 5)) {
      markRoutineStageDone(course.id, st.id);
    }
  } else if (eventType === "lick_cleared" && st.type === "lick") {
    if (!st.lickId || st.lickId === payload.lickId) {
      markRoutineStageDone(course.id, st.id);
    }
  } else if (eventType === "chord_demo" && st.type === "chord_demo") {
    markRoutineStageDone(course.id, st.id);
  }
}

function setGuideMode(nextMode) {
  const valid = (currentInstrument === "bass") ? ["scale", "chord"] : ["scale", "chord", "lick"];
  const resolved = valid.includes(nextMode) ? nextMode : "scale";
  if (isAutoDemoPlaying) stopAutoDemo();
  if (resolved !== "lick" && isLickChallengeActive) stopLickChallenge();
  selectedTheoryPc = null;
  hoveredFretNote = null;
  guideMode = resolved;

  const guideT = $("guideToggle");
  const idx = guideMode === "scale" ? 0 : (guideMode === "chord" ? 1 : 2);
  updateThreeWayToggleVisuals(guideT, idx, ["toggleScale", "toggleChord", "toggleLick"]);

  if (guideMode === "lick") {
    rebuildLickSelectors();
  }
  rebuildVoicingSel();
  syncHarmonyConsoleUI();
  drawFB();
  if (running && quizMode) newQuiz();
}

function syncHarmonyConsoleUI() {
  const isChord = (guideMode === "chord");
  const isLick = (guideMode === "lick" && currentInstrument !== "bass");
  const isScale = !isChord && !isLick;
  const isRhythm = (appMode === "rhythm");
  const shell = $("harmonyConsoleShell");
  if (shell) {
    shell.classList.toggle("is-chord-mode", isChord);
    shell.classList.toggle("is-lick-mode", isLick);
  }

  const scaleField = $("scaleField");
  if (scaleField) scaleField.style.display = isScale ? "inline-flex" : "none";
  const btnCof = $("btnCircleOfFifths");
  if (btnCof) btnCof.style.display = isScale ? "inline-flex" : "none";

  const chordTypeField = $("chordTypeField");
  if (chordTypeField) chordTypeField.style.display = isChord ? "inline-flex" : "none";
  const voicingField = $("voicingField");
  if (voicingField) voicingField.style.display = isChord ? "inline-flex" : "none";

  const lickStyleField = $("lickStyleField");
  if (lickStyleField) lickStyleField.style.display = (isLick && !isRhythm) ? "inline-flex" : "none";
  const lickSelectField = $("lickSelectField");
  if (lickSelectField) lickSelectField.style.display = (isLick && !isRhythm) ? "inline-flex" : "none";
  const lickTempoField = $("lickTempoField");
  if (lickTempoField) lickTempoField.style.display = (isLick && !isRhythm) ? "inline-flex" : "none";

  // Inline Scale Position pills in primary row; Chord/Lick sub-row below
  const posDivider = $("hcPosDivider");
  if (posDivider) posDivider.style.display = (isScale && !isRhythm) ? "inline-block" : "none";
  const pBoxBar = $("practiceBoxBar");
  if (pBoxBar) pBoxBar.style.display = (isScale && !isRhythm) ? "inline-flex" : "none";

  const subRow = $("hcSubRow");
  if (subRow) subRow.style.display = ((isChord || isLick) && !isRhythm) ? "flex" : "none";
  const vQuickBar = $("voicingQuickBar");
  if (vQuickBar) vQuickBar.style.display = (isChord && !isRhythm) ? "inline-flex" : "none";
  const lickTrackerBar = $("lickTrackerBar");
  if (lickTrackerBar) lickTrackerBar.style.display = (isLick && !isRhythm) ? "flex" : "none";

  const btnChallenge = $("btnLickChallenge");
  if (btnChallenge) {
    btnChallenge.style.display = (isLick && !isRhythm) ? "inline-flex" : "none";
    btnChallenge.classList.toggle("is-challenging", isLickChallengeActive);
    if ($("lickChallengeIcon")) $("lickChallengeIcon").textContent = isLickChallengeActive ? "■" : "●";
    if ($("lickChallengeTxt")) $("lickChallengeTxt").textContent = t(isLickChallengeActive ? "btnLickChallengeStop" : "btnLickChallenge");
  }

  const legendTone = $("legendToneTxt");
  if (legendTone) legendTone.textContent = t(isChord ? "legendChordTone" : "legendTone");

  document.querySelectorAll(".hc-pos-chip[data-pbox]").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-pbox") === practiceBoxId);
  });

  const btnDemo = $("btnAutoDemo");
  const demoIcon = $("autoDemoIcon");
  const demoTxt = $("autoDemoTxt");
  if (btnDemo) btnDemo.classList.toggle("is-playing", isAutoDemoPlaying);
  if (demoIcon) demoIcon.textContent = isAutoDemoPlaying ? "■" : "▶";
  if (demoTxt) {
    demoTxt.textContent = isAutoDemoPlaying
      ? t("btnAutoDemoStop")
      : t(isChord ? "btnAutoDemoChord" : (isLick ? "btnAutoDemoLick" : "btnAutoDemoScale"));
  }

  const btnCoachHud = $("btnToggleCoachHud");
  const coachHudTxt = $("coachHudTxt");
  if (btnCoachHud) {
    btnCoachHud.classList.toggle("is-detailed", coachHudMode === "detailed");
    btnCoachHud.classList.toggle("is-off", coachHudMode === "off");
  }
  if (coachHudTxt) {
    const key = coachHudMode === "detailed" ? "coachHudDetail" : (coachHudMode === "off" ? "coachHudOff" : "coachHudClean");
    coachHudTxt.textContent = t(key);
  }
}

function setPracticeBox(boxId) {
  if (isAutoDemoPlaying) stopAutoDemo();
  practiceBoxId = boxId || "box1";
  selectedTheoryPc = null;
  hoveredFretNote = null;
  syncHarmonyConsoleUI();
  drawFB();
}

function rebuildVoicingQuickChips() {
  const listEl = $("voicingQuickList");
  if (!listEl) return;
  listEl.textContent = "";

  const makeChip = (label, isActive, onClick) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hc-pos-chip" + (isActive ? " active" : "");
    btn.textContent = label;
    btn.onclick = onClick;
    listEl.appendChild(btn);
  };

  makeChip(t("optAllChordTones"), !voicingMode, () => {
    if (isAutoDemoPlaying) stopAutoDemo();
    selectedTheoryPc = null;
    voicingMode = false;
    currentVoicing = null;
    if ($("voicingSel")) $("voicingSel").value = "all";
    rebuildVoicingQuickChips();
    drawFB();
  });

  if (currentInstrument === "bass") return;

  currentVoicingsList.forEach((v, idx) => {
    const posFrets = (v.frets || []).filter(f => f !== null && f > 0);
    const minPosF = posFrets.length > 0 ? Math.min(...posFrets) : 0;
    const hasOpen = (v.frets || []).some(f => f === 0);
    const fretBadge = (hasOpen && minPosF <= 3) ? "Open" : `${minPosF}F`;
    const shortName = v.name.replace("CAGED - ", "");
    makeChip(`${shortName} (${fretBadge})`, voicingMode && currentVoicingIdx === idx, () => {
      if (isAutoDemoPlaying) stopAutoDemo();
      selectedTheoryPc = null;
      currentVoicingIdx = idx;
      currentVoicing = currentVoicingsList[idx];
      voicingMode = true;
      if ($("voicingSel")) $("voicingSel").value = String(idx);
      rebuildVoicingQuickChips();
      drawFB();
    });
  });
}

function stopAutoDemo(keepHud = false) {
  autoDemoTimers.forEach(id => clearTimeout(id));
  autoDemoTimers = [];
  if (!isAutoDemoPlaying) return;
  isAutoDemoPlaying = false;
  hoveredFretNote = null;
  litPcs = [];
  if (!keepHud && !running) {
    if ($("bigNote")) $("bigNote").textContent = "––";
    if ($("degTxt")) $("degTxt").textContent = "";
    if ($("hz")) $("hz").textContent = "";
    if ($("needle")) $("needle").style.left = "50%";
    updateHudArcGauge(0, true);
    const v = $("verdict");
    if (v) {
      v.textContent = t("verdictIdle");
      v.className = "verdict idle";
    }
    if ($("prompt")) {
      $("prompt").textContent = (guideMode === "chord") ? t("promptChordHover") : t("promptPlay");
    }
  }
  syncHarmonyConsoleUI();
  updateFretboardLit();
}

function startAutoDemo() {
  stopAutoDemo();
  if (appMode === "rhythm" && isRhythmPlaying) stopRhythmGame();

  const numStrings = strings.length;
  const fretsMax = (typeof fretboardGeom !== "undefined" && fretboardGeom && fretboardGeom.frets) ? fretboardGeom.frets : 15;

  if (guideMode === "lick" && currentInstrument !== "bass") {
    if (isLickChallengeActive) stopLickChallenge();
    const lSteps = getResolvedLickSteps();
    if (lSteps.length === 0) return;

    isAutoDemoPlaying = true;
    lickPreviewStepIdx = 0;
    syncHarmonyConsoleUI();

    const msPerBeat = 60000 / Math.max(50, lickBpm || 84);
    let elapsedMs = 0;
    lSteps.forEach((st, idx) => {
      const tid = setTimeout(() => {
        if (!isAutoDemoPlaying) return;
        playMidiNote(st.midi);
        lickPreviewStepIdx = idx;
        hoveredFretNote = { s: st.s, fret: st.fret, finger: st.finger, pc: st.pc, midi: st.midi };
        litPcs = [st.pc];
        if ($("bigNote")) $("bigNote").textContent = NOTE[st.pc];
        if ($("degTxt")) $("degTxt").textContent = t("degPrefix") + (DEG[pc(st.midi - rootPc)] || "");
        if ($("hz")) $("hz").textContent = `${Math.round(midiToFreq(st.midi))}Hz`;
        updateHudArcGauge(0, false);
        const v = $("verdict");
        if (v) { v.textContent = t("verdictInScale"); v.className = "verdict ok"; }
        renderLickTracker(idx);
        updateFretboardLit();
      }, elapsedMs);
      autoDemoTimers.push(tid);
      elapsedMs += Math.round((st.beats || 0.5) * msPerBeat);
    });

    const endTid = setTimeout(() => {
      stopAutoDemo();
      renderLickTracker(-1);
    }, elapsedMs + 420);
    autoDemoTimers.push(endTid);
    return;
  }

  if (guideMode === "chord") {
    if (typeof onRoutineEvent === "function") onRoutineEvent("chord_demo", { chordTypeVal, currentVoicingIdx });
    // Strum active chord voicing (or select first CAGED voicing on guitar if on "all")
    let fretsToPlay = [];
    if (currentInstrument !== "bass") {
      if (!voicingMode && currentVoicingsList.length > 0) {
        currentVoicingIdx = 0;
        currentVoicing = currentVoicingsList[0];
        voicingMode = true;
        if ($("voicingSel")) $("voicingSel").value = "0";
        rebuildVoicingQuickChips();
        drawFB();
      }
      if (currentVoicing && currentVoicing.frets) {
        for (let s = numStrings - 1; s >= 0; s--) {
          const f = currentVoicing.frets[s];
          if (f === null || f === undefined || f < 0) continue;
          const midi = strings[s] + f;
          const finger = (currentVoicing.fingers && currentVoicing.fingers[s]) ? currentVoicing.fingers[s] : getRecommendedFinger(s, f);
          fretsToPlay.push({ s, fret: f, midi, pc: pc(midi), finger });
        }
      }
    }
    if (fretsToPlay.length === 0) {
      const chordPcsNow = getChordPcs(rootPc, chordTypeVal);
      for (let s = numStrings - 1; s >= 0; s--) {
        for (let f = 0; f <= 7; f++) {
          const midi = strings[s] + f;
          if (chordPcsNow.includes(pc(midi))) {
            fretsToPlay.push({ s, fret: f, midi, pc: pc(midi), finger: getRecommendedFinger(s, f) });
            break;
          }
        }
      }
    }
    if (fretsToPlay.length === 0) return;

    isAutoDemoPlaying = true;
    syncHarmonyConsoleUI();

    const strumStepMs = 68;
    fretsToPlay.forEach((nt, idx) => {
      const tid = setTimeout(() => {
        if (!isAutoDemoPlaying) return;
        playMidiNote(nt.midi);
        litPcs = fretsToPlay.slice(0, idx + 1).map(x => x.pc);
        if ($("bigNote")) $("bigNote").textContent = NOTE[rootPc];
        if ($("degTxt")) $("degTxt").textContent = t("chord_" + chordTypeVal);
        if ($("hz")) $("hz").textContent = `${Math.round(midiToFreq(nt.midi))}Hz`;
        updateHudArcGauge(0, false);
        const v = $("verdict");
        if (v) { v.textContent = t("verdictInChord"); v.className = "verdict ok"; }
        updateFretboardLit();
      }, idx * strumStepMs);
      autoDemoTimers.push(tid);
    });

    const arpBase = fretsToPlay.length * strumStepMs + 480;
    fretsToPlay.forEach((nt, idx) => {
      const tid = setTimeout(() => {
        if (!isAutoDemoPlaying) return;
        playMidiNote(nt.midi);
        hoveredFretNote = nt;
        litPcs = [nt.pc];
        if ($("bigNote")) $("bigNote").textContent = NOTE[nt.pc];
        if ($("degTxt")) $("degTxt").textContent = t("degPrefix") + (DEG[pc(nt.midi - rootPc)] || "");
        if ($("hz")) $("hz").textContent = `${Math.round(midiToFreq(nt.midi))}Hz`;
        updateFretboardLit();
      }, arpBase + idx * 170);
      autoDemoTimers.push(tid);
    });

    const endTid = setTimeout(() => {
      stopAutoDemo();
    }, arpBase + fretsToPlay.length * 170 + 520);
    autoDemoTimers.push(endTid);
    return;
  }

  // Scale Mode Auto-Demo: Play ascending + descending scale notes in the active box with 3D hand animation!
  const ascNotes = [];
  const seenMidis = new Set();
  for (let s = numStrings - 1; s >= 0; s--) {
    for (let f = 0; f <= Math.min(fretsMax, 15); f++) {
      if (practiceBoxId !== "all" && !isFretInPracticeBox(s, f, practiceBoxId)) continue;
      const midi = strings[s] + f;
      if (!inScale(midi)) continue;
      if (seenMidis.has(midi)) continue;
      seenMidis.add(midi);
      const finger = getRecommendedFinger(s, f, practiceBoxId === "all" ? "box1" : (practiceBoxId === "diag" ? "box1" : practiceBoxId));
      ascNotes.push({ s, fret: f, midi, pc: pc(midi), finger });
    }
  }
  ascNotes.sort((a, b) => a.midi - b.midi);
  if (ascNotes.length === 0) return;

  const descNotes = ascNotes.length > 2 ? ascNotes.slice(0, -1).reverse() : [];
  const fullSeq = [...ascNotes, ...descNotes];

  isAutoDemoPlaying = true;
  syncHarmonyConsoleUI();

  const noteStepMs = 235;
  fullSeq.forEach((nt, idx) => {
    const tid = setTimeout(() => {
      if (!isAutoDemoPlaying) return;
      playMidiNote(nt.midi);
      hoveredFretNote = nt;
      litPcs = [nt.pc];
      if ($("bigNote")) $("bigNote").textContent = NOTE[nt.pc];
      if ($("degTxt")) $("degTxt").textContent = t("degPrefix") + (DEG[pc(nt.midi - rootPc)] || "");
      if ($("hz")) $("hz").textContent = `${Math.round(midiToFreq(nt.midi))}Hz`;
      updateHudArcGauge(0, false);
      const v = $("verdict");
      if (v) { v.textContent = t("verdictInScale"); v.className = "verdict ok"; }
      updateFretboardLit();
    }, idx * noteStepMs);
    autoDemoTimers.push(tid);
  });

  const doneTid = setTimeout(() => {
    stopAutoDemo();
  }, fullSeq.length * noteStepMs + 360);
  autoDemoTimers.push(doneTid);
}

function toggleAutoDemo() {
  if (isAutoDemoPlaying) stopAutoDemo();
  else startAutoDemo();
}

function setAppMode(nextMode) {
  if (isAutoDemoPlaying) stopAutoDemo();
  if (appMode === "ear" && nextMode !== "ear" && window.StudioFeatures && window.StudioFeatures.ear) {
    window.StudioFeatures.ear.stop();
  }
  appMode = nextMode;
  quizMode = (appMode === "quiz");
  const modeT = $("modeToggle");
  const modeIdx = appMode === "practice" ? 0 : (appMode === "quiz" ? 1 : (appMode === "ear" ? 2 : 3));
  updateThreeWayToggleVisuals(modeT, modeIdx, ["togglePractice", "toggleQuiz", "toggleEar", "toggleRhythm"]);

  const quizStatsPill = $("quizStatsPill");
  if (quizStatsPill) quizStatsPill.style.display = quizMode ? "flex" : "none";

  const earDock = $("earArenaDock");
  if (earDock) earDock.style.display = (appMode === "ear") ? "flex" : "none";

  const rhythmPanel = $("rhythmGamePanel");
  if (rhythmPanel) rhythmPanel.style.display = (appMode === "rhythm") ? "flex" : "none";

  if (appMode !== "rhythm" && isRhythmPlaying) {
    stopRhythmGame();
  }

  if (appMode === "ear" && window.StudioFeatures && window.StudioFeatures.ear) {
    window.StudioFeatures.ear.newQuestion(true);
  }

  syncHarmonyConsoleUI();
  refreshDynamic();
  if (typeof renderRoutineArena === "function") renderRoutineArena();
  drawFB();
  if (appMode === "rhythm") {
    drawRhythmHighway(0);
  }

  if (!running) return;
  if (quizMode) newQuiz();
  else if (appMode === "ear") { if ($("prompt")) $("prompt").textContent = t("earStatusYourTurn"); }
  else if ($("prompt")) $("prompt").textContent = (guideMode === "chord") ? t("promptChordHover") : t("promptPlay");
}

function setLabelMode(nextLabelMode) {
  labelMode = nextLabelMode;
  const labelT = $("labelToggle");
  const lblIdx = labelMode === "name" ? 0 : (labelMode === "deg" ? 1 : 2);
  updateThreeWayToggleVisuals(labelT, lblIdx, ["toggleName", "toggleDeg", "toggleFinger"]);
  drawFB();
  if (appMode === "rhythm") {
    drawRhythmHighway(isRhythmPlaying && audioCtx ? (audioCtx.currentTime - rhythmStartTime) : 0);
  }
}

function initSlideToggles() {
  const modeT = $("modeToggle");
  if (modeT) {
    const modeIdx = appMode === "practice" ? 0 : (appMode === "quiz" ? 1 : (appMode === "ear" ? 2 : 3));
    updateThreeWayToggleVisuals(modeT, modeIdx, ["togglePractice", "toggleQuiz", "toggleEar", "toggleRhythm"]);
    const quizStatsPill = $("quizStatsPill");
    if (quizStatsPill) quizStatsPill.style.display = quizMode ? "flex" : "none";

    modeT.onclick = (e) => {
      const btn = e.target.closest(".chip-btn");
      if (btn && btn.id === "togglePractice") setAppMode("practice");
      else if (btn && btn.id === "toggleQuiz") setAppMode("quiz");
      else if (btn && btn.id === "toggleEar") setAppMode("ear");
      else if (btn && btn.id === "toggleRhythm") setAppMode("rhythm");
      else {
        const order = ["practice", "quiz", "ear", "rhythm"];
        setAppMode(order[(order.indexOf(appMode) + 1) % order.length]);
      }
    };
  }

  const guideT = $("guideToggle");
  if (guideT) {
    const gIdx = guideMode === "scale" ? 0 : (guideMode === "chord" ? 1 : 2);
    updateThreeWayToggleVisuals(guideT, gIdx, ["toggleScale", "toggleChord", "toggleLick"]);
    guideT.onclick = (e) => {
      const btn = e && e.target ? e.target.closest(".chip-btn") : null;
      if (btn && btn.id === "toggleScale") setGuideMode("scale");
      else if (btn && btn.id === "toggleChord") setGuideMode("chord");
      else if (btn && btn.id === "toggleLick") setGuideMode("lick");
      else {
        const nxt = guideMode === "scale" ? "chord" : (guideMode === "chord" && currentInstrument !== "bass" ? "lick" : "scale");
        setGuideMode(nxt);
      }
    };
  }

  const labelT = $("labelToggle");
  if (labelT) {
    const lblIdx = labelMode === "name" ? 0 : (labelMode === "deg" ? 1 : 2);
    updateThreeWayToggleVisuals(labelT, lblIdx, ["toggleName", "toggleDeg", "toggleFinger"]);
    labelT.onclick = (e) => {
      const btn = e.target.closest(".chip-btn");
      if (btn && btn.id === "toggleName") setLabelMode("name");
      else if (btn && btn.id === "toggleDeg") setLabelMode("deg");
      else if (btn && btn.id === "toggleFinger") setLabelMode("finger");
      else {
        const next = labelMode === "name" ? "deg" : (labelMode === "deg" ? "finger" : "name");
        setLabelMode(next);
      }
    };
  }

  const handT = $("handToggle");
  if (handT) {
    updateToggleVisuals(handT, isLeftHand, "toggleLeft", "toggleRight");
    handT.onclick = () => {
      isLeftHand = !isLeftHand;
      fbYawDeg = isLeftHand ? -Math.abs(fbYawDeg) : Math.abs(fbYawDeg);
      updateToggleVisuals(handT, isLeftHand, "toggleLeft", "toggleRight");
      updateCam3dUI();
      drawFB();
    };
  }
}

function switchDrawerTab(tabId) {
  const valid = ["tuner", "jam", "record", "stats", "settings"];
  activeDrawerTab = valid.includes(tabId) ? tabId : "settings";
  document.querySelectorAll(".drawer-tab-btn[data-dtab]").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-dtab") === activeDrawerTab);
  });
  document.querySelectorAll(".drawer-tab-pane[data-pane]").forEach(pane => {
    const isMatch = pane.getAttribute("data-pane") === activeDrawerTab;
    pane.classList.toggle("active", isMatch);
    pane.style.display = isMatch ? "block" : "none";
  });
  if (activeDrawerTab === "tuner" && typeof drawPitchCanvas === "function") {
    drawPitchCanvas();
  }
  if (activeDrawerTab === "stats" && window.StudioFeatures && window.StudioFeatures.stats) {
    window.StudioFeatures.stats.renderDashboard();
  }
}

function initAccordions() {
  const btnToggleSettings = $("btnToggleSettings");
  const sideDrawer = $("sideDrawer");
  const sideDrawerBackdrop = $("sideDrawerBackdrop");
  const btnCloseDrawer = $("btnCloseDrawer");

  const openDrawer = (tabOverride = null) => {
    if (tabOverride) switchDrawerTab(tabOverride);
    if (sideDrawer) sideDrawer.classList.add("open");
    if (sideDrawerBackdrop) sideDrawerBackdrop.classList.add("open");
  };

  const closeDrawer = () => {
    if (sideDrawer) sideDrawer.classList.remove("open");
    if (sideDrawerBackdrop) sideDrawerBackdrop.classList.remove("open");
  };

  if (btnToggleSettings) {
    btnToggleSettings.onclick = () => {
      if (sideDrawer && sideDrawer.classList.contains("open")) {
        closeDrawer();
      } else {
        openDrawer();
      }
    };
  }

  if (btnCloseDrawer) btnCloseDrawer.onclick = closeDrawer;
  if (sideDrawerBackdrop) sideDrawerBackdrop.onclick = closeDrawer;

  document.querySelectorAll(".drawer-tab-btn[data-dtab]").forEach(btn => {
    btn.onclick = () => switchDrawerTab(btn.getAttribute("data-dtab"));
  });
  switchDrawerTab(activeDrawerTab);
}

function getChordPcs(rootPc, chordTypeVal) {
  const cp = globalThis.GuitarContentPack;
  const map = (cp && cp.CHORD_INTERVALS) ? cp.CHORD_INTERVALS : {
    major: [0, 4, 7],
    minor: [0, 3, 7],
    dom7: [0, 4, 7, 10],
    maj7: [0, 4, 7, 11],
    min7: [0, 3, 7, 10]
  };
  const intervals = map[chordTypeVal] || map.major;
  return intervals.map(i => pc(rootPc + i));
}

function getChordVoicings(rootPc, chordTypeVal) {
  const cp = globalThis.GuitarContentPack;
  const voicingsMap = (cp && cp.CHORD_VOICINGS) ? cp.CHORD_VOICINGS : {
    major: [
      { name: "CAGED - E Shape", baseRoot: 4, frets: [0, 0, 1, 2, 2, 0], openFingers: [0, 0, 1, 3, 2, 0], barreFingers: [1, 1, 2, 4, 3, 1] }
    ]
  };

  const list = voicingsMap[chordTypeVal] || voicingsMap.major;
  return list.map(v => {
    const offset = pc(rootPc - v.baseRoot);
    let shiftedFrets = v.frets.map(f => (f !== null ? f + offset : null));

    const validF = shiftedFrets.filter(f => f !== null);
    let finalMinF = 0;
    if (validF.length > 0) {
      const maxF = Math.max(...validF);
      const minF = Math.min(...validF);
      if (maxF > 14 && minF >= 12) {
        shiftedFrets = shiftedFrets.map(f => (f !== null ? f - 12 : null));
      } else if (minF < 0) {
        shiftedFrets = shiftedFrets.map(f => (f !== null ? f + 12 : null));
      }
      finalMinF = Math.min(...shiftedFrets.filter(f => f !== null));
    }

    const fingers = (finalMinF === 0 ? v.openFingers : v.barreFingers) || [];
    return { name: v.name, frets: shiftedFrets, fingers: [...fingers] };
  });
}

function rebuildVoicingSel() {
  const sel = $("voicingSel");
  if (!sel) return;
  sel.innerHTML = "";

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = t("optAllChordTones");
  sel.appendChild(allOpt);

  if (currentInstrument === "bass") {
    sel.value = "all";
    voicingMode = false;
    currentVoicing = null;
    sel.disabled = true;
    return;
  }
  sel.disabled = false;

  currentVoicingsList = getChordVoicings(rootPc, chordTypeVal);
  currentVoicingsList.forEach((v, idx) => {
    const o = document.createElement("option");
    o.value = idx;
    o.textContent = v.name;
    sel.appendChild(o);
  });

  if (voicingMode && currentVoicingIdx < currentVoicingsList.length) {
    sel.value = currentVoicingIdx;
  } else {
    sel.value = "all";
    voicingMode = false;
    currentVoicing = null;
  }
  rebuildVoicingQuickChips();
}

function updateVoicingGuide() {
  currentVoicingsList = getChordVoicings(rootPc, chordTypeVal);
  if (currentVoicingsList.length === 0) return;
  if (currentVoicingIdx >= currentVoicingsList.length) currentVoicingIdx = 0;
  currentVoicing = currentVoicingsList[currentVoicingIdx];

  const rootName = NOTE[rootPc];
  const chordName = `${rootName} ${t("chord_" + chordTypeVal)}`;

  const titleEl = $("voicingTitle");
  const countEl = $("voicingCount");
  if (titleEl) titleEl.textContent = `${chordName} - ${currentVoicing.name}`;
  if (countEl) countEl.textContent = `(${currentVoicingIdx + 1} / ${currentVoicingsList.length})`;

  drawFB();
}

// ---------- Rhythm Game & Smart Fingering Trainer Engine ----------
function getRhythmMeterInfo(meterId = rhythmMeterId) {
  const qSec = 60 / rhythmBpm;
  switch (meterId) {
    case "3_4":
      return { num: 3, den: 4, pulsesPerBar: 3, countInPulses: 3, pulseSec: qSec, subAccents: [] };
    case "6_8":
      // 6 eighth-note pulses per bar (3 + 3: 강-약-약 중강-약-약)
      return { num: 6, den: 8, pulsesPerBar: 6, countInPulses: 6, pulseSec: qSec * 0.5, subAccents: [3] };
    case "12_8":
      // 12 eighth-note pulses per bar (3 + 3 + 3 + 3: 강-약-약 중강-약-약 중강-약-약 중강-약-약)
      return { num: 12, den: 8, pulsesPerBar: 12, countInPulses: 6, pulseSec: qSec * 0.5, subAccents: [3, 6, 9] };
    case "2_4":
      return { num: 2, den: 4, pulsesPerBar: 2, countInPulses: 4, pulseSec: qSec, subAccents: [] };
    case "5_4":
      return { num: 5, den: 4, pulsesPerBar: 5, countInPulses: 5, pulseSec: qSec, subAccents: [3] };
    case "7_8":
      return { num: 7, den: 8, pulsesPerBar: 7, countInPulses: 7, pulseSec: qSec * 0.5, subAccents: [2, 4] };
    case "4_4":
    default:
      return { num: 4, den: 4, pulsesPerBar: 4, countInPulses: 4, pulseSec: qSec, subAccents: [2] };
  }
}

function setActiveFingerPill(fingerIdx) {
  document.querySelectorAll("#fingerGuideBar .finger-pill").forEach(pill => {
    const f = parseInt(pill.getAttribute("data-finger"), 10);
    pill.classList.toggle("active", fingerIdx === f);
  });
}

function showRhythmJudgment(tier, offsetMs = null) {
  const banner = $("rhythmJudgeBanner");
  if (!banner) return;

  banner.classList.remove("perfect", "great", "good", "miss");
  if (!tier) {
    banner.textContent = t("rhythmReady");
    return;
  }

  banner.classList.add(tier);
  let label = "";
  if (tier === "perfect") label = t("judgePerfect");
  else if (tier === "great") label = t("judgeGreat");
  else if (tier === "good") label = t("judgeGood");
  else if (tier === "miss") label = t("judgeMiss");

  if (offsetMs !== null && tier !== "miss") {
    const sign = offsetMs > 0 ? "+" : "";
    const tag = offsetMs < -8 ? t("rhythmEarly") : (offsetMs > 8 ? t("rhythmLate") : "EXACT");
    banner.textContent = `${label}  ${sign}${offsetMs}ms (${tag})`;
  } else {
    banner.textContent = label;
  }
}

function buildRhythmCandidatePool() {
  const numStrings = strings.length;
  const isChordMode = (guideMode === "chord");
  const chordPcs = isChordMode ? getChordPcs(rootPc, chordTypeVal) : [rootPc, pc(rootPc + ( isCurrentModeMinor() ? 3 : 4 )), pc(rootPc + 7)];

  // 1. If an explicit CAGED Chord Voicing is selected, use its exact fretted strings (from lowest pitch string to highest)
  if (isChordMode && voicingMode && currentVoicing && currentInstrument !== "bass") {
    const vPool = [];
    for (let s = numStrings - 1; s >= 0; s--) {
      const f = currentVoicing.frets[s];
      if (f !== null && f !== undefined) {
        const midi = strings[s] + f;
        const notePc = pc(midi);
        const interval = pc(midi - rootPc);
        const finger = (currentVoicing.fingers && currentVoicing.fingers[s] !== null)
          ? currentVoicing.fingers[s]
          : getRecommendedFinger(s, f, rhythmBoxId);
        vPool.push({
          s, fret: f, midi, pc: notePc, deg: DEG[interval],
          finger, isRoot: notePc === rootPc, isChordTone: true
        });
      }
    }
    if (vPool.length > 0) return vPool;
  }

  if (rhythmDrillId === "spider") {
    const startF = Math.max(1, getFretBoxRange(rhythmBoxId)[0]);
    const endF = Math.min(24, startF + 3);
    const spiderWalk = [];
    for (let s = numStrings - 1; s >= 0; s--) {
      for (let f = startF; f <= endF; f++) {
        const midi = strings[s] + f;
        const notePc = pc(midi);
        spiderWalk.push({
          s, fret: f, midi, pc: notePc, deg: DEG[pc(midi - rootPc)],
          finger: Math.min(4, Math.max(1, f - startF + 1)),
          isRoot: notePc === rootPc,
          isChordTone: chordPcs.includes(notePc)
        });
      }
    }
    return spiderWalk;
  }

  if (rhythmDrillId === "diagonal") {
    const diagPool = [];
    for (let s = numStrings - 1; s >= 0; s--) {
      for (let f = 0; f <= 15; f++) {
        if (!isFretInPracticeBox(s, f, "diag")) continue;
        const midi = strings[s] + f;
        if (!inScale(midi)) continue;
        const notePc = pc(midi);
        diagPool.push({
          s, fret: f, midi, pc: notePc, deg: DEG[pc(midi - rootPc)],
          finger: getRecommendedFinger(s, f, "box1"),
          isRoot: notePc === rootPc,
          isChordTone: chordPcs.includes(notePc)
        });
      }
    }
    if (diagPool.length >= 4) return diagPool;
  }

  // 2. Build pool inside the selected Fret Box [minF, maxF] from lowest string (6th/4th) to highest string (1st)
  let [minF, maxF] = getFretBoxRange(rhythmBoxId);
  const collectInRange = (lo, hi) => {
    const pool = [];
    for (let s = numStrings - 1; s >= 0; s--) {
      const openMidi = strings[s];
      for (let f = lo; f <= hi; f++) {
        const midi = openMidi + f;
        const notePc = pc(midi);
        const ok = isChordMode ? chordPcs.includes(notePc) : inScale(midi);
        if (!ok) continue;
        const interval = pc(midi - rootPc);
        const finger = getRecommendedFinger(s, f, rhythmBoxId);
        pool.push({
          s, fret: f, midi, pc: notePc, deg: DEG[interval],
          finger, isRoot: notePc === rootPc, isChordTone: chordPcs.includes(notePc)
        });
      }
    }
    return pool;
  };

  let pool = collectInRange(minF, maxF);
  if (pool.length < 3) {
    pool = collectInRange(0, 12);
  }
  return pool;
}

function generateRhythmChart() {
  const pool = buildRhythmCandidatePool();
  if (pool.length === 0) return [];

  const chosenNotes = [];
  const N = pool.length;

  if (rhythmDrillId === "run" || rhythmDrillId === "spider" || rhythmDrillId === "diagonal") {
    // Ascending & Descending Walk (Scale / Spider 1-2-3-4 / Diagonal Highway)
    let idx = 0;
    let dir = 1;
    for (let i = 0; i < rhythmNoteCount; i++) {
      chosenNotes.push(pool[idx]);
      if (N > 1) {
        if (idx + dir >= N) dir = -1;
        else if (idx + dir < 0) dir = 1;
        idx += dir;
      }
    }
  } else if (rhythmDrillId === "seq") {
    // 3-Note / Interval Sequence (1-2-3, 2-3-4, 3-4-5...)
    const pattern = [];
    if (N >= 3) {
      for (let base = 0; base <= N - 3; base++) {
        pattern.push(pool[base], pool[base + 1], pool[base + 2]);
      }
      for (let base = N - 1; base >= 2; base--) {
        pattern.push(pool[base], pool[base - 1], pool[base - 2]);
      }
    } else {
      pattern.push(...pool);
    }
    for (let i = 0; i < rhythmNoteCount; i++) {
      chosenNotes.push(pattern[i % pattern.length]);
    }
  } else if (rhythmDrillId === "chord") {
    // Root & Chord-Tone Arpeggio Target
    const chordPool = pool.filter(item => item.isChordTone);
    const activePool = chordPool.length >= 2 ? chordPool : pool;
    const roots = activePool.filter(item => item.isRoot);
    let idx = 0;
    let dir = 1;
    for (let i = 0; i < rhythmNoteCount; i++) {
      if (i % 4 === 0 && roots.length > 0) {
        chosenNotes.push(roots[(i / 4) % roots.length]);
      } else {
        chosenNotes.push(activePool[idx]);
        if (activePool.length > 1) {
          if (idx + dir >= activePool.length) dir = -1;
          else if (idx + dir < 0) dir = 1;
          idx += dir;
        }
      }
    }
  } else {
    // Random Fret Sight-Reading with ergonomic string-jump limit (<= 2 strings)
    let prev = pool[Math.floor(Math.random() * N)];
    for (let i = 0; i < rhythmNoteCount; i++) {
      chosenNotes.push(prev);
      const neighbors = pool.filter(c => Math.abs(c.s - prev.s) <= 2 && (c.s !== prev.s || c.fret !== prev.fret));
      const nextCandidates = neighbors.length > 0 ? neighbors : pool;
      prev = nextCandidates[Math.floor(Math.random() * nextCandidates.length)];
    }
  }

  // Assign beat positions according to subdivision grid
  const beatSec = 60 / rhythmBpm;
  const chart = [];
  let beatPos = 0;
  const SUBDIV_STEPS = {
    quarter: [1.0],
    eighth: [0.5],
    triplet: [1 / 3, 1 / 3, 1 / 3],
    sixteenth: [0.25],
    shuffle: [2 / 3, 1 / 3],
    dotted: [0.75, 0.25],
    gallop: [0.5, 0.25, 0.25],
    rev_gallop: [0.25, 0.25, 0.5],
    tresillo: [0.75, 0.75, 0.5],
    funk16: [0.25, 0.5, 0.25, 0.5, 0.5],
    riff: [1.0, 0.5, 0.5, 0.5, 1.0, 0.5],
    waltz: [1.0, 0.5, 0.5, 1.0]
  };
  const steps = SUBDIV_STEPS[rhythmSubdivId] || SUBDIV_STEPS.quarter;

  for (let i = 0; i < chosenNotes.length; i++) {
    const item = chosenNotes[i];
    chart.push({
      idx: i,
      beat: beatPos,
      t: beatPos * beatSec,
      s: item.s,
      fret: item.fret,
      midi: item.midi,
      pc: item.pc,
      deg: item.deg,
      finger: item.finger,
      isRoot: item.isRoot,
      status: "pending", // "pending" | "perfect" | "great" | "good" | "miss"
      hitOffsetMs: null
    });

    beatPos += steps[i % steps.length];
  }

  const meter = getRhythmMeterInfo();
  const totalSec = beatPos * beatSec;
  rhythmTotalBeats = Math.ceil(totalSec / meter.pulseSec) + 2;
  return chart;
}

function updateRhythmLiveStatsUI() {
  if ($("rhythmScoreVal")) $("rhythmScoreVal").textContent = rhythmScore;
  if ($("rhythmComboVal")) $("rhythmComboVal").textContent = rhythmCombo;

  const judgedCount = rhythmCounts.perfect + rhythmCounts.great + rhythmCounts.good + rhythmCounts.miss;
  let accPct = 100;
  if (judgedCount > 0) {
    const weighted = rhythmCounts.perfect * 1.0 + rhythmCounts.great * 0.8 + rhythmCounts.good * 0.5;
    accPct = Math.round((weighted / judgedCount) * 100);
  }
  if ($("rhythmAccVal")) $("rhythmAccVal").textContent = `${accPct}%`;

  const progressFill = $("rhythmProgressBar");
  if (progressFill && rhythmChart.length > 0) {
    const pct = Math.min(100, Math.round((judgedCount / rhythmChart.length) * 100));
    progressFill.style.width = `${pct}%`;
  }
}

function updateRhythmApproachRing(nowRel) {
  const ring = $("rhythmApproachRing");
  if (!ring) return;

  if (!isRhythmPlaying || !rhythmCurrentTarget) {
    ring.style.display = "none";
    return;
  }

  // Find corresponding SVG note dot coordinates
  const targetDot = fretboardNoteElements.find(g =>
    parseInt(g.getAttribute("data-str"), 10) === rhythmCurrentTarget.s &&
    parseInt(g.getAttribute("data-fret"), 10) === rhythmCurrentTarget.fret
  );

  if (!targetDot) {
    ring.style.display = "none";
    return;
  }

  const cx = parseFloat(targetDot.getAttribute("data-cx"));
  const cy = parseFloat(targetDot.getAttribute("data-cy"));
  const timeUntilHit = rhythmCurrentTarget.t - nowRel;
  const lookahead = 1.6;
  const clampedRatio = Math.max(0, Math.min(1, timeUntilHit / lookahead));
  const ryScale = (fretboardGeom && fretboardGeom.is3D)
    ? Math.max(0.45, Math.cos(fretboardGeom.tiltRad) * 0.84)
    : 1.0;
  const radius = 12 + clampedRatio * 20; // shrinks from 32px down to 12px at Hit time

  ring.setAttribute("cx", cx.toFixed(1));
  ring.setAttribute("cy", cy.toFixed(1));
  ring.setAttribute("rx", radius.toFixed(1));
  ring.setAttribute("ry", (radius * ryScale).toFixed(1));
  ring.setAttribute("stroke", FINGER_COLORS[rhythmCurrentTarget.finger] || "#38bdf8");
  ring.style.display = "block";
}

async function startRhythmGame() {
  ensureAudioCtx();
  if (!running) {
    try { await start(); } catch (e) { }
  }

  rhythmChart = generateRhythmChart();
  if (rhythmChart.length === 0) return;

  rhythmScore = 0;
  rhythmCombo = 0;
  rhythmMaxCombo = 0;
  rhythmCounts = { perfect: 0, great: 0, good: 0, miss: 0 };
  rhythmOffsets = [];
  rhythmParticles = [];
  rhythmLastHitTime = 0;
  rhythmLastHitMidi = -1;

  if ($("rhythmResultBox")) $("rhythmResultBox").style.display = "none";
  if ($("rhythmProgressBar")) $("rhythmProgressBar").style.width = "0%";

  const meter = getRhythmMeterInfo();
  rhythmStartTime = audioCtx.currentTime + (meter.countInPulses * meter.pulseSec);
  rhythmScheduledClickBeat = -meter.countInPulses;
  isRhythmPlaying = true;

  rhythmCurrentTarget = rhythmChart[0] || null;
  rhythmNextTarget = rhythmChart[1] || null;
  setActiveFingerPill(rhythmCurrentTarget ? rhythmCurrentTarget.finger : null);
  showRhythmJudgment(null);
  updateRhythmLiveStatsUI();
  refreshDynamic();
  updateFretboardLit();

  if (rhythmRaf) cancelAnimationFrame(rhythmRaf);
  stepRhythmGame();
}

function stopRhythmGame() {
  isRhythmPlaying = false;
  if (rhythmRaf) {
    cancelAnimationFrame(rhythmRaf);
    rhythmRaf = null;
  }
  rhythmCurrentTarget = null;
  rhythmNextTarget = null;
  setActiveFingerPill(null);
  const ring = $("rhythmApproachRing");
  if (ring) ring.style.display = "none";
  refreshDynamic();
  updateFretboardLit();
  drawRhythmHighway(0);
}

function stepRhythmGame() {
  if (!isRhythmPlaying || !audioCtx) return;

  const nowAudio = audioCtx.currentTime;
  const nowRel = nowAudio - rhythmStartTime;
  const beatSec = 60 / rhythmBpm;

  // 1. Schedule metronome clicks slightly ahead (70ms lookahead) with meter-aware 강·중강·약 accents
  const meter = getRhythmMeterInfo();
  while (rhythmScheduledClickBeat <= rhythmTotalBeats) {
    const clickAudioTime = rhythmStartTime + (rhythmScheduledClickBeat * meter.pulseSec);
    if (clickAudioTime <= nowAudio + 0.07) {
      if (clickAudioTime >= nowAudio - 0.03) {
        const pulseInBar = ((rhythmScheduledClickBeat % meter.pulsesPerBar) + meter.pulsesPerBar) % meter.pulsesPerBar;
        const accentLevel = (pulseInBar === 0) ? 2 : (meter.subAccents.includes(pulseInBar) ? 1 : 0);
        playMetronomeClick(accentLevel, clickAudioTime);
      }
      rhythmScheduledClickBeat++;
    } else {
      break;
    }
  }

  // 2. Check for missed notes past the hit window (+165ms after latency compensation)
  const effectiveNow = nowRel - (rhythmLatencyMs / 1000);
  let targetChanged = false;
  for (let i = 0; i < rhythmChart.length; i++) {
    const note = rhythmChart[i];
    if (note.status === "pending" && effectiveNow > note.t + 0.165) {
      note.status = "miss";
      rhythmCounts.miss++;
      rhythmCombo = 0;
      spawnRhythmHitParticles(note.s, "miss", note.finger, note.fret, null);
      showRhythmJudgment("miss");
      updateRhythmLiveStatsUI();
      targetChanged = true;
    }
  }

  // 3. Identify current & next pending targets for finger bar and SVG fretboard sync
  let nextPendingIdx = -1;
  for (let i = 0; i < rhythmChart.length; i++) {
    if (rhythmChart[i].status === "pending") {
      nextPendingIdx = i;
      break;
    }
  }

  const newCurrent = nextPendingIdx !== -1 ? rhythmChart[nextPendingIdx] : null;
  const newNext = (nextPendingIdx !== -1 && nextPendingIdx + 1 < rhythmChart.length) ? rhythmChart[nextPendingIdx + 1] : null;

  if (newCurrent !== rhythmCurrentTarget || newNext !== rhythmNextTarget || targetChanged) {
    rhythmCurrentTarget = newCurrent;
    rhythmNextTarget = newNext;
    setActiveFingerPill(rhythmCurrentTarget ? rhythmCurrentTarget.finger : null);
    updateFretboardLit();
  }

  updateRhythmApproachRing(effectiveNow);
  renderFretboardHandOverlay(effectiveNow);
  drawRhythmHighway(effectiveNow);

  // 4. Finish session when all notes are judged and 0.6s tail has elapsed
  const lastNote = rhythmChart[rhythmChart.length - 1];
  if (nextPendingIdx === -1 && lastNote && effectiveNow > lastNote.t + 0.5) {
    finishRhythmGame();
    return;
  }

  rhythmRaf = requestAnimationFrame(stepRhythmGame);
}

function checkRhythmHit(detectedNotes, primaryF, primaryMidi, cents = 0) {
  if (!isRhythmPlaying || !audioCtx || rhythmChart.length === 0) return;

  const nowAudio = audioCtx.currentTime;
  const effectiveNow = (nowAudio - rhythmStartTime) - (rhythmLatencyMs / 1000);

  // Find earliest pending note within hit window [-165ms, +165ms]
  let candidate = null;
  for (let i = 0; i < rhythmChart.length; i++) {
    const n = rhythmChart[i];
    if (n.status !== "pending") continue;
    const diff = effectiveNow - n.t;
    if (diff < -0.165) break; // future notes are even further ahead
    if (Math.abs(diff) <= 0.165) {
      candidate = n;
      break;
    }
  }

  if (!candidate) return;

  // Prevent a single sustained note frame from immediately consuming two identical consecutive MIDI targets within 110ms
  if (candidate.midi === rhythmLastHitMidi && (nowAudio - rhythmLastHitTime) < 0.11) {
    return;
  }

  // Check if any detected note matches target MIDI (or matching pitch class if harmonic octave jump)
  const notesList = (detectedNotes && detectedNotes.length > 0) ? detectedNotes : [{ f: primaryF, midi: primaryMidi }];
  const matched = notesList.some(n => n && n.midi !== undefined && (n.midi === candidate.midi || pc(n.midi) === candidate.pc));
  if (!matched) return;

  const offsetMs = Math.round((effectiveNow - candidate.t) * 1000);
  const absMs = Math.abs(offsetMs);

  let tier = "good";
  let basePts = 400;
  if (absMs <= 55) {
    tier = "perfect";
    basePts = 1000;
    rhythmCounts.perfect++;
  } else if (absMs <= 105) {
    tier = "great";
    basePts = 700;
    rhythmCounts.great++;
  } else {
    tier = "good";
    basePts = 400;
    rhythmCounts.good++;
  }

  candidate.status = tier;
  candidate.hitOffsetMs = offsetMs;
  rhythmOffsets.push(offsetMs);
  rhythmCombo++;
  if (rhythmCombo > rhythmMaxCombo) rhythmMaxCombo = rhythmCombo;
  rhythmScore += Math.round(basePts * (1 + Math.min(1.5, rhythmCombo * 0.05)));

  rhythmLastHitTime = nowAudio;
  rhythmLastHitMidi = candidate.midi;

  // Spawn burst particles & floating judgement popup directly on the Fretboard SVG
  spawnRhythmHitParticles(candidate.s, tier, candidate.finger, candidate.fret, offsetMs);
  showRhythmJudgment(tier, offsetMs);
  updateRhythmLiveStatsUI();
}

let cachedPreviewKey = "";
let cachedPreviewChart = [];
let rhythmPopups = [];

function getCachedRhythmPreviewChart() {
  const vKey = (guideMode === "chord" && voicingMode && currentVoicing) ? currentVoicing.name : "none";
  const key = `${currentInstrument}_${rootPc}_${scaleId}_${guideMode}_${chordTypeVal}_${vKey}_${rhythmBoxId}_${rhythmDrillId}_${rhythmMeterId}_${rhythmSubdivId}_${rhythmNoteCount}`;
  if (key !== cachedPreviewKey || cachedPreviewChart.length === 0) {
    cachedPreviewKey = key;
    cachedPreviewChart = generateRhythmChart();
  }
  return cachedPreviewChart;
}

function getFretNoteCoords(sIdx, fretNum) {
  if (!fretboardGeom) return { cx: 100, cy: 100, scale: 1 };
  if (fretboardGeom.projectNote) {
    return fretboardGeom.projectNote(sIdx, fretNum, fretboardGeom.is3D ? 7.2 : 0);
  }
  const cx = fretboardGeom.fretCenterX(fretNum);
  const cy = fretboardGeom.stringY(sIdx, fretNum);
  return { cx, cy, scale: 1 };
}

function spawnRhythmHitParticles(sIdx, tier, fingerIdx, fretNum = 5, offsetMs = null) {
  if (!fretboardGeom) return;
  const { cx, cy } = getFretNoteCoords(sIdx, fretNum);
  const color = tier === "perfect" ? "#38bdf8" : (tier === "great" ? "#22c55e" : (tier === "miss" ? "#ef4444" : (FINGER_COLORS[fingerIdx] || "#facc15")));

  for (let i = 0; i < 14; i++) {
    const angle = (Math.PI * 2 * i) / 14;
    const speed = 1.6 + Math.random() * 2.6;
    rhythmParticles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.0,
      color
    });
  }

  let label = "GOOD";
  if (tier === "perfect") label = "PERFECT!";
  else if (tier === "great") label = "GREAT!";
  else if (tier === "miss") label = "MISS";

  const sub = (offsetMs !== null && tier !== "miss")
    ? `${offsetMs > 0 ? "+" : ""}${offsetMs}ms${rhythmCombo >= 2 ? ` · ${rhythmCombo} COMBO` : ""}`
    : (rhythmCombo >= 2 && tier !== "miss" ? `${rhythmCombo} COMBO` : "");

  rhythmPopups.push({
    x: cx,
    y: cy - 18,
    vy: -0.9,
    life: 1.0,
    label,
    sub,
    color
  });
}

let lastBeatStripKey = "";
function updateRhythmBeatStripUI(nowRel = 0) {
  const meter = getRhythmMeterInfo();
  if ($("rhythmMeterNum")) $("rhythmMeterNum").textContent = String(meter.num);
  if ($("rhythmMeterDen")) $("rhythmMeterDen").textContent = String(meter.den);

  const ledsWrap = $("rhythmBeatLeds");
  if (!ledsWrap) return;

  const stripKey = `${rhythmMeterId}_${meter.pulsesPerBar}`;
  if (stripKey !== lastBeatStripKey || ledsWrap.children.length === 0) {
    lastBeatStripKey = stripKey;
    ledsWrap.innerHTML = "";
    for (let p = 0; p < meter.pulsesPerBar; p++) {
      if (p > 0 && meter.subAccents.includes(p)) {
        const sep = document.createElement("span");
        sep.className = "beat-group-sep";
        ledsWrap.appendChild(sep);
      }
      const led = document.createElement("span");
      const isStrong = (p === 0);
      const isSub = meter.subAccents.includes(p);
      led.className = `beat-led ${isStrong ? "accent-strong" : (isSub ? "accent-sub" : "accent-weak")}`;
      led.setAttribute("data-pulse", p);
      led.textContent = String(p + 1);
      ledsWrap.appendChild(led);
    }
  }

  let activePulse = 0;
  let barText = "BAR 1";
  if (isRhythmPlaying) {
    const pIdx = Math.floor(nowRel / meter.pulseSec);
    activePulse = ((pIdx % meter.pulsesPerBar) + meter.pulsesPerBar) % meter.pulsesPerBar;
    if (nowRel < 0) {
      const beatsLeft = Math.ceil(Math.abs(nowRel) / meter.pulseSec);
      barText = `READY -${beatsLeft}`;
    } else {
      barText = `BAR ${Math.floor(pIdx / meter.pulsesPerBar) + 1}`;
    }
  }

  if ($("rhythmBarCounter")) $("rhythmBarCounter").textContent = barText;
  const leds = ledsWrap.querySelectorAll(".beat-led");
  leds.forEach(led => {
    const p = parseInt(led.getAttribute("data-pulse"), 10);
    led.classList.toggle("active", p === activePulse);
  });
}

function drawRhythmHighway(nowRel = 0) {
  updateRhythmBeatStripUI(nowRel);

  const backLayer = $("fretboardRhythmBackLayer");
  const frontLayer = $("fretboardRhythmFrontLayer");
  if (!backLayer || !frontLayer || !fretboardGeom) return;

  backLayer.innerHTML = "";
  frontLayer.innerHTML = "";

  if (appMode !== "rhythm") return;

  const {
    fretRatio, project3D, projectNote, noteWorldCoord,
    wxAtRatio, halfNeckAt, strYWorld,
    is3D, tiltRad, frets
  } = fretboardGeom;
  const ns = "http://www.w3.org/2000/svg";
  const meter = getRhythmMeterInfo();
  const pulseSec = meter.pulseSec;
  const ryScale = is3D ? Math.max(0.45, Math.abs(Math.cos(tiltRad)) * 0.84) : 1.0;

  // Pulse the Fret Box Zone border in sync with the current beat
  const boxRect = $("rhythmBoxZoneRect");
  if (boxRect) {
    const beatFrac = isRhythmPlaying
      ? 1.0 - (((nowRel / pulseSec) % 1 + 1) % 1)
      : 0.65;
    const strokeAlpha = (0.28 + beatFrac * 0.45).toFixed(2);
    boxRect.setAttribute("stroke", `rgba(56, 189, 248, ${strokeAlpha})`);
    boxRect.setAttribute("stroke-width", (1.2 + beatFrac * 1.4).toFixed(1));
  }

  // Determine active sequence notes on the Fretboard: n0 (NOW), n1 (NEXT +1), n2 (+2), and prevNote
  const activeChart = (isRhythmPlaying && rhythmChart.length > 0) ? rhythmChart : getCachedRhythmPreviewChart();
  let idx0 = 0;
  if (isRhythmPlaying) {
    idx0 = activeChart.findIndex(n => n.status === "pending");
  }

  const n0 = (idx0 !== -1 && idx0 < activeChart.length) ? activeChart[idx0] : null;
  let repeatCount = 1;
  if (n0 && idx0 !== -1) {
    for (let k = idx0 + 1; k < activeChart.length; k++) {
      if (activeChart[k].s === n0.s && activeChart[k].fret === n0.fret) repeatCount++;
      else break;
    }
  }

  const prevNote = (isRhythmPlaying && idx0 > 0) ? activeChart[idx0 - 1] : null;
  if (!isRhythmPlaying && n0) {
    setActiveFingerPill(n0.finger);
  }

  const idx1 = (idx0 !== -1 && idx0 + repeatCount < activeChart.length) ? (idx0 + repeatCount) : -1;
  const n1 = idx1 !== -1 ? activeChart[idx1] : null;
  let idx2 = -1;
  if (idx1 !== -1) {
    for (let k = idx1 + 1; k < activeChart.length; k++) {
      if (activeChart[k].s !== n1.s || activeChart[k].fret !== n1.fret) {
        idx2 = k;
        break;
      }
    }
  }
  const n2 = idx2 !== -1 ? activeChart[idx2] : null;

  // Helper to build a 3D/2D projected quad polygon in world coordinates
  const makeQuadPoly = (pts, fill, fillOpacity, stroke, strokeWidth, dash = null) => {
    const poly = document.createElementNS(ns, "polygon");
    poly.setAttribute("points", pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
    if (fill) poly.setAttribute("fill", fill);
    if (fillOpacity !== null && fillOpacity !== undefined) poly.setAttribute("fill-opacity", String(fillOpacity));
    if (stroke) {
      poly.setAttribute("stroke", stroke);
      poly.setAttribute("stroke-width", String(strokeWidth || 1.4));
    }
    if (dash) poly.setAttribute("stroke-dasharray", dash);
    return poly;
  };

  const getFretRatioSpan = (fretNum) => {
    if (fretNum <= 0) {
      const wc0 = noteWorldCoord(0, 0);
      return { isOpen: true, xA: wc0.wx - 11, xB: wc0.wx + 11, tA: 0, tB: 0 };
    }
    const fC = Math.min(frets, fretNum);
    const tA = fretRatio[fC - 1];
    const tB = fretRatio[fC];
    return { isOpen: false, xA: wxAtRatio(tA), xB: wxAtRatio(tB), tA, tB };
  };

  // 1. BACK LAYER: 3D-Projected Fret Column Glow & Fret Cell Energy Fill Gauge
  if (n0) {
    const span0 = getFretRatioSpan(n0.fret);
    const fColor = FINGER_COLORS[n0.finger] || "#38bdf8";
    const zBack = is3D ? 0.8 : 0;
    const zCell = is3D ? 1.5 : 0;

    let fillRatio = 0.72;
    if (isRhythmPlaying) {
      const tStart = prevNote ? prevNote.t : (n0.t - pulseSec * 2);
      const span = Math.max(0.15, n0.t - tStart);
      fillRatio = Math.max(0.05, Math.min(1.0, 1.0 - (n0.t - nowRel) / span));
    }

    // Subtle full-column vertical highlight projected onto wood surface
    const colPts = [
      project3D(span0.xA, -halfNeckAt(span0.tA) + 2, zBack),
      project3D(span0.xB, -halfNeckAt(span0.tB) + 2, zBack),
      project3D(span0.xB, halfNeckAt(span0.tB) - 2, zBack),
      project3D(span0.xA, halfNeckAt(span0.tA) - 2, zBack)
    ];
    backLayer.appendChild(makeQuadPoly(colPts, fColor, "0.10", null, 0));

    // Target Fret Cell Container around (n0.fret, n0.s)
    const cTA = span0.isOpen ? 0 : span0.tA + (span0.tB - span0.tA) * 0.06;
    const cTB = span0.isOpen ? 0 : span0.tB - (span0.tB - span0.tA) * 0.06;
    const cXA = span0.isOpen ? span0.xA + 1 : wxAtRatio(cTA);
    const cXB = span0.isOpen ? span0.xB - 1 : wxAtRatio(cTB);
    const cyMidA = strYWorld(n0.s, cTA);
    const cyMidB = strYWorld(n0.s, cTB);
    const cellPts = [
      project3D(cXA, cyMidA - 10.5, zCell),
      project3D(cXB, cyMidB - 10.5, zCell),
      project3D(cXB, cyMidB + 10.5, zCell),
      project3D(cXA, cyMidA + 10.5, zCell)
    ];
    const cellPoly = makeQuadPoly(cellPts, "rgba(15, 23, 42, 0.58)", "1", fColor, "1.8");
    cellPoly.setAttribute("stroke-opacity", "0.88");
    backLayer.appendChild(cellPoly);

    // Rising Energy Fill Bar inside the 3D Fret Cell
    const cXFill = cXA + (cXB - cXA) * fillRatio;
    const cyMidF = cyMidA + (cyMidB - cyMidA) * fillRatio;
    const fillPts = [
      project3D(cXA, cyMidA - 9.5, zCell),
      project3D(cXFill, cyMidF - 9.5, zCell),
      project3D(cXFill, cyMidF + 9.5, zCell),
      project3D(cXA, cyMidA + 9.5, zCell)
    ];
    backLayer.appendChild(makeQuadPoly(fillPts, fColor, (0.20 + fillRatio * 0.25).toFixed(2), null, 0));
  }

  // Also prime the NEXT (+1) fret cell in the back layer
  if (n1 && (!n0 || n1.s !== n0.s || n1.fret !== n0.fret)) {
    const span1 = getFretRatioSpan(n1.fret);
    const nextColor = FINGER_COLORS[n1.finger] || "#38bdf8";
    const zNext = is3D ? 1.4 : 0;
    const nTA = span1.isOpen ? 0 : span1.tA + (span1.tB - span1.tA) * 0.08;
    const nTB = span1.isOpen ? 0 : span1.tB - (span1.tB - span1.tA) * 0.08;
    const nXA = span1.isOpen ? span1.xA + 2 : wxAtRatio(nTA);
    const nXB = span1.isOpen ? span1.xB - 2 : wxAtRatio(nTB);
    const nyMidA = strYWorld(n1.s, nTA);
    const nyMidB = strYWorld(n1.s, nTB);
    const nextPts = [
      project3D(nXA, nyMidA - 9.5, zNext),
      project3D(nXB, nyMidB - 9.5, zNext),
      project3D(nXB, nyMidB + 9.5, zNext),
      project3D(nXA, nyMidA + 9.5, zNext)
    ];
    const nextPoly = makeQuadPoly(nextPts, nextColor, "0.08", nextColor, "1.3", "4 3");
    nextPoly.setAttribute("stroke-opacity", "0.68");
    backLayer.appendChild(nextPoly);
  }

  // 2. FRONT LAYER (3D ONLY): Z-Axis Hologram Light Pillar & Floating Rings above NOW Target
  if (n0 && is3D) {
    const wc0 = noteWorldCoord(n0.s, n0.fret);
    const pPBaseL = project3D(wc0.wx - 11, wc0.wy, 7);
    const pPBaseR = project3D(wc0.wx + 11, wc0.wy, 7);
    const pPTopR = project3D(wc0.wx + 6.5, wc0.wy, 86);
    const pPTopL = project3D(wc0.wx - 6.5, wc0.wy, 86);
    const pillarPoly = document.createElementNS(ns, "polygon");
    pillarPoly.setAttribute(
      "points",
      [pPBaseL, pPBaseR, pPTopR, pPTopL].map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")
    );
    pillarPoly.setAttribute("fill", "url(#rhythmPillarGrad)");
    pillarPoly.setAttribute("filter", "url(#glow3dSoft)");
    frontLayer.appendChild(pillarPoly);

    // Floating Z-rings along light beam
    [
      { z: 26, r: 10.5, op: "0.45" },
      { z: 54, r: 8.5, op: "0.26" }
    ].forEach(zr => {
      const pz = project3D(wc0.wx, wc0.wy, zr.z);
      const zRing = document.createElementNS(ns, "ellipse");
      zRing.setAttribute("cx", pz.x.toFixed(1));
      zRing.setAttribute("cy", pz.y.toFixed(1));
      zRing.setAttribute("rx", (zr.r * pz.scale).toFixed(1));
      zRing.setAttribute("ry", (zr.r * ryScale * pz.scale).toFixed(1));
      zRing.setAttribute("fill", "none");
      zRing.setAttribute("stroke", "#facc15");
      zRing.setAttribute("stroke-width", "1.4");
      zRing.setAttribute("opacity", zr.op);
      frontLayer.appendChild(zRing);
    });
  }

  // Helper to evaluate 3D Z-space elevated trajectory arc & ground shadow curve
  const buildArcGeometry = (fromNote, toNote, liftSign = -1) => {
    const wcA = noteWorldCoord(fromNote.s, fromNote.fret);
    const wcB = noteWorldCoord(toNote.s, toNote.fret);
    const worldDist = Math.hypot(wcB.wx - wcA.wx, wcB.wy - wcA.wy);
    const maxLiftZ = is3D ? Math.min(54, Math.max(24, worldDist * 0.28)) : 0;
    const ctrlWy2D = Math.min(wcA.wy, wcB.wy) + liftSign * Math.min(44, Math.max(20, worldDist * 0.34));

    const evalPt = (t) => {
      const wx = wcA.wx + (wcB.wx - wcA.wx) * t;
      if (is3D) {
        const wy = wcA.wy + (wcB.wy - wcA.wy) * t;
        const wz = 8 + Math.sin(t * Math.PI) * maxLiftZ;
        const pAir = project3D(wx, wy, wz);
        const pGnd = project3D(wx, wy, 1.4);
        return { x: pAir.x, y: pAir.y, scale: pAir.scale, gx: pGnd.x, gy: pGnd.y, gScale: pGnd.scale };
      }
      const u = 1 - t;
      const wyPara = u * u * wcA.wy + 2 * u * t * ctrlWy2D + t * t * wcB.wy;
      const p2D = project3D(wx, wyPara, 0);
      return { x: p2D.x, y: p2D.y, scale: 1, gx: p2D.x, gy: p2D.y, gScale: 1 };
    };

    const samplePaths = (samples = 22) => {
      let dAir = "";
      let dGnd = "";
      for (let i = 0; i <= samples; i++) {
        const pt = evalPt(i / samples);
        dAir += (i === 0 ? "M " : "L ") + `${pt.x.toFixed(1)} ${pt.y.toFixed(1)} `;
        dGnd += (i === 0 ? "M " : "L ") + `${pt.gx.toFixed(1)} ${pt.gy.toFixed(1)} `;
      }
      return { dAir, dGnd };
    };

    return { wcA, wcB, worldDist, evalPt, samplePaths };
  };

  // 3. 3-Note Parabolic 3D Trajectory Chain (NOW -> NEXT +1 -> +2) + Ground Shadow
  if (n1 && n2 && (n1.s !== n2.s || n1.fret !== n2.fret)) {
    const arc12 = buildArcGeometry(n1, n2, -1);
    const { dAir, dGnd } = arc12.samplePaths(20);
    if (is3D) {
      const sh12 = document.createElementNS(ns, "path");
      sh12.setAttribute("d", dGnd);
      sh12.setAttribute("fill", "none");
      sh12.setAttribute("stroke", "rgba(0,0,0,0.34)");
      sh12.setAttribute("stroke-width", "2.6");
      sh12.setAttribute("stroke-dasharray", "3 4");
      frontLayer.appendChild(sh12);
    }
    const path12 = document.createElementNS(ns, "path");
    path12.setAttribute("d", dAir);
    path12.setAttribute("fill", "none");
    path12.setAttribute("stroke", "#c084fc");
    path12.setAttribute("stroke-width", "1.9");
    path12.setAttribute("stroke-dasharray", "3 4");
    path12.setAttribute("opacity", "0.78");
    frontLayer.appendChild(path12);
  }

  let arc01 = null;
  if (n0 && n1 && (n0.s !== n1.s || n0.fret !== n1.fret)) {
    arc01 = buildArcGeometry(n0, n1, -1);
    const { dAir, dGnd } = arc01.samplePaths(24);
    if (is3D) {
      const sh01 = document.createElementNS(ns, "path");
      sh01.setAttribute("d", dGnd);
      sh01.setAttribute("fill", "none");
      sh01.setAttribute("stroke", "rgba(0,0,0,0.45)");
      sh01.setAttribute("stroke-width", "3.8");
      sh01.setAttribute("stroke-dasharray", "4 3");
      frontLayer.appendChild(sh01);
    }
    const path01 = document.createElementNS(ns, "path");
    path01.setAttribute("d", dAir);
    path01.setAttribute("fill", "none");
    path01.setAttribute("stroke", "url(#rhythmLaserGrad)");
    path01.setAttribute("stroke-width", "3.2");
    path01.setAttribute("stroke-linecap", "round");
    path01.setAttribute("opacity", "0.95");
    if (is3D) path01.setAttribute("filter", "url(#glow3dSoft)");
    frontLayer.appendChild(path01);
  }

  // 4. Bouncing Rhythm Orb (탄도 바운싱 리듬 구슬 + 3D 지면 그림자 + 혜성 잔상)
  let orbArc = null;
  let orbProgress = 0.48;
  if (isRhythmPlaying && n0) {
    if (prevNote && (prevNote.s !== n0.s || prevNote.fret !== n0.fret)) {
      orbArc = buildArcGeometry(prevNote, n0, -1);
      const span = Math.max(0.12, n0.t - prevNote.t);
      orbProgress = Math.max(0, Math.min(1, (nowRel - prevNote.t) / span));
    } else if (arc01) {
      const timeUntil = n0.t - nowRel;
      if (timeUntil > 0) {
        const launchNote = { s: n0.s, fret: Math.max(0, n0.fret - 2) };
        orbArc = buildArcGeometry(launchNote, n0, -1);
        orbProgress = Math.max(0, Math.min(1, 1.0 - timeUntil / (pulseSec * 2)));
      }
    }
  } else if (!isRhythmPlaying && arc01) {
    orbArc = arc01;
    orbProgress = 0.46;
  }

  if (orbArc) {
    // Draw 3 comet trail afterimages behind the Bouncing Orb
    [0.16, 0.10, 0.05].forEach((lag, idx) => {
      const tp = Math.max(0, orbProgress - lag);
      const pt = orbArc.evalPt(tp);
      const trailDot = document.createElementNS(ns, "circle");
      trailDot.setAttribute("cx", pt.x.toFixed(1));
      trailDot.setAttribute("cy", pt.y.toFixed(1));
      trailDot.setAttribute("r", ((2.4 + idx * 1.1) * pt.scale).toFixed(1));
      trailDot.setAttribute("fill", "#38bdf8");
      trailDot.setAttribute("fill-opacity", (0.22 + idx * 0.16).toFixed(2));
      frontLayer.appendChild(trailDot);
    });

    const orbPt = orbArc.evalPt(orbProgress);
    if (is3D) {
      const orbGndShadow = document.createElementNS(ns, "ellipse");
      orbGndShadow.setAttribute("cx", orbPt.gx.toFixed(1));
      orbGndShadow.setAttribute("cy", orbPt.gy.toFixed(1));
      orbGndShadow.setAttribute("rx", (8.5 * orbPt.gScale).toFixed(1));
      orbGndShadow.setAttribute("ry", (8.5 * ryScale * orbPt.gScale).toFixed(1));
      orbGndShadow.setAttribute("fill", "rgba(0,0,0,0.52)");
      frontLayer.appendChild(orbGndShadow);
    }

    const orbHalo = document.createElementNS(ns, "circle");
    orbHalo.setAttribute("cx", orbPt.x.toFixed(1));
    orbHalo.setAttribute("cy", orbPt.y.toFixed(1));
    orbHalo.setAttribute("r", (11 * orbPt.scale).toFixed(1));
    orbHalo.setAttribute("fill", "rgba(250, 204, 21, 0.25)");
    orbHalo.setAttribute("stroke", "#38bdf8");
    orbHalo.setAttribute("stroke-width", "1.4");
    frontLayer.appendChild(orbHalo);

    const orbCore = document.createElementNS(ns, "circle");
    orbCore.setAttribute("cx", orbPt.x.toFixed(1));
    orbCore.setAttribute("cy", orbPt.y.toFixed(1));
    orbCore.setAttribute("r", (6 * orbPt.scale).toFixed(1));
    orbCore.setAttribute("fill", "#facc15");
    orbCore.setAttribute("stroke", "#ffffff");
    orbCore.setAttribute("stroke-width", "1.8");
    frontLayer.appendChild(orbCore);
  }

  // 5. Shrinking Precision Reticle & Non-Overlapping Corner Superscript Badges
  const drawCornerStepBadge = (cx, cy, labelText, badgeBg, badgeStroke, textCol, dx = 11, dy = -10) => {
    const bx = cx + dx;
    const by = cy + dy;
    const isWide = labelText.length > 1;
    if (isWide) {
      const w = Math.max(20, labelText.length * 6 + 8);
      const h = 14;
      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("x", (bx - w / 2).toFixed(1));
      rect.setAttribute("y", (by - h / 2).toFixed(1));
      rect.setAttribute("width", w.toFixed(1));
      rect.setAttribute("height", h);
      rect.setAttribute("rx", "7");
      rect.setAttribute("fill", badgeBg);
      rect.setAttribute("stroke", badgeStroke);
      rect.setAttribute("stroke-width", "1.3");
      frontLayer.appendChild(rect);
    } else {
      const circ = document.createElementNS(ns, "circle");
      circ.setAttribute("cx", bx.toFixed(1));
      circ.setAttribute("cy", by.toFixed(1));
      circ.setAttribute("r", "7.5");
      circ.setAttribute("fill", badgeBg);
      circ.setAttribute("stroke", badgeStroke);
      circ.setAttribute("stroke-width", "1.4");
      frontLayer.appendChild(circ);
    }

    const txt = document.createElementNS(ns, "text");
    txt.setAttribute("x", bx.toFixed(1));
    txt.setAttribute("y", (by + 3.4).toFixed(1));
    txt.setAttribute("text-anchor", "middle");
    txt.setAttribute("fill", textCol);
    txt.setAttribute("font-size", isWide ? "8.5px" : "9.5px");
    txt.setAttribute("font-weight", "800");
    txt.setAttribute("font-family", "'IBM Plex Mono', monospace");
    txt.textContent = labelText;
    frontLayer.appendChild(txt);
  };

  if (n2 && (!n0 || n2.s !== n0.s || n2.fret !== n0.fret) && (!n1 || n2.s !== n1.s || n2.fret !== n1.fret)) {
    const { cx, cy } = getFretNoteCoords(n2.s, n2.fret);
    drawCornerStepBadge(cx, cy, "2", "#7e22ce", "#f3e8ff", "#ffffff", 11, -10);
  }

  if (n1 && (!n0 || n1.s !== n0.s || n1.fret !== n0.fret)) {
    const { cx, cy } = getFretNoteCoords(n1.s, n1.fret);
    drawCornerStepBadge(cx, cy, "1", "#0284c7", "#bae6fd", "#ffffff", 11, -10);
  }

  if (n0) {
    const { cx, cy, scale } = getFretNoteCoords(n0.s, n0.fret);
    const fColor = FINGER_COLORS[n0.finger] || "#facc15";

    let ringR = 20 * (scale || 1);
    if (isRhythmPlaying) {
      const timeUntil = n0.t - nowRel;
      const ratio = Math.max(0, Math.min(1, timeUntil / 1.5));
      ringR = (12 + ratio * 22) * (scale || 1);
    } else {
      const ringEl = $("rhythmApproachRing");
      if (ringEl) {
        ringEl.setAttribute("cx", cx.toFixed(1));
        ringEl.setAttribute("cy", cy.toFixed(1));
        ringEl.setAttribute("rx", ringR.toFixed(1));
        ringEl.setAttribute("ry", (ringR * ryScale).toFixed(1));
        ringEl.setAttribute("stroke", fColor);
        ringEl.style.display = "block";
      }
    }

    // 4 Cardinal Reticle Ticks foreshortened to match 3D ellipse ring
    [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].forEach(ang => {
      const rIn = ringR + 1;
      const rOut = ringR + 5.5;
      const tick = document.createElementNS(ns, "line");
      tick.setAttribute("x1", (cx + Math.cos(ang) * rIn).toFixed(1));
      tick.setAttribute("y1", (cy + Math.sin(ang) * rIn * ryScale).toFixed(1));
      tick.setAttribute("x2", (cx + Math.cos(ang) * rOut).toFixed(1));
      tick.setAttribute("y2", (cy + Math.sin(ang) * rOut * ryScale).toFixed(1));
      tick.setAttribute("stroke", "#facc15");
      tick.setAttribute("stroke-width", "2");
      tick.setAttribute("stroke-linecap", "round");
      frontLayer.appendChild(tick);
    });

    if (repeatCount > 1) {
      drawCornerStepBadge(cx, cy, `×${repeatCount}`, "#18181b", "#facc15", "#fde047", -12, -11);
    }
  }

  // 5. Render On-Fretboard Burst Particles & Floating Judgement Popups (PERFECT!, GREAT!, COMBO)
  for (let i = rhythmParticles.length - 1; i >= 0; i--) {
    const p = rhythmParticles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.055;
    if (p.life <= 0) {
      rhythmParticles.splice(i, 1);
      continue;
    }
    const dot = document.createElementNS(ns, "circle");
    dot.setAttribute("cx", p.x.toFixed(1));
    dot.setAttribute("cy", p.y.toFixed(1));
    dot.setAttribute("r", (3.6 * p.life).toFixed(1));
    dot.setAttribute("fill", p.color);
    dot.setAttribute("fill-opacity", p.life.toFixed(2));
    frontLayer.appendChild(dot);
  }

  for (let i = rhythmPopups.length - 1; i >= 0; i--) {
    const pop = rhythmPopups[i];
    pop.y += pop.vy;
    pop.life -= 0.035;
    if (pop.life <= 0) {
      rhythmPopups.splice(i, 1);
      continue;
    }
    const gPop = document.createElementNS(ns, "g");
    gPop.setAttribute("opacity", Math.min(1, pop.life * 1.4).toFixed(2));

    const mainTxt = document.createElementNS(ns, "text");
    mainTxt.setAttribute("x", pop.x.toFixed(1));
    mainTxt.setAttribute("y", pop.y.toFixed(1));
    mainTxt.setAttribute("text-anchor", "middle");
    mainTxt.setAttribute("fill", pop.color);
    mainTxt.setAttribute("stroke", "#090c10");
    mainTxt.setAttribute("stroke-width", "3");
    mainTxt.setAttribute("paint-order", "stroke");
    mainTxt.setAttribute("font-size", "14px");
    mainTxt.setAttribute("font-weight", "900");
    mainTxt.setAttribute("font-family", "'Oswald', sans-serif");
    mainTxt.textContent = pop.label;
    gPop.appendChild(mainTxt);

    if (pop.sub) {
      const subTxt = document.createElementNS(ns, "text");
      subTxt.setAttribute("x", pop.x.toFixed(1));
      subTxt.setAttribute("y", (pop.y + 12).toFixed(1));
      subTxt.setAttribute("text-anchor", "middle");
      subTxt.setAttribute("fill", "#f8fafc");
      subTxt.setAttribute("stroke", "#090c10");
      subTxt.setAttribute("stroke-width", "2.5");
      subTxt.setAttribute("paint-order", "stroke");
      subTxt.setAttribute("font-size", "9.5px");
      subTxt.setAttribute("font-weight", "700");
      subTxt.setAttribute("font-family", "'IBM Plex Mono', monospace");
      subTxt.textContent = pop.sub;
      gPop.appendChild(subTxt);
    }
    frontLayer.appendChild(gPop);
  }

  // 6. On-Fretboard Count-In Glass Banner when nowRel < 0
  if (isRhythmPlaying && nowRel < 0) {
    const beatsLeft = Math.ceil(Math.abs(nowRel) / pulseSec);
    const bannerW = 360, bannerH = 44;
    const bx = W / 2 - bannerW / 2, by = 6;

    const glass = document.createElementNS(ns, "rect");
    glass.setAttribute("x", bx);
    glass.setAttribute("y", by);
    glass.setAttribute("width", bannerW);
    glass.setAttribute("height", bannerH);
    glass.setAttribute("rx", "10");
    glass.setAttribute("fill", "rgba(9, 13, 22, 0.92)");
    glass.setAttribute("stroke", "#facc15");
    glass.setAttribute("stroke-width", "1.6");
    frontLayer.appendChild(glass);

    const countTxt = document.createElementNS(ns, "text");
    countTxt.setAttribute("x", W / 2);
    countTxt.setAttribute("y", by + 20);
    countTxt.setAttribute("text-anchor", "middle");
    countTxt.setAttribute("fill", "#facc15");
    countTxt.setAttribute("font-size", "15px");
    countTxt.setAttribute("font-weight", "800");
    countTxt.setAttribute("font-family", "'Oswald', sans-serif");
    countTxt.textContent = `[${meter.num}/${meter.den}] ${t("rhythmCountIn")} ${beatsLeft}`;
    frontLayer.appendChild(countTxt);

    if (n0) {
      const fName = t("finger_" + n0.finger);
      const hintTxt = document.createElementNS(ns, "text");
      hintTxt.setAttribute("x", W / 2);
      hintTxt.setAttribute("y", by + 36);
      hintTxt.setAttribute("text-anchor", "middle");
      hintTxt.setAttribute("fill", "#38bdf8");
      hintTxt.setAttribute("font-size", "10.5px");
      hintTxt.setAttribute("font-weight", "700");
      hintTxt.setAttribute("font-family", "'Inter', sans-serif");
      hintTxt.textContent = `START: ${n0.s + 1}st String · ${n0.fret}F (${NOTE[n0.pc]}) — ${FINGER_BADGES[n0.finger]} ${fName}`;
      frontLayer.appendChild(hintTxt);
    }
  }
}

function finishRhythmGame() {
  isRhythmPlaying = false;
  if (rhythmRaf) {
    cancelAnimationFrame(rhythmRaf);
    rhythmRaf = null;
  }
  rhythmCurrentTarget = null;
  rhythmNextTarget = null;
  setActiveFingerPill(null);
  const ring = $("rhythmApproachRing");
  if (ring) ring.style.display = "none";
  refreshDynamic();
  updateFretboardLit();
  drawRhythmHighway(0);

  const total = rhythmChart.length || 1;
  const weighted = rhythmCounts.perfect * 1.0 + rhythmCounts.great * 0.8 + rhythmCounts.good * 0.5;
  const accPct = Math.round((weighted / total) * 100);

  let rank = "C";
  let rankClass = "rank-c";
  if (accPct >= 92) { rank = "S"; rankClass = "rank-s"; }
  else if (accPct >= 82) { rank = "A"; rankClass = "rank-a"; }
  else if (accPct >= 70) { rank = "B"; rankClass = "rank-b"; }

  const avgOffset = rhythmOffsets.length > 0
    ? Math.round(rhythmOffsets.reduce((a, b) => a + b, 0) / rhythmOffsets.length)
    : 0;
  const avgStr = avgOffset > 0 ? `+${avgOffset}ms (${t("rhythmLate")})` : `${avgOffset}ms (${avgOffset < -5 ? t("rhythmEarly") : "OK"})`;

  // Weak-spot analysis (missed frets/fingers)
  const missedNotes = rhythmChart.filter(n => n.status === "miss");
  let weakSpotTxt = "";
  if (missedNotes.length > 0) {
    const sample = missedNotes[0];
    weakSpotTxt = ` · Weak: ${sample.s + 1}st ${sample.fret}F (${FINGER_BADGES[sample.finger]} ${t("fingerShort_" + sample.finger)})`;
  }

  const badge = $("rhythmRankBadge");
  if (badge) {
    badge.textContent = rank;
    badge.className = `rhythm-rank-badge ${rankClass}`;
  }
  if ($("resRhythmAcc")) $("resRhythmAcc").textContent = `${accPct}%`;
  if ($("resRhythmCombo")) $("resRhythmCombo").textContent = rhythmMaxCombo;
  if ($("resRhythmOffset")) $("resRhythmOffset").textContent = avgStr;
  if ($("resRhythmBreakdown")) {
    $("resRhythmBreakdown").textContent = `${rhythmCounts.perfect} / ${rhythmCounts.great} / ${rhythmCounts.good} / ${rhythmCounts.miss}`;
  }
  if ($("resRhythmWeakTxt")) {
    if (missedNotes.length > 0) {
      const sample = missedNotes[0];
      $("resRhythmWeakTxt").textContent = `${sample.s + 1}st String · ${sample.fret}F (${NOTE[sample.pc]}) — ${FINGER_BADGES[sample.finger]} ${t("finger_" + sample.finger)}`;
    } else {
      $("resRhythmWeakTxt").textContent = t("rhythmWeakNone");
    }
  }
  if ($("rhythmResultBox")) {
    $("rhythmResultBox").style.display = "flex";
  }
  if (typeof onRoutineEvent === "function") {
    onRoutineEvent("rhythm_finished", { accPct, drill: rhythmDrillId, scaleId, bpm: rhythmBpm });
  }
  if (window.StudioFeatures && window.StudioFeatures.stats) {
    const st = window.StudioFeatures.stats;
    rhythmChart.forEach(n => {
      st.recordAttempt({ s: n.s, fret: n.fret, finger: n.finger, ok: n.status !== "miss" });
    });
    if (accPct >= 70) {
      st.recordBpmClear({ kind: "rhythm", label: `${rhythmDrillId} (${rhythmBoxId})`, bpm: rhythmBpm, acc: accPct });
    }
    st.recordSolved();
    if (activeDrawerTab === "stats") st.renderDashboard();
  }
}

function bindEvents() {
  document.querySelectorAll(".neck-theme-btn[data-wood], .stage-wood-btn[data-wood]").forEach(btn => {
    btn.onclick = () => setNeckWood(btn.getAttribute("data-wood"));
  });
  document.querySelectorAll(".stage-body-btn[data-gbody], .guitar-body-btn[data-gbody]").forEach(btn => {
    btn.onclick = () => setGuitarBody(btn.getAttribute("data-gbody"));
  });
  document.querySelectorAll(".hc-pos-chip[data-pbox]").forEach(btn => {
    btn.onclick = () => setPracticeBox(btn.getAttribute("data-pbox"));
  });
  if ($("btnAutoDemo")) {
    $("btnAutoDemo").onclick = toggleAutoDemo;
  }
  if ($("btnHandOpacity")) {
    $("btnHandOpacity").onclick = cycleHandOpacity;
  }
  if ($("handOpacitySlider")) {
    $("handOpacitySlider").oninput = e => {
      setHandOpacity(parseInt(e.target.value, 10) / 100);
    };
  }
  if ($("btnToggleCoachHud")) {
    $("btnToggleCoachHud").onclick = () => {
      coachHudMode = coachHudMode === "compact" ? "detailed" : (coachHudMode === "detailed" ? "off" : "compact");
      showDetailedCoachHud = (coachHudMode === "detailed");
      if (fb3dEngine) fb3dEngine.hudMode = coachHudMode;
      syncHarmonyConsoleUI();
      drawFB();
    };
  }
  if ($("btnToggleRoutine")) {
    $("btnToggleRoutine").onclick = () => toggleRoutineArena();
  }
  if ($("btnCloseRoutine")) {
    $("btnCloseRoutine").onclick = () => toggleRoutineArena(false);
  }
  if ($("routineCourseSel")) {
    $("routineCourseSel").onchange = e => {
      activeRoutineCourseId = e.target.value;
      activeRoutineStageIdx = null;
      stopRoutineTimer();
      routineSessionElapsedSec = 0;
      renderRoutineArena();
    };
  }
  if ($("btnRoutineReset")) {
    $("btnRoutineReset").onclick = () => {
      if (routineProgress[activeRoutineCourseId]) {
        delete routineProgress[activeRoutineCourseId];
        saveRoutineProgress();
      }
      activeRoutineStageIdx = null;
      routineStageSolves = 0;
      stopRoutineTimer();
      routineSessionElapsedSec = 0;
      renderRoutineArena();
    };
  }
  if ($("btnStopJamInline")) {
    $("btnStopJamInline").onclick = () => stopJamTrack();
  }
  if ($("lickStyleSel")) {
    $("lickStyleSel").onchange = e => {
      if (isAutoDemoPlaying) stopAutoDemo();
      if (isLickChallengeActive) stopLickChallenge();
      activeLickStyle = e.target.value;
      lickPreviewStepIdx = 0;
      rebuildLickSelectors();
      syncHarmonyConsoleUI();
      drawFB();
    };
  }
  if ($("lickSel")) {
    $("lickSel").onchange = e => {
      if (isAutoDemoPlaying) stopAutoDemo();
      if (isLickChallengeActive) stopLickChallenge();
      activeLickId = e.target.value;
      lickPreviewStepIdx = 0;
      const lk = getActiveLick();
      if (lk && lk.defaultBpm) {
        lickBpm = lk.defaultBpm;
      }
      rebuildLickSelectors();
      syncHarmonyConsoleUI();
      drawFB();
    };
  }
  if ($("lickTempoSel")) {
    $("lickTempoSel").onchange = e => {
      lickBpm = parseInt(e.target.value, 10) || 84;
    };
  }
  if ($("btnLickChallenge")) {
    $("btnLickChallenge").onclick = () => {
      if (isLickChallengeActive) stopLickChallenge();
      else startLickChallenge();
    };
  }
  syncHarmonyConsoleUI();
  rebuildVoicingQuickChips();
  document.querySelectorAll(".v3d-preset-btn").forEach(btn => {
    btn.onclick = () => setFbViewMode(btn.getAttribute("data-view3d"));
  });
  if ($("btnResetCam3d")) {
    $("btnResetCam3d").onclick = () => setFbViewMode("studio");
  }
  if ($("btnZoomOut")) {
    $("btnZoomOut").onclick = () => setFbZoom(Math.round((fbZoom - 0.15) * 20) / 20);
  }
  if ($("btnZoomIn")) {
    $("btnZoomIn").onclick = () => setFbZoom(Math.round((fbZoom + 0.15) * 20) / 20);
  }
  if ($("fbZoomSlider")) {
    $("fbZoomSlider").oninput = e => setFbZoom(parseInt(e.target.value, 10) / 100);
  }
  if ($("startBtn")) $("startBtn").onclick = () => running ? stop() : start();
  if ($("keySel")) {
    $("keySel").onchange = e => {
      if (isAutoDemoPlaying) stopAutoDemo();
      selectedTheoryPc = null;
      rootPc = parseInt(e.target.value, 10);
      rebuildVoicingSel();
      if (guideMode === "lick") {
        lickPreviewStepIdx = 0;
        if (isLickChallengeActive) lickChallengeStepIdx = 0;
        renderLickTracker();
      }
      drawFB();
      renderCircleOfFifths();
      if (voicingMode) updateVoicingGuide();
      if (quizMode) newQuiz();
      if (isJamPlaying) {
        stopJamTrack();
        startJamTrack();
      }
    };
  }
  if ($("scaleSel")) {
    $("scaleSel").onchange = e => {
      if (isAutoDemoPlaying) stopAutoDemo();
      selectedTheoryPc = null;
      scaleId = e.target.value;
      drawFB();
      if (quizMode) newQuiz();
    };
  }
  if ($("instrSel")) {
    $("instrSel").onchange = e => {
      setInstrument(e.target.value);
    };
  }

  if ($("tuningSel")) {
    $("tuningSel").onchange = e => {
      currentTuningId = e.target.value;
      const tDict = getTuningsForInstrument();
      if (tDict[currentTuningId]) {
        baseStrings = [...tDict[currentTuningId]];
        applyEffectiveStrings();
        for (let s = 0; s < baseStrings.length; s++) {
          if ($("strSel_" + s)) $("strSel_" + s).value = baseStrings[s];
        }
        rebuildTunerUI();
        drawFB();
      }
    };
  }

  if ($("capoSel")) {
    $("capoSel").onchange = e => {
      capoFret = Math.max(0, Math.min(12, parseInt(e.target.value, 10) || 0));
      applyEffectiveStrings();
      rebuildTunerUI();
      drawFB();
    };
  }

  if ($("tuningModeSel")) {
    $("tuningModeSel").onchange = e => {
      tuningMode = e.target.value;
      if ($("tuningPresetField")) $("tuningPresetField").style.display = (tuningMode === "preset") ? "block" : "none";
      if ($("tuningCustomField")) $("tuningCustomField").style.display = (tuningMode === "custom") ? "block" : "none";
      const tDict = getTuningsForInstrument();
      if (tuningMode === "preset") {
        if (tDict[currentTuningId]) baseStrings = [...tDict[currentTuningId]];
      } else {
        for (let s = 0; s < baseStrings.length; s++) {
          if ($("strSel_" + s)) baseStrings[s] = parseInt($("strSel_" + s).value, 10);
        }
      }
      applyEffectiveStrings();
      rebuildTunerUI();
      drawFB();
    };
  }

  if ($("btnRecordToggle")) {
    $("btnRecordToggle").onclick = () => {
      if (isRecording) stopRecording();
      else startRecording();
    };
  }

  if ($("btnDownloadWav")) {
    $("btnDownloadWav").onclick = () => {
      if (!recordedAudioBlob) return;
      const a = document.createElement("a");
      a.href = recordedAudioUrl;
      a.download = `Recording_${currentInstrument}_${new Date().toISOString().replace(/[:.]/g, "-")}.wav`;
      a.click();
    };
  }

  if ($("btnSyncReplay")) {
    $("btnSyncReplay").onclick = () => {
      startSyncReplay();
    };
  }

  if ($("voicingSel")) {
    $("voicingSel").onchange = e => {
      if (isAutoDemoPlaying) stopAutoDemo();
      selectedTheoryPc = null;
      const val = e.target.value;
      if (val === "all") {
        voicingMode = false;
        currentVoicing = null;
      } else {
        currentVoicingIdx = parseInt(val, 10);
        if (currentVoicingsList[currentVoicingIdx]) {
          currentVoicing = currentVoicingsList[currentVoicingIdx];
          voicingMode = true;
        }
      }
      rebuildVoicingQuickChips();
      drawFB();
    };
  }

  if ($("sens")) {
    $("sens").oninput = e => {
      sensitivity = parseFloat(e.target.value);
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({ type: "set_sensitivity", value: sensitivity }));
        } catch (err) { }
      }
    };
  }
  if ($("stab")) {
    $("stab").oninput = e => {
      stabNeeded = parseInt(e.target.value, 10);
      if ($("stabVal")) $("stabVal").textContent = stabNeeded;
    };
  }
  if ($("refPitch")) {
    $("refPitch").oninput = e => {
      refPitch = parseInt(e.target.value, 10);
      if ($("refPitchVal")) $("refPitchVal").textContent = refPitch;
      sendRefPitch();
    };
  }
  if ($("chordTypeSel")) {
    $("chordTypeSel").onchange = e => {
      if (isAutoDemoPlaying) stopAutoDemo();
      selectedTheoryPc = null;
      chordTypeVal = e.target.value;
      rebuildVoicingSel();
      if (voicingMode) updateVoicingGuide();
      drawFB();
      if (quizMode) newQuiz();
    };
  }

  if ($("btnScanStart")) $("btnScanStart").onclick = startScan;
  if ($("btnScanStop")) $("btnScanStop").onclick = stopScan;

  if ($("btnCircleOfFifths")) {
    $("btnCircleOfFifths").onclick = () => {
      renderCircleOfFifths();
      if ($("circleModal")) $("circleModal").style.display = "flex";
    };
  }
  if ($("btnCloseCircle")) {
    $("btnCloseCircle").onclick = () => {
      if ($("circleModal")) $("circleModal").style.display = "none";
    };
  }
  if ($("circleSvg")) {
    $("circleSvg").onclick = e => {
      const sector = e.target.closest(".circle-sector");
      if (sector) {
        const pcVal = parseInt(sector.getAttribute("data-pc"), 10);
        const clickedMinor = sector.getAttribute("data-minor") === "1";
        if (!isNaN(pcVal)) {
          rootPc = pcVal;
          if ($("keySel")) $("keySel").value = pcVal;
          if (guideMode === "lick" && currentInstrument !== "bass") {
    if (isLickChallengeActive) stopLickChallenge();
    const lSteps = getResolvedLickSteps();
    if (lSteps.length === 0) return;

    isAutoDemoPlaying = true;
    lickPreviewStepIdx = 0;
    syncHarmonyConsoleUI();

    const msPerBeat = 60000 / Math.max(50, lickBpm || 84);
    let elapsedMs = 0;
    lSteps.forEach((st, idx) => {
      const tid = setTimeout(() => {
        if (!isAutoDemoPlaying) return;
        playMidiNote(st.midi);
        lickPreviewStepIdx = idx;
        hoveredFretNote = { s: st.s, fret: st.fret, finger: st.finger, pc: st.pc, midi: st.midi };
        litPcs = [st.pc];
        if ($("bigNote")) $("bigNote").textContent = NOTE[st.pc];
        if ($("degTxt")) $("degTxt").textContent = t("degPrefix") + (DEG[pc(st.midi - rootPc)] || "");
        if ($("hz")) $("hz").textContent = `${Math.round(midiToFreq(st.midi))}Hz`;
        updateHudArcGauge(0, false);
        const v = $("verdict");
        if (v) { v.textContent = t("verdictInScale"); v.className = "verdict ok"; }
        renderLickTracker(idx);
        updateFretboardLit();
      }, elapsedMs);
      autoDemoTimers.push(tid);
      elapsedMs += Math.round((st.beats || 0.5) * msPerBeat);
    });

    const endTid = setTimeout(() => {
      stopAutoDemo();
      renderLickTracker(-1);
    }, elapsedMs + 420);
    autoDemoTimers.push(endTid);
    return;
  }

  if (guideMode === "chord") {
    if (typeof onRoutineEvent === "function") onRoutineEvent("chord_demo", { chordTypeVal, currentVoicingIdx });
            if (clickedMinor && (chordTypeVal === "major" || chordTypeVal === "maj7")) {
              chordTypeVal = (chordTypeVal === "maj7") ? "min7" : "minor";
              if ($("chordTypeSel")) $("chordTypeSel").value = chordTypeVal;
            } else if (!clickedMinor && (chordTypeVal === "minor" || chordTypeVal === "min7")) {
              chordTypeVal = (chordTypeVal === "min7") ? "maj7" : "major";
              if ($("chordTypeSel")) $("chordTypeSel").value = chordTypeVal;
            }
          } else {
            if (clickedMinor && (scaleId === "major" || scaleId === "major_pent")) {
              scaleId = (scaleId === "major_pent") ? "minor_pent" : "natural_minor";
              if ($("scaleSel")) $("scaleSel").value = scaleId;
            } else if (!clickedMinor && (scaleId === "natural_minor" || scaleId === "minor_pent")) {
              scaleId = (scaleId === "minor_pent") ? "major_pent" : "major";
              if ($("scaleSel")) $("scaleSel").value = scaleId;
            }
          }
          rebuildVoicingSel();
          drawFB();
          renderCircleOfFifths();
          if (voicingMode) updateVoicingGuide();
          if (quizMode) newQuiz();
        }
      }
    };
  }

  if ($("btnJam")) $("btnJam").onclick = () => isJamPlaying ? stopJamTrack() : startJamTrack();
  if ($("jamProgSel")) {
    $("jamProgSel").onchange = e => {
      jamProgressionKey = e.target.value;
      if (isJamPlaying) {
        stopJamTrack();
        startJamTrack();
      } else if ($("jamBarCounter")) {
        const prog = JAM_PROGRESSIONS[jamProgressionKey] || JAM_PROGRESSIONS.pop;
        $("jamBarCounter").textContent = `${t("lblBar")} 1/${prog.length}`;
      }
    };
  }
  if ($("jamBpm")) {
    $("jamBpm").oninput = e => {
      jamBpm = parseInt(e.target.value, 10);
      if ($("jamBpmVal")) $("jamBpmVal").textContent = jamBpm;
    };
  }

  if ($("btnMetro")) $("btnMetro").onclick = () => isMetroPlaying ? stopMetronome() : startMetronome();
  if ($("metroBpm")) {
    $("metroBpm").oninput = e => {
      metroBpm = parseInt(e.target.value, 10);
      if ($("metroBpmVal")) $("metroBpmVal").textContent = metroBpm;
    };
  }
  if ($("metroAutoSpeed")) {
    isAutoSpeedUp = $("metroAutoSpeed").checked;
    $("metroAutoSpeed").onchange = e => {
      isAutoSpeedUp = e.target.checked;
    };
  }

  if ($("monitorToggle")) {
    $("monitorToggle").onchange = e => {
      isMonitoringEnabled = e.target.checked;
      updateMonitoring();
    };
  }
  if ($("monitorVol")) {
    $("monitorVol").oninput = e => {
      monitorVolume = parseFloat(e.target.value);
      if ($("monitorVolVal")) {
        $("monitorVolVal").textContent = Math.round(monitorVolume * 100) + "%";
      }
      updateMonitoring();
    };
  }

  if ($("outputDeviceSel")) {
    $("outputDeviceSel").onchange = e => {
      setAudioOutputDevice(e.target.value);
    };
  }

  if ($("deviceSel")) {
    $("deviceSel").onchange = async (e) => {
      const val = e.target.value;
      if (val.startsWith("asio_dev_") || val === "asio_ws") {
        const ok = await probeAsioBridgeSilent(650);
        if (!ok) {
          updateAsioStatusBadge("warn");
          openAsioSmartPopover();
          return;
        }
        updateAsioStatusBadge("ok");
        closeAsioSmartPopover();
        if (val.startsWith("asio_dev_")) {
          const devId = parseInt(val.replace("asio_dev_", ""), 10);
          currentAsioDeviceId = devId;
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "select_asio_device", device_id: devId }));
          } else if (running) {
            await connect(val);
          }
        } else if (running) {
          await connect(val);
        }
      } else {
        updateAsioStatusBadge("web");
        closeAsioSmartPopover();
        if (running) {
          await connect(val);
        }
      }
    };
  }

  guardVerifiedExternalLinks();

  if ($("asioStatusBadge")) {
    $("asioStatusBadge").onclick = () => toggleAsioSmartPopover();
  }
  if ($("vstAmpTopBtn")) {
    $("vstAmpTopBtn").onclick = () => toggleVstAmpPopover();
  }
  if ($("btnCloseVstPopover")) {
    $("btnCloseVstPopover").onclick = () => closeVstAmpPopover();
  }
  if ($("btnVstRescan")) {
    $("btnVstRescan").onclick = () => sendVstWsCommand({ type: "vst_rescan" });
  }
  document.querySelectorAll(".vst-mode-btn[data-vst-mode]").forEach(btn => {
    btn.addEventListener("click", () => {
      const m = btn.getAttribute("data-vst-mode");
      if (m === "webamp") {
        vstAmpState.mode = "webamp";
        if (ws && ws.readyState === WebSocket.OPEN) {
          sendVstWsCommand({ type: "vst_set_mode", mode: "off" });
        }
        try { ensureAudioCtx(); } catch (e) { }
        syncWebAmpRouting();
        renderVstAmpUI();
        return;
      }
      vstAmpState.mode = m;
      syncWebAmpRouting();
      renderVstAmpUI();
      sendVstWsCommand({ type: "vst_set_mode", mode: m });
    });
  });
  // Built-in Web Audio Amp controls
  document.querySelectorAll(".webamp-preset-btn[data-wamp-preset]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!window.StudioFeatures || !window.StudioFeatures.webAmp) return;
      window.StudioFeatures.webAmp.setPreset(btn.getAttribute("data-wamp-preset"));
      renderVstAmpUI();
    });
  });
  [["webAmpDrive", "drive", "webAmpDriveVal"], ["webAmpTone", "tone", "webAmpToneVal"], ["webAmpReverb", "reverb", "webAmpReverbVal"], ["webAmpLevel", "level", "webAmpLevelVal"]].forEach(([id, key, valId]) => {
    if ($(id)) {
      $(id).oninput = e => {
        if (!window.StudioFeatures || !window.StudioFeatures.webAmp) return;
        const v = parseInt(e.target.value, 10) || 0;
        window.StudioFeatures.webAmp.setParam(key, v);
        if ($(valId)) $(valId).textContent = `${v}%`;
      };
    }
  });
  if ($("btnWebAmpTest")) {
    $("btnWebAmpTest").onclick = () => {
      try { ensureAudioCtx(); } catch (e) { return; }
      if (window.StudioFeatures && window.StudioFeatures.webAmp) {
        window.StudioFeatures.webAmp.auditionRiff(audioCtx, rootPc);
      }
    };
  }
  // Stage Stats pill opens Drawer directly on Stats tab
  if ($("btnToggleStats")) {
    $("btnToggleStats").onclick = () => {
      switchDrawerTab("stats");
      const sd = $("sideDrawer");
      const bd = $("sideDrawerBackdrop");
      if (sd) sd.classList.add("open");
      if (bd) bd.classList.add("open");
    };
  }
  // Ear Training controls
  if ($("earLevelSel")) {
    $("earLevelSel").onchange = e => {
      if (window.StudioFeatures && window.StudioFeatures.ear) {
        window.StudioFeatures.ear.setLevel(e.target.value);
      }
    };
  }
  if ($("btnEarReplay")) {
    $("btnEarReplay").onclick = () => {
      if (window.StudioFeatures && window.StudioFeatures.ear) window.StudioFeatures.ear.playCall(false);
    };
  }
  if ($("btnEarSlow")) {
    $("btnEarSlow").onclick = () => {
      if (window.StudioFeatures && window.StudioFeatures.ear) window.StudioFeatures.ear.playCall(true);
    };
  }
  if ($("btnEarHint")) {
    $("btnEarHint").onclick = () => {
      if (window.StudioFeatures && window.StudioFeatures.ear) window.StudioFeatures.ear.revealHint();
    };
  }
  if ($("btnEarNext")) {
    $("btnEarNext").onclick = () => {
      if (window.StudioFeatures && window.StudioFeatures.ear) window.StudioFeatures.ear.newQuestion(true);
    };
  }
  document.querySelectorAll(".vst-snap-btn[data-snap-slot]").forEach(btn => {
    const slot = btn.getAttribute("data-snap-slot");
    btn.addEventListener("click", () => {
      sendVstWsCommand({ type: "vst_snapshot", action: "load", slot });
    });
    btn.addEventListener("contextmenu", e => {
      e.preventDefault();
      sendVstWsCommand({ type: "vst_snapshot", action: "save", slot });
    });
  });
  if ($("vstInChSel")) {
    $("vstInChSel").onchange = e => {
      sendVstWsCommand({ type: "vst_set_hw", input_channel: parseInt(e.target.value, 10) || 0 });
    };
  }
  if ($("vstBufferSel")) {
    $("vstBufferSel").onchange = e => {
      sendVstWsCommand({ type: "vst_set_hw", block_size: parseInt(e.target.value, 10) || 128 });
    };
  }
  if ($("vstRecSrcSel")) {
    $("vstRecSrcSel").onchange = e => {
      sendVstWsCommand({ type: "vst_set_hw", rec_source: e.target.value || "both" });
    };
  }
  if ($("btnCloseAsioPopover")) {
    $("btnCloseAsioPopover").onclick = () => closeAsioSmartPopover();
  }
  if ($("btnAsioUseWebMic")) {
    $("btnAsioUseWebMic").onclick = () => switchToBrowserMicAndStart(true);
  }
  if ($("btnAsioRescan")) {
    $("btnAsioRescan").onclick = async () => {
      const btn = $("btnAsioRescan");
      if (btn) btn.textContent = "스캔 중...";
      const ok = await probeAsioBridgeSilent(800);
      refreshAsioDiagnosticView(ok);
      if (ok) {
        updateAsioStatusBadge("ok");
        if (btn) {
          btn.textContent = "연결됨";
          setTimeout(() => {
            if ($("btnAsioRescan") && $("btnAsioRescan").textContent === t("asioDiagOk")) {
              $("btnAsioRescan").textContent = t("asioBtnRescan");
            }
          }, 1500);
        }
        if (running) {
          try { await connect($("deviceSel") ? $("deviceSel").value : "asio_ws"); } catch (e) { }
        }
      } else {
        updateAsioStatusBadge("warn");
        if (btn) btn.textContent = t("asioBtnRescan");
      }
    };
  }
  if ($("btnAsioInstallToggle")) {
    $("btnAsioInstallToggle").onclick = () => {
      const sec = $("asioInstallSection");
      const isCurrentlyShown = sec && sec.style.display !== "none";
      asioInstallExpanded = !isCurrentlyShown;
      refreshAsioDiagnosticView(asioBridgeAvailable);
      requestAnimationFrame(positionAsioSmartPopover);
    };
  }
  if ($("chkAsioAutoFallback")) {
    $("chkAsioAutoFallback").onchange = e => {
      try { localStorage.setItem("asioAutoFallback", e.target.checked ? "1" : "0"); } catch (err) { }
    };
  }
  if ($("btnTheoryCalloutToggle")) {
    $("btnTheoryCalloutToggle").onclick = () => {
      theoryCalloutEnabled = !theoryCalloutEnabled;
      try { localStorage.setItem("ehyo_theory_callout", theoryCalloutEnabled ? "1" : "0"); } catch (e) { }
      updateMusicTheoryCoach(true);
    };
  }
  if ($("btnTheoryDeepToggle")) {
    $("btnTheoryDeepToggle").onclick = () => {
      theoryDeepExpanded = !theoryDeepExpanded;
      try { localStorage.setItem("ehyo_theory_deep", theoryDeepExpanded ? "1" : "0"); } catch (e) { }
      updateMusicTheoryCoach(true);
    };
  }
  window.addEventListener("resize", () => {
    positionAsioSmartPopover();
    positionVstAmpPopover();
    if (typeof updateMusicTheoryCoach === "function") updateMusicTheoryCoach(true);
  });
  window.addEventListener("scroll", () => {
    positionAsioSmartPopover();
    positionVstAmpPopover();
  }, true);
  window.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (asioPopoverOpen) closeAsioSmartPopover();
      if (vstPopoverOpen) closeVstAmpPopover();
    }
  });
  document.addEventListener("click", e => {
    if (vstPopoverOpen) {
      const pop = $("vstAmpPopover");
      const btn = $("vstAmpTopBtn");
      if (pop && !pop.contains(e.target) && btn && !btn.contains(e.target)) {
        closeVstAmpPopover();
      }
    }
  });

  if ($("fb")) {
    const fbEl = $("fb");
    fbEl.onpointerdown = e => {
      const wantPan = e.shiftKey || e.button === 1 || e.button === 2;
      if (e.button === 1) e.preventDefault();
      if (!wantPan && e.button !== 0 && e.pointerType === "mouse") return;
      wasDragged3d = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      if (wantPan) {
        isPanningCam = true;
        dragStartPanX = fbPanX;
        dragStartPanY = fbPanY;
        fbEl.classList.add("panning");
      } else {
        isDragging3dCam = true;
        dragStartTilt = fbTiltDeg;
        dragStartYaw = fbYawDeg;
        fbEl.classList.add("dragging");
      }
    };
    window.addEventListener("pointermove", e => {
      if (!isDragging3dCam && !isPanningCam) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 4) {
        wasDragged3d = true;
        if (isPanningCam) {
          const rect = fbEl.getBoundingClientRect();
          const scaleX = rect.width > 0 ? 1060 / rect.width : 1;
          const scaleY = rect.height > 0 ? 430 / rect.height : 1;
          fbPanX = Math.max(-340, Math.min(340, dragStartPanX + dx * scaleX));
          fbPanY = Math.max(-190, Math.min(190, dragStartPanY + dy * scaleY));
          drawFB();
        } else if (isDragging3dCam) {
          fbYawDeg = Math.max(FB_YAW_MIN, Math.min(FB_YAW_MAX, dragStartYaw + dx * 0.24));
          fbTiltDeg = Math.max(FB_TILT_MIN, Math.min(FB_TILT_MAX, dragStartTilt + dy * 0.26));
          fbViewMode = (Math.abs(fbTiltDeg) <= 1.5 && Math.abs(fbYawDeg) <= 1.5) ? "2d" : "custom";
          drawFB();
        }
      }
    });
    const endCamDrag = () => {
      if (!isDragging3dCam && !isPanningCam) return;
      isDragging3dCam = false;
      isPanningCam = false;
      fbEl.classList.remove("dragging", "panning");
      if (wasDragged3d) {
        setTimeout(() => { wasDragged3d = false; }, 60);
      }
    };
    window.addEventListener("pointerup", endCamDrag);
    window.addEventListener("pointercancel", () => {
      isDragging3dCam = false;
      isPanningCam = false;
      wasDragged3d = false;
      fbEl.classList.remove("dragging", "panning");
    });
    fbEl.addEventListener("contextmenu", e => e.preventDefault());
    fbEl.addEventListener("wheel", e => {
      e.preventDefault();
      const rect = fbEl.getBoundingClientRect();
      let svgX = null, svgY = null;
      if (rect.width > 0 && rect.height > 0) {
        const scale = Math.min(rect.width / 1060, rect.height / 430) || 1;
        const padX = (rect.width - 1060 * scale) * 0.5;
        const padY = (rect.height - 430 * scale) * 0.5;
        svgX = (e.clientX - rect.left - padX) / scale;
        svgY = (e.clientY - rect.top - padY) / scale;
      }
      const nextZ = Math.round((e.deltaY < 0 ? fbZoom * 1.10 : fbZoom * 0.91) * 100) / 100;
      setFbZoom(nextZ, svgX, svgY);
    }, { passive: false });

    $("fb").onclick = e => {
      if (wasDragged3d) {
        wasDragged3d = false;
        return;
      }
      const dot = e.target.closest(".note-dot");
      if (dot) {
        const midi = parseInt(dot.getAttribute("data-midi"), 10);
        if (appMode === "ear" && window.StudioFeatures && window.StudioFeatures.ear) {
          window.StudioFeatures.ear.onCandidateMidi(midi, true);
          playMidiNote(midi);
          return;
        }
        playMidiNote(midi);
        if (isRhythmPlaying) {
          checkRhythmHit([{ f: midiToFreq(midi), midi }], midiToFreq(midi), midi, 0);
        }
        if (isLickChallengeActive) {
          checkLickChallengeHit(midi, 0);
        }
      }
    };
    $("fb").onmousemove = e => {
      if (isDragging3dCam || isPanningCam) return;
      const dot = e.target.closest(".note-dot");
      if (dot) {
        const s = parseInt(dot.getAttribute("data-str"), 10);
        const fret = parseInt(dot.getAttribute("data-fret"), 10);
        const finger = parseInt(dot.getAttribute("data-finger"), 10);
        const notePc = parseInt(dot.getAttribute("data-pc"), 10);
        if (!hoveredFretNote || hoveredFretNote.s !== s || hoveredFretNote.fret !== fret) {
          selectedTheoryPc = null;
          hoveredFretNote = { s, fret, finger, pc: notePc };
          if (!isRhythmPlaying) {
            renderFretboardHandOverlay(0);
            updateMusicTheoryCoach();
          }
        }
      } else if (hoveredFretNote !== null) {
        hoveredFretNote = null;
        if (!isRhythmPlaying) {
          renderFretboardHandOverlay(0);
          updateMusicTheoryCoach();
        }
      }
    };
    $("fb").onmouseleave = () => {
      if (hoveredFretNote !== null) {
        hoveredFretNote = null;
        if (!isRhythmPlaying) {
          renderFretboardHandOverlay(0);
          updateMusicTheoryCoach();
        }
      }
    };
  }

  // Rhythm Game Controls
  if ($("btnRhythmToggle")) {
    $("btnRhythmToggle").onclick = () => {
      if (isRhythmPlaying) stopRhythmGame();
      else startRhythmGame();
    };
  }
  if ($("btnRhythmRetry")) {
    $("btnRhythmRetry").onclick = () => {
      startRhythmGame();
    };
  }
  if ($("rhythmBoxSel")) {
    $("rhythmBoxSel").onchange = e => {
      rhythmBoxId = e.target.value;
      drawFB();
    };
  }
  if ($("rhythmDrillSel")) {
    $("rhythmDrillSel").onchange = e => {
      rhythmDrillId = e.target.value;
      if (!isRhythmPlaying) drawFB();
    };
  }
  if ($("rhythmMeterSel")) {
    $("rhythmMeterSel").onchange = e => {
      rhythmMeterId = e.target.value;
      // For /8 meters (6/8, 12/8, 7/8), default subdivision to eighth notes so 1 note per pulse aligns naturally
      if (["6_8", "12_8", "7_8"].includes(rhythmMeterId) && rhythmSubdivId === "quarter") {
        rhythmSubdivId = "eighth";
        if ($("rhythmSubdivSel")) $("rhythmSubdivSel").value = "eighth";
      } else if (["4_4", "3_4", "2_4", "5_4"].includes(rhythmMeterId) && rhythmSubdivId === "eighth") {
        rhythmSubdivId = "quarter";
        if ($("rhythmSubdivSel")) $("rhythmSubdivSel").value = "quarter";
      }
      if (!isRhythmPlaying) updateFretboardLit();
    };
  }
  if ($("rhythmSubdivSel")) {
    $("rhythmSubdivSel").onchange = e => {
      rhythmSubdivId = e.target.value;
      if (!isRhythmPlaying) updateFretboardLit();
    };
  }
  if ($("rhythmBpm")) {
    $("rhythmBpm").oninput = e => {
      rhythmBpm = parseInt(e.target.value, 10);
      if ($("rhythmBpmVal")) $("rhythmBpmVal").textContent = rhythmBpm;
      if (!isRhythmPlaying) updateFretboardLit();
    };
  }
  if ($("rhythmLenSel")) {
    $("rhythmLenSel").onchange = e => {
      rhythmNoteCount = parseInt(e.target.value, 10);
      if (!isRhythmPlaying) updateFretboardLit();
    };
  }
  if ($("rhythmLatency")) {
    $("rhythmLatency").oninput = e => {
      rhythmLatencyMs = parseInt(e.target.value, 10);
      if ($("rhythmLatVal")) $("rhythmLatVal").textContent = rhythmLatencyMs;
    };
  }
}

function rebuildCustomTuningUI() {
  const bar = $("customStringsBar");
  if (!bar) return;
  bar.innerHTML = "";
  const numStrings = strings.length;
  const minMidi = (currentInstrument === "bass") ? 23 : 36;
  const maxMidi = (currentInstrument === "bass") ? 55 : 72;

  for (let s = 0; s < numStrings; s++) {
    const wrap = document.createElement("div");
    wrap.style.display = "flex";
    wrap.style.flexDirection = "column";
    wrap.style.alignItems = "center";
    wrap.style.gap = "2px";

    const lbl = document.createElement("small");
    lbl.style.fontSize = "10px";
    lbl.style.color = "var(--sub)";
    lbl.textContent = `${s + 1}st`;

    const sel = document.createElement("select");
    sel.id = "strSel_" + s;
    sel.className = "select-styled";
    for (let m = minMidi; m <= maxMidi; m++) {
      const o = document.createElement("option");
      o.value = m;
      const octave = Math.floor(m / 12) - 1;
      o.textContent = `${NOTE[pc(m)]}${octave}`;
      sel.appendChild(o);
    }
    sel.value = baseStrings[s];
    sel.onchange = () => {
      baseStrings[s] = parseInt(sel.value, 10);
      applyEffectiveStrings();
      rebuildTunerUI();
      drawFB();
    };
    wrap.appendChild(lbl);
    wrap.appendChild(sel);
    bar.appendChild(wrap);
  }
}

async function initDeviceSel() {
  const chk = $("chkAsioAutoFallback");
  let autoFallbackPref = false;
  try {
    autoFallbackPref = localStorage.getItem("asioAutoFallback") === "1";
  } catch (e) { }
  if (chk) chk.checked = autoFallbackPref;

  await rebuildDeviceDropdown();
  const isRemoteWeb = window.location.protocol === "https:";
  if ((autoFallbackPref || isRemoteWeb) && $("deviceSel")) {
    $("deviceSel").value = "mic_default";
    updateAsioStatusBadge("web");
  }

  const ok = await probeAsioBridgeSilent(550);
  if (ok) {
    updateAsioStatusBadge("ok");
    ensureVstControlSocket(true);
  } else if (!(autoFallbackPref || isRemoteWeb)) {
    updateAsioStatusBadge("warn");
  }
  renderVstAmpUI();
}

// ---------- Init ----------
initLang();
applyStaticI18n();
buildKeySel();
rebuildScaleSel();
rebuildChordTypeSel();
rebuildJamProgSel();
rebuildLickSelectors();
renderRoutineArena();
rebuildTuningSel();
rebuildCustomTuningUI();
rebuildTunerUI();
rebuildVoicingSel();
initSlideToggles();
initAccordions();
bindEvents();
syncGuitarBodyUI();
syncHandOpacityUI();
initWebGL3DEngine();
if (window.StudioFeatures) {
  window.StudioFeatures.stats.init({
    t: (k) => t(k),
    get numStrings() { return strings.length; },
    onDrillWeakBox: (boxId) => {
      rhythmBoxId = boxId;
      if ($("rhythmBoxSel")) $("rhythmBoxSel").value = boxId;
      const sd = $("sideDrawer");
      const bd = $("sideDrawerBackdrop");
      if (sd) sd.classList.remove("open");
      if (bd) bd.classList.remove("open");
      setAppMode("rhythm");
    }
  });
  window.StudioFeatures.ear.bindContext({
    t: (k) => t(k),
    noteNames: NOTE,
    degNames: DEG,
    get strings() { return strings; },
    get frets() { return (typeof fretboardGeom !== "undefined" && fretboardGeom && fretboardGeom.frets) ? fretboardGeom.frets : 24; },
    get rootPc() { return rootPc; },
    get scaleIntervals() { return SCALES[scaleId] || [0, 3, 5, 7, 10]; },
    get boxMin() {
      const b = practiceBoxId === "all" ? "box1" : practiceBoxId;
      return getFretBoxRange(b)[0];
    },
    get boxMax() {
      const b = practiceBoxId === "all" ? "box1" : practiceBoxId;
      return getFretBoxRange(b)[1];
    },
    getFinger: (s, f) => getRecommendedFinger(s, f),
    get useWebAmp() { return !!(vstAmpState && vstAmpState.mode === "webamp"); },
    ensureAudio: () => { try { ensureAudioCtx(); return audioCtx; } catch (e) { return null; } },
    isActive: () => appMode === "ear",
    onStateChange: () => { drawFB(); },
    onSolved: (steps) => {
      if (typeof onRoutineEvent === "function") onRoutineEvent("quiz_solved");
      if (steps && steps.length > 0 && $("bigNote")) {
        $("bigNote").textContent = NOTE[steps[steps.length - 1].pc];
      }
    }
  });
}
initDeviceSel();
listOutputDevices();
drawFB();

// URL hash handler for direct views & deep-linking (#bass, #drawer, #recording)
function handleHashRoute() {
  const hash = window.location.hash.toLowerCase();
  if (hash.includes("2d")) setFbViewMode("2d");
  else if (hash.includes("deep")) setFbViewMode("deep");
  else if (hash.includes("3d")) setFbViewMode("studio");
  if (hash.includes("acoustic")) setGuitarBody("acoustic");
  else if (hash.includes("strat")) setGuitarBody("electric");
  if (hash.includes("rosewood")) setNeckWood("rosewood");
  else if (hash.includes("maple")) setNeckWood("maple");
  else if (hash.includes("cyber")) setNeckWood("cyber");
  else if (hash.includes("ebony")) setNeckWood("ebony");
  if (hash.includes("bass")) {
    const sel = $("instrSel");
    if (sel && sel.value !== "bass") {
      sel.value = "bass";
      sel.dispatchEvent(new Event("change"));
    }
  }
  if (hash.includes("rhythm")) {
    setAppMode("rhythm");
  } else if (hash.includes("ear")) {
    setAppMode("ear");
  }
  if (hash.includes("webamp")) {
    vstAmpState.mode = "webamp";
    renderVstAmpUI();
    setTimeout(() => { openVstAmpPopover(); }, 100);
  }
  if (hash.includes("stats")) {
    const drawer = $("sideDrawer");
    const backdrop = $("sideDrawerBackdrop");
    if (drawer) drawer.classList.add("open");
    if (backdrop) backdrop.classList.add("open");
    switchDrawerTab("stats");
  }
  if (hash.includes("finger")) {
    setLabelMode("finger");
  }
  if (hash.includes("68")) {
    const mSel = $("rhythmMeterSel");
    if (mSel) {
      mSel.value = "6_8";
      mSel.dispatchEvent(new Event("change"));
    }
  }
  if (hash.includes("chord")) {
    const guideT = $("guideToggle");
    if (guideT && guideMode !== "chord") guideT.click();
    const vSel = $("voicingSel");
    if (vSel && vSel.options.length > 1) {
      vSel.selectedIndex = 1; // E-Shape Barre (5th fret for A)
      vSel.dispatchEvent(new Event("change"));
    }
    const dSel = $("rhythmDrillSel");
    if (dSel) {
      dSel.value = "chord";
      dSel.dispatchEvent(new Event("change"));
    }
  }
  if (hash.includes("asio")) {
    setTimeout(() => { openAsioSmartPopover(); }, 80);
  }
  if (hash.includes("vst") || hash.includes("amp")) {
    setTimeout(() => { openVstAmpPopover(); }, 100);
  }
  if (hash.includes("theory")) {
    theoryDeepExpanded = true;
    updateMusicTheoryCoach(true);
  }
  if (hash.includes("drawer") || hash.includes("rec") || hash.includes("recording") || hash.includes("tuner") || hash.includes("jam")) {
    const drawer = $("sideDrawer");
    const backdrop = $("sideDrawerBackdrop");
    if (drawer) drawer.classList.add("open");
    if (backdrop) backdrop.classList.add("open");
    if (hash.includes("rec") || hash.includes("recording")) switchDrawerTab("record");
    else if (hash.includes("tuner")) switchDrawerTab("tuner");
    else if (hash.includes("jam")) switchDrawerTab("jam");
    else switchDrawerTab("settings");
  }
}
handleHashRoute();
window.addEventListener("hashchange", handleHashRoute);
