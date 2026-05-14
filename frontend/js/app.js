// ─── State ───────────────────────────────────────────────────────────────────
const state = {
  injuries: [],
  exercises: {},        // grouped by body_part
  currentInjury: null,
  selectedBodyParts: [],
  workoutExercises: [],
  setLogs: {},          // { exId: [{ reps, weight, done }] }
  timer: { seconds: 90, remaining: 90, running: false, interval: null },
  logs: [],
};

const BODY_PARTS = [
  { id: 'chest',     name: 'Chest',     emoji: '💪' },
  { id: 'back',      name: 'Back',      emoji: '🏗️' },
  { id: 'legs',      name: 'Legs',      emoji: '🦵' },
  { id: 'shoulders', name: 'Shoulders', emoji: '🙌' },
  { id: 'arms',      name: 'Arms',      emoji: '💪' },
  { id: 'core',      name: 'Core',      emoji: '🧱' },
  { id: 'glutes',    name: 'Glutes',    emoji: '🍑' },
  { id: 'calves',    name: 'Calves',    emoji: '🦶' },
  { id: 'warmup',    name: 'Warm-up',   emoji: '⭐' },
];

// ─── Navigation ──────────────────────────────────────────────────────────────
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const screen = document.getElementById(`screen-${name}`);
  if (screen) screen.classList.add('active');

  const navItem = document.querySelector(`.nav-item[data-screen="${name}"]`);
  if (navItem) navItem.classList.add('active');

  const titles = {
    home: 'Dashboard', rehab: 'Injury Programs', injury: 'Recovery Program',
    trainer: 'Workout Builder', workout: 'Active Workout', progress: 'Progress Tracker',
  };
  document.getElementById('topbarTitle').textContent = titles[name] || 'RecoverX';

  closeSidebar();

  if (name === 'progress') loadProgress();
  if (name === 'home') renderRecentLogs();
}

// ─── Sidebar (mobile) ────────────────────────────────────────────────────────
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('open');
}

document.getElementById('menuBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('open');
});
document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);

// ─── Nav click delegation ─────────────────────────────────────────────────────
document.querySelectorAll('[data-screen]').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    showScreen(el.dataset.screen);
  });
});

// ─── Data Loading ─────────────────────────────────────────────────────────────
async function loadData() {
  try {
    const [injRes, exRes] = await Promise.all([
      fetch('/api/injuries'),
      fetch('/api/exercises'),
    ]);
    state.injuries = await injRes.json();
    state.exercises = await exRes.json();
    renderInjuryGrid();
    renderBpGrid();
  } catch {
    document.getElementById('injuryGrid').innerHTML =
      '<div style="color:#e55;padding:16px">Failed to load data. Please refresh the page.</div>';
  }
}

// ─── Rehab ────────────────────────────────────────────────────────────────────
function renderInjuryGrid() {
  const grid = document.getElementById('injuryGrid');
  if (!state.injuries.length) {
    grid.innerHTML = '<div style="color:#888;padding:16px">No programs found.</div>';
    return;
  }
  grid.innerHTML = state.injuries.map(inj => `
    <div class="injury-card" data-id="${inj.id}">
      <div class="injury-emoji">${inj.emoji}</div>
      <div class="injury-name">${inj.name}</div>
      <div class="injury-duration">${inj.duration}</div>
      <div class="injury-desc">${inj.description}</div>
    </div>
  `).join('');

  grid.querySelectorAll('.injury-card').forEach(card => {
    card.addEventListener('click', () => openInjury(card.dataset.id));
  });
}

async function openInjury(id) {
  try {
    const res = await fetch(`/api/injuries/${id}`);
    const inj = await res.json();
    state.currentInjury = inj;
    renderInjuryDetail(inj);
    showScreen('injury');
  } catch {
    alert('Failed to load injury details. Please try again.');
  }
}

