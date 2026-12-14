/* RunBeat App Controller — 170->180 Cadence Progression Workouts, Live Pulse, Wake Lock & WAV Export */

(() => {
  'use strict';

  const STORAGE_PREFS = 'runbeat_prefs_v1';

  // ---- Curated 170 -> 180 Progressive Running Workouts ----
  const WORKOUTS = [
    {
      id: 'w1_173',
      title: '🌱 第 1～2 週：微幅提頻入門',
      badge: '20 分鐘・170→173',
      desc: '暖身 4分(170) → [3分 173 + 2分 170] ×3 → 收操 1分(166)',
      segments: [
        { name: '暖身慢跑', bpm: 170, sec: 240 },
        { name: '提頻組 #1', bpm: 173, sec: 180 },
        { name: '輕鬆恢復 #1', bpm: 170, sec: 120 },
        { name: '提頻組 #2', bpm: 173, sec: 180 },
        { name: '輕鬆恢復 #2', bpm: 170, sec: 120 },
        { name: '提頻組 #3', bpm: 173, sec: 180 },
        { name: '輕鬆恢復 #3', bpm: 170, sec: 120 },
        { name: '緩和收操', bpm: 166, sec: 60 }
      ]
    },
    {
      id: 'w2_176',
      title: '⚡ 第 3～4 週：中階間歇拉頻',
      badge: '24 分鐘・170→176',
      desc: '暖身 4分(170) → [3分 176 + 2分 170] ×3 → 試踩 1分(180) → 收操 4分(168)',
      segments: [
        { name: '暖身慢跑', bpm: 170, sec: 240 },
        { name: '拉頻組 #1', bpm: 176, sec: 180 },
        { name: '輕鬆恢復 #1', bpm: 170, sec: 120 },
        { name: '拉頻組 #2', bpm: 176, sec: 180 },
        { name: '輕鬆恢復 #2', bpm: 170, sec: 120 },
        { name: '拉頻組 #3', bpm: 176, sec: 180 },
        { name: '輕鬆恢復 #3', bpm: 170, sec: 120 },
        { name: '🔥 180 神經記憶衝刺', bpm: 180, sec: 60 },
        { name: '緩和收操', bpm: 168, sec: 240 }
      ]
    },
    {
      id: 'w3_178',
      title: '🔥 第 5～6 週：穩定巡航 178',
      badge: '25 分鐘・172→178',
      desc: '暖身 4分(172) → [4分 178 + 2分 172] ×3 → 收操 3分(168)',
      segments: [
        { name: '暖身慢跑', bpm: 172, sec: 240 },
        { name: '巡航組 #1', bpm: 178, sec: 240 },
        { name: '輕鬆恢復 #1', bpm: 172, sec: 120 },
        { name: '巡航組 #2', bpm: 178, sec: 240 },
        { name: '輕鬆恢復 #2', bpm: 172, sec: 120 },
        { name: '巡航組 #3', bpm: 178, sec: 240 },
        { name: '輕鬆恢復 #3', bpm: 172, sec: 120 },
        { name: '緩和收操', bpm: 168, sec: 180 }
      ]
    },
    {
      id: 'w4_180',
      title: '👑 第 7 週+：黃金 180 破關跑',
      badge: '25 分鐘・174→180',
      desc: '暖身 3分(174) → 階梯 4分(177) → 主段 12分(180) → 緩和 4分(174) → 收操 2分(166)',
      segments: [
        { name: '暖身慢跑', bpm: 174, sec: 180 },
        { name: '過渡加速', bpm: 177, sec: 240 },
        { name: '👑 180 黃金步頻主段', bpm: 180, sec: 720 },
        { name: '降頻緩和', bpm: 174, sec: 240 },
        { name: '輕鬆收操', bpm: 166, sec: 120 }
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

  const styleGrid = document.getElementById('styleGrid');
  const sourceTabs = document.getElementById('sourceTabs');
  const synthPanel = document.getElementById('synthPanel');
  const trackPanel = document.getElementById('trackPanel');
  const trackGrid = document.getElementById('trackGrid');
  const trackLoadStatus = document.getElementById('trackLoadStatus');
  const customPanel = document.getElementById('customPanel');
  const customFileInput = document.getElementById('customFileInput');
  const customFileLabel = document.getElementById('customFileLabel');
  const customFileMeta = document.getElementById('customFileMeta');
  const customBpmBox = document.getElementById('customBpmBox');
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
  let audioSource = ['synth', 'track', 'custom'].includes(prefs.audioSource) ? prefs.audioSource : 'synth';
  let selectedTrackId = prefs.selectedTrackId || (BUILTIN_TRACKS[0] ? BUILTIN_TRACKS[0].id : '');
  let musicVol = (prefs.ver >= 6 && typeof prefs.musicVol === 'number') ? Math.max(0.4, Math.min(1.5, prefs.musicVol)) : 1.0;
  let guideVol = (prefs.ver >= 6 && typeof prefs.guideVol === 'number') ? Math.max(0.3, Math.min(1.5, prefs.guideVol)) : 1.0;
  let keepOrigSpeed = prefs.keepOrigSpeed === true;

  // Decoded audio state for built-in CC-BY tracks & custom user MP3/M4A
  let activeTrackInfo = null;  // { buffer, durationSec, firstBeatSec, trimEndSec, origBpm, id, title }
  let customTrackInfo = null;  // { buffer, durationSec, firstBeatSec, trimEndSec, origBpm, name }
  let tapTimes = [];

  let style = prefs.style || 'synthwave';
  let guideTick = prefs.guideTick !== false;
  let breath32 = prefs.breath32 === true;
  let workoutId = prefs.workoutId || WORKOUTS[0].id;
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
        ver: 6, mode, bpm, style, guideTick, breath32, workoutId, exportMin,
        audioSource, selectedTrackId, musicVol, guideVol, keepOrigSpeed
      }));
    } catch (_) {}
  }

  function getSelectedBuiltinTrack() {
    return BUILTIN_TRACKS.find((t) => t.id === selectedTrackId) || BUILTIN_TRACKS[0];
  }

  function getActiveAudioPayload() {
    if (audioSource === 'track' && activeTrackInfo) {
      return {
        audioSource: 'track',
        trackBuffer: activeTrackInfo.buffer,
        trackOrigBpm: activeTrackInfo.origBpm,
        trackStartSec: activeTrackInfo.firstBeatSec,
        trackEndSec: activeTrackInfo.trimEndSec,
        trackAutoGain: activeTrackInfo.autoGain || 1.0,
        keepOrigSpeed,
        musicVol,
        guideVol
      };
    }
    if (audioSource === 'custom' && customTrackInfo) {
      return {
        audioSource: 'custom',
        trackBuffer: customTrackInfo.buffer,
        trackOrigBpm: customTrackInfo.origBpm,
        trackStartSec: customTrackInfo.firstBeatSec,
        trackEndSec: customTrackInfo.trimEndSec,
        trackAutoGain: customTrackInfo.autoGain || 1.0,
        keepOrigSpeed,
        musicVol,
        guideVol
      };
    }
    return {
      audioSource: 'synth',
      trackBuffer: null,
      trackOrigBpm: 170,
      trackStartSec: 0,
      trackEndSec: 0,
      trackAutoGain: 1.0,
      keepOrigSpeed: false,
      musicVol,
      guideVol
    };
  }

  async function ensureSelectedTrackLoaded() {
    if (audioSource !== 'track') return true;
    const tr = getSelectedBuiltinTrack();
    if (!tr) return false;
    if (activeTrackInfo && activeTrackInfo.id === tr.id) return true;

    trackLoadStatus.classList.remove('hidden', 'err');
    trackLoadStatus.textContent = `⏳ 正在載入「${tr.title}」真實音檔並校準首拍…`;
    try {
      const decoded = await window.RunBeatAudio.loadAudioFromUrl(tr.url);
      activeTrackInfo = {
        ...decoded,
        id: tr.id,
        title: tr.title,
        origBpm: tr.origBpm
      };
      trackLoadStatus.textContent = `✅ 已就緒：${tr.title}（${formatMMSS(decoded.durationSec)}・原速 ${tr.origBpm} BPM）`;
      if (isPlaying) {
        engine.setParams(getActiveAudioPayload());
      }
      syncUI();
      return true;
    } catch (err) {
      console.error(err);
      trackLoadStatus.classList.add('err');
      if (location.protocol === 'file:') {
        trackLoadStatus.textContent = '⚠️ 瀏覽器安全限制禁止直接雙擊本機 index.html 載入內建 MP3；請透過 GitHub Pages 或本機伺服器開啟，或直接切到「📂 自訂 MP3」匯入音檔！';
      } else {
        trackLoadStatus.textContent = `❌ 無法載入 ${tr.title}（請確認 tracks 資料夾已一併上傳）。`;
      }
      return false;
    }
  }

  function renderTrackList() {
    if (!trackGrid) return;
    trackGrid.innerHTML = '';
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
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'track-item' + (tr.id === selectedTrackId ? ' active' : '');
        const pillText = tr.category === 'classical' ? tr.tag : `${tr.origBpm} BPM`;
        btn.innerHTML = `
          <div class="track-left">
            <span class="track-ico">${tr.icon}</span>
            <div class="track-info">
              <strong>${tr.title}${tr.category === 'classical' ? '' : '・' + tr.tag}</strong>
              <small>${tr.desc}</small>
            </div>
          </div>
          <span class="track-bpm-pill">${pillText}</span>
        `;
        btn.addEventListener('click', async () => {
          selectedTrackId = tr.id;
          savePrefs();
          syncUI();
          await ensureSelectedTrackLoaded();
        });
        trackGrid.appendChild(btn);
      }
    }
  }

  function getSelectedWorkout() {
    return WORKOUTS.find((w) => w.id === workoutId) || WORKOUTS[0];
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

  engine.onBeatVisual = (stepIdx) => {
    const isLeft = (stepIdx % 2) === 0;
    footL.classList.toggle('hit-l', isLeft);
    footR.classList.toggle('hit-r', !isLeft);
    if (mode === 'steady') {
      if (audioSource === 'synth' && window.RunBeatAudio.getSectionLabel) {
        stageBadge.textContent = `▶ ${window.RunBeatAudio.getSectionLabel(stepIdx)}`;
      } else if (audioSource === 'track') {
        const tr = getSelectedBuiltinTrack();
        stageBadge.textContent = tr ? `🎵 ${tr.title}` : '🎵 真實樂曲';
      } else if (audioSource === 'custom') {
        stageBadge.textContent = '📂 自訂音檔播放中';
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
    for (const wk of WORKOUTS) {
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
        stageBadge.textContent = audioSource === 'synth' ? '定速模式' : (audioSource === 'track' ? '🎵 真實樂曲' : '📂 自訂音檔');
      } else if (audioSource === 'track') {
        const tr = getSelectedBuiltinTrack();
        stageBadge.textContent = tr ? `🎵 ${tr.title}` : '🎵 真實樂曲';
      } else if (audioSource === 'custom') {
        stageBadge.textContent = '📂 自訂音檔播放中';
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

    const currentInfo = audioSource === 'track' ? activeTrackInfo : (audioSource === 'custom' ? customTrackInfo : null);
    if (currentInfo && currentInfo.autoGain && currentInfo.autoGain > 1.12) {
      autoGainBadge.classList.remove('hidden');
      autoGainBadge.textContent = `自動響度增壓 ×${currentInfo.autoGain.toFixed(1)}`;
    } else {
      autoGainBadge.classList.add('hidden');
    }

    if (audioSource === 'synth') {
      rateHint.textContent = '32 小節四段式';
    } else if (audioSource === 'track') {
      const tr = getSelectedBuiltinTrack();
      if (keepOrigSpeed) {
        rateHint.textContent = '原速原調 ×1.00';
      } else {
        const ratio = tr ? (displayBpm / tr.origBpm).toFixed(2) : '1.00';
        rateHint.textContent = tr ? `對拍變速 ×${ratio}` : '真實樂曲';
      }
    } else {
      if (customTrackInfo) {
        const ratioVal = keepOrigSpeed ? 1.0 : (displayBpm / customTrackInfo.origBpm);
        rateHint.textContent = keepOrigSpeed ? '原速原調 ×1.00' : `原速 ${customTrackInfo.origBpm} → ×${ratioVal.toFixed(2)}`;
        customRatioInfo.textContent = keepOrigSpeed
          ? '原速原調 ×1.00（Tick/呼吸鎖定目標步頻）'
          : `對拍變速 ×${ratioVal.toFixed(2)}（目標 ${displayBpm} BPM）`;
        customBpmInput.value = String(customTrackInfo.origBpm);
        if (!keepOrigSpeed && (ratioVal > 1.18 || ratioVal < 0.84)) {
          customWarn.classList.remove('hidden');
          customWarn.textContent = `💡 變速幅度較大（×${ratioVal.toFixed(2)}），可試著點「×2 / ÷2」切換半速拍，或勾選下方「保持原速原調」！`;
        } else {
          customWarn.classList.add('hidden');
        }
      } else {
        rateHint.textContent = '支援 MP3 / M4A / WAV';
      }
    }

    styleGrid.querySelectorAll('.style-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.style === style);
    });

    renderTrackList();

    exportDurRow.querySelectorAll('.dur-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.min) === exportMin);
    });

    chkGuideTick.checked = guideTick;
    chkBreath32.checked = breath32;
    breathBox.classList.toggle('hidden', !breath32);
    if (!isPlaying) clearBreathDots();

    btnPlay.textContent = isPlaying ? '⏹ 停止播放' : (mode === 'workout' ? '▶ 開始課表訓練' : '▶ 開始即時播放');
    btnPlay.classList.toggle('playing', isPlaying);

    renderWorkoutList();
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
      const ok = await ensureSelectedTrackLoaded();
      if (!ok) return;
    } else if (audioSource === 'custom' && !customTrackInfo) {
      customFileMeta.textContent = '⚠️ 請先點上方區塊選擇一首 MP3 / M4A / WAV 音檔！';
      return;
    }

    isPlaying = true;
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
        const ok = await ensureSelectedTrackLoaded();
        if (!ok && isPlaying) stopPlayback();
      } else if (audioSource === 'custom' && !customTrackInfo && isPlaying) {
        stopPlayback();
      } else if (isPlaying) {
        engine.setParams(getActiveAudioPayload());
      }
    });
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

  // ---- Custom MP3 / M4A / WAV File Import & Auto-BPM ----
  customFileInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    customFileLabel.textContent = `⏳ 正在解碼並偵測 BPM：${file.name}`;
    customFileMeta.textContent = '請稍候 1–3 秒…';
    try {
      const info = await window.RunBeatAudio.loadAudioFromFile(file);
      customTrackInfo = {
        ...info,
        origBpm: info.detectedBpm,
        name: file.name
      };
      const foldText = info.folded ? `（半速原拍 ${info.rawBpm} → 雙步 ${info.detectedBpm} BPM）` : '';
      customFileLabel.textContent = `🎵 ${file.name}`;
      customFileMeta.textContent = `長度 ${formatMMSS(info.durationSec)}・自動偵測原速 ${info.detectedBpm} BPM${foldText}`;
      customBpmBox.classList.remove('hidden');
      if (isPlaying && audioSource === 'custom') {
        engine.setParams(getActiveAudioPayload());
      }
      syncUI();
    } catch (err) {
      console.error(err);
      customFileLabel.textContent = '❌ 無法解碼此音檔，請換一首 MP3 / M4A / WAV';
      customFileMeta.textContent = '建議使用常見立體聲 MP3、M4A 或 WAV 格式';
    }
  });

  function updateCustomOrigBpm(nextVal) {
    if (!customTrackInfo) return;
    customTrackInfo.origBpm = Math.max(60, Math.min(240, Math.round(nextVal)));
    if (isPlaying && audioSource === 'custom') {
      engine.setParams({ trackOrigBpm: customTrackInfo.origBpm });
    }
    syncUI();
  }

  btnCustomMinus.addEventListener('click', () => customTrackInfo && updateCustomOrigBpm(customTrackInfo.origBpm - 1));
  btnCustomPlus.addEventListener('click', () => customTrackInfo && updateCustomOrigBpm(customTrackInfo.origBpm + 1));
  btnCustomHalf.addEventListener('click', () => customTrackInfo && updateCustomOrigBpm(customTrackInfo.origBpm / 2));
  btnCustomDouble.addEventListener('click', () => customTrackInfo && updateCustomOrigBpm(customTrackInfo.origBpm * 2));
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
      const ok = await ensureSelectedTrackLoaded();
      if (!ok) return;
    } else if (audioSource === 'custom' && !customTrackInfo) {
      exportStatus.classList.remove('hidden');
      exportStatus.textContent = '⚠️ 請先在「📂 自訂 MP3」選擇一首音檔再匯出 WAV。';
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
          ? (getSelectedBuiltinTrack()?.id.replace('track_', '') || 'track')
          : 'custom');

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
