/**
 * @file js/pomodoro-radio.js
 * @description Temporizador Pomodoro interactivo (25/5, 50/10, 15/3) integrado con el motor
 * de streaming AudioPlayerService (HLS + MP3) para estudiar y trabajar sin anuncios.
 */

document.addEventListener('DOMContentLoaded', () => {
  if (typeof STATIONS === 'undefined' || typeof AudioPlayerService === 'undefined') return;

  const isEn = document.documentElement.lang === 'en';
  const player = new AudioPlayerService();

  const timerDisplay = document.getElementById('pomo-time-display');
  const phaseBadge = document.getElementById('pomo-phase-badge');
  const sessionsCountEl = document.getElementById('pomo-sessions-count');
  const startPauseBtn = document.getElementById('pomo-start-btn');
  const resetBtn = document.getElementById('pomo-reset-btn');
  const presetBtns = document.querySelectorAll('.pomo-preset-btn');
  const pauseOnBreakCheck = document.getElementById('pomo-pause-on-break');

  const stationSelect = document.getElementById('pomo-station-select');
  const radioToggleBtn = document.getElementById('pomo-radio-toggle');
  const radioStatusEl = document.getElementById('pomo-radio-status');

  if (!timerDisplay || !startPauseBtn || !stationSelect) return;

  // Emisoras ideales para enfoque y estudio (sin letras intrusivas)
  const FOCUS_IDS = [
    'movies-on-radio',
    'instrumental-jazz',
    'cinemix',
    'streaming-soundtracks',
    'soundtrack-radio-station',
    'smooth-jazz-lounge',
    'radio-clasica-cine',
    'tsf-jazz',
    'jazz-radio-bcn'
  ];

  const focusStations = FOCUS_IDS.map((id) => STATIONS.find((s) => s.id === id)).filter(Boolean);
  focusStations.forEach((st) => {
    const opt = document.createElement('option');
    opt.value = st.id;
    opt.textContent = `${st.name} · ${st.dial}`;
    stationSelect.appendChild(opt);
  });

  // Estado del temporizador Pomodoro
  let workMinutes = 25;
  let breakMinutes = 5;
  let phase = 'focus'; // 'focus' | 'break'
  let remainingSeconds = workMinutes * 60;
  let running = false;
  let intervalId = null;
  let completedSessions = 0;

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  /**
   * Genera un aviso acústico suave con Web Audio API al finalizar un bloque Pomodoro.
   */
  function playGentleChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.16);
        gain.gain.setValueAtTime(0.001, now + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.16 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.16);
        osc.stop(now + idx * 0.16 + 0.48);
      });
    } catch (_) {}
  }

  function renderTimerUI() {
    timerDisplay.textContent = formatTime(remainingSeconds);
    if (phaseBadge) {
      phaseBadge.textContent =
        phase === 'focus'
          ? isEn
            ? '🎯 FOCUS SESSION'
            : '🎯 BLOQUE DE ENFOQUE'
          : isEn
            ? '☕ SHORT BREAK'
            : '☕ DESCANSO';
      phaseBadge.classList.toggle('is-break', phase === 'break');
    }
    if (sessionsCountEl) {
      sessionsCountEl.textContent = String(completedSessions);
    }
    startPauseBtn.textContent = running
      ? isEn
        ? '❚❚ Pause Timer'
        : '❚❚ Pausar Temporizador'
      : isEn
        ? '▶ Start Focus'
        : '▶ Iniciar Enfoque';
  }

  function switchPhase() {
    playGentleChime();
    if (phase === 'focus') {
      completedSessions += 1;
      phase = 'break';
      remainingSeconds = breakMinutes * 60;
      if (pauseOnBreakCheck && pauseOnBreakCheck.checked && player.isPlaying) {
        player.pause();
      }
    } else {
      phase = 'focus';
      remainingSeconds = workMinutes * 60;
      if (pauseOnBreakCheck && pauseOnBreakCheck.checked && !player.isPlaying) {
        const st = focusStations.find((s) => s.id === stationSelect.value) || focusStations[0];
        if (st) player.playStation(st);
      }
    }
    renderTimerUI();
  }

  function startTimer() {
    if (running) return;
    running = true;
    // Arrancar automáticamente la emisora elegida al iniciar una sesión de enfoque si aún no suena
    if (phase === 'focus' && !player.isPlaying) {
      const st = focusStations.find((s) => s.id === stationSelect.value) || focusStations[0];
      if (st) player.playStation(st);
    }
    intervalId = setInterval(() => {
      remainingSeconds -= 1;
      if (remainingSeconds <= 0) {
        switchPhase();
      } else {
        renderTimerUI();
      }
    }, 1000);
    renderTimerUI();
  }

  function pauseTimer() {
    running = false;
    clearInterval(intervalId);
    intervalId = null;
    renderTimerUI();
  }

  function resetTimer() {
    pauseTimer();
    phase = 'focus';
    remainingSeconds = workMinutes * 60;
    renderTimerUI();
  }

  startPauseBtn.addEventListener('click', () => {
    if (running) pauseTimer();
    else startTimer();
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', resetTimer);
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      presetBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      workMinutes = parseInt(btn.getAttribute('data-work') || '25', 10);
      breakMinutes = parseInt(btn.getAttribute('data-break') || '5', 10);
      resetTimer();
    });
  });

  // Controles directos de la radio integrada
  player.on('playStateChange', (state) => {
    if (!radioToggleBtn || !radioStatusEl) return;
    if (state === 'playing') {
      radioToggleBtn.textContent = isEn ? '❚❚ Pause Radio' : '❚❚ Pausar Radio';
      radioStatusEl.textContent = isEn ? '🔴 Streaming live (ad-free)' : '🔴 En directo (sin anuncios)';
    } else if (state === 'loading') {
      radioToggleBtn.textContent = isEn ? 'Connecting...' : 'Conectando...';
      radioStatusEl.textContent = isEn ? 'Connecting stream...' : 'Conectando señal...';
    } else {
      radioToggleBtn.textContent = isEn ? '▶ Play Radio' : '▶ Escuchar Radio';
      radioStatusEl.textContent = isEn ? 'Ready to stream' : 'Lista para reproducir';
    }
  });

  if (radioToggleBtn) {
    radioToggleBtn.addEventListener('click', () => {
      const selected = focusStations.find((s) => s.id === stationSelect.value) || focusStations[0];
      if (!selected) return;
      if (player.currentStation && player.currentStation.id === selected.id) {
        player.togglePlay();
      } else {
        player.playStation(selected);
      }
    });
  }

  stationSelect.addEventListener('change', () => {
    const selected = focusStations.find((s) => s.id === stationSelect.value);
    if (selected && player.isPlaying) {
      player.playStation(selected);
    }
  });

  renderTimerUI();
});
