# Zumbi Royale

Battle royale 3D de zumbis para jogar no navegador, sozinho com bots ou com amigos em salas.

## O que tem
- Gráficos com relevo por material, reflexos, poças, luz real dos lampiões, oclusão e brilho. Em Gráficos dá para escolher alto, médio ou leve; no automático o jogo baixa sozinho se o aparelho engasgar.
- As texturas de `public/tex.webp` são geradas por `tools/texturas.py`.
- 18 lutadores, cada um com ataque, super, dom e comemoração próprios (os mais novos: Cyclo, Medusa, Tankz, Zombryer e Cinira, a bruxa).
- Solo (10), duplas (5 times) e trios (4 times). Em equipe, quem cai volta em 12 s se alguém do time estiver de pé.
- Partida rápida com desconhecidos (salas públicas) e salas com código para amigos.
- Quatro mapas: cemitério, hospital, shopping e esgoto.
- Troféus, nível por personagem e visuais, guardados no próprio aparelho (`public/prog.js`).
- No celular: toque atira no alvo marcado, segurar atira sem parar, arrastar mira. Em Ajustes: mão, tamanho dos botões, vibração e tela cheia (`public/pad.js`).
- Mira automática, híbrida (com ajuda de força ajustável) ou manual, no celular e no computador. As regras ficam no fim de `public/sim.js`: nenhum modo muda alcance, dano ou recarga.
- No computador, as teclas de andar, atirar e super podem ser trocadas em Ajustes.
- Conversa por texto, reações e voz (`public/social.js`). Em equipe, a voz e as mensagens da partida vão só para o time: o servidor entrega apenas aos aparelhos indicados. O microfone exige HTTPS (ou localhost).

## Rodar no computador
Precisa do Node.js 18 ou mais novo.

    npm install
    npm start

Abra http://localhost:3000 (ou http://IP-DO-COMPUTADOR:3000 em outro aparelho do mesmo Wi-Fi).

## Publicar no Render
No Render: New > Blueprint > escolha este repositório > Apply. O arquivo `render.yaml` já traz a configuração.
Use uma única instância: as salas ficam na memória do servidor.

## Quem comanda a partida

Nas salas, o servidor (`partida.js`) roda as regras de `public/data.js` e `public/sim.js` e confere posição e tiros. Os aparelhos só mandam onde estão e quando atiram. No jogo só com bots, o próprio aparelho faz isso.

Testes: `npm install && npm test`.
