/* ============================================================
   Scales, heard. — Dynamic Music Theory Coach Engine
   Pure vanilla JS, zero innerHTML (strict CSP safe)
   ============================================================ */
(function (global) {
  "use strict";

  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const DEGREE_LABELS = {
    0: "1", 1: "b2", 2: "2", 3: "b3", 4: "3", 5: "4",
    6: "b5", 7: "5", 8: "b6", 9: "6", 10: "b7", 11: "7"
  };

  const mod12 = n => ((n % 12) + 12) % 12;
  const noteName = p => NOTE_NAMES[mod12(p)];

  function fmtTpl(tpl, rootPc) {
    if (!tpl) return "";
    return tpl.replace(/\{n(\d+)\}/g, (_, offset) => noteName(rootPc + parseInt(offset, 10)));
  }

  function stepString(semis) {
    const steps = [];
    for (let i = 0; i < semis.length; i++) {
      const cur = semis[i];
      const nxt = i + 1 < semis.length ? semis[i + 1] : 12;
      steps.push("+" + (nxt - cur));
    }
    return steps.join(" · ");
  }

  const INTERVAL_NAMES = {
    ko: {
      0: "근음(루트)", 1: "단2도", 2: "장2도", 3: "단3도", 4: "장3도", 5: "완전4도",
      6: "증4도/감5도", 7: "완전5도", 8: "단6도", 9: "장6도", 10: "단7도", 11: "장7도"
    },
    en: {
      0: "Root", 1: "Minor 2nd", 2: "Major 2nd", 3: "Minor 3rd", 4: "Major 3rd", 5: "Perfect 4th",
      6: "Tritone", 7: "Perfect 5th", 8: "Minor 6th", 9: "Major 6th", 10: "Minor 7th", 11: "Major 7th"
    },
    ja: {
      0: "ルート(根音)", 1: "短2度", 2: "長2度", 3: "短3度", 4: "長3度", 5: "完全4度",
      6: "トライトーン", 7: "完全5度", 8: "短6度", 9: "長6度", 10: "短7度", 11: "長7度"
    }
  };

  const UI_STRINGS = {
    ko: {
      badgeLive: "THEORY",
      quizHidden: "퀴즈 모드 진행 중 — 정답 스포일러 방지를 위해 이론 힌트를 숨겼습니다.",
      btnCalloutOn: "말풍선 ON",
      btnCalloutOff: "말풍선 OFF",
      btnDeepOpen: "이론 상세 ▴",
      btnDeepClosed: "이론 상세 ▾",
      cardFormulaTitle: "공식 & 12음 건반",
      cardNoteTitlePrefix: "현재 음",
      cardChordsTitle: "어울리는 코드 & 연주 팁",
      lblStability: "화성 안정도",
      lblHigh: "안정",
      lblMid: "캐릭터",
      lblTension: "긴장/해결",
      lblNext: "추천 해결:",
      lblBackingKey: "실전 코드",
      lblProgression: "대표 진행",
      lblSoloScales: "솔로 추천",
      lblFingerShort: "지",
      openStrShort: "개방현",
      roleRoot: "루트 · 중심음",
      roleFifth: "코드톤 · 파워 5도",
      roleColor: "코드톤 · 캐릭터 음",
      roleGuide7: "가이드 톤 (7음)",
      roleModal: "모드 핵심 특징음",
      roleBlue: "블루 노트 (긴장/초킹)",
      roleTension: "경과음 · 연결 텐션",
      roleOutside: "스케일 밖 (크로매틱)",
      descRoot: "모든 멜로디의 기준점이자 최종 착지점입니다. 프레이즈의 시작이나 마무리를 {n0}(1)으로 끝내면 완전히 안정된 해결감을 줍니다.",
      descFifth: "루트 다음으로 가장 안정적인 울림({n7})입니다. 백킹 코드 위에서 힘 있고 깔끔하게 뻗는 해결음이나 더블스톱의 축으로 적합합니다.",
      descThirdMinor: "곡의 마이너 감성을 결정하는 핵심 단3도({n3})입니다. {n0}m7의 3음이라 강박 착지가 가능하며 1/4음 초킹 시 블루스 느낌이 살아납니다.",
      descThirdMajor: "밝고 선명한 메이저 감성을 결정하는 장3도({n4})입니다. 코드의 성격을 가장 뚜렷하게 드러내는 핵심 멜로디 타겟입니다.",
      descSeventhDom: "도미넌트·마이너 사운드에 그루브와 블루지함을 더하는 단7도({n10})입니다. 장7도보다 부드럽고 루트({n0})로 올라가기 좋은 발판입니다.",
      descSeventhMaj: "세련되고 몽환적인 재즈·시티팝 색채를 만드는 장7도({n11})입니다. 반음 위 루트({n0})로 자연스럽게 이끌어 주는 리딩 톤 역할도 합니다.",
      descBlue: "반음 간격의 날카로운 긴장감({n6})을 주는 블루 노트입니다. 오래 머물기보다 5도({n7})나 4도({n5})로 빠르게 스쳐 지나가며 꺾어 치세요.",
      descDorian6: "일반 내추럴 마이너와 달리 반음 높은 장6도({n9})가 도리안 특유의 세련되고 펑키한 밝기를 만들어 줍니다.",
      descPhrygian2: "루트 바로 반음 위 단2도({n1})는 프리지안 특유의 강렬한 스패니시·플라멩코·메탈 텐션을 즉시 만들어 냅니다.",
      descLydian4: "완전4도보다 반음 높은 증4도(#4·{n6})가 리디안 특유의 신비롭고 공중에 뜬 영화음악 같은 색채를 만듭니다.",
      descHarmonic7: "단음계에 장7도({n11})를 올려 극적이고 이국적인 클래식/네오클래시컬 긴장감을 부여한 음입니다.",
      descInScale: "스케일 구성을 부드럽게 잇는 연결음({deg}·{note})입니다. 약박에서 거쳐 가거나 3도·5도 코드톤으로 해결할 때 특히 자연스럽습니다.",
      descChordTone: "현재 선택된 {chordName} 코드의 핵심 구성음({deg}·{note})입니다. 반주 위로 묵직하게 뻗거나 아르페지오의 중심으로 삼기 좋습니다.",
      descOutside: "현재 스케일/코드 구성 밖의 음입니다. 크로매틱 패싱 톤처럼 짧게 스쳐 인접한 {near} 음으로 해결하면 재지한 뉘앙스가 됩니다.",
      resolveCenter: "안정 착지",
      resolveFifth: "5도 해결",
      resolveThird: "3도 해결",
      resolveNearest: "스케일 복귀"
    },
    en: {
      badgeLive: "THEORY",
      quizHidden: "Quiz active — theory hints are hidden to avoid spoiling the answer.",
      btnCalloutOn: "Callout ON",
      btnCalloutOff: "Callout OFF",
      btnDeepOpen: "Theory Details ▴",
      btnDeepClosed: "Theory Details ▾",
      cardFormulaTitle: "Formula & 12-Tone Keys",
      cardNoteTitlePrefix: "Active Note",
      cardChordsTitle: "Backing Chords & Phrasing",
      lblStability: "Harmonic Stability",
      lblHigh: "Stable",
      lblMid: "Color",
      lblTension: "Tension",
      lblNext: "Next:",
      lblBackingKey: "Chords",
      lblProgression: "Progression",
      lblSoloScales: "Solo Scales",
      lblFingerShort: "F",
      openStrShort: "Open",
      roleRoot: "Root · Home Base",
      roleFifth: "Chord Tone · Power 5th",
      roleColor: "Chord Tone · Color",
      roleGuide7: "Guide Tone (7th)",
      roleModal: "Signature Modal Tone",
      roleBlue: "Blue Note (Bend/Pass)",
      roleTension: "Passing · Tension",
      roleOutside: "Outside (Chromatic)",
      descRoot: "Tonic anchor and strongest resolution target ({n0}). Starting or ending a phrase here sounds grounded and complete.",
      descFifth: "Second most consonant interval ({n7}) above the root. Cuts cleanly over chords and anchors double-stops or power licks.",
      descThirdMinor: "Defines minor color ({n3}). Matches the 3rd of {n0}m7 for strong downbeat landings or a subtle 1/4-step blues bend.",
      descThirdMajor: "Defines bright major character ({n4}). A prime melodic target that makes chord changes unmistakable.",
      descSeventhDom: "Adds soulful groove and blues edge ({n10}). Sets up smooth motion back up to the root ({n0}).",
      descSeventhMaj: "Creates lush jazz/pop color ({n11}) and pulls upward by a half-step toward the tonic ({n0}).",
      descBlue: "Signature chromatic blue note ({n6}). Use as a quick passing tension or bend sliding smoothly into {n7} or {n5}.",
      descDorian6: "Natural 6th ({n9}) separates Dorian from natural minor, creating a soulful funk/fusion lift.",
      descPhrygian2: "Half-step b2 ({n1}) above the root delivers instant Spanish, flamenco, or dark metal tension.",
      descLydian4: "Raised #4 ({n6}) removes the avoid note and creates a bright, cinematic, floating Lydian mood.",
      descHarmonic7: "Raised leading tone ({n11}) inside a minor frame drives dramatic neoclassical pull to {n0}.",
      descInScale: "Connecting scale tone ({deg} · {note}) ideal on weak beats or resolving smoothly into nearby 3rd or 5th chord tones.",
      descChordTone: "Core chord tone ({deg} · {note}) inside {chordName}. Strong landing target for arpeggios and rhythmic accents.",
      descOutside: "Chromatic tone outside the active scale/chord. Pass quickly into nearby {near} for an intentional jazz/fusion touch.",
      resolveCenter: "Resolve Root",
      resolveFifth: "5th Anchor",
      resolveThird: "3rd Color",
      resolveNearest: "In-Scale Step"
    },
    ja: {
      badgeLive: "THEORY",
      quizHidden: "クイズ進行中 — 解答保護のため理論ヒントを非表示にしています。",
      btnCalloutOn: "吹き出し ON",
      btnCalloutOff: "吹き出し OFF",
      btnDeepOpen: "理論詳細 ▴",
      btnDeepClosed: "理論詳細 ▾",
      cardFormulaTitle: "公式 & 12音ミニ鍵盤",
      cardNoteTitlePrefix: "現在の音",
      cardChordsTitle: "合うコード & 実践ヒント",
      lblStability: "和声の安定度",
      lblHigh: "安定",
      lblMid: "カラー",
      lblTension: "緊張/解決",
      lblNext: "推奨解決:",
      lblBackingKey: "対応コード",
      lblProgression: "定番進行",
      lblSoloScales: "推奨スケール",
      lblFingerShort: "指",
      openStrShort: "開放弦",
      roleRoot: "ルート・中心音",
      roleFifth: "コードトーン・完全5度",
      roleColor: "コードトーン・特性音",
      roleGuide7: "ガイドトーン (7度)",
      roleModal: "モード特性音",
      roleBlue: "ブルーノート (経過/チョーキング)",
      roleTension: "経過音・テンション",
      roleOutside: "スケール外 (クロマチック)",
      descRoot: "すべてのフレーズの基準となる着地点({n0})です。フレーズの終わりをこの音で締めると強い安定感が出ます。",
      descFifth: "ルートに次いで安定した響き({n7})です。伴奏の上で力強く伸び、ダブルストップの軸にも最適です。",
      descThirdMinor: "マイナーの哀愁を決める重要な短3度({n3})です。{n0}m7の第3音にあたり、クォーターチョーキングも効果的です。",
      descThirdMajor: "明るくクリアなメジャー感を決定づける長3度({n4})です。コードチェンジを明確に表現できます。",
      descSeventhDom: "グルーヴとブルージーな深みを生む短7度({n10})です。ルート({n0})へ戻る橋渡しとして活躍します。",
      descSeventhMaj: "洗練された浮遊感を生む長7度({n11})です。半音上のルート({n0})へ滑らかに導く導音として機能します。",
      descBlue: "鋭いブルージーな緊張感({n6})を与える音です。長く伸ばすより、{n7}や{n5}へ素早く抜ける経過音として使います。",
      descDorian6: "ナチュラルマイナーより半音高い長6度({n9})が、ドリアン特有の洗練されたファンキーさを生み出します。",
      descPhrygian2: "ルート直上の短2度({n1})が、スパニッシュ・フラメンコ・メタル風の強烈な緊張感を瞬時に作ります。",
      descLydian4: "半音高い増4度(#4・{n6})により、シネマティックで浮遊感のあるリディアン独特の響きが得られます。",
      descHarmonic7: "短音階に長7度({n11})を取り入れ、ドラマチックでクラシック的な解決感を生む導音です。",
      descInScale: "コードトーン同士を滑らかに繋ぐ経過音({deg}・{note})です。弱拍で通過して3度や5度へ着地させると自然です。",
      descChordTone: "{chordName} の中核コードトーン({deg}・{note})です。アルペジオや伸ばす音のターゲットに最適です。",
      descOutside: "現在のスケール・コード外の音です。半音経過音として隣接する {near} へ素早く解決するとジャズ的な響きになります。",
      resolveCenter: "ルート解決",
      resolveFifth: "5度着地",
      resolveThird: "3度表現",
      resolveNearest: "スケールへ戻す"
    }
  };

  const SCALE_META = {
    major: {
      semis: [0, 2, 4, 5, 7, 9, 11],
      characterSemis: [4, 11],
      relOffset: 9, relSuffix: "m", relType: { ko: "나란한 단조", en: "Rel. Minor", ja: "平行短調" },
      chordsSpec: [[0, "maj7"], [2, "m7"], [4, "m7"], [5, "maj7"], [7, "7"], [9, "m7"]],
      progSpec: [[0, ""], [7, ""], [9, "m"], [5, ""]],
      summary: {
        ko: "가장 기본이 되는 밝은 7음계(Ionian)입니다. 4도({n5})와 7도({n11}) 반음 해결감이 조성을 뚜렷하게 잡아줍니다.",
        en: "Bright foundational 7-note Ionian scale driven by half-step pulls at {n5}→{n4} and {n11}→{n0}.",
        ja: "基本となる明るい7音スケール（イオニアン）です。半音解決が調性を明確にします。"
      },
      expansion: {
        ko: "펜타토닉({n0}·{n2}·{n4}·{n7}·{n9})만 추리면 어떤 코드에서도 부딪힘 없이 연주할 수 있습니다.",
        en: "Keep {n0}-{n2}-{n4}-{n7}-{n9} for foolproof Major Pentatonic phrasing; save {n5} as a passing tone over {n0} chords.",
        ja: "{n0}・{n2}・{n4}・{n7}・{n9} に絞るとメジャーペンタトニックとして安定して弾けます。"
      },
      tip: {
        ko: "팁: {n0} 메이저 코드 위에서는 4도({n5})를 오래 끌기보다 장3도({n4})·장7도({n11})로 스치듯 해결하세요.",
        en: "Tip: On a {n0} chord, pass quickly through 4th ({n5}) into crisp 3rd ({n4}) or 7th ({n11}).",
        ja: "ヒント: {n0}コード上では4度({n5})を長く伸ばさず、3度({n4})や7度({n11})へ着地させましょう。"
      }
    },
    natural_minor: {
      semis: [0, 2, 3, 5, 7, 8, 10],
      characterSemis: [3, 8, 10],
      relOffset: 3, relSuffix: " Major", relType: { ko: "나란한 조", en: "Rel. Major", ja: "平行長調" },
      chordsSpec: [[0, "m7"], [3, "maj7"], [5, "m7"], [7, "m7"], [8, "maj7"], [10, "7"]],
      progSpec: [[0, "m"], [8, ""], [10, ""], [0, "m"]],
      summary: {
        ko: "서정적이고 어두운 Aeolian 단음계입니다. 단3도({n3})와 단6도({n8})·단7도({n10})가 전형적인 마이너 정서를 만듭니다.",
        en: "Expressive Aeolian minor scale where b3 ({n3}), b6 ({n8}), and b7 ({n10}) create classic minor depth.",
        ja: "叙情的で哀愁のあるエオリアン短音階。b3({n3})・b6({n8})・b7({n10})が特徴です。"
      },
      expansion: {
        ko: "b6({n8})가 {n7}을 향해 강하게 내려가므로 5도({n7})로 해결하면 극적인 라인이 나옵니다.",
        en: "Pair {n8} (b6) resolving downward to {n7} (5) with core {n0} Minor Pentatonic shapes.",
        ja: "b6({n8})から5度({n7})への下行解決をペンタトニックに混ぜると表情が豊かになります。"
      },
      tip: {
        ko: "팁: {n8}→{n7} 반음 하행 라인을 넣고 싶다면 단6도({n8})에서 5도({n7})로 슬라이드해 보세요.",
        en: "Tip: Slide down the emotional half-step b6 ({n8}) → 5 ({n7}) over {n0}m and {n8} chords.",
        ja: "ヒント: b6({n8})→5({n7}) の半音ダウンをスライドで繋ぐと哀愁あるフレーズになります。"
      }
    },
    harmonic_minor: {
      semis: [0, 2, 3, 5, 7, 8, 11],
      characterSemis: [8, 11],
      relOffset: 0, relSuffix: "m (Harmonic)", relType: { ko: "하모닉 구조", en: "Minor + ♮7", ja: "和声的短音階" },
      chordsSpec: [[0, "m"], [5, "m7"], [7, "7"], [8, "maj7"]],
      progSpec: [[0, "m"], [5, "m"], [7, "7"], [0, "m"]],
      summary: {
        ko: "내추럴 마이너의 7음을 반음 올린({n11}) 스케일입니다. {n8}→{n11} 증2도 간격이 네오클래시컬·라틴 색채를 만듭니다.",
        en: "Raises the 7th to {n11}, creating an exotic augmented-2nd leap ({n8}↔{n11}) and strong V7→i pull.",
        ja: "7度を半音上げた({n11})スケール。{n8}↔{n11} の増2度がドラマチックな響きを作ります。"
      },
      expansion: {
        ko: "도미넌트 코드({n7}7)가 나올 때 내추럴 마이너 대신 {n11}(장7도)을 넣으면 코드와 100% 맞물립니다.",
        en: "Switch here specifically when the backing hits the V7 chord ({n7}7), targeting {n11} (the 3rd of {n7}7).",
        ja: "V7コード({n7}7)の瞬間に使うと、長3度にあたる{n11}が完璧に調和します。"
      },
      tip: {
        ko: "팁: {n7}7 코드에서 7도({n11})→루트({n0}) 반음 상행 해결이나 이코노미 피킹 아르페지오를 연습하세요.",
        en: "Tip: Highlight the exotic {n8} → {n11} → {n0} turn over {n7}7 → {n0}m cadences.",
        ja: "ヒント: {n7}7上で {n8} → {n11} → {n0} の動きを強調すると劇的な効果が出ます。"
      }
    },
    melodic_minor: {
      semis: [0, 2, 3, 5, 7, 9, 11],
      characterSemis: [3, 9, 11],
      relOffset: 0, relSuffix: "m (Maj7)", relType: { ko: "재즈 마이너", en: "Jazz Minor", ja: "旋律的短音階" },
      chordsSpec: [[0, "m(maj7)"], [5, "7"], [7, "7"], [2, "m7"]],
      progSpec: [[0, "m(maj7)"], [5, "7"], [0, "m"]],
      summary: {
        ko: "메이저 스케일에서 3음만 단3도({n3})로 내린 현대 재즈·퓨전의 핵심 스케일입니다.",
        en: "Major scale with only a lowered b3 ({n3}); cornerstone of modern jazz and fusion harmony.",
        ja: "メジャースケールの3度だけを短3度({n3})にした、モダンジャズ＆フュージョンの要です。"
      },
      expansion: {
        ko: "{n3}(b3)과 {n11}(7)이 공존해 미스터리한 m(maj7) 사운드를 냅니다. 6도({n9})로 부드럽게 이어줍니다.",
        en: "Combines minor b3 ({n3}) with bright ♮6 ({n9}) and leading ♮7 ({n11}), eliminating harmonic gaps.",
        ja: "b3({n3})の陰りと ♮6({n9})・♮7({n11})の洗練さが同居する都会的なサウンドです。"
      },
      tip: {
        ko: "팁: 1·b3·5·7({n0}·{n3}·{n7}·{n11}) 아르페지오를 연결해 세련된 퓨전 톤을 만들어 보세요.",
        en: "Tip: Outline {n0}-{n3}-{n7}-{n11} (mMaj7 arpeggio) for an instant modern fusion color.",
        ja: "ヒント: {n0}-{n3}-{n7}-{n11} のm(maj7)アルペジオを軸に組み立てるのがおすすめです。"
      }
    },
    major_pent: {
      semis: [0, 2, 4, 7, 9],
      characterSemis: [4, 9],
      relOffset: 9, relSuffix: "m", relType: { ko: "나란한 단조", en: "Rel. Minor", ja: "平行短調" },
      chordsSpec: [[0, ""], [0, "maj7"], [5, ""], [7, ""], [9, "m7"]],
      progSpec: [[0, ""], [7, ""], [9, "m"], [5, ""]],
      summary: {
        ko: "4도·7도를 생략해 맑고 컨트리·팝·발라드에 최적인 밝은 5음계입니다. 나란한 {n9} 마이너 펜타토닉과 지판 모양이 같습니다.",
        en: "Bright 5-note scale omitting half-step tensions; shares identical shapes with {n9} Minor Pentatonic.",
        ja: "半音ぶつかりを省いた明るく爽やかな5音階。{n9}マイナーペンタと同一ポジションで弾けます。"
      },
      expansion: {
        ko: "메이저 펜타토닉의 핵심 구분음은 장3도({n4})와 장6도({n9})입니다. 착지할 땐 {n0}·{n4}에 세우세요.",
        en: "Same notes as {n9}m Pentatonic, but center phrasing on {n0} (1) and {n4} (3) instead of {n9}.",
        ja: "{n9}マイナーペンタと同じ指板配置ですが、{n0}(1)と{n4}(3)を着地点にするとメジャーに聴こえます。"
      },
      tip: {
        ko: "팁: 단3도({n3})에서 장3도({n4})로 빠르게 해머링하거나 더블스톱 벤딩을 주면 컨트리·소울 릭이 됩니다.",
        en: "Tip: Hammer-on from {n3} (b3) into {n4} (3) or bend {n2}→{n4} for sweet country/soul bends.",
        ja: "ヒント: {n3}→{n4} のハンマリングや {n2}→{n4} のチョーキングでソウル/ポップスらしい表現になります。"
      }
    },
    minor_pent: {
      semis: [0, 3, 5, 7, 10],
      characterSemis: [3, 10],
      extraBlueSemi: 6,
      relOffset: 3, relSuffix: " Major", relType: { ko: "나란한 조", en: "Rel. Major", ja: "平行長調" },
      chordsSpec: [[0, "m7"], [5, "m7"], [7, "m7"], [3, ""], [10, ""]],
      progSpec: [[0, "m"], [8, ""], [3, ""], [10, ""]],
      summary: {
        ko: "마이너 스케일에서 2도({n2})·단6도({n8}) 반음 불협화음을 덜어내 어떤 록·블루스 반주에도 자연스럽게 녹아드는 5음계입니다.",
        en: "Removes semitone tensions ({n2}, {n8}) from natural minor, locking effortlessly into rock, pop, and blues.",
        ja: "短音階から半音のぶつかり({n2}・{n8})を除き、どんなバッキングにも自然に馴染む定番の5音階です。"
      },
      expansion: {
        ko: "+b5({n6})을 추가하면 {n0} 블루스 스케일, +{n2}(2)·{n8}(b6)을 채우면 내추럴 마이너로 확장됩니다.",
        en: "Add b5 ({n6}) for {n0} Blues, or restore 2 ({n2}) & b6 ({n8}) for full Natural Minor.",
        ja: "+b5({n6}) でブルーススケール、+2({n2})・b6({n8}) でナチュラルマイナーに発展します。"
      },
      tip: {
        ko: "팁: Box 1에서 b3({n3})를 1/4음 살짝 당긴 뒤 1({n0})·5({n7})로 내려오면 깔끔한 록·블루스 릭이 완성됩니다.",
        en: "Tip: Give b3 ({n3}) a slight quarter-tone curl before resolving firmly to {n0} (1) or {n7} (5).",
        ja: "ヒント: b3({n3})をわずかにクォーターチョーキングしてから {n0}(1) や {n7}(5) へ着地させましょう。"
      }
    },
    blues: {
      semis: [0, 3, 5, 6, 7, 10],
      characterSemis: [3, 6],
      relOffset: 3, relSuffix: " Major", relType: { ko: "나란한 조", en: "Rel. Major", ja: "平行長調" },
      chordsSpec: [[0, "7"], [5, "7"], [7, "7"], [0, "m7"]],
      progSpec: [[0, "7"], [5, "7"], [0, "7"], [7, "7"]],
      summary: {
        ko: "마이너 펜타토닉에 b5({n6}·블루 노트)를 더해 짙은 스윙감과 애절한 텐션을 만드는 6음 스케일입니다.",
        en: "Minor Pentatonic plus the chromatic b5 blue note ({n6}), delivering signature blues tension and grit.",
        ja: "マイナーペンタにブルーノート b5({n6}) を加えた、粘り強い表現力の6音スケールです。"
      },
      expansion: {
        ko: "{n5}(4) — {n6}(b5) — {n7}(5) 반음 3연결 라인이 블루스 기타 특유의 미끄러지는 느낌을 줍니다.",
        en: "Chromatic run {n5}(4) – {n6}(b5) – {n7}(5) creates classic sliding blues expression.",
        ja: "{n5}(4)–{n6}(b5)–{n7}(5) の半音連結ラインがブルース特有のうねりを生みます。"
      },
      tip: {
        ko: "팁: 블루 노트 {n6}(b5)는 길게 끌기보다 4({n5})→b5({n6})→5({n7}) 패싱이나 슬라이드용으로 활용하세요.",
        en: "Tip: Pass quickly through {n6} (b5) between {n5} and {n7} rather than resting on it.",
        ja: "ヒント: ブルーノート {n6}(b5) は伸ばし続けず、{n5} と {n7} を繋ぐ経過音・スライドに使います。"
      }
    },
    dorian: {
      semis: [0, 2, 3, 5, 7, 9, 10],
      characterSemis: [3, 9],
      relOffset: 10, relSuffix: " Major", relType: { ko: "모체 메이저 키", en: "Parent Key", ja: "親スケール" },
      chordsSpec: [[0, "m7"], [5, "7"], [2, "m7"], [3, "maj7"]],
      progSpec: [[0, "m7"], [5, "7"], [0, "m7"]],
      summary: {
        ko: "마이너 기반이지만 ♮6도({n9})가 들어가 펑크·산타나 록·재즈에서 사랑받는 세련된 모드입니다.",
        en: "Soulful minor mode brightened by its natural 6th ({n9}) — essential for funk, fusion, and Santana-style jams.",
        ja: "マイナー骨格に長6度({n9})を含む、ファンク・フュージョン・ロック定番の洗練されたモードです。"
      },
      expansion: {
        ko: "{n0} 마이너 펜타토닉 위에 핵심 특징음 ♮6({n9})와 2({n2})만 얹으면 바로 도리안 사운드가 됩니다.",
        en: "Simply add ♮6 ({n9}) and 2 ({n2}) to your {n0} Minor Pentatonic boxes to sound distinctly Dorian.",
        ja: "{n0}マイナーペンタに特性音 ♮6({n9}) と 2({n2}) を足すだけで即ドリアンサウンドになります。"
      },
      tip: {
        ko: "팁: 반주에 {n0}m7 → {n5}7(IV7) 코드가 나오면 ♮6도({n9})를 의도적으로 강조해 보세요.",
        en: "Tip: Target the signature ♮6 ({n9}) against {n0}m7 → {n5}7 vamps to highlight the Dorian lift.",
        ja: "ヒント: {n0}m7 → {n5}7 の進行で特性音の ♮6({n9}) を強調するとドリアンらしさが際立ちます。"
      }
    },
    phrygian: {
      semis: [0, 1, 3, 5, 7, 8, 10],
      characterSemis: [1, 8],
      relOffset: 8, relSuffix: " Major", relType: { ko: "모체 메이저 키", en: "Parent Key", ja: "親スケール" },
      chordsSpec: [[0, "m"], [1, "maj7"], [10, "m"], [8, ""]],
      progSpec: [[0, "m"], [1, ""], [0, "m"]],
      summary: {
        ko: "루트 바로 반음 위 b2({n1})가 스패니시·플라멩코·다크 메탈의 긴박한 분위기를 즉시 자아냅니다.",
        en: "Dark, exotic mode defined by the ominous half-step b2 ({n1}) directly above root {n0}.",
        ja: "ルート直上の b2({n1}) がスパニッシュ・フラメンコ・メタルの鋭い緊張感を生むモードです。"
      },
      expansion: {
        ko: "b2({n1}) → 1({n0}) 반음 하행 리프가 프리지안 사운드를 가장 직관적으로 각인시킵니다.",
        en: "Emphasize {n1} (b2) pulling down into {n0} (1) against an open {n0} pedal drone.",
        ja: "開放弦ペダルに乗せて {n1}(b2) → {n0}(1) の半音解決を繰り返すのが王道です。"
      },
      tip: {
        ko: "팁: {n0} 오픈현/페달음 사이로 b2({n1})와 b3({n3})를 번갈아 치면 강렬한 메탈·스패니시 리프가 됩니다.",
        en: "Tip: Pedal on root {n0} while weaving {n1} (b2) and {n3} (b3) for instant Spanish or metal riffs.",
        ja: "ヒント: ルート{n0}を刻みながら b2({n1}) と b3({n3}) を絡めると強烈なリフになります。"
      }
    },
    lydian: {
      semis: [0, 2, 4, 6, 7, 9, 11],
      characterSemis: [6, 11],
      relOffset: 7, relSuffix: " Major", relType: { ko: "모체 메이저 키", en: "Parent Key", ja: "親スケール" },
      chordsSpec: [[0, "maj7"], [2, ""], [11, "m"], [9, "m7"]],
      progSpec: [[0, "maj7"], [2, ""], [0, "maj7"]],
      summary: {
        ko: "메이저 4도를 반음 올린 #4({n6})가 특징인 몽환적이고 영화음악·스티브 바이 스타일의 모드입니다.",
        en: "Dreamy, luminous major mode featuring the raised #4 ({n6}) — beloved in film scores and Vai-style solos.",
        ja: "4度を半音上げた #4({n6}) が特徴の、映画音楽やフュージョンで愛される浮遊感あるモードです。"
      },
      expansion: {
        ko: "메이저의 4도 피해야 할 음(Avoid Note)을 #4({n6})로 바꿔 어떤 멜로디도 공중에 뜬 듯 맑게 울립니다.",
        en: "Replaces the Major scale's avoid note with #4 ({n6}), giving major chords a shimmering #11 shimmer.",
        ja: "メジャースケールのアボイドノートが #4({n6}) になり、maj7(#11) の澄んだ響きが得られます。"
      },
      tip: {
        ko: "팁: {n0}maj7 반주 위에서 {n6}(#4)를 길게 끌거나 5도({n7})로 반음 슬라이드해 보세요.",
        en: "Tip: Sustain #4 ({n6}) or slide {n6} ↔ {n7} gently over a static {n0}maj7 pad.",
        ja: "ヒント: {n0}maj7上で #4({n6}) を伸ばしたり {n7}(5) へ半音スライドさせると幻想的に響きます。"
      }
    },
    mixolydian: {
      semis: [0, 2, 4, 5, 7, 9, 10],
      characterSemis: [4, 10],
      relOffset: 5, relSuffix: " Major", relType: { ko: "모체 메이저 키", en: "Parent Key", ja: "親スケール" },
      chordsSpec: [[0, "7"], [10, ""], [5, ""], [7, "m7"]],
      progSpec: [[0, "7"], [10, ""], [5, ""], [0, "7"]],
      summary: {
        ko: "메이저 스케일에 b7({n10})이 결합되어 펑키·블루지한 도미넌트 록 사운드를 내는 모드입니다.",
        en: "Combines a bright major 3rd ({n4}) with a bluesy b7 ({n10}); essential for classic rock, funk, and dominant vamps.",
        ja: "長3度({n4})の明るさと短7度({n10})のブルージーさが同居する、ロック＆ファンクの定番モードです。"
      },
      expansion: {
        ko: "장3도({n4})와 단7도({n10})의 트라이톤 쌍이 {n0}7(도미넌트 세븐스) 코드의 뼈대를 이룹니다.",
        en: "Targets the {n4}(3)–{n10}(b7) tritone core directly matching a {n0}7 dominant chord.",
        ja: "{n4}(3) と {n10}(b7) が {n0}7 コードの要であるガイドトーンになります。"
      },
      tip: {
        ko: "팁: {n0}7 리프에서 단3도({n3})에서 장3도({n4})로 해머링한 뒤 b7({n10})으로 마무리해 보세요.",
        en: "Tip: Hammer {n3}(b3)→{n4}(3) and drop into {n10}(b7) for classic funk-rock groove.",
        ja: "ヒント: {n3}→{n4} へハンマリングし、{n10}(b7) で締めるとファンキーなロックリックになります。"
      }
    },
    locrian: {
      semis: [0, 1, 3, 5, 6, 8, 10],
      characterSemis: [1, 6],
      relOffset: 1, relSuffix: " Major", relType: { ko: "모체 메이저 키", en: "Parent Key", ja: "親スケール" },
      chordsSpec: [[0, "m7b5"], [5, "m7"], [10, "m"], [1, "maj7"]],
      progSpec: [[0, "m7b5"], [5, "7"], [10, "m7"]],
      summary: {
        ko: "b2({n1})와 b5({n6})가 결합되어 하프 디미니쉬(m7b5) 코드 위에서 어둡고 긴장감 있게 울리는 7번째 모드입니다.",
        en: "Dark 7th mode anchored by b2 ({n1}) and b5 ({n6}), matching half-diminished (m7b5) ii chords in minor keys.",
        ja: "b2({n1}) と b5({n6}) がハーフディミニッシュ(m7b5)コード上で緊張感を生む第7モードです。"
      },
      expansion: {
        ko: "1-b3-b5-b7({n0}·{n3}·{n6}·{n10}) m7b5 코드톤을 중심으로 b2({n1})를 경과음으로 쓰면 퓨전·재즈 색채가 삽니다.",
        en: "Center phrases around the {n0}-{n3}-{n6}-{n10} (m7b5) core before resolving to the minor V7.",
        ja: "{n0}・{n3}・{n6}・{n10} のm7b5アルペジオを軸にすると整理して歌えます。"
      },
      tip: {
        ko: "팁: 마이너 키 ii–V–i 진행의 ii°({n0}m7b5) 코드에서 b5({n6})를 명확히 짚어 보세요.",
        en: "Tip: Target the flat 5th ({n6}) directly over {n0}m7b5 before stepping into V7.",
        ja: "ヒント: マイナーii-V-iの {n0}m7b5 上で b5({n6}) を明確に鳴らしましょう。"
      }
    },
    phrygian_dom: {
      semis: [0, 1, 4, 5, 7, 8, 10],
      characterSemis: [1, 4],
      relOffset: 5, relSuffix: "m", relType: { ko: "모체 하모닉 마이너", en: "Parent Harm. Min", ja: "親ハーモニックマイナー" },
      chordsSpec: [[0, "7"], [1, "maj7"], [8, ""], [10, "m"]],
      progSpec: [[0, "7"], [1, ""], [0, "7"]],
      summary: {
        ko: "하모닉 마이너의 5번째 모드로, 장3도({n4})와 b2({n1}) 사이의 증2도 간격이 스패니시·네오클래시컬·메탈 풍을 만듭니다.",
        en: "5th mode of Harmonic Minor blending major 3rd ({n4}) with exotic b2 ({n1}) for Spanish, neo-classical, and metal leads.",
        ja: "ハーモニックマイナー第5モード。長3度({n4})とb2({n1})の間隔が情熱的・ネオクラシカルな響きを生みます。"
      },
      expansion: {
        ko: "단7도({n10})와 장3도({n4}) 덕분에 도미넌트 {n0}7 코드 위에서 강렬하게 어울립니다.",
        en: "Its 3rd ({n4}) and b7 ({n10}) fit seamlessly over dominant {n0}7 vamps resolving to {n5}m.",
        ja: "長3度({n4})と短7度({n10})により、{n0}7 ドミナントコード上で鮮やかに決まります。"
      },
      tip: {
        ko: "팁: {n1}(b2)→{n4}(3)로 이어지는 3프렛 이국적 도약을 페달 톤과 함께 쳐 보세요.",
        en: "Tip: Leap boldly between {n1} (b2) and {n4} (3) over a low {n0} pedal drone.",
        ja: "ヒント: ルートを刻みながら {n1}(b2) と {n4}(3) のエキゾチックな跳躍を鳴らしてみましょう。"
      }
    },
    lydian_dom: {
      semis: [0, 2, 4, 6, 7, 9, 10],
      characterSemis: [6, 10],
      relOffset: 7, relSuffix: "m Melodic", relType: { ko: "모체 멜로딕 마이너", en: "Parent Mel. Min", ja: "親メロディックマイナー" },
      chordsSpec: [[0, "7"], [2, "7"], [10, "maj7"]],
      progSpec: [[0, "7"], [5, "maj7"], [0, "7"]],
      summary: {
        ko: "리디안의 #4({n6})와 믹솔리디안의 b7({n10})이 합쳐진 퓨전·재즈 대리 도미넌트 핵심 스케일입니다.",
        en: "Combines Lydian's raised #4/{#11} ({n6}) with dominant b7 ({n10}) — essential for jazz fusion and tritone subs.",
        ja: "リディアンの #4({n6}) と b7({n10}) が融合した、フュージョンや裏コード定番のスケールです。"
      },
      expansion: {
        ko: "회피할 4도 음이 없어 {n0}7(#11) 코드 위에서 모든 음이 매끄럽게 울립니다.",
        en: "Zero avoid notes: pitch {n6} (#11) rings cleanly right alongside {n0}7.",
        ja: "アボイドノートがなく、{n0}7(#11) コード上で全ての音がクリアに鳴ります。"
      },
      tip: {
        ko: "팁: bII7 대리 코드나 멈춰 있지 않는 펑크·퓨전 {n0}7 브레이크에서 #4({n6})를 강조해 보세요.",
        en: "Tip: Highlight #4 ({n6}) over non-resolving dominant 7th vamps or bII7 tritone substitutions.",
        ja: "ヒント: 解決しない7thコードや裏コード上で #4({n6}) を響かせると都会的になります。"
      }
    },
    altered: {
      semis: [0, 1, 3, 4, 6, 8, 10],
      characterSemis: [1, 3, 6, 8],
      relOffset: 1, relSuffix: "m Melodic", relType: { ko: "모체 멜로딕 마이너", en: "Parent Mel. Min", ja: "親メロディックマイナー" },
      chordsSpec: [[0, "7#9"], [5, "maj7"], [5, "m7"]],
      progSpec: [[7, "m7"], [0, "7"], [5, "maj7"]],
      summary: {
        ko: "V7 코드에서 I로 해결되기 직전 b9·#9·b5·#5 모든 변화 텐션을 총동원해 극적인 긴장을 주는 슈퍼 로크리안 스케일입니다.",
        en: "Super Locrian scale packing b9 ({n1}), #9 ({n3}), b5 ({n6}), and #5 ({n8}) around the 3rd & b7 for peak V7 tension.",
        ja: "V7上で b9・#9・b5・#5 の全オルタードテンションを集約し、劇的な解決感を生むモードです。"
      },
      expansion: {
        ko: "겉보기엔 어려워도 장3도({n4})·b7({n10}) 가이드톤 사이에 변화음을 스쳐 지나가며 I 코드로 해결하는 것이 핵심입니다.",
        en: "Focus on sliding through {n3}(#9) and {n1}(b9) before landing neatly inside the target I chord.",
        ja: "ガイドトーン({n4}・{n10})を意識しつつ #9({n3})→b9({n1}) を経由してトニックへ解決します。"
      },
      tip: {
        ko: "팁: 반음 위 {n1} 멜로딕 마이너 폼 그대로 짚으면 지판에서 얼터드 운지가 즉시 보입니다.",
        en: "Tip: Simply play {n1} Melodic Minor (half step above root {n0}) right over {n0}7!",
        ja: "ヒント: ルートの半音上({n1})のメロディックマイナーを弾けば指板上がすぐ見えます。"
      }
    },
    harmonic_major: {
      semis: [0, 2, 4, 5, 7, 8, 11],
      characterSemis: [4, 8, 11],
      relOffset: 9, relSuffix: "m", relType: { ko: "근친 단조 참고", en: "Related Minor", ja: "関連短調" },
      chordsSpec: [[0, "maj7"], [5, "m"], [7, "7"], [8, "maj7"]],
      progSpec: [[0, "maj7"], [5, "m"], [0, "maj7"]],
      summary: {
        ko: "메이저 스케일의 6도를 반음 내린(b6·{n8}) 몽환적이고 클래시컬·네오소울 IVm 모달 인터체인지 사운드입니다.",
        en: "Major scale with a lowered b6 ({n8}), bridging bright Ionian color with poignant IV minor modal mixture.",
        ja: "メジャーの6度を半音下げた b6({n8}) により、透明感の中に切ない陰影が宿るスケールです。"
      },
      expansion: {
        ko: "IVm({n5}m) 코드가 나오는 메이저 발라드나 시티팝에서 자연스럽게 b6({n8}) 라인을 쓸 수 있습니다.",
        en: "Shine over I → iv minor cadences in ballads and film scores by singing {n8} (b6) → {n7} (5).",
        ja: "I → iv マイナーへの進行で {n8}(b6) → {n7}(5) の動きを使うと美しく歌えます。"
      },
      tip: {
        ko: "팁: 밝은 장7도({n11})와 애절한 b6({n8})의 대비를 살려 프레이즈를 엮어 보세요.",
        en: "Tip: Contrast the luminous major 7th ({n11}) with the wistful b6 ({n8}) falling to 5.",
        ja: "ヒント: 明るい長7度({n11})と哀愁の b6({n8}) の対比を活かしましょう。"
      }
    },
    insen: {
      semis: [0, 1, 5, 7, 10],
      characterSemis: [1, 5],
      relOffset: 10, relSuffix: "m7", relType: { ko: "관련 코드", en: "Chord Match", ja: "対応コード" },
      chordsSpec: [[0, "m7"], [0, "7sus4"], [1, "maj7"]],
      progSpec: [[0, "m7"], [1, "maj7"], [0, "m7"]],
      summary: {
        ko: "1-b2-4-5-b7 5음으로 구성된 일본 전통·모던 퓨전 감성의 신비롭고 여백 있는 펜타토닉(In-Sen)입니다.",
        en: "Japanese 5-note pentatonic (1-b2-4-5-b7) prized by modern fusion & prog guitarists for spacious open intervals.",
        ja: "1-b2-4-5-b7 から成る和風かつモダンフュージョンでも人気の高い陰旋法（インセン）です。"
      },
      expansion: {
        ko: "b2({n1})→1({n0})과 4({n5})→b2({n1})의 독특한 4도·단2도 도약이 색다른 솔로 인상을 줍니다.",
        en: "Wide 4th leaps mixed with the haunting {n1}(b2)→{n0}(1) step break predictable pentatonic habits.",
        ja: "完全4度の跳躍と {n1}(b2)→{n0}(1) の響きで、マンネリ化したペンタ演奏を一新できます。"
      },
      tip: {
        ko: "팁: {n0}m7 또는 {n0}7sus4 뱀프 위에서 해머링·풀오프로 여백을 남겨 치면 매력적입니다.",
        en: "Tip: Let open-sounding 4th and b2 intervals breathe with legato pull-offs over {n0}sus4.",
        ja: "ヒント: {n0}7sus4 上でプリングオフを使い間を空けて弾くと幻想的に響きます。"
      }
    },
    arp_maj7: {
      semis: [0, 4, 7, 11],
      characterSemis: [4, 11],
      relOffset: 4, relSuffix: "m", relType: { ko: "상단 트라이어드", en: "Upper Triad", ja: "上部トライアド" },
      chordsSpec: [[0, "maj7"], [2, "m7"], [7, "7"]],
      progSpec: [[2, "m7"], [7, "7"], [0, "maj7"]],
      summary: {
        ko: "{n0}maj7 코드의 핵심 4음(1·3·5·7)만 지판 전체에서 추적하는 아르페지오 맵입니다.",
        en: "Pure {n0}maj7 arpeggio map (1-3-5-7) across the neck — essential for melodic chord-tone soloing.",
        ja: "{n0}maj7 のコードトーン4音(1・3・5・7)だけを指板全体で可視化するアルペジオマップです。"
      },
      expansion: {
        ko: "스케일 박스를 외운 다음 1-3-5-7 코드톤 위에 착지하면 솔로의 완성도가 단번에 올라갑니다.",
        en: "Pair this map with {n0} Major/Lydian scales so every phrase locks straight onto the harmony.",
        ja: "スケール内からこの4音を着地点に選ぶだけで、ソロの説得力が劇的に上がります。"
      },
      tip: {
        ko: "팁: 3음({n4})과 7음({n11})만 연결해 가도 반주 코드가 선명하게 들립니다.",
        en: "Tip: Connect 3rd ({n4}) and 7th ({n11}) across boxes to outline chord changes cleanly.",
        ja: "ヒント: 3度({n4})と7度({n11})を繋ぐだけでもコードの輪郭がはっきり浮かび上がります。"
      }
    },
    arp_min7: {
      semis: [0, 3, 7, 10],
      characterSemis: [3, 10],
      relOffset: 3, relSuffix: " Major", relType: { ko: "상단 메이저", en: "Upper Triad", ja: "上部トライアド" },
      chordsSpec: [[0, "m7"], [5, "7"], [10, "maj7"]],
      progSpec: [[0, "m7"], [5, "7"], [10, "maj7"]],
      summary: {
        ko: "{n0}m7 코드의 4음(1·b3·5·b7) 지판 지도입니다. R&B·네오소울·재즈 스탠다드의 기본 축입니다.",
        en: "{n0}m7 chord-tone arpeggio map (1-b3-5-b7) anchoring jazz ii-7, neo-soul, and minor funk.",
        ja: "{n0}m7 のコードトーン(1・b3・5・b7)マップ。R&B・ネオソウル・ジャズの軸になります。"
      },
      expansion: {
        ko: "상단 3음({n3}·{n7}·{n10})이 바로 나란한 조 {n3} 메이저 트라이어드와 일치합니다.",
        en: "Notice the top three notes ({n3}-{n7}-{n10}) form a crisp {n3} Major triad right inside {n0}m7!",
        ja: "上3音({n3}・{n7}・{n10})は {n3} メジャートライアドそのものであり、横移動にも便利です。"
      },
      tip: {
        ko: "팁: 루트 대신 b3({n3})부터 아르페지오를 시작하면 단번에 세련된 라인이 됩니다.",
        en: "Tip: Start your arpeggio runs from b3 ({n3}) or b7 ({n10}) instead of always hitting the root first.",
        ja: "ヒント: ルートではなく b3({n3}) や b7({n10}) からアルペジオを始めると一気にプロっぽくなります。"
      }
    },
    arp_dom7: {
      semis: [0, 4, 7, 10],
      characterSemis: [4, 10],
      relOffset: 4, relSuffix: "dim", relType: { ko: "내부 디미니쉬", en: "Inner Dim", ja: "内包ディミニッシュ" },
      chordsSpec: [[0, "7"], [5, "maj7"], [5, "m7"]],
      progSpec: [[0, "7"], [5, "7"], [0, "7"]],
      summary: {
        ko: "{n0}7 도미넌트 코드의 추진력 있는 트라이톤(3·b7)과 1·5도를 표시한 아르페지오 지판입니다.",
        en: "{n0}7 dominant arpeggio map (1-3-5-b7) highlighting the {n4}↔{n10} guide-tone tritone across the neck.",
        ja: "{n0}7 の1・3・5・b7を示し、推進力の源となるトライトーン({n4}↔{n10})を掴みやすくします。"
      },
      expansion: {
        ko: "블루스의 I7·IV7·V7 체인지나 재즈 V7→I 해결 라인을 그릴 때 가장 확실한 이정표가 됩니다.",
        en: "Track the 3rd ({n4}) moving to the next chord's 7th or root during 12-bar blues turnarounds.",
        ja: "ブルース進行や V7→I のコードチェンジを的確に表現する際の道標になります。"
      },
      tip: {
        ko: "팁: b3({n3})를 살짝 밀어 장3도({n4})로 들어가며 1-3-5-b7을 타고 내려와 보세요.",
        en: "Tip: Slide or curl {n3}→{n4} right into the 3rd, then roll down 5–b7–1.",
        ja: "ヒント: {n3}→{n4} へ滑らせて長3度を捉え、5・b7・1と降りるのが王道です。"
      }
    },
    arp_m7b5: {
      semis: [0, 3, 6, 10],
      characterSemis: [6, 10],
      relOffset: 3, relSuffix: "m", relType: { ko: "상단 마이너", en: "Upper Minor", ja: "上部マイナー" },
      chordsSpec: [[0, "m7b5"], [5, "7"], [10, "m7"]],
      progSpec: [[0, "m7b5"], [5, "7"], [10, "m7"]],
      summary: {
        ko: "마이너 ii–V–i 진행의 첫 단추인 {n0}m7b5(하프 디미니쉬) 1·b3·b5·b7 지판 지도입니다.",
        en: "{n0}m7b5 half-diminished arpeggio (1-b3-b5-b7) — your compass for minor ii–V–i jazz & fusion.",
        ja: "マイナーii-V-iの要、{n0}m7b5(ハーフディミニッシュ)の1・b3・b5・b7アルペジオ地図です。"
      },
      expansion: {
        ko: "상단 3음({n3}·{n6}·{n10})은 {n3} 마이너 트라이어드이므로 단조 트라이어드 손폼을 그대로 재활용할 수 있습니다.",
        en: "Notes {n3}-{n6}-{n10} form a {n3} minor triad, letting you reuse simple minor triad grips!",
        ja: "上3音({n3}・{n6}・{n10})は {n3}マイナートライアドそのものなので簡単に覚えられます。"
      },
      tip: {
        ko: "팁: b5({n6})가 다음 V7 코드의 3음/b9과 반음으로 연결되는 흐름을 눈으로 익히세요.",
        en: "Tip: Watch how b5 ({n6}) resolves smoothly downward during the V7 bar that follows.",
        ja: "ヒント: b5({n6}) が次のV7へ滑らかに繋がるポジションを指板上で追いましょう。"
      }
    },
    arp_dim7: {
      semis: [0, 3, 6, 9],
      characterSemis: [3, 6, 9],
      relOffset: 3, relSuffix: "dim7", relType: { ko: "대칭 전위", en: "Symmetry (3F)", ja: "3フレット対称" },
      chordsSpec: [[0, "dim7"], [1, "m7"], [7, "7"]],
      progSpec: [[0, "dim7"], [1, "m7"], [7, "7"]],
      summary: {
        ko: "단3도(3프렛) 간격 대칭 구조(1·b3·b5·bb7)를 이루는 디미니쉬 7th 경과 아르페지오입니다.",
        en: "Symmetric diminished 7th arpeggio repeating identically every 3 frets (1-b3-b5-bb7).",
        ja: "すべて3フレット(短3度)間隔の対称構造を持つディミニッシュ7thアルペジオです。"
      },
      expansion: {
        ko: "어떤 폼이든 3프렛씩 그대로 옆으로 밀어도 같은 구성음이 유지되어 프렛보드 이동에 탁월합니다.",
        en: "Shift any diminished 7th shape up or down 3 frets repeatedly — all notes stay in the exact same chord!",
        ja: "どのポジションも3フレットずらすだけで同じ構成音になり、ダイナミックな縦横移動に最適です。"
      },
      tip: {
        ko: "팁: 스윕이나 2-1-2 스트링 스키핑 패턴을 3프렛씩 평행 이동하며 연습해 보세요.",
        en: "Tip: Slide a compact 4-note dim7 motif up 3 frets at a time for dramatic neoclassical climbs.",
        ja: "ヒント: 4音のディミニッシュ形をそのまま3フレットずつ平行移動させると劇的です。"
      }
    }
  };

  const CHORD_META = {
    major: {
      semis: [0, 4, 7],
      labelSuffix: "",
      characterSemis: [4],
      soloScales: {
        ko: ["{n0} 메이저 펜타토닉", "{n0} 아이오니안", "{n0} 리디안"],
        en: ["{n0} Major Pentatonic", "{n0} Major (Ionian)", "{n0} Lydian"],
        ja: ["{n0} メジャーペンタトニック", "{n0} メジャー", "{n0} リディアン"]
      },
      chordsSpec: [[0, ""], [5, ""], [7, ""], [9, "m"]],
      progSpec: [[0, ""], [7, ""], [9, "m"], [5, ""]],
      summary: {
        ko: "근음(1·{n0}), 장3도(3·{n4}), 완전5도(5·{n7}) 3음으로 구성된 가장 밝고 안정된 기본 3화음입니다.",
        en: "Foundational bright major triad built from Root ({n0}), Major 3rd ({n4}), and Perfect 5th ({n7}).",
        ja: "ルート({n0})・長3度({n4})・完全5度({n7})から成る明るく安定した基本の3和音です。"
      },
      expansion: {
        ko: "장3도({n4})가 코드의 밝은 색깔을 정하며, 멜로디로 {n0}·{n4}·{n7} 코드톤을 짚으면 탄탄합니다.",
        en: "Major 3rd ({n4}) defines the cheerful character; target {n0}, {n4}, or {n7} for airtight melodies.",
        ja: "長3度({n4})が明るさの決め手。ソロでも {n0}・{n4}・{n7} を狙うと安定します。"
      },
      tip: {
        ko: "팁: 보이싱의 3음({n4})이 깨끗이 울리는지 확인하고, 전주/솔로엔 {n0} 메이저 펜타토닉을 써보세요.",
        en: "Tip: Keep the Major 3rd ({n4}) ringing clearly and pair with {n0} Major Pentatonic over this chord.",
        ja: "ヒント: 3度({n4})が濁らず鳴っているか確認し、ソロには{n0}メジャーペンタを合わせましょう。"
      }
    },
    minor: {
      semis: [0, 3, 7],
      labelSuffix: "m",
      characterSemis: [3],
      soloScales: {
        ko: ["{n0} 마이너 펜타토닉", "{n0} 내추럴 마이너", "{n0} 도리안"],
        en: ["{n0} Minor Pentatonic", "{n0} Natural Minor", "{n0} Dorian"],
        ja: ["{n0} マイナーペンタトニック", "{n0} ナチュラルマイナー", "{n0} ドリアン"]
      },
      chordsSpec: [[0, "m"], [5, "m"], [7, "m"], [3, ""]],
      progSpec: [[0, "m"], [8, ""], [3, ""], [10, ""]],
      summary: {
        ko: "근음(1·{n0}), 단3도(b3·{n3}), 완전5도(5·{n7})로 이루어진 서정적이고 차분한 마이너 3화음입니다.",
        en: "Melancholic minor triad combining Root ({n0}), Minor 3rd ({n3}), and Perfect 5th ({n7}).",
        ja: "ルート({n0})・短3度({n3})・完全5度({n7})で構成される叙情的なマイナー3和音です。"
      },
      expansion: {
        ko: "장3도보다 반음 낮은 b3({n3})가 애절한 분위기를 만들며, 나란한 조는 {n3} Major입니다.",
        en: "b3 ({n3}) creates the minor mood and doubles as the tonic of its Relative Major ({n3} Major).",
        ja: "b3({n3}) が哀愁を生み、平行長調は {n3} メジャーになります。"
      },
      tip: {
        ko: "팁: 아르페지오에서 b3({n3}) 음을 살짝 비브라토하면 감정 전달력이 배가됩니다.",
        en: "Tip: Lean slightly into b3 ({n3}) when arpeggiating, or solo freely with {n0} Minor Pentatonic.",
        ja: "ヒント: アルペジオで b3({n3}) に軽くビブラートをかけると表情が豊かになります。"
      }
    },
    dom7: {
      semis: [0, 4, 7, 10],
      labelSuffix: "7",
      characterSemis: [4, 10],
      soloScales: {
        ko: ["{n0} 믹솔리디안", "{n0} 블루스", "{n0} 마이너 펜타토닉"],
        en: ["{n0} Mixolydian", "{n0} Blues", "{n0} Minor Pentatonic"],
        ja: ["{n0} ミクソリディアン", "{n0} ブルース", "{n0} マイナーペンタ"]
      },
      chordsSpec: [[0, "7"], [5, "7"], [7, "7"], [0, ""]],
      progSpec: [[0, "7"], [5, "7"], [0, "7"], [7, "7"]],
      summary: {
        ko: "장3도({n4})와 단7도({n10})의 트라이톤(감5도) 긴장이 다음 코드로 밀어주는 블루스·펑크 핵심 7화음입니다.",
        en: "Built on 1-3-5-b7 ({n0}-{n4}-{n7}-{n10}). The {n4}↔{n10} tritone drives forward blues and funk tension.",
        ja: "長3度({n4})と短7度({n10})のトライトーンが推進力を生む、ブルース・ファンク必須の7thコードです。"
      },
      expansion: {
        ko: "3음({n4})과 b7음({n10}) 두 음(가이드 톤)만 잡아도 도미넌트 사운드가 완벽히 살아납니다.",
        en: "Even just hitting the 3rd ({n4}) and b7 ({n10}) guide tones outlines the full dominant harmony.",
        ja: "3度({n4})と b7({n10}) の2音（ガイドトーン）だけでもセブンスの響きが成立します。"
      },
      tip: {
        ko: "팁: 솔로에서는 {n0} 믹솔리디안이나 {n0} 블루스 스케일로 b3({n3})→3({n4}) 뉘앙스를 섞어 보세요.",
        en: "Tip: Mix {n0} Blues and {n0} Mixolydian, bending {n3}(b3) just up into {n4}(3).",
        ja: "ヒント: {n0}ブルースやミクソリディアンで b3({n3})→3({n4}) のニュアンスを混ぜましょう。"
      }
    },
    maj7: {
      semis: [0, 4, 7, 11],
      labelSuffix: "maj7",
      characterSemis: [4, 11],
      soloScales: {
        ko: ["{n0} 아이오니안 (메이저)", "{n0} 리디안", "{n0} 메이저 펜타토닉"],
        en: ["{n0} Major (Ionian)", "{n0} Lydian", "{n0} Major Pentatonic"],
        ja: ["{n0} メジャー (アイオニアン)", "{n0} リディアン", "{n0} メジャーペンタ"]
      },
      chordsSpec: [[0, "maj7"], [2, "m7"], [7, "7"], [9, "m7"]],
      progSpec: [[2, "m7"], [7, "7"], [0, "maj7"]],
      summary: {
        ko: "1-3-5-7({n0}·{n4}·{n7}·{n11})로 이루어진 맑고 로맨틱한 재즈·발라드·시티팝 대표 코드입니다.",
        en: "Lush 1-3-5-7 voicing ({n0}-{n4}-{n7}-{n11}) prized in jazz, neo-soul, ballads, and city pop.",
        ja: "1-3-5-7({n0}・{n4}・{n7}・{n11})から成る透明感あるジャズ・バラード・シティポップ定番コードです。"
      },
      expansion: {
        ko: "장7도({n11})와 루트({n0})의 반음 어우러짐이 포근하고 세련된 여운을 만듭니다.",
        en: "The gentle major-7th color tone ({n11}) softens the bright triad into an open, dreamy sound.",
        ja: "長7度({n11})の柔らかい響きがトライアドに洗練された余韻を加えます。"
      },
      tip: {
        ko: "팁: 멜로디 끝음으로 루트 대신 장7도({n11})나 3음({n4})에 멈추면 훨씬 세련되게 들립니다.",
        en: "Tip: Try resting phrases on the 7th ({n11}) or 3rd ({n4}) instead of the root for a jazzier feel.",
        ja: "ヒント: フレーズの着地点をルートではなく長7度({n11})や3度({n4})にすると都会的に響きます。"
      }
    },
    min7: {
      semis: [0, 3, 7, 10],
      labelSuffix: "m7",
      characterSemis: [3, 10],
      soloScales: {
        ko: ["{n0} 도리안", "{n0} 마이너 펜타토닉", "{n0} 내추럴 마이너"],
        en: ["{n0} Dorian", "{n0} Minor Pentatonic", "{n0} Natural Minor"],
        ja: ["{n0} ドリアン", "{n0} マイナーペンタトニック", "{n0} ナチュラルマイナー"]
      },
      chordsSpec: [[0, "m7"], [5, "7"], [5, "m7"], [7, "m7"]],
      progSpec: [[0, "m7"], [5, "7"], [10, "maj7"]],
      summary: {
        ko: "마이너 3화음에 부드러운 b7({n10})을 더해 네오소울·R&B·재즈 ii-V-I에서 빠지지 않는 코드입니다.",
        en: "Smooth minor 7th chord (1-b3-5-b7: {n0}-{n3}-{n7}-{n10}), central to R&B, neo-soul, and jazz ii–V–I.",
        ja: "マイナーに柔らかな短7度({n10})を加えた、R&B・ネオソウル・ジャズ ii–V–I 必須コードです。"
      },
      expansion: {
        ko: "b3({n3})와 b7({n10})이 감각적인 분위기를 만들며, 12키 {n0} 도리안/마이너 펜타토닉과 찰떡입니다.",
        en: "b3 ({n3}) + b7 ({n10}) create warm minor richness that pairs naturally with {n0} Dorian or Minor Pentatonic.",
        ja: "b3({n3}) と b7({n10}) の組み合わせは {n0} ドリアンやマイナーペンタと相性抜群です。"
      },
      tip: {
        ko: "팁: 코드 톤 {n3}(b3)와 {n10}(b7)을 왼손 해머링으로 꾸며 주면 세련된 리듬 기타가 됩니다.",
        en: "Tip: Hammer-on onto b3 ({n3}) or b7 ({n10}) inside the chord grip for classic R&B embellishments.",
        ja: "ヒント: コードを押さえながら b3({n3}) や b7({n10}) へハンマリングするとR&B風になります。"
      }
    },
    power5: {
      semis: [0, 7],
      labelSuffix: "5",
      characterSemis: [7],
      soloScales: {
        ko: ["{n0} 마이너 펜타토닉", "{n0} 믹솔리디안", "{n0} 프리지안"],
        en: ["{n0} Minor Pentatonic", "{n0} Mixolydian", "{n0} Phrygian"],
        ja: ["{n0} マイナーペンタ", "{n0} ミクソリディアン", "{n0} フリジアン"]
      },
      chordsSpec: [[0, "5"], [5, "5"], [7, "5"], [10, "5"]],
      progSpec: [[0, "5"], [10, "5"], [5, "5"], [0, "5"]],
      summary: {
        ko: "3음 없이 근음({n0})과 완전5도({n7})만으로 이루어져 디스토션에서도 탁하지 않고 묵직한 록·메탈 파워 코드입니다.",
        en: "No 3rd — just Root ({n0}) and Fifth ({n7}), keeping high-gain rock and punk riffs tight and punchy.",
        ja: "3度を省いたルート({n0})と5度({n7})のみの構成で、歪ませても濁らないロック・メタル必須コードです。"
      },
      expansion: {
        ko: "장/단조 색채를 가르는 3음이 비어 있어 메이저/마이너 스케일 어디에도 겹쳐 쓰기 좋습니다.",
        en: "Ambiguous Major/Minor quality lets soloists switch freely between Minor Pentatonic and Major riffs.",
        ja: "長調・短調の決定音がないため、メジャー/マイナーどちらのソロにも自在に合わせられます。"
      },
      tip: {
        ko: "팁: 검지·약지·소지로 1-5-8 옥타브 폼을 잡으면서 나머지 줄을 검지 배로 깔끔히 뮤트하세요.",
        en: "Tip: Use the underside of your index finger to cleanly mute unused treble strings during tight strums.",
        ja: "ヒント: 人差し指の腹で余弦をしっかりミュートするとタイトなリフが刻めます。"
      }
    },
    sus2: {
      semis: [0, 2, 7],
      labelSuffix: "sus2",
      characterSemis: [2],
      soloScales: {
        ko: ["{n0} 메이저 펜타토닉", "{n0} 아이오니안", "{n0} 도리안"],
        en: ["{n0} Major Pentatonic", "{n0} Ionian", "{n0} Dorian"],
        ja: ["{n0} メジャーペンタ", "{n0} メジャー", "{n0} ドリアン"]
      },
      chordsSpec: [[0, "sus2"], [5, ""], [7, "sus4"]],
      progSpec: [[0, "sus2"], [5, "maj7"], [7, ""]],
      summary: {
        ko: "3음 대신 장2도({n2})를 올려 맑고 탁 트인 어쿠스틱·모던 팝의 서정적 여백을 만드는 서스펜디드 코드입니다.",
        en: "Replaces the 3rd with a shimmering Major 2nd ({n2}), giving open, modern acoustic clarity.",
        ja: "3度の代わりに長2度({n2})を置き、澄んで開放的な広がりを生むサスペンデッドコードです。"
      },
      expansion: {
        ko: "2음({n2})에서 장3도({n4})나 단3도({n3})로 반음·온음 해머링해 주면 감성적인 아르페지오 꾸밈이 됩니다.",
        en: "Hammer softly from 2nd ({n2}) up to 3rd ({n4} or {n3}) for expressive acoustic fills.",
        ja: "2度({n2})から3度({n4}/{n3})へハンマリングすると歌心のあるアルペジオ装飾になります。"
      },
      tip: {
        ko: "팁: {n0}sus2와 일반 메이저/마이너를 번갈아 치면 심심한 스트로크가 즉시 세련돼집니다.",
        en: "Tip: Alternate briefly between {n0}sus2 and regular {n0} chords to add motion to static bars.",
        ja: "ヒント: {n0}sus2 と基本コードを交互に弾くだけで伴奏に美しい動きが出ます。"
      }
    },
    sus4: {
      semis: [0, 5, 7],
      labelSuffix: "sus4",
      characterSemis: [5],
      soloScales: {
        ko: ["{n0} 믹솔리디안", "{n0} 메이저", "{n0} 도리안"],
        en: ["{n0} Mixolydian", "{n0} Major", "{n0} Dorian"],
        ja: ["{n0} ミクソリディアン", "{n0} メジャー", "{n0} ドリアン"]
      },
      chordsSpec: [[0, "sus4"], [0, ""], [5, ""]],
      progSpec: [[0, "sus4"], [0, ""], [5, ""]],
      summary: {
        ko: "3음 대신 완전4도({n5})가 걸려 있어 장3도({n4})로 내려앉으며 해결되기를 바라는 부유감 있는 코드입니다.",
        en: "Substitutes the 3rd with Perfect 4th ({n5}), creating gentle suspended tension eager to resolve to {n4}.",
        ja: "完全4度({n5})の浮遊感が特徴で、長3度({n4})へ解決することで心地よい終止感を生みます。"
      },
      expansion: {
        ko: "특히 도미넌트 V 코드 자리에서 V7sus4 → V7 패턴은 발라드와 R&B에서 빠지지 않는 클리셰입니다.",
        en: "In ballads and Neo-Soul, {n0}7sus4 smoothly precedes {n0}7 before landing on the tonic.",
        ja: "バラードやR&Bでは V7sus4 → V7 の流れが定番の美しいコード連結です。"
      },
      tip: {
        ko: "팁: 4음({n5})을 짚은 새끼·약지를 떼며 {n4}(3음)로 해결하는 오른손·왼손 타이밍을 익혀 보세요.",
        en: "Tip: Release your pinky from {n5} (4th) right into {n4} (3rd) mid-measure for classic acoustic phrasing.",
        ja: "ヒント: 小指/薬指を離して {n5}(4度)→{n4}(3度) へ解決させる動きを練習しましょう。"
      }
    },
    add9: {
      semis: [0, 2, 4, 7],
      labelSuffix: "add9",
      characterSemis: [2, 4],
      soloScales: {
        ko: ["{n0} 메이저 펜타토닉", "{n0} 아이오니안", "{n0} 리디안"],
        en: ["{n0} Major Pentatonic", "{n0} Major", "{n0} Lydian"],
        ja: ["{n0} メジャーペンタ", "{n0} メジャー", "{n0} リディアン"]
      },
      chordsSpec: [[0, "add9"], [7, ""], [9, "m7"], [5, "maj7"]],
      progSpec: [[0, "add9"], [7, ""], [9, "m7"], [5, "add9"]],
      summary: {
        ko: "7음 없이 기본 메이저 3화음에 9음({n2})만 얹어 팝·모던 워십·어쿠스틱에서 가장 맑게 반짝이는 화음입니다.",
        en: "Bright major triad plus a pure 9th ({n2}) without the 7th — a staple in acoustic pop and modern worship.",
        ja: "7度を入れず長3和音に9度({n2})だけを加えた、現代ポップスで最も透明感のあるコードです。"
      },
      expansion: {
        ko: "메이저 펜타토닉의 2음({n2})이 코드 안에 그대로 들어 있어 아르페지오 반주가 매우 듣기 좋습니다.",
        en: "Blends seamlessly with {n0} Major Pentatonic arpeggios; keep the 3rd ({n4}) and 9th ({n2}) separated cleanly.",
        ja: "{n0}メジャーペンタそのままの響きなので、単音アルペジオ弾きと非常に相性が良いです。"
      },
      tip: {
        ko: "팁: 9음({n2})이 3음({n4})과 반음/온음으로 뭉치지 않게 높은 줄에 배치해 울리면 반짝임이 삽니다.",
        en: "Tip: Let the 9th ({n2}) ring on top strings above the 3rd ({n4}) for wide, ringing chime.",
        ja: "ヒント: 9度({n2})を高音弦側に配置すると3度とぶつからず美しく響きます。"
      }
    },
    maj6: {
      semis: [0, 4, 7, 9],
      labelSuffix: "6",
      characterSemis: [4, 9],
      soloScales: {
        ko: ["{n0} 메이저 펜타토닉", "{n0} 아이오니안", "{n0} 리디안"],
        en: ["{n0} Major Pentatonic", "{n0} Ionian", "{n0} Lydian"],
        ja: ["{n0} メジャーペンタ", "{n0} メジャー", "{n0} リディアン"]
      },
      chordsSpec: [[0, "6"], [2, "m7"], [7, "7"]],
      progSpec: [[0, "6"], [9, "m7"], [2, "m7"], [7, "7"]],
      summary: {
        ko: "메이저 3화음에 장6도({n9})를 더해 maj7보다 따뜻하고 빈티지한 스윙·보사노바 감성을 냅니다.",
        en: "Adds warm Major 6th ({n9}) to the triad for vintage swing, bossa nova, and classic tonic stability.",
        ja: "長3和音に長6度({n9})を加え、maj7よりも温かみのあるジャズ・ボサノバの響きを作ります。"
      },
      expansion: {
        ko: "구성음이 {n9}m7과 동일해, 메이저 멜로디에서 7도({n11})가 부딪힐 때 안정적인 대리 화음으로 씁니다.",
        en: "Shares the exact notes of {n9}m7 and serves as a rock-solid tonic chord under melody root notes.",
        ja: "構成音は {n9}m7 と共通。メロディがトニックのルートを伸ばす際の安定した響きとして重宝します。"
      },
      tip: {
        ko: "팁: 4-5-6음 패싱이나 메이저 6th-9th 폼으로 재즈 콤핑을 연습할 때 필수적인 그립입니다.",
        en: "Tip: Try toggling between {n0}maj7 and {n0}6 across chords in classic jazz ballads.",
        ja: "ヒント: ジャズバッキングで {n0}maj7 と {n0}6 を行き来すると自然な内声の動きが出ます。"
      }
    },
    min6: {
      semis: [0, 3, 7, 9],
      labelSuffix: "m6",
      characterSemis: [3, 9],
      soloScales: {
        ko: ["{n0} 도리안", "{n0} 멜로딕 마이너"],
        en: ["{n0} Dorian", "{n0} Melodic Minor"],
        ja: ["{n0} ドリアン", "{n0} メロディックマイナー"]
      },
      chordsSpec: [[0, "m6"], [5, "7"], [7, "7"]],
      progSpec: [[0, "m6"], [5, "7"], [0, "m6"]],
      summary: {
        ko: "단3도({n3})와 장6도({n9})의 트라이톤 매력이 공존하는 집시 재즈·도리안 마이너 토닉 코드입니다.",
        en: "Combines minor 3rd ({n3}) and natural 6th ({n9}) for smoky Django gypsy jazz and cool Dorian minor endings.",
        ja: "短3度({n3})と長6度({n9})が同居する、ジプシージャズやドリアン定番の粋なマイナーコードです。"
      },
      expansion: {
        ko: "내추럴 마이너의 b6 대신 ♮6({n9})를 써서 도리안과 멜로딕 마이너 스케일과 완벽히 맞물립니다.",
        en: "Pairs effortlessly with {n0} Dorian or {n0} Melodic Minor lines over minor tonic bars.",
        ja: "特性音 ♮6({n9}) により {n0}ドリアンやメロディックマイナーと完全に噛み合います。"
      },
      tip: {
        ko: "팁: 마이너 곡 마지막 마디를 m7 대신 {n0}m6로 끝내면 영화 같은 재즈 엔딩이 됩니다.",
        en: "Tip: End minor songs on {n0}m6 instead of plain {n0}m for a noir jazz cadence.",
        ja: "ヒント: マイナー曲の締めくくりを {n0}m6 にすると洗練された大人のエンディングになります。"
      }
    },
    dom9: {
      semis: [0, 2, 4, 7, 10],
      labelSuffix: "9",
      characterSemis: [2, 4, 10],
      soloScales: {
        ko: ["{n0} 믹솔리디안", "{n0} 블루스", "{n0} 리디안 도미넌트"],
        en: ["{n0} Mixolydian", "{n0} Blues", "{n0} Lydian Dominant"],
        ja: ["{n0} ミクソリディアン", "{n0} ブルース", "{n0} リディアンドミナント"]
      },
      chordsSpec: [[0, "9"], [5, "9"], [7, "9"]],
      progSpec: [[0, "9"], [5, "9"], [0, "9"], [7, "9"]],
      summary: {
        ko: "도미넌트 7th에 9음({n2})을 더해 제임스 브라운 펑크·블루스 리듬에서 빠지지 않는 탄력 있는 코드입니다.",
        en: "Dominant 7th enriched with bright 9th ({n2}) — the quintessential James Brown funk and blues rhythm chord.",
        ja: "ドミナント7thに9度({n2})を加えた、ファンクカッティングやブルースに不可欠な弾力ある響きです。"
      },
      expansion: {
        ko: "5번줄 루트 {n0}9 폼을 반 프렛 아래에서 슬라이드해 올리면 전형적인 16비트 펑크 리프가 됩니다.",
        en: "Slide your 5th-string {n0}9 grip up from one fret below for instant funk percussive rhythm.",
        ja: "5弦ルートの9thフォームを半音下からスライドさせると定番のファンクカッティングになります。"
      },
      tip: {
        ko: "팁: 왼손 힘을 살짝 풀어 1~4번줄 스타카토 커팅으로 쳐야 9th 코드의 찰진 맛이 살아납니다.",
        en: "Tip: Relax left-hand grip slightly between strums for snappy staccato funk chops.",
        ja: "ヒント: 押弦を軽く離すミュートを交えて1〜4弦中心にカッティングしましょう。"
      }
    },
    min9: {
      semis: [0, 2, 3, 7, 10],
      labelSuffix: "m9",
      characterSemis: [2, 3, 10],
      soloScales: {
        ko: ["{n0} 도리안", "{n0} 내추럴 마이너", "{n0} 마이너 펜타토닉"],
        en: ["{n0} Dorian", "{n0} Natural Minor", "{n0} Minor Pentatonic"],
        ja: ["{n0} ドリアン", "{n0} ナチュラルマイナー", "{n0} マイナーペンタ"]
      },
      chordsSpec: [[0, "m9"], [5, "13"], [8, "maj7"]],
      progSpec: [[0, "m9"], [5, "7"], [10, "maj9"]],
      summary: {
        ko: "m7 위에 9음({n2})을 얹어 네오소울·Lo-Fi·R&B·모던 재즈에서 가장 감각적으로 쓰이는 풍성한 화음입니다.",
        en: "Lush minor 7th stacked with 9th ({n2}) — the heartbeat of Neo-Soul, Lo-Fi, and modern R&B guitar.",
        ja: "m7に艶やかな9度({n2})を乗せた、ネオソウル・Lo-Fi・モダンR&Bを象徴する洗練されたコードです。"
      },
      expansion: {
        ko: "상단 b3({n3})–5({n7})–b7({n10})–9({n2})는 사실상 {n3}maj7 코드와 겹쳐 세련된 솔로 라인과 이어집니다.",
        en: "Top four tones ({n3}-{n7}-{n10}-{n2}) form a {n3}maj7 chord inside {n0}m9 — great for neo-soul double-stops.",
        ja: "上部構造がそのまま {n3}maj7 になるため、{n3}maj7 アルペジオで美しいソロが弾けます。"
      },
      tip: {
        ko: "팁: 9음({n2})과 b3({n3})의 온음/반음 가까운 울림이 돋보이게 피킹보다 핑거링·엄지 뮤트로 울려 보세요.",
        en: "Tip: Pluck softly with fingers or thumb to savor the silky 9th ({n2}) sitting just under b3 ({n3}).",
        ja: "ヒント: 9度とb3の豊かな倍音を引き出すため、指弾きで優しく鳴らすのがおすすめです。"
      }
    },
    maj9: {
      semis: [0, 2, 4, 7, 11],
      labelSuffix: "maj9",
      characterSemis: [2, 4, 11],
      soloScales: {
        ko: ["{n0} 아이오니안", "{n0} 리디안", "{n0} 메이저 펜타토닉"],
        en: ["{n0} Major (Ionian)", "{n0} Lydian", "{n0} Major Pentatonic"],
        ja: ["{n0} メジャー", "{n0} リディアン", "{n0} メジャーペンタ"]
      },
      chordsSpec: [[0, "maj9"], [2, "m9"], [7, "7"]],
      progSpec: [[2, "m9"], [7, "7"], [0, "maj9"]],
      summary: {
        ko: "장7도({n11})의 포근함에 9음({n2})의 투명한 반짝임을 더한 시티팝·재즈·보사노바 대표 텐션 코드입니다.",
        en: "Pairs lush Major 7th ({n11}) with bright 9th ({n2}) for dreamy City-Pop, bossa nova, and fusion pads.",
        ja: "maj7の柔らかさに9度({n2})の透明感を加えた、シティポップやボサノバの代表的テンションコードです。"
      },
      expansion: {
        ko: "9음({n2})·장3도({n4})·5도({n7})·장7도({n11})가 사실상 {n4}m7(iii7) 아르페지오가 되어 서정적 라인을 만듭니다.",
        en: "The upper notes ({n4}-{n7}-{n11}-{n2}) equal {n4}m7, giving effortless melodic arpeggios.",
        ja: "上4音は {n4}m7 と同じ構成音になるため、優雅なアルペジオが簡単に組み立てられます。"
      },
      tip: {
        ko: "팁: 1-3-7-9 4음만 부드럽게 아르페지오해도 5도 없이 맑고 도시적인 톤이 완성됩니다.",
        en: "Tip: Arpeggiate 1–3–7–9 softly to get clear city-pop shimmer without muddy low frequencies.",
        ja: "ヒント: 5度を省いた1-3-7-9のアルペジオにすると濁りのない都会的な響きになります。"
      }
    },
    dom7sharp9: {
      semis: [0, 3, 4, 7, 10],
      labelSuffix: "7#9",
      characterSemis: [3, 4, 10],
      soloScales: {
        ko: ["{n0} 얼터드", "{n0} 블루스", "{n0} 마이너 펜타토닉"],
        en: ["{n0} Altered", "{n0} Blues", "{n0} Minor Pentatonic"],
        ja: ["{n0} オルタード", "{n0} ブルース", "{n0} マイナーペンタ"]
      },
      chordsSpec: [[0, "7#9"], [5, "9"], [7, "9"]],
      progSpec: [[0, "7#9"], [5, "9"], [0, "7#9"]],
      summary: {
        ko: "지미 헨드릭스(Purple Haze)와 스티브 레이 본의 상징으로, 장3도({n4}) 위에 #9({n3}·b3)이 동시에 부딪히는 강렬한 코드입니다.",
        en: "The iconic Hendrix chord combining Major 3rd ({n4}) underneath an edgy raised #9 ({n3}) blues bite.",
        ja: "ジミ・ヘンドリックスで有名な、長3度({n4})の上に鋭い #9({n3}) が重なる攻撃的ブルースロックコードです。"
      },
      expansion: {
        ko: "코드 자체에 장3도({n4})와 단3도({n3})가 공존하므로 마이너 펜타토닉 솔로를 마음껏 얹을 수 있습니다.",
        en: "Because it already carries the #9 ({n3}), full {n0} Minor Pentatonic and Blues licks roar right on top.",
        ja: "#9({n3}) を含むため、そのまま {n0}マイナーペンタやブルーススケールが力強く乗ります。"
      },
      tip: {
        ko: "팁: 높은 #9음({n3})이 가장 먼저 귓가에 꽂히도록 업스트로크나 강세를 실어 쳐 보세요.",
        en: "Tip: Accent the top #9 string cleanly with a sharp upstroke or staccato jab.",
        ja: "ヒント: 最高音側の #9({n3}) が際立つよう歯切れよくピッキングしましょう。"
      }
    },
    m7b5: {
      semis: [0, 3, 6, 10],
      labelSuffix: "m7b5",
      characterSemis: [6, 10],
      soloScales: {
        ko: ["{n0} 로크리안", "{n0} 아르페지오 m7b5"],
        en: ["{n0} Locrian", "{n0} m7b5 Arpeggio"],
        ja: ["{n0} ロクリアン", "{n0} m7b5 アルペジオ"]
      },
      chordsSpec: [[0, "m7b5"], [5, "7"], [10, "m7"]],
      progSpec: [[0, "m7b5"], [5, "7"], [10, "m7"]],
      summary: {
        ko: "완전5도를 반음 내린 b5({n6})가 쓸쓸하고 신비로운 긴장을 만들어, 단조 ii–V–i 진행의 첫 코드로 필수적입니다.",
        en: "Half-diminished chord (1-b3-b5-b7) delivering poignant tension as the ii chord in minor ii–V–i cadences.",
        ja: "減5度(b5・{n6})が切ない緊張感を生み、マイナー ii-V-i 進行の起点となるハーフディミニッシュです。"
      },
      expansion: {
        ko: "보사노바·발라드·재즈 스탠다드에서 마이너 키 해결을 예고하는 가장 우아한 다리 역할을 합니다.",
        en: "Bossa nova and jazz ballads rely on {n0}m7b5 → {n5}7 to pivot dramatically into minor keys.",
        ja: "ボサノバやジャズバラードでマイナーへの転調や終止を予告する上品な橋渡しコードです。"
      },
      tip: {
        ko: "팁: 다음 코드({n5}7)로 넘어갈 때 5번/6번줄 루트를 밟고 2~4번줄 내성 변화만 최소화해 보세요.",
        en: "Tip: Move smoothly from {n0}m7b5 to {n5}7♭9 with minimal finger motion in the upper strings.",
        ja: "ヒント: 次の {n5}7 コードへ上声部の指使いを最小限に動かして繋ぐ練習が効果的です。"
      }
    },
    dim7: {
      semis: [0, 3, 6, 9],
      labelSuffix: "dim7",
      characterSemis: [6, 9],
      soloScales: {
        ko: ["{n0} 디미니쉬 아르페지오", "{n11} 하모닉 마이너"],
        en: ["{n0} dim7 Arpeggio", "{n11} Harmonic Minor"],
        ja: ["{n0} dim7 アルペジオ", "{n11} ハーモニックマイナー"]
      },
      chordsSpec: [[0, "dim7"], [1, "m7"], [11, "7"]],
      progSpec: [[0, ""], [0, "dim7"], [2, "m7"]],
      summary: {
        ko: "4음이 모두 단3도(3프렛) 등간격으로 쌓여 반음 위/아래 코드 사이를 극적으로 연결해 주는 경과 화음입니다.",
        en: "Symmetric stack of minor 3rds (1-b3-b5-bb7) used as a dramatic chromatic passing chord.",
        ja: "すべての構成音が短3度(3フレット)間隔で並んだ、劇的な半音パッシングに使う対称コードです。"
      },
      expansion: {
        ko: "예를 들어 C → C#dim7 → Dm7처럼 베이스가 반음씩 오를 때 드라마틱한 시네마틱 연결감을 줍니다.",
        en: "Slip {n0}dim7 between I and ii (or IV and #iv° → V) to lift bass motion smoothly upward.",
        ja: "C → C#dim7 → Dm7 のようにベースを半音上昇させる繋ぎに使うと一気にドラマチックになります。"
      },
      tip: {
        ko: "팁: 잡은 그립 그대로 3프렛씩 위로 옮겨 쳐 보면 4개 구성음 순서만 바뀐 똑같은 코드가 울립니다.",
        en: "Tip: Slide any dim7 grip up 3 frets repeatedly — all inversions stay harmonic.",
        ja: "ヒント: フォームを変えずに3フレットずつ上げ下げすると同じコードの転回形になります。"
      }
    }
  };

  function getScaleTheory(rootPc, scaleId, lang) {
    const L = UI_STRINGS[lang] ? lang : "en";
    const meta = SCALE_META[scaleId] || SCALE_META.minor_pent;
    const scaleNotes = meta.semis.map(semi => ({
      semi,
      pc: mod12(rootPc + semi),
      name: noteName(rootPc + semi),
      deg: DEGREE_LABELS[semi] || String(semi)
    }));

    const relRoot = mod12(rootPc + meta.relOffset);
    const relName = noteName(relRoot) + meta.relSuffix;
    const backingChords = meta.chordsSpec.map(([off, suf]) => noteName(rootPc + off) + suf);
    const progression = meta.progSpec.map(([off, suf]) => noteName(rootPc + off) + suf).join(" – ");

    return {
      mode: "scale",
      rootPc,
      scaleId,
      semis: meta.semis,
      extraBlueSemi: meta.extraBlueSemi !== undefined ? meta.extraBlueSemi : null,
      characterSemis: meta.characterSemis || [],
      notes: scaleNotes,
      formulaStr: scaleNotes.map(n => n.deg).join("-"),
      stepStr: stepString(meta.semis),
      relativeBadge: `${meta.relType[L]}: ${relName}`,
      backingChords,
      progression,
      summary: fmtTpl(meta.summary[L], rootPc),
      expansion: fmtTpl(meta.expansion[L], rootPc),
      tip: fmtTpl(meta.tip[L], rootPc),
      soloScales: []
    };
  }

  function getChordTheory(rootPc, chordTypeVal, voicing, lang) {
    const L = UI_STRINGS[lang] ? lang : "en";
    const meta = CHORD_META[chordTypeVal] || CHORD_META.major;
    const chordNotes = meta.semis.map(semi => ({
      semi,
      pc: mod12(rootPc + semi),
      name: noteName(rootPc + semi),
      deg: DEGREE_LABELS[semi] || String(semi)
    }));

    const chordName = `${noteName(rootPc)}${meta.labelSuffix}`;
    const backingChords = meta.chordsSpec.map(([off, suf]) => noteName(rootPc + off) + suf);
    const progression = meta.progSpec.map(([off, suf]) => noteName(rootPc + off) + suf).join(" – ");
    const soloScales = meta.soloScales[L].map(s => fmtTpl(s, rootPc));

    let tipTxt = fmtTpl(meta.tip[L], rootPc);
    if (voicing && voicing.name) {
      const vLabel = L === "ko"
        ? ` [${voicing.name} 보이싱 폼]`
        : (L === "ja" ? ` [${voicing.name} フォーム]` : ` [${voicing.name}]`);
      tipTxt += vLabel;
    }

    return {
      mode: "chord",
      rootPc,
      chordTypeVal,
      chordName,
      semis: meta.semis,
      extraBlueSemi: null,
      characterSemis: meta.characterSemis || [],
      notes: chordNotes,
      formulaStr: chordNotes.map(n => n.deg).join("-"),
      stepStr: chordNotes.map(n => n.name).join(" · "),
      relativeBadge: `${UI_STRINGS[L].lblSoloScales}: ${soloScales[0]}`,
      backingChords,
      progression,
      soloScales,
      summary: fmtTpl(meta.summary[L], rootPc),
      expansion: fmtTpl(meta.expansion[L], rootPc),
      tip: tipTxt
    };
  }

  function analyzeNoteInContext(opts) {
    const lang = UI_STRINGS[opts.lang] ? opts.lang : "en";
    const ui = UI_STRINGS[lang];
    const theory = opts.theory;
    const rootPc = opts.rootPc;
    const notePc = mod12(opts.notePc);
    const semi = mod12(notePc - rootPc);
    const deg = DEGREE_LABELS[semi] || String(semi);
    const noteStr = noteName(notePc);
    const octave = (typeof opts.midi === "number" && Number.isFinite(opts.midi))
      ? (Math.floor(opts.midi / 12) - 1)
      : "";
    const displayNote = octave !== "" ? `${noteStr}${octave}` : noteStr;
    const intervalTitle = (INTERVAL_NAMES[lang] && INTERVAL_NAMES[lang][semi]) || deg;
    const inContext = theory.semis.includes(semi);

    let role = ui.roleTension;
    let stabilityPct = 55;
    let descKey = "descInScale";

    if (semi === 0) {
      role = ui.roleRoot;
      stabilityPct = 98;
      descKey = "descRoot";
    } else if (semi === 7 && inContext) {
      role = ui.roleFifth;
      stabilityPct = 90;
      descKey = "descFifth";
    } else if (!inContext) {
      role = ui.roleOutside;
      stabilityPct = 22;
      descKey = "descOutside";
    } else if (theory.mode === "chord") {
      role = (semi === 10 || semi === 11) ? ui.roleGuide7 : ui.roleColor;
      stabilityPct = (semi === 3 || semi === 4) ? 86 : 78;
      descKey = "descChordTone";
    } else if (semi === 6 && opts.scaleId === "blues") {
      role = ui.roleBlue;
      stabilityPct = 38;
      descKey = "descBlue";
    } else if (semi === 9 && opts.scaleId === "dorian") {
      role = ui.roleModal;
      stabilityPct = 72;
      descKey = "descDorian6";
    } else if (semi === 1 && opts.scaleId === "phrygian") {
      role = ui.roleModal;
      stabilityPct = 44;
      descKey = "descPhrygian2";
    } else if (semi === 6 && opts.scaleId === "lydian") {
      role = ui.roleModal;
      stabilityPct = 70;
      descKey = "descLydian4";
    } else if (semi === 11 && opts.scaleId === "harmonic_minor") {
      role = ui.roleModal;
      stabilityPct = 48;
      descKey = "descHarmonic7";
    } else if (semi === 3) {
      role = ui.roleColor;
      stabilityPct = 80;
      descKey = "descThirdMinor";
    } else if (semi === 4) {
      role = ui.roleColor;
      stabilityPct = 84;
      descKey = "descThirdMajor";
    } else if (semi === 10) {
      role = ui.roleGuide7;
      stabilityPct = 74;
      descKey = "descSeventhDom";
    } else if (semi === 11) {
      role = ui.roleGuide7;
      stabilityPct = 68;
      descKey = "descSeventhMaj";
    } else {
      role = ui.roleTension;
      stabilityPct = 58;
      descKey = "descInScale";
    }

    // Find nearest scale/chord note for outside tone resolution suggestion
    let nearestSemi = 0;
    let bestDist = 99;
    theory.semis.forEach(sVal => {
      const d = Math.min(Math.abs(sVal - semi), 12 - Math.abs(sVal - semi));
      if (d > 0 && d < bestDist) {
        bestDist = d;
        nearestSemi = sVal;
      }
    });
    const nearestLabel = `${noteName(rootPc + nearestSemi)}(${DEGREE_LABELS[nearestSemi]})`;

    let explanation = fmtTpl(ui[descKey] || ui.descInScale, rootPc)
      .replace(/\{deg\}/g, deg)
      .replace(/\{note\}/g, noteStr)
      .replace(/\{near\}/g, nearestLabel)
      .replace(/\{chordName\}/g, theory.chordName || (noteName(rootPc) + " Chord"));

    // Build recommended next target notes (always distinct from current semi)
    const nextMoves = [];
    if (semi !== 0) {
      nextMoves.push({ pc: rootPc, deg: "1", note: noteName(rootPc), label: `→ ${noteName(rootPc)}(1) ${ui.resolveCenter}`, cls: "root" });
    }
    if (semi !== 7 && theory.semis.includes(7)) {
      const p5 = mod12(rootPc + 7);
      nextMoves.push({ pc: p5, deg: "5", note: noteName(p5), label: `→ ${noteName(p5)}(5) ${ui.resolveFifth}`, cls: "tone" });
    }
    const thirdSemi = theory.semis.includes(3) ? 3 : (theory.semis.includes(4) ? 4 : null);
    if (thirdSemi !== null && semi !== thirdSemi && nextMoves.length < 2) {
      const p3 = mod12(rootPc + thirdSemi);
      nextMoves.push({ pc: p3, deg: DEGREE_LABELS[thirdSemi], note: noteName(p3), label: `→ ${noteName(p3)}(${DEGREE_LABELS[thirdSemi]}) ${ui.resolveThird}`, cls: "tone" });
    }
    if (!inContext) {
      const pNear = mod12(rootPc + nearestSemi);
      nextMoves.unshift({ pc: pNear, deg: DEGREE_LABELS[nearestSemi], note: noteName(pNear), label: `→ ${nearestLabel} ${ui.resolveNearest}`, cls: "tone" });
    }

    // Location badge (e.g. "3G 5F · ①")
    let locLabel = "";
    if (typeof opts.s === "number" && typeof opts.fret === "number") {
      const strs = opts.strings || [64, 59, 55, 50, 45, 40];
      const strNum = opts.s + 1;
      const openName = strs[opts.s] !== undefined ? noteName(strs[opts.s]) : "";
      const posPart = opts.fret === 0
        ? `${strNum}${openName} · ${ui.openStrShort}`
        : `${strNum}${openName} ${opts.fret}F`;
      const fPart = (opts.finger >= 1 && opts.finger <= 4)
        ? ` · ${["①", "②", "③", "④"][opts.finger - 1]}`
        : "";
      locLabel = posPart + fPart;
    }

    const stabilityLabel = stabilityPct >= 75 ? ui.lblHigh : (stabilityPct >= 52 ? ui.lblMid : ui.lblTension);

    return {
      notePc,
      semi,
      deg,
      displayNote,
      noteStr,
      intervalTitle,
      inContext,
      role,
      stabilityPct,
      stabilityLabel,
      explanation,
      nextMoves: nextMoves.slice(0, 2),
      locLabel
    };
  }

  function buildMiniPianoSvg(theory, activeSemi, onKeyClick) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 280 56");
    svg.setAttribute("class", "theory-piano-svg");
    svg.setAttribute("role", "img");

    const keys = [];
    for (let s = 0; s <= 12; s++) {
      const absPc = mod12(theory.rootPc + s);
      const isBlack = [1, 3, 6, 8, 10].includes(absPc);
      const semi = mod12(s);
      const inSet = theory.semis.includes(semi);
      const isBlueExtra = !inSet && theory.extraBlueSemi === semi;
      let role = "off";
      if (semi === mod12(activeSemi) && activeSemi !== null && activeSemi !== undefined) role = "active";
      else if (semi === 0) role = "root";
      else if (inSet) role = "tone";
      else if (isBlueExtra) role = "blue";

      keys.push({
        semi,
        absPc,
        name: noteName(absPc),
        deg: (inSet || isBlueExtra || role === "active") ? (DEGREE_LABELS[semi] || "") : "",
        black: isBlack,
        role
      });
    }

    const whiteCount = keys.filter(k => !k.black).length;
    const kw = 280 / Math.max(1, whiteCount);
    const whiteXBefore = [];
    let curW = 0;

    // 1. Render White Keys
    keys.forEach((k) => {
      whiteXBefore.push(curW);
      if (k.black) return;

      const x = curW * kw;
      let fill = "#1e2433";
      let stroke = "#0f172a";
      let sw = "1";
      if (k.role === "active") {
        fill = "#facc15"; stroke = "#ffffff"; sw = "1.8";
      } else if (k.role === "root") {
        fill = "#ef4444";
      } else if (k.role === "tone") {
        fill = "#38bdf8";
      } else if (k.role === "blue") {
        fill = "#4c1d95"; stroke = "#a855f7"; sw = "1.2";
      }

      const g = document.createElementNS(ns, "g");
      g.style.cursor = "pointer";
      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("x", (x + 1).toFixed(1));
      rect.setAttribute("y", "2");
      rect.setAttribute("width", (kw - 2).toFixed(1));
      rect.setAttribute("height", "52");
      rect.setAttribute("rx", "4");
      rect.setAttribute("fill", fill);
      rect.setAttribute("stroke", stroke);
      rect.setAttribute("stroke-width", sw);
      if (k.role === "off") rect.setAttribute("opacity", "0.52");
      g.appendChild(rect);

      const tNote = document.createElementNS(ns, "text");
      tNote.setAttribute("x", (x + kw / 2).toFixed(1));
      tNote.setAttribute("y", "40.5");
      tNote.setAttribute("text-anchor", "middle");
      tNote.setAttribute("font-size", k.name.length > 1 ? "8.2" : "9.2");
      tNote.setAttribute("font-weight", "800");
      tNote.setAttribute("fill", k.role === "off" ? "#64748b" : (k.role === "root" ? "#ffffff" : "#090c10"));
      tNote.textContent = k.name;
      g.appendChild(tNote);

      if (k.deg) {
        const tDeg = document.createElementNS(ns, "text");
        tDeg.setAttribute("x", (x + kw / 2).toFixed(1));
        tDeg.setAttribute("y", "50.5");
        tDeg.setAttribute("text-anchor", "middle");
        tDeg.setAttribute("font-size", "7.5");
        tDeg.setAttribute("font-weight", "700");
        tDeg.setAttribute("fill", k.role === "root" ? "#fee2e2" : "#0f172a");
        tDeg.textContent = k.deg;
        g.appendChild(tDeg);
      }

      if (typeof onKeyClick === "function") {
        g.addEventListener("click", () => onKeyClick(k.absPc));
      }
      svg.appendChild(g);
      curW++;
    });

    // 2. Render Black Keys Overlay
    keys.forEach((k, idx) => {
      if (!k.black) return;
      const wIdx = whiteXBefore[idx];
      const bw = Math.min(22, kw * 0.62);
      const x = wIdx * kw - bw * 0.5;
      let fill = "#090b10";
      let stroke = "#334155";
      let sw = "1";
      let dash = "";
      if (k.role === "active") {
        fill = "#facc15"; stroke = "#ffffff"; sw = "1.6";
      } else if (k.role === "root") {
        fill = "#ef4444"; stroke = "#fecaca";
      } else if (k.role === "tone") {
        fill = "#0284c7"; stroke = "#7dd3fc"; sw = "1.2";
      } else if (k.role === "blue") {
        fill = "#1e1b4b"; stroke = "#a855f7"; sw = "1.3"; dash = "2 1.5";
      }

      const g = document.createElementNS(ns, "g");
      g.style.cursor = "pointer";
      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("x", x.toFixed(1));
      rect.setAttribute("y", "2");
      rect.setAttribute("width", bw.toFixed(1));
      rect.setAttribute("height", "30");
      rect.setAttribute("rx", "3");
      rect.setAttribute("fill", fill);
      rect.setAttribute("stroke", stroke);
      rect.setAttribute("stroke-width", sw);
      if (dash) rect.setAttribute("stroke-dasharray", dash);
      g.appendChild(rect);

      if (k.deg && k.role !== "off") {
        const tb = document.createElementNS(ns, "text");
        tb.setAttribute("x", (x + bw / 2).toFixed(1));
        tb.setAttribute("y", "24.5");
        tb.setAttribute("text-anchor", "middle");
        tb.setAttribute("font-size", "7.2");
        tb.setAttribute("font-weight", "800");
        tb.setAttribute("fill", k.role === "active" ? "#090c10" : (k.role === "blue" ? "#e9d5ff" : "#f8fafc"));
        tb.textContent = k.deg;
        g.appendChild(tb);
      }

      if (typeof onKeyClick === "function") {
        g.addEventListener("click", () => onKeyClick(k.absPc));
      }
      svg.appendChild(g);
    });

    return svg;
  }

  global.MusicTheoryCoach = {
    UI_STRINGS,
    noteName,
    getScaleTheory,
    getChordTheory,
    analyzeNoteInContext,
    buildMiniPianoSvg
  };
})(window);