function renderInjuryDetail(inj) {
  const el = document.getElementById('injuryDetail');
  el.innerHTML = `
    <div class="injury-header">
      <div class="injury-header-emoji">${inj.emoji}</div>
      <div>
        <h2>${inj.name}</h2>
        <p>${inj.description}</p>
        <span class="duration-badge">${inj.duration}</span>
      </div>
    </div>
    <div class="phases-container" id="phasesContainer"></div>
  `;

  const container = document.getElementById('phasesContainer');
  container.innerHTML = inj.phases.map((phase, i) => `
    <div class="phase-card ${i === 0 ? 'open' : ''}" data-phase="${phase.id}">
      <div class="phase-header">
        <div class="phase-header-left">
          <div class="phase-num">${phase.phase_number}</div>
          <div>
            <div class="phase-label">${phase.label}</div>
            <div class="phase-range">${phase.week_range}</div>
          </div>
        </div>
        <span class="phase-toggle">▼</span>
      </div>
      <div class="phase-body">
        <div class="ex-list">
          ${phase.exercises.map(ex => `
            <div class="ex-item" data-ex='${JSON.stringify(ex).replace(/'/g, "&#39;")}'>
              <div class="ex-item-left">
                <span class="ex-emoji">${ex.emoji || '💪'}</span>
                <div>
                  <div class="ex-name">${ex.name}</div>
                  <div class="ex-meta">${ex.muscle}</div>
                </div>
              </div>
              <span class="ex-sets">${ex.sets}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.phase-header').forEach(header => {
    header.addEventListener('click', () => {
      header.closest('.phase-card').classList.toggle('open');
    });
  });

  container.querySelectorAll('.ex-item').forEach(item => {
    item.addEventListener('click', () => {
      const ex = JSON.parse(item.dataset.ex.replace(/&#39;/g, "'"));
      openModal(ex);
    });
  });
}

// ─── Trainer ──────────────────────────────────────────────────────────────────
function renderBpGrid() {
  const grid = document.getElementById('bpGrid');
  grid.innerHTML = BODY_PARTS.map(bp => {
    const count = state.exercises[bp.id] ? state.exercises[bp.id].length : 0;
    return `
      <div class="bp-tile" data-bp="${bp.id}">
        <div class="bp-tile-emoji">${bp.emoji}</div>
        <div class="bp-tile-name">${bp.name}</div>
        <div class="bp-tile-count">${count ? count + ' exercises' : '—'}</div>
      </div>
    `;
  }).join('');

  grid.querySelectorAll('.bp-tile').forEach(tile => {
    tile.addEventListener('click', () => {
      tile.classList.toggle('selected');
      const id = tile.dataset.bp;
      if (state.selectedBodyParts.includes(id)) {
        state.selectedBodyParts = state.selectedBodyParts.filter(x => x !== id);
      } else {
        state.selectedBodyParts.push(id);
      }
      updateTrainerControls();
    });
  });
}

function updateTrainerControls() {
  const btn = document.getElementById('startWorkoutBtn');
  const info = document.getElementById('selectionInfo');
  const count = state.selectedBodyParts.length;
  btn.disabled = count === 0;
  if (count === 0) {
    info.textContent = 'Select at least one muscle group';
  } else {
    const total = state.selectedBodyParts.reduce((sum, bp) => sum + (state.exercises[bp] ? state.exercises[bp].length : 0), 0);
    info.textContent = `${count} muscle group${count > 1 ? 's' : ''} — ${total} exercises`;
  }
}

document.getElementById('startWorkoutBtn').addEventListener('click', () => {
  if (!state.selectedBodyParts.length) return;
  buildWorkout();
  showScreen('workout');
});

function buildWorkout() {
  state.workoutExercises = [];
  state.setLogs = {};
  for (const bp of state.selectedBodyParts) {
    const exs = state.exercises[bp] || [];
    state.workoutExercises.push(...exs);
  }
  renderWorkout();
}

// ─── Workout ──────────────────────────────────────────────────────────────────
function renderWorkout() {
  const parts = state.selectedBodyParts.map(bp => {
    const found = BODY_PARTS.find(b => b.id === bp);
    return found ? found.name : bp;
  }).join(', ');

  document.getElementById('workoutTitle').textContent = `${parts} Workout`;
  document.getElementById('workoutMeta').textContent =
    `${state.workoutExercises.length} exercises · ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`;

  const container = document.getElementById('workoutExercises');
  container.innerHTML = state.workoutExercises.map((ex, idx) => {
    const setsNum = parseSetsCount(ex.sets);
    state.setLogs[idx] = Array.from({ length: setsNum }, () => ({ reps: '', weight: '', done: false }));

    return `
      <div class="workout-ex-card">
        <div class="workout-ex-header">
          <div class="workout-ex-info">
            <span class="workout-ex-emoji">${ex.emoji || '💪'}</span>
            <div>
              <div class="workout-ex-name">${ex.name}</div>
              <div class="workout-ex-muscle">${ex.muscle}</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <span class="difficulty-badge diff-${ex.difficulty || 'intermediate'}">${ex.difficulty || 'intermediate'}</span>
            <button class="tutorial-btn" data-idx="${idx}">📋 Tutorial</button>
          </div>
        </div>
        <table class="sets-table">
          <thead>
            <tr>
              <th>Set</th>
              <th>Reps</th>
              <th>Weight (kg)</th>
              <th>Done</th>
            </tr>
          </thead>
          <tbody id="sets-${idx}">
            ${state.setLogs[idx].map((_, si) => `
              <tr>
                <td style="font-weight:700;color:#888;font-size:0.85rem">${si + 1}</td>
                <td><input type="number" min="0" placeholder="—" data-idx="${idx}" data-set="${si}" data-field="reps" /></td>
                <td><input type="number" min="0" placeholder="—" data-idx="${idx}" data-set="${si}" data-field="weight" /></td>
                <td><button class="set-done-btn" data-idx="${idx}" data-set="${si}">✓</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div style="font-size:0.82rem;color:var(--muted)">Prescribed: <strong>${ex.sets}</strong></div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.tutorial-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ex = state.workoutExercises[parseInt(btn.dataset.idx)];
      openModal(ex);
    });
  });

  container.querySelectorAll('input[type="number"]').forEach(input => {
    input.addEventListener('change', () => {
      const idx = parseInt(input.dataset.idx);
      const si = parseInt(input.dataset.set);
      state.setLogs[idx][si][input.dataset.field] = input.value;
    });
  });

  container.querySelectorAll('.set-done-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.idx);
      const si = parseInt(btn.dataset.set);
      state.setLogs[idx][si].done = !state.setLogs[idx][si].done;
      btn.classList.toggle('done');
    });
  });
}

