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
