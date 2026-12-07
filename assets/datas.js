// Banco de datas comemorativas. As regras calculam as datas de qualquer ano.
// tipos de regra: fixa {m,d} | nesimo {m,n,dow} (n=-1 = último) | pascoa {off} | mes {m} | intervalo {...}
// categorias: ipb | crista | campanha | civil
(function () {
  const F = (m, d) => ({ r: 'fixa', m, d });
  const N = (m, n, dow) => ({ r: 'nesimo', m, n, dow }); // dow 0=domingo
  const P = (off) => ({ r: 'pascoa', off });
  const M = (m) => ({ r: 'mes', m });

  const LISTA = [
    // ===== Calendário oficial IPB =====
    { id: 'ipb-semana-oracao', cat: 'ipb', nome: 'Semana Mundial de Oração', regra: { r: 'semana-oracao' }, ideia: 'Convite à igreja para os encontros de oração; série de stories com motivos diários de oração.' },
    { id: 'ipb-homem', cat: 'ipb', nome: 'Dia do Homem Presbiteriano', regra: N(2, 1, 0), ideia: 'Homenagem ao Ministério de Homens/UPH; versículo sobre liderança servidora.' },
    { id: 'ipb-mulher', cat: 'ipb', nome: 'Dia da Mulher Presbiteriana', regra: N(2, 2, 0), ideia: 'Homenagem ao Ministério de Mulheres/SAF; fotos das atividades (com autorização).' },
    { id: 'ipb-capelao', cat: 'ipb', nome: 'Dia do Capelão Presbiteriano', regra: F(2, 14) },
    { id: 'ipb-primeiro-culto', cat: 'ipb', nome: 'Primeiro Culto Protestante no Brasil', regra: F(3, 10), ideia: 'Post histórico (1557, Rio de Janeiro). Formato carrossel.' },
    { id: 'ipb-educacao-crista', cat: 'ipb', nome: 'Dia da Educação Cristã', regra: F(3, 11), ideia: 'Valorizar a EBD e os professores; convite para as classes.' },
    { id: 'ipb-casa-editora', cat: 'ipb', nome: 'Dia da Casa Editora Presbiteriana', regra: F(3, 27) },
    { id: 'ipb-musico', cat: 'ipb', nome: 'Dia do Músico Presbiteriano', regra: N(5, 1, 0), ideia: 'Homenagem ao Ministério de Música e ao Coral Jardim; bastidores dos ensaios.' },
    { id: 'ipb-maes', cat: 'ipb', nome: 'Dia das Mães', regra: N(5, 2, 0) },
    { id: 'ipb-jovem', cat: 'ipb', nome: 'Dia do Jovem Presbiteriano', regra: N(5, 3, 0), ideia: 'Conteúdo feito com a UMP; reels de convite para a programação de jovens.' },
    { id: 'ipb-sbb', cat: 'ipb', nome: 'Instalada a Sociedade Bíblica do Brasil', regra: F(6, 10) },
    { id: 'ipb-jubilados', cat: 'ipb', nome: 'Mês dos Pastores Jubilados e Viúvas de Pastores', regra: M(7) },
    { id: 'ipb-diacono', cat: 'ipb', nome: 'Dia do Diácono Presbiteriano', regra: F(7, 9), ideia: 'Homenagem à junta diaconal; texto de Atos 6.' },
    { id: 'ipb-adolescente', cat: 'ipb', nome: 'Dia do Adolescente Presbiteriano', regra: N(7, 4, 0), ideia: 'Conteúdo com a UPA (DAP).' },
    { id: 'ipb-presbitero', cat: 'ipb', nome: 'Dia do Presbítero Presbiteriano', regra: N(8, 1, 0), ideia: 'Homenagem ao Conselho; 1 Timóteo 5.17.' },
    { id: 'ipb-doador-sangue', cat: 'ipb', nome: 'Dia do Doador de Sangue Presbiteriano', regra: F(8, 2), ideia: 'Incentivo à doação; endereço do hemocentro mais próximo.' },
    { id: 'ipb-pais', cat: 'ipb', nome: 'Dia dos Pais', regra: N(8, 2, 0) },
    { id: 'ipb-presbiterianismo', cat: 'ipb', nome: 'Dia do Presbiterianismo Nacional e Dia das Missões', regra: F(8, 12), ideia: 'Chegada de Ashbel Green Simonton (1859). Post histórico + missões da IPJC (congregações).' },
    { id: 'ipb-jornal-bp', cat: 'ipb', nome: 'Mês de aniversário do Jornal Brasil Presbiteriano', regra: M(9) },
    { id: 'ipb-seminarios', cat: 'ipb', nome: 'Dia dos Seminários e Seminaristas', regra: F(9, 8) },
    { id: 'ipb-escola-dominical', cat: 'ipb', nome: 'Dia da Escola Dominical', regra: N(9, 3, 0), ideia: 'Convite para a EBD; depoimentos de alunos e professores.' },
    { id: 'ipb-saf-revista', cat: 'ipb', nome: 'Dia da SAF em Revista', regra: F(10, 11) },
    { id: 'ipb-criancas', cat: 'ipb', nome: 'Dia das Crianças e Dia Nacional das Crianças Presbiterianas', regra: F(10, 12), ideia: 'Conteúdo com a UCP e o Ministério Infantil (atenção à autorização de imagem).' },
    { id: 'ipb-professor-ebd', cat: 'ipb', nome: 'Dia do Professor da Escola Bíblica Dominical', regra: N(10, 3, 0) },
    { id: 'ipb-reforma', cat: 'ipb', nome: 'Dia da Reforma Protestante', regra: F(10, 31), ideia: 'Série sobre os 5 Solas; carrossel histórico; convite para culto temático.' },
    { id: 'ipb-imprensa-evangelica', cat: 'ipb', nome: 'Circula pela primeira vez o Imprensa Evangélica', regra: F(11, 5) },
    { id: 'ipb-saf', cat: 'ipb', nome: 'Dia Nacional da SAF', regra: F(11, 11) },
    { id: 'ipb-uph', cat: 'ipb', nome: 'Dia Nacional da UPH', regra: F(11, 25) },
    { id: 'ipb-acao-gracas', cat: 'ipb', nome: 'Dia Nacional de Ação de Graças', regra: N(11, 4, 4), ideia: 'Motivos de gratidão da igreja no ano; Salmo 100.' },
    { id: 'ipb-teologo', cat: 'ipb', nome: 'Dia do Teólogo', regra: F(11, 30) },
    { id: 'ipb-familia', cat: 'ipb', nome: 'Dia Nacional da Família', regra: F(12, 8) },
    { id: 'ipb-biblia', cat: 'ipb', nome: 'Dia da Bíblia', regra: N(12, 2, 0), ideia: 'Plano de leitura bíblica para o ano seguinte; versículo-tema da IPJC (Lucas 21.33).' },
    { id: 'ipb-esposa-pastor', cat: 'ipb', nome: 'Dia da Esposa do Pastor Presbiteriano', regra: N(12, 2, 0) },
    { id: 'ipb-pastor', cat: 'ipb', nome: 'Dia do Pastor Presbiteriano', regra: F(12, 17), ideia: 'Homenagem aos pastores da IPJC.' },
    { id: 'ipb-natal', cat: 'ipb', nome: 'Natal', regra: F(12, 25), ideia: 'Programação de Natal, cantatas e mensagem do pastor.' },
    { id: 'ipb-ano-novo', cat: 'ipb', nome: 'Ano Novo', regra: F(12, 31), ideia: 'Convite ao culto de fim de ano; retrospectiva em carrossel.' },

    // ===== Datas cristãs móveis (fora da lista IPB) =====
    { id: 'cr-paixao', cat: 'crista', nome: 'Sexta-feira da Paixão', regra: P(-2), ideia: 'Isaías 53; reflexão sobre a cruz (fiel à "cruz vazia" do símbolo da IPJC).' },
    { id: 'cr-pascoa', cat: 'crista', nome: 'Páscoa (Domingo da Ressurreição)', regra: P(0), ideia: 'Cantata de Páscoa; 1 Coríntios 15; convite especial para visitantes.' },
    { id: 'cr-ascensao', cat: 'crista', nome: 'Ascensão', regra: P(39) },
    { id: 'cr-pentecostes', cat: 'crista', nome: 'Pentecostes', regra: P(49) },
    { id: 'cr-evangelico', cat: 'crista', nome: 'Dia Nacional do Evangélico', regra: F(11, 30) },

    // ===== Campanhas de conscientização (meses coloridos) =====
    { id: 'cp-janeiro-branco', cat: 'campanha', cor: '#e9e6df', nome: 'Janeiro Branco — saúde mental e emocional', regra: M(1), ideia: 'Cuidado da alma à luz dos Salmos; incentivar a buscar ajuda pastoral e profissional.' },
    { id: 'cp-fevereiro-roxo', cat: 'campanha', cor: '#6b4f8a', nome: 'Fevereiro Roxo — lúpus, fibromialgia e Alzheimer', regra: M(2), ideia: 'Acolhimento de quem convive com doenças crônicas; oração pelos enfermos.' },
    { id: 'cp-fevereiro-laranja', cat: 'campanha', cor: '#d9822b', nome: 'Fevereiro Laranja — leucemia e doação de medula', regra: M(2) },
    { id: 'cp-marco-lilas', cat: 'campanha', cor: '#a88bc2', nome: 'Março Lilás — prevenção ao câncer do colo do útero', regra: M(3) },
    { id: 'cp-abril-azul', cat: 'campanha', cor: '#5e9aad', nome: 'Abril Azul — conscientização sobre o autismo', regra: M(4), ideia: 'Igreja acolhedora e inclusiva; ligar à palestra sobre inclusão (UCP/Min. Infantil).' },
    { id: 'cp-maio-amarelo', cat: 'campanha', cor: '#c49a3c', nome: 'Maio Amarelo — segurança no trânsito', regra: M(5) },
    { id: 'cp-maio-laranja', cat: 'campanha', cor: '#d9822b', nome: 'Maio Laranja — combate ao abuso e à exploração sexual de crianças', regra: M(5), ideia: 'Proteção da infância; política de proteção no Ministério Infantil; Disque 100.' },
    { id: 'cp-junho-vermelho', cat: 'campanha', cor: '#a33a3a', nome: 'Junho Vermelho — doação de sangue', regra: M(6) },
    { id: 'cp-julho-amarelo', cat: 'campanha', cor: '#c49a3c', nome: 'Julho Amarelo — hepatites virais', regra: M(7) },
    { id: 'cp-agosto-lilas', cat: 'campanha', cor: '#a88bc2', nome: 'Agosto Lilás — enfrentamento da violência contra a mulher', regra: M(8), ideia: 'Dignidade da mulher (Gênesis 1.27); canal de ajuda: Ligue 180.' },
    { id: 'cp-agosto-dourado', cat: 'campanha', cor: '#c49a3c', nome: 'Agosto Dourado — aleitamento materno', regra: M(8) },
    { id: 'cp-setembro-amarelo', cat: 'campanha', cor: '#c49a3c', nome: 'Setembro Amarelo — prevenção ao suicídio', regra: M(9), ideia: 'Esperança em Cristo e cuidado comunitário; CVV 188; ligar à ação evangelística da UCP (04/09).' },
    { id: 'cp-setembro-verde', cat: 'campanha', cor: '#3d6e54', nome: 'Setembro Verde — doação de órgãos e inclusão da pessoa com deficiência', regra: M(9) },
    { id: 'cp-outubro-rosa', cat: 'campanha', cor: '#c4908a', nome: 'Outubro Rosa — prevenção ao câncer de mama', regra: M(10), ideia: 'Parceria com o Ministério de Mulheres; incentivo ao autoexame e à mamografia.' },
    { id: 'cp-novembro-azul', cat: 'campanha', cor: '#1b4d5e', nome: 'Novembro Azul — saúde do homem e câncer de próstata', regra: M(11), ideia: 'Parceria com o Ministério de Homens; cuidado com o corpo como mordomia.' },
    { id: 'cp-dezembro-vermelho', cat: 'campanha', cor: '#a33a3a', nome: 'Dezembro Vermelho — prevenção ao HIV/aids', regra: M(12) },
    { id: 'cp-dezembro-laranja', cat: 'campanha', cor: '#d9822b', nome: 'Dezembro Laranja — prevenção ao câncer de pele', regra: M(12) },

    // ===== Datas civis e de conscientização com bom gancho para igreja =====
    { id: 'cv-confraternizacao', cat: 'civil', nome: 'Confraternização Universal', regra: F(1, 1) },
    { id: 'cv-mulher', cat: 'civil', nome: 'Dia Internacional da Mulher', regra: F(3, 8), ideia: 'Mulheres da Bíblia; ligar à Valorização da Mulher (Min. Infantil).' },
    { id: 'cv-down', cat: 'civil', nome: 'Dia Internacional da Síndrome de Down', regra: F(3, 21) },
    { id: 'cv-autismo', cat: 'civil', nome: 'Dia Mundial de Conscientização do Autismo', regra: F(4, 2) },
    { id: 'cv-saude', cat: 'civil', nome: 'Dia Mundial da Saúde', regra: F(4, 7) },
    { id: 'cv-livro', cat: 'civil', nome: 'Dia Mundial do Livro', regra: F(4, 23), ideia: 'Indicações de leitura reformada; biblioteca da igreja.' },
    { id: 'cv-trabalhador', cat: 'civil', nome: 'Dia do Trabalhador', regra: F(5, 1), ideia: 'Vocação e trabalho como serviço a Deus (Colossenses 3.23).' },
    { id: 'cv-familia-intl', cat: 'civil', nome: 'Dia Internacional da Família', regra: F(5, 15) },
    { id: 'cv-abuso-infantil', cat: 'civil', nome: 'Dia Nacional de Combate ao Abuso e à Exploração Sexual de Crianças e Adolescentes', regra: F(5, 18) },
    { id: 'cv-adocao', cat: 'civil', nome: 'Dia Nacional da Adoção', regra: F(5, 25), ideia: 'Adoção como imagem do evangelho (Efésios 1.5).' },
    { id: 'cv-meio-ambiente', cat: 'civil', nome: 'Dia Mundial do Meio Ambiente', regra: F(6, 5), ideia: 'Mordomia da criação (Salmo 24.1).' },
    { id: 'cv-namorados', cat: 'civil', nome: 'Dia dos Namorados', regra: F(6, 12), ideia: 'Jantar dos namorados (Min. de Homens e Mulheres).' },
    { id: 'cv-idoso-violencia', cat: 'civil', nome: 'Dia Mundial de Conscientização da Violência contra a Pessoa Idosa', regra: F(6, 15) },
    { id: 'cv-avos', cat: 'civil', nome: 'Dia dos Avós', regra: F(7, 26), ideia: 'Ligar ao piquenique com netos (Min. Benditos Laços).' },
    { id: 'cv-estudante', cat: 'civil', nome: 'Dia do Estudante', regra: F(8, 11) },
    { id: 'cv-juventude', cat: 'civil', nome: 'Dia Internacional da Juventude', regra: F(8, 12) },
    { id: 'cv-voluntario', cat: 'civil', nome: 'Dia Nacional do Voluntariado', regra: F(8, 28), ideia: 'Agradecer quem serve na igreja: recepção, som, mídia, cantina, limpeza.' },
    { id: 'cv-independencia', cat: 'civil', nome: 'Independência do Brasil', regra: F(9, 7), ideia: 'Orar pelo país (1 Timóteo 2.1-2); ligar ao "Relógio de Oração" do Min. Infantil.' },
    { id: 'cv-prevencao-suicidio', cat: 'civil', nome: 'Dia Mundial de Prevenção do Suicídio', regra: F(9, 10) },
    { id: 'cv-pcd', cat: 'civil', nome: 'Dia Nacional de Luta da Pessoa com Deficiência', regra: F(9, 21) },
    { id: 'cv-idoso', cat: 'civil', nome: 'Dia Internacional da Pessoa Idosa', regra: F(10, 1), ideia: 'Honra aos mais velhos; Ministério Benditos Laços.' },
    { id: 'cv-saude-mental', cat: 'civil', nome: 'Dia Mundial da Saúde Mental', regra: F(10, 10) },
    { id: 'cv-professor', cat: 'civil', nome: 'Dia do Professor', regra: F(10, 15) },
    { id: 'cv-finados', cat: 'civil', nome: 'Finados (feriado)', regra: F(11, 2), ideia: 'Se publicar, focar na esperança da ressurreição (1 Tessalonicenses 4.13-14).' },
    { id: 'cv-republica', cat: 'civil', nome: 'Proclamação da República (feriado)', regra: F(11, 15) },
    { id: 'cv-consciencia-negra', cat: 'civil', nome: 'Dia da Consciência Negra (feriado)', regra: F(11, 20) },
    { id: 'cv-aids', cat: 'civil', nome: 'Dia Mundial de Luta contra a Aids', regra: F(12, 1) },
    { id: 'cv-pcd-intl', cat: 'civil', nome: 'Dia Internacional da Pessoa com Deficiência', regra: F(12, 3) },
    { id: 'cv-direitos-humanos', cat: 'civil', nome: 'Dia Internacional dos Direitos Humanos', regra: F(12, 10) },
  ];

  function pascoa(ano) { // algoritmo de Meeus/Jones/Butcher
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(Date.UTC(ano, mes - 1, dia));
  }
  const iso = (d) => d.toISOString().slice(0, 10);
  function nesimo(ano, m, n, dow) {
    if (n > 0) {
      const d = new Date(Date.UTC(ano, m - 1, 1));
      const off = (dow - d.getUTCDay() + 7) % 7;
      d.setUTCDate(1 + off + 7 * (n - 1));
      return d;
    }
    const d = new Date(Date.UTC(ano, m, 0));
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() - dow + 7) % 7));
    return d;
  }
  function calcular(item, ano) {
    const r = item.regra;
    if (r.r === 'fixa') return { inicio: `${ano}-${String(r.m).padStart(2, '0')}-${String(r.d).padStart(2, '0')}` };
    if (r.r === 'nesimo') return { inicio: iso(nesimo(ano, r.m, r.n, r.dow)) };
    if (r.r === 'pascoa') { const d = pascoa(ano); d.setUTCDate(d.getUTCDate() + r.off); return { inicio: iso(d) }; }
    if (r.r === 'mes') { const ini = new Date(Date.UTC(ano, r.m - 1, 1)), fim = new Date(Date.UTC(ano, r.m, 0)); return { inicio: iso(ini), fim: iso(fim), mensal: true }; }
    if (r.r === 'semana-oracao') { const d = nesimo(ano, 1, 1, 0), f = new Date(d); f.setUTCDate(d.getUTCDate() + 6); return { inicio: iso(d), fim: iso(f) }; }
    if (r.r === 'data') return { inicio: r.ano && r.ano !== ano ? null : `${ano}-${r.md}`, fim: r.mdFim ? `${ano}-${r.mdFim}` : '' };
    return { inicio: null };
  }

  const CATEGORIAS = {
    ipb: { nome: 'Calendário IPB', cor: '#2D5E4A' },
    crista: { nome: 'Datas cristãs', cor: '#7A3B4E' },
    campanha: { nome: 'Campanhas do mês', cor: '#C49A3C' },
    civil: { nome: 'Datas civis e de conscientização', cor: '#5E9AAD' },
    igreja: { nome: 'Datas da IPJC', cor: '#2A6F7F' },
  };

  // Gera as ocorrências de um ano, juntando a lista base com as datas personalizadas.
  function doAno(ano, extras = [], ocultas = []) {
    return LISTA.concat(extras)
      .filter((i) => !ocultas.includes(i.id))
      .map((i) => ({ ...i, ...calcular(i, ano) }))
      .filter((i) => i.inicio)
      .sort((a, b) => a.inicio.localeCompare(b.inicio) || (a.mensal ? -1 : 1));
  }

  window.DATAS = { LISTA, CATEGORIAS, doAno, pascoa, calcular };
})();
