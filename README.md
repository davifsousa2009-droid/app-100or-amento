# 🔨 Martelo FC

Jogo de leilão de jogadores de futebol para jogar com amigos, inspirado no 100pracada, com mecânicas próprias:

- **Fichas de Mercado:** quem gasta no leilão ganha poder. Mais de R$ 50 gastos dá 1 Ficha, e R$ 95 ou mais dá 2 (máximo de 2).
- **Proteger & Atacar (estilo PES):** a cada janela, você protege 1 jogador seu (grátis) e ataca 1 do rival (1 Ficha), às cegas. Se o ataque acertar, acontece uma troca forçada por um jogador da mesma posição.
- **Escalação livre:** você decide onde cada jogador atua, mas fora da posição de origem o overall cai.

> Status: **protótipo** (front-end puro). As salas já funcionam entre abas do mesmo navegador. O multiplayer entre computadores chega com o banco de dados.

## Fluxo

1. **Início:** Criar sala • Entrar numa sala aberta (com contador) • Entrar com código • Como funciona.
2. **Criar sala:** nome, pública ou privada, de 5 a 20 técnicos, tempo por lote (10/15/20 s). Quem cria é o 👑 **admin**.
3. **Entrar com código:** nome do técnico + código de 6 caracteres. Também dá pra entrar pelo link de convite (`?sala=CÓDIGO`). Se o campeonato já começou, a pessoa entra como **espectador**.
4. **Sala de espera (lobby):** código grande com botões de copiar código e link, lista de técnicos e vagas.
   - O admin configura a sala, adiciona bots ou completa com bots, remove técnicos (quem foi removido não volta), passa a coroa e inicia a partida.
   - Se o admin sair, a coroa passa pro próximo técnico humano.
5. **Partida:** leilão → escalação → Proteger & Atacar.

**Testar o multiplayer local:** abra o jogo em duas abas. Crie a sala numa delas e, na outra, entre com o código (ou cole o link de convite).

## Como rodar

Abra o `index.html` no navegador. Ou, para servir localmente:

```bash
npx serve .
```

## Estrutura

```
index.html          telas: início, salas abertas, criar sala, lobby, jogo e modais
css/style.css       estilos da partida (tema escuro)
css/telas.css       estilos de início, salas e lobby (tema claro)
js/dados.js         lista de jogadores (vai vir do banco de dados)
js/salas.js         criar/entrar/sair/admin. Hoje usa o localStorage, depois vira Supabase
js/telas.js         navegação e interface das telas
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

1. Criar as tabelas `jogadores`, `salas`, `tecnicos`, `lances` e `elencos`. Reescrever **só** o `js/salas.js` usando o Supabase (as telas não mudam).
2. Trocar a lista de `js/dados.js` por uma consulta ao banco.
3. Leilão em tempo real (ex.: Supabase Realtime ou Node.js + Socket.IO).
4. **Segurança:** todo lance, compra e ataque é validado no servidor. O navegador nunca decide saldo, Fichas nem vencedor do lote.
   As ações de admin (remover, configurar, iniciar) e a entrada por código também precisam ser checadas no servidor, por exemplo com Row Level Security no Supabase. Hoje essa checagem só existe no navegador.
5. Presença online, pra remover técnicos que fecharam a aba, e transmissão ao vivo pros espectadores.

## Sobre as fotos

As fotos em `assets/fotos/` são de jogadores reais e têm direitos de imagem e autorais. Antes de tornar o projeto público ou comercial, use uma fonte licenciada. Se a foto estiver ausente, o jogo mostra as iniciais do jogador.
