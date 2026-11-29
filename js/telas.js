/* =====================================================================
   TELAS: início, salas abertas, monte sua sala, lobby e modais
   Navegação por endereço (hash):
     #/                 início
     #/criar/br         monte sua sala (campeonato br)
     #/salas  #/salas/br  salas públicas (filtro opcional)
     #/sala/CODIGO      lobby
     #/jogo/CODIGO      partida
     #/entrar/CODIGO    abre o modal "Entrar na sala" (link de convite)
   Usa só o objeto `Salas` (js/salas.js), CAMPEONATOS/JOGADORES (js/dados.js)
   e FORM/formsDe/iniciarPartida (js/app.js).
   ===================================================================== */
(() => {
  const q = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const limpa = s => s.replace(/[<>]/g, '').trim();
  const CORES = ['#1d7a45','#2563eb','#b3261e','#a66b00','#6d28d9','#0e7490','#be185d','#3f6212'];
  const cor = s => CORES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % CORES.length];
  const ini = n => n.replace('Bot ', '').split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const aviso = m => { const t = q('#toast'); t.innerHTML = esc(m); t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600); };
  const camp = id => CAMPEONATOS.find(c => c.id === id) || CAMPEONATOS[0];
  const FORMATOS = { corridos: 'Pontos corridos', mata: 'Mata-mata', ambos: 'Pontos corridos + mata-mata' };
  const rodadas = (f, n) => f === 'corridos' ? n - 1 : f === 'mata' ? Math.ceil(Math.log2(n)) : (n - 1) + 2;
  const APELIDOS_FORM = { '3-1': 'Retranca', '1-3': 'Tudo ou nada', '2-2': 'Equilibrado', '4-3-3': 'Ofensivo', '3-5-2': 'Meio forte', '4-4-2': 'Clássico' };

  const st = {
    apelido: localStorage.getItem('mfc_apelido') || '',
    sala: sessionStorage.getItem('mfc_sala') || null,
    tela: 'inicio', jogoIniciado: false,
  };
  const setApelido = v => { st.apelido = v; localStorage.setItem('mfc_apelido', v); };
  const setSala = c => { st.sala = c; c ? sessionStorage.setItem('mfc_sala', c) : sessionStorage.removeItem('mfc_sala'); };

  /* ================= ROTEADOR ================= */
  const go = h => { if (location.hash === h) rota(); else location.hash = h; };
  function mostrar(tela) {
    st.tela = tela;
    document.querySelectorAll('.tela').forEach(t => t.classList.toggle('on', t.id === 'tela-' + tela));
    document.body.classList.toggle('tema-claro', tela !== 'jogo');
    q('#mBarra').classList.toggle('on', tela === 'criar');
    window.scrollTo({ top: 0 });
    renderNav();
  }
  async function rota() {
    const [, r, arg] = (location.hash || '#/').split('/');
    if (st.jogoIniciado && r !== 'jogo') { location.hash = '#/jogo/' + st.sala; return; }  // partida em andamento
    if (r === 'criar') {
      if (!camp(arg).disponivel) return go('#/');
      mostrar('criar'); return montarCriar(arg || 'br');
    }
    if (r === 'salas') { mostrar('abertas'); st.filtro = arg || null; return renderAbertas(); }
    if (r === 'sala' && arg) { setSala(arg); mostrar('lobby'); return renderLobby(); }
    if (r === 'jogo') return st.jogoIniciado ? mostrar('jogo') : go(st.sala ? '#/sala/' + st.sala : '#/');
    if (r === 'entrar') { mostrar('inicio'); renderInicio(); return abrirEntrar((arg || '').toUpperCase().slice(0, 6)); }
    mostrar('inicio'); renderInicio();
  }
  window.addEventListener('hashchange', rota);

  function renderNav(sala) {
    const n = q('#navInfo');
    document.body.classList.toggle('com-fases', st.tela === 'jogo' || st.tela === 'lobby');
    if (st.tela === 'jogo' || st.tela === 'lobby') {
      n.innerHTML = `${sala ? `<span class="camp-badge">${esc(camp(sala.campeonato).nome)}</span>` : ''}<span>Sala <b>${esc(st.sala || '')}</b></span><button id="navSair">Sair</button>`;
      q('#navSair').onclick = sairDaSala;
      marcarFase(st.tela === 'lobby' ? 'saguao' : st.fase || 'leilao');
    } else n.innerHTML = st.apelido ? `<span>Jogando como <b>${esc(st.apelido)}</b></span>` : '';
  }
  /* barra de etapas: no saguão só marca; na partida rola até a seção */
  const ORDEM = ['saguao', 'leilao', 'campinho', 'ataque', 'campeonato'];
  function marcarFase(f) {
    st.fase = f;
    q('#fases').querySelectorAll('button').forEach(b => {
      const i = ORDEM.indexOf(b.dataset.f), atual = ORDEM.indexOf(f);
      b.classList.toggle('act', b.dataset.f === f);
      b.classList.toggle('feito', i < atual);
      if (b.dataset.f !== 'campeonato') b.disabled = st.tela === 'lobby' ? b.dataset.f !== 'saguao' : b.dataset.f === 'saguao' || (b.dataset.f === 'ataque' && document.getElementById('ataque').style.display === 'none');
    });
  }
  q('#fases').querySelectorAll('button').forEach(b => b.onclick = () => {
    const el = document.getElementById(b.dataset.f);
    if (st.tela === 'jogo' && el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  const obsFase = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && st.tela === 'jogo') marcarFase(e.target.id); }), { rootMargin: '-45% 0px -50% 0px' });
  ['leilao', 'campinho', 'ataque'].forEach(id => obsFase.observe(document.getElementById(id)));


  /* ================= MODAIS ================= */
  const abrir = id => q('#' + id).classList.add('on');
  const fechar = id => q('#' + id).classList.remove('on');
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m || e.target.closest('.fechar')) m.classList.remove('on'); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')); });

  let depoisApelido = null;
  function comApelido(fn) {
    if (st.apelido) return fn();
    depoisApelido = fn; q('#apInp').value = ''; q('#apErr').textContent = ''; abrir('modal-apelido');
    setTimeout(() => q('#apInp').focus(), 60);
  }
  function salvarApelido() {
    const v = limpa(q('#apInp').value);
    if (v.length < 2 || v.length > 16) { q('#apErr').textContent = 'Use de 2 a 16 caracteres.'; return; }
    setApelido(v); fechar('modal-apelido'); renderInicio(); renderNav();
    if (depoisApelido) { const f = depoisApelido; depoisApelido = null; f(); }
  }
  q('#apOk').onclick = salvarApelido;
  q('#apInp').addEventListener('keydown', e => { if (e.key === 'Enter') salvarApelido(); });

  /* modal "Entrar na sala." (nome + código) */
  function abrirEntrar(code = '') {
    q('#enNome').value = st.apelido; q('#codeInp').value = code; q('#codeErr').textContent = '';
    validarEntrar(); abrir('modal-codigo');
    setTimeout(() => (st.apelido ? q('#codeInp') : q('#enNome')).focus(), 60);
  }
  const nomeOk = () => { const v = limpa(q('#enNome').value); return v.length >= 2 && v.length <= 16; };
  function validarEntrar() { q('#codeOk').disabled = !(nomeOk() && q('#codeInp').value.length === 6); }
  q('#enNome').addEventListener('input', () => { q('#codeErr').textContent = ''; validarEntrar(); });
  q('#codeInp').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); q('#codeErr').textContent = ''; validarEntrar(); });
  ['#enNome', '#codeInp'].forEach(id => q(id).addEventListener('keydown', e => { if (e.key === 'Enter' && !q('#codeOk').disabled) q('#codeOk').click(); }));
  q('#codeOk').onclick = () => { setApelido(limpa(q('#enNome').value)); renderNav(); entrar(q('#codeInp').value); };

  async function entrar(code) {
    try {
      const s = await Salas.entrar(code, st.apelido);
      fechar('modal-codigo'); go('#/sala/' + s.code);
      aviso(Salas.souEspectador(s) ? 'O campeonato já começou. Você entrou como espectador.' : `Você entrou na sala ${s.nome}`);
    } catch (e) {
      if (q('#modal-codigo').classList.contains('on')) q('#codeErr').textContent = e.message; else aviso(e.message);
    }
  }

  /* ================= INÍCIO ================= */
  async function renderInicio() {
    const pubs = await Salas.publicas();
    q('#cntAbertas').textContent = pubs.length;
    q('#jogando').innerHTML = st.apelido
      ? `Você está jogando como <b>${esc(st.apelido)}</b>.<a id="trocarAp">Trocar nome</a>`
      : '';
    const tr = q('#trocarAp'); if (tr) tr.onclick = () => { st.apelido = ''; comApelido(() => {}); };

    const CORES_CAMP = { br: 'var(--grass)', eu: 'var(--blue)', sel: '#B4232A', len: 'var(--yellow)' };
    const ativos = CAMPEONATOS.filter(c => c.disponivel), breve = CAMPEONATOS.filter(c => !c.disponivel);
    const destaque = ativos.map(c => {
      const n = pubs.filter(s => s.campeonato === c.id).length;
      const avs = JOGADORES.slice(0, 5).map(j => `<span style="background:${j.cor}">${j.foto ? `<img src="${j.foto}" alt="">` : esc(ini(j.nome))}</span>`).join('');
      return `<article class="camp-destaque"><h3>${esc(c.nome)}</h3><p>${esc(c.desc)}</p>
        <div class="stack"><div class="avs">${avs}</div><small>${esc(JOGADORES[0].nome)} e mais ${c.base - 1} jogadores</small></div>
        <div class="camp-bts"><button class="bt amarelo" data-criar="${c.id}">Criar sala</button>
          <button class="bt vazado" data-salas="${c.id}">Salas públicas${n ? ` <span class="pill">${n}</span>` : ''}</button>
          <button class="bt-link" data-treinar="${c.id}">Treinar contra bots</button></div></article>`;
    }).join('');
    const lista = `<aside class="em-breve"><h3>Chegando depois</h3><p>Campeonatos que ainda estão com o elenco em montagem.</p><ul>${
      breve.map(c => `<li><i style="background:${CORES_CAMP[c.id] || 'var(--ink3)'}"></i><div><b>${esc(c.nome)}</b><span>${esc(c.desc)}</span></div></li>`).join('')}</ul></aside>`;
    q('#camps').innerHTML = destaque + lista;
    q('#camps').querySelectorAll('[data-criar]').forEach(b => b.onclick = () => go('#/criar/' + b.dataset.criar));
    q('#camps').querySelectorAll('[data-salas]').forEach(b => b.onclick = () => go('#/salas/' + b.dataset.salas));
    q('#camps').querySelectorAll('[data-treinar]').forEach(b => b.onclick = () => comApelido(() => treinar(b.dataset.treinar)));
  }
  q('#btCriar').onclick = () => q('#crie').scrollIntoView({ behavior: 'smooth' });
  q('#btAbertas').onclick = () => go('#/salas');
  q('#btCodigo').onclick = () => abrirEntrar();
  q('#btComo').onclick = () => abrir('modal-como');
  document.querySelectorAll('[data-voltar]').forEach(b => b.onclick = () => go('#/'));

  async function treinar(campId) {   // sala privada, cheia de bots, pronta pra iniciar
    const s = await Salas.criar({ ...padrao(campId), nome: `Treino de ${st.apelido}`, apelido: st.apelido, publica: false, max: 5, bots: 4 });
    go('#/sala/' + s.code); aviso('Sala de treino pronta. É só iniciar!');
  }

  /* ================= SALAS ABERTAS ================= */
  async function renderAbertas() {
    const pubs = await Salas.publicas(st.filtro), box = q('#listaSalas');
    q('#tela-abertas h1').textContent = st.filtro ? `Salas abertas do ${camp(st.filtro).nome}` : 'Salas abertas';
    if (!pubs.length) {
      box.innerHTML = `<div class="vazio"><h3>Nenhuma sala aberta agora</h3><p>Crie uma sala pública e mande o código pra galera. Ela aparece aqui pra quem quiser entrar.</p><button class="bt azul" id="vzCriar">Criar sala</button></div>`;
      q('#vzCriar').onclick = () => go('#/criar/' + (st.filtro || 'br')); return;
    }
    box.innerHTML = pubs.map(s => {
      const adm = s.jogadores.find(j => j.id === s.adminId), cheia = s.jogadores.length >= s.max;
      return `<div class="sala-l"><div><h3>${esc(s.nome)}</h3><div class="meta">Admin: ${esc(adm ? adm.nome : '—')}</div></div>
        <div class="meta">${esc(camp(s.campeonato).nome)}, ${s.timeSize || 11} em campo, ${s.tempo} s por lote</div>
        <div class="vg">${s.jogadores.length} de ${s.max} técnicos<div class="barra-v"><i style="width:${s.jogadores.length / s.max * 100}%"></i></div></div>
        <button class="bt ${cheia ? '' : 'azul'} peq" data-entrar="${s.code}" ${cheia ? 'disabled' : ''}>${cheia ? 'Sala cheia' : 'Entrar'}</button></div>`;
    }).join('');
    box.querySelectorAll('[data-entrar]').forEach(b => b.onclick = () => comApelido(() => entrar(b.dataset.entrar)));
  }
  q('#btAtualizar').onclick = renderAbertas;
  q('#btCriar2').onclick = () => go('#/criar/' + (st.filtro || 'br'));

  /* ================= MONTE SUA SALA ================= */
  const padrao = campId => ({ campeonato: campId, timeSize: 11, formato: 'ambos', max: 8, poolPorTec: 12, bots: 0,
    publica: true, overallVisivel: true, formacao: '4-3-3', tempo: 20, janelas: 1 });
  let M = null;

  const svgTime = n => {   // diagrama de bolinhas: 5 ou 11 em campo
    const pts = (n === 5 ? [[14,50],[40,30],[40,70],[66,50],[88,50]] : [[8,50],[28,14],[28,38],[28,62],[28,86],[52,20],[52,50],[52,80],[76,22],[86,50],[76,78]])
      .map(([x, y]) => `<circle cx="${x * 1.6}" cy="${4 + y * .52}" r="5" fill="currentColor"/>`).join('');
    return `<svg class="ic" width="160" height="60" viewBox="0 0 160 60"><rect x="1" y="1" width="158" height="58" rx="8" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="2"/><line x1="80" y1="1" x2="80" y2="59" stroke="currentColor" stroke-opacity=".35" stroke-width="2"/>${pts}</svg>`;
  };
  const svgFormato = f => {
    const bars = `<rect x="0" y="4" width="70" height="7" rx="3.5" fill="currentColor"/><rect x="0" y="16" width="56" height="7" rx="3.5" fill="currentColor" opacity=".8"/><rect x="0" y="28" width="42" height="7" rx="3.5" fill="currentColor" opacity=".6"/><rect x="0" y="40" width="28" height="7" rx="3.5" fill="currentColor" opacity=".4"/>`;
    const chave = x => `<g transform="translate(${x},0)" fill="none" stroke="currentColor" stroke-width="3"><path d="M0 6h18v14H0M18 13h14M0 32h18v14H0M18 39h14M32 13v26M32 26h14"/><circle cx="52" cy="26" r="6" fill="currentColor"/></g>`;
    return `<svg class="ic" width="130" height="52" viewBox="0 0 130 52">${f === 'corridos' ? bars : f === 'mata' ? chave(0) : bars + chave(72)}</svg>`;
  };

  function montarCriar(campId) {
    M = { ...padrao(campId), ...(M ? { ...M, campeonato: campId } : {}) };
    q('#mNome').value = st.apelido;
    q('#mSala').placeholder = st.apelido ? `Sala do ${st.apelido}` : 'ex.: Resenha da turma';
    renderCriar();
  }
  function stepper(el, val, min, max, onSet) {
    el.innerHTML = `<button data-d="-1" ${val <= min ? 'disabled' : ''}>−</button><span class="v">${val}</span><button data-d="1" ${val >= max ? 'disabled' : ''}>+</button><input type="range" min="${min}" max="${max}" value="${val}">`;
    el.querySelectorAll('button').forEach(b => b.onclick = () => onSet(Math.min(max, Math.max(min, val + +b.dataset.d))));
    el.querySelector('input').oninput = e => onSet(+e.target.value);
  }
  function toggle(el, opts, val, onSet) {
    el.innerHTML = opts.map(([v, t, s]) => `<button data-v="${v}" class="${String(v) === String(val) ? 'act' : ''}">${t}${s ? `<small>${s}</small>` : ''}</button>`).join('');
    el.querySelectorAll('button').forEach(b => b.onclick = () => onSet(b.dataset.v));
  }
  function renderCriar() {
    const set = patch => { Object.assign(M, patch); renderCriar(); };
    const n = M.max, lotes = n * M.poolPorTec;

    const COR = { br: 'var(--grass)', eu: 'var(--blue)', sel: '#B4232A', len: 'var(--yellow)' };
    q('#mCamp').innerHTML = CAMPEONATOS.map(c => `<button class="campsel${c.id === M.campeonato ? ' act' : ''}" data-c="${c.id}" ${c.disponivel ? '' : 'disabled'}>
      <i style="background:${COR[c.id]}"></i>${esc(c.nome)}${c.disponivel ? '' : ' <small>(em breve)</small>'}</button>`).join('');
    q('#mCamp').querySelectorAll('[data-c]').forEach(b => b.onclick = () => go('#/criar/' + b.dataset.c));

    q('#mSize').innerHTML = [[5, '5 em campo', 'Um goleiro e quatro na linha. Leilão rápido, jogo direto.'], [11, '11 em campo', 'Um goleiro e dez na linha. Time completo, leilão mais longo.']]
      .map(([v, t, d]) => { const pp = M.timeSize === v ? M.poolPorTec : (v === 5 ? 7 : 12);
        return `<button class="opt${M.timeSize === v ? ' act' : ''}" data-v="${v}">${svgTime(v)}<b>${t}</b><span>${d}</span><small>${n * pp} lotes com ${n} técnicos</small></button>`; }).join('');
    q('#mSize').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const v = +b.dataset.v; if (v !== M.timeSize) set({ timeSize: v, poolPorTec: v === 5 ? 7 : 12, formacao: formsDe(v)[0] }); });

    q('#mFormato').innerHTML = [['corridos', 'Todo mundo enfrenta todo mundo. Quem somar mais pontos leva a taça.'], ['mata', 'Perdeu, está fora. Empatou, prorrogação com gol de ouro.'], ['ambos', 'Primeiro a tabela, depois os 4 melhores decidem no mata-mata.']]
      .map(([v, d]) => `<button class="opt${M.formato === v ? ' act' : ''}" data-v="${v}">${svgFormato(v)}<b>${FORMATOS[v]}</b><span>${d}</span><small>${rodadas(v, n)} rodadas com ${n} técnicos</small></button>`).join('');
    q('#mFormato').querySelectorAll('[data-v]').forEach(b => b.onclick = () => set({ formato: b.dataset.v }));

    stepper(q('#mTec'), n, Salas.MIN_TEC, Salas.MAX_TEC, v => set({ max: v, bots: Math.min(M.bots, v - 1) }));
    q('#mTecH').textContent = `De ${Salas.MIN_TEC} a ${Salas.MAX_TEC}. A sala não precisa encher: no lobby dá pra completar com bots.`;

    const pMin = M.timeSize, pMax = M.timeSize + 9, ideal = M.timeSize === 5 ? 7 : 12;
    stepper(q('#mPool'), M.poolPorTec, pMin, pMax, v => set({ poolPorTec: v }));
    q('#mPoolH').innerHTML = `Dá <b>${lotes} lotes</b> no leilão. ${ideal} por técnico é o equilíbrio. Com ${pMin}, o leilão é curto e o time fecha na raça. Com ${pMax}, sobra jogador.`;

    stepper(q('#mBots'), M.bots, 0, n - 1, v => set({ bots: v }));
    q('#mBotsH').textContent = M.bots ? `${M.bots} bot(s) entram junto com você. Ainda sobram ${n - 1 - M.bots} vaga(s) pra gente de verdade.` : 'Só gente de verdade.';

    toggle(q('#mVis'), [[true, 'Pública', 'Aparece na lista de salas'], [false, 'Privada', 'Só entra quem tiver o código']], M.publica, v => set({ publica: v === 'true' }));
    toggle(q('#mOvr'), [[true, 'À mostra', 'Todo mundo vê a nota de cada jogador'], [false, 'Escondido', 'Leilão no olho: as notas só aparecem no fim']], M.overallVisivel, v => set({ overallVisivel: v === 'true' }));

    const fs = formsDe(M.timeSize);
    if (!fs.includes(M.formacao)) M.formacao = fs[0];
    q('#mForm').innerHTML = fs.map(f => `<button data-f="${f}" class="${f === M.formacao ? 'act' : ''}">${f}${APELIDOS_FORM[f] ? `<small>${APELIDOS_FORM[f]}</small>` : ''}</button>`).join('');
    q('#mForm').querySelectorAll('[data-f]').forEach(b => b.onclick = () => set({ formacao: b.dataset.f }));
    const pitch = q('#mPitch');
    if (!pitch.querySelector('svg')) pitch.innerHTML = `<svg viewBox="0 0 60 80" preserveAspectRatio="none" fill="none" stroke="rgba(255,255,255,.45)" stroke-width=".5"><rect x="2" y="2" width="56" height="76"/><line x1="2" y1="40" x2="58" y2="40"/><circle cx="30" cy="40" r="7"/><rect x="16" y="66" width="28" height="12"/><rect x="16" y="2" width="28" height="12"/></svg><span class="cnt5"></span>`;
    pitch.querySelectorAll('.d').forEach(d => d.remove());
    FORM[M.formacao].forEach(([pos, x, y]) => pitch.insertAdjacentHTML('beforeend', `<div class="d" style="left:${x}%;top:${y}%"><i>+</i><b>${pos}</b></div>`));
    pitch.querySelector('.cnt5').textContent = `0/${M.timeSize}`;

    toggle(q('#mJan'), [[0, 'Desligado', 'Só leilão e campeonato'], [1, '1 janela', 'Depois do leilão'], [2, '2 janelas', 'Depois do leilão e no meio do campeonato']], M.janelas, v => set({ janelas: +v }));
    toggle(q('#mTempo'), [[10, '10 s', 'Rápido'], [15, '15 s', 'Normal'], [20, '20 s', 'Com calma']], M.tempo, v => set({ tempo: +v }));

    q('#mRes').innerHTML = `<b>${esc(camp(M.campeonato).nome)}, ${M.timeSize} em campo</b><br>${FORMATOS[M.formato]}, ${n} técnicos, ${lotes} lotes, sala ${M.publica ? 'pública' : 'privada'}${M.janelas ? `, ${M.janelas} janela${M.janelas > 1 ? 's' : ''} de ataque` : ', sem ataque'}`;
  }
  q('#mOk').onclick = async () => {
    const nome = limpa(q('#mNome').value);
    if (nome.length < 2 || nome.length > 16) { aviso('Seu nome de técnico precisa ter de 2 a 16 caracteres.'); q('#mNome').focus(); return; }
    setApelido(nome);
    const sala = limpa(q('#mSala').value) || `Sala do ${nome}`;
    if (sala.length < 3) { aviso('O nome da sala precisa ter pelo menos 3 caracteres.'); return; }
    const s = await Salas.criar({ ...M, nome: sala, apelido: nome });
    q('#mSala').value = '';
    go('#/sala/' + s.code); aviso(`Sala criada! Código: ${s.code}`);
  };

  /* ================= SALA (SAGUÃO) ================= */
  const clube = id => CLUBES.find(c => c.id === id);
  const claro = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150; };
  const distintivo = (id, extra = '') => {
    const c = clube(id);
    if (!c) return `<span class="distintivo" style="background:#3E6B4E" ${extra}>?</span>`;
    return `<span class="distintivo" style="background:linear-gradient(135deg,${c.c1} 0 58%,${c.c2} 58%);color:${claro(c.c1) ? '#111' : '#fff'}" ${extra}>${c.sigla}</span>`;
  };
  const COROA = '<svg class="coroa" viewBox="0 0 15 12" aria-label="admin"><path d="M1 10.5 0 2l4 3.5L7.5 0 11 5.5 15 2l-1 8.5z" fill="#F2C230"/></svg>';
  let mostrarCodigo = false;

  async function renderLobby() {
    const s = await Salas.obter(st.sala);
    if (!s || !(s.jogadores.some(j => j.id === Salas.meuId) || Salas.souEspectador(s))) {
      const exp = s && s.expulsos.includes(Salas.meuId);
      setSala(null); aviso(exp ? 'Você foi removido da sala pelo admin.' : s ? 'Entre com seu nome pra participar.' : 'Essa sala não existe mais.');
      return go(s && !exp ? '#/entrar/' + s.code : '#/');
    }
    renderNav(s);
    const W = q('.sala-w'), esp = Salas.souEspectador(s);
    W.classList.toggle('espectador', esp);
    if (!esp && s.status === 'em_jogo') return comecarJogo(s);

    const eu = s.jogadores.find(j => j.id === Salas.meuId), souAdmin = s.adminId === Salas.meuId;
    const adm = s.jogadores.find(j => j.id === s.adminId);
    q('.sala-topo h1').textContent = esp ? 'Você está assistindo.' : 'Prepare o seu time.';
    q('.sala-topo p').textContent = esp
      ? (s.status === 'em_jogo' ? 'O campeonato já começou. Como espectador, você acompanha a sala, mas não dá lance nem escala time.' : 'Você entrou como espectador. Quando a partida começar, você acompanha por aqui.')
      : 'Mande o convite pra galera e escolha o clube e a formação enquanto eles chegam.';
    q('#lbCount').textContent = `${s.jogadores.length}/${s.max}`;
    q('#lbCode').textContent = mostrarCodigo ? s.code : '••••••';
    q('#lbEye').setAttribute('aria-label', mostrarCodigo ? 'Esconder código' : 'Mostrar código');

    /* técnicos */
    const cards = s.jogadores.map(j => {
      const c = clube(j.escudo), ehEu = j.id === Salas.meuId, ehAdm = j.id === s.adminId;
      const acts = souAdmin && !ehEu && !esp ? `<div class="acts">${!j.bot ? `<button data-adm="${j.id}" title="Tornar admin" aria-label="Tornar ${esc(j.nome)} admin"><svg viewBox="0 0 15 12" width="14" height="12"><path d="M1 10.5 0 2l4 3.5L7.5 0 11 5.5 15 2l-1 8.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button>` : ''}<button class="x" data-exp="${j.id}" title="Remover" aria-label="Remover ${esc(j.nome)}">×</button></div>` : '';
      return `<div class="tec-c${ehEu ? ' eu' : ''}">${distintivo(j.escudo)}
        <div class="info"><div class="nm">${esc(j.nome)}${ehAdm ? COROA : ''}${ehEu ? '<small>VOCÊ</small>' : ''}</div><div class="clube">${c ? esc(c.nome) : 'sem clube'}${j.bot ? ', bot' : ''}</div></div>
        <span class="st ${j.pronto ? 'ok' : 'esp'}">${j.pronto ? 'Pronto' : 'Aguardando'}</span>${acts}</div>`;
    });
    if (souAdmin && s.jogadores.length < s.max) cards.push('<button class="tec-c add" id="lAddBot">+ Adicionar bot</button>');
    for (let i = cards.length; i < s.max; i++) cards.push('<div class="tec-c vaga">Vaga livre</div>');
    q('#lbTecs').innerHTML = cards.join('');
    q('#lbCount2').textContent = `${s.jogadores.length}/${s.max}`;
    q('#lbTecs').querySelectorAll('[data-exp]').forEach(b => b.onclick = () => acao(() => Salas.expulsar(s.code, b.dataset.exp)));
    q('#lbTecs').querySelectorAll('[data-adm]').forEach(b => b.onclick = () => acao(() => Salas.passarAdmin(s.code, b.dataset.adm), 'Pronto, agora ele é o admin.'));
    const ab = q('#lAddBot'); if (ab) ab.onclick = () => acao(() => Salas.addBot(s.code));
    if (esp) return;

    /* escudos */
    q('#lbEscudos').innerHTML = CLUBES.map(c => {
      const dono = s.jogadores.find(j => j.escudo === c.id), meu = dono && dono.id === Salas.meuId;
      return `<button class="esc${meu ? ' meu' : ''}" data-c="${c.id}" ${dono && !meu ? `disabled title="Já é de ${esc(dono.nome)}"` : ''} aria-pressed="${meu}">${distintivo(c.id)}<span>${esc(c.nome)}</span></button>`;
    }).join('');
    q('#lbEscudos').querySelectorAll('[data-c]').forEach(b => b.onclick = () => acao(() => Salas.escolherEscudo(s.code, b.dataset.c)));

    /* formação */
    const tam = s.timeSize || 11, fs = formsDe(tam);
    const f = FORM[eu.formacao] && FORM[eu.formacao].length === tam ? eu.formacao : fs[0];
    q('#lbEu').innerHTML = `${distintivo(eu.escudo)}<span>${esc(eu.nome)}</span><small>VOCÊ</small><span class="saldo"><i></i>R$ 100</span>`;
    const campo = q('#lbPitch');
    if (!campo.querySelector('svg')) campo.innerHTML = `<svg viewBox="0 0 47 52" preserveAspectRatio="none" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".25"><rect x="1.2" y="1.2" width="44.6" height="49.6"/><line x1="1.2" y1="26" x2="45.8" y2="26"/><circle cx="23.5" cy="26" r="4.5"/><rect x="15.5" y="1.2" width="16" height="7"/><rect x="15.5" y="43.8" width="16" height="7"/></svg><span class="cnt"></span>`;
    const atuais = [...campo.querySelectorAll('.slot')];
    FORM[f].forEach(([pos, x, y], i) => {
      let el = atuais[i];
      if (!el) { el = document.createElement('div'); el.className = 'slot'; el.innerHTML = '<i>+</i><b></b>'; campo.appendChild(el); }
      el.style.left = x + '%'; el.style.top = y + '%'; el.querySelector('b').textContent = rotulo(pos, x, y);
    });
    atuais.slice(FORM[f].length).forEach(el => el.remove());
    campo.querySelector('.cnt').textContent = `0/${tam}`;
    q('#lbForms').innerHTML = fs.map(k => `<button class="${k === f ? 'act' : ''}" data-f="${k}">${formNome(k)}${FORM_APELIDO[k] ? `<small>${FORM_APELIDO[k]}</small>` : ''}</button>`).join('');
    q('#lbForms').querySelectorAll('[data-f]').forEach(b => b.onclick = () => acao(() => Salas.setFormacao(s.code, b.dataset.f)));

    /* cartão da nota: pronto e começar */
    const lotes = Salas.lotes(s);
    q('#lbNotaTxt').textContent = `Dê lances nos jogadores e monte um time de ${tam === 5 ? 'cinco: um goleiro e quatro na linha' : 'onze: um goleiro e dez na linha'}. Gaste bem: dinheiro parado não vira Ficha.`;
    q('#lbChips').innerHTML = [`${tam} em campo`, `${lotes} lotes`, `${s.tempo} segundos por lote`, FORMATOS[s.formato] || '', s.janelas ? `${s.janelas} janela${s.janelas > 1 ? 's' : ''} de mercado` : 'sem mercado', s.overallVisivel === false ? 'overall escondido' : '']
      .filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('');
    const prontos = s.jogadores.filter(j => j.pronto).length, faltam = s.jogadores.filter(j => !j.pronto);
    const poucos = Salas.MIN_TEC - s.jogadores.length;
    q('#lbProntos').textContent = `${prontos} de ${s.jogadores.length} prontos`;
    const bp = q('#lbPronto');
    bp.textContent = eu.pronto ? 'Pronto. Toque pra desfazer' : 'Estou pronto';
    bp.classList.toggle('feito', eu.pronto);
    bp.onclick = () => acao(() => Salas.setPronto(s.code, !eu.pronto));
    const bs = q('#lbStart');
    bs.style.display = souAdmin ? '' : 'none';
    bs.disabled = !!faltam.length || poucos > 0;
    bs.onclick = () => acao(() => Salas.iniciar(s.code));
    q('#lbFalta').textContent = poucos > 0 ? `Faltam ${poucos} técnico${poucos > 1 ? 's' : ''} pra chegar no mínimo de ${Salas.MIN_TEC}. Dá pra completar com bots.`
      : faltam.length ? `Falta confirmar: ${faltam.map(j => j.nome).join(', ')}.`
      : souAdmin ? 'Todo mundo pronto. Pode começar.' : `Todo mundo pronto. Esperando ${adm ? adm.nome : 'o admin'} começar o leilão.`;

    /* sala e clube (só o admin altera) */
    const dis = souAdmin ? '' : 'disabled';
    q('#lbCfg').innerHTML = `
      <div class="campo"><span>Formato do campeonato</span><div class="lista-fmt" id="cFmt">${[['corridos', 'Todo mundo enfrenta todo mundo. Quem somar mais pontos leva a taça.'], ['mata', 'Perdeu, está fora. Empatou, prorrogação com gol de ouro.'], ['ambos', 'Primeiro a tabela, depois os 4 melhores no mata-mata.']]
        .map(([v, d]) => `<button data-v="${v}" class="${s.formato === v ? 'act' : ''}" ${dis}><b>${FORMATOS[v]}</b><small>${d}</small></button>`).join('')}</div></div>
      <div style="display:flex;flex-direction:column;gap:20px">
        <div class="campo"><span>Tamanho do time</span><div class="seg" id="cTam"><button data-v="5" ${dis}>5 em campo</button><button data-v="11" ${dis}>11 em campo</button></div></div>
        <div class="campo"><span>Quem pode entrar</span><div class="seg" id="cVis"><button data-v="true" ${dis}>Pública</button><button data-v="false" ${dis}>Privada</button></div></div>
        <div class="campo"><span>Tempo por lote</span><div class="seg seg3" id="cTempo"><button data-v="10" ${dis}>10 s</button><button data-v="15" ${dis}>15 s</button><button data-v="20" ${dis}>20 s</button></div></div>
        <div class="campo"><span>Máximo de técnicos</span><div class="range"><input type="range" id="cMax" min="5" max="20" value="${s.max}" ${dis} aria-label="Máximo de técnicos"><b id="cMaxV">${s.max}</b></div></div>
        ${souAdmin ? `<div class="acoes-bot"><button class="bt peq" id="cComp" ${poucos <= 0 ? 'disabled' : ''}>Completar com bots</button></div>` : `<p class="hint">Só ${esc(adm ? adm.nome : 'o admin')} pode mudar essas opções.</p>`}
      </div>`;
    const marca = (id, val) => q(id).querySelectorAll('button').forEach(b => b.classList.toggle('act', b.dataset.v === String(val)));
    marca('#cFmt', s.formato); marca('#cTam', tam); marca('#cVis', s.publica); marca('#cTempo', s.tempo);
    if (souAdmin) {
      q('#cFmt').querySelectorAll('button').forEach(b => b.onclick = () => acao(() => Salas.configurar(s.code, { formato: b.dataset.v })));
      q('#cTam').querySelectorAll('button').forEach(b => b.onclick = () => { const v = +b.dataset.v; if (v !== tam) acao(() => Salas.configurar(s.code, { timeSize: v, poolPorTec: v === 5 ? 7 : 12, formacao: formsDe(v)[0] }), 'Tamanho mudou: todo mundo precisa confirmar de novo.'); });
      q('#cVis').querySelectorAll('button').forEach(b => b.onclick = () => acao(() => Salas.configurar(s.code, { publica: b.dataset.v === 'true' })));
      q('#cTempo').querySelectorAll('button').forEach(b => b.onclick = () => acao(() => Salas.configurar(s.code, { tempo: +b.dataset.v })));
      q('#cMax').oninput = e => q('#cMaxV').textContent = e.target.value;
      q('#cMax').onchange = e => acao(() => Salas.configurar(s.code, { max: +e.target.value }));
      q('#cComp').onclick = () => acao(() => Salas.completarComBots(s.code));
    }
  }
  async function acao(fn, ok) { try { await fn(); if (ok) aviso(ok); } catch (e) { aviso(e.message); renderLobby(); } }
  const copiar = (txt, msg) => (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => aviso(msg), () => aviso(txt));
  const convite = () => `${location.origin}${location.pathname}#/entrar/${st.sala}`;
  q('#lbEye').onclick = () => { mostrarCodigo = !mostrarCodigo; renderLobby(); };
  q('#lbCopy').onclick = () => copiar(st.sala, 'Código copiado.');
  q('#lbLink').onclick = () => copiar(convite(), 'Convite copiado. É só colar no grupo.');
  q('#lbShare').onclick = () => navigator.share
    ? navigator.share({ title: 'Bora pro leilão', text: `Entra na minha sala. Código: ${st.sala}`, url: convite() }).catch(() => {})
    : copiar(convite(), 'Convite copiado. É só colar no grupo.');

  async function sairDaSala() {
    if (st.sala) await Salas.sair(st.sala);
    setSala(null); st.jogoIniciado = false;
    location.href = location.pathname;   // volta limpo pro início
  }

  /* ================= JOGO ================= */
  function comecarJogo(s) {
    if (st.jogoIniciado) return;
    st.jogoIniciado = true;
    location.hash = '#/jogo/' + s.code;
    mostrar('jogo');
    iniciarPartida(s);
  }

  /* ================= TEMPO REAL ================= */
  Salas.onChange(() => {
    if (st.tela === 'lobby') renderLobby();
    if (st.tela === 'abertas') renderAbertas();
    if (st.tela === 'inicio') renderInicio();
  });

  /* ================= INÍCIO DO APP ================= */
  const conv = new URLSearchParams(location.search).get('sala');   // links antigos ?sala=
  if (conv) history.replaceState(null, '', location.pathname + '#/entrar/' + conv);
  rota();
})();
