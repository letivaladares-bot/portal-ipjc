// Núcleo: criptografia, armazenamento (GitHub + cópia local) e utilitários.
(function () {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const ITER = 310000;

  async function derivar(senha, salt) {
    const base = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function cifrar(obj, senha) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await derivar(senha, salt);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
    return { v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
  }
  async function decifrar(pacote, senha) {
    const key = await derivar(senha, unb64(pacote.salt));
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(pacote.iv) }, key, unb64(pacote.ct));
    return JSON.parse(dec.decode(pt));
  }

  // ---------- GitHub ----------
  function repoPadrao() {
    const h = location.hostname, p = location.pathname.split('/').filter(Boolean);
    if (h.endsWith('.github.io')) return { owner: h.split('.')[0], repo: p[0] || h };
    return { owner: '', repo: '' };
  }
  const CAMINHO = 'data/db.enc.json';
  async function gh(cfg, metodo, corpo) {
    const url = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${CAMINHO}`;
    const r = await fetch(url + (metodo === 'GET' ? `?ref=${cfg.branch || 'main'}&t=${Date.now()}` : ''), {
      method: metodo,
      headers: { Accept: 'application/vnd.github+json', ...(cfg.token ? { Authorization: `Bearer ${cfg.token}` } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    if (!r.ok) {
      const t = await r.text();
      const e = new Error(`GitHub respondeu ${r.status}: ${t.slice(0, 200)}`); e.status = r.status; throw e;
    }
    return r.json();
  }
  const paraB64 = (s) => btoa(unescape(encodeURIComponent(s)));
  const deB64 = (s) => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));

  // ---------- Armazenamento ----------
  const LS_CFG = 'ipjc.cfg', LS_COPIA = 'ipjc.copia';
  const Store = {
    senha: null, cfg: null, sha: null, db: null, pendente: false,

    async lerRemoto() {
      // Com token: lê pela API (sempre a versão mais nova). Sem token: lê o arquivo publicado.
      if (this.cfg && this.cfg.owner && this.cfg.repo) {
        try {
          const j = await gh(this.cfg, 'GET');
          return { pacote: JSON.parse(deB64(j.content)), sha: j.sha };
        } catch (e) { if (e.status !== 404) console.warn(e); if (e.status === 404) return null; }
      }
      // Aberto pelo site (GitHub Pages): lê o arquivo publicado.
      if (location.protocol !== 'file:') {
        try {
          const r = await fetch(`${CAMINHO}?t=${Date.now()}`);
          if (r.ok) return { pacote: await r.json(), sha: null };
        } catch (e) { console.warn(e); }
      }
      // Aberto direto do computador (duplo clique no index.html): o navegador bloqueia
      // a leitura do .json, então usa a cópia carregada por data/db-inicial.js.
      if (window.DB_INICIAL) return { pacote: window.DB_INICIAL, sha: null };
      return null;
    },

    async entrar(senha) {
      // 1) config local (token etc.), cifrada com a mesma senha
      const cfgSalva = localStorage.getItem(LS_CFG);
      let cfgAbriu = false;
      if (cfgSalva) {
        try { this.cfg = await decifrar(JSON.parse(cfgSalva), senha); cfgAbriu = true; } catch {}
      }
      if (!cfgAbriu) this.cfg = { ...repoPadrao(), branch: 'main', token: '' };

      // 2) dados: remoto e cópia local; usa o mais recente
      const remoto = await this.lerRemoto();
      let dbRemoto = null, dbLocal = null;
      if (remoto) {
        try { dbRemoto = await decifrar(remoto.pacote, senha); this.sha = remoto.sha; } catch {}
      }
      const copia = localStorage.getItem(LS_COPIA);
      if (copia) { try { const c = JSON.parse(copia); dbLocal = await decifrar(c.pacote, senha); this.pendente = !!c.pendente; } catch {} }

      this.senhaDivergente = false;
      if (!dbRemoto && !dbLocal) throw new Error('Senha incorreta.');
      if (cfgSalva && !cfgAbriu) {
        // A senha abre os dados do GitHub, mas este aparelho guardou as configurações com outra senha
        // (por exemplo, a senha foi trocada aqui sem sincronizar). Guarda a cópia antiga antes de seguir.
        if (!confirm('Esta senha abre os dados do GitHub, mas este aparelho tem configurações salvas com outra senha (provavelmente a senha nova, trocada sem sincronizar).\n\nSe você trocou a senha neste aparelho, cancele e entre com a senha nova.\n\nEntrar mesmo assim com esta senha? O token do GitHub precisará ser colado de novo.')) throw new Error('Entre com a senha nova que você definiu neste aparelho.');
        if (copia) localStorage.setItem(LS_COPIA + '.anterior', copia);
        localStorage.removeItem(LS_COPIA);
        dbLocal = null; this.pendente = false;
      }
      if (remoto && !dbRemoto) {
        // Os dados deste aparelho estão com uma senha diferente da do GitHub (troca de senha ainda não enviada).
        // Usa a cópia local e envia ao GitHub na próxima sincronização.
        this.db = dbLocal; this.sha = remoto.sha; this.pendente = true; this.senhaDivergente = true;
      } else if (dbLocal && this.pendente && (!dbRemoto || (dbLocal.updatedAt || '') > (dbRemoto.updatedAt || ''))) this.db = dbLocal;
      else { this.db = dbRemoto || dbLocal; this.pendente = false; }
      if (!this.db) throw new Error('Nenhum dado encontrado. Confira se o arquivo data/db.enc.json existe no repositório.');
      this.senha = senha;
      Migrar(this.db);
      return this.db;
    },

    async salvarConfig() { localStorage.setItem(LS_CFG, JSON.stringify(await cifrar(this.cfg, this.senha))); },

    async salvar(msg = 'Atualiza dados do portal') {
      this.db.updatedAt = new Date().toISOString();
      const pacote = await cifrar(this.db, this.senha);
      localStorage.setItem(LS_COPIA, JSON.stringify({ pacote, pendente: true }));
      this.pendente = true;
      if (!this.cfg.token || !this.cfg.owner) { UI.status('Salvo neste aparelho. Configure o GitHub para sincronizar.', 'aviso'); return false; }
      UI.status('Salvando no GitHub…');
      try {
        let atual = null;
        try { atual = await gh(this.cfg, 'GET'); } catch (e) { if (e.status !== 404) throw e; }
        if (atual && this.sha && atual.sha !== this.sha) {
          if (!confirm('O arquivo no GitHub mudou desde que você abriu o portal (talvez por outro aparelho). Salvar mesmo assim e substituir?')) { UI.status('Não sincronizado: conflito.', 'erro'); return false; }
        }
        const r = await gh(this.cfg, 'PUT', { message: msg, content: paraB64(JSON.stringify(pacote)), branch: this.cfg.branch || 'main', ...(atual ? { sha: atual.sha } : {}) });
        this.sha = r.content.sha;
        localStorage.setItem(LS_COPIA, JSON.stringify({ pacote, pendente: false }));
        this.pendente = false; this.senhaDivergente = false;
        UI.status('Salvo no GitHub ✓', 'ok');
        return true;
      } catch (e) {
        console.error(e);
        UI.status('Salvo neste aparelho, mas não no GitHub: ' + e.message, 'erro');
        return false;
      }
    },

    async trocarSenha(nova) {
      // Só vale se chegar ao GitHub; senão volta para a senha anterior, para os aparelhos não ficarem desencontrados.
      const antiga = this.senha;
      this.senha = nova;
      const ok = await this.salvar('Troca a senha do portal');
      if (!ok) { this.senha = antiga; await this.salvar(); return false; }
      await this.salvarConfig();
      this.senhaDivergente = false;
      return true;
    },

    sair() { this.senha = null; this.db = null; location.reload(); },
  };

  // Garante que todos os campos existam (para dados antigos ou novos aparelhos).
  function Migrar(db) {
    db.version = db.version || 1;
    db.eventos = db.eventos || [];
    db.posts = db.posts || [];
    db.demandas = db.demandas || [];
    db.metricas = db.metricas || [];
    db.meses = db.meses || {};
    db.datasCustom = db.datasCustom || [];
    db.datasOcultas = db.datasOcultas || [];
    db.datasNotas = db.datasNotas || {};
    db.temas = db.temas || [];
    db.config = Object.assign({
      redes: ['Instagram', 'Facebook', 'YouTube', 'Spotify'],
      prazoMinimoDias: 10,
      ministerios: [],
      linhas: [],
      formatos: [],
    }, db.config || {});
  }

  // ---------- Utilitários ----------
  const U = {
    id: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    hoje: () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
    addDias: (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); },
    difDias: (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5),
    fmt: (iso, op = {}) => { if (!iso) return ''; const d = new Date(iso.slice(0, 10) + 'T12:00:00'); return d.toLocaleDateString('pt-BR', op.longo ? { weekday: 'long', day: '2-digit', month: 'long' } : { day: '2-digit', month: '2-digit', ...(op.ano ? { year: 'numeric' } : {}) }); },
    diaSemana: (iso) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][new Date(iso + 'T12:00:00').getDay()],
    MESES: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
    nomeMes: (ym) => { const [a, m] = ym.split('-'); return `${U.MESES[+m - 1]} de ${a}`; },
    nomeMesCap: (ym) => { const t = U.nomeMes(ym); return t[0].toUpperCase() + t.slice(1); },
    mesAnterior: (ym) => { let [a, m] = ym.split('-').map(Number); m--; if (!m) { m = 12; a--; } return `${a}-${String(m).padStart(2, '0')}`; },
    mesSeguinte: (ym) => { let [a, m] = ym.split('-').map(Number); m++; if (m > 12) { m = 1; a++; } return `${a}-${String(m).padStart(2, '0')}`; },
    num: (n) => (n === '' || n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('pt-BR'),
    pct: (a, b) => (!b || a == null || b == null || a === '' || b === '') ? null : ((a - b) / b) * 100,
    temEmoji: (s) => /\p{Extended_Pictographic}/u.test(s || ''),
    copiar: async (t) => { try { await navigator.clipboard.writeText(t); UI.toast('Copiado!'); } catch { prompt('Copie o texto:', t); } },
    baixar: (nome, conteudo, tipo = 'application/json') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo })); a.download = nome; a.click(); },
    // CSV simples com aspas, ; ou ,
    csv: (txt) => {
      txt = txt.replace(/^﻿/, '');
      // Exportações do Meta às vezes começam com "sep=," indicando o separador.
      let sep = null;
      const ms = txt.match(/^"?sep=(.)"?\r?\n/i);
      if (ms) { sep = ms[1]; txt = txt.slice(ms[0].length); }
      if (!sep) {
        const amostra = txt.split('\n').slice(0, 5).join('\n');
        const conta = (c) => (amostra.match(new RegExp(c === '\t' ? '\\t' : c, 'g')) || []).length;
        sep = [',', ';', '\t'].sort((a, b) => conta(b) - conta(a))[0];
      }
      const linhas = []; let campo = '', linha = [], q = false;
      for (let i = 0; i < txt.length; i++) {
        const c = txt[i];
        if (q) { if (c === '"' && txt[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') q = false; else campo += c; }
        else if (c === '"') q = true;
        else if (c === sep) { linha.push(campo); campo = ''; }
        else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
        else campo += c;
      }
      if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
      return linhas.filter((l) => l.some((c) => c.trim()));
    },
  };

  window.Cripto = { cifrar, decifrar };
  window.Store = Store;
  window.U = U;
  window.Migrar = Migrar;
})();
