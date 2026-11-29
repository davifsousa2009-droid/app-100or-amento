# 🔨 Martelo FC

Jogo de leilão de jogadores de futebol para jogar com amigos, inspirado no 100pracada, com mecânicas próprias:

- **Fichas de Mercado:** quem gasta no leilão ganha poder. Mais de R$ 50 gastos dá 1 Ficha, e R$ 95 ou mais dá 2 (máximo de 2).
- **Proteger & Atacar (estilo PES):** a cada janela, você protege 1 jogador seu (grátis) e ataca 1 do rival (1 Ficha), às cegas. Se o ataque acertar, acontece uma troca forçada por um jogador da mesma posição.
- **Escalação livre:** você decide onde cada jogador atua, mas fora da posição de origem o overall cai.

> Status: **protótipo de conceito** (front-end puro, contra bots). Multiplayer e banco de dados ainda não existem.

## Como rodar

Abra o `index.html` no navegador. Ou, para servir localmente:

```bash
npx serve .
```

## Estrutura

```
index.html          página e layout
css/style.css       estilos
js/dados.js         lista de jogadores (vai vir do banco de dados)
js/app.js           regras: leilão, escalação, proteger & atacar
assets/fotos/       fotos dos jogadores
```

## Regras implementadas

| Regra | Como funciona |
|---|---|
| Saldo | R$ 100 por técnico, para montar 11 titulares |
| Sala | 5 a 20 técnicos (vagas completadas com bots) |
| Pool do leilão | técnicos × 11 + ~3% de margem (20 técnicos = 227 jogadores) |
| Ordem dos lotes | aleatória, com os craques espalhados entre os mais baratos |
| Lote | 20 s. Um lance nos últimos 3 s volta o relógio pra 5 s |
| Lances | lance inicial próprio de cada jogador, depois +1, +5, +10 ou valor digitado. Botão Passar |
| Lance máximo | saldo − R$ 1 por vaga que ainda falta no elenco |
| Time fechado | com 11 jogadores, o técnico sai do leilão |
| Sem comprador | vai pro time incompleto com o menor saldo |
| Fichas | > R$ 50 = 1 • ≥ R$ 95 = 2 (máximo de 2) |
| Proteger | 1 jogador por janela, grátis |
| Atacar | 1 jogador por janela, custa 1 Ficha. Troca forçada pela mesma posição. Jogador roubado fica imune |
| Fora de posição | penalidade de overall definida pela tabela `PEN` em `js/app.js` |

## Em definição

- **Estilo de jogo / tática:** o coração do projeto, para que o time de maior overall nem sempre vença.
- Simulação das partidas e formato do campeonato.
- Base completa de jogadores reais e a fórmula do lance inicial (overall + status/valor de mercado).

## Próximos passos (banco de dados e multiplayer)

1. Criar as tabelas `jogadores`, `salas`, `tecnicos`, `lances` e `elencos`.
2. Trocar a lista de `js/dados.js` por uma consulta ao banco.
3. Leilão em tempo real (ex.: Supabase Realtime ou Node.js + Socket.IO).
4. **Segurança:** todo lance, compra e ataque é validado no servidor. O navegador nunca decide saldo, Fichas nem vencedor do lote.

## Sobre as fotos

As fotos em `assets/fotos/` são de jogadores reais e têm direitos de imagem e autorais. Antes de tornar o projeto público ou comercial, use uma fonte licenciada. Se a foto estiver ausente, o jogo mostra as iniciais do jogador.