function parseSetsCount(setsStr) {
  if (!setsStr) return 3;
  const m = setsStr.match(/^(\d+)/);
  return m ? Math.min(parseInt(m[1]), 5) : 3;
}

// Complete workout
document.getElementById('completeWorkoutBtn').addEventListener('click', async () => {
  const completed = Object.values(state.setLogs).reduce((sum, sets) => {
    return sum + sets.filter(s => s.done).length;
  }, 0);

  try {
    await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_type: 'trainer',
        body_parts: state.selectedBodyParts,
        exercises_completed: state.workoutExercises.length,
      })
    });
  } catch {}

  const parts = state.selectedBodyParts.map(bp => {
    const found = BODY_PARTS.find(b => b.id === bp);
    return found ? found.name : bp;
  }).join(', ');

  document.getElementById('successSub').textContent =
    `${state.workoutExercises.length} exercises completed · ${parts}`;

  document.getElementById('successOverlay').classList.add('open');
  stopTimer();
});

document.getElementById('successBtn').addEventListener('click', () => {
  document.getElementById('successOverlay').classList.remove('open');
  state.selectedBodyParts = [];
  document.querySelectorAll('.bp-tile').forEach(t => t.classList.remove('selected'));
  updateTrainerControls();
  showScreen('home');
});

// ─── Rest Timer ───────────────────────────────────────────────────────────────
function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function updateTimerDisplay() {
  document.getElementById('timerDisplay').textContent = formatTime(state.timer.remaining);
}

function startTimer() {
  if (state.timer.running) return;
  state.timer.running = true;
  document.getElementById('timerStartBtn').textContent = 'Pause';
  document.getElementById('timerStartBtn').classList.remove('active');

  state.timer.interval = setInterval(() => {
    if (state.timer.remaining <= 0) {
      stopTimer();
      document.getElementById('timerDisplay').textContent = '00:00';
      return;
    }
    state.timer.remaining--;
    updateTimerDisplay();
  }, 1000);
}

function pauseTimer() {
  clearInterval(state.timer.interval);
  state.timer.running = false;
  document.getElementById('timerStartBtn').textContent = 'Start';
  document.getElementById('timerStartBtn').classList.add('active');
}

function stopTimer() {
  clearInterval(state.timer.interval);
  state.timer.running = false;
  document.getElementById('timerStartBtn').textContent = 'Start';
  document.getElementById('timerStartBtn').classList.add('active');
}

function resetTimer(seconds) {
  stopTimer();
  state.timer.seconds = seconds;
  state.timer.remaining = seconds;
  updateTimerDisplay();
}

document.getElementById('timerStartBtn').addEventListener('click', () => {
  state.timer.running ? pauseTimer() : startTimer();
});
document.getElementById('timerResetBtn').addEventListener('click', () => resetTimer(state.timer.seconds));
document.getElementById('timer60Btn').addEventListener('click', () => resetTimer(60));
document.getElementById('timer90Btn').addEventListener('click', () => resetTimer(90));
document.getElementById('timer120Btn').addEventListener('click', () => resetTimer(120));

