/* =====================================================================
   TELAS: início, salas abertas, criar sala, lobby e modais
   Usa só o objeto `Salas` (js/salas.js) e a função iniciarPartida()
   (js/app.js).
   ===================================================================== */
(() => {
  const q = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const CORES = ['#1d7a45','#2563eb','#b3261e','#a66b00','#6d28d9','#0e7490','#be185d','#3f6212'];
  const cor = s => CORES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % CORES.length];
  const ini = n => n.replace('Bot ', '').split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const aviso = m => { const t = q('#toast'); t.innerHTML = esc(m); t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600); };

  const st = {
    apelido: localStorage.getItem('mfc_apelido') || '',
    sala: sessionStorage.getItem('mfc_sala') || null,
    tela: 'inicio', jogoIniciado: false,
    criar: { publica: true, max: 8, tempo: 20 },
  };

  /* ---------- navegação ---------- */
  function ir(tela) {
    st.tela = tela;
    document.querySelectorAll('.tela').forEach(t => t.classList.toggle('on', t.id === 'tela-' + tela));
    document.body.classList.toggle('tema-claro', tela !== 'jogo');
    window.scrollTo({ top: 0 });
    renderNav();
    if (tela === 'abertas') renderAbertas();
    if (tela === 'lobby') renderLobby();
    if (tela === 'criar') prepararCriar();
  }
  function renderNav() {
    const n = q('#navInfo');
    if (st.tela === 'jogo' || st.tela === 'lobby') {
      n.innerHTML = `<span class="who">Sala <b>${esc(st.sala || '')}</b></span><button id="navSair">Sair da sala</button>`;
      q('#navSair').onclick = sairDaSala;
    } else {
      n.innerHTML = st.apelido ? `<span class="who">Jogando como <b>${esc(st.apelido)}</b></span>` : '';
    }
  }

  /* ---------- modais ---------- */
  const abrir = id => { q('#' + id).classList.add('on'); const f = q(`#${id} input`); if (f) setTimeout(() => f.focus(), 50); };
  const fechar = id => q('#' + id).classList.remove('on');
  document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('.fechar')) m.classList.remove('on'); });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); });

  /* apelido: pedido antes de criar/entrar */
  let depoisApelido = null;
  function comApelido(fn) {
    if (st.apelido) return fn();
    depoisApelido = fn; q('#apInp').value = ''; q('#apErr').textContent = ''; abrir('modal-apelido');
  }
  function salvarApelido() {
    const v = q('#apInp').value.replace(/[<>]/g, '').trim();
    if (v.length < 2 || v.length > 16) { q('#apErr').textContent = 'Use de 2 a 16 caracteres.'; return; }
    st.apelido = v; localStorage.setItem('mfc_apelido', v);
    fechar('modal-apelido'); renderInicio(); renderNav();
    if (depoisApelido) { const f = depoisApelido; depoisApelido = null; f(); }
  }
  q('#apOk').onclick = salvarApelido;
  q('#apInp').addEventListener('keydown', e => { if (e.key === 'Enter') salvarApelido(); });

  /* ---------- início ---------- */
  async function renderInicio() {
    const pubs = await Salas.publicas();
    q('#cntAbertas').textContent = pubs.length;
    q('#jogando').innerHTML = st.apelido
      ? `Jogando como <b>${esc(st.apelido)}</b><a id="trocarAp">trocar</a>`
      : 'Você escolhe um apelido quando criar ou entrar numa sala.';
    const tr = q('#trocarAp'); if (tr) tr.onclick = () => { st.apelido = ''; comApelido(() => {}); };
  }
  q('#btAbertas').onclick = () => comApelido(() => ir('abertas'));
  function abrirEntrar(code = '') {
    q('#enNome').value = st.apelido; q('#codeInp').value = code; q('#codeErr').textContent = '';
    validarEntrar(); abrir('modal-codigo');
    setTimeout(() => (st.apelido ? q('#codeInp') : q('#enNome')).focus(), 60);
  }
  q('#btCodigo').onclick = () => abrirEntrar();
  q('#btCriar').onclick = () => comApelido(() => ir('criar'));
  q('#btComo').onclick = () => abrir('modal-como');
  document.querySelectorAll('[data-voltar]').forEach(b => b.onclick = () => ir('inicio'));

  /* ---------- entrar ---------- */
  async function entrar(code) {
    try {
      const s = await Salas.entrar(code, st.apelido);
      st.sala = s.code; sessionStorage.setItem('mfc_sala', s.code);
      fechar('modal-codigo'); ir('lobby');
      aviso(Salas.souEspectador(s) ? `O campeonato já começou. Você entrou como espectador.` : `Você entrou na sala ${s.nome}`);
    } catch (e) {
      if (q('#modal-codigo').classList.contains('on')) q('#codeErr').textContent = e.message; else aviso(e.message);
    }
  }
  const nomeOk = () => { const v = q('#enNome').value.replace(/[<>]/g, '').trim(); return v.length >= 2 && v.length <= 16; };
  function validarEntrar() { q('#codeOk').disabled = !(nomeOk() && q('#codeInp').value.length === 6); }
  q('#enNome').addEventListener('input', () => { q('#codeErr').textContent = ''; validarEntrar(); });
  q('#codeInp').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); q('#codeErr').textContent = ''; validarEntrar(); });
  ['#enNome', '#codeInp'].forEach(id => q(id).addEventListener('keydown', e => { if (e.key === 'Enter' && !q('#codeOk').disabled) q('#codeOk').click(); }));
  q('#codeOk').onclick = () => {
    st.apelido = q('#enNome').value.replace(/[<>]/g, '').trim(); localStorage.setItem('mfc_apelido', st.apelido);
    renderNav(); entrar(q('#codeInp').value);
  };

  /* ---------- salas abertas ---------- */
  async function renderAbertas() {
    const pubs = await Salas.publicas(), box = q('#listaSalas');
    if (!pubs.length) {
      box.innerHTML = `<div class="vazio"><div class="e">🏟️</div><h3>Nenhuma sala aberta agora</h3><p>Crie uma sala e chame a galera.</p><button class="lb dark" id="vzCriar">+ Criar sala</button></div>`;
      q('#vzCriar').onclick = () => ir('criar'); return;
    }
    box.innerHTML = pubs.map(s => {
      const adm = s.jogadores.find(j => j.id === s.adminId);
      const cheia = s.jogadores.length >= s.max;
      return `<div class="scard"><h3>${esc(s.nome)}</h3>
        <div class="meta"><span class="tag2 pub">Pública</span><span class="tag2">👑 ${esc(adm ? adm.nome : '—')}</span><span class="tag2">⏱ ${s.tempo}s por lote</span></div>
        <div><div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800;margin-bottom:6px"><span>Técnicos</span><span>${s.jogadores.length}/${s.max}</span></div>
        <div class="vagas"><i style="width:${s.jogadores.length / s.max * 100}%"></i></div></div>
        <button class="lb dark sm" data-entrar="${s.code}" ${cheia ? 'disabled' : ''}>${cheia ? 'Sala cheia' : 'Entrar →'}</button></div>`;
    }).join('');
    box.querySelectorAll('[data-entrar]').forEach(b => b.onclick = () => entrar(b.dataset.entrar));
  }
  q('#btAtualizar').onclick = renderAbertas;
  q('#btCriar2').onclick = () => ir('criar');

  /* ---------- criar sala ---------- */
  function seg(el, val, onPick) {
    el.querySelectorAll('button').forEach(b => {
      b.classList.toggle('act', b.dataset.v === String(val));
      b.onclick = () => onPick(b.dataset.v);
    });
  }
  function prepararCriar() {
    q('#cNome').value = q('#cNome').value || `Sala do ${st.apelido}`;
    const c = st.criar;
    seg(q('#cVis'), c.publica, v => { c.publica = v === 'true'; prepararCriar(); });
    seg(q('#cTempo'), c.tempo, v => { c.tempo = +v; prepararCriar(); });
    q('#cMax').value = c.max; q('#cMaxV').textContent = c.max;
  }
  q('#cMax').oninput = e => { st.criar.max = +e.target.value; q('#cMaxV').textContent = e.target.value; };
  q('#cOk').onclick = async () => {
    const nome = q('#cNome').value.replace(/[<>]/g, '').trim();
    if (nome.length < 3 || nome.length > 30) { aviso('O nome da sala precisa ter de 3 a 30 caracteres.'); return; }
    const s = await Salas.criar({ nome, ...st.criar, apelido: st.apelido });
    st.sala = s.code; sessionStorage.setItem('mfc_sala', s.code);
    q('#cNome').value = '';
    ir('lobby'); aviso(`Sala criada! Código: ${s.code}`);
  };

  /* ---------- lobby ---------- */
  async function renderLobby() {
    const s = await Salas.obter(st.sala);
    if (!s || !(s.jogadores.some(j => j.id === Salas.meuId) || Salas.souEspectador(s))) {
      const exp = s && s.expulsos.includes(Salas.meuId);
      st.sala = null; sessionStorage.removeItem('mfc_sala');
      aviso(exp ? 'Você foi removido da sala pelo admin.' : 'A sala não existe mais.');
      return ir('inicio');
    }
    if (Salas.souEspectador(s)) return renderEspectador(s);
    if (s.status === 'em_jogo') return comecarJogo(s);

    const souAdmin = s.adminId === Salas.meuId;
    q('#lbNome').textContent = s.nome;
    q('#lbSub').innerHTML = `${s.publica ? '<span class="tag2 pub">Pública</span> aparece na lista de salas abertas' : '<span class="tag2 priv">Privada</span> só entra quem tiver o código'}`;
    q('#lbCode').textContent = s.code;
    q('#lbCount').textContent = `${s.jogadores.length}/${s.max}`;

    const tecs = s.jogadores.map(j => {
      const eu = j.id === Salas.meuId, adm = j.id === s.adminId;
      const tags = [adm && '<span class="adm">👑 Admin</span>', eu && 'Você', j.bot && '🤖 Bot'].filter(Boolean).join(' • ') || 'Técnico';
      const acts = souAdmin && !eu
        ? `<div class="acts">${!j.bot ? `<button title="Tornar admin" data-adm="${j.id}">👑</button>` : ''}<button title="Remover" data-exp="${j.id}">✕</button></div>` : '';
      return `<div class="tec${eu ? ' eu' : ''}"><div class="ava" style="background:${j.bot ? '#6b7a70' : cor(j.nome)}">${esc(ini(j.nome))}</div>
        <div><div class="nm">${esc(j.nome)}</div><div class="tg">${tags}</div></div>${acts}</div>`;
    });
    for (let i = s.jogadores.length; i < s.max; i++) tecs.push('<div class="tec vaga">vaga livre</div>');
    q('#lbTecs').innerHTML = tecs.join('');
    q('#lbTecs').querySelectorAll('[data-exp]').forEach(b => b.onclick = () => acao(() => Salas.expulsar(s.code, b.dataset.exp)));
    q('#lbTecs').querySelectorAll('[data-adm]').forEach(b => b.onclick = () => acao(() => Salas.passarAdmin(s.code, b.dataset.adm), 'Coroa passada 👑'));

    const falta = Salas.MIN_TEC - s.jogadores.length;
    if (souAdmin) {
      q('#lbCfg').innerHTML = `
        <div class="campo"><label>Visibilidade</label><div class="seg" id="lVis">
          <button data-v="true">Pública<small>na lista de salas</small></button><button data-v="false">Privada<small>só com código</small></button></div></div>
        <div class="campo"><label>Máximo de técnicos</label><div class="range"><input type="range" id="lMax" min="5" max="20" value="${s.max}"><b id="lMaxV">${s.max}</b></div></div>
        <div class="campo"><label>Tempo por lote</label><div class="seg" id="lTempo">
          <button data-v="10">10 s</button><button data-v="15">15 s</button><button data-v="20">20 s</button></div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="lb sm" id="lBot" ${s.jogadores.length >= s.max ? 'disabled' : ''}>+ Bot</button>
          <button class="lb sm" id="lComp" ${falta <= 0 ? 'disabled' : ''}>Completar com bots</button></div>
        ${falta > 0 ? `<div class="falta">Faltam ${falta} técnico(s) pra começar (mínimo ${Salas.MIN_TEC}).</div>` : ''}
        <button class="lb dark" id="lStart" ${falta > 0 ? 'disabled' : ''} style="justify-content:center">▶ Iniciar partida</button>`;
      seg(q('#lVis'), s.publica, v => acao(() => Salas.configurar(s.code, { publica: v === 'true' })));
      seg(q('#lTempo'), s.tempo, v => acao(() => Salas.configurar(s.code, { tempo: +v })));
      q('#lMax').oninput = e => q('#lMaxV').textContent = e.target.value;
      q('#lMax').onchange = e => acao(() => Salas.configurar(s.code, { max: +e.target.value }));
      q('#lBot').onclick = () => acao(() => Salas.addBot(s.code));
      q('#lComp').onclick = () => acao(() => Salas.completarComBots(s.code));
      q('#lStart').onclick = () => acao(() => Salas.iniciar(s.code));
    } else {
      const adm = s.jogadores.find(j => j.id === s.adminId);
      q('#lbCfg').innerHTML = `
        <div class="cfgro"><span>Admin</span><b>👑 ${esc(adm ? adm.nome : '—')}</b></div>
        <div class="cfgro"><span>Visibilidade</span><b>${s.publica ? 'Pública' : 'Privada'}</b></div>
        <div class="cfgro"><span>Máximo de técnicos</span><b>${s.max}</b></div>
        <div class="cfgro"><span>Tempo por lote</span><b>${s.tempo} s</b></div>
        <div class="aguardando"><i></i>Aguardando o admin iniciar…</div>`;
    }
  }
  function renderEspectador(s) {
    q('#lbNome').textContent = s.nome;
    q('#lbSub').innerHTML = '<span class="tag2">👀 Espectador</span> você está assistindo esta sala';
    q('#lbCode').textContent = s.code;
    q('#lbCount').textContent = `${s.jogadores.length} jogando • ${s.espectadores.length} assistindo`;
    q('#lbTecs').innerHTML = s.jogadores.map(j => `<div class="tec"><div class="ava" style="background:${j.bot ? '#6b7a70' : cor(j.nome)}">${esc(ini(j.nome))}</div>
      <div><div class="nm">${esc(j.nome)}</div><div class="tg">${j.id === s.adminId ? '<span class="adm">👑 Admin</span>' : j.bot ? '🤖 Bot' : 'Técnico'}</div></div></div>`).join('');
    q('#lbCfg').innerHTML = `<div class="espec"><div class="e">👀</div><div><h3>${s.status === 'em_jogo' ? 'Campeonato em andamento' : 'Aguardando o início'}</h3>
      <p>Como espectador, você acompanha a sala, mas não dá lances nem escala time. A transmissão ao vivo das partidas chega junto com o servidor (multiplayer online).</p></div></div>`;
  }
  async function acao(fn, ok) { try { await fn(); if (ok) aviso(ok); } catch (e) { aviso(e.message); renderLobby(); } }
  const copiar = (txt, msg) => (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => aviso(msg), () => aviso(txt));
  q('#lbCopy').onclick = () => copiar(st.sala, 'Código copiado!');
  q('#lbLink').onclick = () => copiar(`${location.origin}${location.pathname}?sala=${st.sala}`, 'Link de convite copiado!');

  async function sairDaSala() {
    if (st.sala) await Salas.sair(st.sala);
    sessionStorage.removeItem('mfc_sala');
    location.href = location.pathname; // volta limpo pro início
  }

  /* ---------- jogo ---------- */
  function comecarJogo(s) {
    if (st.jogoIniciado) return;
    st.jogoIniciado = true;
    ir('jogo');
    iniciarPartida(s);
  }

  /* ---------- tempo real (outras abas / no futuro, o servidor) ---------- */
  Salas.onChange(() => {
    if (st.tela === 'lobby') renderLobby();
    if (st.tela === 'abertas') renderAbertas();
    if (st.tela === 'inicio') renderInicio();
  });

  /* ---------- inicialização ---------- */
  (async () => {
    const conv = new URLSearchParams(location.search).get('sala');
    if (st.sala) {
      const s = await Salas.obter(st.sala);
      if (s && ((s.jogadores.some(j => j.id === Salas.meuId) && s.status === 'aguardando') || Salas.souEspectador(s))) return ir('lobby');
      st.sala = null; sessionStorage.removeItem('mfc_sala');
    }
    ir('inicio'); renderInicio();
    if (conv) abrirEntrar(conv.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
  })();
})();
