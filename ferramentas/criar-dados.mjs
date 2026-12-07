// Cria o arquivo inicial data/db.enc.json, já criptografado.
// Uso: node ferramentas/criar-dados.mjs eventos.json "senha-provisoria"
import fs from 'node:fs';
const { subtle } = globalThis.crypto;

const [, , arqEventos, senha] = process.argv;
if (!senha) { console.error('Uso: node ferramentas/criar-dados.mjs eventos.json "senha"'); process.exit(1); }
const { eventos = [], temas = [] } = arqEventos && fs.existsSync(arqEventos) ? JSON.parse(fs.readFileSync(arqEventos, 'utf8')) : {};
const ANO = eventos[0]?.data?.slice(0, 4) || String(new Date().getFullYear());

const db = {
  version: 1,
  updatedAt: new Date().toISOString(),
  precisaTrocarSenha: true,
  config: {
    redes: ['Instagram', 'Facebook', 'YouTube', 'Spotify'],
    prazoMinimoDias: 10,
    ministerios: [
      'Igreja (geral)', 'Conselho', 'Junta Diaconal', 'Ministério de Homens', 'Ministério de Mulheres', 'Min. de Homens e Mulheres',
      'UMP', 'UPA', 'UCP', 'Ministério Infantil', 'EBD', 'Ministério de Música', 'Coral Jardim', 'Coral Jardim Kids',
      'Ministério Benditos Laços', 'Conselho Missionário', 'PGD (Pequenos Grupos)',
      'Congregação em Santa Maria de Jetibá', 'Congregação em C. Parreiral', 'Outros',
    ],
    linhas: [
      'Agenda e convites', 'Devocional / versículo', 'Sermões e cultos', 'Cobertura de programação', 'Sociedades e ministérios',
      'Datas comemorativas', 'Campanhas de conscientização', 'Missões e evangelismo', 'Institucional / história da IPJC', 'Homenagens',
    ],
    formatos: ['Feed (imagem)', 'Carrossel', 'Reels', 'Stories', 'Vídeo no YouTube', 'Shorts', 'Transmissão ao vivo', 'Episódio no Spotify'],
  },
  eventos,
  temas: temas.map((t) => ({ ano: +ANO, mes: t.mes, tema: t.tema })),
  posts: [], demandas: [], metricas: [], meses: {},
  datasCustom: [], datasOcultas: [], datasNotas: {}, relNotas: {},
};

const enc = new TextEncoder();
const b64 = (b) => Buffer.from(b).toString('base64');
const ITER = 310000;
const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
const base = await subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveKey']);
const key = await subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(db)));
fs.mkdirSync('data', { recursive: true });
const pacote = JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
fs.writeFileSync('data/db.enc.json', pacote);
// cópia para abrir o portal direto do computador (file://), onde o navegador bloqueia ler o .json
fs.writeFileSync('data/db-inicial.js', `// Cópia criptografada dos dados iniciais, para abrir o index.html direto do computador.\nwindow.DB_INICIAL = ${pacote};\n`);
console.error(`data/db.enc.json criado: ${eventos.length} programações, ${temas.length} temas.`);
