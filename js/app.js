const RESERVA_PRECO=1, RESERVA_OVR=62, CRAQUE_OVR=83;
let VAGAS=11;            // 5 ou 11 em campo (vem da sala)
let OVR_VISIVEL=true;    // overall à mostra ou escondido (vem da sala)
let JANELAS=1;           // janelas de Proteger & Atacar (0 = desligado)
const nota=v=>OVR_VISIVEL?v:'?';
let TEMPO=20; // vem da configuração da sala

/* Penalidade fora da posição: PEN[origem][destino] = pontos perdidos */
const POS=['GOL','LAT','ZAG','VOL','MEI','PON','ATA'];
const PEN={
  GOL:{GOL:0, LAT:40,ZAG:38,VOL:42,MEI:45,PON:48,ATA:48},
  LAT:{GOL:45,LAT:0, ZAG:3, VOL:8, MEI:12,PON:10,ATA:36},
  ZAG:{GOL:45,LAT:5, ZAG:0, VOL:6, MEI:15,PON:25,ATA:30},
  VOL:{GOL:45,LAT:10,ZAG:6, VOL:0, MEI:4, PON:15,ATA:20},
  MEI:{GOL:45,LAT:15,ZAG:18,VOL:5, MEI:0, PON:5, ATA:8 },
  PON:{GOL:45,LAT:10,ZAG:28,VOL:14,MEI:5, PON:0, ATA:4 },
  ATA:{GOL:45,LAT:25,ZAG:30,VOL:18,MEI:8, PON:4, ATA:0 },
};
const pen=(from,to)=>PEN[from][to];
const eff=(p,slotPos)=>Math.max(1,p.ovr-pen(p.pos,slotPos));

/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const rnd=(a,b)=>a+Math.random()*(b-a);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
let toastT;
function toast(m){const t=$('#toast');t.innerHTML=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600);}
const initials=n=>n.split(' ').filter(Boolean).map(w=>w[0]).slice(0,2).join('').toUpperCase();
function avatar(p){const img=p.foto?`<img src="${p.foto}" alt="" onerror="this.remove()">`:'';return `<div class="av" style="background:${p.cor||'#2c5640'}">${initials(p.nome)}${img}</div>`;}
const fichasFor=g=>g>=95?2:g>50?1:0;
function chips(el,n){el.innerHTML='';for(let i=0;i<2;i++)el.insertAdjacentHTML('beforeend',`<div class="chip${i<n?' on':''}">${i<n?'F':''}</div>`);}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target);}}),{threshold:.08});
document.querySelectorAll('.reveal').forEach((el,i)=>{el.style.transitionDelay=(i%5)*70+'ms';io.observe(el);});

/* ---------- ordem do leilão: aleatória, craques espalhados ---------- */
function ordemLeilao(pool){
  const craques=shuffle(pool.filter(p=>p.ovr>=CRAQUE_OVR));
  const res=shuffle(pool.filter(p=>p.ovr<CRAQUE_OVR));
  if(!craques.length) return res;
  const seg=(res.length+craques.length)/craques.length;
  craques.forEach((c,i)=>{const at=Math.min(res.length,Math.floor(i*seg+Math.random()*seg));res.splice(at,0,c);});
  return res;
}
/* tamanho do pool numa sala real: técnicos × jogadores por time + margem de ~3% */
const poolSize=n=>Math.ceil(n*VAGAS*1.03);

