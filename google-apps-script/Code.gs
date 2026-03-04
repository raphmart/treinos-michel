// ============================================
// Treinos Michel - Google Apps Script Backend
// ============================================
// Deploy como Web App:
//   Execute as: Me
//   Who has access: Anyone
// ============================================

const SPREADSHEET_ID = 'SUBSTITUIR_PELO_ID_DA_SPREADSHEET';

function getSheet(name) {
  return SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(name);
}

// ---- GET Endpoints ----

function doGet(e) {
  try {
    var action = e.parameter.action;
    var result;

    if (action === 'getExercicios') {
      result = getExercicios();
    } else if (action === 'getHistorico') {
      result = getHistorico(e.parameter);
    } else if (action === 'getUltimoTreino') {
      result = getUltimoTreino(e.parameter.exercicio, e.parameter.atleta);
    } else {
      result = { error: 'Acao desconhecida: ' + action };
    }

    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ---- POST Endpoints ----

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var action = data.action;
    var result;

    if (action === 'salvarTreino') {
      result = salvarTreino(data.registos);
    } else if (action === 'adicionarExercicio') {
      result = adicionarExercicio(data.nome, data.grupo_muscular);
    } else {
      result = { error: 'Acao desconhecida: ' + action };
    }

    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ---- Funções de Dados ----

function getExercicios() {
  var sheet = getSheet('Exercicios');
  var data = sheet.getDataRange().getValues();
  var exercicios = [];

  for (var i = 1; i < data.length; i++) {
    exercicios.push({
      nome: data[i][0],
      grupo_muscular: data[i][1]
    });
  }

  return { success: true, exercicios: exercicios };
}

function getHistorico(params) {
  var sheet = getSheet('Treinos');
  var data = sheet.getDataRange().getValues();
  var registos = [];

  for (var i = 1; i < data.length; i++) {
    var registo = {
      id: data[i][0],
      atleta: data[i][1],
      registado_por: data[i][2],
      data: data[i][3],
      exercicio: data[i][4],
      serie: data[i][5],
      reps: data[i][6],
      peso_kg: data[i][7],
      timestamp: data[i][8]
    };

    // Filtrar por atleta
    if (params.atleta && registo.atleta !== params.atleta) continue;

    // Filtrar por exercício
    if (params.exercicio && registo.exercicio !== params.exercicio) continue;

    // Filtrar por data início
    if (params.dataInicio && registo.data < params.dataInicio) continue;

    // Filtrar por data fim
    if (params.dataFim && registo.data > params.dataFim) continue;

    registos.push(registo);
  }

  // Ordenar por data descendente
  registos.sort(function(a, b) {
    return b.timestamp.localeCompare(a.timestamp);
  });

  // Limitar resultados
  var limite = parseInt(params.limite) || 200;
  registos = registos.slice(0, limite);

  return { success: true, registos: registos };
}

function getUltimoTreino(exercicio, atleta) {
  var sheet = getSheet('Treinos');
  var data = sheet.getDataRange().getValues();
  var ultimosSets = [];
  var ultimaData = '';

  // Encontrar a data mais recente para este exercício
  for (var i = 1; i < data.length; i++) {
    if (data[i][4] === exercicio && (!atleta || data[i][1] === atleta)) {
      if (data[i][3] > ultimaData) {
        ultimaData = data[i][3];
      }
    }
  }

  // Buscar todas as séries dessa data
  for (var j = 1; j < data.length; j++) {
    if (data[j][4] === exercicio && data[j][3] === ultimaData && (!atleta || data[j][1] === atleta)) {
      ultimosSets.push({
        serie: data[j][5],
        reps: data[j][6],
        peso_kg: data[j][7]
      });
    }
  }

  // Ordenar por série
  ultimosSets.sort(function(a, b) { return a.serie - b.serie; });

  return {
    success: true,
    exercicio: exercicio,
    data: ultimaData,
    series: ultimosSets
  };
}

function salvarTreino(registos) {
  var sheet = getSheet('Treinos');
  var rows = [];

  for (var i = 0; i < registos.length; i++) {
    var r = registos[i];
    rows.push([
      r.id || Utilities.getUuid(),
      r.atleta || 'Rafael',
      r.registado_por || 'Rafael',
      r.data,
      r.exercicio,
      r.serie,
      r.reps,
      r.peso_kg,
      r.timestamp || new Date().toISOString()
    ]);
  }

  if (rows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, 9).setValues(rows);
  }

  return { success: true, count: rows.length };
}

function adicionarExercicio(nome, grupo_muscular) {
  var sheet = getSheet('Exercicios');

  // Verificar se já existe
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === nome) {
      return { success: false, error: 'Exercicio ja existe' };
    }
  }

  sheet.appendRow([nome, grupo_muscular]);
  return { success: true };
}

// ---- Setup Inicial ----
// Executar esta função uma vez para criar as folhas com headers

function setupSpreadsheet() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);

  // Folha Treinos
  var treinos = ss.getSheetByName('Treinos');
  if (!treinos) {
    treinos = ss.insertSheet('Treinos');
  }
  treinos.getRange(1, 1, 1, 9).setValues([[
    'id', 'atleta', 'registado_por', 'data', 'exercicio', 'serie', 'reps', 'peso_kg', 'timestamp'
  ]]);

  // Folha Exercicios
  var exercicios = ss.getSheetByName('Exercicios');
  if (!exercicios) {
    exercicios = ss.insertSheet('Exercicios');
  }
  exercicios.getRange(1, 1, 1, 2).setValues([['nome', 'grupo_muscular']]);

  // Exercícios iniciais
  var exerciciosIniciais = [
    ['Supino Reto', 'Peito'],
    ['Supino Inclinado', 'Peito'],
    ['Supino Declinado', 'Peito'],
    ['Crossover', 'Peito'],
    ['Aberturas', 'Peito'],
    ['Remada Curvada', 'Costas'],
    ['Puxada Frente', 'Costas'],
    ['Remada Baixa', 'Costas'],
    ['Pulldown', 'Costas'],
    ['Press Militar', 'Ombros'],
    ['Elevacao Lateral', 'Ombros'],
    ['Elevacao Frontal', 'Ombros'],
    ['Agachamento', 'Pernas'],
    ['Leg Press', 'Pernas'],
    ['Extensao de Pernas', 'Pernas'],
    ['Curl de Pernas', 'Pernas'],
    ['Stiff', 'Pernas'],
    ['Curl Biceps', 'Biceps'],
    ['Curl Martelo', 'Biceps'],
    ['Triceps Corda', 'Triceps'],
    ['Triceps Testa', 'Triceps'],
    ['Prancha', 'Abdominais'],
    ['Crunch', 'Abdominais']
  ];

  if (exercicios.getLastRow() <= 1) {
    exercicios.getRange(2, 1, exerciciosIniciais.length, 2).setValues(exerciciosIniciais);
  }
}
