// ============================================
// Charts - Progress Visualization
// ============================================

let chartPeso = null;
let chartVolume = null;

async function renderProgressCharts(exercicio) {
  if (!exercicio) {
    destroyCharts();
    return;
  }

  const atleta = 'Rafael';
  const registos = await apiGetHistorico({ exercicio: exercicio, atleta: atleta });

  if (!registos || registos.length === 0) {
    destroyCharts();
    return;
  }

  // Group by date
  const byDate = {};
  registos.forEach(r => {
    if (!byDate[r.data]) byDate[r.data] = [];
    byDate[r.data].push(r);
  });

  const dates = Object.keys(byDate).sort();
  const labels = dates.map(d => formatDate(d));

  const pesoMax = dates.map(d => {
    const sets = byDate[d];
    return Math.max(...sets.map(s => parseFloat(s.peso_kg) || 0));
  });

  const volumeTotal = dates.map(d => {
    const sets = byDate[d];
    return sets.reduce((sum, s) => sum + ((parseInt(s.reps) || 0) * (parseFloat(s.peso_kg) || 0)), 0);
  });

  // Chart defaults for dark theme
  const darkDefaults = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      x: {
        ticks: { color: '#a0a0b0', maxRotation: 45, font: { size: 10 } },
        grid: { color: 'rgba(42, 58, 94, 0.5)' }
      },
      y: {
        ticks: { color: '#a0a0b0', font: { size: 11 } },
        grid: { color: 'rgba(42, 58, 94, 0.5)' },
        beginAtZero: false
      }
    }
  };

  // Peso Maximo Chart
  destroyCharts();

  const ctxPeso = document.getElementById('chart-peso');
  ctxPeso.parentElement.style.height = '250px';
  chartPeso = new Chart(ctxPeso, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Peso Max (kg)',
        data: pesoMax,
        borderColor: '#e94560',
        backgroundColor: 'rgba(233, 69, 96, 0.1)',
        borderWidth: 2,
        tension: 0.3,
        fill: true,
        pointBackgroundColor: '#e94560',
        pointRadius: 4
      }]
    },
    options: darkDefaults
  });

  // Volume Chart
  const ctxVolume = document.getElementById('chart-volume');
  ctxVolume.parentElement.style.height = '250px';
  chartVolume = new Chart(ctxVolume, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Volume (reps x kg)',
        data: volumeTotal,
        backgroundColor: 'rgba(78, 204, 163, 0.7)',
        borderColor: '#4ecca3',
        borderWidth: 1,
        borderRadius: 4
      }]
    },
    options: darkDefaults
  });
}

function destroyCharts() {
  if (chartPeso) { chartPeso.destroy(); chartPeso = null; }
  if (chartVolume) { chartVolume.destroy(); chartVolume = null; }
}
