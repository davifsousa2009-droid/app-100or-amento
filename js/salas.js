/* =====================================================================
   SALAS: criar, listar, entrar, sair, admin
   ---------------------------------------------------------------------
   Versão LOCAL: as salas ficam no localStorage do navegador.
   Dá para testar com várias abas do mesmo navegador (cada aba é um
   técnico diferente), mas NÃO entre computadores diferentes.

   Quando o banco de dados entrar (ex.: Supabase), só ESTE arquivo
   muda: as telas usam apenas as funções do objeto `Salas` abaixo.
   Importante: no servidor, toda ação de admin (expulsar, configurar,
   iniciar) e toda entrada por código precisa ser validada lá também.
   ===================================================================== */
const Salas = (() => {
  const KEY = 'mfc_salas_v1';
  const MIN_TEC = 5, MAX_TEC = 20;
  const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O e 1/I pra não confundir
  const BOTS = ['Tigrão','Raposinha','Fogão FC','Galo Doido','Urubu Rei','Peixe Bom','Verdão Raiz','Colorado','Tricolor','Leão da Ilha','Furacão','Coxa','Bugre','Vovô','Dragão','Papão','Timbu','Macaca','Tubarão','Azulão'];

  // cada aba = um técnico (id no sessionStorage)
  const meuId = (() => {
    let id = sessionStorage.getItem('mfc_id');
    if (!id) { id = 'u_' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('mfc_id', id); }
    return id;
  })();

  /* salas salvas por versões antigas do jogo não têm todos os campos: completa aqui */
  function normalizar(s) {
    s.expulsos = s.expulsos || [];
    s.espectadores = s.espectadores || [];
    s.jogadores = (s.jogadores || []).filter(j => j && j.id);
    s.campeonato = s.campeonato || 'br';
    s.timeSize = s.timeSize === 5 ? 5 : 11;
    s.formato = s.formato || 'ambos';
    s.poolPorTec = s.poolPorTec || (s.timeSize === 5 ? 7 : 12);
    s.tempo = s.tempo || 20;
    s.max = Math.min(MAX_TEC, Math.max(MIN_TEC, s.max || 8));
    s.janelas = s.janelas ?? 1;
    s.overallVisivel = s.overallVisivel !== false;
    if (!s.formacao || (typeof FORM !== 'undefined' && (!FORM[s.formacao] || FORM[s.formacao].length !== s.timeSize)))
      s.formacao = s.timeSize === 5 ? '2-1-1' : '4-3-3';
    s.jogadores.forEach(j => {
      j.bot = !!j.bot;
      if (j.pronto === undefined) j.pronto = j.bot;
      if (j.escudo === undefined) j.escudo = null;
      if (!j.formacao || (typeof FORM !== 'undefined' && (!FORM[j.formacao] || FORM[j.formacao].length !== s.timeSize))) j.formacao = s.formacao;
    });
    if (!s.jogadores.some(j => j.id === s.adminId)) { const h = s.jogadores.find(j => !j.bot); if (h) s.adminId = h.id; }
    return s;
  }
  const load = () => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY)) || {};
      for (const c in d) { if (!d[c] || typeof d[c] !== 'object') delete d[c]; else normalizar(d[c]); }
      return d;
    } catch { return {}; }
  };
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  const listeners = new Set();
  const emit = () => listeners.forEach(f => f());
  window.addEventListener('storage', e => { if (e.key === KEY) emit(); });

  function limpar(d) {
    const agora = Date.now();
    for (const c in d) {
      const s = d[c];
      if (!s.jogadores.some(j => !j.bot) || agora - s.atualizada > 3 * 3600e3) delete d[c];
    }
  }
  function mutate(fn) {
    const d = load();
    const r = fn(d);          // se der erro aqui, nada é salvo
    limpar(d); save(d); emit();
    return r;
  }
  function novoCodigo(d) {
    let c;
    do { c = Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join(''); } while (d[c]);
    return c;
  }
  function pegar(d, code) {
    const s = d[(code || '').toUpperCase().trim()];
    if (!s) throw new Error('Sala não encontrada. Confira o código.');
    return s;
  }
  function exigirAdmin(s) { if (s.adminId !== meuId) throw new Error('Só o admin da sala pode fazer isso.'); }
  function nomeUnico(s, nome) {
    let n = nome, k = 2;
    const todos = [...s.jogadores, ...s.espectadores];
    while (todos.some(j => j.nome.toLowerCase() === n.toLowerCase())) n = `${nome} ${k++}`;
    return n;
  }
  const toque = s => { s.atualizada = Date.now(); };
  const escudoLivre = s => {
    const usados = new Set(s.jogadores.map(j => j.escudo));
    const livres = (typeof CLUBES !== 'undefined' ? CLUBES : []).filter(c => !usados.has(c.id));
    return livres.length ? livres[Math.floor(Math.random() * livres.length)].id : null;
  };
  const formBot = s => {   // bots escolhem uma formação qualquer do tamanho da sala
    const fs = typeof formsDe === 'function' ? formsDe(s.timeSize || 11) : [];
    return fs.length ? fs[Math.floor(Math.random() * fs.length)] : s.formacao;
  };
  const novoTecnico = (s, id, nome, bot) => ({ id, nome, bot, escudo: escudoLivre(s), pronto: !!bot, formacao: bot ? formBot(s) : s.formacao });

  return {
    meuId, MIN_TEC, MAX_TEC,
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },

    /* cfg: { apelido, nome, campeonato, timeSize (5|11), formato, max, poolPorTec,
              bots, publica, overallVisivel, formacao, tempo, janelas } */
    async criar(cfg) {
      const code = mutate(d => {
        const code = novoCodigo(d);
        const { apelido, bots, ...resto } = cfg;
        d[code] = {
          ...resto, code, max: Math.min(MAX_TEC, Math.max(MIN_TEC, cfg.max)),
          adminId: meuId, status: 'aguardando', criada: Date.now(), atualizada: Date.now(),
          expulsos: [], espectadores: [], jogadores: []
        };
        d[code].jogadores.push(novoTecnico(d[code], meuId, apelido, false));
        return code;
      });
      for (let i = 0; i < (cfg.bots || 0); i++) await this.addBot(code);
      return this.obter(code);
    },

    /* lotes do leilão = técnicos × jogadores por técnico */
    lotes(s) { return s.max * (s.poolPorTec || s.timeSize || 11); },

    async publicas(campeonato) {
      const d = load(); limpar(d);
      return Object.values(d).filter(s => s.publica && s.status === 'aguardando' && (!campeonato || s.campeonato === campeonato)).sort((a, b) => b.criada - a.criada);
    },

    souEspectador(s) { return !!s && s.espectadores.some(j => j.id === meuId); },

    async obter(code) { return load()[(code || '').toUpperCase()] || null; },

    async entrar(code, apelido) {
      return mutate(d => {
        const s = pegar(d, code);
        if (s.jogadores.some(j => j.id === meuId) || s.espectadores.some(j => j.id === meuId)) return s;
        if (s.expulsos.includes(meuId)) throw new Error('Você foi removido desta sala pelo admin.');
        if (s.status !== 'aguardando') {          // campeonato já começou: entra como espectador
          s.espectadores.push({ id: meuId, nome: nomeUnico(s, apelido) }); toque(s);
          return s;
        }
        if (s.jogadores.length >= s.max) throw new Error('A sala está cheia.');
        s.jogadores.push(novoTecnico(s, meuId, nomeUnico(s, apelido), false)); toque(s);
        return s;
      });
    },

    async sair(code) {
      return mutate(d => {
        const s = d[code]; if (!s) return;
        s.jogadores = s.jogadores.filter(j => j.id !== meuId);
        s.espectadores = s.espectadores.filter(j => j.id !== meuId);
        if (s.adminId === meuId) {               // admin saiu: passa a coroa pro próximo humano
          const prox = s.jogadores.find(j => !j.bot);
          if (prox) s.adminId = prox.id; else delete d[code];
        }
        if (d[code]) toque(s);
      });
    },

    async expulsar(code, id) {
      return mutate(d => {
        const s = pegar(d, code); exigirAdmin(s);
        if (id === meuId) throw new Error('O admin não pode se expulsar.');
        const j = s.jogadores.find(x => x.id === id);
        s.jogadores = s.jogadores.filter(x => x.id !== id);
        if (j && !j.bot) s.expulsos.push(id);
        toque(s);
      });
    },

    async addBot(code) {
      return mutate(d => {
        const s = pegar(d, code); exigirAdmin(s);
        if (s.jogadores.length >= s.max) throw new Error('A sala já está cheia.');
        const usados = new Set(s.jogadores.map(j => j.nome));
        const nome = 'Bot ' + (BOTS.find(b => !usados.has('Bot ' + b)) || 'Extra ' + s.jogadores.length);
        s.jogadores.push(novoTecnico(s, 'bot_' + Math.random().toString(36).slice(2, 8), nome, true)); toque(s);
      });
    },

    async completarComBots(code) {
      const s = await this.obter(code);
      const falta = Math.max(0, MIN_TEC - s.jogadores.length);
      for (let i = 0; i < falta; i++) await this.addBot(code);
    },

    async configurar(code, patch) {
      return mutate(d => {
        const s = pegar(d, code); exigirAdmin(s);
        if (patch.max !== undefined) {
          if (patch.max < s.jogadores.length) throw new Error(`Já tem ${s.jogadores.length} técnicos na sala.`);
          patch.max = Math.min(MAX_TEC, Math.max(MIN_TEC, patch.max));
        }
        if (patch.timeSize && patch.timeSize !== s.timeSize) {
          s.jogadores.forEach(j => { j.formacao = patch.formacao; if (!j.bot) j.pronto = false; });
        }
        Object.assign(s, patch); toque(s);
      });
    },

    async passarAdmin(code, id) {
      return mutate(d => {
        const s = pegar(d, code); exigirAdmin(s);
        const j = s.jogadores.find(x => x.id === id);
        if (!j || j.bot) throw new Error('Escolha um técnico humano.');
        s.adminId = id; toque(s);
      });
    },

    /* escudo: cada clube só pode ser de um técnico na sala */
    async escolherEscudo(code, clube) {
      return mutate(d => {
        const s = pegar(d, code), eu = s.jogadores.find(j => j.id === meuId);
        if (!eu) throw new Error('Você não está nessa sala.');
        const dono = s.jogadores.find(j => j.escudo === clube && j.id !== meuId);
        if (dono) throw new Error(`Esse clube já é de ${dono.nome}.`);
        eu.escudo = clube; toque(s);
      });
    },
    async setPronto(code, pronto) {
      return mutate(d => { const s = pegar(d, code), eu = s.jogadores.find(j => j.id === meuId); if (eu) { eu.pronto = pronto; toque(s); } });
    },
    async setFormacao(code, formacao) {
      return mutate(d => { const s = pegar(d, code), eu = s.jogadores.find(j => j.id === meuId); if (eu) { eu.formacao = formacao; toque(s); } });
    },

    async iniciar(code) {
      return mutate(d => {
        const s = pegar(d, code); exigirAdmin(s);
        if (s.jogadores.length < MIN_TEC) throw new Error(`Precisa de pelo menos ${MIN_TEC} técnicos. Dá pra completar com bots.`);
        const falta = s.jogadores.filter(j => !j.pronto).map(j => j.nome);
        if (falta.length) throw new Error(`Falta confirmar: ${falta.join(', ')}.`);
        s.status = 'em_jogo'; toque(s);
      });
    },
  };
})();
