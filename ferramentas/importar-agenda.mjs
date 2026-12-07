// Converte o texto da agenda (exportado do .docx com pandoc -t plain) em eventos.
// Uso: node ferramentas/importar-agenda.mjs agenda.txt > eventos.json
import fs from 'node:fs';

const MESES = ['JANEIRO','FEVEREIRO','MARÇO','ABRIL','MAIO','JUNHO','JULHO','AGOSTO','SETEMBRO','OUTUBRO','NOVEMBRO','DEZEMBRO'];
const DIAS = { domingo:0, segunda:1, terça:2, terca:2, quarta:3, quinta:4, sexta:5, sábado:6, sabado:6 };
const ANO = 2027;

const MIN_MAP = [
  [/Coral Jardim Kids|Jardins? Kids/i, 'Coral Jardim Kids'],
  [/Coral Jardim/i, 'Coral Jardim'],
  [/Min\. de Música|Min\. de Louvor|Ministério de Louvor|Mlouvor|AMBEES/i, 'Ministério de Música'],
  [/\(UPA\)|\bUPA\b|adolescente/i, 'UPA'],
  [/\(UCP\)|\bUCP\b/i, 'UCP'],
  [/\(UMP\)|\bUMP\b|jovens/i, 'UMP'],
  [/Min\. ?Inf|Ministério Infantil|Min\. Infantil/i, 'Ministério Infantil'],
  [/Min\. B\.? ?Laços|Benditos Laços/i, 'Ministério Benditos Laços'],
  [/Min\. de Homens e (Min\. de )?Mulheres/i, 'Min. de Homens e Mulheres'],
  [/Min\. de Mulheres|Mulheres/i, 'Ministério de Mulheres'],
  [/Min\. de Homens|Homens/i, 'Ministério de Homens'],
  [/\(CM\)|Cons\. Mission|C\. Mis\./i, 'Conselho Missionário'],
  [/PGD/i, 'PGD (Pequenos Grupos)'],
  [/EBD Fora|professores da EBD|Na EBD/i, 'EBD'],
  [/Conselho da IPJC|Assembleia/i, 'Conselho'],
];

const txt = fs.readFileSync(process.argv[2], 'utf8');
let mes = -1, tema = '';
const eventos = [], temas = [], alertas = [];
let n = 0;

for (let raw of txt.split('\n')) {
  const line = raw.trim().replace(/\s+/g, ' ');
  if (!line) continue;
  const up = line.toUpperCase();
  const mi = MESES.indexOf(up);
  if (mi >= 0) { mes = mi; tema = ''; continue; }
  if (/^UMA IGREJA/i.test(line)) { tema = line; temas.push({ mes: mes + 1, tema: line }); continue; }
  const m = line.match(/^(\d{1,2})(?:\s*(?:a|e)\s*(\d{1,2}))?\s*(?:de \w+\s*)?[-–]\s*(.*)$/);
  if (!m || mes < 0) continue;
  const d1 = +m[1], d2 = m[2] ? +m[2] : null;
  let resto = m[3];
  const partes = resto.split(/\s+[-–]\s*|\s*[-–]\s+/);
  let diaSemana = null;
  const p0 = (partes[0] || '').toLowerCase().replace(/-feira/, '').trim();
  const dsKey = Object.keys(DIAS).find(k => p0.startsWith(k));
  if (dsKey && !d2) diaSemana = DIAS[dsKey];
  const data = `${ANO}-${String(mes + 1).padStart(2, '0')}-${String(d1).padStart(2, '0')}`;
  const fim = d2 ? `${ANO}-${String(mes + 1).padStart(2, '0')}-${String(d2).padStart(2, '0')}` : '';
  const texto = partes.slice(dsKey ? 1 : 0).join(' – ').replace(/^[-–\s]+/, '').trim();
  const hora = (texto.match(/\b(\d{1,2})[h:](\d{2})?h?\b/) || [])[0] || '';
  let tipo = 'evento';
  if (/^feriado[^–]*$/i.test(texto)) tipo = 'feriado';
  else if (/^(9h|09h) – Culto, 10h50 – EBD/i.test(texto) || /^Domingo/i.test(texto) && /Culto, 10h50/.test(texto)) tipo = 'rotina';
  else if (/^19h30 – (Oração|Culto de Oração)$/i.test(texto) || /^Oração$/i.test(texto)) tipo = 'rotina';
  else if (/^19h30 – (Oração – )?Min\. de Homens e Min\. de Mulheres\.?$/i.test(texto)) tipo = 'rotina';
  else if (/^Sem programação/i.test(texto)) tipo = 'aviso';
  else if (/Reunião On-line \(UCP\)|Reunião presencial \(UCP\)|^19h30 – PG|PG \(UPA\)|PG – Sexta - UPA|PG UPA|^PG \(UPA\)/i.test(texto)) tipo = 'rotina';
  else if (/Evangelismo [-–] Jesus na Rua \(CM\)$/i.test(texto)) tipo = 'rotina';
  else if (/Casamento|Bodas/i.test(texto)) tipo = 'particular';
  let ministerio = '';
  if (tipo === 'rotina' && /Culto, 10h50/.test(texto)) ministerio = 'Igreja (geral)';
  else {
    const org = (texto.match(/Organização(?: do| da|:)?\s*(.*)$/i) || [])[1];
    const par = (texto.match(/\(([^()]*)\)\.?\s*$/) || [])[1];
    for (const fonte of [org, par, texto]) {
      if (!fonte) continue;
      for (const [re, nome] of MIN_MAP) if (re.test(fonte)) { ministerio = nome; break; }
      if (ministerio) break;
    }
  }
  if (!ministerio) ministerio = tipo === 'feriado' ? '' : 'Igreja (geral)';
  let alerta = '';
  if (diaSemana !== null) {
    const real = new Date(Date.UTC(ANO, mes, d1)).getUTCDay();
    if (real !== diaSemana) {
      const nomes = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
      alerta = `Na agenda está "${partes[0]}", mas ${String(d1).padStart(2,'0')}/${String(mes+1).padStart(2,'0')}/${ANO} cai numa ${nomes[real]}. Confirmar a data.`;
      alertas.push(`${data}: ${texto} → ${alerta}`);
    }
  }
  eventos.push({
    id: 'ev' + (++n).toString(36) + Math.random().toString(36).slice(2, 6),
    data, fim, hora: hora.replace(/^(\d)h/, '0$1h'), titulo: texto, ministerio, tipo,
    tema: tema ? tema.split(/ [-–] /).pop() : '',
    divulgar: tipo === 'evento', alerta, obs: ''
  });
}

// duplicados exatos
const vistos = new Map();
for (const e of eventos) {
  const k = e.data + '|' + e.titulo;
  if (vistos.has(k)) { e.alerta = (e.alerta ? e.alerta + ' ' : '') + 'Item duplicado na agenda.'; alertas.push(`${e.data}: duplicado → ${e.titulo}`); }
  vistos.set(k, 1);
}

process.stderr.write(`${eventos.length} eventos, ${eventos.filter(e=>e.tipo==='evento').length} especiais\n`);
process.stderr.write(alertas.join('\n') + '\n');
process.stdout.write(JSON.stringify({ eventos, temas }, null, 1));
