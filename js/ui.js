// ============================================
// UI - DOM Manipulation & Components
// ============================================

// ---- Toast Notifications ----

let toastTimeout = null;

function showToast(message, type) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast ' + (type || '');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.add('hidden');
  }, 3000);
}

// ---- UUID Generator ----

function generateId() {
  return 'xxxx-xxxx'.replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16)
  );
}

// ---- Date Formatting ----

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('pt-PT', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
}

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function nowTimeStr() {
  return new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
}

// ---- Exercise Card Builder ----

function createExerciseCard(exerciseName, lastSets) {
  const card = document.createElement('div');
  card.className = 'card';
  card.dataset.exercise = exerciseName;

  let lastTimeText = '';
  if (lastSets && lastSets.length > 0) {
    const summary = lastSets.map(s => s.reps + 'x' + s.peso_kg + 'kg').join(', ');
    lastTimeText = '<span class="last-time">Ultimo: ' + summary + '</span>';
  }

  card.innerHTML =
    '<div class="card-header">' +
      '<div><h3>' + escapeHtml(exerciseName) + '</h3>' + lastTimeText + '</div>' +
      '<button class="remove-btn" onclick="removeExerciseCard(this)">&times;</button>' +
    '</div>' +
    '<div class="sets-container"></div>' +
    '<button class="add-set-btn" onclick="addSetRow(this)">+ Serie</button>';

  // Add initial sets based on last workout or default 3
  const setsContainer = card.querySelector('.sets-container');
  const numSets = (lastSets && lastSets.length > 0) ? lastSets.length : 3;

  for (let i = 0; i < numSets; i++) {
    const defaultReps = lastSets && lastSets[i] ? lastSets[i].reps : '';
    const defaultWeight = lastSets && lastSets[i] ? lastSets[i].peso_kg : '';
    setsContainer.appendChild(createSetRow(i + 1, defaultReps, defaultWeight));
  }

  return card;
}

function createSetRow(num, defaultReps, defaultWeight) {
  const row = document.createElement('div');
  row.className = 'set-row';
  row.innerHTML =
    '<span class="set-label">' + num + '</span>' +
    '<div class="set-input-group">' +
      '<label>Reps</label>' +
      '<input type="number" class="set-input" inputmode="numeric" pattern="[0-9]*" ' +
        'placeholder="-" data-field="reps" value="' + (defaultReps || '') + '">' +
    '</div>' +
    '<div class="set-input-group">' +
      '<label>Kg</label>' +
      '<input type="number" class="set-input" inputmode="numeric" pattern="[0-9]*" ' +
        'step="0.5" placeholder="-" data-field="peso" value="' + (defaultWeight || '') + '">' +
    '</div>' +
    '<button class="check-btn" onclick="toggleSetDone(this)">&#10003;</button>' +
    '<button class="remove-set-btn" onclick="removeSetRow(this)">&times;</button>';
  return row;
}

function addSetRow(btn) {
  const card = btn.closest('.card');
  const container = card.querySelector('.sets-container');
  const rows = container.querySelectorAll('.set-row');
  const num = rows.length + 1;

  // Copy values from last row
  let defaultReps = '';
  let defaultWeight = '';
  if (rows.length > 0) {
    const lastRow = rows[rows.length - 1];
    defaultReps = lastRow.querySelector('[data-field="reps"]').value;
    defaultWeight = lastRow.querySelector('[data-field="peso"]').value;
  }

  container.appendChild(createSetRow(num, defaultReps, defaultWeight));
  updateWorkoutActions();
}

function removeSetRow(btn) {
  const row = btn.closest('.set-row');
  const container = row.parentElement;
  row.remove();

  // Re-number sets
  container.querySelectorAll('.set-row').forEach((r, i) => {
    r.querySelector('.set-label').textContent = i + 1;
  });

  updateWorkoutActions();
}

function toggleSetDone(btn) {
  btn.classList.toggle('checked');
  btn.closest('.set-row').classList.toggle('done');
}

function removeExerciseCard(btn) {
  btn.closest('.card').remove();
  updateWorkoutActions();
}

// ---- Exercise Modal ----

function renderExerciseModal(exercicios) {
  const list = document.getElementById('exercise-modal-list');
  list.innerHTML = '';

  // Group by muscle group
  const groups = {};
  exercicios.forEach(ex => {
    if (!groups[ex.grupo_muscular]) groups[ex.grupo_muscular] = [];
    groups[ex.grupo_muscular].push(ex);
  });

  Object.keys(groups).sort().forEach(group => {
    const title = document.createElement('div');
    title.className = 'exercise-group-title';
    title.textContent = group;
    list.appendChild(title);

    groups[group].sort((a, b) => a.nome.localeCompare(b.nome)).forEach(ex => {
      const item = document.createElement('div');
      item.className = 'exercise-item';
      item.textContent = ex.nome;
      item.onclick = () => selectExercise(ex.nome);
      list.appendChild(item);
    });
  });
}