/* ---------- formações ---------- */
const FORM={
  /* 11 em campo (na ordem em que aparecem pra escolher) */
  '3-4-2-1':[['GOL',50,90],['ZAG',25,74],['ZAG',50,77],['ZAG',75,74],['LAT',10,50],['VOL',37,56],['VOL',63,56],['LAT',90,50],['MEI',32,33],['MEI',68,33],['ATA',50,15]],
  '3-4-3':[['GOL',50,90],['ZAG',25,74],['ZAG',50,77],['ZAG',75,74],['LAT',10,50],['MEI',37,54],['MEI',63,54],['LAT',90,50],['PON',15,24],['ATA',50,16],['PON',85,24]],
  '3-5-2':[['GOL',50,90],['ZAG',25,74],['ZAG',50,77],['ZAG',75,74],['LAT',10,47],['VOL',35,57],['MEI',50,43],['VOL',65,57],['LAT',90,47],['ATA',35,19],['ATA',65,19]],
  '4-1-4-1':[['GOL',50,90],['LAT',12,70],['ZAG',37,75],['ZAG',63,75],['LAT',88,70],['VOL',50,59],['PON',12,42],['MEI',37,45],['MEI',63,45],['PON',88,42],['ATA',50,16]],
  '4-2-3-1':[['GOL',50,90],['LAT',12,70],['ZAG',37,75],['ZAG',63,75],['LAT',88,70],['VOL',35,57],['VOL',65,57],['PON',15,35],['MEI',50,37],['PON',85,35],['ATA',50,15]],
  '4-2-4':[['GOL',50,90],['LAT',12,70],['ZAG',37,75],['ZAG',63,75],['LAT',88,70],['VOL',35,52],['VOL',65,52],['PON',12,24],['ATA',37,17],['ATA',63,17],['PON',88,24]],
  '4-3-1-2':[['GOL',50,90],['LAT',12,70],['ZAG',37,75],['ZAG',63,75],['LAT',88,70],['MEI',25,52],['VOL',50,57],['MEI',75,52],['MEI',50,37],['ATA',35,18],['ATA',65,18]],
  '4-3-3':[['GOL',50,90],['LAT',12,70],['ZAG',37,75],['ZAG',63,75],['LAT',88,70],['VOL',50,57],['MEI',28,46],['MEI',72,46],['PON',15,24],['ATA',50,16],['PON',85,24]],
  '4-3-3 of':[['GOL',50,90],['LAT',12,70],['ZAG',37,75],['ZAG',63,75],['LAT',88,70],['VOL',50,56],['MEI',30,41],['MEI',70,41],['PON',12,21],['ATA',50,14],['PON',88,21]],
  '4-3-3 co':[['GOL',50,90],['LAT',12,70],['ZAG',37,75],['ZAG',63,75],['LAT',88,70],['VOL',32,57],['VOL',68,57],['MEI',50,45],['PON',15,26],['ATA',50,17],['PON',85,26]],
  '4-3-3 eq':[['GOL',50,90],['LAT',12,70],['ZAG',37,75],['ZAG',63,75],['LAT',88,70],['MEI',25,50],['MEI',50,52],['MEI',75,50],['PON',15,25],['ATA',50,16],['PON',85,25]],
  '4-4-2':[['GOL',50,90],['LAT',12,70],['ZAG',37,75],['ZAG',63,75],['LAT',88,70],['PON',12,43],['VOL',37,52],['MEI',63,52],['PON',88,43],['ATA',35,19],['ATA',65,19]],
  '4-4-2 lo':[['GOL',50,90],['LAT',12,70],['ZAG',37,75],['ZAG',63,75],['LAT',88,70],['VOL',50,61],['MEI',20,46],['MEI',80,46],['MEI',50,33],['ATA',35,17],['ATA',65,17]],
  '5-3-2':[['GOL',50,90],['LAT',8,62],['ZAG',28,74],['ZAG',50,77],['ZAG',72,74],['LAT',92,62],['MEI',25,46],['VOL',50,50],['MEI',75,46],['ATA',35,20],['ATA',65,20]],
  '5-4-1':[['GOL',50,90],['LAT',8,62],['ZAG',28,74],['ZAG',50,77],['ZAG',72,74],['LAT',92,62],['PON',12,42],['VOL',37,48],['VOL',63,48],['PON',88,42],['ATA',50,18]],
  /* 5 em campo (1 goleiro + 4 na linha) */
  '2-1-1':[['GOL',50,88],['ZAG',30,67],['ZAG',70,67],['MEI',50,45],['ATA',50,20]],
  '1-2-1':[['GOL',50,88],['ZAG',50,68],['MEI',24,46],['MEI',76,46],['ATA',50,20]],
  '2-2':[['GOL',50,88],['ZAG',30,66],['ZAG',70,66],['ATA',32,28],['ATA',68,28]],
  '1-1-2':[['GOL',50,88],['ZAG',50,68],['MEI',50,46],['ATA',32,22],['ATA',68,22]],
  '3-1':[['GOL',50,88],['ZAG',20,64],['ZAG',50,70],['ZAG',80,64],['ATA',50,26]],
  '1-3':[['GOL',50,88],['ZAG',50,66],['PON',18,30],['ATA',50,22],['PON',82,30]],
};
/* nome que aparece pra cada formação: [esquema, apelido] */
const FORM_APELIDO={'4-2-4':'Tudo ou nada','4-3-3':'Padrão','4-3-3 of':'Ofensivo','4-3-3 co':'Contenção','4-3-3 eq':'Equilibrado',
  '4-4-2 lo':'Losango','5-3-2':'Retranca','5-4-1':'Retranca','3-1':'Retranca','1-3':'Tudo ou nada','2-2':'Equilibrado'};
const formNome=f=>f.split(' ')[0];
/* rótulo da posição no campinho: LE/LD, PE/PD, MC... */
const rotulo=(pos,x,y)=>pos==='LAT'?(x<50?'LE':'LD'):pos==='PON'?(x<50?'PE':'PD'):pos==='MEI'?(y<40?'MEI':'MC'):pos;
const formsDe=n=>Object.keys(FORM).filter(f=>FORM[f].length===n);
const formRival=()=>VAGAS===5?'2-1-1':'4-4-2';
const slotsOf=f=>FORM[f].map(([pos,x,y])=>({pos,x,y,p:null}));
/* encaixe automático (só usado pelos bots e ao trocar de formação) */
function autoFit(players,form){
  const slots=slotsOf(form), extra=[];
  [...players].sort((a,b)=>b.ovr-a.ovr).forEach(p=>{
    const free=slots.filter(s=>!s.p); if(!free.length){extra.push(p);return;}
    free.sort((a,b)=>pen(p.pos,a.pos)-pen(p.pos,b.pos))[0].p=p;
  });
  return {slots,extra};
}
const fillReserves=slots=>slots.forEach(s=>{if(!s.p)s.p={nome:'Reserva '+rotulo(s.pos,s.x,s.y),pos:s.pos,ovr:RESERVA_OVR,cor:'#3a4a42',reserve:true};});
const force=slots=>Math.round(slots.reduce((t,s)=>t+(s.p?eff(s.p,s.pos):0),0)/slots.length);