// ─── Modal ────────────────────────────────────────────────────────────────────
function openModal(ex) {
  document.getElementById('modalEmoji').textContent = ex.emoji || '💪';
  document.getElementById('modalName').textContent = ex.name;
  document.getElementById('modalMuscle').textContent = ex.muscle;
  document.getElementById('modalDesc').textContent = ex.description || '';

  const badges = document.getElementById('modalBadges');
  const diffClass = `diff-${ex.difficulty || 'intermediate'}`;
  badges.innerHTML = `
    <span class="difficulty-badge ${diffClass}">${ex.difficulty || 'intermediate'}</span>
    ${ex.sets ? `<span style="font-size:0.78rem;font-weight:600;color:#888">${ex.sets}</span>` : ''}
  `;

  const steps = document.getElementById('modalSteps');
  const stepsArr = Array.isArray(ex.steps) ? ex.steps : [];
  steps.innerHTML = stepsArr.map((step, i) => `
    <li>
      <span class="step-num">${i + 1}</span>
      <span class="step-text">${step}</span>
    </li>
  `).join('');

  document.getElementById('modalOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modalOverlay')) closeModal();
});

// ─── Progress ─────────────────────────────────────────────────────────────────
async function loadProgress() {
  try {
    const res = await fetch('/api/progress');
    const data = await res.json();
    state.logs = data.logs || [];
    renderProgress();
  } catch {
    document.getElementById('logList').innerHTML =
      '<div style="color:#e55">Failed to load progress data.</div>';
  }
}

function renderProgress() {
  const logs = state.logs;
  const rehab = logs.filter(l => l.session_type === 'rehab').length;
  const trainer = logs.filter(l => l.session_type === 'trainer').length;
  const totalEx = logs.reduce((s, l) => s + (l.exercises_completed || 0), 0);

  document.getElementById('statTotal').textContent = logs.length;
  document.getElementById('statRehab').textContent = rehab;
  document.getElementById('statTrainer').textContent = trainer;
  document.getElementById('statExercises').textContent = totalEx;

  const listEl = document.getElementById('logList');
  if (!logs.length) {
    listEl.innerHTML = '<div style="color:#888;font-size:0.9rem;padding:12px 0">No sessions logged yet. Complete a workout to see your progress here.</div>';
    return;
  }

  listEl.innerHTML = logs.slice(0, 20).map(log => {
    const parts = Array.isArray(log.body_parts) ? log.body_parts.join(', ') : '';
    const detail = log.session_type === 'rehab'
      ? (log.injury_id ? `Injury: ${log.injury_id}` : 'Rehab session')
      : (parts ? `Muscles: ${parts}` : 'Trainer session');
    const date = new Date(log.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    return `
      <div class="log-item">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span class="log-type ${log.session_type}">${log.session_type}</span>
          <span class="log-detail">${detail}</span>
        </div>
        <div style="text-align:right">
          <div class="log-meta">${log.exercises_completed} exercises</div>
          <div class="log-date">${date}</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderRecentLogs() {
  const container = document.getElementById('recentLogs');
  if (!state.logs.length) {
    container.innerHTML = '';
    return;
  }
  const recent = state.logs.slice(0, 3);
  container.innerHTML = `
    <div style="margin-bottom:12px">
      <h3 style="font-size:1rem;font-weight:700;margin-bottom:12px">Recent Sessions</h3>
      <div class="log-list">
        ${recent.map(log => {
          const parts = Array.isArray(log.body_parts) ? log.body_parts.join(', ') : '';
          const detail = log.session_type === 'rehab'
            ? (log.injury_id ? `Injury: ${log.injury_id}` : 'Rehab session')
            : (parts ? parts : 'Trainer session');
          const date = new Date(log.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          return `
            <div class="log-item">
              <div style="display:flex;align-items:center;gap:10px">
                <span class="log-type ${log.session_type}">${log.session_type}</span>
                <span class="log-detail">${detail}</span>
              </div>
              <div class="log-date">${date}</div>
            </div>`;
        }).join('')}
      </div>
    </div>
  `;
}

// ─── URL Params ───────────────────────────────────────────────────────────────
function handleUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const injury = params.get('injury');
  const bodypart = params.get('bodypart');

  if (injury) {
    // wait for data then open
    const tryOpen = () => {
      if (state.injuries.length) {
        openInjury(injury);
      } else {
        setTimeout(tryOpen, 100);
      }
    };
    tryOpen();
    return;
  }
  if (bodypart) {
    const trySelect = () => {
      if (Object.keys(state.exercises).length) {
        showScreen('trainer');
        const tile = document.querySelector(`.bp-tile[data-bp="${bodypart}"]`);
        if (tile) {
          tile.classList.add('selected');
          state.selectedBodyParts = [bodypart];
          updateTrainerControls();
        }
      } else {
        setTimeout(trySelect, 100);
      }
    };
    trySelect();
    return;
  }
  if (mode === 'rehab') { showScreen('rehab'); return; }
  if (mode === 'trainer') { showScreen('trainer'); return; }
}

// ─── Init ─────────────────────────────────────────────────────────────────────
document.getElementById('topbarDate').textContent =
  new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

updateTimerDisplay();
loadData().then(() => {
  handleUrlParams();
  loadProgress();
});