function filterExerciseModal(query) {
  const items = document.querySelectorAll('#exercise-modal-list .exercise-item');
  const titles = document.querySelectorAll('#exercise-modal-list .exercise-group-title');
  const q = query.toLowerCase();

  items.forEach(item => {
    item.style.display = item.textContent.toLowerCase().includes(q) ? '' : 'none';
  });

  // Hide group titles if all items in group are hidden
  titles.forEach(title => {
    let nextEl = title.nextElementSibling;
    let hasVisible = false;
    while (nextEl && !nextEl.classList.contains('exercise-group-title')) {
      if (nextEl.style.display !== 'none') hasVisible = true;
      nextEl = nextEl.nextElementSibling;
    }
    title.style.display = hasVisible ? '' : 'none';
  });
}

// ---- History Rendering ----

function renderHistory(registos) {
  const container = document.getElementById('history-list');

  if (!registos || registos.length === 0) {
    container.innerHTML =
      '<div class="empty-state">' +
        '<div class="icon">&#128203;</div>' +
        '<p>Ainda nao tens treinos registados.</p>' +
      '</div>';
    return;
  }

  // Group by date
  const byDate = {};
  registos.forEach(r => {
    const date = r.data;
    if (!byDate[date]) byDate[date] = {};
    if (!byDate[date][r.exercicio]) byDate[date][r.exercicio] = [];
    byDate[date][r.exercicio].push(r);
  });

  let html = '';
  const dates = Object.keys(byDate).sort().reverse();

  dates.forEach(date => {
    html += '<div class="history-date">' + formatDate(date) + '</div>';
    html += '<div class="card">';

    const exercises = byDate[date];
    Object.keys(exercises).forEach(exName => {
      const sets = exercises[exName];
      const detail = sets
        .sort((a, b) => a.serie - b.serie)
        .map(s => s.reps + 'x' + s.peso_kg + 'kg')
        .join(' | ');

      html +=
        '<div class="history-exercise">' +
          '<div class="name">' + escapeHtml(exName) + '</div>' +
          '<div class="detail">' + detail + '</div>' +
        '</div>';
    });

    html += '</div>';
  });

  container.innerHTML = html;
}

// ---- Exercise Catalog Rendering ----

function renderExerciseCatalog(exercicios) {
  const container = document.getElementById('exercise-catalog');

  // Group by muscle group
  const groups = {};
  exercicios.forEach(ex => {
    if (!groups[ex.grupo_muscular]) groups[ex.grupo_muscular] = [];
    groups[ex.grupo_muscular].push(ex);
  });

  let html = '';
  Object.keys(groups).sort().forEach(group => {
    html += '<div class="exercise-group-title">' + escapeHtml(group) + '</div>';
    html += '<div class="card">';

    groups[group].sort((a, b) => a.nome.localeCompare(b.nome)).forEach(ex => {
      html +=
        '<div class="exercise-catalog-item">' +
          '<span class="name">' + escapeHtml(ex.nome) + '</span>' +
        '</div>';
    });

    html += '</div>';
  });

  container.innerHTML = html;
}

// ---- Progress Select ----

function populateProgressSelect(exercicios) {
  const select = document.getElementById('progress-exercise-select');
  // Keep the first placeholder option
  select.innerHTML = '<option value="">Escolhe um exercicio...</option>';

  const names = [...new Set(exercicios.map(e => e.nome))].sort();
  names.forEach(name => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    select.appendChild(opt);
  });
}

// ---- Helpers ----

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function updateWorkoutActions() {
  const exercises = document.querySelectorAll('#workout-exercises .card');
  document.getElementById('workout-actions').style.display =
    exercises.length > 0 ? 'flex' : 'none';
}

// ---- Collect Workout Data ----

function collectWorkoutData() {
  const cards = document.querySelectorAll('#workout-exercises .card');
  const registos = [];
  const data = todayStr();
  const timestamp = new Date().toISOString();
  const atleta = 'Rafael';
  const registadoPor = localStorage.getItem('currentUser') || 'Rafael';

  cards.forEach(card => {
    const exercicio = card.dataset.exercise;
    const rows = card.querySelectorAll('.set-row');

    rows.forEach((row, idx) => {
      const reps = parseInt(row.querySelector('[data-field="reps"]').value);
      const peso = parseFloat(row.querySelector('[data-field="peso"]').value);

      if (reps > 0 || peso > 0) {
        registos.push({
          id: generateId(),
          atleta: atleta,
          registado_por: registadoPor,
          data: data,
          exercicio: exercicio,
          serie: idx + 1,
          reps: reps || 0,
          peso_kg: peso || 0,
          timestamp: timestamp
        });
      }
    });
  });

  return registos;
}
