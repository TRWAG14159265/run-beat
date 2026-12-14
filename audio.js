/* RunBeat Audio Engine — 32-Bar (256-Step, ~90s) Multi-Section Cadence Synthesizer + Seamless .WAV Exporter */

(() => {
  'use strict';

  function midi(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function createNoiseBuffer(ctx, durationSec = 0.4) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // ---- Song Structure: 8 footsteps = 1 bar, 64 footsteps = 8-bar section, 256 footsteps = 32-bar full track (~90s @ 172 BPM) ----
  // Section 0 (Bars  0-7 ): Verse A (Foundational groove)
  // Section 1 (Bars  8-15): Verse B / Build (Harmonic turn + brighter counter-melody + snare build)
  // Section 2 (Bars 16-23): Chorus / Drop (Euphoric new progression + soaring 8-bar lead melody)
  // Section 3 (Bars 24-31): Bridge / Breather -> Riser (Airy breakdown with steady pulse -> riser back to Bar 0)

  // ---- Curated Built-in Real Running Tracks (Modern CC BY 4.0 + Classical PD / CC BY-SA 3.0) ----
  const BUILTIN_TRACKS = [
    // Group 1: Modern Rock & Electronic (Kevin MacLeod, incompetech.com, CC BY 4.0)
    {
      id: 'track_exhilarate',
      category: 'modern',
      title: 'Exhilarate',
      icon: '🎸',
      tag: '熱血搖滾',
      desc: '真實電吉他＋鼓組推進（原速 170 BPM）',
      url: './tracks/exhilarate.mp3',
      origBpm: 170,
      artist: 'Kevin MacLeod',
      license: 'CC BY 4.0',
      source: 'incompetech.com'
    },
    {
      id: 'track_blown_away',
      category: 'modern',
      title: 'Blown Away',
      icon: '⚡',
      tag: '龐克電音',
      desc: '高能強勁合成器節拍（原速 170 BPM）',
      url: './tracks/blown-away.mp3',
      origBpm: 170,
      artist: 'Kevin MacLeod',
      license: 'CC BY 4.0',
      source: 'incompetech.com'
    },
    {
      id: 'track_boogie_party',
      category: 'modern',
      title: 'Boogie Party',
      icon: '🎹',
      tag: '搖滾藍調',
      desc: '4分半輕快爵士鼓與鋼琴（原速 178 BPM）',
      url: './tracks/boogie-party.mp3',
      origBpm: 178,
      artist: 'Kevin MacLeod',
      license: 'CC BY 4.0',
      source: 'incompetech.com'
    },
    {
      id: 'track_captain_scurvy',
      category: 'modern',
      title: 'Captain Scurvy',
      icon: '🚀',
      tag: '躍動電音',
      desc: '彈跳感高頻推進電音（原速 180 BPM）',
      url: './tracks/captain-scurvy.mp3',
      origBpm: 180,
      artist: 'Kevin MacLeod',
      license: 'CC BY 4.0',
      source: 'incompetech.com'
    },
    // Group 2: Fast Classical Masterpieces (Public Domain / CC BY-SA 3.0)
    {
      id: 'track_figaro',
      category: 'classical',
      title: '費加洛婚禮序曲',
      icon: '🎭',
      tag: '莫札特',
      desc: '捷克國家交響樂團・輕盈飛快奔跑感（4:01・PD）',
      url: './tracks/figaro-overture.mp3',
      origBpm: 166,
      artist: 'Czech National Symphony Orchestra (Musopen)',
      license: 'Public Domain',
      source: 'musopen.org / archive.org'
    },
    {
      id: 'track_vivaldi_summer',
      category: 'classical',
      title: '四季・夏〈暴風雨急板〉',
      icon: '⛈️',
      tag: '韋瓦第',
      desc: '弦樂極速風暴・抗逆風推進神曲（2:39・CC BY-SA）',
      url: './tracks/vivaldi-summer-presto.mp3',
      origBpm: 170,
      artist: 'John Harrison & Wichita State Univ. Chamber Players',
      license: 'CC BY-SA 3.0',
      source: 'archive.org'
    },
    {
      id: 'track_turkish_march',
      category: 'classical',
      title: '土耳其進行曲',
      icon: '🎼',
      tag: '莫札特',
      desc: '清脆疾速鋼琴進行曲・拍點俐落（2:47・PD）',
      url: './tracks/turkish-march.mp3',
      origBpm: 168,
      artist: 'Public Domain Piano Recording',
      license: 'Public Domain',
      source: 'archive.org'
    },
    {
      id: 'track_william_tell',
      category: 'classical',
      title: '威廉泰爾序曲・終曲',
      icon: '🎺',
      tag: '羅西尼',
      desc: '美國海軍陸戰隊軍樂隊・號角＋萬馬奔騰（3:31・PD）',
      url: './tracks/william-tell-finale.mp3',
      origBpm: 164,
      artist: 'U.S. Marine Band (2000)',
      license: 'Public Domain (US Gov)',
      source: 'commons.wikimedia.org'
    }
  ];

  const SECTION_LABELS = ['主歌推進 A', '能量升溫 B', '副歌高潮 C', '橋段銜接 D'];

  function getSectionLabel(stepIdx) {
    const sec = Math.floor((stepIdx % 256) / 64);
    return SECTION_LABELS[sec] || SECTION_LABELS[0];
  }

  // =========================================================================
  // 1. SYNTHWAVE (A minor / C major) — 4 distinct 8-bar harmonic & melodic arcs
  // =========================================================================
  const SYNTH_SECTIONS = [
    // Section 0: Verse A — Classic Am -> F -> C -> G (bars 0-3 calm, bars 4-7 wider arp)
    [
      { bass: 45, pad: [57, 60, 64], arp: [69, 72, 76, 81, 76, 72, 76, 79], lead: [0, 0, 0, 0, 0, 0, 0, 0] },
      { bass: 41, pad: [53, 57, 60], arp: [65, 69, 72, 77, 72, 69, 72, 76], lead: [0, 0, 0, 0, 0, 0, 0, 0] },
      { bass: 48, pad: [60, 64, 67], arp: [72, 76, 79, 84, 79, 76, 79, 76], lead: [0, 0, 0, 0, 0, 0, 0, 0] },
      { bass: 43, pad: [55, 59, 62], arp: [67, 71, 74, 79, 74, 71, 74, 76], lead: [0, 0, 0, 0, 0, 0, 0, 0] },
      { bass: 45, pad: [57, 60, 64], arp: [69, 76, 72, 81, 76, 79, 76, 72], lead: [81, 0, 79, 0, 76, 0, 72, 0] },
      { bass: 41, pad: [53, 57, 60], arp: [65, 72, 69, 77, 72, 76, 72, 69], lead: [77, 0, 76, 0, 72, 0, 69, 0] },
      { bass: 48, pad: [60, 64, 67], arp: [72, 79, 76, 84, 79, 83, 79, 76], lead: [76, 0, 79, 0, 84, 0, 83, 0] },
      { bass: 43, pad: [55, 59, 62], arp: [67, 74, 71, 79, 74, 76, 79, 83], lead: [79, 0, 76, 0, 74, 0, 76, 79] }
    ],
    // Section 1: Verse B / Build — Dm -> Am -> F -> G, then Dm -> F -> G -> E7
    [
      { bass: 38, pad: [50, 53, 57, 60], arp: [62, 65, 69, 74, 69, 65, 69, 72], lead: [74, 0, 77, 0, 81, 0, 79, 77] },
      { bass: 45, pad: [57, 60, 64, 67], arp: [69, 72, 76, 81, 76, 72, 76, 79], lead: [76, 0, 72, 0, 76, 0, 79, 0] },
      { bass: 41, pad: [53, 57, 60, 64], arp: [65, 69, 72, 77, 72, 69, 72, 76], lead: [77, 0, 81, 0, 79, 0, 76, 0] },
      { bass: 43, pad: [55, 59, 62, 67], arp: [67, 71, 74, 79, 74, 71, 74, 79], lead: [74, 0, 79, 0, 83, 0, 79, 0] },
      { bass: 38, pad: [50, 53, 57, 60], arp: [62, 69, 65, 74, 69, 72, 74, 77], lead: [81, 0, 79, 77, 74, 0, 77, 81] },
      { bass: 41, pad: [53, 57, 60, 64], arp: [65, 72, 69, 77, 72, 76, 77, 81], lead: [84, 0, 81, 0, 79, 0, 77, 76] },
      { bass: 43, pad: [55, 59, 62, 67], arp: [67, 74, 71, 79, 74, 79, 83, 79], lead: [79, 0, 83, 0, 86, 0, 83, 79] },
      { bass: 40, pad: [52, 56, 59, 64], arp: [64, 68, 71, 76, 71, 76, 80, 83], lead: [83, 80, 83, 0, 88, 0, 86, 84] }
    ],
    // Section 2: Chorus / Drop — Euphoric F -> G -> Em -> Am, then F -> G -> C -> G
    [
      { bass: 41, pad: [53, 57, 60, 64], arp: [65, 69, 72, 77, 81, 77, 72, 76], lead: [81, 0, 84, 0, 88, 0, 86, 84] },
      { bass: 43, pad: [55, 59, 62, 67], arp: [67, 71, 74, 79, 83, 79, 74, 79], lead: [83, 0, 86, 0, 83, 0, 79, 0] },
      { bass: 40, pad: [52, 55, 59, 64], arp: [64, 67, 71, 76, 79, 76, 71, 76], lead: [79, 0, 83, 0, 86, 0, 84, 83] },
      { bass: 45, pad: [57, 60, 64, 69], arp: [69, 72, 76, 81, 84, 81, 76, 79], lead: [81, 0, 76, 0, 81, 0, 84, 0] },
      { bass: 41, pad: [53, 57, 60, 64], arp: [65, 72, 69, 77, 81, 77, 81, 84], lead: [84, 0, 88, 0, 86, 0, 84, 81] },
      { bass: 43, pad: [55, 59, 62, 67], arp: [67, 74, 71, 79, 83, 79, 83, 86], lead: [83, 0, 86, 0, 91, 0, 88, 86] },
      { bass: 48, pad: [60, 64, 67, 72], arp: [72, 76, 79, 84, 88, 84, 79, 76], lead: [84, 0, 88, 0, 84, 0, 79, 0] },
      { bass: 43, pad: [55, 59, 62, 67], arp: [67, 71, 74, 79, 83, 79, 76, 74], lead: [83, 0, 79, 0, 81, 0, 79, 76] }
    ],
    // Section 3: Bridge / Breakdown (bars 0-3 airy) -> Riser (bars 4-7 build back into Verse A)
    [
      { bass: 45, pad: [57, 60, 64, 69], arp: [81, 0, 76, 0, 72, 0, 76, 81], lead: [84, 0, 0, 0, 83, 0, 81, 0] },
      { bass: 43, pad: [55, 59, 62, 67], arp: [79, 0, 74, 0, 71, 0, 74, 79], lead: [79, 0, 0, 0, 76, 0, 79, 0] },
      { bass: 41, pad: [53, 57, 60, 64], arp: [77, 0, 72, 0, 69, 0, 72, 77], lead: [81, 0, 0, 0, 79, 0, 77, 0] },
      { bass: 40, pad: [52, 56, 59, 64], arp: [76, 0, 71, 0, 68, 0, 71, 76], lead: [76, 0, 0, 0, 80, 0, 83, 0] },
      { bass: 41, pad: [53, 57, 60, 64], arp: [65, 69, 72, 77, 72, 77, 81, 77], lead: [77, 0, 81, 0, 84, 0, 81, 0] },
      { bass: 43, pad: [55, 59, 62, 67], arp: [67, 71, 74, 79, 74, 79, 83, 79], lead: [79, 0, 83, 0, 86, 0, 83, 0] },
      { bass: 45, pad: [57, 60, 64, 67], arp: [69, 72, 76, 81, 76, 81, 84, 81], lead: [81, 0, 84, 0, 88, 0, 84, 0] },
      { bass: 43, pad: [55, 59, 62, 67], arp: [67, 71, 74, 79, 83, 86, 83, 79], lead: [83, 0, 86, 84, 83, 0, 79, 76] }
    ]
  ];

  // =========================================================================
  // 2. SUNNY HOUSE (C major / A minor) — 4 bright 8-bar sections
  // =========================================================================
  const HOUSE_SECTIONS = [
    // Section 0: Verse A — Fmaj7 -> G6 -> Em7 -> Am7 x2
    [
      { bass: 41, stab: [65, 69, 72, 76], melody: [0, 0, 76, 0, 0, 72, 0, 0] },
      { bass: 43, stab: [67, 71, 74, 76], melody: [0, 0, 74, 0, 0, 71, 0, 0] },
      { bass: 40, stab: [64, 67, 71, 74], melody: [0, 0, 71, 0, 0, 74, 0, 0] },
      { bass: 45, stab: [69, 72, 76, 79], melody: [0, 0, 76, 0, 79, 0, 76, 0] },
      { bass: 41, stab: [65, 69, 72, 76], melody: [81, 0, 79, 0, 76, 0, 72, 0] },
      { bass: 43, stab: [67, 71, 74, 76], melody: [79, 0, 76, 0, 74, 0, 71, 0] },
      { bass: 40, stab: [64, 67, 71, 74], melody: [76, 0, 74, 0, 71, 0, 74, 76] },
      { bass: 45, stab: [69, 72, 76, 79], melody: [79, 0, 81, 0, 79, 0, 76, 0] }
    ],
    // Section 1: Verse B / Lift — Dm9 -> G13 -> Cmaj7 -> Am7, then Dm9 -> Em7 -> Fmaj7 -> G6
    [
      { bass: 38, stab: [62, 65, 69, 72, 76], melody: [77, 0, 76, 0, 72, 0, 74, 0] },
      { bass: 43, stab: [67, 71, 74, 76, 79], melody: [79, 0, 76, 0, 74, 0, 79, 0] },
      { bass: 48, stab: [64, 67, 71, 72, 76], melody: [84, 0, 83, 0, 79, 0, 76, 0] },
      { bass: 45, stab: [64, 69, 72, 76], melody: [81, 0, 79, 0, 76, 0, 79, 0] },
      { bass: 38, stab: [62, 65, 69, 72, 76], melody: [77, 0, 81, 0, 79, 0, 76, 0] },
      { bass: 40, stab: [64, 67, 71, 74], melody: [79, 0, 83, 0, 79, 0, 76, 0] },
      { bass: 41, stab: [65, 69, 72, 76], melody: [81, 0, 84, 0, 81, 0, 79, 76] },
      { bass: 43, stab: [67, 71, 74, 79], melody: [83, 0, 86, 0, 83, 79, 83, 86] }
    ],
    // Section 2: Sunny Chorus Drop — Cmaj7 -> G6 -> Am7 -> Fmaj7, then Cmaj7 -> G6 -> Fmaj7 -> G6
    [
      { bass: 48, stab: [64, 67, 71, 76], melody: [88, 0, 86, 0, 84, 0, 79, 84] },
      { bass: 43, stab: [67, 71, 74, 76], melody: [86, 0, 83, 0, 79, 0, 83, 0] },
      { bass: 45, stab: [64, 69, 72, 76], melody: [84, 0, 81, 0, 79, 0, 81, 84] },
      { bass: 41, stab: [65, 69, 72, 76], melody: [81, 0, 79, 0, 76, 0, 79, 0] },
      { bass: 48, stab: [64, 67, 71, 76], melody: [84, 0, 88, 0, 91, 0, 88, 86] },
      { bass: 43, stab: [67, 71, 74, 79], melody: [86, 0, 83, 0, 86, 0, 83, 79] },
      { bass: 41, stab: [65, 69, 72, 76], melody: [81, 0, 84, 0, 88, 0, 84, 81] },
      { bass: 43, stab: [67, 71, 74, 79], melody: [83, 0, 86, 0, 83, 0, 79, 76] }
    ],
    // Section 3: Tropical Breather (bars 0-3) -> Upbeat Riser (bars 4-7)
    [
      { bass: 45, stab: [60, 64, 69, 72], melody: [76, 0, 0, 79, 0, 0, 81, 0] },
      { bass: 41, stab: [60, 65, 69, 72], melody: [77, 0, 0, 76, 0, 0, 72, 0] },
      { bass: 48, stab: [60, 64, 67, 71], melody: [76, 0, 0, 79, 0, 0, 84, 0] },
      { bass: 43, stab: [59, 62, 67, 71], melody: [79, 0, 0, 76, 0, 0, 74, 0] },
      { bass: 38, stab: [62, 65, 69, 72], melody: [74, 0, 77, 0, 81, 0, 77, 0] },
      { bass: 40, stab: [64, 67, 71, 74], melody: [76, 0, 79, 0, 83, 0, 79, 0] },
      { bass: 41, stab: [65, 69, 72, 76], melody: [77, 0, 81, 0, 84, 0, 81, 0] },
      { bass: 43, stab: [67, 71, 74, 79], melody: [79, 0, 83, 0, 86, 83, 79, 76] }
    ]
  ];

  // =========================================================================
  // 3. LIQUID DnB (D minor / F major) — 4 energetic 8-bar sections
  // =========================================================================
  const DNB_SECTIONS = [
    // Section 0: Liquid Flow — Dm -> Bb -> F -> C x2
    [
      { bass: 38, pad: [50, 53, 57, 60], lead: [74, 77, 81, 77, 74, 72, 74, 77] },
      { bass: 34, pad: [46, 50, 53, 57], lead: [70, 74, 77, 81, 77, 74, 70, 74] },
      { bass: 41, pad: [53, 57, 60, 64], lead: [77, 81, 84, 81, 77, 76, 74, 72] },
      { bass: 36, pad: [48, 52, 55, 59], lead: [72, 76, 79, 84, 79, 76, 74, 76] },
      { bass: 38, pad: [50, 53, 57, 60], lead: [81, 77, 74, 77, 81, 84, 81, 77] },
      { bass: 34, pad: [46, 50, 53, 57], lead: [77, 74, 70, 74, 77, 81, 77, 74] },
      { bass: 41, pad: [53, 57, 60, 64], lead: [81, 84, 86, 84, 81, 77, 76, 77] },
      { bass: 36, pad: [48, 52, 55, 59], lead: [79, 76, 72, 76, 79, 81, 79, 76] }
    ],
    // Section 1: Momentum Build — Gm -> Dm -> Bb -> C, then Gm -> Bb -> C -> A7
    [
      { bass: 43, pad: [55, 58, 62, 65], lead: [79, 0, 82, 0, 86, 82, 79, 77] },
      { bass: 38, pad: [50, 53, 57, 60], lead: [74, 0, 77, 0, 81, 77, 74, 72] },
      { bass: 34, pad: [46, 50, 53, 57], lead: [77, 0, 81, 0, 82, 81, 77, 74] },
      { bass: 36, pad: [48, 52, 55, 60], lead: [79, 0, 84, 0, 81, 79, 76, 72] },
      { bass: 43, pad: [55, 58, 62, 65], lead: [82, 79, 82, 86, 84, 82, 79, 77] },
      { bass: 34, pad: [46, 50, 53, 57], lead: [81, 77, 81, 84, 82, 81, 77, 74] },
      { bass: 36, pad: [48, 52, 55, 60], lead: [84, 79, 84, 86, 84, 81, 79, 76] },
      { bass: 45, pad: [52, 57, 61, 64], lead: [81, 85, 88, 85, 81, 85, 88, 91] }
    ],
    // Section 2: Euphoric Liquid Drop — Bb -> C -> Dm -> Am, then Bb -> C -> F -> C
    [
      { bass: 34, pad: [50, 53, 58, 62], lead: [86, 0, 84, 82, 81, 0, 77, 81] },
      { bass: 36, pad: [52, 55, 60, 64], lead: [84, 0, 81, 0, 79, 0, 81, 84] },
      { bass: 38, pad: [53, 57, 62, 65], lead: [86, 0, 89, 0, 86, 84, 81, 77] },
      { bass: 45, pad: [52, 57, 60, 64], lead: [81, 0, 84, 0, 81, 0, 79, 76] },
      { bass: 34, pad: [50, 53, 58, 62], lead: [82, 0, 86, 0, 89, 86, 84, 82] },
      { bass: 36, pad: [52, 55, 60, 64], lead: [84, 0, 88, 0, 91, 88, 86, 84] },
      { bass: 41, pad: [53, 57, 60, 65], lead: [89, 0, 86, 0, 84, 0, 81, 77] },
      { bass: 36, pad: [52, 55, 60, 64], lead: [84, 0, 81, 0, 79, 0, 76, 79] }
    ],
    // Section 3: Atmospheric Breakdown (bars 0-3) -> Riser (bars 4-7)
    [
      { bass: 38, pad: [50, 53, 57, 62], lead: [81, 0, 0, 77, 0, 0, 74, 0] },
      { bass: 36, pad: [48, 52, 55, 60], lead: [79, 0, 0, 76, 0, 0, 72, 0] },
      { bass: 34, pad: [46, 50, 53, 58], lead: [77, 0, 0, 74, 0, 0, 70, 0] },
      { bass: 45, pad: [48, 52, 57, 60], lead: [76, 0, 0, 79, 0, 0, 81, 0] },
      { bass: 34, pad: [46, 50, 53, 58], lead: [74, 77, 81, 77, 82, 81, 77, 74] },
      { bass: 36, pad: [48, 52, 55, 60], lead: [76, 79, 84, 79, 86, 84, 79, 76] },
      { bass: 38, pad: [50, 53, 57, 62], lead: [77, 81, 86, 81, 89, 86, 81, 77] },
      { bass: 45, pad: [52, 57, 61, 64], lead: [81, 85, 88, 85, 88, 85, 81, 79] }
    ]
  ];

  // Cached soft tube-overdrive curve for Hot-Blooded Rock guitar
  let _rockDriveCurve = null;
  function getRockDriveCurve() {
    if (_rockDriveCurve) return _rockDriveCurve;
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(x * 3.6);
    }
    _rockDriveCurve = curve;
    return curve;
  }

  // =========================================================================
  // 4. HOT-BLOODED ROCK (J-Rock / Anime Running Rock, E minor / G major)
  // =========================================================================
  const ROCK_SECTIONS = [
    // Section 0: Verse A — Palm-muted driving Em -> C -> G -> D x2
    [
      { bass: 40, chord: 52, riff: [64, 0, 67, 0, 71, 0, 67, 0] },
      { bass: 36, chord: 48, riff: [67, 0, 72, 0, 71, 0, 67, 0] },
      { bass: 43, chord: 55, riff: [71, 0, 74, 0, 71, 0, 67, 0] },
      { bass: 38, chord: 50, riff: [69, 0, 74, 0, 73, 0, 69, 71] },
      { bass: 40, chord: 52, riff: [76, 0, 74, 71, 76, 0, 79, 0] },
      { bass: 36, chord: 48, riff: [79, 0, 76, 72, 76, 0, 74, 0] },
      { bass: 43, chord: 55, riff: [74, 0, 79, 0, 83, 0, 79, 76] },
      { bass: 38, chord: 50, riff: [74, 0, 78, 0, 81, 0, 78, 74] }
    ],
    // Section 1: Pre-Chorus / Build — C -> D -> Bm -> Em, then C -> D -> D -> B7
    [
      { bass: 36, chord: 48, riff: [76, 0, 79, 0, 84, 0, 83, 79] },
      { bass: 38, chord: 50, riff: [78, 0, 81, 0, 86, 0, 83, 81] },
      { bass: 35, chord: 47, riff: [79, 0, 78, 0, 74, 0, 78, 79] },
      { bass: 40, chord: 52, riff: [76, 0, 71, 0, 76, 0, 79, 0] },
      { bass: 36, chord: 48, riff: [79, 0, 84, 0, 83, 0, 79, 76] },
      { bass: 38, chord: 50, riff: [81, 0, 86, 0, 83, 0, 81, 78] },
      { bass: 38, chord: 50, riff: [81, 83, 86, 0, 86, 83, 81, 78] },
      { bass: 35, chord: 47, riff: [79, 78, 75, 78, 79, 83, 87, 83] }
    ],
    // Section 2: Heroic Chorus / Drop — C -> D -> G -> Em, then C -> D -> G -> D
    [
      { bass: 36, chord: 48, riff: [84, 0, 83, 79, 84, 0, 86, 83] },
      { bass: 38, chord: 50, riff: [86, 0, 83, 81, 86, 0, 88, 86] },
      { bass: 43, chord: 55, riff: [83, 0, 79, 0, 83, 86, 83, 79] },
      { bass: 40, chord: 52, riff: [79, 0, 76, 0, 79, 83, 86, 83] },
      { bass: 36, chord: 48, riff: [84, 0, 88, 0, 86, 0, 84, 83] },
      { bass: 38, chord: 50, riff: [86, 0, 90, 0, 88, 0, 86, 83] },
      { bass: 43, chord: 55, riff: [83, 0, 86, 0, 91, 0, 88, 86] },
      { bass: 38, chord: 50, riff: [86, 0, 83, 81, 78, 0, 81, 83] }
    ],
    // Section 3: Guitar Breather (bars 0-3 clean arpeggio) -> Anthem Riser (bars 4-7)
    [
      { bass: 40, chord: 52, riff: [76, 0, 71, 0, 67, 0, 71, 76] },
      { bass: 38, chord: 50, riff: [74, 0, 69, 0, 66, 0, 69, 74] },
      { bass: 36, chord: 48, riff: [72, 0, 67, 0, 64, 0, 67, 72] },
      { bass: 35, chord: 47, riff: [71, 0, 66, 0, 63, 0, 66, 71] },
      { bass: 36, chord: 48, riff: [72, 76, 79, 76, 84, 79, 76, 79] },
      { bass: 38, chord: 50, riff: [74, 78, 81, 78, 86, 81, 78, 81] },
      { bass: 40, chord: 52, riff: [76, 79, 83, 79, 88, 83, 79, 83] },
      { bass: 38, chord: 50, riff: [81, 83, 86, 83, 86, 83, 81, 78] }
    ]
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

  function playCrash(ctx, dest, noiseBuf, t, gainAmt = 0.11) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5200, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainAmt, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + 0.38);
  }

  // Helper: route a node into dest with stereo panning (-1 = Left, +1 = Right)
  function connectPanned(ctx, node, dest, panVal = 0) {
    if (panVal !== 0 && typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, panVal));
      node.connect(p);
      p.connect(dest);
      return p;
    }
    node.connect(dest);
    return node;
  }

  // Distinct Left vs. Right Foot Cadence Cue:
  // - LEFT foot  (even step): Crisp bright high woodblock "喀!" (1046 Hz C6) panned LEFT (-0.68)
  // - RIGHT foot (odd step) : Warm deep low wood-drum  "咚!" (523 Hz C5, full octave lower) panned RIGHT (+0.68)
  // Full-octave pitch & timbre contrast guarantees L/R clarity even with a single earbud;
  // stereo panning makes dual-earbud running effortless!
  function playGuideClick(ctx, dest, t, stepIdx, loud = false, volScale = 1.0) {
    const isDownbeat = (stepIdx % 8) === 0;
    const isLeft = (stepIdx % 2) === 0;
    const pan = isLeft ? -0.68 : 0.68;
    const baseAmp = (loud ? 0.44 : 0.30) * Math.max(0.1, volScale);

    if (isLeft) {
      // LEFT FOOT: Bright crisp high woodblock / rim click ("喀!")
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isDownbeat ? 1175 : 1046.5, t);
      osc.frequency.exponentialRampToValueAtTime(isDownbeat ? 932 : 830, t + 0.036);
      const amp = baseAmp * (isDownbeat ? 1.18 : 1.0);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
      osc.connect(g);
      connectPanned(ctx, g, dest, pan);
      osc.start(t);
      osc.stop(t + 0.055);

      // Subtle bright overtone ping so Left cuts cleanly through loud music
      const hi = ctx.createOscillator();
      const hg = ctx.createGain();
      hi.type = 'sine';
      hi.frequency.setValueAtTime(isDownbeat ? 2093 : 1760, t);
      hg.gain.setValueAtTime(0.001, t);
      hg.gain.linearRampToValueAtTime(amp * 0.38, t + 0.002);
      hg.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
      hi.connect(hg);
      connectPanned(ctx, hg, dest, pan);
      hi.start(t);
      hi.stop(t + 0.034);
    } else {
      // RIGHT FOOT: Warm deeper wood-drum / low bongo ("咚!", full octave lower)
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, t);
      osc.frequency.exponentialRampToValueAtTime(330, t + 0.052);
      const amp = baseAmp * 1.12;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.068);
      osc.connect(g);
      connectPanned(ctx, g, dest, pan);
      osc.start(t);
      osc.stop(t + 0.076);

      // Soft warm body overtone for clear punch on small earbuds
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(660, t);
      body.frequency.exponentialRampToValueAtTime(440, t + 0.024);
      bg.gain.setValueAtTime(0.001, t);
      bg.gain.linearRampToValueAtTime(amp * 0.32, t + 0.002);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
      body.connect(bg);
      connectPanned(ctx, bg, dest, pan);
      body.start(t);
      body.stop(t + 0.034);
    }
  }

  function playBassNote(ctx, dest, t, midiNote, dur, type = 'sawtooth', cutoff = 520, amp = 0.24) {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midi(midiNote), t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff * 1.45, t);
    lp.frequency.exponentialRampToValueAtTime(cutoff * 0.52, t + dur);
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

  function playLeadVoice(ctx, dest, t, midiNote, dur, amp = 0.14, cutoff = 2400, type = 'sawtooth') {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midi(midiNote), t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(450, cutoff * 0.45), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.014);
    g.gain.setValueAtTime(amp * 0.78, Math.max(t + 0.02, t + dur * 0.65));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.025);
  }

  function playPadChord(ctx, dest, t, midiNotes, dur, amp = 0.055, cutoff = 1450) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, t);
    lp.connect(dest);

    for (let i = 0; i < midiNotes.length; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midi(midiNotes[i]), t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.08);
      g.gain.setValueAtTime(amp * 0.85, Math.max(t + 0.09, t + dur - 0.14));
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(lp);
      osc.start(t);
      osc.stop(t + dur + 0.025);
    }
  }

  function playTom(ctx, dest, t, startHz, endHz, amp = 0.42) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(endHz, t + 0.14);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  function playPowerChord(ctx, dest, t, rootMidi, dur, amp = 0.13, cutoff = 2300) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = getRockDriveCurve();
    const cab = ctx.createBiquadFilter();
    cab.type = 'lowpass';
    cab.frequency.setValueAtTime(cutoff, t);
    cab.Q.value = 0.7;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(amp, t + 0.008);
    env.gain.setValueAtTime(amp * 0.78, Math.max(t + 0.015, t + dur * 0.65));
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    shaper.connect(cab);
    cab.connect(env);
    env.connect(dest);

    const intervals = [0, 7, 12]; // Root + 5th + Octave power chord
    for (let i = 0; i < intervals.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midi(rootMidi + intervals[i]), t);
      osc.detune.value = i === 1 ? 4 : (i === 2 ? -4 : 0);
      osc.connect(shaper);
      osc.start(t);
      osc.stop(t + dur + 0.025);
    }
  }

  function playRockLead(ctx, dest, t, midiNote, dur, amp = 0.125, cutoff = 2900) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = getRockDriveCurve();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(800, cutoff * 0.55), t + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.01);
    g.gain.setValueAtTime(amp * 0.82, Math.max(t + 0.02, t + dur * 0.7));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    shaper.connect(lp);
    lp.connect(g);
    g.connect(dest);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(midi(midiNote), t);
    osc1.connect(shaper);
    osc1.start(t);
    osc1.stop(t + dur + 0.025);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(midi(midiNote), t);
    osc2.detune.value = 6;
    osc2.connect(shaper);
    osc2.start(t);
    osc2.stop(t + dur + 0.025);
  }

  // ---- 3:2 Rhythmic Breathing Audio Cue (Inhale 3 steps / Exhale 2 steps) ----
  // Alternating footstrike on exhale every 5 footsteps reduces unilateral impact & lowers HR.
  function scheduleBreath32(ctx, dest, noiseBuf, t, stepIdx, stepDur, volScale = 1.0) {
    const bStep = stepIdx % 5;
    const v = Math.max(0.1, volScale);
    if (bStep === 0) {
      // INHALE (3 steps): gentle upward airy swell + soft warm ascending two-tone chime
      const dur = Math.min(stepDur * 2.55, 1.15);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.4;
      bp.frequency.setValueAtTime(620, t);
      bp.frequency.exponentialRampToValueAtTime(1480, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18 * v, t + dur * 0.35);
      g.gain.linearRampToValueAtTime(0.12 * v, t + dur * 0.8);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(t);
      src.stop(t + dur + 0.02);

      // Soft melodic cue ("吸~") clearly audible even over rock drums
      playSynthPluck(ctx, dest, t, 84, 0.14, 0.105 * v, 'sine');
      playSynthPluck(ctx, dest, t + 0.06, 88, 0.18, 0.095 * v, 'sine');
    } else if (bStep === 3) {
      // EXHALE (2 steps): warm descending airy release + soft downward cue ("呼~")
      const dur = Math.min(stepDur * 1.65, 0.8);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.0;
      bp.frequency.setValueAtTime(1320, t);
      bp.frequency.exponentialRampToValueAtTime(460, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.20 * v, t + 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(t);
      src.stop(t + dur + 0.02);

      playSynthPluck(ctx, dest, t, 79, 0.14, 0.105 * v, 'sine');
      playSynthPluck(ctx, dest, t + 0.06, 74, 0.18, 0.095 * v, 'sine');
    }
  }

  // Schedule 1 footstep (stepIdx = 0..N) across a full 32-bar (256-step, ~90s) 4-section arrangement!
  // musicDest receives synth instruments; guideDest receives L/R Tick & 3:2 Breathing so volumes stay independent.
  function scheduleFootstep(ctx, musicDest, guideDest, noiseBuf, t, stepIdx, stepDur, style, guideTick, breath32 = false) {
    const cycleStep = stepIdx % 256;
    const section = Math.floor(cycleStep / 64);      // 0: Verse A, 1: Build B, 2: Chorus C, 3: Bridge->Riser D
    const secBar = Math.floor((cycleStep % 64) / 8); // 0..7 within each 8-bar section
    const barStep = cycleStep % 8;                   // 0..7 footsteps per bar
    const isAltPass = Math.floor(stepIdx / 256) % 2 === 1; // Extra live-mode subtle color on pass 2 (~3 min total!)

    const dest = musicDest;
    const isBreakdown = (section === 3 && secBar < 4);
    const isRiser = ((section === 1 || section === 3) && secBar === 7);
    const isSectionStart = (secBar === 0 && barStep === 0);

    // ---- Style 0: Minimalist Metronome ----
    if (style === 'metronome') {
      playKick(ctx, dest, t, barStep === 0 ? 0.62 : (barStep % 2 === 0 ? 0.45 : 0.34), barStep % 2 === 0 ? 135 : 165, 52);
      playGuideClick(ctx, guideDest, t, stepIdx, true, 1.0);
      if (isSectionStart) {
        playSynthPluck(ctx, dest, t, 84, 0.18, 0.14, 'sine');
        playSynthPluck(ctx, dest, t + 0.05, 88, 0.18, 0.11, 'sine');
      } else if (barStep === 0) {
        playSynthPluck(ctx, dest, t, 84, 0.11, 0.10, 'sine');
      }
      if (breath32) {
        scheduleBreath32(ctx, guideDest, noiseBuf, t, stepIdx, stepDur, 1.0);
      }
      return;
    }

    // ---- Style 1: Synthwave (32-bar full song arc) ----
    if (style === 'synthwave') {
      const ch = SYNTH_SECTIONS[section][secBar];

      // Section transition crash shimmer
      if (isSectionStart && (section === 0 || section === 2)) {
        playCrash(ctx, dest, noiseBuf, t, 0.12);
      }

      // Steady footstep kick (softer/filtered feel in breakdown, punchiest in Chorus)
      const kickAmp = isBreakdown
        ? (barStep % 2 === 0 ? 0.40 : 0.25)
        : (section === 2 ? (barStep % 2 === 0 ? 0.68 : 0.48) : (barStep % 2 === 0 ? 0.60 : 0.40));
      playKick(ctx, dest, t, kickAmp, section === 2 ? 152 : 142, 46);

      // Snare groove + end-of-section build fills
      if (isRiser && barStep >= 4) {
        playSnare(ctx, dest, noiseBuf, t, 0.22 + (barStep - 4) * 0.045);
        if (barStep >= 6) playSnare(ctx, dest, noiseBuf, t + stepDur * 0.5, 0.26);
      } else if (!isBreakdown && (barStep === 2 || barStep === 6)) {
        playSnare(ctx, dest, noiseBuf, t, section === 2 ? 0.34 : 0.28);
      } else if (isBreakdown && barStep === 6) {
        playSnare(ctx, dest, noiseBuf, t, 0.14);
      }

      // Hi-hat texture evolves by section
      if (!isBreakdown) {
        const hatBase = section === 2 ? 0.125 : 0.10;
        playHat(ctx, dest, noiseBuf, t, barStep % 2 === 1 ? hatBase : hatBase * 0.55, 0.042);
        if (section >= 1) {
          playHat(ctx, dest, noiseBuf, t + stepDur * 0.5, section === 2 ? 0.075 : 0.055, 0.035);
        }
      } else if (barStep % 2 === 1) {
        playHat(ctx, dest, noiseBuf, t, 0.06, 0.04);
      }

      // Rolling Synthwave bass (opens up from Verse A -> Build -> Chorus; light root pulse in breakdown)
      if (isBreakdown) {
        if (barStep === 0 || barStep === 4) {
          playBassNote(ctx, dest, t, ch.bass, stepDur * 3.4, 'triangle', 380, 0.24);
        }
      } else {
        const bassCutoff = section === 2 ? 780 : (section === 1 ? 640 : (secBar >= 4 ? 580 : 480));
        const bassNote = barStep % 2 === 0 ? ch.bass : ch.bass + 12;
        playBassNote(ctx, dest, t, bassNote, stepDur * 0.85, 'sawtooth', bassCutoff, section === 2 ? 0.24 : 0.21);
      }

      // Warm Pad chord at start of every bar
      if (barStep === 0) {
        const padCutoff = isBreakdown ? 1900 : (section === 2 ? 1750 : 1350);
        const padAmp = isBreakdown ? 0.068 : (section === 2 ? 0.062 : 0.048);
        playPadChord(ctx, dest, t, ch.pad, stepDur * 7.85, padAmp, padCutoff);
      }

      // Arpeggio layer
      const arpNote = ch.arp[barStep];
      if (arpNote > 0) {
        const octaveShift = (isAltPass && section === 2 && barStep % 2 === 1) ? 12 : 0;
        const arpAmp = isBreakdown ? 0.11 : (section === 2 ? 0.125 : 0.105);
        const arpWave = isBreakdown ? 'sine' : 'triangle';
        playSynthPluck(ctx, dest, t, arpNote + octaveShift, stepDur * (isBreakdown ? 1.5 : 0.92), arpAmp, arpWave);
      }

      // Soaring Lead Melody (enters in Verse A second half, builds in B, shines in Chorus C, airy echo in Bridge D)
      const leadNote = ch.lead[barStep];
      if (leadNote > 0) {
        if (section === 2) {
          playLeadVoice(ctx, dest, t, leadNote, stepDur * 1.75, 0.135, 2900, 'sawtooth');
          playSynthPluck(ctx, dest, t, leadNote - 12, stepDur * 1.2, 0.055, 'triangle');
        } else if (section === 1) {
          playLeadVoice(ctx, dest, t, leadNote, stepDur * 1.5, 0.11, 2100, 'triangle');
        } else if (isBreakdown) {
          playSynthPluck(ctx, dest, t, leadNote, stepDur * 2.4, 0.12, 'sine');
        } else {
          playLeadVoice(ctx, dest, t, leadNote, stepDur * 1.4, 0.095, 1750, 'triangle');
        }
      }
    }

    // ---- Style 2: Sunny House (32-bar full song arc) ----
    else if (style === 'house') {
      const ch = HOUSE_SECTIONS[section][secBar];

      if (isSectionStart && (section === 0 || section === 2)) {
        playCrash(ctx, dest, noiseBuf, t, 0.11);
      }

      // Crisp 4-on-the-floor footstep kick
      const kickAmp = isBreakdown
        ? (barStep % 2 === 0 ? 0.42 : 0.28)
        : (section === 2 ? (barStep % 2 === 0 ? 0.68 : 0.52) : (barStep % 2 === 0 ? 0.62 : 0.46));
      playKick(ctx, dest, t, kickAmp, 152, 48);

      // Clap / Snare + riser
      if (isRiser && barStep >= 4) {
        playSnare(ctx, dest, noiseBuf, t, 0.20 + (barStep - 4) * 0.04);
        if (barStep >= 6) playSnare(ctx, dest, noiseBuf, t + stepDur * 0.5, 0.24);
      } else if (!isBreakdown && (barStep === 2 || barStep === 6)) {
        playSnare(ctx, dest, noiseBuf, t, section === 2 ? 0.28 : 0.23);
      }

      // Groovy House offbeat open-hat + shaker
      if (barStep % 2 === 1) {
        playHat(ctx, dest, noiseBuf, t, isBreakdown ? 0.08 : (section === 2 ? 0.15 : 0.13), isBreakdown ? 0.05 : 0.08);
      } else if (!isBreakdown) {
        playHat(ctx, dest, noiseBuf, t + stepDur * 0.5, 0.075, 0.04);
      }

      // Bouncy House bassline (varies rhythm by section)
      if (isBreakdown) {
        if (barStep === 0 || barStep === 4) {
          playBassNote(ctx, dest, t, ch.bass, stepDur * 2.8, 'sine', 420, 0.28);
        }
      } else {
        const hitBass = (section === 2)
          ? (barStep === 0 || barStep === 2 || barStep === 3 || barStep === 5 || barStep === 6)
          : (barStep === 0 || barStep === 3 || barStep === 5 || barStep === 6);
        if (hitBass) {
          const oct = (barStep === 6 || (section === 2 && barStep === 3)) ? 12 : 0;
          playBassNote(ctx, dest, t, ch.bass + oct, stepDur * 0.85, 'triangle', section === 2 ? 820 : 660, 0.29);
        }
      }

      // Sunny piano / marimba stabs (sustained Rhodes vibe in breakdown, energetic stabs in Chorus)
      if (isBreakdown) {
        if (barStep === 0) {
          playPadChord(ctx, dest, t, ch.stab, stepDur * 7.6, 0.055, 1650);
        }
      } else {
        const hitStab = (section === 2)
          ? (barStep === 0 || barStep === 2 || barStep === 3 || barStep === 6)
          : (barStep === 0 || barStep === 3 || barStep === 6 || (secBar >= 4 && barStep === 4));
        if (hitStab) {
          const stabAmp = section === 2 ? 0.082 : 0.072;
          for (let k = 0; k < ch.stab.length; k++) {
            playSynthPluck(ctx, dest, t, ch.stab[k], stepDur * 1.15, stabAmp, 'triangle');
          }
        }
      }

      // Bright uplifting melody hook
      const mel = ch.melody[barStep];
      if (mel > 0) {
        const shift = (isAltPass && section === 2) ? 12 : 0;
        const melAmp = section === 2 ? 0.13 : (isBreakdown ? 0.115 : 0.095);
        const melWave = section === 2 ? 'triangle' : 'sine';
        playSynthPluck(ctx, dest, t, mel + shift, stepDur * (isBreakdown ? 2.0 : 1.35), melAmp, melWave);
      }
    }

    // ---- Style 3: Liquid DnB (32-bar full song arc) ----
    else if (style === 'dnb') {
      const ch = DNB_SECTIONS[section][secBar];

      if (isSectionStart && (section === 0 || section === 2)) {
        playCrash(ctx, dest, noiseBuf, t, 0.12);
      }

      // Liquid breakbeat kick anchored to every footstep
      if (isBreakdown) {
        playKick(ctx, dest, t, barStep % 2 === 0 ? 0.38 : 0.22, 130, 50);
      } else if (barStep === 0 || barStep === 4 || barStep === 5 || (section === 2 && barStep === 7)) {
        playKick(ctx, dest, t, section === 2 ? 0.68 : 0.62, 155, 44);
      } else {
        playKick(ctx, dest, t, 0.27, 128, 52);
      }

      // Crisp DnB snare + riser roll
      if (isRiser && barStep >= 4) {
        playSnare(ctx, dest, noiseBuf, t, 0.24 + (barStep - 4) * 0.04);
        playSnare(ctx, dest, noiseBuf, t + stepDur * 0.5, 0.20 + (barStep - 4) * 0.03);
      } else if (!isBreakdown && (barStep === 2 || barStep === 6)) {
        playSnare(ctx, dest, noiseBuf, t, section === 2 ? 0.38 : 0.33);
      } else if (isBreakdown && barStep === 6) {
        playSnare(ctx, dest, noiseBuf, t, 0.14);
      }

      // Fast liquid hi-hat ride
      if (!isBreakdown) {
        playHat(ctx, dest, noiseBuf, t, barStep % 2 === 0 ? 0.11 : 0.08, 0.04);
        playHat(ctx, dest, noiseBuf, t + stepDur * 0.5, section >= 1 ? 0.08 : 0.06, 0.03);
      } else if (barStep % 2 === 0) {
        playHat(ctx, dest, noiseBuf, t, 0.06, 0.04);
      }

      // Deep rolling sub bass
      if (!isBreakdown && (barStep === 0 || barStep === 4 || (section === 2 && barStep === 6))) {
        const subDur = (section === 2 && barStep >= 4) ? stepDur * 1.9 : stepDur * 3.5;
        playBassNote(ctx, dest, t, ch.bass + 12, subDur, 'sine', 320, section === 2 ? 0.40 : 0.35);
      } else if (isBreakdown && barStep === 0) {
        playBassNote(ctx, dest, t, ch.bass + 12, stepDur * 6.5, 'sine', 260, 0.28);
      }

      // Lush atmospheric Liquid pad
      if (barStep === 0) {
        const padCutoff = isBreakdown ? 2100 : (section === 2 ? 1900 : 1400);
        playPadChord(ctx, dest, t, ch.pad, stepDur * 7.85, isBreakdown ? 0.068 : 0.052, padCutoff);
      }

      // Flowing melodic lead / arpeggio
      const leadNote = ch.lead[barStep];
      if (leadNote > 0) {
        if (section === 2) {
          playLeadVoice(ctx, dest, t, leadNote, stepDur * 1.65, 0.135, 2800, 'triangle');
          if (barStep % 2 === 0) {
            playSynthPluck(ctx, dest, t, leadNote + (isAltPass ? 12 : -12), stepDur * 0.9, 0.055, 'sine');
          }
        } else if (isBreakdown) {
          playSynthPluck(ctx, dest, t, leadNote, stepDur * 2.2, 0.125, 'sine');
        } else {
          const playIt = (section === 1) || (barStep % 2 === 0) || (secBar >= 4);
          if (playIt) {
            playSynthPluck(ctx, dest, t, leadNote, stepDur * 1.15, section === 1 ? 0.12 : 0.095, 'sine');
          }
        }
      }
    }

    // ---- Style 4: Hot-Blooded Rock (J-Rock / Anime 32-bar full song arc) ----
    else if (style === 'rock') {
      const ch = ROCK_SECTIONS[section][secBar];

      // Big rock crash on section launches and chorus bar accents
      if (isSectionStart || (section === 2 && (secBar === 4) && barStep === 0)) {
        playCrash(ctx, dest, noiseBuf, t, section === 2 ? 0.16 : 0.12);
      }

      // Driving rock kick locked to footsteps
      if (isBreakdown) {
        playKick(ctx, dest, t, barStep % 2 === 0 ? 0.44 : 0.26, 145, 48);
      } else if (barStep === 0 || barStep === 3 || barStep === 4 || (section === 2 && barStep === 7)) {
        playKick(ctx, dest, t, section === 2 ? 0.68 : 0.60, 158, 46);
      } else {
        playKick(ctx, dest, t, 0.34, 138, 50);
      }

      // Cracking rock snare + authentic rock tom-tom fills at end of 8-bar sections!
      if (isRiser && barStep >= 4) {
        if (barStep === 4) playSnare(ctx, dest, noiseBuf, t, 0.34);
        else if (barStep === 5) playTom(ctx, dest, t, 230, 130, 0.44);
        else if (barStep === 6) {
          playTom(ctx, dest, t, 180, 102, 0.46);
          playTom(ctx, dest, t + stepDur * 0.5, 155, 88, 0.44);
        } else {
          playTom(ctx, dest, t, 135, 74, 0.48);
          playSnare(ctx, dest, noiseBuf, t + stepDur * 0.5, 0.38);
        }
      } else if (!isBreakdown && (barStep === 2 || barStep === 6)) {
        playSnare(ctx, dest, noiseBuf, t, section === 2 ? 0.38 : 0.32);
      } else if (isBreakdown && barStep === 6) {
        playSnare(ctx, dest, noiseBuf, t, 0.16);
      }

      // Driving rock hi-hat / ride cymbal
      if (!isBreakdown) {
        playHat(ctx, dest, noiseBuf, t, barStep % 2 === 0 ? 0.12 : 0.085, section === 2 ? 0.07 : 0.045);
        if (section >= 1) {
          playHat(ctx, dest, noiseBuf, t + stepDur * 0.5, 0.065, 0.035);
        }
      } else if (barStep % 2 === 1) {
        playHat(ctx, dest, noiseBuf, t, 0.06, 0.04);
      }

      // Tight 8th-note picking electric bass
      if (isBreakdown) {
        if (barStep === 0 || barStep === 4) {
          playBassNote(ctx, dest, t, ch.bass, stepDur * 3.4, 'triangle', 460, 0.28);
        }
      } else {
        const bassNote = (barStep === 7 && section >= 1) ? ch.bass + 12 : ch.bass;
        playBassNote(ctx, dest, t, bassNote, stepDur * 0.82, 'sawtooth', section === 2 ? 820 : 660, 0.25);
      }

      // Crunchy electric rhythm guitar power chords
      if (!isBreakdown) {
        if (section === 0 && secBar < 4) {
          // Verse A: tight palm-muted chug on every step, accent on 0 & 4
          const isAccent = (barStep === 0 || barStep === 4);
          playPowerChord(ctx, dest, t, ch.chord, stepDur * (isAccent ? 0.78 : 0.48), isAccent ? 0.125 : 0.085, isAccent ? 1850 : 1150);
        } else if (section === 2) {
          // Chorus: full open ringing power chords on 0, 3, 4, 6
          if (barStep === 0 || barStep === 3 || barStep === 4 || barStep === 6) {
            const cDur = (barStep === 0 || barStep === 4) ? stepDur * 2.5 : stepDur * 1.4;
            playPowerChord(ctx, dest, t, ch.chord, cDur, 0.135, 2750);
          }
        } else {
          // Build / Riser: driving syncopated power chords
          if (barStep === 0 || barStep === 2 || barStep === 4 || barStep === 6) {
            playPowerChord(ctx, dest, t, ch.chord, stepDur * 1.65, 0.12, section === 1 ? 2300 : 2100);
          }
        }
      }

      // Heroic J-Rock lead guitar / clean bridge arpeggio
      const riffNote = ch.riff[barStep];
      if (riffNote > 0) {
        if (section === 2) {
          const oct = (isAltPass && barStep === 0) ? 12 : 0;
          playRockLead(ctx, dest, t, riffNote + oct, stepDur * 1.7, 0.13, 3100);
        } else if (isBreakdown) {
          // Clean ringing electric guitar arpeggio
          playSynthPluck(ctx, dest, t, riffNote, stepDur * 2.1, 0.125, 'triangle');
        } else if (section === 1 || secBar >= 4 || section === 3) {
          playRockLead(ctx, dest, t, riffNote, stepDur * 1.35, 0.11, 2500);
        } else {
          // Subtle melodic pluck in early verse
          playSynthPluck(ctx, dest, t, riffNote, stepDur * 1.1, 0.085, 'triangle');
        }
      }
    }

    // Optional crisp stereo L/R cadence tick layered on every footstep
    if (guideTick) {
      playGuideClick(ctx, guideDest, t, stepIdx, false, 1.0);
    }

    // Optional 3:2 Rhythmic Breathing Cue (Inhale 3 steps / Exhale 2 steps)
    if (breath32) {
      scheduleBreath32(ctx, guideDest, noiseBuf, t, stepIdx, stepDur, 1.0);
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

  // ---- Real Audio Buffer Analysis (Silence Trim + Auto-BPM Detection) ----
  function getMonoSamples(audioBuffer) {
    const ch0 = audioBuffer.getChannelData(0);
    if (audioBuffer.numberOfChannels === 1) return ch0;
    const ch1 = audioBuffer.getChannelData(1);
    const out = new Float32Array(ch0.length);
    for (let i = 0; i < ch0.length; i++) out[i] = (ch0[i] + ch1[i]) * 0.5;
    return out;
  }

  function analyzeAudioBuffer(audioBuffer, runBpmDetect = false) {
    const sr = audioBuffer.sampleRate;
    const mono = getMonoSamples(audioBuffer);
    const len = mono.length;
    const durationSec = audioBuffer.duration;

    // 1. Trim leading silence to lock beat 0 with Tick & 3:2 Breathing
    let firstIdx = 0;
    const startThresh = 0.045;
    for (let i = 0; i < len; i++) {
      if (Math.abs(mono[i]) >= startThresh) {
        firstIdx = Math.max(0, i - Math.floor(sr * 0.008));
        break;
      }
    }

    // 2. Trim trailing dead silence for cleaner looping
    let lastIdx = len - 1;
    const endThresh = 0.015;
    for (let i = len - 1; i > firstIdx + sr; i--) {
      if (Math.abs(mono[i]) >= endThresh) {
        lastIdx = Math.min(len - 1, i + Math.floor(sr * 0.05));
        break;
      }
    }

    const firstBeatSec = firstIdx / sr;
    const trimEndSec = Math.max(firstBeatSec + 1.0, lastIdx / sr);

    // 3. Measure RMS loudness across active region for Auto-Loudness Normalization!
    // Classical recordings often sit 10-14 dB quieter than modern rock/EDM;
    // lifting to target RMS (~0.22) keeps outdoor running music full & punchy.
    let sumSq = 0;
    let rmsCount = 0;
    const rmsStep = Math.max(1, Math.floor((lastIdx - firstIdx) / 18000));
    for (let i = firstIdx; i <= lastIdx; i += rmsStep) {
      const v = mono[i];
      sumSq += v * v;
      rmsCount++;
    }
    const rms = rmsCount > 0 ? Math.sqrt(sumSq / rmsCount) : 0.18;
    const targetRms = 0.23;
    const autoGain = Math.max(0.88, Math.min(2.85, targetRms / Math.max(0.03, rms)));

    let detectedBpm = 172;
    let rawBpm = 172;
    let folded = false;

    if (runBpmDetect && durationSec >= 6) {
      // Analyze up to 36s from the body of the track (skip initial quiet intro)
      const winStartSec = durationSec > 30 ? Math.min(firstBeatSec + 8, durationSec * 0.15) : firstBeatSec;
      const winDurSec = Math.min(36, trimEndSec - winStartSec);
      const startSample = Math.floor(winStartSec * sr);
      const endSample = Math.min(len, Math.floor((winStartSec + winDurSec) * sr));

      const hop = Math.max(256, Math.round(sr / 86.1328));
      const fps = sr / hop;
      const numFrames = Math.floor((endSample - startSample) / hop);

      if (numFrames > 200) {
        const rms = new Float32Array(numFrames);
        for (let f = 0; f < numFrames; f++) {
          let sum = 0;
          const base = startSample + f * hop;
          for (let k = 0; k < hop; k++) {
            const v = mono[base + k];
            sum += v * v;
          }
          rms[f] = Math.sqrt(sum / hop);
        }

        // Onset novelty curve (positive energy jump over local moving avg)
        const env = new Float32Array(numFrames);
        const avgWin = Math.round(fps * 0.25);
        for (let f = 1; f < numFrames; f++) {
          const diff = rms[f] - rms[f - 1];
          let local = 0;
          const a0 = Math.max(0, f - avgWin);
          for (let j = a0; j < f; j++) local += rms[j];
          local /= Math.max(1, f - a0);
          env[f] = Math.max(0, diff) + Math.max(0, rms[f] - local * 1.15) * 0.6;
        }

        // Autocorrelation across 70..196 BPM
        const minLag = Math.max(10, Math.floor((fps * 60) / 196));
        const maxLag = Math.min(Math.floor(numFrames / 2), Math.ceil((fps * 60) / 70));
        const ac = new Float32Array(maxLag + 1);
        for (let lag = minLag; lag <= maxLag; lag++) {
          let s = 0;
          const count = numFrames - lag;
          for (let i = 0; i < count; i++) s += env[i] * env[i + lag];
          ac[lag] = s / count;
        }

        let bestLag = minLag;
        let bestScore = -1;
        for (let lag = minLag; lag <= maxLag; lag++) {
          let score = ac[lag];
          const dbl = lag * 2;
          if (dbl <= maxLag) score += ac[dbl] * 0.45;
          const half = Math.round(lag / 2);
          if (half >= minLag && half <= maxLag) score += ac[half] * 0.25;
          if (score > bestScore) {
            bestScore = score;
            bestLag = lag;
          }
        }

        rawBpm = Math.round((fps * 60) / bestLag);
        detectedBpm = rawBpm;
        if (detectedBpm < 105) {
          detectedBpm = Math.min(195, detectedBpm * 2);
          folded = true;
        } else if (detectedBpm > 195) {
          detectedBpm = Math.round(detectedBpm / 2);
          folded = true;
        }
        detectedBpm = Math.max(100, Math.min(195, detectedBpm));
      }
    }

    return { buffer: audioBuffer, durationSec, firstBeatSec, trimEndSec, autoGain, rms, detectedBpm, rawBpm, folded };
  }

  let _sharedDecodeCtx = null;
  function getDecodeCtx() {
    if (!_sharedDecodeCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('Web Audio API not supported');
      _sharedDecodeCtx = new AC();
    }
    return _sharedDecodeCtx;
  }

  const _decodedTrackCache = new Map();

  async function loadAudioFromUrl(url) {
    if (_decodedTrackCache.has(url)) return _decodedTrackCache.get(url);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const arr = await res.arrayBuffer();
    const ctx = getDecodeCtx();
    const audioBuffer = await ctx.decodeAudioData(arr);
    const info = analyzeAudioBuffer(audioBuffer, false);
    _decodedTrackCache.set(url, info);
    return info;
  }

  async function loadAudioFromFile(file) {
    const arr = await file.arrayBuffer();
    const ctx = getDecodeCtx();
    const audioBuffer = await ctx.decodeAudioData(arr);
    return analyzeAudioBuffer(audioBuffer, true);
  }

  // ---- Live Real-Time Scheduler Class ----
  class RunBeatEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.synthGain = null;
      this.musicGain = null;
      this.musicComp = null;
      this.guideGain = null;
      this.noiseBuf = null;
      this.running = false;
      this.timerId = null;

      this.bpm = 172;
      this.style = 'synthwave';
      this.guideTick = true;
      this.breath32 = false;

      // Real audio track / multi-song playlist playback state ('synth' | 'track' | 'custom')
      this.audioSource = 'synth';
      this.playlist = []; // [{ id, title, buffer, origBpm, firstBeatSec, trimEndSec, autoGain }]
      this.playlistIdx = 0;
      this.keepOrigSpeed = false;
      this.musicVol = 1.0;
      this.guideVol = 1.0;
      this.trackNode = null;

      this.stepIdx = 0;
      this.nextNoteTime = 0;
      this.onBeatVisual = null;   // callback(stepIdx, bpm)
      this.onTrackChange = null;  // callback(playlistIdx, trackObj, totalCount)
    }

    ensureCtx() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        const masterComp = this.ctx.createDynamicsCompressor();
        masterComp.threshold.value = -6;
        masterComp.knee.value = 8;
        masterComp.ratio.value = 6;
        masterComp.attack.value = 0.003;
        masterComp.release.value = 0.12;
        masterComp.connect(this.ctx.destination);

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.94;
        this.master.connect(masterComp);

        // Synth music bus
        this.synthGain = this.ctx.createGain();
        this.synthGain.gain.value = this.musicVol;
        this.synthGain.connect(this.master);

        // Real audio bus with dedicated warm compressor so classical quiet passages stay full & loud!
        this.musicComp = this.ctx.createDynamicsCompressor();
        this.musicComp.threshold.value = -16;
        this.musicComp.knee.value = 14;
        this.musicComp.ratio.value = 4.2;
        this.musicComp.attack.value = 0.008;
        this.musicComp.release.value = 0.18;
        this.musicComp.connect(this.master);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.getEffectiveRealMusicGain();
        this.musicGain.connect(this.musicComp);

        // Independent Guide bus (L/R Tick + 3:2 Breathing) bypasses musicComp so cues stay razor-sharp
        this.guideGain = this.ctx.createGain();
        this.guideGain.gain.value = this.guideVol;
        this.guideGain.connect(this.master);

        this.noiseBuf = createNoiseBuffer(this.ctx, 0.4);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    getCurrentTrack() {
      if (!this.playlist || this.playlist.length === 0) return null;
      const idx = this.playlistIdx % this.playlist.length;
      return this.playlist[idx];
    }

    getEffectiveRealMusicGain(trackObj) {
      const tr = trackObj || this.getCurrentTrack();
      const autoG = tr ? (tr.autoGain || 1.0) : 1.0;
      return Math.max(0.2, Math.min(3.6, autoG * this.musicVol));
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

    getTrackPlaybackRate(trackObj) {
      if (this.keepOrigSpeed) return 1.0;
      const tr = trackObj || this.getCurrentTrack();
      const orig = Math.max(60, (tr && tr.origBpm) ? tr.origBpm : 170);
      return Math.max(0.65, Math.min(1.45, this.bpm / orig));
    }

    stopTrackNode() {
      if (this.trackNode) {
        try {
          this.trackNode.onended = null;
          this.trackNode.stop();
          this.trackNode.disconnect();
        } catch (_) {}
        this.trackNode = null;
      }
    }

    startTrackNodeAt(startTime) {
      this.stopTrackNode();
      if (this.audioSource === 'synth' || !this.playlist || this.playlist.length === 0 || !this.ctx) return;

      const idx = this.playlistIdx % this.playlist.length;
      this.playlistIdx = idx;
      const tr = this.playlist[idx];
      if (!tr || !tr.buffer) return;

      const src = this.ctx.createBufferSource();
      src.buffer = tr.buffer;
      const sStart = Math.max(0, Math.min(tr.firstBeatSec || 0, tr.buffer.duration - 0.5));
      const sEnd = Math.max(sStart + 0.5, Math.min(tr.trimEndSec || tr.buffer.duration, tr.buffer.duration));
      const multi = this.playlist.length > 1;

      src.playbackRate.setValueAtTime(this.getTrackPlaybackRate(tr), startTime);
      this.musicGain.gain.setValueAtTime(this.getEffectiveRealMusicGain(tr), startTime);
      src.connect(this.musicGain);

      if (multi) {
        src.loop = false;
        src.onended = () => {
          if (this.running && this.trackNode === src && this.audioSource !== 'synth' && this.playlist.length > 0) {
            this.playlistIdx = (this.playlistIdx + 1) % this.playlist.length;
            this.startTrackNodeAt(this.ctx.currentTime + 0.015);
          }
        };
        src.start(startTime, sStart, sEnd - sStart);
      } else {
        src.loop = true;
        src.loopStart = sStart;
        src.loopEnd = sEnd;
        src.start(startTime, sStart);
      }

      this.trackNode = src;
      if (this.onTrackChange) {
        this.onTrackChange(this.playlistIdx, tr, this.playlist.length);
      }
    }

    setParams({
      bpm, style, guideTick, breath32,
      audioSource, playlist, keepOrigSpeed, musicVol, guideVol
    }) {
      const prevSource = this.audioSource;
      const prevSig = this.playlist.map((t) => t.id).join('|');
      let rateDirty = false;
      let volDirty = false;
      let listChanged = false;

      if (typeof bpm === 'number') {
        this.bpm = Math.max(140, Math.min(195, bpm));
        rateDirty = true;
      }
      if (typeof style === 'string') this.style = style;
      if (typeof guideTick === 'boolean') this.guideTick = guideTick;
      if (typeof breath32 === 'boolean') this.breath32 = breath32;
      if (typeof audioSource === 'string') this.audioSource = audioSource;
      if (Array.isArray(playlist)) {
        this.playlist = playlist;
        const nextSig = playlist.map((t) => t.id).join('|');
        if (nextSig !== prevSig) {
          this.playlistIdx = 0;
          listChanged = true;
        }
        rateDirty = true;
        volDirty = true;
      }
      if (typeof keepOrigSpeed === 'boolean') {
        this.keepOrigSpeed = keepOrigSpeed;
        rateDirty = true;
      }
      if (typeof musicVol === 'number') {
        this.musicVol = Math.max(0.3, Math.min(1.5, musicVol));
        volDirty = true;
      }
      if (typeof guideVol === 'number') {
        this.guideVol = Math.max(0.3, Math.min(1.5, guideVol));
        if (this.guideGain && this.ctx) {
          this.guideGain.gain.setValueAtTime(this.guideVol, this.ctx.currentTime);
        }
      }

      if (volDirty && this.ctx) {
        if (this.synthGain) this.synthGain.gain.setValueAtTime(this.musicVol, this.ctx.currentTime);
        if (this.musicGain) this.musicGain.gain.setValueAtTime(this.getEffectiveRealMusicGain(), this.ctx.currentTime);
      }

      if (this.running && this.ctx) {
        if (this.audioSource === 'synth') {
          this.stopTrackNode();
        } else if (prevSource !== this.audioSource || listChanged) {
          this.startTrackNodeAt(this.nextNoteTime || this.ctx.currentTime + 0.02);
        } else if (rateDirty && this.trackNode) {
          this.trackNode.playbackRate.setValueAtTime(this.getTrackPlaybackRate(), this.ctx.currentTime);
        }
      }
    }

    start() {
      const c = this.ensureCtx();
      if (!c) return;
      this.unlock();
      this.stop();
      this.running = true;
      this.stepIdx = 0;
      this.playlistIdx = 0;
      this.nextNoteTime = c.currentTime + 0.06;
      if (this.synthGain) this.synthGain.gain.setValueAtTime(this.musicVol, this.nextNoteTime);
      if (this.guideGain) this.guideGain.gain.setValueAtTime(this.guideVol, this.nextNoteTime);
      if (this.audioSource !== 'synth' && this.playlist.length > 0) {
        this.startTrackNodeAt(this.nextNoteTime);
      }
      this.timerId = setInterval(() => this.scheduler(), 25);
    }

    stop() {
      this.running = false;
      this.stopTrackNode();
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    }

    playCue(kind) {
      const c = this.ensureCtx();
      if (!c) return;
      const now = c.currentTime + 0.01;
      if (kind === 'beep') playCountdownBeepLive(c, this.guideGain || this.master, now, false);
      else if (kind === 'up') playTransitionChimeLive(c, this.guideGain || this.master, now, true);
      else if (kind === 'down') playTransitionChimeLive(c, this.guideGain || this.master, now, false);
    }

    scheduler() {
      if (!this.running || !this.ctx) return;
      const lookahead = 0.12;
      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        const stepDur = 60 / this.bpm;
        const t = this.nextNoteTime;
        const idx = this.stepIdx;

        if (this.audioSource === 'synth') {
          scheduleFootstep(this.ctx, this.synthGain, this.guideGain, this.noiseBuf, t, idx, stepDur, this.style, this.guideTick, this.breath32);
        } else {
          // Real audio track is playing on this.trackNode; layer stereo L/R Tick & 3:2 Breathing in perfect sync!
          if (this.guideTick) {
            playGuideClick(this.ctx, this.guideGain, t, idx, false, 1.0);
          }
          if (this.breath32) {
            scheduleBreath32(this.ctx, this.guideGain, this.noiseBuf, t, idx, stepDur, 1.0);
          }
        }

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

  // ---- Ultra-Fast Seamless Offline Stereo .WAV Renderer ----
  // Renders a full 256-footstep (32-bar, ~90s @ 172 BPM) stereo 4-section song cycle per unique BPM!
  async function renderCycleStereoPCM(bpm, style, guideTick, sampleRate, musicVol = 1.0, guideVol = 1.0) {
    const cycleSteps = 256;
    const stepDur = 60 / bpm;
    const cycleDur = cycleSteps * stepDur;
    const tailSec = 0.85;
    const cycleSamples = Math.round(cycleDur * sampleRate);
    const totalSamples = Math.ceil((cycleDur + tailSec) * sampleRate);

    const OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineAC) throw new Error('OfflineAudioContext not supported');

    const off = new OfflineAC(2, totalSamples, sampleRate);
    const comp = off.createDynamicsCompressor();
    comp.threshold.value = -7;
    comp.ratio.value = 5;
    comp.connect(off.destination);

    const synthBus = off.createGain();
    synthBus.gain.value = 0.9 * musicVol;
    synthBus.connect(comp);

    const guideBus = off.createGain();
    guideBus.gain.value = 0.94 * guideVol;
    guideBus.connect(comp);

    const noiseBuf = createNoiseBuffer(off, 0.4);

    for (let s = 0; s < cycleSteps; s++) {
      scheduleFootstep(off, synthBus, guideBus, noiseBuf, s * stepDur, s, stepDur, style, guideTick, false);
    }

    const rendered = await off.startRendering();
    const rawL = rendered.getChannelData(0);
    const rawR = rendered.getChannelData(1);

    const loopL = new Float32Array(cycleSamples);
    const loopR = new Float32Array(cycleSamples);
    for (let i = 0; i < cycleSamples; i++) {
      loopL[i] = rawL[i];
      loopR[i] = rawR[i];
    }
    const extra = Math.min(rawL.length - cycleSamples, cycleSamples);
    for (let i = 0; i < extra; i++) {
      loopL[i] += rawL[cycleSamples + i];
      loopR[i] += rawR[cycleSamples + i];
    }
    return { L: loopL, R: loopR, length: cycleSamples };
  }

  // Render an exact 5-footstep (3 inhale + 2 exhale) seamless 3:2 breathing overlay buffer!
  async function renderBreath32CyclePCM(bpm, sampleRate, guideVol = 1.0) {
    const cycleSteps = 5;
    const stepDur = 60 / bpm;
    const cycleDur = cycleSteps * stepDur;
    const tailSec = 0.5;
    const cycleSamples = Math.round(cycleDur * sampleRate);
    const totalSamples = Math.ceil((cycleDur + tailSec) * sampleRate);

    const OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OfflineAC(1, totalSamples, sampleRate);
    const master = off.createGain();
    master.gain.value = 0.95 * guideVol;
    master.connect(off.destination);
    const noiseBuf = createNoiseBuffer(off, 0.45);

    scheduleBreath32(off, master, noiseBuf, 0, 0, stepDur, 1.0);
    scheduleBreath32(off, master, noiseBuf, 3 * stepDur, 3, stepDur, 1.0);

    const rendered = await off.startRendering();
    const raw = rendered.getChannelData(0);
    const loopBuf = new Float32Array(cycleSamples);
    for (let i = 0; i < cycleSamples; i++) loopBuf[i] = raw[i];
    const extra = Math.min(raw.length - cycleSamples, cycleSamples);
    for (let i = 0; i < extra; i++) loopBuf[i] += raw[cycleSamples + i];
    return loopBuf;
  }

  // Render an exact 8-footstep STEREO guide-tick overlay buffer (Left ear bright "喀!", Right ear deep "咚!")
  async function renderTickCycleStereoPCM(bpm, sampleRate, guideVol = 1.0) {
    const cycleSteps = 8;
    const stepDur = 60 / bpm;
    const cycleDur = cycleSteps * stepDur;
    const tailSec = 0.14;
    const cycleSamples = Math.round(cycleDur * sampleRate);
    const totalSamples = Math.ceil((cycleDur + tailSec) * sampleRate);

    const OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OfflineAC(2, totalSamples, sampleRate);
    const master = off.createGain();
    master.gain.value = 0.95 * guideVol;
    master.connect(off.destination);

    for (let s = 0; s < cycleSteps; s++) {
      playGuideClick(off, master, s * stepDur, s, false, 1.0);
    }

    const rendered = await off.startRendering();
    const rawL = rendered.getChannelData(0);
    const rawR = rendered.getChannelData(1);
    const loopL = new Float32Array(cycleSamples);
    const loopR = new Float32Array(cycleSamples);
    for (let i = 0; i < cycleSamples; i++) {
      loopL[i] = rawL[i];
      loopR[i] = rawR[i];
    }
    const extra = Math.min(rawL.length - cycleSamples, cycleSamples);
    for (let i = 0; i < extra; i++) {
      loopL[i] += rawL[cycleSamples + i];
      loopR[i] += rawR[cycleSamples + i];
    }
    return { L: loopL, R: loopR, length: cycleSamples };
  }

  // Soft musical dynamic booster for real audio tracks (lifts quiet classical passages & protects peaks!)
  function softBoost(x, gain) {
    const v = x * gain;
    return v / (1 + 0.42 * Math.abs(v));
  }

  // Prepare lightweight channel views for an array of playlist tracks (avoids repeated channel lookups)
  function prepareExportPlaylist(playlist, musicVol) {
    return playlist.map((tr) => {
      const buf = tr.buffer;
      const srcL = buf.getChannelData(0);
      const srcR = buf.numberOfChannels > 1 ? buf.getChannelData(1) : srcL;
      const sr = buf.sampleRate;
      const startIdx = Math.max(0, Math.floor((tr.firstBeatSec || 0) * sr));
      const endIdx = Math.min(srcL.length - 2, Math.max(startIdx + sr, Math.floor((tr.trimEndSec || buf.duration) * sr)));
      const span = Math.max(1, endIdx - startIdx);
      const gain = Math.max(0.25, Math.min(3.8, (tr.autoGain || 1.0) * musicVol * 1.12));
      return { srcL, srcR, sr, startIdx, span, origBpm: tr.origBpm || 170, gain };
    });
  }

  // Ultra-fast linear-interpolated STEREO playlist resampler: seamlessly plays track 1 -> track 2 -> ... -> loop!
  function mixResampledPlaylistStereo(outL, outR, segLen, prepList, targetBpm, keepOrigSpeed, outSr, fadeSamples, fadeStart, fadeEnd, plState) {
    const count = prepList.length;
    if (count === 0) return;

    let tIdx = plState.trackIdx % count;
    let pos = plState.pos;
    let cur = prepList[tIdx];
    let rate = keepOrigSpeed ? 1.0 : Math.max(0.65, Math.min(1.45, targetBpm / Math.max(60, cur.origBpm)));
    let srcStep = rate * (cur.sr / outSr);
    let trFade = Math.min(Math.floor(0.05 * cur.sr), Math.floor(cur.span / 4));

    for (let j = 0; j < segLen; j++) {
      if (pos >= cur.span) {
        tIdx = (tIdx + 1) % count;
        pos = 0;
        cur = prepList[tIdx];
        rate = keepOrigSpeed ? 1.0 : Math.max(0.65, Math.min(1.45, targetBpm / Math.max(60, cur.origBpm)));
        srcStep = rate * (cur.sr / outSr);
        trFade = Math.min(Math.floor(0.05 * cur.sr), Math.floor(cur.span / 4));
      }

      const absIdx = cur.startIdx + pos;
      const i0 = Math.floor(absIdx);
      const frac = absIdx - i0;
      const valL = cur.srcL[i0] * (1 - frac) + cur.srcL[i0 + 1] * frac;
      const valR = cur.srcR[i0] * (1 - frac) + cur.srcR[i0 + 1] * frac;

      // Smooth 50ms micro-fade at track boundary so track-to-track transitions never click
      let trEnv = 1.0;
      if (pos < trFade) trEnv *= pos / trFade;
      else if (pos > cur.span - trFade) trEnv *= (cur.span - pos) / trFade;

      let segEnv = trEnv;
      if (fadeStart && j < fadeSamples) segEnv *= j / fadeSamples;
      if (fadeEnd && j >= segLen - fadeSamples) segEnv *= (segLen - j) / fadeSamples;

      outL[j] += softBoost(valL, cur.gain) * segEnv;
      outR[j] += softBoost(valR, cur.gain) * segEnv;
      pos += srcStep;
    }

    plState.trackIdx = tIdx;
    plState.pos = pos;
  }

  // Mix a crisp sine chime directly into Stereo Float32 PCM buffers (for workout segment transitions)
  function mixBeepIntoStereoPCM(bufL, bufR, sampleRate, startSec, freq, durSec, amp) {
    const startIdx = Math.floor(startSec * sampleRate);
    const count = Math.floor(durSec * sampleRate);
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      if (idx < 0 || idx >= bufL.length) continue;
      const t = i / sampleRate;
      const env = Math.min(1, t / 0.008) * Math.exp(-t * (5.5 / durSec));
      const v = Math.sin(2 * Math.PI * freq * t) * amp * env;
      bufL[idx] += v;
      bufR[idx] += v;
    }
  }

  // Create empty 16-bit Stereo WAV ArrayBuffer + DataView with header pre-written (low-RAM streaming!)
  function createStereoWavBuffer(totalSamples, sampleRate) {
    const dataBytes = totalSamples * 4;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);

    function writeStr(offset, str) {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    }

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);             // PCM
    view.setUint16(22, 2, true);             // Stereo (2 channels)
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 4, true);
    view.setUint16(32, 4, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataBytes, true);
    return { buffer, view };
  }

  function writeStereoChunkToWav(view, sampleOffset, chunkL, chunkR, count) {
    let byteOff = 44 + sampleOffset * 4;
    for (let i = 0; i < count; i++) {
      const sL = Math.tanh(chunkL[i] * 1.04);
      const sR = Math.tanh(chunkR[i] * 1.04);
      view.setInt16(byteOff, sL < 0 ? sL * 0x8000 : sL * 0x7FFF, true);
      view.setInt16(byteOff + 2, sR < 0 ? sR * 0x8000 : sR * 0x7FFF, true);
      byteOff += 4;
    }
  }

  function encodeWav16Stereo(leftSamples, rightSamples, sampleRate) {
    const { buffer, view } = createStereoWavBuffer(leftSamples.length, sampleRate);
    writeStereoChunkToWav(view, 0, leftSamples, rightSamples, leftSamples.length);
    return new Blob([buffer], { type: 'audio/wav' });
  }

  // Export Steady BPM Seamless Stereo Loop WAV (supports Synth AND Single/Multi-Song Playlist!)
  async function exportSteadyWav({
    bpm, minutes, style, guideTick, breath32 = false,
    audioSource = 'synth', playlist = [], keepOrigSpeed = false, musicVol = 1.0, guideVol = 1.0,
    onProgress
  }) {
    const isRealAudio = (audioSource !== 'synth' && Array.isArray(playlist) && playlist.length > 0);

    if (isRealAudio) {
      if (onProgress) onProgress(`正在對拍重取樣 ${playlist.length} 首立體聲音樂…`);
      const prepList = prepareExportPlaylist(playlist, musicVol);
      const totalPlaylistSec = prepList.reduce((acc, p) => {
        const r = keepOrigSpeed ? 1.0 : Math.max(0.65, Math.min(1.45, bpm / Math.max(60, p.origBpm)));
        return acc + (p.span / p.sr) / r;
      }, 0);
      // If "1.5 分鐘 (單次循環)" selected, export exact 1 complete pass of the selected track(s) (capped at 30 min); otherwise exact requested minutes
      const durSec = minutes <= 1.6 ? Math.min(totalPlaylistSec, 1800) : minutes * 60;
      const sampleRate = durSec > 1500 ? 16000 : 22050;
      const totalSamples = Math.max(sampleRate, Math.round(durSec * sampleRate));

      const tickCycle = guideTick ? await renderTickCycleStereoPCM(bpm, sampleRate, guideVol) : null;
      const breathCycle = breath32 ? await renderBreath32CyclePCM(bpm, sampleRate, guideVol) : null;

      if (onProgress) onProgress(`正在串流封裝 ${Math.round(totalSamples / sampleRate)} 秒立體聲 WAV…`);
      const { buffer, view } = createStereoWavBuffer(totalSamples, sampleRate);
      const chunkCap = sampleRate * 30;
      const cL = new Float32Array(chunkCap);
      const cR = new Float32Array(chunkCap);
      const plState = { trackIdx: 0, pos: 0 };
      const fadeSamples = Math.floor(0.02 * sampleRate);

      for (let off = 0; off < totalSamples; off += chunkCap) {
        const len = Math.min(chunkCap, totalSamples - off);
        cL.fill(0, 0, len);
        cR.fill(0, 0, len);
        mixResampledPlaylistStereo(cL, cR, len, prepList, bpm, keepOrigSpeed, sampleRate, fadeSamples, off === 0, off + len >= totalSamples, plState);
        if (tickCycle) {
          const tLen = tickCycle.length;
          for (let j = 0; j < len; j++) {
            const ti = (off + j) % tLen;
            cL[j] += tickCycle.L[ti];
            cR[j] += tickCycle.R[ti];
          }
        }
        if (breathCycle) {
          const bLen = breathCycle.length;
          for (let j = 0; j < len; j++) {
            const bv = breathCycle[(off + j) % bLen];
            cL[j] += bv;
            cR[j] += bv;
          }
        }
        writeStereoChunkToWav(view, off, cL, cR, len);
      }

      return { blob: new Blob([buffer], { type: 'audio/wav' }), durationSec: totalSamples / sampleRate };
    }

    // Default Synth Stereo export (chunked low-RAM streaming)
    const sampleRate = minutes > 25 ? 16000 : 22050;
    if (onProgress) onProgress('正在合成 32 小節立體聲四段式母帶…');
    const cycle = await renderCycleStereoPCM(bpm, style, guideTick, sampleRate, musicVol, guideVol);
    const breathCycle = breath32 ? await renderBreath32CyclePCM(bpm, sampleRate, guideVol) : null;

    const targetSamples = minutes * 60 * sampleRate;
    const repeats = Math.max(1, Math.round(targetSamples / cycle.length));
    const totalSamples = repeats * cycle.length;

    if (onProgress) onProgress(`正在封裝 ${Math.round(totalSamples / sampleRate)} 秒立體聲無縫 WAV…`);
    const { buffer, view } = createStereoWavBuffer(totalSamples, sampleRate);
    const chunkCap = sampleRate * 30;
    const cL = new Float32Array(chunkCap);
    const cR = new Float32Array(chunkCap);
    const cLen = cycle.length;

    for (let off = 0; off < totalSamples; off += chunkCap) {
      const len = Math.min(chunkCap, totalSamples - off);
      for (let j = 0; j < len; j++) {
        const ci = (off + j) % cLen;
        let sL = cycle.L[ci];
        let sR = cycle.R[ci];
        if (breathCycle) {
          const bv = breathCycle[(off + j) % breathCycle.length];
          sL += bv;
          sR += bv;
        }
        cL[j] = sL;
        cR[j] = sR;
      }
      writeStereoChunkToWav(view, off, cL, cR, len);
    }

    return { blob: new Blob([buffer], { type: 'audio/wav' }), durationSec: totalSamples / sampleRate };
  }

  // Export Multi-Segment Custom/Preset Workout Stereo WAV (low-RAM chunked streaming + Multi-Song Playlist!)
  async function exportWorkoutWav({
    segments, style, guideTick, breath32 = false,
    audioSource = 'synth', playlist = [], keepOrigSpeed = false, musicVol = 1.0, guideVol = 1.0,
    onProgress
  }) {
    const totalSecAll = segments.reduce((acc, s) => acc + s.sec, 0);
    const sampleRate = totalSecAll > 1500 ? 16000 : 22050;
    const uniqueBpms = [...new Set(segments.map((s) => s.bpm))];
    const cycleMap = new Map();
    const tickMap = new Map();
    const breathMap = new Map();
    const isRealAudio = (audioSource !== 'synth' && Array.isArray(playlist) && playlist.length > 0);
    const prepList = isRealAudio ? prepareExportPlaylist(playlist, musicVol) : null;

    for (let i = 0; i < uniqueBpms.length; i++) {
      const b = uniqueBpms[i];
      if (!isRealAudio) {
        if (onProgress) onProgress(`正在合成 ${b} BPM 立體聲樂段 (${i + 1}/${uniqueBpms.length})…`);
        cycleMap.set(b, await renderCycleStereoPCM(b, style, guideTick, sampleRate, musicVol, guideVol));
      } else if (guideTick) {
        if (onProgress) onProgress(`正在產生 ${b} BPM 左右耳步頻導引音 (${i + 1}/${uniqueBpms.length})…`);
        tickMap.set(b, await renderTickCycleStereoPCM(b, sampleRate, guideVol));
      }
      if (breath32) {
        breathMap.set(b, await renderBreath32CyclePCM(b, sampleRate, guideVol));
      }
    }

    let totalSamples = 0;
    const segStarts = [];
    const segSamplesList = segments.map((seg) => {
      segStarts.push(totalSamples);
      const len = Math.round(seg.sec * sampleRate);
      totalSamples += len;
      return len;
    });

    const cueEvents = [];
    for (let i = 0; i < segments.length - 1; i++) {
      const segEndSec = (segStarts[i] + segSamplesList[i]) / sampleRate;
      const isUp = segments[i + 1].bpm >= segments[i].bpm;
      cueEvents.push({ startSec: segEndSec - 3.0, freq: 660, durSec: 0.14, amp: 0.35 });
      cueEvents.push({ startSec: segEndSec - 2.0, freq: 660, durSec: 0.14, amp: 0.35 });
      cueEvents.push({ startSec: segEndSec - 1.0, freq: 880, durSec: 0.16, amp: 0.40 });
      const chimeNotes = isUp ? [72, 76, 79, 84] : [79, 76, 72];
      chimeNotes.forEach((m, k) => {
        cueEvents.push({ startSec: segEndSec + k * 0.065, freq: midi(m), durSec: 0.25, amp: 0.32 });
      });
    }

    if (onProgress) onProgress(`正在串流拼接 ${Math.round(totalSecAll / 60)} 分鐘立體聲課表${isRealAudio ? `（${playlist.length} 首輪播）` : ''}…`);
    const { buffer, view } = createStereoWavBuffer(totalSamples, sampleRate);
    const chunkCap = sampleRate * 30;
    const cL = new Float32Array(chunkCap);
    const cR = new Float32Array(chunkCap);
    const plState = { trackIdx: 0, pos: 0 };

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const segStartGlobal = segStarts[i];
      const segLen = segSamplesList[i];
      const bCycle = breath32 ? breathMap.get(seg.bpm) : null;
      const fadeSamples = Math.min(Math.floor(0.06 * sampleRate), Math.floor(segLen / 4));
      const tCycle = (isRealAudio && guideTick) ? tickMap.get(seg.bpm) : null;
      const sCycle = !isRealAudio ? cycleMap.get(seg.bpm) : null;

      for (let segOff = 0; segOff < segLen; segOff += chunkCap) {
        const len = Math.min(chunkCap, segLen - segOff);
        const globalOff = segStartGlobal + segOff;
        cL.fill(0, 0, len);
        cR.fill(0, 0, len);

        if (isRealAudio) {
          mixResampledPlaylistStereo(
            cL, cR, len, prepList, seg.bpm, keepOrigSpeed, sampleRate,
            fadeSamples, i > 0 && segOff === 0, i < segments.length - 1 && (segOff + len >= segLen), plState
          );
          if (tCycle) {
            const tLen = tCycle.length;
            for (let j = 0; j < len; j++) {
              const ti = (segOff + j) % tLen;
              cL[j] += tCycle.L[ti];
              cR[j] += tCycle.R[ti];
            }
          }
          if (bCycle) {
            const bLen = bCycle.length;
            for (let j = 0; j < len; j++) {
              const bv = bCycle[(segOff + j) % bLen];
              cL[j] += bv;
              cR[j] += bv;
            }
          }
        } else {
          const cLen = sCycle.length;
          for (let j = 0; j < len; j++) {
            const posInSeg = segOff + j;
            const ci = posInSeg % cLen;
            let sL = sCycle.L[ci];
            let sR = sCycle.R[ci];
            if (bCycle) {
              const bv = bCycle[posInSeg % bCycle.length];
              sL += bv;
              sR += bv;
            }
            let env = 1.0;
            if (i > 0 && posInSeg < fadeSamples) env *= posInSeg / fadeSamples;
            if (i < segments.length - 1 && posInSeg >= segLen - fadeSamples) env *= (segLen - posInSeg) / fadeSamples;
            cL[j] = sL * env;
            cR[j] = sR * env;
          }
        }

        const chunkStartSec = globalOff / sampleRate;
        const chunkEndSec = (globalOff + len) / sampleRate;
        for (let k = 0; k < cueEvents.length; k++) {
          const ev = cueEvents[k];
          if (ev.startSec + ev.durSec < chunkStartSec || ev.startSec > chunkEndSec) continue;
          const relStartSec = ev.startSec - chunkStartSec;
          mixBeepIntoStereoPCM(cL, cR, sampleRate, relStartSec, ev.freq, ev.durSec, ev.amp);
        }

        writeStereoChunkToWav(view, globalOff, cL, cR, len);
      }
    }

    if (onProgress) onProgress('正在完成立體聲 .WAV 封裝…');
    return { blob: new Blob([buffer], { type: 'audio/wav' }), durationSec: totalSamples / sampleRate };
  }

  window.RunBeatAudio = {
    BUILTIN_TRACKS,
    RunBeatEngine,
    loadAudioFromUrl,
    loadAudioFromFile,
    exportSteadyWav,
    exportWorkoutWav,
    getSectionLabel
  };
})();
