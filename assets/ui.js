// Interface: avisos, modais, formulários, gráficos e roteamento.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => U.esc(s);

  const UI = {
    $, $$,
    status(msg, tipo = '') {
      const el = $('#status'); if (!el) return;
      el.textContent = msg; el.className = 'status ' + tipo;
      clearTimeout(UI._st); if (tipo === 'ok') UI._st = setTimeout(() => { el.textContent = ''; el.className = 'status'; }, 4000);
    },
    toast(msg) {
      $$('.toast').forEach((x) => x.remove()); const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
      setTimeout(() => t.classList.add('saindo'), 1800); setTimeout(() => t.remove(), 2300);
    },

    // Modal genérico. Retorna o elemento; fecha com UI.fechar().
    modal({ titulo, corpo, largura = '', rodape = '', aoAbrir }) {
      UI.fechar();
      const m = document.createElement('div');
      m.className = 'modal-fundo';
      m.innerHTML = `<div class="modal ${largura}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
        <header><h2>${esc(titulo)}</h2><button class="icone" data-acao="fechar" aria-label="Fechar">×</button></header>
        <div class="modal-corpo">${corpo}</div>${rodape ? `<footer>${rodape}</footer>` : ''}</div>`;
      m.addEventListener('mousedown', (e) => { if (e.target === m) UI.fechar(); });
      document.body.appendChild(m);
      document.body.classList.add('com-modal');
      const primeiro = m.querySelector('input:not([type=hidden]),select,textarea'); if (primeiro) setTimeout(() => primeiro.focus(), 30);
      if (aoAbrir) aoAbrir(m);
      return m;
    },
    fechar() { $$('.modal-fundo').forEach((m) => m.remove()); document.body.classList.remove('com-modal'); },

    // Campos de formulário
    campo(f, valor) {
      const id = 'f_' + f.k, req = f.obrig ? ' <span class="obrig" title="Obrigatório">*</span>' : '';
      const ajuda = f.ajuda ? `<small>${esc(f.ajuda)}</small>` : '';
      const ph = f.ph ? ` placeholder="${esc(f.ph)}"` : '';
      let ctl;
      if (f.t === 'area') ctl = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 3}"${ph}>${esc(valor)}</textarea>`;
      else if (f.t === 'select') ctl = `<select id="${id}" name="${f.k}">${f.vazio !== false ? '<option value="">—</option>' : ''}${f.opcoes.map((o) => { const v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return `<option value="${esc(v)}"${String(valor ?? '') === String(v) ? ' selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
      else if (f.t === 'multi') ctl = `<div class="checks">${f.opcoes.map((o) => `<label class="check"><input type="checkbox" name="${f.k}" value="${esc(o)}"${(valor || []).includes(o) ? ' checked' : ''}> ${esc(o)}</label>`).join('')}</div>`;
      else if (f.t === 'bool') return `<label class="check linha ${f.classe || ''}"><input type="checkbox" name="${f.k}" value="1"${valor ? ' checked' : ''}> ${esc(f.l)}</label>`;
      else ctl = `<input id="${id}" name="${f.k}" type="${f.t || 'text'}" value="${esc(valor)}"${ph}${f.t === 'number' ? ' inputmode="decimal" step="any"' : ''}${f.lista ? ` list="${f.lista}"` : ''}>`;
      return `<div class="campo ${f.classe || ''}"><label for="${id}">${esc(f.l)}${req}</label>${ctl}${ajuda}</div>`;
    },
    lerForm(form, campos) {
      const fd = new FormData(form), o = {};
      for (const f of campos) {
        if (f.t === 'multi') o[f.k] = fd.getAll(f.k);
        else if (f.t === 'bool') o[f.k] = fd.get(f.k) === '1';
        else if (f.t === 'number') { const v = fd.get(f.k); o[f.k] = v === '' || v == null ? '' : Number(String(v).replace(',', '.')); }
        else o[f.k] = (fd.get(f.k) ?? '').toString().trim();
      }
      return o;
    },

    chip(texto, classe = '') { return `<span class="chip ${classe}">${esc(texto)}</span>`; },
    statusClasse(s) { return 's-' + String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-'); },

    // Gráfico de barras de uma série (cor única, rótulo direto só no último valor, tooltip em cada barra)
    barras(serie, { titulo = '', unidade = '', altura = 170 } = {}) {
      const vals = serie.map((s) => (s.valor === '' || s.valor == null ? null : Number(s.valor)));
      const validos = vals.filter((v) => v != null);
      if (!validos.length) return `<figure class="grafico vazio"><figcaption>${esc(titulo)}</figcaption><p class="mudo">Sem dados ainda.</p></figure>`;
      const max = Math.max(...validos, 1), W = 560, H = altura, pe = 22, topo = 18, n = serie.length;
      const bw = Math.min(34, (W - 20) / n - 6), passo = (W - 20) / n;
      const ticks = [0, 0.5, 1].map((t) => ({ y: H - pe - t * (H - pe - topo), v: Math.round(max * t) }));
      let ultimo = -1; vals.forEach((v, i) => { if (v != null) ultimo = i; });
      const barras = serie.map((s, i) => {
        const v = vals[i], x = 10 + i * passo + (passo - bw) / 2;
        if (v == null) return `<text x="${x + bw / 2}" y="${H - pe - 4}" class="g-sem" text-anchor="middle">–</text><text x="${x + bw / 2}" y="${H - 6}" class="g-eixo" text-anchor="middle">${esc(s.rotulo)}</text>`;
        const h = Math.max(2, (v / max) * (H - pe - topo)), y = H - pe - h, r = Math.min(4, bw / 2, h);
        const path = `M${x},${H - pe} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${H - pe} Z`;
        return `<g class="g-barra" tabindex="0"><rect x="${x - passo * 0.1}" y="${topo - 6}" width="${bw + passo * 0.2}" height="${H - pe - topo + 6}" class="g-alvo"/><path d="${path}"/>
          <title>${esc(s.dica || s.rotulo)}: ${U.num(v)}${unidade}</title>
          ${i === ultimo ? `<text x="${x + bw / 2}" y="${y - 5}" class="g-valor" text-anchor="middle">${U.num(v)}</text>` : ''}
          <text x="${x + bw / 2}" y="${H - 6}" class="g-eixo" text-anchor="middle">${esc(s.rotulo)}</text></g>`;
      }).join('');
      const tabela = `<details class="g-tabela"><summary>Ver tabela</summary><table><tbody>${serie.map((s, i) => `<tr><td>${esc(s.dica || s.rotulo)}</td><td class="n">${U.num(vals[i])}</td></tr>`).join('')}</tbody></table></details>`;
      return `<figure class="grafico"><figcaption>${esc(titulo)}</figcaption>
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}">
        ${ticks.map((t) => `<line x1="10" x2="${W - 10}" y1="${t.y}" y2="${t.y}" class="g-grade"/><text x="${W - 10}" y="${t.y - 3}" class="g-eixo" text-anchor="end">${t.v ? U.num(t.v) : ''}</text>`).join('')}
        ${barras}</svg>${tabela}</figure>`;
    },
  };

  window.UI = UI;
})();
