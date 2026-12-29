/* ============================================================
   Scales, heard. — Guitar Content Pack (Pure Guitar Studio Content)
   Includes expanded Scales/Arpeggios, Pro Chord Voicings,
   12-Genre Jam Progressions, 16 Signature Guitar Licks,
   and 4 Daily 10-Min Guided Courses.
   Strictly CSP-safe: zero innerHTML, zero eval, zero external URLs.
   ============================================================ */
(function (global) {
  "use strict";

  const STANDARD_GUITAR_STRINGS = [64, 59, 55, 50, 45, 40]; // 1E, 2B, 3G, 4D, 5A, 6E
  const mod12 = n => ((n % 12) + 12) % 12;

  // ------------------------------------------------------------
  // 1. EXPANDED SCALES, MODES & ARPEGGIOS (Guitar Fretboard Maps)
  // ------------------------------------------------------------
  const EXTRA_SCALES = {
    locrian:        [0, 1, 3, 5, 6, 8, 10],
    phrygian_dom:   [0, 1, 4, 5, 7, 8, 10],
    lydian_dom:     [0, 2, 4, 6, 7, 9, 10],
    altered:        [0, 1, 3, 4, 6, 8, 10],
    harmonic_major: [0, 2, 4, 5, 7, 8, 11],
    insen:          [0, 1, 5, 7, 10],
    arp_maj7:       [0, 4, 7, 11],
    arp_min7:       [0, 3, 7, 10],
    arp_dom7:       [0, 4, 7, 10],
    arp_m7b5:       [0, 3, 6, 10],
    arp_dim7:       [0, 3, 6, 9]
  };

  const SCALE_GROUPS = {
    core: ["minor_pent", "major_pent", "blues", "major", "natural_minor", "harmonic_minor", "melodic_minor"],
    modes: ["dorian", "phrygian", "lydian", "mixolydian", "locrian", "phrygian_dom", "lydian_dom", "altered", "harmonic_major", "insen"],
    arpeggios: ["arp_maj7", "arp_min7", "arp_dom7", "arp_m7b5", "arp_dim7"]
  };

  // ------------------------------------------------------------
  // 2. PRO CHORD DICTIONARY & PRACTICAL GUITAR VOICINGS (17 Types)
  //    Strings order: [1E(0), 2B(1), 3G(2), 4D(3), 5A(4), 6E(5)]
  // ------------------------------------------------------------
  const CHORD_GROUPS = {
    basic:   ["major", "minor", "power5", "sus2", "sus4", "add9"],
    seventh: ["dom7", "maj7", "min7", "maj6", "min6"],
    tension: ["min9", "maj9", "dom9", "dom7sharp9", "m7b5", "dim7"]
  };

  const CHORD_INTERVALS = {
    major:      [0, 4, 7],
    minor:      [0, 3, 7],
    power5:     [0, 7],
    sus2:       [0, 2, 7],
    sus4:       [0, 5, 7],
    add9:       [0, 2, 4, 7],
    dom7:       [0, 4, 7, 10],
    maj7:       [0, 4, 7, 11],
    min7:       [0, 3, 7, 10],
    maj6:       [0, 4, 7, 9],
    min6:       [0, 3, 7, 9],
    dom9:       [0, 2, 4, 7, 10],
    min9:       [0, 2, 3, 7, 10],
    maj9:       [0, 2, 4, 7, 11],
    dom7sharp9: [0, 3, 4, 7, 10],
    m7b5:       [0, 3, 6, 10],
    dim7:       [0, 3, 6, 9]
  };

  const CHORD_VOICINGS = {
    major: [
      { name: "CAGED - E Shape", baseRoot: 4, frets: [0, 0, 1, 2, 2, 0], openFingers: [0, 0, 1, 3, 2, 0], barreFingers: [1, 1, 2, 4, 3, 1] },
      { name: "CAGED - A Shape", baseRoot: 9, frets: [0, 2, 2, 2, 0, null], openFingers: [0, 3, 2, 1, 0, null], barreFingers: [1, 4, 3, 2, 1, null] },
      { name: "CAGED - C Shape", baseRoot: 0, frets: [0, 1, 0, 2, 3, null], openFingers: [0, 1, 0, 2, 3, null], barreFingers: [1, 2, 1, 3, 4, null] },
      { name: "CAGED - D Shape", baseRoot: 2, frets: [2, 3, 2, 0, null, null], openFingers: [2, 3, 1, 0, null, null], barreFingers: [3, 4, 2, 1, null, null] },
      { name: "Triad 1-3 (G)", baseRoot: 7, frets: [3, 3, 4, null, null, null], openFingers: [1, 1, 2, null, null, null], barreFingers: [1, 1, 2, null, null, null] },
      { name: "Triad 2-4 (Close)", baseRoot: 5, frets: [null, 1, 2, 3, null, null], openFingers: [null, 1, 2, 3, null, null], barreFingers: [null, 1, 2, 3, null, null] }
    ],
    minor: [
      { name: "E Minor Shape", baseRoot: 4, frets: [0, 0, 0, 2, 2, 0], openFingers: [0, 0, 0, 3, 2, 0], barreFingers: [1, 1, 1, 4, 3, 1] },
      { name: "A Minor Shape", baseRoot: 9, frets: [0, 1, 2, 2, 0, null], openFingers: [0, 1, 3, 2, 0, null], barreFingers: [1, 2, 4, 3, 1, null] },
      { name: "D Minor Shape", baseRoot: 2, frets: [1, 3, 2, 0, null, null], openFingers: [1, 3, 2, 0, null, null], barreFingers: [2, 4, 3, 1, null, null] },
      { name: "Triad 1-3 Minor", baseRoot: 5, frets: [1, 1, 1, null, null, null], openFingers: [1, 1, 1, null, null, null], barreFingers: [1, 1, 1, null, null, null] },
      { name: "Triad 2-4 Minor", baseRoot: 5, frets: [null, 1, 1, 3, null, null], openFingers: [null, 1, 1, 3, null, null], barreFingers: [null, 1, 1, 3, null, null] }
    ],
    power5: [
      { name: "6th Power 5", baseRoot: 5, frets: [null, null, null, 3, 3, 1], openFingers: [null, null, null, 4, 3, 1], barreFingers: [null, null, null, 4, 3, 1] },
      { name: "5th Power 5", baseRoot: 10, frets: [null, null, 3, 3, 1, null], openFingers: [null, null, 4, 3, 1, null], barreFingers: [null, null, 4, 3, 1, null] }
    ],
    sus2: [
      { name: "A sus2 Shape", baseRoot: 9, frets: [0, 0, 2, 2, 0, null], openFingers: [0, 0, 3, 2, 0, null], barreFingers: [1, 1, 4, 3, 1, null] },
      { name: "D sus2 Shape", baseRoot: 2, frets: [0, 3, 2, 0, null, null], openFingers: [0, 3, 1, 0, null, null], barreFingers: [1, 4, 3, 1, null, null] }
    ],
    sus4: [
      { name: "E sus4 Shape", baseRoot: 4, frets: [0, 0, 2, 2, 2, 0], openFingers: [0, 0, 4, 3, 2, 0], barreFingers: [1, 1, 4, 3, 2, 1] },
      { name: "A sus4 Shape", baseRoot: 9, frets: [0, 3, 2, 2, 0, null], openFingers: [0, 4, 3, 2, 0, null], barreFingers: [1, 4, 3, 2, 1, null] }
    ],
    add9: [
      { name: "5th Pop add9", baseRoot: 0, frets: [null, 3, 0, 2, 3, null], openFingers: [null, 4, 0, 1, 2, null], barreFingers: [null, 4, 1, 2, 3, null] },
      { name: "Top-4 add9", baseRoot: 5, frets: [3, 1, 2, 3, null, null], openFingers: [4, 1, 2, 3, null, null], barreFingers: [4, 1, 2, 3, null, null] }
    ],
    dom7: [
      { name: "E7 Shape", baseRoot: 4, frets: [0, 3, 1, 0, 2, 0], openFingers: [0, 4, 1, 0, 2, 0], barreFingers: [1, 4, 2, 1, 3, 1] },
      { name: "A7 Shape", baseRoot: 9, frets: [0, 2, 0, 2, 0, null], openFingers: [0, 3, 0, 2, 0, null], barreFingers: [1, 4, 1, 3, 1, null] },
      { name: "Shell 6th Root", baseRoot: 5, frets: [null, null, 2, 1, null, 1], openFingers: [null, null, 3, 2, null, 1], barreFingers: [null, null, 3, 2, null, 1] },
      { name: "Shell 5th Root", baseRoot: 0, frets: [null, null, 3, 2, 3, null], openFingers: [null, null, 4, 1, 3, null], barreFingers: [null, null, 4, 1, 3, null] },
      { name: "Drop 2 (1-4)", baseRoot: 5, frets: [1, 1, 2, 1, null, null], openFingers: [1, 1, 2, 1, null, null], barreFingers: [1, 1, 2, 1, null, null] }
    ],
    maj7: [
      { name: "EMaj7 Shape", baseRoot: 4, frets: [0, 0, 1, 1, 2, 0], openFingers: [0, 0, 2, 1, 3, 0], barreFingers: [1, 1, 3, 2, 4, 1] },
      { name: "AMaj7 Shape", baseRoot: 9, frets: [0, 2, 1, 2, 0, null], openFingers: [0, 3, 1, 2, 0, null], barreFingers: [1, 4, 2, 3, 1, null] },
      { name: "Shell 6th Root", baseRoot: 5, frets: [null, null, 2, 2, null, 1], openFingers: [null, null, 3, 2, null, 1], barreFingers: [null, null, 3, 2, null, 1] },
      { name: "Shell 5th Root", baseRoot: 0, frets: [null, null, 4, 2, 3, null], openFingers: [null, null, 4, 1, 2, null], barreFingers: [null, null, 4, 1, 2, null] },
      { name: "Neo-Soul Top-4", baseRoot: 5, frets: [0, 1, 2, 3, null, null], openFingers: [0, 1, 2, 3, null, null], barreFingers: [1, 2, 3, 4, null, null] }
    ],
    min7: [
      { name: "Em7 Shape", baseRoot: 4, frets: [0, 3, 0, 0, 2, 0], openFingers: [0, 4, 0, 0, 2, 0], barreFingers: [1, 4, 1, 1, 3, 1] },
      { name: "Am7 Shape", baseRoot: 9, frets: [0, 1, 0, 2, 0, null], openFingers: [0, 1, 0, 2, 0, null], barreFingers: [1, 2, 1, 3, 1, null] },
      { name: "R&B Shell 6th", baseRoot: 5, frets: [null, 1, 1, 1, null, 1], openFingers: [null, 4, 3, 2, null, 1], barreFingers: [null, 4, 3, 2, null, 1] },
      { name: "Shell 5th Root", baseRoot: 0, frets: [null, null, 3, 1, 3, null], openFingers: [null, null, 4, 1, 3, null], barreFingers: [null, null, 4, 1, 3, null] }
    ],
    maj6: [
      { name: "Jazz 6th Root", baseRoot: 7, frets: [null, 3, 4, 2, null, 3], openFingers: [null, 3, 4, 1, null, 2], barreFingers: [null, 3, 4, 1, null, 2] },
      { name: "Swing 5th Root", baseRoot: 0, frets: [null, 1, 2, 2, 3, null], openFingers: [null, 1, 3, 2, 4, null], barreFingers: [null, 1, 3, 2, 4, null] }
    ],
    min6: [
      { name: "Dorian m6 (6th)", baseRoot: 7, frets: [null, 3, 3, 2, null, 3], openFingers: [null, 4, 3, 1, null, 2], barreFingers: [null, 4, 3, 1, null, 2] },
      { name: "Top-4 m6", baseRoot: 2, frets: [1, 0, 2, 0, null, null], openFingers: [2, 0, 3, 0, null, null], barreFingers: [2, 1, 3, 1, null, null] }
    ],
    dom9: [
      { name: "Funk 5th C9", baseRoot: 0, frets: [null, 3, 3, 2, 3, null], openFingers: [null, 4, 3, 1, 2, null], barreFingers: [null, 4, 3, 1, 2, null] },
      { name: "Top-5 Funk 9", baseRoot: 0, frets: [3, 3, 3, 2, 3, null], openFingers: [4, 3, 3, 1, 2, null], barreFingers: [4, 3, 3, 1, 2, null] }
    ],
    min9: [
      { name: "Neo-Soul m9", baseRoot: 0, frets: [null, 3, 3, 1, 3, null], openFingers: [null, 4, 3, 1, 2, null], barreFingers: [null, 4, 3, 1, 2, null] },
      { name: "6th Lush m9", baseRoot: 5, frets: [3, 1, 1, 1, null, 1], openFingers: [4, 1, 1, 1, null, 1], barreFingers: [4, 1, 1, 1, null, 1] }
    ],
    maj9: [
      { name: "City-Pop maj9", baseRoot: 0, frets: [null, 3, 4, 2, 3, null], openFingers: [null, 3, 4, 1, 2, null], barreFingers: [null, 3, 4, 1, 2, null] },
      { name: "6th Lush maj9", baseRoot: 5, frets: [3, 1, 2, 2, null, 1], openFingers: [4, 1, 3, 2, null, 1], barreFingers: [4, 1, 3, 2, null, 1] }
    ],
    dom7sharp9: [
      { name: "Hendrix 7#9", baseRoot: 0, frets: [null, 4, 3, 2, 3, null], openFingers: [null, 4, 3, 1, 2, null], barreFingers: [null, 4, 3, 1, 2, null] }
    ],
    m7b5: [
      { name: "Jazz iiø (5th)", baseRoot: 11, frets: [null, 3, 2, 3, 2, null], openFingers: [null, 4, 2, 3, 1, null], barreFingers: [null, 4, 2, 3, 1, null] },
      { name: "Jazz iiø (6th)", baseRoot: 7, frets: [null, 2, 3, 3, null, 3], openFingers: [null, 1, 4, 3, null, 2], barreFingers: [null, 1, 4, 3, null, 2] }
    ],
    dim7: [
      { name: "Passing dim7", baseRoot: 11, frets: [null, 3, 1, 3, 2, null], openFingers: [null, 4, 1, 3, 2, null], barreFingers: [null, 4, 1, 3, 2, null] },
      { name: "Top-4 dim7", baseRoot: 3, frets: [2, 1, 2, 1, null, null], openFingers: [4, 2, 3, 1, null, null], barreFingers: [4, 2, 3, 1, null, null] }
    ]
  };

  // ------------------------------------------------------------
  // 3. UPGRADED 13 BACKING JAM PROGRESSIONS + GUIDE TONES
  // ------------------------------------------------------------
  const JAM_QUALITY_SPECS = {
    maj:    { suffix: "",     intervals: [0, 4, 7],     guide: [4] },
    min:    { suffix: "m",    intervals: [0, 3, 7],     guide: [3] },
    "7":    { suffix: "7",    intervals: [0, 4, 7, 10], guide: [4, 10] },
    maj7:   { suffix: "maj7", intervals: [0, 4, 7, 11], guide: [4, 11] },
    m7:     { suffix: "m7",   intervals: [0, 3, 7, 10], guide: [3, 10] },
    m7b5:   { suffix: "m7b5", intervals: [0, 3, 6, 10], guide: [3, 10] },
    "7sus4":{ suffix: "7sus4",intervals: [0, 5, 7, 10], guide: [5, 10] },
    "7sharp9":{ suffix: "7#9",intervals: [0, 4, 7, 10], guide: [4, 10] }
  };

  const JAM_PROGRESSIONS_V2 = {
    pop: [
      { deg: 0, quality: "maj" },
      { deg: 7, quality: "maj" },
      { deg: 9, quality: "m7" },
      { deg: 5, quality: "maj" }
    ],
    blues12: [
      { deg: 0, quality: "7" }, { deg: 5, quality: "7" }, { deg: 0, quality: "7" }, { deg: 0, quality: "7" },
      { deg: 5, quality: "7" }, { deg: 5, quality: "7" }, { deg: 0, quality: "7" }, { deg: 0, quality: "7" },
      { deg: 7, quality: "7" }, { deg: 5, quality: "7" }, { deg: 0, quality: "7" }, { deg: 7, quality: "7" }
    ],
    minor_blues: [
      { deg: 0, quality: "m7" }, { deg: 5, quality: "m7" }, { deg: 0, quality: "m7" }, { deg: 0, quality: "m7" },
      { deg: 5, quality: "m7" }, { deg: 5, quality: "m7" }, { deg: 0, quality: "m7" }, { deg: 0, quality: "m7" },
      { deg: 8, quality: "maj7" }, { deg: 7, quality: "7" }, { deg: 0, quality: "m7" }, { deg: 7, quality: "7" }
    ],
    citypop: [
      { deg: 8, quality: "maj7" },
      { deg: 7, quality: "7" },
      { deg: 0, quality: "m7" },
      { deg: 3, quality: "7" }
    ],
    jpop_royal: [
      { deg: 5, quality: "maj7" },
      { deg: 7, quality: "7" },
      { deg: 4, quality: "m7" },
      { deg: 9, quality: "m7" }
    ],
    neosoul: [
      { deg: 2, quality: "m7" },
      { deg: 4, quality: "m7" },
      { deg: 5, quality: "maj7" },
      { deg: 7, quality: "7sus4" }
    ],
    jazz: [
      { deg: 2, quality: "m7" },
      { deg: 7, quality: "7" },
      { deg: 0, quality: "maj7" },
      { deg: 9, quality: "7" }
    ],
    minor_251: [
      { deg: 2, quality: "m7b5" },
      { deg: 7, quality: "7" },
      { deg: 0, quality: "m7" },
      { deg: 0, quality: "m7" }
    ],
    dorian_vamp: [
      { deg: 0, quality: "m7" },
      { deg: 5, quality: "7" },
      { deg: 0, quality: "m7" },
      { deg: 5, quality: "7" }
    ],
    mixolydian_vamp: [
      { deg: 0, quality: "7" },
      { deg: 10, quality: "maj" },
      { deg: 5, quality: "maj" },
      { deg: 0, quality: "7" }
    ],
    andalusian: [
      { deg: 0, quality: "min" },
      { deg: 10, quality: "maj" },
      { deg: 8, quality: "maj" },
      { deg: 7, quality: "7" }
    ],
    ballad_canon: [
      { deg: 0, quality: "maj7" },
      { deg: 7, quality: "maj" },
      { deg: 9, quality: "m7" },
      { deg: 4, quality: "m7" },
      { deg: 5, quality: "maj7" },
      { deg: 0, quality: "maj7" },
      { deg: 2, quality: "m7" },
      { deg: 7, quality: "7" }
    ],
    sad: [
      { deg: 0, quality: "m7" },
      { deg: 8, quality: "maj7" },
      { deg: 3, quality: "maj7" },
      { deg: 10, quality: "7" }
    ]
  };
  JAM_PROGRESSIONS_V2.blues = JAM_PROGRESSIONS_V2.blues12;

  function getJamChordSpec(rootPc, step) {
    const qKey = step && step.quality ? step.quality : (step && step.isMinor ? "min" : "maj");
    const spec = JAM_QUALITY_SPECS[qKey] || JAM_QUALITY_SPECS.maj;
    const degOffset = step && typeof step.deg === "number" ? step.deg : 0;
    const chordRootPc = mod12(rootPc + degOffset);
    return {
      chordRootPc,
      quality: qKey,
      suffix: spec.suffix,
      intervals: spec.intervals,
      guideIntervals: spec.guide,
      chordPcs: spec.intervals.map(iv => mod12(chordRootPc + iv)),
      guidePcs: spec.guide.map(iv => mod12(chordRootPc + iv))
    };
  }

  // ------------------------------------------------------------
  // 4. 16 SIGNATURE GUITAR LICKS (All Base-Key = A, Span <= 4F)
  //    Every step has string index s (0=1E .. 5=6E) and baseFret in [4..8] or [5..9]
  //    so transposing across all 12 keys fits cleanly inside frets [0..15].
  // ------------------------------------------------------------
  const LICK_STYLES = ["all", "blues", "rock", "neosoul", "citypop", "jazz", "funk"];

  const SIGNATURE_LICKS = [
    {
      id: "blues_texas_turn",
      style: "blues",
      level: 1,
      defaultBpm: 84,
      baseRoot: 9,
      scaleId: "blues",
      title: {
        ko: "텍사스 블루노트 턴어라운드",
        en: "Texas Blue-Note Turnaround",
        ja: "テキサス・ブルーノート・ターン"
      },
      insight: {
        ko: "루트(1)에서 b3→4→b5 블루노트를 빠르게 스쳐 1도로 내려오는 정통 블루스 프레이즈입니다.",
        en: "Walk up 1 → b3 → 4 through the chromatic b5 tension note and snap back down cleanly to the root.",
        ja: "ルートから b3→4→b5 のブルーノートを経過して戻る王道ブルースフレーズです。"
      },
      steps: [
        { s: 3, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 2, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 2, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 3, baseFret: 7, finger: 3, beats: 1.5 }
      ]
    },
    {
      id: "blues_bb_box",
      style: "blues",
      level: 1,
      defaultBpm: 80,
      baseRoot: 9,
      scaleId: "blues",
      title: {
        ko: "B.B. 스타일 6도 스윗 콜",
        en: "B.B. Box Sweet 6th Call",
        ja: "B.B.スタイル 6度スウィートコール"
      },
      insight: {
        ko: "단3도에서 장3도로 슬쩍 넘긴 뒤 2번줄 6도·b7도와 1번줄 루트로 마무리합니다.",
        en: "Slip from b3 to major 3rd, climb through the signature 6th & b7 on string 2, and resolve high on root.",
        ja: "b3から長3度へ抜けた後、2弦の6度・b7度を経て1弦のルートへ優雅に解決します。"
      },
      steps: [
        { s: 2, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 1, baseFret: 7, finger: 3, beats: 1.0 },
        { s: 1, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 0, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 0, baseFret: 5, finger: 1, beats: 1.5 }
      ]
    },
    {
      id: "blues_major_minor_3rd",
      style: "blues",
      level: 2,
      defaultBpm: 86,
      baseRoot: 9,
      scaleId: "minor_pent",
      title: {
        ko: "메이저·마이너 3도 크로스 훅",
        en: "Sweet & Sour 3rd Hook",
        ja: "メジャー/マイナー3度クロス"
      },
      insight: {
        ko: "마이너 펜타(b3)와 도미넌트 코드톤(장3도)을 교차시켜 찰진 블루스 컬러를 만듭니다.",
        en: "Blend minor pentatonic b3 with bright major 3rd inside one tight 4-fret grip.",
        ja: "マイナー(b3)とコードトーンの長3度を交差させるプロ定番のブルーシーな歌いまわしです。"
      },
      steps: [
        { s: 2, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 0, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 1, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 3, baseFret: 7, finger: 3, beats: 1.5 }
      ]
    },
    {
      id: "rock_pent_fours",
      style: "rock",
      level: 1,
      defaultBpm: 92,
      baseRoot: 9,
      scaleId: "minor_pent",
      title: {
        ko: "록 펜타토닉 4음 상행 시퀀스",
        en: "Ascending Pentatonic Fours",
        ja: "ロック・ペンタ4音上昇シーケンス"
      },
      insight: {
        ko: "4음씩 끊어 한 칸씩 타고 올라가는 록 솔로 스피드 빌딩의 기본 패턴입니다.",
        en: "Classic 4-notes-per-group rock sequence inside Box 1 that builds alternate-picking speed.",
        ja: "4音単位で階段状に上る、ロックソロの定番スピードビルディングフレーズです。"
      },
      steps: [
        { s: 5, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 5, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 4, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 4, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 5, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 4, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 4, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 3, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 3, baseFret: 7, finger: 3, beats: 1.5 }
      ]
    },
    {
      id: "rock_highway_slide",
      style: "rock",
      level: 2,
      defaultBpm: 96,
      baseRoot: 9,
      scaleId: "minor_pent",
      title: {
        ko: "대각선 하이웨이 5→9F 연결 런",
        en: "Diagonal Highway Slide Run",
        ja: "対角ハイウェイ・スライドラン"
      },
      insight: {
        ko: "Box 1에서 Box 2로 3번줄 슬라이드(7→9F)를 통해 대각선으로 지판을 넓게 씁니다.",
        en: "Break out of vertical Box 1 by sliding up on string 3 into Box 2.",
        ja: "3弦のスライドでBox 1からBox 2へ斜めに抜け出す爽快なロックランです。"
      },
      steps: [
        { s: 4, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 4, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 3, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 3, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 2, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 2, baseFret: 9, finger: 3, beats: 0.5 },
        { s: 1, baseFret: 8, finger: 2, beats: 0.5 },
        { s: 0, baseFret: 5, finger: 1, beats: 1.5 }
      ]
    },
    {
      id: "rock_phrygian_pedal",
      style: "rock",
      level: 3,
      defaultBpm: 98,
      baseRoot: 9,
      scaleId: "phrygian_dom",
      title: {
        ko: "네오클래시컬 프리지안 페달 리드",
        en: "Neoclassical Phrygian Pedal",
        ja: "ネオクラシカル・フリジアン"
      },
      insight: {
        ko: "b2 반음 긴장감과 화성 장3도, b6 하행을 결합한 드라마틱 메탈/네오클래시컬 라인입니다.",
        en: "Mix menacing b2 half-steps with b6 and major 3rd pulls for intense neoclassical phrasing.",
        ja: "b2の半音緊張感とb6下行、長3度を組み合わせたドラマチックなリードラインです。"
      },
      steps: [
        { s: 0, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 0, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 0, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 1, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 1, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 3, baseFret: 7, finger: 3, beats: 1.5 }
      ]
    },
    {
      id: "neosoul_dorian_slide",
      style: "neosoul",
      level: 1,
      defaultBpm: 78,
      baseRoot: 9,
      scaleId: "dorian",
      title: {
        ko: "네오소울 도리안 6도 그레이스 릭",
        en: "Neo-Soul Dorian 6th Grace",
        ja: "ネオソウル・ドリアン6thリック"
      },
      insight: {
        ko: "마이너 골격 위에서 도리안의 시그니처 ♮6음(2번줄 7F)을 부드럽게 걸어 세련미를 더합니다.",
        en: "Target Dorian's crisp natural 6th over a relaxed R&B groove before landing on 1.",
        ja: "マイナーの骨組みにドリアン特有の♮6度を加え、都会的な浮遊感を演出します。"
      },
      steps: [
        { s: 3, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 1, baseFret: 7, finger: 3, beats: 1.0 },
        { s: 1, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 3, baseFret: 7, finger: 3, beats: 1.5 }
      ]
    },
    {
      id: "neosoul_m9_cascade",
      style: "neosoul",
      level: 2,
      defaultBpm: 76,
      baseRoot: 9,
      scaleId: "arp_min7",
      title: {
        ko: "실키 m9 아르페지오 캐스케이드",
        en: "Silky m9 Arpeggio Cascade",
        ja: "シルキー m9 アルペジオ"
      },
      insight: {
        ko: "m7 코드 아르페지오 꼭대기에 9음(1번줄 7F)을 얹어 물 흐르듯 퍼지는 네오소울 톤을 냅니다.",
        en: "Cascade through a minor 7th arpeggio capped with the lush 9th on the 1st string.",
        ja: "m7アルペジオの頂点に艶やかな9thを乗せるネオソウルらしい広がりのフレーズです。"
      },
      steps: [
        { s: 4, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 3, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 0, baseFret: 7, finger: 3, beats: 1.0 },
        { s: 0, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 1, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 1, beats: 1.5 }
      ]
    },
    {
      id: "neosoul_pocket_motif",
      style: "neosoul",
      level: 2,
      defaultBpm: 80,
      baseRoot: 9,
      scaleId: "natural_minor",
      title: {
        ko: "R&B 9th 포켓 해머링 모티브",
        en: "R&B 9th Pocket Motif",
        ja: "R&B 9th ポケットモチーフ"
      },
      insight: {
        ko: "9도에서 b3로 반음 꺾어 올리는 R&B 특유의 포켓 리듬과 깔끔한 7도 경과음을 연습합니다.",
        en: "Tuck a tight 9 → b3 hammer motif into the pocket and resolve down through b7.",
        ja: "9度からb3への半音装飾とb7経過音をタイトなポケットに乗せるフレーズです。"
      },
      steps: [
        { s: 3, baseFret: 7, finger: 4, beats: 0.5 },
        { s: 2, baseFret: 4, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 2, beats: 1.0 },
        { s: 2, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 2, baseFret: 4, finger: 1, beats: 0.5 },
        { s: 3, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 3, baseFret: 7, finger: 4, beats: 1.5 }
      ]
    },
    {
      id: "citypop_just_two",
      style: "citypop",
      level: 2,
      defaultBpm: 86,
      baseRoot: 9,
      scaleId: "natural_minor",
      title: {
        ko: "시티팝 크로매틱 시그니처 훅",
        en: "City-Pop Chromatic Hook",
        ja: "シティポップ・クロマチックフック"
      },
      insight: {
        ko: "Just the Two of Us 계통 시티팝 진행에서 반음씩 감싸며 노래하듯 흐르는 감성 라인입니다.",
        en: "Singable chromatic neighbor hook crafted for City-Pop IVmaj7 – III7 – vim7 progressions.",
        ja: "シティポップ定番進行で歌心たっぷりに響く半音隣接近接フレーズです。"
      },
      steps: [
        { s: 2, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 2, baseFret: 4, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 1, baseFret: 6, finger: 3, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 2, baseFret: 7, finger: 4, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 3, baseFret: 7, finger: 4, beats: 1.5 }
      ]
    },
    {
      id: "citypop_maj9_bell",
      style: "citypop",
      level: 2,
      defaultBpm: 84,
      baseRoot: 9,
      scaleId: "arp_maj7",
      title: {
        ko: "선셋 Maj9 벨 아르페지오",
        en: "Sunset Maj9 Bell Arpeggio",
        ja: "サンセット Maj9 ベルアルペジオ"
      },
      insight: {
        ko: "Maj7 코드에 9음(1번줄 7F)까지 투명하게 펼쳤다가 장3도로 포근히 착지합니다.",
        en: "Arpeggiate cleanly up 1–3–5–7–9 for glass-bell city-pop shimmer and land back on the 3rd.",
        ja: "1–3–5–7–9 を透明感たっぷりに広げ、長3度へ柔らかく着地するシティポップ定番です。"
      },
      steps: [
        { s: 3, baseFret: 7, finger: 4, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 3, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 0, baseFret: 4, finger: 1, beats: 0.5 },
        { s: 0, baseFret: 7, finger: 4, beats: 1.0 },
        { s: 0, baseFret: 4, finger: 1, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 3, beats: 1.5 }
      ]
    },
    {
      id: "citypop_hendrix_turn",
      style: "citypop",
      level: 2,
      defaultBpm: 88,
      baseRoot: 9,
      scaleId: "mixolydian",
      title: {
        ko: "도미넌트 7#9 세컨더리 턴",
        en: "7#9 Secondary Dominant Turn",
        ja: "7#9 ドミナント・ターン"
      },
      insight: {
        ko: "장3도와 b7도 트라이톤 위에 #9(1번줄 8F)을 터뜨려 시티팝/퓨전 전조감을 살립니다.",
        en: "Outline 1–3–5–b7 and pop the #9 upper tension before snapping back to tonic.",
        ja: "3度・b7の骨格にシャープ9thを突き刺す都会的なドミナント・フィルです。"
      },
      steps: [
        { s: 3, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 1, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 0, baseFret: 8, finger: 4, beats: 1.0 },
        { s: 0, baseFret: 5, finger: 1, beats: 1.5 }
      ]
    },
    {
      id: "jazz_251_enclosure",
      style: "jazz",
      level: 3,
      defaultBpm: 92,
      baseRoot: 9,
      scaleId: "major",
      title: {
        ko: "비밥 ii–V–I 가이드톤 인클로저",
        en: "Bebop Guide-Tone Enclosure",
        ja: "ビバップ・ガイドトーン囲い込み"
      },
      insight: {
        ko: "타겟 장3도(C#)를 위(4도 D)와 아래(b3 C)로 감싸며 해결하는 정통 재즈 인클로저 어법입니다.",
        en: "Surround the target 3rd from a step above and half-step below before climbing through 5–7–6.",
        ja: "ターゲットの3度を上下から半音・全音で挟み込む正統派ジャズアプローチです。"
      },
      steps: [
        { s: 3, baseFret: 7, finger: 4, beats: 0.5 },
        { s: 2, baseFret: 7, finger: 4, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 3, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 2, beats: 0.5 },
        { s: 0, baseFret: 4, finger: 1, beats: 0.5 },
        { s: 1, baseFret: 7, finger: 4, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 3, beats: 1.5 }
      ]
    },
    {
      id: "jazz_altered_resolve",
      style: "jazz",
      level: 3,
      defaultBpm: 88,
      baseRoot: 9,
      scaleId: "altered",
      title: {
        ko: "V7alt 얼터드 텐션 & 해결",
        en: "Altered V7 Inside-Out Release",
        ja: "V7alt オルタード解決ライン"
      },
      insight: {
        ko: "b7→3 가이드톤에서 출발해 #5·#9·b9 긴장음을 모두 지나 루트로 극적인 해결을 이룹니다.",
        en: "Step through #5, #9, and b9 altered colors over V7 before crisp downward resolution to 1.",
        ja: "b7と3度の骨組みから #5・#9・b9 の緊張を通過しルートへ劇的に着地します。"
      },
      steps: [
        { s: 3, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 1, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 0, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 0, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 0, baseFret: 5, finger: 1, beats: 1.5 }
      ]
    },
    {
      id: "funk_dorian_16th",
      style: "funk",
      level: 2,
      defaultBpm: 94,
      baseRoot: 9,
      scaleId: "dorian",
      title: {
        ko: "코리 스타일 도리안 16비트 포켓",
        en: "Dorian 16th Pocket Hook",
        ja: "ドリアン 16ビート・ファンク"
      },
      insight: {
        ko: "1-b7-1 리드믹 바운스 뒤 도리안 6도(2번줄 7F)를 튕겨주는 타이트한 모던 펑크 리드입니다.",
        en: "Tight rhythmic 1–b7–1 bounce firing up through the Dorian 6th into crisp 5th stability.",
        ja: "1-b7-1 のバウンスからドリアン6度へ跳ね上げるタイトなモダンファンクフックです。"
      },
      steps: [
        { s: 3, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 3, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 3, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 1, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 1, beats: 1.5 }
      ]
    },
    {
      id: "funk_mixolydian_bite",
      style: "funk",
      level: 2,
      defaultBpm: 96,
      baseRoot: 9,
      scaleId: "mixolydian",
      title: {
        ko: "브라스 섹션 믹솔리디안 바이트",
        en: "Horn-Section Mixolydian Bite",
        ja: "ホーン風ミクソリディアン・バイツ"
      },
      insight: {
        ko: "단3→장3 해머링에 6도·b7도를 얹어 펑크 브라스 리프 같은 추진력을 만들어 냅니다.",
        en: "Punchy brass-style funk riff linking b3→3 into 5–6–b7 before snapping home.",
        ja: "b3→3 のハンマリングと 5・6・b7 でホーン隊のようなキレを生むリフです。"
      },
      steps: [
        { s: 3, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 2, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 2, baseFret: 6, finger: 2, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 1, baseFret: 7, finger: 3, beats: 0.5 },
        { s: 1, baseFret: 8, finger: 4, beats: 0.5 },
        { s: 1, baseFret: 5, finger: 1, beats: 0.5 },
        { s: 3, baseFret: 7, finger: 3, beats: 1.5 }
      ]
    }
  ];

  function getBestLickShift(lick, targetRootPc) {
    const steps = lick && lick.steps ? lick.steps : [];
    let minF = Infinity;
    let maxF = -Infinity;
    steps.forEach(st => {
      if (st.baseFret < minF) minF = st.baseFret;
      if (st.baseFret > maxF) maxF = st.baseFret;
    });
    if (!Number.isFinite(minF)) return 0;

    const raw = mod12(targetRootPc - (lick.baseRoot || 9));
    const cands = [raw, raw - 12, raw + 12];
    const valid = cands.filter(sh => (minF + sh) >= 0 && (maxF + sh) <= 15);
    if (valid.length > 0) {
      valid.sort((a, b) => {
        const aNonOpen = (minF + a) >= 1 ? 0 : 1;
        const bNonOpen = (minF + b) >= 1 ? 0 : 1;
        if (aNonOpen !== bNonOpen) return aNonOpen - bNonOpen;
        const centerA = ((minF + maxF) / 2) + a;
        const centerB = ((minF + maxF) / 2) + b;
        return Math.abs(centerA - 6.5) - Math.abs(centerB - 6.5);
      });
      return valid[0];
    }
    // Fallback closest inside 0..15
    cands.sort((a, b) => Math.abs(a) - Math.abs(b));
    return cands[0];
  }

  function resolveLickForKey(lick, targetRootPc, currentStrings) {
    if (!lick || !Array.isArray(lick.steps)) return [];
    const activeStrings = Array.isArray(currentStrings) && currentStrings.length > 0
      ? currentStrings
      : STANDARD_GUITAR_STRINGS;
    const sh = getBestLickShift(lick, targetRootPc);
    const out = [];
    lick.steps.forEach((st, idx) => {
      if (st.s >= activeStrings.length) return;
      const targetMidi = STANDARD_GUITAR_STRINGS[st.s] + st.baseFret + sh;
      let fret = targetMidi - activeStrings[st.s];
      if (fret < 0) fret += 12;
      if (fret > 15) fret -= 12;
      fret = Math.max(0, Math.min(15, fret));
      const midi = activeStrings[st.s] + fret;
      out.push({
        idx,
        s: st.s,
        fret,
        finger: fret === 0 ? 0 : st.finger,
        beats: st.beats || 0.5,
        midi,
        pc: mod12(midi)
      });
    });
    return out;
  }

  // ------------------------------------------------------------
  // 5. GUIDED 10-MINUTE DAILY ROUTINES & COURSES (4 Courses x 4)
  // ------------------------------------------------------------
  const DAILY_ROUTINE_COURSES = [
    {
      id: "daily_10m",
      title: {
        ko: "오늘의 10분 필수 루틴",
        en: "10-Min Daily Essential",
        ja: "今日の10分必須ルーティン"
      },
      subtitle: {
        ko: "워밍업 · 음이름 · 대각선 연결 · 실전 릭",
        en: "Warmup · Ear/Fret · Diagonal · Signature Lick",
        ja: "ウォームアップ・音名・対角線・実践リック"
      },
      durationMin: 10,
      stages: [
        {
          id: "spider_warm",
          type: "rhythm",
          drill: "spider",
          box: "box1",
          bpm: 80,
          len: 16,
          subdiv: "quarter",
          badge: "WARMUP",
          title: { ko: "스파이더 크로매틱 1-2-3-4", en: "Spider Chromatic 1-2-3-4", ja: "スパイダー半音階 1-2-3-4" },
          desc: { ko: "80 BPM · Box 1 손가락 독립 훈련", en: "80 BPM · Box 1 finger independence", ja: "80 BPM · Box 1 指の独立訓練" }
        },
        {
          id: "note_quiz",
          type: "quiz",
          guide: "scale",
          scaleId: "minor_pent",
          targetSolves: 5,
          badge: "QUIZ 5x",
          title: { ko: "펜타토닉 음이름/도수 퀴즈", en: "Pentatonic Ear & Fret Quiz", ja: "ペンタ音名・度数クイズ" },
          desc: { ko: "연속 또는 누적 5문제 정답 달성", en: "Hit 5 target scale tones accurately", ja: "ターゲット音を5回正確に解答" }
        },
        {
          id: "diag_highway",
          type: "rhythm",
          drill: "diagonal",
          scaleId: "minor_pent",
          box: "diag",
          bpm: 88,
          len: 16,
          subdiv: "quarter",
          badge: "HIGHWAY",
          title: { ko: "대각선 고속도로 펜타 런", en: "Diagonal Highway Scale Run", ja: "対角ハイウェイ・スケールラン" },
          desc: { ko: "88 BPM · Box 1→2→3 사선 연결", en: "88 BPM · Cross-box diagonal run", ja: "88 BPM · ボックス横断ラン" }
        },
        {
          id: "daily_lick",
          type: "lick",
          lickId: "blues_texas_turn",
          badge: "LICK CLEAR",
          title: { ko: "텍사스 블루노트 릭 완주", en: "Master Texas Blue-Note Lick", ja: "テキサスブルースリック制覇" },
          desc: { ko: "3D 시범 후 따라 치기 CLEAR 달성", en: "Watch 3D demo & pass Follow-Along", ja: "3Dデモ確認後に挑戦してクリア" }
        }
      ]
    },
    {
      id: "caged_triad",
      title: {
        ko: "지판 코드톤 & 트라이어드 정복",
        en: "CAGED & Triad Fretboard Mastery",
        ja: "コードトーン＆トライアド制覇"
      },
      subtitle: {
        ko: "상현 트라이어드 · Maj7 아르페지오 · 시티팝 릭",
        en: "Top-3 Triads · Maj7 Arp · City-Pop Phrase",
        ja: "上3弦トライアド・Maj7アルペジオ・シティポップ"
      },
      durationMin: 12,
      stages: [
        {
          id: "triad_explore",
          type: "chord_demo",
          chordType: "major",
          voicingIdx: 4,
          badge: "VOICING",
          title: { ko: "1~3번줄 클로즈 트라이어드", en: "Top-3 String Major Triad", ja: "1〜3弦トライアド習得" },
          desc: { ko: "코드 시연 재생 또는 다른 폼 탐색", en: "Run 3D chord demo & explore grips", ja: "3Dコードデモを再生してフォーム把握" }
        },
        {
          id: "arp_run",
          type: "rhythm",
          drill: "run",
          scaleId: "arp_maj7",
          box: "box1",
          bpm: 84,
          len: 16,
          subdiv: "quarter",
          badge: "ARPEGGIO",
          title: { ko: "Maj7 코드 아르페지오 런", en: "Maj7 Arpeggio Box Run", ja: "Maj7 アルペジオラン" },
          desc: { ko: "1-3-5-7 코드톤 지판 이동", en: "84 BPM · Trace 1-3-5-7 across neck", ja: "84 BPM · 1-3-5-7 の軌道練習" }
        },
        {
          id: "chord_quiz",
          type: "quiz",
          guide: "scale",
          scaleId: "arp_dom7",
          targetSolves: 5,
          badge: "GUIDE 7th",
          title: { ko: "도미넌트 7th 코드톤 퀴즈", en: "Dom7 Guide-Tone Finder", ja: "Dom7 コードトーンクイズ" },
          desc: { ko: "1·3·5·b7 위치 즉각 반응 5회", en: "Locate 5 dom7 target tones", ja: "1・3・5・b7 の位置を5回特定" }
        },
        {
          id: "citypop_lick",
          type: "lick",
          lickId: "citypop_maj9_bell",
          badge: "LICK CLEAR",
          title: { ko: "선셋 Maj9 벨 릭 완주", en: "Sunset Maj9 Bell Arpeggio", ja: "サンセットMaj9リック制覇" },
          desc: { ko: "Maj9 상행/하행 따라 치기 완주", en: "Pass Follow-Along for Sunset Maj9", ja: "Maj9の上下フレーズをクリア" }
        }
      ]
    },
    {
      id: "blues_neosoul",
      title: {
        ko: "블루스 & 네오소울 솔로 입문",
        en: "Blues & Neo-Soul Solo Starter",
        ja: "ブルース＆ネオソウル入門"
      },
      subtitle: {
        ko: "블루스 시퀀스 · 장/단3도 훅 · m9 · 도리안",
        en: "Blues Seq · 3rd Cross · m9 Tension · Dorian",
        ja: "ブルース連符・3度表現・m9・ドリアン"
      },
      durationMin: 12,
      stages: [
        {
          id: "blues_seq",
          type: "rhythm",
          drill: "seq",
          scaleId: "blues",
          box: "box1",
          bpm: 84,
          len: 16,
          subdiv: "triplet",
          badge: "SHUFFLE",
          title: { ko: "블루스 3연음 시퀀스 드릴", en: "Blues Triplet Sequence", ja: "ブルース3連符シーケンス" },
          desc: { ko: "84 BPM · 셔플/3연음 리듬 감각", en: "84 BPM · 3-note blues phrasing", ja: "84 BPM · 3音単位のブルース連符" }
        },
        {
          id: "bb_lick",
          type: "lick",
          lickId: "blues_major_minor_3rd",
          badge: "LICK CLEAR",
          title: { ko: "단3도→장3도 스윗 훅 완주", en: "Sweet & Sour 3rd Hook", ja: "長/短3度クロスリック制覇" },
          desc: { ko: "3도 크로스 표현 따라 치기", en: "Nail the b3→3 blues turn", ja: "b3→3 のニュアンスをクリア" }
        },
        {
          id: "neosoul_chord",
          type: "chord_demo",
          chordType: "min9",
          voicingIdx: 0,
          badge: "VOICING",
          title: { ko: "네오소울 m9 텐션 그립 체득", en: "Neo-Soul m9 Voicing Study", ja: "ネオソウル m9 コード習得" },
          desc: { ko: "세련된 m9 보이싱 3D 시연 확인", en: "Hear & inspect m9 3D hand grip", ja: "m9の3D運指と響きを確認" }
        },
        {
          id: "neosoul_lick",
          type: "lick",
          lickId: "neosoul_dorian_slide",
          badge: "LICK CLEAR",
          title: { ko: "도리안 6도 그레이스 릭 완주", en: "Dorian 6th Grace Lick", ja: "ドリアン6thリック制覇" },
          desc: { ko: "도리안 ♮6 포인트 프레이즈 완료", en: "Clear Dorian natural 6th phrase", ja: "ドリアン♮6フレーズをクリア" }
        }
      ]
    },
    {
      id: "modern_modes",
      title: {
        ko: "모던 모드 & 테크닉 챌린지",
        en: "Modern Modes & Speed Challenge",
        ja: "モダンモード＆スピード挑戦"
      },
      subtitle: {
        ko: "100 BPM 스파이더 · 펑크 · 프리지안 · 얼터드",
        en: "100 BPM Spider · Funk · Phrygian Dom · Altered",
        ja: "100 BPMスパイダー・ファンク・オルタード"
      },
      durationMin: 15,
      stages: [
        {
          id: "spider_fast",
          type: "rhythm",
          drill: "spider",
          box: "box2",
          bpm: 100,
          len: 24,
          subdiv: "quarter",
          badge: "SPEED 100",
          title: { ko: "고속 스파이더 100 BPM", en: "Speed Spider 100 BPM", ja: "高速スパイダー 100 BPM" },
          desc: { ko: "Box 2 · 24노트 균일 피킹 챌린지", en: "Box 2 · 24-note clean alternate pick", ja: "Box 2 · 24音オルタネイト挑" }
        },
        {
          id: "dorian_funk",
          type: "lick",
          lickId: "funk_dorian_16th",
          badge: "LICK CLEAR",
          title: { ko: "도리안 16비트 포켓 펑크", en: "Dorian 16th Pocket Hook", ja: "ドリアン16ビートファンク" },
          desc: { ko: "포켓 리듬 릭 따라 치기 CLEAR", en: "Clear the funk pocket hook", ja: "タイトなファンクフックをクリア" }
        },
        {
          id: "phrygian_dom_lick",
          type: "lick",
          lickId: "rock_phrygian_pedal",
          badge: "LICK CLEAR",
          title: { ko: "프리지안 도미넌트 페달 리드", en: "Phrygian Dominant Pedal", ja: "フリジアンドミナント制覇" },
          desc: { ko: "이국적 b2·장3도 인터벌 완주", en: "Clear exotic b2 & major 3rd run", ja: "b2と長3度のドラマチックなライン" }
        },
        {
          id: "altered_jazz",
          type: "lick",
          lickId: "jazz_altered_resolve",
          badge: "LICK CLEAR",
          title: { ko: "재즈 V7alt 얼터드 해결 완주", en: "Altered V7 Release Lick", ja: "V7alt オルタード解決制覇" },
          desc: { ko: "#5·#9·b9 긴장감 해결 프레이즈", en: "Pass outside-in altered resolution", ja: "オルタード緊張からの解決をクリア" }
        }
      ]
    }
  ];

  global.GuitarContentPack = {
    STANDARD_GUITAR_STRINGS,
    EXTRA_SCALES,
    SCALE_GROUPS,
    CHORD_GROUPS,
    CHORD_INTERVALS,
    CHORD_VOICINGS,
    JAM_QUALITY_SPECS,
    JAM_PROGRESSIONS_V2,
    getJamChordSpec,
    LICK_STYLES,
    SIGNATURE_LICKS,
    getBestLickShift,
    resolveLickForKey,
    DAILY_ROUTINE_COURSES
  };
})(window);
