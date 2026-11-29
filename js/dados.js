/* =====================================================================
   DADOS DOS JOGADORES
   Hoje ficam neste arquivo. Quando o banco de dados entrar,
   esta lista passa a vir dele (ver README).
   pos (posição de origem): GOL | LAT | ZAG | VOL | MEI | PON | ATA
   inicial = lance inicial (R$), baseado em overall + status
   ===================================================================== */
const JOGADORES = [
  { nome:'Jogador 1', pos:'ATA', clube:'Clube A', ovr:85, inicial:6, cor:'#1d7a45', foto:'assets/fotos/jogador-1.png' },
  { nome:'Jogador 2', pos:'PON', clube:'Clube B', ovr:85, inicial:5, cor:'#2b2b2b', foto:'assets/fotos/jogador-2.png' },
  { nome:'Jogador 3', pos:'ATA', clube:'Clube C', ovr:84, inicial:5, cor:'#155e36', foto:'assets/fotos/jogador-3.png' },
];

/* =====================================================================
   CAMPEONATOS disponíveis na criação de sala
   disponivel:false = aparece como "Em breve"
   ===================================================================== */
const CAMPEONATOS = [
  { id:'br',  classe:'br',  nome:'Brasileirão',  desc:'Os craques dos 20 clubes da Série A. Time de 5 ou de 11.', disponivel:true,  base:670 },
  { id:'eu',  classe:'eu',  nome:'Europa',       desc:'Os gigantes das grandes ligas europeias. Time de 5 ou de 11.', disponivel:false, base:0 },
  { id:'sel', classe:'sel', nome:'Seleções',     desc:'Monte seu time com os craques das seleções. Clima de Copa.', disponivel:false, base:0 },
  { id:'len', classe:'len', nome:'Lendas',       desc:'Ídolos de todas as épocas no auge da carreira.', disponivel:false, base:0 },
];

/* =====================================================================
   CLUBES da Série A (escudo de cada técnico na sala)
   Sem escudos oficiais (marcas registradas): cada clube vira um
   distintivo com as cores e a sigla.  c1 = cor principal, c2 = secundária
   ===================================================================== */
const CLUBES = [
  { id:'pal', nome:'Palmeiras',     sigla:'PAL', c1:'#006437', c2:'#FFFFFF' },
  { id:'fla', nome:'Flamengo',      sigla:'FLA', c1:'#C8102E', c2:'#111111' },
  { id:'cru', nome:'Cruzeiro',      sigla:'CRU', c1:'#0033A0', c2:'#FFFFFF' },
  { id:'cor', nome:'Corinthians',   sigla:'COR', c1:'#111111', c2:'#FFFFFF' },
  { id:'vas', nome:'Vasco',         sigla:'VAS', c1:'#111111', c2:'#FFFFFF' },
  { id:'bot', nome:'Botafogo',      sigla:'BOT', c1:'#111111', c2:'#FFFFFF' },
  { id:'bah', nome:'Bahia',         sigla:'BAH', c1:'#0057A8', c2:'#E30613' },
  { id:'flu', nome:'Fluminense',    sigla:'FLU', c1:'#7A0F2E', c2:'#00613C' },
  { id:'san', nome:'Santos',        sigla:'SAN', c1:'#FFFFFF', c2:'#111111' },
  { id:'cam', nome:'Atlético-MG',   sigla:'CAM', c1:'#111111', c2:'#FFFFFF' },
  { id:'cap', nome:'Athletico-PR',  sigla:'CAP', c1:'#C8102E', c2:'#111111' },
  { id:'rbb', nome:'Bragantino',    sigla:'RBB', c1:'#FFFFFF', c2:'#C8102E' },
  { id:'sao', nome:'São Paulo',     sigla:'SAO', c1:'#FFFFFF', c2:'#C8102E' },
  { id:'gre', nome:'Grêmio',        sigla:'GRE', c1:'#0D80BF', c2:'#111111' },
  { id:'int', nome:'Internacional', sigla:'INT', c1:'#E30613', c2:'#FFFFFF' },
  { id:'vit', nome:'Vitória',       sigla:'VIT', c1:'#E30613', c2:'#111111' },
  { id:'cfc', nome:'Coritiba',      sigla:'CFC', c1:'#00563F', c2:'#FFFFFF' },
  { id:'mir', nome:'Mirassol',      sigla:'MIR', c1:'#F6D300', c2:'#00693E' },
  { id:'rem', nome:'Remo',          sigla:'REM', c1:'#0B1F4B', c2:'#FFFFFF' },
  { id:'cha', nome:'Chapecoense',   sigla:'CHA', c1:'#00843D', c2:'#FFFFFF' },
];
