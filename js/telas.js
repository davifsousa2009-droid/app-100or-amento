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

  function renderNav() {
    const n = q('#navInfo');
    if (st.tela === 'jogo' || st.tela === 'lobby') {
      n.innerHTML = `<span>Sala <b>${esc(st.sala || '')}</b></span><button id="navSair">Sair da sala</button>`;
      q('#navSair').onclick = sairDaSala;
    } else n.innerHTML = st.apelido ? `<span>Jogando como <b>${esc(st.apelido)}</b></span>` : '';
  }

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

  /* ================= LOBBY ================= */
  function chips(s) {
    return [camp(s.campeonato).nome, `${s.timeSize || 11} em campo`, FORMATOS[s.formato] || '', `${Salas.lotes(s)} lotes`,
      `overall ${s.overallVisivel === false ? 'escondido' : 'à mostra'}`, s.janelas ? `${s.janelas} janela${s.janelas > 1 ? 's' : ''} de ataque` : 'sem proteger e atacar', s.formacao ? `formação ${s.formacao}` : '']
      .filter(Boolean).map(t => `<span class="tag">${esc(t)}</span>`).join('');
  }
  async function renderLobby() {
    const s = await Salas.obter(st.sala);
    if (!s || !(s.jogadores.some(j => j.id === Salas.meuId) || Salas.souEspectador(s))) {
      const exp = s && s.expulsos.includes(Salas.meuId);
      setSala(null); aviso(exp ? 'Você foi removido da sala pelo admin.' : s ? 'Entre com seu nome pra participar.' : 'Essa sala não existe mais.');
      return go(s && !exp ? '#/entrar/' + s.code : '#/');
    }
    q('#lbChips').innerHTML = chips(s);
    if (Salas.souEspectador(s)) return renderEspectador(s);
    if (s.status === 'em_jogo') return comecarJogo(s);

    const souAdmin = s.adminId === Salas.meuId;
    q('#lbNome').textContent = s.nome;
    q('#lbSub').innerHTML = s.publica ? '<span class="tag pub">Pública</span> Aparece na lista de salas abertas.' : '<span class="tag priv">Privada</span> Só entra quem tiver o código.';
    q('#lbCode').textContent = s.code;
    q('#lbCount').textContent = `${s.jogadores.length}/${s.max}`;

    const tecs = s.jogadores.map(j => {
      const eu = j.id === Salas.meuId, adm = j.id === s.adminId;
      const tags = [adm && '<span class="adm">Admin</span>', eu && 'você', j.bot && 'bot'].filter(Boolean).join(', ') || 'técnico';
      const acts = souAdmin && !eu ? `<div class="acts">${!j.bot ? `<button data-adm="${j.id}">Tornar admin</button>` : ''}<button class="x" data-exp="${j.id}" aria-label="Remover ${esc(j.nome)}">Remover</button></div>` : '';
      return `<div class="tec${eu ? ' eu' : ''}"><div class="ava" style="background:${j.bot ? '#6b7a70' : cor(j.nome)}">${esc(ini(j.nome))}</div>
        <div><div class="nm">${esc(j.nome)}</div><div class="tg">${tags}</div></div>${acts}</div>`;
    });
    for (let i = s.jogadores.length; i < s.max; i++) tecs.push('<div class="tec vaga"><div class="ava"></div>Vaga livre</div>');
    q('#lbTecs').innerHTML = tecs.join('');
    q('#lbTecs').querySelectorAll('[data-exp]').forEach(b => b.onclick = () => acao(() => Salas.expulsar(s.code, b.dataset.exp)));
    q('#lbTecs').querySelectorAll('[data-adm]').forEach(b => b.onclick = () => acao(() => Salas.passarAdmin(s.code, b.dataset.adm), 'Pronto, agora ele é o admin.'));

    const falta = Salas.MIN_TEC - s.jogadores.length;
    if (souAdmin) {
      q('#lbCfg').innerHTML = `
        <div class="campo"><span>Quem pode entrar</span><div class="seg" id="lVis"><button data-v="true">Pública<small>Na lista de salas</small></button><button data-v="false">Privada<small>Só com código</small></button></div></div>
        <div class="campo"><span>Máximo de técnicos</span><div class="range"><input type="range" id="lMax" min="5" max="20" value="${s.max}" aria-label="Máximo de técnicos"><b id="lMaxV">${s.max}</b></div></div>
        <div class="campo"><span>Tempo por lote</span><div class="seg seg3" id="lTempo"><button data-v="10">10 s</button><button data-v="15">15 s</button><button data-v="20">20 s</button></div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="bt peq" id="lBot" ${s.jogadores.length >= s.max ? 'disabled' : ''}>Adicionar bot</button><button class="bt peq" id="lComp" ${falta <= 0 ? 'disabled' : ''}>Completar com bots</button></div>
        ${falta > 0 ? `<p class="falta">Faltam ${falta} técnico${falta > 1 ? 's' : ''} pra começar. O mínimo é ${Salas.MIN_TEC}.</p>` : ''}
        <button class="bt azul cheio" id="lStart" ${falta > 0 ? 'disabled' : ''}>Iniciar partida</button>`;
      const segm = (el, val, f) => el.querySelectorAll('button').forEach(b => { b.classList.toggle('act', b.dataset.v === String(val)); b.onclick = () => f(b.dataset.v); });
      segm(q('#lVis'), s.publica, v => acao(() => Salas.configurar(s.code, { publica: v === 'true' })));
      segm(q('#lTempo'), s.tempo, v => acao(() => Salas.configurar(s.code, { tempo: +v })));
      q('#lMax').oninput = e => q('#lMaxV').textContent = e.target.value;
      q('#lMax').onchange = e => acao(() => Salas.configurar(s.code, { max: +e.target.value }));
      q('#lBot').onclick = () => acao(() => Salas.addBot(s.code));
      q('#lComp').onclick = () => acao(() => Salas.completarComBots(s.code));
      q('#lStart').onclick = () => acao(() => Salas.iniciar(s.code));
    } else {
      const adm = s.jogadores.find(j => j.id === s.adminId);
      q('#lbCfg').innerHTML = `<div><div class="cfg-ro"><span>Admin</span><b>${esc(adm ? adm.nome : '—')}</b></div>
        <div class="cfg-ro"><span>Quem pode entrar</span><b>${s.publica ? 'Qualquer um' : 'Só com código'}</b></div>
        <div class="cfg-ro"><span>Máximo de técnicos</span><b>${s.max}</b></div>
        <div class="cfg-ro"><span>Tempo por lote</span><b>${s.tempo} s</b></div></div>
        <div class="aguardando"><i></i>Esperando ${esc(adm ? adm.nome : 'o admin')} iniciar a partida</div>`;
    }
  }
  function renderEspectador(s) {
    q('#lbNome').textContent = s.nome;
    q('#lbSub').innerHTML = '<span class="tag">Espectador</span> Você está assistindo esta sala.';
    q('#lbCode').textContent = s.code;
    q('#lbCount').textContent = `${s.jogadores.length} jogando, ${s.espectadores.length} assistindo`;
    q('#lbTecs').innerHTML = s.jogadores.map(j => `<div class="tec"><div class="ava" style="background:${j.bot ? '#6b7a70' : cor(j.nome)}">${esc(ini(j.nome))}</div>
      <div><div class="nm">${esc(j.nome)}</div><div class="tg">${j.id === s.adminId ? '<span class="adm">Admin</span>' : j.bot ? 'bot' : 'técnico'}</div></div></div>`).join('');
    q('#lbCfg').innerHTML = `<div class="espec"><h3>${s.status === 'em_jogo' ? 'Campeonato em andamento' : 'Esperando o início'}</h3>
      <p>Como espectador, você acompanha a sala, mas não dá lance nem escala time. A transmissão ao vivo das partidas chega junto com o modo online.</p></div>`;
  }
  async function acao(fn, ok) { try { await fn(); if (ok) aviso(ok); } catch (e) { aviso(e.message); renderLobby(); } }
  const copiar = (txt, msg) => (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => aviso(msg), () => aviso(txt));
  q('#lbCopy').onclick = () => copiar(st.sala, 'Código copiado!');
  q('#lbLink').onclick = () => copiar(`${location.origin}${location.pathname}#/entrar/${st.sala}`, 'Link de convite copiado!');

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
