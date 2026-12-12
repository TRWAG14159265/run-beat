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
  const chkGuideTick = document.getElementById('chkGuideTick');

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
  let style = prefs.style || 'synthwave';
  let guideTick = prefs.guideTick !== false;
  let workoutId = prefs.workoutId || WORKOUTS[0].id;
  let exportMin = prefs.exportMin || 2;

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
        mode, bpm, style, guideTick, workoutId, exportMin
      }));
    } catch (_) {}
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

  // ---- Footstep Visual Pulse ----
  let footClearTimer = null;
  engine.onBeatVisual = (stepIdx) => {
    const isLeft = (stepIdx % 2) === 0;
    footL.classList.toggle('hit-l', isLeft);
    footR.classList.toggle('hit-r', !isLeft);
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
      stageBadge.textContent = isPlaying ? '▶ 播放中' : '定速模式';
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

    styleGrid.querySelectorAll('.style-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.style === style);
    });

    exportDurRow.querySelectorAll('.dur-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.min) === exportMin);
    });

    chkGuideTick.checked = guideTick;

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
      engine.setParams({ bpm: info.seg.bpm, style, guideTick });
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

  function startPlayback() {
    // Pause any preview audio if playing
    if (!wavAudio.paused) wavAudio.pause();

    isPlaying = true;
    const wk = getSelectedWorkout();
    const startBpm = mode === 'steady' ? bpm : wk.segments[0].bpm;

    engine.setParams({ bpm: startBpm, style, guideTick });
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

  exportDurRow.querySelectorAll('.dur-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      exportMin = Number(btn.dataset.min);
      savePrefs();
      syncUI();
    });
  });

  // ---- High-Speed Offline .WAV Export ----
  btnExportWav.addEventListener('click', async () => {
    btnExportWav.disabled = true;
    exportStatus.classList.remove('hidden');
    exportStatus.textContent = '⏳ 正在啟動高速離線合成…';

    // Give UI a paint frame before heavy work
    await new Promise((r) => setTimeout(r, 40));

    try {
      let result;
      let filename;
      let titleText;

      if (mode === 'steady') {
        filename = `RunBeat_${bpm}BPM_${style}_${exportMin}min.wav`;
        titleText = `RunBeat ${bpm} BPM（無縫循環）`;
        result = await window.RunBeatAudio.exportSteadyWav({
          bpm,
          minutes: exportMin,
          style,
          guideTick,
          onProgress: (msg) => { exportStatus.textContent = `⏳ ${msg}`; }
        });
      } else {
        const wk = getSelectedWorkout();
        filename = `RunBeat_${wk.id}_${style}.wav`;
        titleText = `RunBeat ${wk.title}`;
        result = await window.RunBeatAudio.exportWorkoutWav({
          segments: wk.segments,
          style,
          guideTick,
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
