// ============================================
// API - Google Apps Script Communication
// ============================================

// IMPORTANTE: Substituir pelo URL do teu Apps Script deployado
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyQAjaJG9uS90T9nt7FvCvKxB1K3F2OjxGdHgZlC5u86JAsU1v3dXxDgnQTyq1O4a0m3Q/exec';

// ---- Core HTTP ----

async function postData(payload) {
  const response = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return response.json();
}

async function getData(params) {
  const url = new URL(APPS_SCRIPT_URL);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.append(k, v);
    }
  });
  const response = await fetch(url.toString());
  return response.json();
}

// ---- API Functions ----

async function apiGetExercicios() {
  try {
    const result = await getData({ action: 'getExercicios' });
    if (result.success) {
      await setCachedData('exercicios', result.exercicios);
    }
    return result.exercicios || [];
  } catch (err) {
    console.warn('Offline - usando cache de exercicios');
    const cached = await getCachedData('exercicios');
    return cached || [];
  }
}

async function apiGetHistorico(params) {
  try {
    const result = await getData({
      action: 'getHistorico',
      atleta: params.atleta || '',
      exercicio: params.exercicio || '',
      dataInicio: params.dataInicio || '',
      dataFim: params.dataFim || '',
      limite: params.limite || '200'
    });
    if (result.success) {
      const cacheKey = 'historico_' + (params.exercicio || 'all');
      await setCachedData(cacheKey, result.registos);
    }
    return result.registos || [];
  } catch (err) {
    console.warn('Offline - usando cache de historico');
    const cacheKey = 'historico_' + (params.exercicio || 'all');
    const cached = await getCachedData(cacheKey);
    return cached || [];
  }
}

async function apiGetUltimoTreino(exercicio, atleta) {
  try {
    const result = await getData({
      action: 'getUltimoTreino',
      exercicio: exercicio,
      atleta: atleta || ''
    });
    return result;
  } catch (err) {
    return { success: false, series: [] };
  }
}

async function apiSalvarTreino(registos) {
  const payload = { action: 'salvarTreino', registos: registos };
  try {
    const result = await postData(payload);
    return result;
  } catch (err) {
    console.warn('Offline - treino adicionado a fila de sync');
    await addToPendingSync(payload);
    return { queued: true };
  }
}

async function apiAdicionarExercicio(nome, grupo_muscular) {
  const payload = {
    action: 'adicionarExercicio',
    nome: nome,
    grupo_muscular: grupo_muscular
  };
  try {
    const result = await postData(payload);
    console.log('adicionarExercicio result:', result);
    return result;
  } catch (err) {
    console.error('adicionarExercicio error:', err);
    await addToPendingSync(payload);
    return { queued: true };
  }
}

// ---- Sync ----

async function syncPending() {
  const pending = await getAllPending();
  if (pending.length === 0) return;

  let synced = 0;
  for (const item of pending) {
    try {
      await postData(item.payload);
      await removePending(item.id);
      synced++;
    } catch (err) {
      break;
    }
  }

  if (synced > 0) {
    showToast(synced + ' registo(s) sincronizado(s)', 'success');
  }
}

window.addEventListener('online', () => {
  setTimeout(syncPending, 2000);
});
