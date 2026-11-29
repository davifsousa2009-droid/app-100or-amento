# app-100orçamento

Jogo de leilão de jogadores de futebol para jogar com amigos, inspirado no 100pracada, com mecânicas próprias:

- **Fichas de Mercado:** quem gasta no leilão ganha poder. Mais de R$ 50 gastos dá 1 Ficha, e R$ 95 ou mais dá 2 (máximo de 2).
- **Proteger & Atacar (estilo PES):** a cada janela, você protege 1 jogador seu (grátis) e ataca 1 do rival (1 Ficha), às cegas. Se o ataque acertar, acontece uma troca forçada por um jogador da mesma posição.
- **Escalação livre:** você decide onde cada jogador atua, mas fora da posição de origem o overall cai.

> Status: **protótipo** (front-end puro). As salas já funcionam entre abas do mesmo navegador. O multiplayer entre computadores chega com o banco de dados.

## Fluxo

1. **Início** (`#/`): Criar sala, Entrar numa sala aberta (com contador), Entrar com código e Como funciona. Mais abaixo fica **Crie a sua sala**, com um card por campeonato (Brasileirão disponível; Europa, Seleções e Lendas em breve). Cada card tem Criar sala, Salas públicas e Treinar contra bots.
2. **Monte sua sala** (`#/criar/br`), numa página própria:
   - nome do técnico, nome da sala e campeonato;
   - **tamanho do time:** 5 ou 11 em campo;
   - **formato:** pontos corridos, mata-mata ou os dois, com o número de rodadas calculado;
   - **técnicos na sala** (5 a 20), **jogadores no pool** por técnico (com o total de lotes) e **bots de treino**;
   - **quem pode entrar:** pública ou privada;
   - **overall:** à mostra ou escondido;
   - **formação**, com prévia no campinho (as de 5 incluem Retranca 3-1 e Tudo ou nada 1-3);
   - **Regras exclusivas:** Proteger & Atacar desligado, com 1 ou com 2 janelas, e tempo por lote. Também lista as regras fixas: Fichas, escalação livre com penalidade, lance inicial por status, anti-sniper, ordem imprevisível e jogador sem comprador.
3. **Entrar com código:** nome do técnico + código de 6 caracteres, ou o link de convite `#/entrar/CÓDIGO`. Se o campeonato já começou, a pessoa entra como **espectador**.
4. **Lobby** (`#/sala/CÓDIGO`):
   - mostra as configurações da sala, o código e os botões de copiar código e link;
   - o 👑 **admin** muda a visibilidade, as vagas e o tempo, adiciona bots, remove técnicos (quem foi removido não volta), passa a coroa e inicia a partida;
   - se o admin sair, a coroa passa pro próximo técnico humano.
5. **Partida** (`#/jogo/CÓDIGO`): leilão → escalação → Proteger & Atacar, seguindo a configuração da sala (5/11, overall, formação e janelas).

**Testar o multiplayer local:** abra o jogo em duas abas. Crie a sala numa delas e, na outra, entre com o código (ou cole o link de convite).

## Como rodar

Abra o `index.html` no navegador. Ou, para servir localmente:

```bash
npx serve .
```

## Estrutura

```
index.html          telas: início, salas abertas, criar sala, lobby, jogo e modais
css/app.css         todo o visual (identidade "prancheta do técnico")
js/dados.js         lista de jogadores (vai vir do banco de dados)
js/salas.js         criar/entrar/sair/admin. Hoje usa o localStorage, depois vira Supabase
js/telas.js         navegação e interface das telas
js/app.js           regras: leilão, escalação, proteger & atacar
assets/fotos/       fotos dos jogadores
assets/fonts/       fontes Saira e Caveat (licença OFL), servidas pelo próprio projeto
```

## Identidade visual

- **Logo:** um martelo de leilão desenhado em SVG (`index.html`), nas cores do site. Também é o favicon.
- **Cores:** o fundo é verde #06402B. Os botões são #008000 com texto branco. O verde-menta #8FE3B4 marca seleção, foco e progresso, o amarelo #F2C230 marca dinheiro, Fichas e overall, e o vermelho #FF6B5E marca ataque e alertas.
- **Fonte:** Saira (variável, licença OFL), servida pelo próprio projeto. Títulos, preços e números usam a versão condensada e itálica. O texto usa a largura normal.
- **Ilustração:** a prancheta do técnico na tela inicial, com anotações em Caveat. É a única animação automática do site.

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
