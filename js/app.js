// ============================================
// App - Main Controller
// ============================================

let exercicios = [];
let currentUser = null;

// ---- Initialization ----

document.addEventListener('DOMContentLoaded', async () => {
  initUserSelector();
  initNavigation();
  initWorkoutView();
  initModals();
  initProgressView();

  // Set today's date
  document.getElementById('treino-date').textContent = formatDate(todayStr());

  // Load exercises
  exercicios = await apiGetExercicios();
  renderExerciseModal(exercicios);
  renderExerciseCatalog(exercicios);
  populateProgressSelect(exercicios);

  // Sync pending data
  syncPending();
});

// ---- User Selector ----

function initUserSelector() {
  const selector = document.getElementById('user-selector');
  const saved = localStorage.getItem('currentUser');

  if (saved) {
    currentUser = saved;
    selector.classList.add('hidden');
    updateUserLabel();
    return;
  }

  document.querySelectorAll('.user-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentUser = btn.dataset.user;
      localStorage.setItem('currentUser', currentUser);
      selector.classList.add('hidden');
      updateUserLabel();
    });
  });

  document.getElementById('change-user-btn').addEventListener('click', () => {
    localStorage.removeItem('currentUser');
    currentUser = null;
    selector.classList.remove('hidden');
  });
}

function updateUserLabel() {
  document.getElementById('current-user-label').textContent = currentUser;
}

// ---- Navigation ----

function initNavigation() {
  const navBtns = document.querySelectorAll('#bottom-nav button');
  const views = document.querySelectorAll('.view');

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const viewName = btn.dataset.view;

      navBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      views.forEach(v => v.classList.remove('active'));
      document.getElementById('view-' + viewName).classList.add('active');

      // Load data when switching views
      if (viewName === 'historico') loadHistory();
      if (viewName === 'exercicios') loadExercises();
    });
  });
}

// ---- Workout View ----

function initWorkoutView() {
  document.getElementById('add-exercise-btn').addEventListener('click', () => {
    document.getElementById('exercise-modal').classList.remove('hidden');
    document.getElementById('exercise-search').value = '';
    document.getElementById('exercise-search').focus();
    filterExerciseModal('');
  });

  document.getElementById('save-workout-btn').addEventListener('click', saveWorkout);
  document.getElementById('discard-workout-btn').addEventListener('click', discardWorkout);
}

async function selectExercise(name) {
  document.getElementById('exercise-modal').classList.add('hidden');

  // Check if already added
  const existing = document.querySelector('[data-exercise="' + CSS.escape(name) + '"]');
  if (existing) {
    showToast('Exercicio ja adicionado', 'error');
    return;
  }

  // Get last workout data for this exercise
  const lastData = await apiGetUltimoTreino(name, 'Rafael');
  const lastSets = (lastData && lastData.success) ? lastData.series : [];

  const card = createExerciseCard(name, lastSets);
  document.getElementById('workout-exercises').appendChild(card);
  updateWorkoutActions();
}

async function saveWorkout() {
  const registos = collectWorkoutData();

  if (registos.length === 0) {
    showToast('Adiciona pelo menos uma serie com dados', 'error');
    return;
  }

  const result = await apiSalvarTreino(registos);

  if (result.queued) {
    showToast('Treino guardado offline', 'success');
  } else if (result.success) {
    showToast('Treino guardado!', 'success');
  } else {
    showToast('Erro ao guardar: ' + (result.error || ''), 'error');
    return;
  }

  // Clear workout
  document.getElementById('workout-exercises').innerHTML = '';
  updateWorkoutActions();
}

function discardWorkout() {
  if (document.querySelectorAll('#workout-exercises .card').length === 0) return;

  if (confirm('Descartar este treino?')) {
    document.getElementById('workout-exercises').innerHTML = '';
    updateWorkoutActions();
    showToast('Treino descartado', '');
  }
}

// ---- History ----

async function loadHistory() {
  const container = document.getElementById('history-list');
  container.innerHTML = '<div class="loading"><div class="spinner"></div> A carregar...</div>';

  const registos = await apiGetHistorico({ atleta: 'Rafael' });
  renderHistory(registos);
}

// ---- Exercises ----

async function loadExercises() {
  exercicios = await apiGetExercicios();
  renderExerciseCatalog(exercicios);
  renderExerciseModal(exercicios);
  populateProgressSelect(exercicios);
}

// ---- Modals ----

function initModals() {
  // Close exercise modal on overlay click
  document.getElementById('exercise-modal').addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      e.target.classList.add('hidden');
    }
  });

  // Exercise search
  document.getElementById('exercise-search').addEventListener('input', (e) => {
    filterExerciseModal(e.target.value);
  });

  // New exercise modal
  document.getElementById('add-new-exercise-btn').addEventListener('click', () => {
    document.getElementById('new-exercise-modal').classList.remove('hidden');
    document.getElementById('new-exercise-name').value = '';
    document.getElementById('new-exercise-name').focus();
  });

  document.getElementById('new-exercise-modal').addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      e.target.classList.add('hidden');
    }
  });

  document.getElementById('cancel-new-exercise').addEventListener('click', () => {
    document.getElementById('new-exercise-modal').classList.add('hidden');
  });

  document.getElementById('save-new-exercise').addEventListener('click', async () => {
    const nome = document.getElementById('new-exercise-name').value.trim();
    const grupo = document.getElementById('new-exercise-group').value;

    if (!nome) {
      showToast('Escreve o nome do exercicio', 'error');
      return;
    }

    const result = await apiAdicionarExercicio(nome, grupo);

    if (result.success || result.queued) {
      showToast('Exercicio adicionado!', 'success');
      document.getElementById('new-exercise-modal').classList.add('hidden');
      await loadExercises();
    } else {
      showToast(result.error || 'Erro ao adicionar', 'error');
    }
  });
}

// ---- Progress View ----

function initProgressView() {
  document.getElementById('progress-exercise-select').addEventListener('change', (e) => {
    renderProgressCharts(e.target.value);
  });
}