const pitchLines=`<svg class="lines" viewBox="0 0 68 80" preserveAspectRatio="none" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".35">
<rect x="2" y="2" width="64" height="76"/><line x1="2" y1="40" x2="66" y2="40"/><circle cx="34" cy="40" r="7"/>
<rect x="18" y="66" width="32" height="12"/><rect x="26" y="73" width="16" height="5"/><rect x="18" y="2" width="32" height="12"/><rect x="26" y="2" width="16" height="5"/></svg>`;
function drawPitch(el,slots,o={}){
  el.innerHTML=pitchLines;
  slots.forEach((sl,i)=>{
    const d=document.createElement('div'); d.style.left=sl.x+'%'; d.style.top=sl.y+'%';
    if(!sl.p){ d.className='tok empty'; d.innerHTML=`<div class="av">+</div><div class="nm rot">${rotulo(sl.pos,sl.x,sl.y)}</div>`; }
    else{
      const p=sl.p, e=eff(p,sl.pos), fora=p.pos!==sl.pos;
      d.className='tok'+(p.reserve?' reserve':' star')+(fora?' fora':'');
      d.innerHTML=`${avatar(p)}<span class="o${fora&&OVR_VISIVEL?' down':''}">${nota(e)}</span><div class="nm">${p.nome}</div>${fora?`<div class="imm fora-tag">${p.pos} de ${sl.pos}${OVR_VISIVEL?` (${p.ovr})`:''}</div>`:''}${p.imm?'<div class="imm">IMUNE</div>':''}`;
      d.title=fora?`${p.nome}: ${p.pos} jogando de ${sl.pos}${OVR_VISIVEL?`, ${p.ovr} vira ${e}`:''}`:p.nome;
      if(o.prot===i){d.classList.add('prot');d.insertAdjacentHTML('beforeend','<div class="badge s" title="Protegido"></div>');}
      if(o.targ===i){d.classList.add('targ');d.insertAdjacentHTML('beforeend','<div class="badge a" title="Alvo" style="left:auto;right:6px;top:30px"></div>');}
      if(o.fx&&o.fx[i]) d.classList.add(o.fx[i]);
    }
    if(o.sel===i) d.classList.add('sel');
    if(o.ideal&&o.ideal.has(i)) d.classList.add('ideal');
    if(o.dropTarget) d.classList.add('drop');
    if(o.onClick&&!(o.skipImm&&sl.p&&sl.p.imm)&&(sl.p||o.emptyClick)){d.classList.add('click');d.onclick=()=>o.onClick(i);}
    el.appendChild(d);
  });
}

/* ---------- estado ---------- */
const BOTNAMES=['Tigrão','Raposinha','Fogão FC','Galo Doido','Urubu Rei','Peixe Bom','Verdão Raiz','Colorado','Tricolor','Leão da Ilha','Furacão','Coxa','Bugre','Vovô','Dragão','Papão','Timbu','Macaca','Tubarão'];
const A={nTec:8,saldo:100,gasto:0,form:'4-3-3',lineup:slotsOf('4-3-3'),bench:[],lots:[],lot:0,price:0,leader:null,t:TEMPO,run:false,passed:false,done:false,bots:[],sel:null,hist:[],ideal:new Set(),escudo:null};
const myCount=()=>A.lineup.filter(s=>s.p).length+A.bench.length;
const maxBid=(saldo,count)=>saldo-(VAGAS-count-1)*RESERVA_PRECO;
let tick,botT=[];
const P={step:0};

/* ---------- leilão ---------- */
const POS_NOME={GOL:'Goleiro',LAT:'Lateral',ZAG:'Zagueiro',VOL:'Volante',MEI:'Meia',PON:'Ponta',ATA:'Atacante'};
const clubeDe=p=>typeof CLUBES!=='undefined'?CLUBES.find(c=>c.id===p.clubeId||c.nome===p.clube):null;
const claroHex=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000>150;};
function distintivoHTML(id,cls=''){
  const c=typeof CLUBES!=='undefined'?CLUBES.find(x=>x.id===id):null;
  if(!c) return `<span class="distintivo ${cls}" style="background:#3E6B4E">?</span>`;
  return `<span class="distintivo ${cls}" style="background:linear-gradient(135deg,${c.c1} 0 58%,${c.c2} 58%);color:${claroHex(c.c1)?'#111':'#fff'}">${c.sigla}</span>`;
}
const ARO=2*Math.PI*52;
const vagasLivres=()=>VAGAS-myCount();
const meuMax=()=>maxBid(A.saldo,myCount());
const podeLance=()=>A.run&&!A.passed&&myCount()<VAGAS&&A.leader!=='you';
/* valor de cada botão: sem lance ainda, o primeiro vale o lance inicial do jogador */
const valorBotao=v=>A.leader?A.price+v:A.lots[A.lot].inicial+(v-1);

