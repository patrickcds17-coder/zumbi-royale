'use strict';
// ---------- Modo história: "O Último Sino" ----------
const Story = (() => {
  const $ = id => document.getElementById(id), KEY = 'zr-historia';
  const HERO = CH.length; // o herói só entra na lista de lutadores enquanto o modo história está aberto
  const [ZE, FLE, BAR, CUT, SOM, BRA, BREU, RUBI, BIA, TON, GOS, CIDA, PIP, CYC, MED, TAN, ZOM, CIN] = CH.map((_, i) => i);

  // ---------- Estilos e armas ----------
  const STYLES = {
    atirador: { n: 'Atirador', d: 'Luta de longe. Mais alcance, menos vida.', hp: 4600, spd: 5.9, re: 1.35, vig: 1.05, sup: 'Chuva de chumbo: 12 tiros que atravessam', sp: CH[BIA].sp, weapons: ['rifle', 'escopeta', 'besta'] },
    corpo: { n: 'Corpo a corpo', d: 'Aguenta pancada e bate forte de perto.', hp: 6400, spd: 5.85, re: 1.1, vig: 1, pas: 'armor', sup: 'Pião de aço: gira cortando tudo em volta', sp: CH[FLE].sp, weapons: ['espada', 'machado', 'martelo'] },
    veloz: { n: 'Veloz', d: 'O mais rápido. Rouba vida a cada golpe.', hp: 5800, spd: 7.1, re: .8, vig: 1.3, pas: 'leech', sup: 'Sumiço: salta e fica invisível', sp: CH[BREU].sp, weapons: ['adagas', 'garras', 'pistolas'] },
  };
  const WEAPONS = {
    rifle: { n: 'Rifle de caça', d: 'Um tiro forte e muito longo', cd: .55, atk: { n: 1, spread: 0, sp: 32, rg: 15, d: 1300, r: .4, vis: 'nail' } },
    escopeta: { n: 'Escopeta', d: 'Vários chumbos, arrasa de perto', cd: .5, atk: { n: 5, spread: .55, sp: 20, rg: 8.5, d: 420, r: .3, vis: 'nail' } },
    besta: { n: 'Besta', d: 'Virote que atravessa os inimigos', cd: .45, atk: { n: 1, spread: 0, sp: 24, rg: 12.5, d: 1000, r: .5, pierce: 1, vis: 'nail' } },
    espada: { n: 'Espada do sino', d: 'O 3º golpe vira um giro', cd: .32, atk: { arc: 2.1, combo: 1, n: 1, rg: 3.7, d: 960, r: .4, step: 1.2, vis: 'slash' } },
    machado: { n: 'Machado duplo', d: 'Golpe pesado com avanço', cd: .55, atk: { arc: 1.7, n: 1, rg: 3.9, d: 1400, r: .4, step: 1.8, vis: 'slash' } },
    martelo: { n: 'Martelo de guerra', d: 'Esmaga uma área e empurra', cd: .6, atk: { arc: 2, smash: 1.8, n: 1, rg: 4.2, d: 1250, r: .4, knock: 1, vis: 'hammer' } },
    adagas: { n: 'Adagas gêmeas', d: 'Golpes relâmpago com avanço', cd: .2, atk: { arc: 1.8, n: 1, rg: 3.5, d: 960, r: .4, step: 1.5, vis: 'slash' } },
    garras: { n: 'Garras de ferro', d: 'Rápidas, e o alvo fica lento', cd: .24, atk: { arc: 1.9, n: 1, rg: 3.6, d: 900, r: .4, step: 1.4, slow: .7, vis: 'punch' } },
    pistolas: { n: 'Pistolas gêmeas', d: 'Rajada curta atirando em movimento', cd: .32, atk: { n: 4, spread: .08, sp: 24, rg: 10, d: 290, r: .26, gap: .06, vis: 'nail' } },
  };
  const UPS = [['vida', 'Vida', '+8% de vida'], ['forca', 'Força', '+8% de dano'], ['passo', 'Agilidade', '+3% de velocidade'], ['folego', 'Fôlego', 'recarrega 7% mais rápido']];
  const RELICS = [['🎃', 'Lanterna de Abóbora', 'Mostra o caminho no escuro do castelo'], ['🗝️', 'Chave de Osso', 'Abre o portão dos mortos'], ['👁️', 'Olho de Vidro', 'Enxerga o que o castelo esconde'], ['⚙️', 'Núcleo de Aço', 'Move a ponte levadiça'], ['🐍', 'Mecha Viva', 'Corta as correntes amaldiçoadas'], ['🔔', 'Sino de Prata', 'A única voz que o Apocalipse escuta']];
  const ACTS = ['Ato 1: O cemitério que acordou', 'Ato 2: O hospital sem médicos', 'Ato 3: O shopping das ilusões', 'Ato 4: Debaixo da cidade', 'Ato 5: O Castelo Vértebra'];

  // ---------- A história ----------
  // f: inimigos [lutador, vida, dano] · h: zumbis da horda ao mesmo tempo · t: segundos para a 3ª estrela · ch: escolha de conversa
  // linhas: [quem, fala]; quem = número do lutador, 'eu' (herói) ou 'n' (narração)
  const S_ = [
    { act: 0, n: 'O ladrão de cérebros', map: 0, seed: 11, h: 3, t: 70, f: [[ZE, .55, .45]],
      in: [['n', 'Cem noites atrás, o sino do Castelo Vértebra tocou treze vezes. Quem estava morto levantou. Quem estava vivo aprendeu a correr.'], ['n', 'Você carrega a única herança da sua avó: uma caixinha que toca a mesma melodia daquele sino.'], [ZE, 'Ei! Essa musiquinha... Desliga isso. Faz minha cabeça oca doer.'], ['eu', 'Só quero passar. Preciso chegar ao castelo.'], [ZE, 'Castelo? Ninguém volta do castelo. Melhor virar meu jantar aqui mesmo, é mais rápido.']],
      ch: { q: 'Zé Miolo bloqueia a passagem.', a: [['Conversar: "Não quero te machucar."', 'Que gentil... Vou comer você com carinho, então.', { hm: .85 }], ['Provocar: "Você nem tem miolo."', 'AGORA FOI PESSOAL!', { dm: 1.15, xp: 1.3 }]] },
      mid: [ZE, 'Turma! Acorda todo mundo, tem comida fresca!'],
      out: [[ZE, 'Tá bom, tá bom... Escuta: essa melodia. Uma velhinha cantava isso pra uma moça na fogueira.'], ['eu', 'Que moça?'], [ZE, 'A que está sentada no trono agora. Procure o Pipoco. Ele tem uma lanterna que acha o caminho.']] },
    { act: 0, n: 'Flechas no portão', map: 0, seed: 27, h: 4, t: 80, f: [[SOM, .65, .5]],
      in: [[SOM, 'Parado. Mais um passo e você ganha um furo novo.'], ['eu', 'Não sou saqueador.'], [SOM, 'Todos dizem isso. Depois abrem os túmulos dos meus irmãos atrás de ouro.'], [SOM, 'Eu jurei: ninguém passa por este portão.']],
      ch: { q: 'O arco de Sombra está apontado para você.', a: [['Mostrar as mãos vazias', 'Mãos vazias... Vou atirar só pra aleijar.', { dm: .85 }], ['Avançar sem medo', 'Corajoso. Os corajosos dão bons alvos.', { hm: 1.15, xp: 1.3 }]] },
      mid: [SOM, 'Você luta como quem protege, não como quem rouba...'],
      out: [[SOM, 'Você poderia ter quebrado os túmulos. Não quebrou.'], [SOM, 'O espantalho da colina guarda o fogo. Cuidado: ele explode quando fica nervoso. E ele vive nervoso.']] },
    { act: 0, n: 'O guardião da lanterna', map: 0, seed: 43, h: 5, t: 90, relic: 0, f: [[PIP, .8, .55]],
      in: [[PIP, 'BOA NOITE! Veio pela lanterna? Todo mundo vem pela lanterna. Ninguém vem me visitar.'], ['eu', 'Preciso dela para acabar com isso tudo.'], [PIP, 'Acabar? Mas quando eu era só um espantalho ninguém olhava pra mim. Agora os mortos me aplaudem!'], [PIP, 'Se o apocalipse acabar, eu volto a ser palha. NÃO VAI ACABAR!']],
      ch: { q: 'Pipoco treme de raiva.', a: [['"Eu venho te visitar depois."', '...Promete? Não! É truque!', { hm: .8 }], ['"Você é só um monte de palha."', 'PALHA COM PÓLVORA!', { dm: 1.2, xp: 1.4 }]] },
      mid: [PIP, 'Foguete de abóbora, edição de colecionador!'],
      out: [[PIP, 'Leva... Eu só queria que alguém ficasse.'], ['eu', 'Quando o sol voltar, as pessoas voltam para os campos. E os campos precisam de guardião.'], [PIP, 'Guardião... É. Eu gosto disso.']] },

    { act: 1, n: 'A canja e a frigideira', map: 1, seed: 8, h: 4, t: 90, f: [[CIDA, .85, .6]],
      in: [['n', 'No hospital, uma senhora transformou a emergência em abrigo. As janelas estão pregadas por dentro.'], [CIDA, 'Fora daqui! Tenho doze crianças nesse corredor e nenhum mordido entra.'], ['eu', 'Não fui mordido. Olha o meu braço.'], [CIDA, 'O último que disse isso comeu meu enfermeiro. Vira pra cá que a frigideira vai examinar!']],
      ch: { q: 'Dona Cida levanta a frigideira.', a: [['"A senhora está certa em desconfiar."', 'Educado. Bato mais devagar.', { dm: .85 }], ['"Saia da frente, vovó."', 'VOVÓ É A SUA!', { dm: 1.2, xp: 1.35 }]] },
      mid: [CIDA, 'Hora da canja! Ninguém luta de barriga vazia.'],
      out: [[CIDA, 'Mordido não pede desculpa quando bate. Você pediu.'], [CIDA, 'A chave do portão dos mortos estava no necrotério... até aquela coisa verde engolir o armário inteiro.']] },
    { act: 1, n: 'A fome verde', map: 1, seed: 19, h: 4, t: 95, relic: 1, f: [[GOS, 1, .65]],
      in: [[GOS, 'BLUURP. Armário crocante. Chave crocante. Você... parece macio.'], ['eu', 'Devolve a chave.'], [GOS, 'Gosma guarda tudo na barriga. Na barriga ninguém perde. Papai perdeu Gosma. Gosma não perde nada.']],
      ch: { q: 'A barriga de Gosma ronca.', a: [['"Não vou te abandonar. Só quero a chave."', 'Gosma... confuso.', { hm: .85 }], ['"Vou abrir essa barriga."', 'GOSMA BRAVO!', { dm: 1.15, xp: 1.3 }]] },
      mid: [GOS, 'Banho de ácido! Banho pra todo mundo!'],
      out: [['n', 'Gosma soluça tão forte que a Chave de Osso voa pela sala.'], [GOS, 'Fica. Mas volta pra dizer tchau. Ninguém volta pra dizer tchau.']] },
    { act: 1, n: 'O olho que viu tudo', map: 1, seed: 31, h: 5, t: 100, relic: 2, f: [[CYC, 1.05, .7]],
      in: [[CYC, 'Eu vi você nascer. Vi sua avó chorar. Vi as tochas.'], ['eu', 'Que tochas?'], [CYC, 'As da praça. A cidade queimou uma moça chamada Cinira porque ela curava sem pedir licença aos médicos daqui.'], [CYC, 'Depois vieram a mim. Abriram minha cabeça para eu nunca mais fechar o olho. Os vivos não merecem amanhecer.']],
      ch: { q: 'O olho de Cyclo não pisca.', a: [['"Nem todos os vivos seguraram tochas."', 'Sua avó não segurou. É verdade. Lute, e eu decido.', { hm: .85 }], ['"Você virou o monstro que queriam."', 'CALADO!', { dm: 1.2, xp: 1.4 }]] },
      mid: [CYC, 'Não há parede entre mim e você!'],
      out: [[CYC, 'Leve meu olho de vidro. Com ele eu fingia ser gente.'], [CYC, 'Sua avó tentou apagar a fogueira com as próprias mãos. Essa música... era o que ela cantava para Cinira não sentir medo.']] },

    { act: 2, n: 'O show tem que continuar', map: 2, seed: 5, h: 3, t: 110, f: [[RUBI, .95, .6], [ZOM, .75, .55]],
      in: [[RUBI, 'Meu público chegou! Senta, cala e bate palma. Sair antes do fim é falta de educação.'], ['eu', 'Não tenho tempo para show.'], [ZOM, 'Opa, desculpa, eu tropecei no cabo de som e... apaguei a luz... e o alarme tocou...'], [RUBI, 'ZOMBRYER! E você, visita: vai pagar o ingresso em pedaços!']],
      ch: { q: 'Rubi espera aplausos.', a: [['Aplaudir com vontade', 'Finalmente alguém com bom gosto! Vou gritar baixinho.', { dm: .85 }], ['"Já ouvi melhores."', 'SEGURANÇA! MICROFONE! SANGUE!', { dm: 1.15, xp: 1.4 }]] },
      mid: [ZOM, 'Foi sem querer! Tudo o que eu jogo é sem querer!'],
      out: [[RUBI, 'O elevador leva ao subsolo. A garota dos pregos se trancou lá com aquela lata velha.'], [ZOM, 'Eu ia ajudar, mas aí eu ajudaria, e ninguém quer isso.']] },
    { act: 2, n: 'A mecânica desconfiada', map: 2, seed: 17, h: 5, t: 100, f: [[BIA, 1.25, .7]],
      in: [[BIA, 'Mais um atrás do Núcleo? O Tankz é MEU problema. Eu montei ele.'], ['eu', 'Preciso do núcleo para baixar a ponte do castelo.'], [BIA, 'Tirar o núcleo desliga o Tankz para sempre. Foi o primeiro amigo que eu fiz depois que tudo caiu.'], [BIA, 'Passa por cima dos meus pregos, então.']],
      ch: { q: 'Bia engatilha a pistola de pregos.', a: [['"Tem outro jeito de salvar ele?"', '...Talvez. Mas primeiro quero ver se você aguenta.', { hm: .85 }], ['"Ele é uma máquina, não um amigo."', 'Repete. REPETE!', { dm: 1.2, xp: 1.4 }]] },
      mid: [BIA, 'Mochila cheia, paciência vazia!'],
      out: [[BIA, 'Você não é ruim. Só é teimoso, igual a mim.'], [BIA, 'Se o sino tocar de novo, a maldição sai de dentro dele. Talvez eu possa religar meu amigo sem o núcleo. Vai. Mas seja rápido: ele já acordou.']] },
    { act: 2, n: 'Ferro possuído', map: 2, seed: 29, h: 4, t: 110, relic: 3, f: [[TAN, 1.35, .75]],
      in: [[TAN, 'ALVO DETECTADO. PROTEGER BIA. PROTEGER... PRO-TE... DESTRUIR.'], [BIA, 'Não é ele falando! É a voz do castelo dentro dele!'], [TAN, 'A CARNE QUEIMOU A RAINHA. A CARNE SERÁ ESMAGADA.']],
      ch: { q: 'Os olhos de Tankz piscam entre azul e vermelho.', a: [['Chamar pelo nome que Bia deu', 'T-TANKZ... ESCUTA... LENTO...', { hm: .85, dm: .9 }], ['Mirar no núcleo', 'MODO DE GUERRA ATIVADO.', { dm: 1.15, xp: 1.35 }]] },
      mid: [TAN, 'TERREMOTO. EM. TRÊS. DOIS.'],
      out: [[TAN, '...Bia? Estava escuro.'], [BIA, 'Leva o núcleo. Eu seguro ele aqui. E... obrigada por não ter terminado o serviço.']] },

    { act: 3, n: 'Mão leve', map: 3, seed: 3, h: 6, t: 100, f: [[BREU, 1.3, .7]],
      in: [['n', 'No esgoto, alguma coisa rápida arranca a lanterna do seu cinto.'], [BREU, 'Hihihi! Brilha! Agora é meu!'], ['eu', 'Devolve!'], [BREU, 'Gente me prendeu em gaiola. Gente me deu choque. Macaco agora pega o que quiser de gente.']],
      ch: { q: 'Breu balança a sua lanterna.', a: [['Oferecer comida em troca', 'Banana velha! ...Boa. Brigo só um pouco.', { hm: .85 }], ['Correr atrás dele', 'Pega-pega! Macaco nunca perde!', { dm: 1.1, xp: 1.3 }]] },
      mid: [BREU, 'Sumiu! Hihihi! Achou não!'],
      out: [[BREU, 'Toma. Você não trouxe gaiola.'], [BREU, 'Rainha de cobra mora no fundo. Grandão não deixa ninguém passar. Boa sorte, gente.']] },
    { act: 3, n: 'O porteiro', map: 3, seed: 14, h: 4, t: 115, f: [[TON, 1.25, .75]],
      in: [[TON, 'Fraco não passa.'], ['eu', 'Quem disse que sou fraco?'], [TON, 'Tonhão disse. Lá no fundo tem a Rainha. Fraco que vai lá vira estátua. Tonhão já carregou muitas estátuas.'], [TON, 'Então Tonhão quebra você antes. É por bem.']],
      ch: { q: 'Tonhão estala os punhos.', a: [['"Testa minha força, então."', 'Gostei. Luta limpa.', { xp: 1.2 }], ['Tentar passar de fininho', 'COVARDE NÃO PASSA MESMO!', { dm: 1.15, xp: 1.35 }]] },
      mid: [TON, 'Bom soco. De novo!'],
      out: [[TON, 'Forte. Pode passar.'], [TON, 'Não quebra a Rainha. Ela também só quer que parem de olhar com nojo.']] },
    { act: 3, n: 'A rainha de pedra', map: 3, seed: 23, h: 5, t: 120, relic: 4, f: [[MED, 1.4, .8]],
      in: [[MED, 'Feche os olhos ou abra a boca para se despedir.'], ['eu', 'Preciso de uma mecha do seu cabelo.'], [MED, 'Meu cabelo? Cortaram meu cabelo na praça, no mesmo dia das tochas. Disseram que eu era irmã da bruxa.'], [MED, 'Eu era. E você veio matar minha irmã.']],
      ch: { q: 'As serpentes de Medusa sibilam.', a: [['"Vim acabar com a dor dela."', 'Palavras bonitas. Prove com o corpo.', { hm: .85 }], ['"Sua irmã está matando o mundo."', 'O MUNDO A MATOU PRIMEIRO!', { dm: 1.2, xp: 1.4 }]] },
      mid: [MED, 'Furacão! Venha para perto, venha!'],
      out: [['n', 'Medusa corta uma mecha com as próprias mãos.'], [MED, 'Se existe um jeito de ela descansar sem ser queimada outra vez... faça desse jeito.']] },
    { act: 3, n: 'A forja do sino', map: 3, seed: 37, h: 6, t: 125, relic: 5, f: [[BRA, 1.55, .8]],
      in: [[BRA, 'Sino de prata, é? Eu fundi o primeiro. O que tocou treze vezes.'], ['eu', 'Foi você?'], [BRA, 'Os senhores da cidade pagaram para anunciar a fogueira. Eu não perguntei quem ia queimar.'], [BRA, 'Não forjo outro sem saber se a mão que toca é firme. Aguente meu martelo!']],
      ch: { q: 'Mestre Brasa aquece o martelo.', a: [['"Todo mundo pode consertar o que fez."', 'Hm. Bato sem maçarico.', { dm: .85 }], ['"A culpa é sua."', 'EU SEI QUE É!', { dm: 1.2, xp: 1.45 }]] },
      mid: [BRA, 'Segure o calor! O metal bom nasce assim!'],
      out: [['n', 'A noite inteira o martelo canta. De manhã, o Sino de Prata está pronto.'], [BRA, 'Agora você tem as seis relíquias. O castelo vai sentir o seu cheiro.']] },

    { act: 4, n: 'A ponte levadiça', map: 0, seed: 71, h: 6, t: 110, castle: 1, f: [[FLE, 1.9, .85]],
      in: [['n', 'O Núcleo de Aço gira. A ponte desce rangendo. No meio dela, um cavaleiro pequeno com uma flecha atravessada no crânio.'], [FLE, 'ALTO! Sou Sir Flechado, e jurei defender esta ponte!'], ['eu', 'Você jurou a quem?'], [FLE, 'À moça que tirou a minha dor quando ninguém mais quis. Um cavaleiro não esquece!']],
      ch: { q: 'Sir Flechado ergue a espada.', a: [['Fazer uma reverência', 'Um adversário educado! Em guarda!', { hm: .9 }], ['"Saia, tampinha."', 'TAMPINHA?! MORRA DUAS VEZES!', { dm: 1.15, xp: 1.35 }]] },
      mid: [FLE, 'Um cavaleiro levanta quantas vezes for preciso!'],
      out: [[FLE, 'Meu juramento era protegê-la. Talvez protegê-la seja deixar você passar.']] },
    { act: 4, n: 'O carrasco', map: 0, seed: 83, h: 7, t: 115, castle: 1, f: [[CUT, 1.55, .85]],
      in: [[CUT, 'Eu acendi a fogueira.'], ['eu', '...'], [CUT, 'Era o meu trabalho. Cem noites ela me faz repetir: levanta, corta, levanta. Não consigo parar as mãos.'], [CUT, 'Me pare. Ou eu paro você.']],
      ch: { q: 'As mãos de Cutelo tremem.', a: [['"Eu paro você. Descanse."', 'Por favor...', { hm: .85 }], ['"Você merece cada noite."', 'ENTÃO SOFRA COMIGO!', { dm: 1.2, xp: 1.45 }]] },
      mid: [CUT, 'O cutelo volta! Ele sempre volta!'],
      out: [[CUT, 'As mãos... pararam. Diga a ela que eu sinto muito. Ela não me deixa dizer.']] },
    { act: 4, n: 'O senhor do castelo', map: 2, seed: 97, h: 5, t: 130, castle: 1, f: [[BAR, 1.9, .9]],
      in: [[BAR, 'Então é você que anda roubando as minhas relíquias.'], ['eu', 'Foi você quem mandou queimá-la.'], [BAR, 'Assinei a ordem. A cidade pedia um culpado pela peste e eu entreguei um.'], [BAR, 'Agora os mortos me obedecem. Um reino que não come, não reclama e não envelhece. Por que eu ia querer o amanhecer?']],
      ch: { q: 'O Barão ri no trono.', a: [['"O povo vai saber a verdade."', 'Que povo? Olhe em volta.', { xp: 1.2 }], ['"Seu reino acaba hoje."', 'Venha buscar a coroa!', { dm: 1.15, xp: 1.4 }]] },
      mid: [BAR, 'MURALHA! Ninguém toca no senhor destas terras!'],
      out: [[BAR, 'Idiota... Eu nunca mandei nela. Eu só a deixava acreditar que ninguém no mundo sentia remorso.'], ['n', 'A porta da torre se abre. O Olho de Vidro mostra a escada. A Lanterna ilumina o resto.']] },
    { act: 4, n: 'O último sino', map: 0, seed: 113, h: 5, t: 160, castle: 1, f: [[CIN, 2.5, .8]],
      in: [[CIN, 'Essa caixinha... Quem te deu isso?'], ['eu', 'Minha avó. Ela cantava para você.'], [CIN, 'Ela foi a única. A única! E não foi o bastante. O fogo não parou por causa de uma canção.'], [CIN, 'Cada morto que anda é um grito meu. Você quer que eu me cale? Venha me calar!']],
      ch: { q: 'Cinira flutua sobre as cinzas.', a: [['Abrir a caixinha de música', 'Pare... essa música... me enfraquece...', { hm: .85, dm: .9 }], ['Erguer a arma sem dizer nada', 'Como todos os outros.', { xp: 1.4 }]] },
      mid: [CIN, 'Levantem! Todos vocês, LEVANTEM!'], phases: 1,
      out: [['n', 'Cinira cai de joelhos. As seis relíquias brilham juntas. O Coração do Apocalipse bate nas mãos dela.'], [CIN, 'Acabe com isso.']],
      end: { q: 'O Sino de Prata está na sua mão.', a: [['Tocar a melodia e perdoar', [['n', 'Você toca a melodia da sua avó. Treze notas. Desta vez, não é um chamado: é uma despedida.'], [CIN, 'Alguém... pediu desculpa.'], ['n', 'Cinira adormece. Por toda a cidade os mortos deitam em paz. Pipoco volta ao campo, Bia religa o amigo, Dona Cida abre as janelas.'], ['n', 'O sol nasce. FIM.']]], ['Quebrar o Coração do Apocalipse', [['n', 'Você esmaga o Coração com o Sino. A torre inteira grita e desaba.'], [CIN, 'Não esqueçam o que fizeram comigo.'], ['n', 'Os mortos caem de uma vez. O apocalipse acabou, mas a cidade terá de viver com a própria culpa.'], ['n', 'O sol nasce. FIM.']]]] } },
  ];

  // ---------- Progresso salvo no aparelho ----------
  const blank = () => ({ look: Hero.fix({ sex: 1, skin: 1, topC: 1, legs: 4 }), name: 'Alex', style: 'corpo', weapon: 'espada', made: 0, stage: 0, xp: 0, ups: {}, stars: [], badges: [], ends: 0 });
  let d = blank();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && STYLES[s.style]) { d = { ...d, ...s, look: Hero.fix(s.look), name: String(s.name || 'Alex').slice(0, 12), ups: s.ups || {}, stars: Array.isArray(s.stars) ? s.stars : [], badges: Array.isArray(s.badges) ? s.badges : [] }; d.stage = clamp(d.stage | 0, 0, S_.length); if (!STYLES[d.style].weapons.includes(d.weapon)) d.weapon = STYLES[d.style].weapons[0]; }
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const need = n => 130 * n * (n + 1); // experiência total para chegar ao nível n+1
  const level = () => { let n = 1; while (d.xp >= need(n)) n++; return n; };
  const upsUsed = () => UPS.reduce((a, u) => a + (d.ups[u[0]] | 0), 0), pending = () => level() - 1 - upsUsed();
  const tier = () => { const n = level(); return n >= 10 ? 3 : n >= 6 ? 2 : n >= 3 ? 1 : 0; };
  const relics = () => S_.filter((s, i) => s.relic !== undefined && i < d.stage).map(s => s.relic);

  // ---------- O herói como lutador ----------
  let def = null;
  function mount() { // põe (ou atualiza) o herói na lista de lutadores
    const st = STYLES[d.style], w = WEAPONS[d.weapon];
    const c = { name: d.name, short: d.name, kind: 'Sobrevivente', role: w.n, sup: st.sup, gift: '', pas: st.pas, color: '#ffc629', hp: st.hp, spd: st.spd, re: st.re, vig: st.vig, cd: w.cd, sz: .9, atk: { ...w.atk, rand: undefined }, sp: st.sp };
    if (def) Art.drop(def);
    def = Hero.make(d.look, d.weapon, tier()); CH[HERO] = c; Art.DEF[HERO] = def; V.forget(HERO);
  }
  function unmount() { if (CH.length > HERO) { CH.length = HERO; Art.DEF.length = HERO; Art.drop(def); def = null; V.forget(HERO); } }

  // ---------- Telas ----------
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const btn = (text, fn, cls = '') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = () => { Snd.init(); Snd.play('ui'); fn(); }; return b; };
  let root, box, screen = '', stage = null; // stage: quem está em cena na conversa
  function panel(name, cls = '') { screen = name; stage = null; root.className = cls; root.hidden = false; box.replaceChildren(); box.scrollTop = 0; V.menuShift = name === 'criar' && innerWidth > innerHeight ? .2 : 0; return box; }
  const add = (...n) => box.append(...n);
  const row = (...n) => { const r = el('div', 'srow'); r.append(...n); return r; };
  const toMenu = () => { root.hidden = true; ZRUI.show('menu'); };

  function open() { mount(); ZRUI.show('story'); d.made ? map() : create(); }

  // criador do personagem
  let redraw = 0;
  function create(tab = 0) {
    panel('criar', 'side');
    const remount = () => { clearTimeout(redraw); redraw = setTimeout(() => { if (screen === 'criar') mount(); }, 120); };
    const tabs = ['Corpo', 'Roupa', 'Combate'], bar = el('div', 'stabs');
    tabs.forEach((t, i) => { const b = btn(t, () => create(i)); b.setAttribute('aria-pressed', i === tab); bar.append(b); });
    add(el('h2', '', 'Crie seu sobrevivente'), bar);
    const pick = (label, k, colors) => {
      const g = el('div', 'spick'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label);
      Hero.OPT[k].forEach((v, i) => { const b = btn(colors ? '' : v, () => { d.look[k] = i; [...g.children].forEach((x, j) => x.setAttribute('aria-pressed', j === i)); save(); remount(); }, colors ? 'dot' : ''); if (colors) { b.style.background = v; b.setAttribute('aria-label', label + ' ' + (i + 1)); } b.setAttribute('aria-pressed', d.look[k] === i); g.append(b); });
      add(el('h3', '', label), g);
    };
    if (tab === 0) {
      const name = el('input'); name.value = d.name; name.maxLength = 12; name.setAttribute('aria-label', 'Nome do personagem'); name.oninput = () => { d.name = name.value.trim().slice(0, 12) || 'Alex'; CH[HERO].name = CH[HERO].short = d.name; save(); };
      add(el('h3', '', 'Nome'), name); pick('Sexo', 'sex'); pick('Pele', 'skin', 1); pick('Cabelo', 'hair'); pick('Cor do cabelo', 'hairC', 1); pick('Olhos', 'eyes', 1); pick('Rosto', 'face');
    } else if (tab === 1) {
      pick('Parte de cima', 'top'); pick('Cor de cima', 'topC', 1); pick('Cor da calça', 'legs', 1); pick('Calçado', 'boots'); pick('Acessório', 'extra');
    } else {
      add(el('h3', '', 'Estilo de luta'));
      for (const [k, s] of Object.entries(STYLES)) { const b = btn('', () => { if (d.style !== k) { d.style = k; d.weapon = s.weapons[0]; save(); mount(); create(2); } }, 'scard'); b.setAttribute('aria-pressed', d.style === k); b.append(el('b', '', s.n), el('small', '', s.d), el('small', '', 'Poder: ' + s.sup)); add(b); }
      add(el('h3', '', 'Arma principal'));
      for (const k of STYLES[d.style].weapons) { const w = WEAPONS[k], b = btn('', () => { d.weapon = k; save(); mount(); create(2); }, 'scard'); b.setAttribute('aria-pressed', d.weapon === k); b.append(el('b', '', w.n), el('small', '', w.d)); add(b); }
    }
    add(row(btn('Voltar', () => d.made ? map() : toMenu()), tab < 2 ? btn('Próximo', () => create(tab + 1), 'go') : btn(d.made ? 'Salvar' : 'Começar a jornada', () => { const first = !d.made; d.made = 1; save(); mount(); first ? talk([['n', `${d.name}, o mundo acabou há cem noites. Em algum lugar do Castelo Vértebra, alguma coisa mantém os mortos de pé.`], ['n', 'Junte as seis relíquias, entre no castelo e traga o amanhecer de volta.']], map) : map(); }, 'go')));
  }

  // mapa da jornada
  function map() {
    clearScene(); mount(); ZRUI.show('story'); panel('mapa', 'full');
    const n = level(), a = need(n - 1), head = el('div', 'shead');
    const bar = el('i'); const fill = el('b'); fill.style.width = (d.xp - a) / (need(n) - a) * 100 + '%'; bar.append(fill);
    head.append(el('h2', '', 'O Último Sino'), el('p', '', `${d.name} · ${STYLES[d.style].n} · Nível ${n} · ★ ${d.stars.reduce((x, y) => x + (y | 0), 0)}/${S_.length * 3}`), bar);
    add(head, row(btn('Menu', toMenu), btn('Personagem', () => create(0)), btn('Troféus', trophies)));
    if (pending() > 0) add(btn(`Evoluir (${pending()})`, evolve, 'go'));
    const rel = el('div', 'srelics'); const have = relics();
    RELICS.forEach((r, i) => { const s = el('span', have.includes(i) ? 'on' : '', have.includes(i) ? r[0] : '?'); s.title = have.includes(i) ? r[1] : 'Relíquia escondida'; rel.append(s); });
    add(el('p', 'shint', `Relíquias: ${have.length} de 6`), rel);
    let current = null;
    S_.forEach((s, i) => {
      if (!i || S_[i - 1].act !== s.act) add(el('h3', '', ACTS[s.act]));
      const done = i < d.stage, now = i === d.stage, b = btn('', () => brief(i), 'sstage' + (done ? ' done' : now ? ' now' : ' lock')); b.disabled = !done && !now;
      const faces = el('span', 'sfaces'); for (const [c] of s.f) faces.append(face(done || now ? c : -1));
      const t = el('span', 'stext'); t.append(el('b', '', `${i + 1}. ${done || now ? s.n : '???'}`), el('small', '', done ? '★'.repeat(d.stars[i] | 0) + '☆'.repeat(3 - (d.stars[i] | 0)) : now ? 'Próximo desafio' : 'Bloqueado'));
      b.append(faces, t); add(b); if (now) current = b;
    });
    add(btn('Recomeçar a história do zero', () => { confirmBox('Apagar todo o progresso da história?', () => { d = blank(); save(); mount(); create(0); }); }, 'ghost'));
    if (current && d.stage > 1) current.scrollIntoView({ block: 'center' });
  }
  function face(c) {
    const f = el('span', 'face');
    if (c === 'eu') { f.textContent = d.name[0].toUpperCase(); f.classList.add('me'); }
    else if (c >= 0) { f.style.backgroundImage = 'url(retratos.png)'; f.style.backgroundPosition = `${(c % 6) * 20}% ${(c / 6 | 0) * 50}%`; f.style.backgroundColor = CH[c].color; }
    else f.textContent = '?';
    return f;
  }
  function confirmBox(q, yes) { panel('confirma', 'modal'); add(el('p', '', q), row(btn('Cancelar', map), btn('Apagar', yes, 'go'))); }
  function evolve() {
    panel('evoluir', 'modal'); add(el('h2', '', 'Evolução'), el('p', '', `Escolha uma melhoria (${pending()} disponível${pending() > 1 ? 'eis' : ''}).`));
    for (const [k, n, t] of UPS) { const b = btn('', () => { d.ups[k] = (d.ups[k] | 0) + 1; save(); pending() > 0 ? evolve() : map(); }, 'scard'); b.append(el('b', '', n), el('small', '', `${t} · você tem ${d.ups[k] | 0}`)); add(b); }
    add(btn('Depois', map));
  }
  const BADGES = [['primeira', 'Primeiro passo', 'Vença o primeiro capítulo'], ['ato0', 'Dono da noite', 'Termine o Ato 1'], ['ato1', 'Alta do hospital', 'Termine o Ato 2'], ['ato2', 'Fim de liquidação', 'Termine o Ato 3'], ['ato3', 'Nariz de ferro', 'Termine o Ato 4'], ['intacto', 'Sem um arranhão', 'Vença com 90% da vida'], ['relampago', 'Relâmpago', 'Vença um capítulo em menos de 30 segundos'], ['nivel10', 'Lenda viva', 'Chegue ao nível 10'], ['reliquias', 'Colecionador', 'Junte as seis relíquias'], ['fim', 'Amanhecer', 'Acabe com o apocalipse'], ['estrelas', 'Perfeição', 'Ganhe 3 estrelas em todos os capítulos']];
  function trophies() {
    panel('trofeus', 'full'); add(el('h2', '', 'Troféus e relíquias'), row(btn('Voltar', map, 'go')));
    for (const [k, n, t] of BADGES) { const ok = d.badges.includes(k), c = el('div', 'scard' + (ok ? ' on' : ' off')); c.append(el('b', '', (ok ? '🏆 ' : '🔒 ') + n), el('small', '', t)); add(c); }
    add(el('h3', '', 'Relíquias')); const have = relics();
    RELICS.forEach((r, i) => { const ok = have.includes(i), c = el('div', 'scard' + (ok ? ' on' : ' off')); c.append(el('b', '', ok ? `${r[0]} ${r[1]}` : '❔ Ainda escondida'), el('small', '', ok ? r[2] : 'Continue a jornada')); add(c); });
  }

  // conversas: uma fala de cada vez; tocar avança
  function talk(lines, done, foe = null) {
    let i = 0; ZRUI.show('story'); panel('fala', 'talk');
    foe ??= lines.find(l => typeof l[0] === 'number')?.[0] ?? null;
    const show = () => {
      const [who, text] = lines[i]; box.replaceChildren();
      if (typeof who === 'number') foe = who; // quando outro personagem entra na conversa, ele toma o lugar
      stage = [HERO, foe, who === 'eu' ? HERO : who === 'n' ? null : who, `${i}:${text}`];
      const b = el('div', 'sbubble' + (who === 'eu' ? ' me' : who === 'n' ? ' nar' : ' foe')), t = el('div', 'stext');
      if (who !== 'n') { b.append(face(who)); t.append(el('b', '', who === 'eu' ? d.name : CH[who].name)); }
      t.append(el('p', '', text)); b.append(t); const next = btn(i < lines.length - 1 ? 'Continuar' : 'Vamos', () => { ++i < lines.length ? show() : done(); }, 'go');
      add(b, row(...(lines.length > 2 && i < lines.length - 1 ? [btn('Pular conversa', done)] : []), next)); next.focus({ preventScroll: true });
    };
    show();
  }
  function choose(q, options, done, foe) {
    panel('escolha', 'talk'); stage = [HERO, foe, null, q]; add(el('p', 'sq', q)); for (const o of options) add(btn(o[0], () => done(o), 'scard'));
  }
  function brief(i) {
    const s = S_[i]; panel('capitulo', 'modal');
    const faces = el('div', 'sfaces big'); for (const [c] of s.f) faces.append(face(c));
    add(el('p', 'shint', ACTS[s.act]), el('h2', '', s.n), faces, el('p', '', 'Inimigos: ' + s.f.map(([c]) => CH[c].name).join(' e ')), el('p', 'shint', `★ vencer · ★ terminar com metade da vida · ★ em até ${s.t} s`),
      row(btn('Voltar', map), btn('Lutar', () => talk(s.in, () => choose(s.ch.q, s.ch.a, o => talk([['eu', o[0].replace(/^[^"]*"|"$/g, '')], [s.f[0][0], o[1]]].slice(o[0].includes('"') ? 0 : 1), () => fight(i, o[2]), s.f[0][0]), s.f[0][0])), 'go')));
  }

  // ---------- A luta ----------
  let cur = null;
  function fight(i, mod) {
    const s = S_[i]; root.hidden = true; screen = 'luta'; stage = null; V.endTalk(); mount();
    ZRUI.preparing(() => {
      Net.solo(); S.ph = 0; S.story = step; S.ep = Math.max(S.ep + 1, Date.now() / 1000 | 0); S.hs = 0; S.tk = 0; S.t = -3; S.ph = 1;
      const roster = [['solo', d.name, HERO, 0], ...s.f.map(([c]) => [0, CH[c].name, c, 0])];
      resetState(roster, s.seed, 1, s.map); isHost = true; hostT = { snap: 0, spawn: 0, boss: 1 };
      const me = S.f[0], up = k => d.ups[k] | 0, lv = level();
      me.hm = (1 + (lv - 1) * .03) * (1 + up('vida') * .08); me.dm = (1 + (lv - 1) * .03) * (1 + up('forca') * .08); me.sm = 1 + up('passo') * .03; me.rl = 1 + up('folego') * .07;
      // herói ao sul, inimigos ao norte, sempre em chão livre
      const place = (f, x, z) => { let bx = 0, bz = 0, bd = 1e9; for (let gz = 0; gz < N; gz++) for (let gx = 0; gx < N; gx++) { const X = c2w(gx), Z = c2w(gz), q = hyp(X - x, Z - z); if (q < bd && !blocked(X, Z, .9)) { bd = q; bx = X; bz = Z; } } Object.assign(f, { x: bx, z: bz, tx: bx, tz: bz, a: Math.atan2(-bx, -bz) }); };
      place(me, 0, 15);
      S.f.slice(1).forEach((f, k) => { const [, hm, dm] = s.f[k]; // chefes ficam mais duros e mais bravos a cada capítulo; em dupla, cada um aguenta um pouco menos
        const two = s.f.length > 1 ? .7 : 1; f.hm = hm * (mod.hm || 1) * (5 + i * .1) * two; f.dm = dm * (mod.dm || 1) * (.95 + i * .025) * (two < 1 ? .85 : 1); place(f, (k - (s.f.length - 1) / 2) * 12, -6); });
      for (const f of S.f) f.hp = maxHp(f);
      S.z.clear(); for (let k = 0; k < s.h; k++) spawnZ(Math.random() < .25 ? 1 : 0);
      cur = { i, s, mod, stuck: 8, spawn: 4, said: 0, phase: 0, ended: 0, low: 1 };
      me.sup = 40; ZRUI.show('game'); $('game').classList.add('story'); if (s.castle) castle(); else clearScene();
      V.toast(s.n);
    });
  }
  function step(dt) { // chamado pela simulação a cada passo
    const c = cur; if (!c || c.ended || S.t < 0 || !S.f.length) return;
    const me = S.f[0], foes = S.f.slice(1), boss = foes[0];
    if (me.rl > 1 && !me.pl) me.ammo = Math.min(3, me.ammo + dt / CH[HERO].re * CH[HERO].vig * (me.rl - 1));
    c.spawn -= dt; if (c.spawn < 0) { c.spawn = 4.5; if (S.z.size < c.s.h) spawnZ(Math.random() < .25 ? 1 : 0); }
    if (me.pl || me.dn) return end(false);
    if (foes.every(f => f.pl)) return end(true);
    // inimigo preso num canto (atrás de caixas, por exemplo) reaparece perto do herói
    c.stuck -= dt; if (c.stuck < 0) { c.stuck = 5; for (const f of foes) { if (!f.pl && hyp(f.x - me.x, f.z - me.z) > 4.5 && hyp(f.x - (f.px ?? 1e9), f.z - (f.pz ?? 1e9)) < 1.5) near(f, me); f.px = f.x; f.pz = f.z; } }
    const pct = boss.hp / maxHp(boss);
    if (!c.said && !boss.pl && pct < .5) { c.said = 1; interrupt(c.s.mid); if (c.s.phases) summon(3, 1); }
    if (c.s.phases && c.said && c.phase < 1 && !boss.pl && pct < .22) { c.phase = 1; summon(2, 2); boss.sup = 100; interrupt([CIN, 'Se eu vou arder de novo, o mundo arde comigo!']); }
  }
  function near(f, me) {
    for (let k = 0; k < 30; k++) { const a = rnd(TAU), x = me.x + Math.sin(a) * 8, z = me.z + Math.cos(a) * 8; if (Math.abs(x) < HALF - 2 && Math.abs(z) < HALF - 2 && !blocked(x, z, .9) && sight(me.x, me.z, x, z)) { FX.back(f, x, z); f.tx = x; f.tz = z; return; } }
  }
  function summon(n, big) { for (let k = 0; k < n; k++) spawnZ(k === 0 && big > 1 ? 2 : 1); }
  function interrupt([who, text]) { // fala no meio da luta, sem parar o jogo
    $('sline')?.remove(); const b = el('div', 'sbubble'); b.id = 'sline'; const t = el('div', 'stext'); t.append(el('b', '', CH[who].name), el('p', '', text)); b.append(face(who), t); $('game').append(b); setTimeout(() => b.remove(), 3800); Snd.play('tick');
  }
  function hud() {
    const c = cur; if (!c) return; const put = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
    const foes = S.f.slice(1), left = foes.filter(f => !f.pl).length;
    put('tAlive', left > 1 ? left + ' inimigos' : foes.find(f => !f.pl)?.name || ''); put('tGas', S.t > 0 ? 'Capítulo ' + (c.i + 1) : '');
    put('mid', S.t < 0 ? String(Math.ceil(-S.t)) : S.t < 1 ? 'Lute!' : '');
  }
  function end(win) {
    const c = cur; c.ended = 1; const me = S.f[0], hp = Math.max(0, me.hp / maxHp(me)), time = S.t;
    setTimeout(() => {
      if (cur !== c || !S.story) return;
      S.ph = 0; $('sline')?.remove();
      if (!win) { Snd.play('lose'); const x = 30; gain(x); panel('derrota', 'modal'); add(el('h2', '', 'Você caiu'), el('p', '', `${CH[c.s.f[0][0]].name} venceu desta vez. +${x} de experiência pela coragem.`), el('p', 'shint', 'Dica: use os cérebros que caem para ficar mais forte, e guarde o poder especial para o momento certo.'), row(btn('Mapa', map), btn('Tentar de novo', () => fight(c.i, c.mod), 'go'))); return; }
      const boss = c.s.f[0][0]; talk(c.s.out, () => c.s.end ? choose(c.s.end.q, c.s.end.a, o => { d.ends = (d.ends | 0) + 1; talk(o[1], () => reward(c, hp, time), boss); }, boss) : reward(c, hp, time), boss);
    }, 900);
  }
  function gain(x) { const a = level(); d.xp += x; if (level() >= 10) badge('nivel10'); save(); return level() - a; }
  function badge(k) { if (d.badges.includes(k)) return false; d.badges.push(k); return true; }
  function reward(c, hp, time) {
    const { i, s } = c, stars = 1 + (hp >= .5) + (time <= s.t), first = i === d.stage, before = d.badges.length;
    const x = Math.round((110 + i * 25) * (c.mod.xp || 1) * (first ? 1 : .35) + stars * 20);
    d.stars[i] = Math.max(d.stars[i] | 0, stars); if (first) d.stage = i + 1;
    badge('primeira'); if (!S_[i + 1] || S_[i + 1].act !== s.act) s.act < 4 ? badge('ato' + s.act) : badge('fim');
    if (hp >= .9) badge('intacto'); if (time < 30) badge('relampago'); if (relics().length === 6) badge('reliquias'); if (S_.every((_, k) => d.stars[k] === 3)) badge('estrelas');
    const up = gain(x); save(); Snd.play('go');
    panel('vitoria', 'modal'); add(el('h2', '', 'Capítulo vencido!'), el('p', 'sstars', '★'.repeat(stars) + '☆'.repeat(3 - stars)), el('p', '', `+${x} de experiência`));
    if (up) add(el('p', 'sgold', `Você subiu para o nível ${level()}!`));
    if (s.relic !== undefined && first) { const r = RELICS[s.relic]; add(el('p', 'srelic', r[0]), el('p', 'sgold', 'Relíquia: ' + r[1]), el('p', 'shint', r[2])); }
    for (const k of d.badges.slice(before)) add(el('p', 'sgold', '🏆 ' + BADGES.find(b => b[0] === k)[1]));
    add(row(btn('Mapa', map), pending() > 0 ? btn('Evoluir', evolve, 'go') : s.end ? btn('Troféus', trophies, 'go') : btn('Continuar', () => { map(); brief(i + 1); }, 'go')));
  }

  // castelo ao fundo nos capítulos finais
  let keep = null;
  function castle() {
    clearScene(); const X = THREE, g = keep = new X.Group(), stone = new X.MeshLambertMaterial({ color: '#4a4458' }), roof = new X.MeshLambertMaterial({ color: '#3a1830' }), light = new X.MeshBasicMaterial({ color: '#ffb23a' });
    const box_ = (w, h, dp, x, y, z, m) => { const q = new X.Mesh(new X.BoxGeometry(w, h, dp), m); q.position.set(x, y, z); g.add(q); };
    const tower = (x, z, r, h) => { const a = new X.Mesh(new X.CylinderGeometry(r, r * 1.15, h, 10), stone); a.position.set(x, h / 2, z); const b = new X.Mesh(new X.ConeGeometry(r * 1.35, r * 2.4, 10), roof); b.position.set(x, h + r * 1.2, z); g.add(a, b); box_(r * .35, r * .8, .2, x, h * .7, z + r * 1.06, light); };
    box_(26, 6, 2, 0, 3, -HALF - 3, stone); box_(9, 10, 3, 0, 5, -HALF - 5, stone); box_(3.2, 4.2, .3, 0, 2.1, -HALF - 1.9, roof);
    for (let x = -12; x <= 12; x += 2.4) box_(1.1, 1, 2, x, 6.5, -HALF - 3, stone);
    for (const [x, r, h] of [[-14, 2.4, 11], [14, 2.4, 11], [-5.5, 1.8, 13], [5.5, 1.8, 13], [0, 1.4, 16]]) tower(x, -HALF - 4, r, h);
    for (const x of [-2.5, 0, 2.5]) box_(.9, 1.6, .2, x, 7.5, -HALF - 3.4, light);
    g.scale.y = .5; V.kit.scene.add(g); // baixo o bastante para aparecer na câmera de cima
  }
  function clearScene() { if (!keep) return; V.kit.scene.remove(keep); keep.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); keep = null; }

  // sair da luta
  let quitAt = 0;
  function abandon() {
    if (now() - quitAt > 2500) { quitAt = now(); $('quit').textContent = 'Sair mesmo?'; setTimeout(() => $('quit').textContent = 'Sair', 2500); return; }
    quitAt = 0; $('quit').textContent = 'Sair'; S.ph = 0; cur = null; $('sline')?.remove(); map();
  }
  function leave() { // chamado quando o jogo volta ao menu principal: desfaz tudo o que é da história
    if (!S.story && CH.length === HERO) return; S.story = null; $('game').classList.remove('story'); cur = null; S.ph = 0; S.f = []; S.z.clear(); S.p.clear(); S.d = []; isHost = false; screen = ''; stage = null; V.endTalk(); if (root) root.hidden = true; V.menuShift = 0; clearScene(); unmount();
  }

  function init() {
    const css = document.createElement('style');
    css.textContent = `#game.story #bEmo,#game.story #emos{display:none!important}
#story{position:fixed;inset:0;z-index:20;display:flex;pointer-events:none;font-family:Nunito,sans-serif;color:#fff}#story[hidden]{display:none}
#sbox{pointer-events:auto;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:8px;padding:14px max(14px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));box-sizing:border-box;background:#141820f2}
#sbox>*{flex:none}#sbox h2{margin:0;font-family:'Lilita One',sans-serif;font-weight:400;color:var(--lime);font-size:26px}#sbox h3{margin:8px 0 0;font-size:14px;color:var(--sun);text-transform:uppercase}#sbox p{margin:0;line-height:1.45}
#sbox button{min-height:42px}#sbox input{font:inherit;padding:8px 10px}
#story.side{justify-content:flex-end;align-items:stretch}#story.side #sbox{width:min(420px,44vw);border-left:3px solid var(--ink)}
@media(orientation:portrait){#story.side{flex-direction:column}#story.side #sbox{width:100%;height:52%;border-left:0;border-top:3px solid var(--ink)}}
#story.full{justify-content:center;background:#0d1017e6;pointer-events:auto}#story.full #sbox{width:min(620px,100%);background:transparent}
#story.modal{align-items:center;justify-content:center;background:#0b0d14b8;pointer-events:auto}#story.modal #sbox{width:min(440px,94vw);max-height:94%;border-radius:18px;text-align:center;border:3px solid var(--ink)}
#story.talk{align-items:flex-end;justify-content:center;background:linear-gradient(#0000 60%,#080a12d9);pointer-events:auto}#story.talk #sbox{width:min(660px,100%);max-height:100%;background:transparent}
.srow{display:flex;gap:8px}.srow>*{flex:1}.stabs{display:flex;gap:6px}.stabs button{flex:1}
#sbox [aria-pressed="true"]{outline:3px solid var(--lime);outline-offset:-3px}
.spick{display:flex;flex-wrap:wrap;gap:6px}#sbox .spick button{min-height:36px;padding:4px 10px;font-size:14px}#sbox .spick .dot{width:38px;height:38px;border-radius:50%;padding:0}
#sbox .scard,#sbox .sstage{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;padding:10px 12px;border-radius:12px;background:#262d3a;color:#fff}.scard small,.stext small{opacity:.8;font-size:13px}.scard.off{opacity:.5}.scard.on{border:2px solid var(--sun)}
#sbox .sstage{flex-direction:row;align-items:center;gap:10px}.sstage.now{border:2px solid var(--lime)}.sstage.lock{opacity:.4}
.sfaces{display:flex;gap:4px}.sfaces.big{justify-content:center}.face{width:52px;height:52px;flex:none;border-radius:50%;background-size:600% 300%;background-color:#333a48;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;border:3px solid var(--ink)}.face.me{background:var(--sun);color:var(--ink)}.sfaces.big .face{width:96px;height:96px}
.stext{display:flex;flex-direction:column;gap:2px;min-width:0}
.sbubble{display:flex;gap:10px;align-items:flex-start;background:#1c222ef5;border:3px solid var(--ink);border-radius:16px;padding:12px}.sbubble.me,.sbubble.foe{position:relative}.sbubble.me::before,.sbubble.foe::before{content:'';position:absolute;top:-13px;border:11px solid transparent;border-top:0;border-bottom:13px solid #1c222e}.sbubble.me::before{left:18%;border-bottom-color:#1e3038}.sbubble.foe::before{right:18%}
.sbubble p{margin:0;line-height:1.45;font-size:17px}.sbubble b{color:var(--sun)}.sbubble.me{flex-direction:row-reverse;background:#1e3038f5}.sbubble.nar{font-style:italic;justify-content:center;text-align:center}
#sline{position:absolute;left:50%;top:58px;transform:translateX(-50%);width:min(460px,86vw);pointer-events:none;z-index:6;color:#fff}#sline p{font-size:14px}
.srelics{display:flex;gap:6px;justify-content:space-between}.srelics span{flex:1;text-align:center;font-size:24px;padding:6px 0;background:#262d3a;border-radius:10px;opacity:.45}.srelics span.on{opacity:1;border:2px solid var(--sun)}
.shead i{display:block;height:10px;background:#0008;border-radius:9px;overflow:hidden;margin-top:6px}.shead i b{display:block;height:100%;background:var(--lime)}
.shint{opacity:.75;font-size:13px}.sstars{font-size:46px;color:var(--sun)}.sgold{color:var(--sun);font-weight:900}.srelic{font-size:56px}.sq{background:#1c222ef5;border-radius:12px;padding:10px 14px}#sbox .ghost{background:transparent;color:#aab;font-size:13px}`;
    document.head.append(css);
    root = el('div'); root.id = 'story'; root.hidden = true; box = el('div'); box.id = 'sbox'; root.append(box); document.body.append(root);
    $('bStory').onclick = () => { Snd.init(); Snd.play('ui'); open(); };
  }
  return { init, hud, abandon, leave, menuChar: () => HERO, cast: () => stage, STAGES: S_, HERO, get data() { return d; }, get screen() { return screen; }, fight };
})();
window.Story = Story;
