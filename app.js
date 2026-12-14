/* RunBeat App Controller — 170->180 Cadence Progression Workouts, Live Pulse, Wake Lock & WAV Export */

(() => {
  'use strict';

  const STORAGE_PREFS = 'runbeat_prefs_v1';

  // ---- Curated Progressive Workout Templates (offsets relative to user's configurable baseBpm!) ----
  const clampBpm = (v) => Math.max(140, Math.min(195, Math.round(v)));

  const WORKOUT_TEMPLATES = [
    {
      id: 'w1_173',
      title: '🌱 第 1～2 週：微幅提頻入門',
      segments: [
        { name: '暖身慢跑', offset: 0, min: 4 },
        { name: '提頻組 #1', offset: 3, min: 3 },
        { name: '輕鬆恢復 #1', offset: 0, min: 2 },
        { name: '提頻組 #2', offset: 3, min: 3 },
        { name: '輕鬆恢復 #2', offset: 0, min: 2 },
        { name: '提頻組 #3', offset: 3, min: 3 },
        { name: '輕鬆恢復 #3', offset: 0, min: 2 },
        { name: '緩和收操', offset: -4, min: 1 }
      ]
    },
    {
      id: 'w2_176',
      title: '⚡ 第 3～4 週：中階間歇拉頻',
      segments: [
        { name: '暖身慢跑', offset: 0, min: 4 },
        { name: '拉頻組 #1', offset: 6, min: 3 },
        { name: '輕鬆恢復 #1', offset: 0, min: 2 },
        { name: '拉頻組 #2', offset: 6, min: 3 },
        { name: '輕鬆恢復 #2', offset: 0, min: 2 },
        { name: '拉頻組 #3', offset: 6, min: 3 },
        { name: '輕鬆恢復 #3', offset: 0, min: 2 },
        { name: '🔥 高頻神經記憶衝刺', offset: 10, min: 1 },
        { name: '緩和收操', offset: -2, min: 4 }
      ]
    },
    {
      id: 'w3_178',
      title: '🔥 第 5～6 週：穩定巡航提頻',
      segments: [
        { name: '暖身慢跑', offset: 2, min: 4 },
        { name: '巡航組 #1', offset: 8, min: 4 },
        { name: '輕鬆恢復 #1', offset: 2, min: 2 },
        { name: '巡航組 #2', offset: 8, min: 4 },
        { name: '輕鬆恢復 #2', offset: 2, min: 2 },
        { name: '巡航組 #3', offset: 8, min: 4 },
        { name: '輕鬆恢復 #3', offset: 2, min: 2 },
        { name: '緩和收操', offset: -2, min: 3 }
      ]
    },
    {
      id: 'w4_180',
      title: '👑 第 7 週+：目標高頻破關跑',
      segments: [
        { name: '暖身慢跑', offset: 4, min: 3 },
        { name: '過渡加速', offset: 7, min: 4 },
        { name: '👑 目標高頻主段', offset: 10, min: 12 },
        { name: '降頻緩和', offset: 4, min: 4 },
        { name: '輕鬆收操', offset: -4, min: 2 }
      ]
    },
    {
      id: 'w5_long',
      title: '🏃 長跑／復跑鎖頻（40 分鐘）',
      segments: [
        { name: '暖身啟動', offset: 0, min: 5 },
        { name: '穩定鎖頻主段', offset: 4, min: 30 },
        { name: '輕鬆收操', offset: -2, min: 5 }
      ]
    }
  ];

  // ---- DOM ----
  const tabBtns = document.querySelectorAll('.tab-btn');
  const btnWakeLock = document.getElementById('btnWakeLock');
  const footL = document.getElementById('footL');
  const footR = document.getElementById('footR');
  const stageBadge = document.getElementById('stageBadge');
  const btnBpmMinus = document.getElementById('btnBpmMinus');
  const btnBpmPlus = document.getElementById('btnBpmPlus');
  const bpmVal = document.getElementById('bpmVal');
  const bpmAdvice = document.getElementById('bpmAdvice');

  const workoutLiveBox = document.getElementById('workoutLiveBox');
  const wlSegName = document.getElementById('wlSegName');
  const wlTimer = document.getElementById('wlTimer');
  const wlFill = document.getElementById('wlFill');
  const wlNext = document.getElementById('wlNext');

  const btnPlay = document.getElementById('btnPlay');
  const steadyPanel = document.getElementById('steadyPanel');
  const bpmPresets = document.getElementById('bpmPresets');
  const bpmSlider = document.getElementById('bpmSlider');

  const workoutPanel = document.getElementById('workoutPanel');
  const workoutList = document.getElementById('workoutList');
  const baseBpmInput = document.getElementById('baseBpmInput');
  const btnBaseMinus = document.getElementById('btnBaseMinus');
  const btnBasePlus = document.getElementById('btnBasePlus');
  const baseBpmChips = document.getElementById('baseBpmChips');
  const seSummary = document.getElementById('seSummary');
  const segEditorList = document.getElementById('segEditorList');
  const btnAddSeg = document.getElementById('btnAddSeg');
  const btnResetWorkout = document.getElementById('btnResetWorkout');

  const styleGrid = document.getElementById('styleGrid');
  const sourceTabs = document.getElementById('sourceTabs');
  const synthPanel = document.getElementById('synthPanel');
  const trackPanel = document.getElementById('trackPanel');
  const trackGrid = document.getElementById('trackGrid');
  const trackLoadStatus = document.getElementById('trackLoadStatus');
  const trackPlaylistHint = document.getElementById('trackPlaylistHint');
  const btnPickModern = document.getElementById('btnPickModern');
  const btnPickClassical = document.getElementById('btnPickClassical');
  const btnPickAll = document.getElementById('btnPickAll');
  const customPanel = document.getElementById('customPanel');
  const customFileInput = document.getElementById('customFileInput');
  const customFileLabel = document.getElementById('customFileLabel');
  const customFileMeta = document.getElementById('customFileMeta');
  const customListWrap = document.getElementById('customListWrap');
  const customListSummary = document.getElementById('customListSummary');
  const customTrackList = document.getElementById('customTrackList');
  const btnClearCustom = document.getElementById('btnClearCustom');
  const customBpmBox = document.getElementById('customBpmBox');
  const customEditTitle = document.getElementById('customEditTitle');
  const customBpmInput = document.getElementById('customBpmInput');
  const btnCustomHalf = document.getElementById('btnCustomHalf');
  const btnCustomMinus = document.getElementById('btnCustomMinus');
  const btnCustomPlus = document.getElementById('btnCustomPlus');
  const btnCustomDouble = document.getElementById('btnCustomDouble');
  const btnTapBpm = document.getElementById('btnTapBpm');
  const customRatioInfo = document.getElementById('customRatioInfo');
  const customWarn = document.getElementById('customWarn');
  const musicVolRow = document.getElementById('musicVolRow');
  const musicVolSlider = document.getElementById('musicVolSlider');
  const musicVolVal = document.getElementById('musicVolVal');
  const autoGainBadge = document.getElementById('autoGainBadge');
  const guideVolSlider = document.getElementById('guideVolSlider');
  const guideVolVal = document.getElementById('guideVolVal');
  const keepOrigRow = document.getElementById('keepOrigRow');
  const chkKeepOrigSpeed = document.getElementById('chkKeepOrigSpeed');
  const rateHint = document.getElementById('rateHint');

  const chkGuideTick = document.getElementById('chkGuideTick');
  const chkBreath32 = document.getElementById('chkBreath32');
  const breathBox = document.getElementById('breathBox');
  const breathLabel = document.getElementById('breathLabel');
  const breathFootHint = document.getElementById('breathFootHint');
  const breathDots = document.querySelectorAll('#breathDots .b-dot');

  const exportDurRow = document.getElementById('exportDurRow');
  const exportWorkoutNote = document.getElementById('exportWorkoutNote');
  const btnExportWav = document.getElementById('btnExportWav');
  const exportStatus = document.getElementById('exportStatus');
  const wavPlayerWrap = document.getElementById('wavPlayerWrap');
  const wavFileName = document.getElementById('wavFileName');
  const wavDownloadLink = document.getElementById('wavDownloadLink');
  const wavAudio = document.getElementById('wavAudio');

  // ---- State ----
  const prefs = loadPrefs();
  let mode = prefs.mode || 'steady';          // 'steady' | 'workout'
  let bpm = prefs.bpm || 172;
  const BUILTIN_TRACKS = window.RunBeatAudio.BUILTIN_TRACKS || [];
  const validTrackIds = new Set(BUILTIN_TRACKS.map((t) => t.id));
  let audioSource = ['synth', 'track', 'custom'].includes(prefs.audioSource) ? prefs.audioSource : 'synth';
  let selectedTrackIds = Array.isArray(prefs.selectedTrackIds)
    ? prefs.selectedTrackIds.filter((id) => validTrackIds.has(id))
    : (prefs.selectedTrackId && validTrackIds.has(prefs.selectedTrackId)
      ? [prefs.selectedTrackId]
      : (BUILTIN_TRACKS[0] ? [BUILTIN_TRACKS[0].id] : []));
  if (selectedTrackIds.length === 0 && BUILTIN_TRACKS[0]) selectedTrackIds = [BUILTIN_TRACKS[0].id];

  let musicVol = (prefs.ver >= 6 && typeof prefs.musicVol === 'number') ? Math.max(0.4, Math.min(1.5, prefs.musicVol)) : 1.0;
  let guideVol = (prefs.ver >= 6 && typeof prefs.guideVol === 'number') ? Math.max(0.3, Math.min(1.5, prefs.guideVol)) : 1.0;
  let keepOrigSpeed = prefs.keepOrigSpeed === true;

  // Decoded audio cache for built-in playlist & multi-song custom playlist
  const decodedBuiltinMap = new Map(); // id -> { id, title, buffer, durationSec, firstBeatSec, trimEndSec, autoGain, origBpm }
  let customPlaylist = [];             // [{ id, title, buffer, durationSec, firstBeatSec, trimEndSec, autoGain, origBpm, rawBpm, folded }]
  let activeCustomIdx = 0;
  let nowPlayingTrack = null;          // { idx, title, total, autoGain }
  let tapTimes = [];

  let style = prefs.style || 'synthwave';
  let guideTick = prefs.guideTick !== false;
  let breath32 = prefs.breath32 === true;
  let baseBpm = typeof prefs.baseBpm === 'number' ? Math.max(150, Math.min(185, Math.round(prefs.baseBpm))) : 170;
  let workoutId = WORKOUT_TEMPLATES.some((w) => w.id === prefs.workoutId) ? prefs.workoutId : WORKOUT_TEMPLATES[0].id;
  // Per-workout user overrides: { [workoutId]: [{ name, bpm, sec }, ...] }
  let customWorkouts = (prefs.customWorkouts && typeof prefs.customWorkouts === 'object') ? prefs.customWorkouts : {};
  const VALID_EXPORT_MINS = [1.5, 5, 10, 20];
  let exportMin = VALID_EXPORT_MINS.includes(Number(prefs.exportMin)) ? Number(prefs.exportMin) : 1.5;

  let isPlaying = false;
  let wakeLock = null;
  let wakeLockWanted = false;
  let currentWavUrl = null;

  // Live workout runner state
  let wkTimerId = null;
  let wkElapsedSec = 0;
  let wkLastSegIdx = -1;
  let wkLastCountdownSec = -1;
  let wkStartPerf = 0;

  const engine = new window.RunBeatAudio.RunBeatEngine();

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {};
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_PREFS, JSON.stringify({
        ver: 8, mode, bpm, style, guideTick, breath32, baseBpm, workoutId, customWorkouts, exportMin,
        audioSource, selectedTrackIds, musicVol, guideVol, keepOrigSpeed
      }));
    } catch (_) {}
  }

  function buildWorkoutFromTemplate(tpl) {
    const hasCustom = Array.isArray(customWorkouts[tpl.id]) && customWorkouts[tpl.id].length > 0;
    const segments = hasCustom
      ? customWorkouts[tpl.id].map((s) => ({
          name: String(s.name || '階段'),
          bpm: clampBpm(s.bpm),
          sec: Math.max(60, Math.min(3600, Math.round(s.sec)))
        }))
      : tpl.segments.map((s) => ({
          name: s.name,
          bpm: clampBpm(baseBpm + s.offset),
          sec: s.min * 60
        }));

    const totalMin = Math.round(segments.reduce((acc, s) => acc + s.sec, 0) / 60);
    const bpms = segments.map((s) => s.bpm);
    const minB = Math.min(...bpms);
    const maxB = Math.max(...bpms);
    const rangeTxt = minB === maxB ? `${maxB} BPM` : `${segments[0].bpm}→${maxB}`;
    const badge = `${totalMin} 分鐘・${rangeTxt}${hasCustom ? ' ✏️' : ''}`;
    const desc = segments
      .map((s) => `${s.name} ${Math.round(s.sec / 60)}分(${s.bpm})`)
      .join(' → ');

    return { id: tpl.id, title: tpl.title, badge, desc, segments, isCustomized: hasCustom };
  }

  function getSelectedWorkout() {
    const tpl = WORKOUT_TEMPLATES.find((w) => w.id === workoutId) || WORKOUT_TEMPLATES[0];
    return buildWorkoutFromTemplate(tpl);
  }

  function ensureEditableSegments() {
    if (!Array.isArray(customWorkouts[workoutId]) || customWorkouts[workoutId].length === 0) {
      const wk = getSelectedWorkout();
      customWorkouts[workoutId] = wk.segments.map((s) => ({ ...s }));
    }
    return customWorkouts[workoutId];
  }

  function getSelectedBuiltinTracks() {
    const list = selectedTrackIds
      .map((id) => BUILTIN_TRACKS.find((t) => t.id === id))
      .filter(Boolean);
    return list.length ? list : (BUILTIN_TRACKS[0] ? [BUILTIN_TRACKS[0]] : []);
  }

  function getActiveAudioPayload() {
    if (audioSource === 'track') {
      const playlist = selectedTrackIds
        .map((id) => decodedBuiltinMap.get(id))
        .filter(Boolean);
      return { audioSource: 'track', playlist, keepOrigSpeed, musicVol, guideVol };
    }
    if (audioSource === 'custom') {
      return { audioSource: 'custom', playlist: customPlaylist, keepOrigSpeed, musicVol, guideVol };
    }
    return { audioSource: 'synth', playlist: [], keepOrigSpeed: false, musicVol, guideVol };
  }

  async function ensureSelectedTracksLoaded() {
    if (audioSource !== 'track') return true;
    const targets = getSelectedBuiltinTracks();
    if (!targets.length) return false;

    const missing = targets.filter((t) => !decodedBuiltinMap.has(t.id));
    if (missing.length > 0) {
      trackLoadStatus.classList.remove('hidden', 'err');
      for (let i = 0; i < missing.length; i++) {
        const tr = missing[i];
        trackLoadStatus.textContent = `⏳ 正在載入「${tr.title}」並校正響度 (${i + 1}/${missing.length})…`;
        try {
          const decoded = await window.RunBeatAudio.loadAudioFromUrl(tr.url);
          decodedBuiltinMap.set(tr.id, {
            ...decoded,
            id: tr.id,
            title: tr.title,
            origBpm: tr.origBpm
          });
        } catch (err) {
          console.error(err);
          trackLoadStatus.classList.add('err');
          if (location.protocol === 'file:') {
            trackLoadStatus.textContent = '⚠️ 瀏覽器安全限制禁止直接雙擊本機 index.html 載入內建 MP3；請透過 GitHub Pages 或本機伺服器開啟，或直接切到「📂 自訂 MP3」匯入多首音檔！';
          } else {
            trackLoadStatus.textContent = `❌ 無法載入 ${tr.title}（請確認 tracks 資料夾已一併上傳）。`;
          }
          return false;
        }
      }
    }

    const totalSec = targets.reduce((acc, t) => acc + (decodedBuiltinMap.get(t.id)?.durationSec || 0), 0);
    trackLoadStatus.classList.remove('hidden', 'err');
    trackLoadStatus.textContent = `✅ 已就緒：${targets.length} 首輪播（總曲長 ${formatMMSS(totalSec)}）`;
    if (isPlaying && audioSource === 'track') {
      engine.setParams(getActiveAudioPayload());
    }
    syncUI();
    return true;
  }

  function renderTrackList() {
    if (!trackGrid) return;
    trackGrid.innerHTML = '';
    trackPlaylistHint.textContent = `已選 ${selectedTrackIds.length} 首輪播（點擊曲目可複選或取消，依序接續播放）`;

    const groups = [
      { key: 'modern', label: '🔥 電音／搖滾（CC BY 4.0・精準定拍）' },
      { key: 'classical', label: '🎻 疾速古典（公眾領域 / CC BY-SA・真實演奏）' }
    ];
    for (const grp of groups) {
      const items = BUILTIN_TRACKS.filter((t) => (t.category || 'modern') === grp.key);
      if (!items.length) continue;
      const head = document.createElement('div');
      head.className = 'track-group-title';
      head.textContent = grp.label;
      trackGrid.appendChild(head);

      for (const tr of items) {
        const orderIdx = selectedTrackIds.indexOf(tr.id);
        const isSelected = orderIdx >= 0;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'track-item' + (isSelected ? ' active' : '');
        const pillText = tr.category === 'classical' ? tr.tag : `${tr.origBpm} BPM`;
        const orderHtml = isSelected
          ? `<span class="track-order-badge">#${orderIdx + 1}</span>`
          : `<span class="track-order-badge off">＋</span>`;
        btn.innerHTML = `
          <div class="track-left">
            ${orderHtml}
            <span class="track-ico">${tr.icon}</span>
            <div class="track-info">
              <strong>${tr.title}${tr.category === 'classical' ? '' : '・' + tr.tag}</strong>
              <small>${tr.desc}</small>
            </div>
          </div>
          <span class="track-bpm-pill">${pillText}</span>
        `;
        btn.addEventListener('click', async () => {
          const curIdx = selectedTrackIds.indexOf(tr.id);
          if (curIdx >= 0) {
            if (selectedTrackIds.length > 1) {
              selectedTrackIds.splice(curIdx, 1);
            }
          } else {
            selectedTrackIds.push(tr.id);
          }
          savePrefs();
          syncUI();
          if (selectedTrackIds.includes(tr.id)) {
            await ensureSelectedTracksLoaded();
          } else if (isPlaying && audioSource === 'track') {
            engine.setParams(getActiveAudioPayload());
          }
        });
        trackGrid.appendChild(btn);
      }
    }
  }

  function renderCustomTrackList() {
    if (!customTrackList) return;
    const hasItems = customPlaylist.length > 0;
    customListWrap.classList.toggle('hidden', !hasItems);
    customBpmBox.classList.toggle('hidden', !hasItems);
    if (!hasItems) return;

    if (activeCustomIdx >= customPlaylist.length) activeCustomIdx = customPlaylist.length - 1;
    const totalSec = customPlaylist.reduce((acc, t) => acc + t.durationSec, 0);
    customListSummary.textContent = `自訂輪播清單：共 ${customPlaylist.length} 首（總曲長 ${formatMMSS(totalSec)}）`;

    customTrackList.innerHTML = '';
    customPlaylist.forEach((tr, idx) => {
      const item = document.createElement('div');
      item.className = 'track-item' + (idx === activeCustomIdx ? ' active' : '');
      item.innerHTML = `
        <div class="track-left">
          <span class="track-order-badge">#${idx + 1}</span>
          <div class="track-info">
            <strong>${tr.title}</strong>
            <small>${formatMMSS(tr.durationSec)}・原速 ${tr.origBpm} BPM${tr.folded ? ' (半速換算)' : ''}</small>
          </div>
        </div>
        <div class="custom-tr-right">
          <span class="track-bpm-pill">${tr.origBpm} BPM</span>
          <button class="se-del" type="button" title="移除此首">✕</button>
        </div>
      `;
      item.addEventListener('click', (e) => {
        if (e.target.closest('.se-del')) return;
        activeCustomIdx = idx;
        syncUI();
      });
      item.querySelector('.se-del').addEventListener('click', (e) => {
        e.stopPropagation();
        customPlaylist.splice(idx, 1);
        if (activeCustomIdx >= customPlaylist.length) activeCustomIdx = Math.max(0, customPlaylist.length - 1);
        if (customPlaylist.length === 0) {
          customFileLabel.textContent = '點此選取一首或多首 MP3 / M4A / WAV（可連續追加）';
          customFileMeta.textContent = '每首自動偵測 BPM 並依序輪播，同步鎖定 170→180 步頻與匯出 WAV';
          if (isPlaying && audioSource === 'custom') stopPlayback();
        } else if (isPlaying && audioSource === 'custom') {
          engine.setParams(getActiveAudioPayload());
        }
        syncUI();
      });
      customTrackList.appendChild(item);
    });
  }

  function getWorkoutTotalSec(wk) {
    return wk.segments.reduce((acc, s) => acc + s.sec, 0);
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function getAdviceForBpm(b) {
    if (b < 165) return '輕鬆熱身 / 恢復跑區間：放鬆肩膀、輕快落腳';
    if (b <= 170) return '目前起點 170：建立穩定雙手擺臂節奏';
    if (b <= 173) return '第 1～2 週目標：微幅提頻，維持原配速、刻意縮小步幅';
    if (b <= 176) return '第 3～4 週目標：腳底輕觸即收，落點收在身體正下方';
    if (b <= 179) return '第 5～6 週目標：非常接近 180！用擺臂帶動雙腳最省力';
    if (b <= 182) return '👑 黃金 180 步頻：膝蓋衝擊最小、最有效率的巡航節奏！';
    return '🔥 高頻衝刺區間：適合短時間間歇跑或加速段！';
  }

  // ---- Footstep & 3:2 Breathing Visual Pulse ----
  let footClearTimer = null;
  function clearBreathDots() {
    breathDots.forEach((d) => d.classList.remove('active'));
    breathLabel.textContent = '🌬️ 3:2 節律呼吸（吸 3 步・呼 2 步）';
    breathLabel.classList.remove('exhale');
    breathFootHint.textContent = '左右腳交替呼氣';
  }

  engine.onTrackChange = (idx, tr, total) => {
    nowPlayingTrack = { idx, title: tr.title, total, autoGain: tr.autoGain || 1.0 };
    if (audioSource === 'track') {
      trackLoadStatus.classList.remove('hidden', 'err');
      trackLoadStatus.textContent = total > 1
        ? `🎵 輪播中 (${idx + 1}/${total})：${tr.title}`
        : `🎵 播放中：${tr.title}`;
    }
    if (mode === 'steady' && isPlaying) {
      stageBadge.textContent = total > 1 ? `🎵 (${idx + 1}/${total}) ${tr.title}` : `🎵 ${tr.title}`;
    }
    if (tr.autoGain && tr.autoGain > 1.12) {
      autoGainBadge.classList.remove('hidden');
      autoGainBadge.textContent = `自動響度增壓 ×${tr.autoGain.toFixed(1)}`;
    } else {
      autoGainBadge.classList.add('hidden');
    }
  };

  engine.onBeatVisual = (stepIdx) => {
    const isLeft = (stepIdx % 2) === 0;
    footL.classList.toggle('hit-l', isLeft);
    footR.classList.toggle('hit-r', !isLeft);
    if (mode === 'steady') {
      if (audioSource === 'synth' && window.RunBeatAudio.getSectionLabel) {
        stageBadge.textContent = `▶ ${window.RunBeatAudio.getSectionLabel(stepIdx)}`;
      } else if (nowPlayingTrack) {
        stageBadge.textContent = nowPlayingTrack.total > 1
          ? `🎵 (${nowPlayingTrack.idx + 1}/${nowPlayingTrack.total}) ${nowPlayingTrack.title}`
          : `🎵 ${nowPlayingTrack.title}`;
      }
    }
    if (breath32) {
      const bStep = stepIdx % 5;
      const isExhale = bStep >= 3;
      breathDots.forEach((d) => {
        d.classList.toggle('active', Number(d.dataset.b) === bStep);
      });
      breathLabel.textContent = isExhale
        ? `💨 呼氣（${bStep - 2} / 2 步）`
        : `🌬️ 吸氣（${bStep + 1} / 3 步）`;
      breathLabel.classList.toggle('exhale', isExhale);
      if (bStep === 3) {
        breathFootHint.textContent = isLeft ? '本輪：左腳起呼' : '本輪：右腳起呼';
      } else if (bStep === 0) {
        breathFootHint.textContent = isLeft ? '左腳起吸' : '右腳起吸';
      }
    }
    if (footClearTimer) clearTimeout(footClearTimer);
    footClearTimer = setTimeout(() => {
      footL.classList.remove('hit-l');
      footR.classList.remove('hit-r');
    }, 115);
  };

  // ---- Screen Wake Lock ----
  async function updateWakeLock() {
    if (!('wakeLock' in navigator)) {
      btnWakeLock.textContent = '☀️ 不支援';
      btnWakeLock.disabled = true;
      return;
    }
    try {
      if (wakeLockWanted && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => {
          wakeLock = null;
          btnWakeLock.classList.remove('active');
        });
        btnWakeLock.classList.add('active');
      } else if (!wakeLockWanted && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
        btnWakeLock.classList.remove('active');
      }
    } catch (_) {
      btnWakeLock.classList.remove('active');
    }
  }

  btnWakeLock.addEventListener('click', () => {
    wakeLockWanted = !wakeLockWanted;
    updateWakeLock();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && wakeLockWanted) {
      updateWakeLock();
    }
  });

  // ---- UI Sync ----
  function renderWorkoutList() {
    workoutList.innerHTML = '';
    for (const tpl of WORKOUT_TEMPLATES) {
      const wk = buildWorkoutFromTemplate(tpl);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wk-item' + (wk.id === workoutId ? ' active' : '');
      btn.innerHTML = `
        <div class="wk-top">
          <strong>${wk.title}</strong>
          <span class="wk-badge">${wk.badge}</span>
        </div>
        <div class="wk-desc">${wk.desc}</div>
      `;
      btn.addEventListener('click', () => {
        workoutId = wk.id;
        savePrefs();
        if (isPlaying && mode === 'workout') stopPlayback();
        syncUI();
      });
      workoutList.appendChild(btn);
    }
  }

  function renderSegmentEditor(wk) {
    if (!segEditorList) return;
    const totalMin = Math.round(getWorkoutTotalSec(wk) / 60);
    seSummary.textContent = `共 ${wk.segments.length} 段・總長 ${totalMin} 分鐘（單段可設 1～60 分鐘）`;
    btnResetWorkout.disabled = !wk.isCustomized;

    segEditorList.innerHTML = '';
    wk.segments.forEach((seg, idx) => {
      const row = document.createElement('div');
      row.className = 'se-row';
      const mins = Math.max(1, Math.round(seg.sec / 60));

      row.innerHTML = `
        <div class="se-row-top">
          <span class="se-idx">#${idx + 1}</span>
          <input class="se-name" type="text" value="${seg.name.replace(/"/g, '&quot;')}" aria-label="段落名稱" />
          <button class="se-del" type="button" ${wk.segments.length <= 1 ? 'disabled' : ''} title="刪除此段">✕</button>
        </div>
        <div class="se-row-bot">
          <div class="se-field">
            <span>步頻</span>
            <button class="se-btn se-bpm-m" type="button">−</button>
            <input class="se-num se-bpm-in" type="number" min="140" max="195" value="${seg.bpm}" aria-label="該段步頻" />
            <button class="se-btn se-bpm-p" type="button">+</button>
          </div>
          <div class="se-field">
            <span>時間(分)</span>
            <button class="se-btn se-min-m" type="button">−</button>
            <input class="se-num se-min-in" type="number" min="1" max="60" value="${mins}" aria-label="該段分鐘數" />
            <button class="se-btn se-min-p" type="button">+</button>
            <button class="se-btn se-min-p5" type="button">+5</button>
          </div>
        </div>
      `;

      const commitSeg = (mutator) => {
        const list = ensureEditableSegments();
        mutator(list[idx], list);
        savePrefs();
        if (isPlaying && mode === 'workout') stopPlayback();
        syncUI();
      };

      row.querySelector('.se-name').addEventListener('change', (e) => {
        commitSeg((s) => { s.name = e.target.value.trim() || `階段 #${idx + 1}`; });
      });
      row.querySelector('.se-del').addEventListener('click', () => {
        commitSeg((_, list) => { if (list.length > 1) list.splice(idx, 1); });
      });
      row.querySelector('.se-bpm-m').addEventListener('click', () => {
        commitSeg((s) => { s.bpm = clampBpm(s.bpm - 1); });
      });
      row.querySelector('.se-bpm-p').addEventListener('click', () => {
        commitSeg((s) => { s.bpm = clampBpm(s.bpm + 1); });
      });
      row.querySelector('.se-bpm-in').addEventListener('change', (e) => {
        commitSeg((s) => { s.bpm = clampBpm(Number(e.target.value) || s.bpm); });
      });
      row.querySelector('.se-min-m').addEventListener('click', () => {
        commitSeg((s) => { s.sec = Math.max(60, s.sec - 60); });
      });
      row.querySelector('.se-min-p').addEventListener('click', () => {
        commitSeg((s) => { s.sec = Math.min(3600, s.sec + 60); });
      });
      row.querySelector('.se-min-p5').addEventListener('click', () => {
        commitSeg((s) => { s.sec = Math.min(3600, s.sec + 300); });
      });
      row.querySelector('.se-min-in').addEventListener('change', (e) => {
        const nextMin = Math.max(1, Math.min(60, Math.round(Number(e.target.value) || mins)));
        commitSeg((s) => { s.sec = nextMin * 60; });
      });

      segEditorList.appendChild(row);
    });
  }

  function syncUI() {
    tabBtns.forEach((b) => {
      const active = b.dataset.mode === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    steadyPanel.classList.toggle('hidden', mode !== 'steady');
    workoutPanel.classList.toggle('hidden', mode !== 'workout');
    workoutLiveBox.classList.toggle('hidden', mode !== 'workout');
    exportDurRow.classList.toggle('hidden', mode !== 'steady');
    exportWorkoutNote.classList.toggle('hidden', mode !== 'workout');

    const disableNudge = mode === 'workout';
    btnBpmMinus.disabled = disableNudge;
    btnBpmPlus.disabled = disableNudge;

    const wk = getSelectedWorkout();
    const displayBpm = mode === 'steady'
      ? bpm
      : (isPlaying && wkLastSegIdx >= 0 ? wk.segments[wkLastSegIdx].bpm : wk.segments[0].bpm);

    bpmVal.textContent = String(displayBpm);
    bpmAdvice.textContent = getAdviceForBpm(displayBpm);
    bpmSlider.value = String(bpm);

    if (mode === 'steady') {
      if (!isPlaying) {
        stageBadge.textContent = audioSource === 'synth'
          ? '定速模式'
          : (audioSource === 'track' ? `🎵 已選 ${selectedTrackIds.length} 首輪播` : `📂 自訂 ${customPlaylist.length} 首`);
      } else if (nowPlayingTrack && audioSource !== 'synth') {
        stageBadge.textContent = nowPlayingTrack.total > 1
          ? `🎵 (${nowPlayingTrack.idx + 1}/${nowPlayingTrack.total}) ${nowPlayingTrack.title}`
          : `🎵 ${nowPlayingTrack.title}`;
      }
    } else {
      const seg = wkLastSegIdx >= 0 ? wk.segments[wkLastSegIdx] : wk.segments[0];
      stageBadge.textContent = isPlaying ? seg.name : wk.badge;
      if (!isPlaying) {
        const totalSec = getWorkoutTotalSec(wk);
        wlSegName.textContent = `第 1 段：${wk.segments[0].name}（${wk.segments[0].bpm} BPM）`;
        wlTimer.textContent = `00:00 / ${formatMMSS(totalSec)}`;
        wlFill.style.width = '0%';
        wlNext.textContent = wk.segments.length > 1
          ? `下一段：${wk.segments[1].name}・${wk.segments[1].bpm} BPM（${Math.round(wk.segments[1].sec / 60)} 分鐘）`
          : '單段課表';
      }
    }

    bpmPresets.querySelectorAll('.preset-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.bpm) === bpm);
    });

    sourceTabs.querySelectorAll('.src-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.src === audioSource);
    });
    synthPanel.classList.toggle('hidden', audioSource !== 'synth');
    trackPanel.classList.toggle('hidden', audioSource !== 'track');
    customPanel.classList.toggle('hidden', audioSource !== 'custom');
    keepOrigRow.classList.toggle('hidden', audioSource === 'synth');
    musicVolSlider.value = String(Math.round(musicVol * 100));
    musicVolVal.textContent = `${Math.round(musicVol * 100)}%`;
    guideVolSlider.value = String(Math.round(guideVol * 100));
    guideVolVal.textContent = `${Math.round(guideVol * 100)}%`;
    chkKeepOrigSpeed.checked = keepOrigSpeed;

    const firstBuiltinInfo = selectedTrackIds.length ? decodedBuiltinMap.get(selectedTrackIds[0]) : null;
    const activeCustomTr = customPlaylist[activeCustomIdx] || null;
    const displayAutoGain = nowPlayingTrack && isPlaying && audioSource !== 'synth'
      ? nowPlayingTrack.autoGain
      : (audioSource === 'track' ? firstBuiltinInfo?.autoGain : (audioSource === 'custom' ? activeCustomTr?.autoGain : null));

    if (displayAutoGain && displayAutoGain > 1.12) {
      autoGainBadge.classList.remove('hidden');
      autoGainBadge.textContent = `自動響度增壓 ×${displayAutoGain.toFixed(1)}`;
    } else {
      autoGainBadge.classList.add('hidden');
    }

    if (audioSource === 'synth') {
      rateHint.textContent = '32 小節四段式';
    } else if (audioSource === 'track') {
      const sel = getSelectedBuiltinTracks();
      if (keepOrigSpeed) {
        rateHint.textContent = `${sel.length} 首輪播・原速 ×1.00`;
      } else if (sel.length > 1) {
        rateHint.textContent = `${sel.length} 首自動對拍輪播`;
      } else {
        const tr = sel[0];
        const ratio = tr ? (displayBpm / tr.origBpm).toFixed(2) : '1.00';
        rateHint.textContent = tr ? `對拍變速 ×${ratio}` : '真實樂曲';
      }
    } else {
      if (activeCustomTr) {
        const ratioVal = keepOrigSpeed ? 1.0 : (displayBpm / activeCustomTr.origBpm);
        rateHint.textContent = keepOrigSpeed
          ? `${customPlaylist.length} 首・原速 ×1.00`
          : `${customPlaylist.length} 首・#${activeCustomIdx + 1} ×${ratioVal.toFixed(2)}`;
        customEditTitle.textContent = `微調 #${activeCustomIdx + 1} 原曲 BPM`;
        customRatioInfo.textContent = keepOrigSpeed
          ? '原速原調 ×1.00（Tick/呼吸鎖定目標步頻）'
          : `對拍變速 ×${ratioVal.toFixed(2)}（目標 ${displayBpm} BPM）`;
        customBpmInput.value = String(activeCustomTr.origBpm);
        if (!keepOrigSpeed && (ratioVal > 1.18 || ratioVal < 0.84)) {
          customWarn.classList.remove('hidden');
          customWarn.textContent = `💡 此首變速幅度較大（×${ratioVal.toFixed(2)}），可點「×2 / ÷2」切換半速拍，或勾選下方「保持原速原調」！`;
        } else {
          customWarn.classList.add('hidden');
        }
      } else {
        rateHint.textContent = '支援多選 MP3 / M4A / WAV';
      }
    }

    styleGrid.querySelectorAll('.style-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.style === style);
    });

    renderTrackList();
    renderCustomTrackList();

    exportDurRow.querySelectorAll('.dur-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.min) === exportMin);
    });

    chkGuideTick.checked = guideTick;
    chkBreath32.checked = breath32;
    breathBox.classList.toggle('hidden', !breath32);
    if (!isPlaying) clearBreathDots();

    btnPlay.textContent = isPlaying ? '⏹ 停止播放' : (mode === 'workout' ? '▶ 開始課表訓練' : '▶ 開始即時播放');
    btnPlay.classList.toggle('playing', isPlaying);

    baseBpmInput.value = String(baseBpm);
    baseBpmChips.querySelectorAll('.bb-chip').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.base) === baseBpm);
    });

    const wkTotalSec = getWorkoutTotalSec(wk);
    const wkTotalMin = Math.round(wkTotalSec / 60);
    const estSr = wkTotalSec > 1500 ? 16000 : 22050;
    const estMb = Math.round((wkTotalSec * estSr * 4) / (1024 * 1024));
    exportWorkoutNote.textContent = `將匯出完整課表立體聲 WAV：總長 ${wkTotalMin} 分鐘（預估約 ${estMb} MB${wkTotalSec > 1500 ? '・已自動啟用省記憶體模式' : ''}），含自動變速與 3-2-1 提示音。`;

    renderWorkoutList();
    renderSegmentEditor(wk);
  }

  // ---- Live Playback & Workout Progression ----
  function getSegmentAt(wk, elapsedSec) {
    let acc = 0;
    for (let i = 0; i < wk.segments.length; i++) {
      const end = acc + wk.segments[i].sec;
      if (elapsedSec < end) {
        return { idx: i, seg: wk.segments[i], segRemaining: end - elapsedSec };
      }
      acc = end;
    }
    return null;
  }

  function tickWorkout() {
    if (!isPlaying || mode !== 'workout') return;
    const wk = getSelectedWorkout();
    const totalSec = getWorkoutTotalSec(wk);
    wkElapsedSec = (performance.now() - wkStartPerf) / 1000;

    if (wkElapsedSec >= totalSec) {
      // Workout complete!
      engine.playCue('up');
      stopPlayback();
      stageBadge.textContent = '🎉 課表完成！';
      wlFill.style.width = '100%';
      wlTimer.textContent = `${formatMMSS(totalSec)} / ${formatMMSS(totalSec)}`;
      return;
    }

    const info = getSegmentAt(wk, wkElapsedSec);
    if (!info) return;

    // Segment transition!
    if (info.idx !== wkLastSegIdx) {
      const prevBpm = wkLastSegIdx >= 0 ? wk.segments[wkLastSegIdx].bpm : info.seg.bpm;
      wkLastSegIdx = info.idx;
      wkLastCountdownSec = -1;
      engine.setParams({ bpm: info.seg.bpm, style, guideTick, breath32 });
      if (info.idx > 0) {
        engine.playCue(info.seg.bpm >= prevBpm ? 'up' : 'down');
      }
      bpmVal.textContent = String(info.seg.bpm);
      bpmAdvice.textContent = getAdviceForBpm(info.seg.bpm);
      stageBadge.textContent = info.seg.name;
    }

    // 3-2-1 countdown beeps before next segment
    const remInt = Math.ceil(info.segRemaining);
    if (info.idx < wk.segments.length - 1 && remInt <= 3 && remInt >= 1 && remInt !== wkLastCountdownSec) {
      wkLastCountdownSec = remInt;
      engine.playCue('beep');
    }

    wlSegName.textContent = `${info.seg.name}（${info.seg.bpm} BPM・剩 ${formatMMSS(info.segRemaining)}）`;
    wlTimer.textContent = `${formatMMSS(wkElapsedSec)} / ${formatMMSS(totalSec)}`;
    wlFill.style.width = `${Math.min(100, (wkElapsedSec / totalSec) * 100).toFixed(1)}%`;

    if (info.idx < wk.segments.length - 1) {
      const nxt = wk.segments[info.idx + 1];
      wlNext.textContent = `下一段：${nxt.name}・${nxt.bpm} BPM（${Math.round(nxt.sec / 60)} 分鐘）`;
    } else {
      wlNext.textContent = '最後一段！保持輕快放鬆完成收操 💪';
    }
  }

  async function startPlayback() {
    // Synchronously unlock Web Audio on iOS Safari before any async MP3 fetch/decode!
    engine.unlock();
    // Pause any preview audio if playing
    if (!wavAudio.paused) wavAudio.pause();

    if (audioSource === 'track') {
      const ok = await ensureSelectedTracksLoaded();
      if (!ok) return;
    } else if (audioSource === 'custom' && customPlaylist.length === 0) {
      customFileMeta.textContent = '⚠️ 請先點上方區塊選取至少一首 MP3 / M4A / WAV 音檔！';
      return;
    }

    isPlaying = true;
    nowPlayingTrack = null;
    const wk = getSelectedWorkout();
    const startBpm = mode === 'steady' ? bpm : wk.segments[0].bpm;

    engine.setParams({ bpm: startBpm, style, guideTick, breath32, ...getActiveAudioPayload() });
    engine.start();

    if (mode === 'workout') {
      wkElapsedSec = 0;
      wkLastSegIdx = -1;
      wkLastCountdownSec = -1;
      wkStartPerf = performance.now();
      tickWorkout();
      wkTimerId = setInterval(tickWorkout, 200);
    }

    // Automatically request Wake Lock while running live
    if ('wakeLock' in navigator && !wakeLockWanted) {
      wakeLockWanted = true;
      updateWakeLock();
    }

    syncUI();
  }

  function stopPlayback() {
    isPlaying = false;
    nowPlayingTrack = null;
    engine.stop();
    if (wkTimerId) {
      clearInterval(wkTimerId);
      wkTimerId = null;
    }
    wkLastSegIdx = -1;
    footL.classList.remove('hit-l');
    footR.classList.remove('hit-r');
    clearBreathDots();
    syncUI();
  }

  // ---- Controls Wiring ----
  btnPlay.addEventListener('click', () => {
    if (isPlaying) stopPlayback();
    else startPlayback();
  });

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.mode === mode) return;
      if (isPlaying) stopPlayback();
      mode = btn.dataset.mode;
      savePrefs();
      syncUI();
    });
  });

  function setBpm(next) {
    bpm = Math.max(140, Math.min(195, Math.round(next)));
    savePrefs();
    if (isPlaying && mode === 'steady') {
      engine.setParams({ bpm });
    }
    syncUI();
  }

  // ---- Workout Base BPM & Custom Segment Editor Wiring ----
  function setBaseBpm(nextVal) {
    const clamped = Math.max(150, Math.min(185, Math.round(nextVal)));
    const delta = clamped - baseBpm;
    baseBpm = clamped;
    if (delta !== 0) {
      for (const id of Object.keys(customWorkouts)) {
        if (Array.isArray(customWorkouts[id])) {
          customWorkouts[id].forEach((s) => { s.bpm = clampBpm(s.bpm + delta); });
        }
      }
    }
    savePrefs();
    if (isPlaying && mode === 'workout') stopPlayback();
    syncUI();
  }

  btnBaseMinus.addEventListener('click', () => setBaseBpm(baseBpm - 1));
  btnBasePlus.addEventListener('click', () => setBaseBpm(baseBpm + 1));
  baseBpmInput.addEventListener('change', () => setBaseBpm(Number(baseBpmInput.value) || 170));
  baseBpmChips.querySelectorAll('.bb-chip').forEach((btn) => {
    btn.addEventListener('click', () => setBaseBpm(Number(btn.dataset.base)));
  });

  btnAddSeg.addEventListener('click', () => {
    const list = ensureEditableSegments();
    const last = list[list.length - 1];
    list.push({
      name: `自訂階段 #${list.length + 1}`,
      bpm: last ? last.bpm : baseBpm,
      sec: 600 // default 10 min
    });
    savePrefs();
    if (isPlaying && mode === 'workout') stopPlayback();
    syncUI();
  });

  btnResetWorkout.addEventListener('click', () => {
    delete customWorkouts[workoutId];
    savePrefs();
    if (isPlaying && mode === 'workout') stopPlayback();
    syncUI();
  });

  btnBpmMinus.addEventListener('click', () => setBpm(bpm - 1));
  btnBpmPlus.addEventListener('click', () => setBpm(bpm + 1));
  bpmSlider.addEventListener('input', () => setBpm(Number(bpmSlider.value)));

  bpmPresets.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => setBpm(Number(btn.dataset.bpm)));
  });

  sourceTabs.querySelectorAll('.src-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextSrc = btn.dataset.src;
      if (nextSrc === audioSource) return;
      audioSource = nextSrc;
      savePrefs();
      syncUI();
      if (audioSource === 'track') {
        const ok = await ensureSelectedTracksLoaded();
        if (!ok && isPlaying) stopPlayback();
      } else if (audioSource === 'custom' && customPlaylist.length === 0 && isPlaying) {
        stopPlayback();
      } else if (isPlaying) {
        engine.setParams(getActiveAudioPayload());
      }
    });
  });

  // Quick Multi-Track Playlist Preset Buttons
  async function applyQuickTrackSelection(ids) {
    selectedTrackIds = ids.slice();
    savePrefs();
    syncUI();
    await ensureSelectedTracksLoaded();
  }

  btnPickModern.addEventListener('click', () => {
    applyQuickTrackSelection(BUILTIN_TRACKS.filter((t) => (t.category || 'modern') === 'modern').map((t) => t.id));
  });
  btnPickClassical.addEventListener('click', () => {
    applyQuickTrackSelection(BUILTIN_TRACKS.filter((t) => t.category === 'classical').map((t) => t.id));
  });
  btnPickAll.addEventListener('click', () => {
    applyQuickTrackSelection(BUILTIN_TRACKS.map((t) => t.id));
  });

  musicVolSlider.addEventListener('input', () => {
    musicVol = Number(musicVolSlider.value) / 100;
    musicVolVal.textContent = `${Math.round(musicVol * 100)}%`;
    savePrefs();
    engine.setParams({ musicVol });
  });

  guideVolSlider.addEventListener('input', () => {
    guideVol = Number(guideVolSlider.value) / 100;
    guideVolVal.textContent = `${Math.round(guideVol * 100)}%`;
    savePrefs();
    engine.setParams({ guideVol });
  });

  chkKeepOrigSpeed.addEventListener('change', () => {
    keepOrigSpeed = chkKeepOrigSpeed.checked;
    savePrefs();
    engine.setParams({ keepOrigSpeed });
    syncUI();
  });

  // ---- Custom Multi-MP3 / M4A / WAV File Import & Auto-BPM ----
  customFileInput.addEventListener('change', async (e) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (!files.length) return;
    let added = 0;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      customFileLabel.textContent = `⏳ 正在解碼並偵測 BPM (${i + 1}/${files.length})：${file.name}`;
      customFileMeta.textContent = '請稍候…';
      try {
        const info = await window.RunBeatAudio.loadAudioFromFile(file);
        customPlaylist.push({
          ...info,
          id: `custom_${Date.now()}_${i}`,
          title: file.name.replace(/\.[^/.]+$/, ''),
          origBpm: info.detectedBpm
        });
        activeCustomIdx = customPlaylist.length - 1;
        added++;
      } catch (err) {
        console.error(err);
      }
    }
    customFileInput.value = '';
    if (added > 0) {
      customFileLabel.textContent = `📂 已加入 ${added} 首（點此可繼續追加更多歌曲）`;
      customFileMeta.textContent = `目前共 ${customPlaylist.length} 首自訂歌曲依序輪播`;
      if (isPlaying && audioSource === 'custom') {
        engine.setParams(getActiveAudioPayload());
      }
    } else {
      customFileLabel.textContent = '❌ 無法解碼選取的音檔，請換常見 MP3 / M4A / WAV';
    }
    syncUI();
  });

  btnClearCustom.addEventListener('click', () => {
    customPlaylist = [];
    activeCustomIdx = 0;
    customFileLabel.textContent = '點此選取一首或多首 MP3 / M4A / WAV（可連續追加）';
    customFileMeta.textContent = '每首自動偵測 BPM 並依序輪播，同步鎖定 170→180 步頻與匯出 WAV';
    if (isPlaying && audioSource === 'custom') stopPlayback();
    syncUI();
  });

  function updateCustomOrigBpm(nextVal) {
    const tr = customPlaylist[activeCustomIdx];
    if (!tr) return;
    tr.origBpm = Math.max(60, Math.min(240, Math.round(nextVal)));
    if (isPlaying && audioSource === 'custom') {
      engine.setParams(getActiveAudioPayload());
    }
    syncUI();
  }

  btnCustomMinus.addEventListener('click', () => customPlaylist[activeCustomIdx] && updateCustomOrigBpm(customPlaylist[activeCustomIdx].origBpm - 1));
  btnCustomPlus.addEventListener('click', () => customPlaylist[activeCustomIdx] && updateCustomOrigBpm(customPlaylist[activeCustomIdx].origBpm + 1));
  btnCustomHalf.addEventListener('click', () => customPlaylist[activeCustomIdx] && updateCustomOrigBpm(customPlaylist[activeCustomIdx].origBpm / 2));
  btnCustomDouble.addEventListener('click', () => customPlaylist[activeCustomIdx] && updateCustomOrigBpm(customPlaylist[activeCustomIdx].origBpm * 2));
  customBpmInput.addEventListener('change', () => updateCustomOrigBpm(Number(customBpmInput.value)));

  // Tap Tempo helper for Custom MP3
  btnTapBpm.addEventListener('click', () => {
    const now = performance.now();
    if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2200) {
      tapTimes = [];
    }
    tapTimes.push(now);
    if (tapTimes.length > 8) tapTimes.shift();
    if (tapTimes.length >= 3) {
      let sum = 0;
      for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
      const avgMs = sum / (tapTimes.length - 1);
      const tapped = Math.round(60000 / avgMs);
      updateCustomOrigBpm(tapped);
      btnTapBpm.textContent = `👆 測得 ${tapped} BPM（繼續點更準）`;
    } else {
      btnTapBpm.textContent = `👆 繼續跟著節奏點 (${tapTimes.length}/3)…`;
    }
  });

  styleGrid.querySelectorAll('.style-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      style = btn.dataset.style;
      savePrefs();
      if (isPlaying) engine.setParams({ style });
      syncUI();
    });
  });

  chkGuideTick.addEventListener('change', () => {
    guideTick = chkGuideTick.checked;
    savePrefs();
    if (isPlaying) engine.setParams({ guideTick });
  });

  chkBreath32.addEventListener('change', () => {
    breath32 = chkBreath32.checked;
    savePrefs();
    if (isPlaying) engine.setParams({ breath32 });
    syncUI();
  });

  exportDurRow.querySelectorAll('.dur-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      exportMin = Number(btn.dataset.min);
      savePrefs();
      syncUI();
    });
  });

  // ---- High-Speed Offline .WAV Export ----
  btnExportWav.addEventListener('click', async () => {
    if (audioSource === 'track') {
      const ok = await ensureSelectedTracksLoaded();
      if (!ok) return;
    } else if (audioSource === 'custom' && customPlaylist.length === 0) {
      exportStatus.classList.remove('hidden');
      exportStatus.textContent = '⚠️ 請先在「📂 自訂 MP3」選取至少一首音檔再匯出 WAV。';
      return;
    }

    btnExportWav.disabled = true;
    exportStatus.classList.remove('hidden');
    exportStatus.textContent = '⏳ 正在啟動高速離線合成…';

    // Give UI a paint frame before heavy work
    await new Promise((r) => setTimeout(r, 40));

    try {
      let result;
      let filename;
      let titleText;

      const breathTag = breath32 ? '_3-2breath' : '';
      const audioPayload = getActiveAudioPayload();
      const sourceTag = audioSource === 'synth'
        ? style
        : (audioSource === 'track'
          ? (selectedTrackIds.length > 1 ? `mix${selectedTrackIds.length}tracks` : (selectedTrackIds[0]?.replace('track_', '') || 'track'))
          : (customPlaylist.length > 1 ? `custom${customPlaylist.length}tracks` : 'custom'));

      if (mode === 'steady') {
        filename = `RunBeat_${bpm}BPM_${sourceTag}${breathTag}_${exportMin}min.wav`;
        titleText = `RunBeat ${bpm} BPM${breath32 ? ' (3:2呼吸)' : ''}（無縫循環）`;
        result = await window.RunBeatAudio.exportSteadyWav({
          bpm,
          minutes: exportMin,
          style,
          guideTick,
          breath32,
          ...audioPayload,
          onProgress: (msg) => { exportStatus.textContent = `⏳ ${msg}`; }
        });
      } else {
        const wk = getSelectedWorkout();
        filename = `RunBeat_${wk.id}_${sourceTag}${breathTag}.wav`;
        titleText = `RunBeat ${wk.title}${breath32 ? ' (3:2呼吸)' : ''}`;
        result = await window.RunBeatAudio.exportWorkoutWav({
          segments: wk.segments,
          style,
          guideTick,
          breath32,
          ...audioPayload,
          onProgress: (msg) => { exportStatus.textContent = `⏳ ${msg}`; }
        });
      }

      if (currentWavUrl) URL.revokeObjectURL(currentWavUrl);
      currentWavUrl = URL.createObjectURL(result.blob);

      const mb = (result.blob.size / (1024 * 1024)).toFixed(1);
      const minsText = formatMMSS(result.durationSec);

      wavFileName.textContent = `${filename} (${mb} MB)`;
      wavDownloadLink.href = currentWavUrl;
      wavDownloadLink.download = filename;
      wavAudio.src = currentWavUrl;
      wavAudio.loop = (mode === 'steady');
      wavPlayerWrap.classList.remove('hidden');

      // Update Lock Screen Media Session metadata on iPhone!
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: titleText,
            artist: 'RunBeat 170→180 步頻訓練',
            album: style.toUpperCase()
          });
        } catch (_) {}
      }

      // Trigger automatic download
      const a = document.createElement('a');
      a.href = currentWavUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();

      exportStatus.textContent = `✅ 生成完成！長度 ${minsText}・檔案 ${mb} MB（已觸發下載，也可直接按下方播放器鎖屏試聽）`;
    } catch (err) {
      console.error(err);
      exportStatus.textContent = '❌ 匯出失敗，請確認瀏覽器支援 Web Audio 或改選較短時間再試。';
    } finally {
      btnExportWav.disabled = false;
    }
  });

  // Boot
  syncUI();
})();