function renderLeilao(){
  const cnt=myCount(), vagas=VAGAS-cnt, mx=meuMax(), L=A.lots[A.lot];
  /* esquerda: saldo e o seu campo */
  $('#saldo').textContent='R$ '+A.saldo;
  $('#euBarra').style.width=Math.max(0,A.saldo)+'%';
  $('#euVagas').innerHTML=vagas>0?`<b>R$ ${A.saldo}</b> para ${vagas} vaga${vagas>1?'s':''}`:'Time completo';
  $('#euMedia').textContent=vagas>0?`média de R$ ${Math.floor(A.saldo/vagas)} por vaga`:'';
  const f=fichasFor(A.gasto);
  $('#euFichas').innerHTML=`<i class="ficha${f>0?' on':''}"></i><i class="ficha${f>1?' on':''}"></i>${f} de 2 Fichas`;
  $('#euForm').textContent=`${formNome(A.form)}${FORM_APELIDO[A.form]?' '+FORM_APELIDO[A.form]:''}`;
  /* posições onde o jogador do lote encaixa bem no seu campo */
  A.ideal=A.run&&L?new Set(A.lineup.map((s,i)=>!s.p&&pen(L.pos,s.pos)<=6?i:-1).filter(i=>i>=0)):new Set();
  const sv=$('#semVaga');
  sv.textContent=A.run&&L&&cnt<VAGAS&&!A.ideal.size?`Sem vaga de ${POS_NOME[L.pos].toLowerCase()} livre na sua formação. Se comprar, ele joga fora de posição e perde overall. Ou troque a formação.`:'';
  const nt=A.lineup.filter(s=>s.p);
  $('#euNota').textContent=nt.length?nota(Math.round(nt.reduce((t,s)=>t+eff(s.p,s.pos),0)/nt.length*10)/10):'—';
  document.body.classList.toggle('cinco',VAGAS===5);
  /* centro: botões */
  const can=podeLance();
  let h='';
  [[1,'1'],[5,'2'],[10,'3']].forEach(([v,k])=>{
    const val=L?valorBotao(v):0, ok=can&&val<=mx;
    h+=`<button data-v="${val}" ${ok?'':'disabled'} title="Fica R$ ${val}">+${v}<kbd>${k}</kbd></button>`;
  });
  const tudoOk=can&&L&&mx>=(A.leader?A.price+1:L.inicial);
  h+=`<button class="tudo" data-v="${mx}" ${tudoOk?'':'disabled'} title="Dar tudo o que pode: R$ ${mx}">Tudo <small>R$ ${Math.max(0,mx)}</small><kbd>T</kbd></button>`;
  $('#bids').innerHTML=h;
  document.querySelectorAll('#bids button').forEach(b=>b.onclick=()=>placeBid('you',+b.dataset.v));
  $('#passBtn').disabled=!can; $('#cbtn').disabled=!can; $('#cval').disabled=!can;
  $('#passed').style.display=A.passed&&A.run?'block':'none';
  $('#closed').style.display=cnt>=VAGAS&&!A.done?'block':'none';
  renderTeam(); renderRivais();
}
/* direita: um rival = campo grande; vários = grade de campinhos */
function renderRivais(){
  const box=$('#rivais'), um=A.bots.length===1;
  box.className='col-rivais'+(um?' um':'');
  box.innerHTML=A.bots.map(b=>{
    const {slots}=autoFit(b.stars,b.form);
    const lider=A.run&&A.leader===b.id, passou=A.run&&b.passou&&!lider;
    const toks=slots.map(sl=>{
      const st=`left:${sl.x}%;top:${sl.y}%`;
      if(!sl.p) return `<div class="rt vazio" style="${st}"><i>+</i><b>${rotulo(sl.pos,sl.x,sl.y)}</b></div>`;
      const p=sl.p, img=p.foto?`<img src="${p.foto}" alt="">`:'';
      return `<div class="rt" style="${st}"><i style="background:${p.cor||'#3E6B4E'}">${initials(p.nome)}${img}</i><em>${nota(eff(p,sl.pos))}</em><b>${escH(p.nome.split(' ')[0])}</b></div>`;
    }).join('');
    const media=b.stars.length?nota(Math.round(b.stars.reduce((t,p)=>t+p.ovr,0)/b.stars.length*10)/10):'—';
    return `<div class="rival${lider?' lider':''}${passou?' passou':''}">
      <div class="rv-cab">${distintivoHTML(b.escudo,'mini')}<span class="rv-nome">${b.name}</span><span class="rv-saldo"><i class="cedula"></i>R$ ${b.saldo}</span></div>
      <div class="rv-campo">${lider?`<span class="rv-tag lid">lidera com R$ ${A.price}</span>`:passou?'<span class="rv-tag">passou</span>':''}${toks}<span class="rv-cnt">${b.stars.length}/${VAGAS}</span></div>
      <div class="rv-rod"><span>${formNome(b.form)}${FORM_APELIDO[b.form]?' '+FORM_APELIDO[b.form]:''}</span><span><b>${media}</b> nota</span></div></div>`;
  }).join('');
}
function userBid(v){ if(v==='pass') return passar(); placeBid('you',+v); }
function passar(){ if(!podeLance()) return; A.passed=true; toast('Você passou. O lote segue sem você.'); renderLeilao(); }
$('#passBtn').onclick=passar;
$('#cbtn').onclick=()=>{
  const v=Math.floor(+$('#cval').value), L=A.lots[A.lot], min=A.leader?A.price+1:L.inicial, mx=meuMax();
  if(!v||v<min){toast(`O lance precisa ser de pelo menos R$ ${min}.`);return;}
  if(v>mx){toast(`Seu máximo agora é R$ ${mx}: fica R$ 1 guardado pra cada vaga que falta.`);return;}
  $('#cval').value=''; placeBid('you',v);
};
$('#cval').addEventListener('keydown',e=>{if(e.key==='Enter')$('#cbtn').click();});
/* atalhos: 1, 2, 3 = +1/+5/+10, T = tudo, P = passar */
document.addEventListener('keydown',e=>{
  if(!A.run||!document.body.classList.contains('em-jogo')||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const k=e.key.toLowerCase(), mapa={'1':0,'2':1,'3':2,'t':3};
  if(k==='p'){passar();return;}
  if(k in mapa){const b=document.querySelectorAll('#bids button')[mapa[k]]; if(b&&!b.disabled){e.preventDefault();b.click();}}
});
function placeBid(who,val){
  if(who==='you'&&(!podeLance()||val>meuMax())) return;
  A.price=val; A.leader=who;
  const nomeQuem=who==='you'?'Você':A.bots.find(b=>b.id===who).name;
  A.hist.unshift({nome:nomeQuem,val});
  $('#lead').innerHTML=`<b>${nomeQuem}</b> ${who==='you'?'lidera':'lidera'}`;
  const p=$('#price'); p.textContent='R$ '+val; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump');
  $('#hist').innerHTML=A.hist.slice(1,3).map(x=>`<div><span>${x.nome}</span><span>R$ ${x.val}</span></div>`).join('');
  if(A.t<3){A.t=5;const e=$('#ext');e.classList.add('show');setTimeout(()=>e.classList.remove('show'),1200);}
  renderLeilao();
}
function showLot(){
  const L=A.lots[A.lot], c=clubeDe(L);
  $('#lotN').textContent=`Lote ${A.lot+1} de ${A.lots.length}`;
  $('#tagCraque').style.display=L.ovr>=CRAQUE_OVR?'':'none';
  $('#pPh').style.background=L.cor;
  $('#pPh').innerHTML=`${initials(L.nome)}${L.foto?`<img src="${L.foto}" alt="" onerror="this.remove()">`:''}`;
  $('#pOvr').innerHTML=`<b>${nota(L.ovr)}</b><span>nota</span>`;
  $('#pClube').innerHTML=c?distintivoHTML(c.id):'';
  $('#pClube').style.display=c?'':'none';
  $('#pNm').textContent=L.nome;
  $('#pSub').textContent=`${L.posDesc||POS_NOME[L.pos]}, ${L.clube}`;
  $('#pChips').innerHTML=[L.nac,L.pos,L.altura?L.altura+' cm':''].filter(Boolean).map(t=>`<span>${t}</span>`).join('');
  const lc=$('#loteCard'); lc.classList.remove('pop'); void lc.offsetWidth; lc.classList.add('pop');
  Object.assign(A,{price:0,leader:null,t:TEMPO,passed:false,hist:[]});
  $('#lead').textContent='Lance inicial'; $('#price').textContent='R$ '+L.inicial; $('#hist').innerHTML='';
  A.bots.forEach(b=>{b.max=Math.round(L.inicial*rnd(2.5,8)*b.agg);b.passou=b.stars.length>=VAGAS;});
}
function botLoop(b){
  if(!A.run) return;
  const L=A.lots[A.lot], mx=Math.min(b.max,maxBid(b.saldo,b.stars.length));
  const prox=A.leader?A.price+1:L.inicial;
  if(!b.passou&&A.leader!==b.id&&prox>mx){b.passou=true;renderRivais();}
  const chance=Math.min(.6,3/A.bots.length);
  if(!b.passou&&b.stars.length<VAGAS&&A.leader!==b.id&&Math.random()<chance){
    const val=A.leader?A.price+(Math.random()<.25?5:1):L.inicial;
    if(val<=mx) placeBid(b.id,val);
  }
  botT.push(setTimeout(()=>botLoop(b),rnd(900,2400)));
}
function tickRelogio(){
  const t=A.t, hot=t<3;
  $('#aro').style.strokeDashoffset=ARO*(1-t/TEMPO);
  $('#secs').textContent=String(Math.ceil(t)).padStart(2,'0');
  $('#secsTxt').textContent=!hot?'segundos':t>1.5?'Dou-lhe uma…':'Dou-lhe duas…';
  $('#loteCard').classList.toggle('hot',hot);
}
function startLot(){
  showLot(); A.run=true; renderLeilao(); tickRelogio();
  A.bots.forEach(b=>botT.push(setTimeout(()=>botLoop(b),rnd(1500,5000))));
  tick=setInterval(()=>{ A.t=Math.max(0,A.t-.1); tickRelogio(); if(A.t<=0) endLot(); },100);
}
async function endLot(){
  A.run=false; clearInterval(tick); botT.forEach(clearTimeout); botT=[];
  const L=A.lots[A.lot], s=$('#sold');
  if(A.leader){
    s.textContent='Vendido!';
    if(A.leader==='you'){
      const before=fichasFor(A.gasto); A.saldo-=A.price; A.gasto+=A.price; A.bench.push({...L});
      toast(fichasFor(A.gasto)>before?`Você ganhou uma Ficha. ${L.nome} está no seu banco: toque nele e depois numa posição.`:`${L.nome} é seu por R$ ${A.price}. Toque nele no banco e escolha a posição.`);
    }else{const b=A.bots.find(x=>x.id===A.leader);b.saldo-=A.price;b.gasto+=A.price;b.stars.push({...L});toast(`${b.name} levou ${L.nome} por R$ ${A.price}.`);}
  }else{ s.textContent='Sem lance'; A.unsold.push({...L}); toast(`${L.nome} ficou sem comprador.`); }
  s.classList.add('show'); renderLeilao();
  await sleep(1600); s.classList.remove('show');
  A.lot++;
  if(A.lot<A.lots.length){await sleep(300);startLot();} else finishAuction();
}
function finishAuction(){
  A.lot=A.lots.length-1;
  // 1) sem comprador -> time incompleto que gastou mais (menor saldo)
  const msgs=[];
  A.unsold.forEach(p=>{
    const teams=[{id:'you',saldo:A.saldo,count:myCount()},...A.bots.map(b=>({id:b.id,saldo:b.saldo,count:b.stars.length}))].filter(t=>t.count<VAGAS).sort((a,b)=>a.saldo-b.saldo);
    const t=teams[0]; if(!t) return;
    if(t.id==='you'){A.bench.push(p);msgs.push(`${p.nome} ficou sem comprador e foi pro <b>seu</b> time, que tinha o menor saldo.`);}
    else{const b=A.bots.find(x=>x.id===t.id);b.stars.push(p);msgs.push(`${p.nome} ficou sem comprador e foi pro ${b.name}, que tinha o menor saldo.`);}
  });
  // 2) simula o resto do leilão: vagas restantes viram reservas de R$ 1
  const vagas=VAGAS-myCount(), before=fichasFor(A.gasto);
  A.saldo-=vagas*RESERVA_PRECO; A.gasto+=vagas*RESERVA_PRECO; A.done=true;
  A.bots.forEach(b=>{const r=VAGAS-b.stars.length;b.saldo-=r;b.gasto+=r;});
  A.reservesPending=vagas;
  fillMyReserves();
  const f=fichasFor(A.gasto);
  renderLeilao();
  $('#ov').innerHTML=`<h3>Leilão encerrado</h3>
   <p>${msgs.join('<br>')}${msgs.length?'<br><br>':''}O resto do leilão foi simulado: ${vagas} vaga${vagas===1?'':'s'} preenchida${vagas===1?'':'s'} com reservas de R$ 1.</p>
   <p>Você gastou <b>R$ ${A.gasto}</b> e ficou com <b>${f} Ficha${f===1?'':'s'}</b>${f>before?' (as reservas te deram mais uma)':''}. Agora escale o time: ninguém foi colocado no campo por você.</p>
   <a href="#campinho" onclick="document.getElementById('campinho').scrollIntoView({behavior:'smooth'});return false">Escalar o time</a>`;
  $('#ov').classList.remove('hide');
  setupAttack(false);
}
function fillMyReserves(){
  let n=A.reservesPending||0;
  A.lineup.forEach(s=>{if(!s.p&&n>0){s.p={nome:'Reserva '+rotulo(s.pos,s.x,s.y),pos:s.pos,ovr:RESERVA_OVR,cor:'#3a4a42',reserve:true};n--;}});
  A.reservesPending=n;
}
/* chamada pela sala (js/telas.js) quando o admin inicia a partida.
   Nesta versão local, os outros técnicos da sala são simulados pelo navegador. */
const escH=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function iniciarPartida(sala){
  TEMPO=sala.tempo||20;
  VAGAS=sala.timeSize||11;
  OVR_VISIVEL=sala.overallVisivel!==false;
  JANELAS=sala.janelas??1;
  const eu=sala.jogadores.find(j=>j.id===Salas.meuId)||{};
  const fEsc=eu.formacao||sala.formacao;
  A.form=FORM[fEsc]&&FORM[fEsc].length===VAGAS?fEsc:formsDe(VAGAS)[0];
  A.lineup=slotsOf(A.form); renderForms(); renderTeam();
  // sem janela de mercado: esconde a fase de Proteger & Atacar
  document.getElementById('ataque').style.display=JANELAS>0?'':'none';
  const outros=sala.jogadores.filter(j=>j.id!==Salas.meuId);
  A.nTec=sala.jogadores.length;
  A.escudo=eu.escudo; A.nome=escH(eu.nome||'Você');
  A.bots=outros.map((j,i)=>({id:'b'+i,name:escH(j.nome.replace(/^Bot /,''))+(j.bot?'':' (simulado)'),saldo:100,gasto:0,stars:[],agg:rnd(.7,1.15),
    escudo:j.escudo,form:FORM[j.formacao]&&FORM[j.formacao].length===VAGAS?j.formacao:formsDe(VAGAS)[0]}));
  $('#euQuem').innerHTML=`${distintivoHTML(A.escudo,'mini')}<b>${A.nome}</b><small>VOCÊ</small>`;
  A.lots=ordemLeilao(JOGADORES); A.unsold=[];
  document.body.classList.add('em-jogo');
  $('#aro').style.strokeDasharray=ARO;
  renderLeilao();
  setTimeout(startLot,600);
}

/* ---------- campinho: escalação manual ---------- */
let locked=false;
function renderForms(){
  $('#forms').innerHTML=formsDe(VAGAS).map(f=>`<button class="${f===A.form?'act':''}" data-f="${f}" ${locked?'disabled':''} title="${FORM_APELIDO[f]||''}">${formNome(f)}${FORM_APELIDO[f]?`<small>${FORM_APELIDO[f]}</small>`:''}</button>`).join('');
  document.querySelectorAll('#forms button').forEach(b=>b.onclick=()=>trocarForm(b.dataset.f));
  /* a mesma escolha, em miniatura, embaixo do seu campo no leilão */
  const lf=$('#leiForms');
  if(lf){lf.innerHTML=formsDe(VAGAS).map(f=>`<button class="${f===A.form?'act':''}" data-f="${f}" ${locked?'disabled':''}>${formNome(f)}${FORM_APELIDO[f]?`<small>${FORM_APELIDO[f]}</small>`:''}</button>`).join('');
    lf.querySelectorAll('button').forEach(b=>b.onclick=()=>trocarForm(b.dataset.f));}
}
function trocarForm(f){
  if(locked||f===A.form) return;
  const players=A.lineup.filter(s=>s.p).map(s=>s.p);
  A.form=f;
  // mantém os mesmos jogadores e só redistribui pelas novas posições (você pode ajustar depois)
  const {slots,extra}=autoFit(players,A.form); A.lineup=slots; A.bench.push(...extra); A.sel=null;
  renderForms(); if(A.lots.length) renderLeilao(); else renderTeam();
  toast(`Formação ${formNome(A.form)}${FORM_APELIDO[A.form]?' '+FORM_APELIDO[A.form]:''}. Confira as posições.`);
}
function renderTeam(){
  const selSlot=A.sel&&A.sel.type==='slot'?A.sel.i:null;
  drawPitch($('#myPitch'),A.lineup,{sel:selSlot,emptyClick:true,onClick:locked?null:slotClick});
  drawPitch($('#leiPitch'),A.lineup,{sel:selSlot,emptyClick:true,onClick:locked?null:slotClick,ideal:A.run?A.ideal:null});
  desenharBanco($('#leiBanco'),selSlot);
  const bench=$('#bench');
  bench.classList.toggle('drop',selSlot!==null&&!!A.lineup[selSlot].p);
  bench.innerHTML=A.bench.length?'':'<span class="empty-b">Banco vazio</span>';
  A.bench.forEach((p,i)=>{
    const d=document.createElement('div'); d.className='bp'+(A.sel&&A.sel.type==='bench'&&A.sel.i===i?' sel':'');
    d.innerHTML=`${avatar(p)}<span class="o">${nota(p.ovr)}</span><div class="nm">${p.nome}<br><span style="color:var(--mut)">${p.pos}</span></div>`;
    d.onclick=e=>{e.stopPropagation(); if(locked)return; A.sel=(A.sel&&A.sel.type==='bench'&&A.sel.i===i)?null:{type:'bench',i}; renderTeam();};
    bench.appendChild(d);
  });
  $('#bCount').textContent=`(${A.bench.length})`;
  const filled=A.lineup.filter(s=>s.p).length;
  $('#cnt').textContent=`${filled}/${VAGAS} escalados`+(A.lineup.some(s=>s.p&&s.p.pos!==s.pos)?'. Tem jogador fora de posição.':'');
  $('#force').textContent=filled?nota(force(A.lineup)):'—';
  if(P.step===1) renderAttack();
}
function desenharBanco(el,selSlot){
  el.classList.toggle('drop',selSlot!==null&&!!A.lineup[selSlot]?.p);
  el.innerHTML=A.bench.length?'':'<span class="empty-b">Quem você comprar aparece aqui.</span>';
  A.bench.forEach((p,i)=>{
    const d=document.createElement('div'); d.className='bp'+(A.sel&&A.sel.type==='bench'&&A.sel.i===i?' sel':'');
    d.innerHTML=`${avatar(p)}<span class="o">${nota(p.ovr)}</span><div class="nm">${p.nome}</div>`;
    d.onclick=e=>{e.stopPropagation(); if(locked)return; A.sel=(A.sel&&A.sel.type==='bench'&&A.sel.i===i)?null:{type:'bench',i}; renderTeam();};
    el.appendChild(d);
  });
  el.onclick=()=>mandarProBanco();
}
function mandarProBanco(){
  if(locked||!A.sel||A.sel.type!=='slot') return;
  const s=A.lineup[A.sel.i]; if(!s.p) return;
  if(s.p.reserve){toast('Reserva não vai pro banco. Troque por outro jogador.');return;}
  A.bench.push(s.p); s.p=null; A.sel=null; fillMyReserves(); renderTeam();
}
$('#bench').onclick=()=>{ // manda o selecionado do campo pro banco
  if(locked||!A.sel||A.sel.type!=='slot') return;
  const s=A.lineup[A.sel.i]; if(!s.p) return;
  if(s.p.reserve){toast('Reserva não vai pro banco. Troque por outro jogador.');return;}
  A.bench.push(s.p); s.p=null; A.sel=null; fillMyReserves(); renderTeam();
};
function slotClick(i){
  const s=A.lineup[i];
  if(!A.sel){ if(s.p){A.sel={type:'slot',i};renderTeam();} return; }
  if(A.sel.type==='bench'){
    const p=A.bench.splice(A.sel.i,1)[0];
    if(s.p){ if(s.p.reserve) A.reservesPending=(A.reservesPending||0)+1; else A.bench.push(s.p); }
    s.p=p; A.sel=null; fillMyReserves(); if(A.run) setTimeout(renderLeilao);
    const f=pen(p.pos,s.pos); if(f) toast(`${p.nome} é ${p.pos} e vai jogar de ${s.pos}`+(OVR_VISIVEL?`: overall cai de ${p.ovr} pra ${eff(p,s.pos)}.`:'. O overall cai.'));
  }else{
    if(A.sel.i===i){A.sel=null;renderTeam();return;}
    const a=A.lineup[A.sel.i]; [a.p,s.p]=[s.p,a.p]; A.sel=null;
  }
  renderTeam();
}
function renderPenal(){
  let h='<tr><th>Origem</th>'+POS.map(p=>`<th>${p}</th>`).join('')+'</tr>';
  POS.forEach(r=>{h+=`<tr><th>${r}</th>`+POS.map(c=>{const v=PEN[r][c];const cl=v===0?'z':v<=6?'l':v<=15?'m':'h';return `<td class="${cl}">${v?'−'+v:'0'}</td>`;}).join('')+'</tr>';});
  $('#penal').innerHTML=h;
}

/* ---------- proteger & atacar ---------- */
function setupAttack(){
  $('#rvSel').innerHTML=[...A.bots].sort((a,b)=>b.stars.length-a.stars.length).map(b=>`<option value="${b.id}">${b.name} (${b.stars.length} comprado${b.stars.length===1?'':'s'})</option>`).join('');
  $('#rvSel').onchange=()=>{ if(P.step===1) loadRival(); };
  $('#lock').classList.add('hide'); $('#go').disabled=false;
  P.step=1; P.prot=null; P.targ=null; P.f=fichasFor(A.gasto);
  loadRival();
  $('#log').innerHTML=`<div class="inf">Você tem ${P.f} Ficha(s). Monte seu time no campinho antes de confirmar a proteção, porque depois a escalação trava.</div>`;
}
function loadRival(){
  P.bot=A.bots.find(b=>b.id===$('#rvSel').value);
  const {slots}=autoFit(P.bot.stars,formRival()); fillReserves(slots); P.rv=slots; P.rvF=fichasFor(P.bot.gasto);
  renderAttack();
}
function renderAttack(fx={}){
  const my=P.step>=2?P.my:A.lineup;
  drawPitch($('#aMy'),my,{prot:P.prot,targ:P.step===3?P.rvTarg:null,fx:fx.my,onClick:P.step===1?i=>{P.prot=P.prot===i?null:i;renderAttack();}:null});
  drawPitch($('#aRv'),P.rv,{prot:P.step===3?P.rvProt:null,targ:P.targ,fx:fx.rv,skipImm:true,
    onClick:P.step===2?i=>{if(P.f<1){toast('Você não tem Fichas para atacar');return;}P.targ=P.targ===i?null:i;renderAttack();}:null});
  $('#myInfo').textContent=`força ${nota(force(my))}, ${P.f} Ficha${P.f===1?'':'s'}`;
  $('#rvInfo').textContent=`força ${nota(force(P.rv))}, ${P.rvF} Ficha${P.rvF===1?'':'s'}`;
  ['ph1','ph2','ph3'].forEach((id,k)=>$('#'+id).className='phs'+(P.step===k+1?' act':P.step>k+1?' done':''));
  $('#instr').innerHTML=P.step===1?'Escolha o rival no menu e toque em <b>1 jogador seu</b> para proteger (grátis).':
    P.step===2?(P.f>=1?'Toque em <b>1 jogador do rival</b> para atacar (1 Ficha).':'Você está <b>sem Fichas</b>, então só defende.'):'Escolhas reveladas!';
}
function log(h,c=''){$('#log').insertAdjacentHTML('beforeend',`<div class="${c}">${h}</div>`);}
function swapIdx(team,pos,except){
  let c=team.map((s,i)=>({s,i})).filter(x=>x.i!==except&&x.s.p.pos===pos&&!x.s.p.imm);
  if(!c.length) c=team.map((s,i)=>({s,i})).filter(x=>x.i!==except&&!x.s.p.imm);
  return c.sort((a,b)=>eff(a.s.p,a.s.pos)-eff(b.s.p,b.s.pos))[0].i;
}
$('#go').onclick=()=>{
  if(P.step===1){
    if(A.lineup.some(s=>!s.p)){toast(`Complete os ${VAGAS} no campinho antes`);return;}
    if(P.prot===null){toast('Escolha 1 jogador para proteger');return;}
    locked=true; renderForms(); renderTeam(); $('#rvSel').disabled=true;
    P.my=A.lineup.map(s=>({...s,p:{...s.p}}));
    log(`Você protegeu <b>${P.my[P.prot].p.nome}</b>. Escalação travada.`,'inf');
    P.step=2; $('#go').textContent=P.f>=1?'Confirmar ataque':'Continuar sem atacar'; renderAttack();
  }else if(P.step===2){
    if(P.f>=1&&P.targ===null){toast('Escolha 1 jogador do rival');return;}
    resolve();
  }
};
async function resolve(){
  $('#go').style.display='none';
  const rvSorted=P.rv.map((s,i)=>({s,i})).sort((a,b)=>eff(b.s.p,b.s.pos)-eff(a.s.p,a.s.pos));
  P.rvProt=rvSorted[0].i;
  const mine=P.my.map((s,i)=>({s,i})).filter(x=>!x.s.p.imm).sort((a,b)=>b.s.p.ovr-a.s.p.ovr);
  P.rvTarg=P.rvF>=1?(Math.random()<.6?mine[0].i:mine[1].i):null;
  if(P.targ!==null)P.f--; if(P.rvTarg!==null)P.rvF--;
  P.step=3; const flip={}; P.rv.forEach((_,i)=>flip[i]='in'); renderAttack({rv:flip});
  await sleep(900); log(`${P.bot.name} protegeu <b>${P.rv[P.rvProt].p.nome}</b>.`,'inf'); await sleep(700);
  let stolenAt=null;
  if(P.targ!==null){
    const t=P.rv[P.targ].p;
    if(P.targ===P.rvProt){log(`Seu ataque em <b>${t.nome}</b> bateu na proteção. A Ficha foi gasta.`,'bad');renderAttack({rv:{[P.targ]:'shake'}});}
    else{
      const gi=swapIdx(P.my,t.pos,P.prot), g=P.my[gi].p;
      P.my[gi].p={...t,imm:true}; P.rv[P.targ].p={...g}; stolenAt=P.targ;
      log(`Deu certo: <b>${t.nome}</b> (${nota(t.ovr)}) é seu e entra na vaga de <b>${g.nome}</b>, que vai pro rival. ${t.nome} agora está imune.`,'ok');
      renderAttack({my:{[gi]:'in'},rv:{[P.targ]:'in'}});
    }
  }else log('Você não atacou nesta janela.','inf');
  await sleep(1300);
  if(P.rvTarg===null) log(`${P.bot.name} está sem Fichas e não pode atacar.`,'ok');
  else{
    const tp=P.my[P.rvTarg].p; log(`${P.bot.name} atacou <b>${tp.nome}</b>…`,'inf'); await sleep(800);
    if(P.rvTarg===P.prot||tp.imm){log(`Bloqueado: ${tp.nome} estava ${tp.imm?'imune':'protegido'}.`,'ok');renderAttack({my:{[P.rvTarg]:'shake'}});}
    else{
      const gi=swapIdx(P.rv,tp.pos,stolenAt??-1), g=P.rv[gi].p;
      P.rv[gi].p={...tp,imm:true}; P.my[P.rvTarg].p={...g};
      log(`${P.bot.name} levou <b>${tp.nome}</b> (${nota(tp.ovr)}) e te entregou <b>${g.nome}</b> (${nota(g.ovr)}).`,'bad');
      renderAttack({my:{[P.rvTarg]:'in'},rv:{[gi]:'in'}});
    }
  }
  await sleep(600); log(`Janela fechada. Força: você ${nota(force(P.my))} × ${nota(force(P.rv))} ${P.bot.name}.`+(JANELAS>1?' A 2ª janela abre no meio do campeonato.':''));
  $('#reset').style.display='';
}
$('#reset').onclick=()=>location.reload();

/* init */
A.lots=[...JOGADORES]; A.unsold=[];
renderForms(); renderTeam(); renderPenal();
drawPitch($('#aMy'),slotsOf('4-3-3')); drawPitch($('#aRv'),slotsOf('4-4-2'));
