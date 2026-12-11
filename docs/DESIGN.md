# Direção artística e design — Karin Silveira

> Documento vivo. O código é a fonte dos valores exatos (tokens, medidas, breakpoints); aqui ficam as decisões e a intenção.

## 1. Linguagem visual

**Construção + Fluxo**: estruturas precisas que se transformam com naturalidade. A cinematografia é o fio condutor; a elegância editorial organiza a informação; a expressividade contemporânea dá personalidade; a precisão tecnológica orienta o acabamento.

A estética deve ser precisa e contrastante, sem parecer interface de ficção científica, demonstração de efeitos ou template genérico. As referências de composição vêm de Albers, Molnár, Bridget Riley e da arte concreta e neoconcreta brasileira: planos de cor chapada, grades, progressões e ritmo, como princípios e não reprodução. Evitar neon, brilhos atmosféricos, partículas, gradientes indiscriminados e competição entre elementos, sem cair no minimalismo genérico, no brutalismo ou na citação literal da Bauhaus.

### Vocabulário gráfico permanente

As formas abstratas da Spectrum (painéis, grades, molduras, órbitas, cápsulas de fluxo, planos de cor e acentos cromáticos) fazem parte da identidade e coexistem com os conteúdos reais, sem serem substituídas por eles. Cada composição as recombina conforme o contexto, sem repetir literalmente o hero. Cada uso tem função (orientar, sequenciar, marcar) e respeita a identidade da página, sem empregar todos os elementos por obrigação. Nunca encobrem rostos, textos ou o essencial de uma obra.

Padrões recorrentes: ponto final em Vermelho nos títulos, ecoando a assinatura `ks.`; traço de fluxo (o acento que termina em Vermelho) como guia; e o quadrado Vermelho como marca de chegada ou rótulo.

## 2. Spectrum — paleta

| Token | Nome | Hex | Papel |
| --- | --- | --- | --- |
| `--color-ivory` | Marfim | `#F1EEE2` | Fundo claro, texto sobre escuro |
| `--color-charcoal` | Carvão | `#242522` | Texto, fundo escuro, profundidade |
| `--color-blue` | Azul | `#203D91` | Acento no tema claro, campo azul, fluxo da escultura |
| `--color-yellow` | Amarelo | `#E2D441` | Acento no tema escuro, planos de cor |
| `--color-red` | Vermelho | `#C83C2B` | Marca pontual: quadrados, pontos, finais de traço |

Proporção sugerida: 55% Marfim, 30% Carvão, 8% Azul, 4% Amarelo, 3% Vermelho; não são cotas. Cada composição escolhe as cores de que precisa, em geral não as três de destaque juntas.

Tokens primitivos não substituem os semânticos (`--color-bg`, `--color-text`, `--color-accent`, `--color-mark`, `--color-field` etc.); derivados como `--color-muted`, `--line` e `--stroke-flow` são recalculados em cada atmosfera. Variações derivadas só quando justificadas (superfície do Laboratório, tons da escultura). A cor nunca é o único indicador de estado.

- **Temas:** o claro é o padrão; o escuro é complementar, escolhido no botão do cabeçalho. A escolha vale para todas as páginas e visitas; sem JS ou sem armazenamento, vale o claro, e a impressão é sempre clara.
- **Claro:** Carvão sobre Marfim (13,26:1), acento Azul (8,45:1). **Escuro:** Marfim sobre Carvão, acento Amarelo (10,07:1). Azul sobre Carvão (1,57:1) e Amarelo sobre Marfim (1,32:1) não são usados para texto.
- Vermelho fica restrito a marcas e texto grande (4,37:1 sobre Marfim).
- **Atmosferas locais**, independentes do tema: `.light` (folha clara), `.field-blue` (campo azul, com Amarelo de acento), palcos de projeto (identidade de cada obra), pranchas dos sites institucionais, interfaces conceituais dos serviços (escuras) e o palco do Luz & Espectro.
- Referência visual: [style-guide.html](style-guide.html).

### Ritmo cromático

| Ambiente | Atmosfera |
| --- | --- |
| Hall de entrada | Fundo do tema, com um plano chapado atrás da escultura (Amarelo no claro, tonal no escuro) |
| Projetos | Fundo do tema; palcos com a identidade de cada obra |
| Sobre | Folha clara (`.light`), contraste editorial e respiro |
| Serviços e Contato | Campo azul único de encerramento (`.finale.field-blue`), igual nos dois temas |
| Laboratório | Superfície derivada do Amarelo (`--color-lab`) |

Dentro de cada tema, as passagens entre fundo, folha clara e campo azul fazem parte da narrativa de cada ambiente. Projetos podem introduzir cores próprias, mantendo leitura e navegação consistentes.

## 3. Tipografia

Contraste editorial, com fontes hospedadas localmente (detalhes técnicos em [Arquitetura](ARCHITECTURE.md#10-decisões)).

| Função | Família | Uso |
| --- | --- | --- |
| Display | Anybody (peso 100–900, largura 50–150%) | Nome, títulos, índices, números, citações e assinatura |
| Texto | Geologica (peso 100–900) | Texto, navegação e controles |

Títulos em peso médio e largura levemente condensada. A largura e o peso da Anybody são o recurso expressivo, usado onde a frase pede, sem fórmula fixa: o nome no hero (largo e firme, com o sobrenome condensado e leve), citações e princípios em contraste de largura, números e índices condensados e tabulares, assinatura larga e pesada. Fallback `system-ui`; a Anybody recorre à Geologica para setas e sinais que não tem e para o grau (°), pequeno demais em tamanhos de interface (`unicode-range`). Escala fluida com `clamp()`, largura de leitura confortável, sem tamanhos que impeçam zoom.

## 4. Composição

- Estrutura editorial assimétrica e modular, com espaço negativo e alinhamento preciso; grid de 12 colunas.
- No desktop, o texto de apoio das seções começa na coluna 7 e os títulos na 1; no mobile, tudo se alinha à esquerda.
- Respiros entre seções crescem com a largura da tela, não com a altura (`--space-section`).
- Cada legenda fica logo abaixo da própria imagem; o espaço dentro de um item é sempre menor que o espaço entre itens.
- Cards, bordas, brilhos e sobreposições não podem prejudicar imagens ou texto.
- Cabeçalho transparente em todas as páginas: o fundo atravessa cabeçalho e primeira seção sem emenda. O traço de fluxo cresce nos links no hover e no foco e fica completo na página atual. O botão de tema, discreto, fecha o cabeçalho, depois da navegação ou do Menu.
- Menu mobile (< 56rem): a mesma `nav` vira painel vertical aberto por botão "Menu" criado por `nav.js`; fecha com Esc, clique fora, escolha de link ou perda de foco. Sem JS, a navegação permanece em linha.
- Rodapé igual em todas as páginas: assinatura `ks.`, créditos e "Voltar ao topo". O uso de IA é tratado nos estudos de caso, não no rodapé.
- Páginas internas: conteúdo perto do cabeçalho, com o link de retorno logo abaixo.

### Fechamento (`.closing`)

Título à esquerda e ações à direita. Nas páginas internas, convite neutro à conversa: dois botões de mesmo peso, "WhatsApp" (mensagem contextualizada, link nativo sem widget) e "E-mail", além de LinkedIn e serviços. O título se ajusta à página.

## 5. Homepage

- **Hero (estado C):** uma escultura paramétrica ocupa toda a seção, com o texto à esquerda sobre ela. Uma superfície regrada nasce do fundo como piso de grade (construção), torce-se meia volta num ponto de transformação e revela a outra face em Azul (fluxo), que sobe e se curva na direção do nome. Uma órbita envolve a fita nesse ponto, com o acento Vermelho. É um SVG estático em projeção 3D, gerado por `dev/escultura.mjs`; as faces guardam só iluminação e posição no fluxo, e as cores vêm dos tokens `--sculpt-*` de cada tema. Sem texto, código, controles ou dispositivos. No mobile, a escultura fica sob o texto, ancorada na base e esmaecida no topo. Hierarquia: posicionamento, nome, mensagem e CTA.
- **Projetos (carrossel):** cada projeto aparece individualmente e leva direto ao estudo de caso: palco, índice condensado, título, descrição curta e "Ver estudo de caso". A faixa sangra pelas bordas e o próximo projeto aparece na borda. Rolagem horizontal nativa com snap, que funciona sem JS; o JS acrescenta contador e botões anterior/próximo, que somem quando tudo cabe na tela. O acesso ao acervo fica no cabeçalho da seção, alinhado à direita, no padrão tipográfico "Todos os projetos" (rótulo, título e traço de fluxo), longe dos controles para não parecer ação de um item.
- **Sobre:** folha clara. O texto desce em degrau ao lado do retrato; princípios como frases grandes com o verbo largo e leve, no acento; uma reflexão autoral condensada e leve, sem rótulo, para não soar como afirmação curricular. Destaques na coluna do retrato (experiência, bacharelado, formação técnica) fecham com acesso ao currículo, onde ficam mentoria e eventos. Habilidades em faixa própria de ponta a ponta, em quatro colunas (duas abaixo de 75rem): índice, descrição, ícones decorativos (saem abaixo de 56rem) e tecnologias em texto, cada uma citada uma vez. Os dados vêm do [Briefing](BRIEFING.md#dados-profissionais-confirmados); nomes de empregadores não aparecem.
- **Retrato:** a fotografia permanece intacta, sem filtros nem recortes. Ao redor, camadas independentes em CSS (painel de grade que sangra pela borda, moldura de cantos, órbita, cápsula de fluxo e acento Vermelho) que derivam em velocidades diferentes com scroll-driven animations; a foto não se move.
- **Serviços:** chamada à página de serviços, separada dos projetos realizados e das competências. Título e as três linhas comerciais numeradas sob um traço de fluxo que se desenha com o scroll; cada item leva à sua seção na página.
- **Contato:** no mesmo campo azul dos serviços. Sem títulos intermediários nem linhas entre os canais: a hierarquia vem de tamanho e espaço. Contato direto (e-mail e WhatsApp, mesmo peso, com botão de copiar só quando a área de transferência está disponível) e, a um respiro maior, presença profissional (GitHub e LinkedIn, menores). Órbita e cápsula nas bordas, fora da área do texto, que reagem ao scroll e ao hover do contato direto.
- **Laboratório (chamada):** depois do Contato, sobre a superfície do Laboratório; título, texto, link no padrão de "Todos os projetos" e um espécime de bancada (metade grade, metade ondas) que se anima ao entrar na tela.
- **Transições entre seções:** Sobre → Serviços passa da folha clara ao campo azul; Serviços → Contato é contínua, num único fundo, sem borda; Contato → Laboratório passa do campo azul à superfície do Laboratório.

## 6. Movimento

### Abertura do hero

O conteúdo já está disponível; não é preloader bloqueante. Os mesmos elementos se transformam de forma contínua, em vez de telas separadas: da tipografia ao equilíbrio e à composição visual (cerca de 2 s), seguidos da transição pelo scroll para a exposição modular.

- A abertura é toda em CSS (`transform`, `opacity`, `clip-path`) e acontece a cada carregamento. O estado final é o próprio layout: sem animação, a página já está completa.
- Textos começam com no mínimo 80% de opacidade: nunca invisíveis (atrasaria o LCP) e sempre com contraste AA.
- O JS apenas conclui a abertura na primeira interação (rolagem, toque, tecla ou clique).
- A saída do hero usa scroll-driven animations, sem JS: os fragmentos perdem inclinação e profundidade e o carrossel chega deslizando. Sem suporte ou com movimento reduzido, a exposição é estática.
- Em telas pequenas, composição própria e movimentos simplificados, não a versão desktop comprimida.

### Movimento contínuo

- **Hero:** fita e órbita derivam devagar, e o acento Vermelho percorre um trecho da órbita. Só animação CSS, sem redesenho do SVG, composta com a abertura, o parallax de ponteiro (`translate`, por profundidade `--z`) e a transição de scroll.
- É suspenso fora da tela e por um botão discreto "Pausar movimento", visível só com movimento permitido. Sem movimento permitido, fica estático.
- **Indicador de rolagem** do hero: link para `#projetos`, ativo após a abertura, com mouse ou trackpad e sem movimento reduzido; abaixo de 56rem, vira uma mão que desliza.

### Princípios

- Nenhum efeito é obrigatório para acessar conteúdo; não sequestrar scroll, sem flashes ou movimentos frenéticos.
- Priorizar `transform` e `opacity`; evitar trabalho contínuo desnecessário e mudanças bruscas de layout.
- Durações de referência: 150 ms, 300 ms e 600 ms; curva `cubic-bezier(0.22, 1, 0.36, 1)`.
- Microinterações com resposta clara, com foco e toque equivalentes; transições cromáticas acompanham o conteúdo.

## 7. Exposição dos projetos

| Coleção | Tratamento |
| --- | --- |
| Projetos em destaque | Carrossel da homepage, exposição individual |
| Acervo | Lista única, filtrável por categoria, com acesso direto aos estudos de caso |
| Laboratório | Exploração mais livre, com navegação clara |

Cada projeto valoriza o resultado e, quando pertinente, contexto, desafio, papel da autora, decisões, processo, tecnologias e resultados verificáveis. Não atribuir métricas ou trabalhos fictícios à autora. Demos complexas abrem em ambiente independente.

- **Palco (`.stage`):** capturas reais da interface desktop e mobile sobre a superfície do projeto (grade, plano de cor, moldura, órbita, traço de fluxo e acento Vermelho), com as cores da identidade de cada projeto (`--project-deep` e `--project-glow`, numa classe `stage-<projeto>`). Aparece no carrossel, no acervo e na abertura do estudo. As formas ficam atrás das telas. Capturas em WebP responsivo, feitas da demonstração publicada (desktop 1440px, mobile 390px a 2x).
- **Acervo (`projetos/`):** lista única, sem coleções, índices nem contagens. Cada projeto reaproveita o item do carrossel (`.work`): palco, classificação em rótulo no acento precedido pelo quadrado Vermelho (categoria · formato), título, descrição curta e "Ver estudo de caso", com a área clicável cobrindo o item. Duas colunas a partir de 56rem. No hover e no foco, a borda do palco acende e a seta avança.
- **Filtros:** "Todos" e uma opção por categoria com projetos reais, sincronizados com a URL (`?categoria=`; valor desconhecido mostra "Todos"). Botões com `aria-pressed` no desktop (seleção por preenchimento e peso, não só cor) e `<select>` nativo montado pelo JS abaixo de 40rem, a partir dos mesmos botões. Sem JS, os filtros ficam ocultos e todos os projetos aparecem. Um projeto pode ter várias categorias em `data-category`; para acrescentar um, basta um item e, se a categoria for nova, um botão com o mesmo valor em `data-filter`. Sem paginação nem busca.
- **Estudo de caso (`projetos/<projeto>/`):** abertura com título, resumo, links e palco, sob um plano chapado no alto à direita (`--case-plane`) que cada estudo colore; capítulos numerados (título à esquerda, texto recuado) intercalados com registros em escalas variadas; faixa própria com a identidade do projeto; decisões técnicas em ficha de linhas, sem badges; desempenho com a data e o ambiente da medição, distinguindo laboratório de dados reais; painel "Explore o projeto" com os links externos, seguido do convite ao contato, para que explorar e conversar não se confundam. Cada estudo varia a composição conforme a obra: o Spectrum cita a própria identidade, com o plano Amarelo da homepage na abertura, a curva da escultura desenhada como prancha técnica quadriculada e a sequência de etapas com autoria (autora no texto, IA no acento); a psicologia fala com a paleta do projeto: plano areia, acento azul-petróleo (areia no escuro), marcas e traço de fluxo em bronze; o de sites institucionais é também página comercial e conta a arquitetura de um site como um conjunto de pranchas, da fachada à fundação, no vermelho do projeto: fachada em escala real (computador, tablet e celular sobre o piso hachurado, com cotas), planta com a linha de corte A, corte em papel que revela pelo scroll o editor de blocos por trás da página publicada (lado a lado sem suporte ou com movimento reduzido) e chamadas numeradas sobre o painel, instalações descendo por níveis até a fundação, onde o piso da abertura reaparece sobre a infraestrutura, a vistoria com as notas em destaque e a proposta. Cada prancha tem fundo próprio, e os capítulos se encostam sem intervalo, para que a troca de assunto se reconheça pela matéria: fachada noturna em carvão; planta e proposta na mesma prancheta de grafite quadriculado, onde o projeto começa; corte em papel quadriculado; instalações na terra, grafite avermelhado que escurece com a profundidade; vistoria em papel liso, de volta à superfície. O WP Editorial (`wp-editorial.css`) fala com a identidade do Editorial Lab: terracota no acento e nas marcas, verde-profundo e papel nas folhas, e Georgia (fonte do sistema, sem download) só nas perguntas em aberto. O texto é simples, em primeira pessoa e em pirâmide invertida (uma ideia por parágrafo, dita nas primeiras palavras; títulos que afirmam), na ordem problema, solução, decisões, pesquisa e perguntas em aberto. A IA escreve; a pessoa é sempre “quem assina”. Todo elemento visual fica no eixo do texto, construído em HTML e com no máximo um por capítulo, para a leitura seguir uma única coluna: o fluxo editorial que se quer automatizar (identificado como objetivo, com a intervenção opcional de quem assina), as camadas do contexto, o quadro código, IA e quem assina, os dois papéis da IA e as perguntas. Sem capturas da interface do plugin, que ainda vai mudar, e sem dados de experimentos enquanto a pesquisa estiver no começo. Como nos sites institucionais, os capítulos são folhas sangradas que se encostam sem intervalo, cada uma com um fundo: papel, fundo da página, verde-profundo (no escuro, invertido para marfim), papel e, por fim, a faixa terracota com as perguntas e o convite ao laboratório. Todo parágrafo usa o mesmo tamanho e a cor do texto, sem variação de peso no meio do capítulo; cada capítulo é título, um bloco de texto e no máximo um elemento depois dele.
- **Página de serviços (`servicos/`):** página de vendas autônoma, para quem chega sem conhecer o portfólio; a necessidade do cliente é a protagonista e a autora aparece só na identificação discreta da abertura. Sem preços, planos, depoimentos, garantias, formação, tempo de experiência, stacks ou métricas. A oferta se entende só pelos títulos, destaques e CTAs: cada serviço tem rótulo da linha (traço de fluxo) e título de benefício no `h2`. Cada linha comercial é representada por uma interface conceitual de uma empresa fictícia de climatização (Alísio), nunca como captura de projeto real, integrada ao vocabulário Spectrum (grade, moldura, órbita, planos de cor e acento Vermelho).
  - **Abertura:** proposta de valor à esquerda, CTA de WhatsApp e link secundário para os projetos; à direita, cena espacial em três planos: o site da Alísio em perspectiva ao fundo, recortado pela borda; o sistema no plano médio; o aplicativo à frente, envolvido pela órbita com o acento Vermelho, sobre um piso de grade em perspectiva. Uma cápsula de fluxo tracejada liga o botão do site ao aplicativo e à linha #1047 do sistema, percorrida por uma luz. Cada plano é um link rotulado para a sua seção.
  - **Ilustrações de interface (`.illo`):** sites, sistemas e aplicativos são representados por interfaces conceituais em HTML e CSS, com dados ilustrativos coerentes entre si (a solicitação #1047 nasce no aplicativo e aparece no sistema), identificadas como "Ilustração conceitual" e ocultas para leitores de tela; a cena da abertura segue o mesmo padrão, mas seus planos são links rotulados. Janela (`.window`), site da Alísio, painel e aparelho são componentes compartilhados entre a abertura e as seções. Escalam com o contêiner (`cqi`) e simplificam a composição em contêineres estreitos. São escuras nos dois temas: Carvão, Amarelo na interação, Azul na marca e Vermelho nas novidades; o site da Alísio mantém identidade própria.
  - **Sites:** argumento à esquerda; à direita, fixa ao rolar, o site da Alísio em modo de edição, ancorado por um plano chapado do campo deslocado para baixo e para a esquerda, em diagonal com a órbita e o acento Vermelho: a página pública (identidade clara própria, navegação, destaque com ilustração de ambiente climatizado em que o fluxo de ar é a cápsula de fluxo, cards de serviços) com o título selecionado, e o painel de edição como camada que se destaca da janela. Em ciclo de 14 s, o título é redigitado no painel, a página é atualizada, publicada e confirmada.
  - **Sistemas:** faixa com grade de fundo e um palco Spectrum com o sistema em janela levemente em perspectiva, recortada pela borda inferior, a ficha ampliada da #1047 em primeiro plano e a notificação de chegada. Em ciclo de 12 s, a ficha recebe responsável e muda de "Nova" para "Em análise" junto com a linha e os indicadores; depois a solicitação sai, volta a chegar com a notificação e a ficha reabre; abaixo, a solução em destaque tipográfico e o painel "Já possui um sistema?".
  - **Aplicativos:** dois aparelhos sobrepostos dentro da órbita, a tela inicial e o acompanhamento de uma solicitação. Em ciclo, a solicitação avança, a barra de progresso se completa e chega uma notificação. A faixa das lojas fica abaixo, em linha, com a cápsula de fluxo até Google Play e App Store.
  - **Desenvolvimento personalizado:** campo azul (`.field-blue`), o ponto de maior intensidade entre as ofertas e os projetos; à esquerda, o título e os dois "Talvez" condensados e leves, em degrau e marcados por quadrados (Amarelo e Vermelho); à direita, alinhada à base, a resposta sob um traço de fluxo.
  - **Projetos:** palcos grandes e assimétricos, alternando de lado, identificados como demonstrativo e autoral, sem sugerir sistemas ou aplicativos que o acervo não tem.
  - **Processo:** folha clara com quatro colunas sob um traço de fluxo; os índices condensados são os marcadores (o último com Vermelho); no mobile, linhas separadas; CTA no cabeçalho.
  - **Perguntas frequentes:** título fixo ao lado das perguntas em `<details>` nativos, a primeira aberta (investimento e prazo).
  - **Encerramento:** moldura de cantos sobre superfície de grade, com órbita, acento Vermelho e sombra Carvão; WhatsApp em destaque e e-mail como alternativa.
  - Ações em três níveis: botão preenchido (proposta), botão contornado (demonstração externa) e link com seta (navegação). As ilustrações têm ciclos contínuos de 12 s (só `transform`, `opacity` e `clip-path`, além de pequenas trocas de cor), suspensos fora da tela e por um controle "Pausar movimento" sob cada ilustração, que pausa e retoma todas juntas (`servicos.js`); a cena da abertura e o encerramento derivam com o scroll. Os ciclos só começam quando `servicos.js` confirma movimento permitido (`.has-motion`); com movimento reduzido ou sem JS, tudo fica estático no primeiro estado e o controle não aparece. Luz das ilustrações e órbitas têm movimento ambiente lento.
- **Currículo (`curriculo/`):** HTML como fonte única, com impressão otimizada para PDF. Quatro versões (Geral, Front-end, Desenvolvimento web e Mobile) selecionadas por rádios em CSS (`:has()`) sobre blocos `data-v`; `?versao=` seleciona e o título do PDF segue a versão.

## 8. Laboratório

Página própria, com a superfície derivada do Amarelo em toda a extensão, uma grade discreta atrás de cada experimento e um traço de fluxo entre as seções. Princípios comuns: controles nativos, redesenho só durante a interação (um quadro por interação, laço de quadros que para quando tudo se assenta), mudanças imediatas com movimento reduzido e, sem JS, o estado inicial estático com os controles ocultos.

**Composição:** cada experimento é uma sala em largura total, uma depois da outra, sem colunas compartilhadas; a disposição varia com a natureza do experimento (panorama sangrado, palco à esquerda, espelhado, sala de cor própria), nunca um módulo repetido. Palco e controles formam uma bancada (`.lab-bench`): o resultado e o parâmetro em uso ficam visíveis juntos em qualquer viewport. Na tela larga, ou baixa e deitada, o palco fica ao lado dos controles, fixo e limitado à altura da tela; na estreita, fica fixo sob a faixa do índice enquanto a legenda e os controles passam por baixo, com altura limitada para sempre sobrar espaço ao controle em uso. O foco pelo teclado para abaixo do palco fixo (altura medida por `ResizeObserver`). Em telas muito baixas e estreitas (zoom), nada fica fixo. As explicações ("Entender o experimento") ficam recolhidas em todas as larguras com JS e abertas sem JS. Cada uma é uma explicação corrida, em tom de conversa, seguida da seção Técnica: duas colunas na tela larga, uma na estreita. A do experimento 05, mais longa, usa a largura toda: a explicação em duas colunas no tom do texto, a régua de tons da Hachura e a Técnica abaixo de um fio, em grupos (Caracteres, Escultura, Imagem) que se distribuem conforme a largura.

**Controles:** trilha de linha fina, preenchida até o valor no acento do experimento, e um quadrado como cursor; caixas de seleção quadradas e rádios redondos, marcados por um miolo no acento; o foco é um anel no próprio cursor. Rótulo em texto e valor na voz condensada, em corpo menor; parâmetros relacionados em grupos separados por linha.

**Índice dos experimentos:** uma lista única no HTML, numerada pela ordem. No desktop é uma régua na margem direita, fixa durante a página, com coluna própria de 2rem e 1rem de respiro: nada passa por baixo dela, e os palcos sangrados terminam antes (`--bleed-end`). Na régua, números como marcas, o nome vertical e um traço de fluxo só nos experimentos que cruzam a faixa central da tela (podem ser dois, como 02 e 03), e o nome em etiqueta ao passar o cursor ou focar. No mobile e em telas largas sem cursor (onde a régua não revelaria os nomes) é uma faixa fixa no topo com o experimento atual, que se expande na lista completa; o palco fixo do 04 desce para baixo dela. Sem JS, a régua continua no desktop e a lista fica aberta no fluxo no mobile. A URL só muda ao escolher um experimento, nunca com a rolagem.

- **01 — Construção & Fluxo** (protagonista): uma grade em SVG se transforma em correntes do acento ao Vermelho por um controle deslizante, junto a um plano de cor chapado, com uma lente que segue o cursor (ou o toque) e o acento Vermelho levado pela corrente. "Construção" ganha peso e "Fluxo" ganha largura conforme o controle.
- **02 — Luz & Espectro:** uma câmara escura: a sala inteira em Carvão nos dois temas, porque a mistura de luz só se lê sobre o escuro (sangra só pela esquerda quando há a régua do índice), com o palco quadrado à esquerda e os controles ao lado, cada intensidade na cor da sua luz. Três luzes (Amarela, Azul e Vermelha, mais contida) somadas em `screen`, com sombras de penumbra que ganham a cor das outras luzes. As fontes são versões luminosas dos matizes da paleta, não os pigmentos: Amarelo e Azul, complementares, somam quase branco. Movidas por arraste ou setas (Shift para passos maiores).
- **03 — Tipo & Ritmo:** a moldura tem proporção 14:13, justa à composição, e só cresce quando controles combinados no extremo pedem mais altura. a frase "Estruturas precisas que se transformam com naturalidade" em escala modular com intervalo musical nomeado, entreletra, entrelinha, ritmo de peso e recuo e largura, tudo em propriedades CSS. A frase é Geologica, com "naturalidade" em Anybody leve, extracondensada por padrão. Nos arquivos locais, só a Anybody tem eixo de largura (50–150%); a Geologica varia apenas o peso, então a largura atua só sobre "naturalidade", e a medida da linha troca largura por tamanho. Composição espelhada: controles à esquerda e a frase à direita, em 4:5 (quadrado como mínimo na tela estreita, para os controles não saltarem). Controles em grupos (proporção; espaço e ritmo; largura; formas). Sob a largura, dois métodos comparáveis para o mesmo valor: largura tipográfica (o eixo da fonte) e escala horizontal, que estica a largura normal até a mesma medida, para comparar a deformação com a variação real. E as formas alternativas (`ss01`, o a de um andar nas duas famílias). O limite de tamanho de cada linha vem de larguras medidas: por palavra, a peso 500 mais a variação que o ritmo aplica; em "naturalidade", uma reta no eixo de largura. A entreletra da palavra sobe até 0 abaixo de 62% para as letras não colidirem e, na escala, é dividida pelo fator. O experimento tem o Vermelho como chave: a palavra em destaque, a régua de recuo e os controles. As transições animam os parâmetros (propriedades registradas com `@property`), não os valores derivados, para que o limite de cada linha valha também durante a passagem; sem suporte, as mudanças são imediatas.
- **04 — Forma & Espaço:** a escultura do hero recalculada no navegador pelo mesmo núcleo (`scripts/escultura.js`), carregado quando o experimento se aproxima da tela. Controles de forma, espaço, luz e cor; restaurar volta ao estado do hero e exportar baixa um SVG autônomo. As cores vêm dos mesmos tokens `--sculpt-*` do hero, lidas no tema atual (o desenho se refaz ao trocar de tema); o fluxo usa as cores escolhidas, Azul por padrão, e o SVG exportado leva as cores resolvidas e o fundo do tema.
- **05 — Projeção & Caracteres:** gravura computacional. Um anel de seção quadrada que ondula em três lóbulos e torce três meias-voltas (as faces opostas se unem em duas fitas, uma no acento) é projetado em perspectiva e rasterizado por um núcleo próprio (`scripts/caracteres.js`, carregado quando o experimento se aproxima): z-buffer com 2 × 4 amostras por célula de proporção 0,55, luz lateral do alto, brilho especular e clareamento com a distância. Cada tom recebe o caractere de densidade medida mais próxima, desenhado em Canvas 2D com a Anybody condensada; a Hachura (ponto, traço, traço duplo, diagonal, cruz e trama) é o conjunto padrão, ao lado de Sinais e Letras. No tema escuro, a escala se inverte e os caracteres representam a luz. A bancada é uma folha do tema ao centro, com a marca da matriz e a legenda de tiragem (título, grade, conjunto, assinatura), entre as mãos à esquerda (orientação, movimento, resolução) e a tinta à direita (tom, caracteres com a escala de densidades e uso, representação, exportação); na tela estreita, a folha fica fixa sob a faixa do índice. A representação desliza dos tons por célula aos caracteres, com o divisor Vermelho. O movimento gira a escultura e rola a torção ao longo do anel; é suspenso fora da tela, com a página oculta e ao manipular a orientação, e começa pausado com movimento reduzido. Exporta a grade em .txt e .png (folha nova nas cores em uso, só caracteres). No tema claro, a folha é mais clara que a superfície do Laboratório, com fio e sombra, e os caracteres usam peso 700 sobre fundo claro (500 sobre escuro), e a densidade de cada glifo é medida no mesmo peso em que é desenhado. O visitante pode trocar o fundo da matriz, a cor dos caracteres (monocromática) e a de destaque (escultura); a cromática mantém as cores da imagem. As cores do tema são o padrão, nada é guardado, e o sentido da escala segue a luminância relativa entre caracteres e fundo. A origem Imagem troca a escultura por um arquivo do visitante, processado no dispositivo: a imagem ocupa a maior área da folha na mesma grade, com o vazio tracejado como convite enquanto não há arquivo; os controles próprios (escolha, remoção, luminosidade, inversão dos tons e cor monocromática ou cromática) substituem orientação e movimento, e a representação desliza do original aos caracteres. Na cromática, cada caractere leva a cor média da célula. Sem JS, uma gravura estática em `<pre>` (a exportação do estado inicial) com descrição fixa para leitores de tela.

## 9. Voz e SEO editorial

**Diretriz verbal** (projetos e textos futuros):

- Autoral, reservada e precisa: descrever o que foi feito e como, sem elogio ao próprio trabalho.
- O desenvolvimento vem em primeiro plano; os estudos comunicam propósito, decisões, desafios e soluções sem virar documentação de implementação. O design entra como contexto, com o vocabulário da área explicado no próprio texto.
- Nada de processos internos nos textos públicos (regras de agentes, organização dos documentos, procedimentos de Git).
- Tom por contexto: pessoal na apresentação, convidativo nos serviços, editorial nos estudos, instigante no laboratório e direto nos contatos.
- Fatos vêm do código, do README e da autora. Nada de clientes, resultados, métricas, motivações ou intenções não confirmados.
- Frases curtas e concretas, sem clichês, linguagem publicitária ou metáforas forçadas; nomear o que existe na interface em vez de qualificá-lo; termos técnicos só quando informam uma decisão.
- Projetos publicados para o portfólio não são produtos em produção: apresentar o que foi construído, sem listar limitações como falhas. Recursos demonstrativos e personas fictícias são identificados como tais, sem ênfase.

### SEO editorial

Complementa os requisitos técnicos da [Arquitetura](ARCHITECTURE.md#9-qualidade).

- Objetivo permanente: ser encontrada por clientes, recrutadores e oportunidades em buscas orgânicas, com duas intenções: contratação de serviços de desenvolvimento e recrutamento (desenvolvedora de software web e mobile). O posicionamento não se limita ao front-end.
- Título no padrão "Assunto | Karin Silveira", específico em cada página; a homepage usa "Karin Silveira | Desenvolvedora de Software Web e Mobile". Sem páginas artificiais para busca nem excesso de palavras-chave.
- Cada página responde a uma intenção: a homepage apresenta a profissional; o acervo, os trabalhos filtráveis por tipo de solução; cada estudo, o tipo de solução que demonstra.
- Os termos buscados entram com naturalidade no título, na descrição, nos subtítulos, no texto e nos links, uma vez em cada lugar. O texto dos links descreve o destino, e o título e o `h1` dizem a mesma coisa com palavras próprias.
- Conteúdo original e fundamentado nas decisões reais, sem serviços, qualificações ou resultados não confirmados.

## 10. Qualidade visual e pendências

Controles e foco sempre distinguíveis; todo efeito é avaliado em beleza, utilidade e custo de execução. Metas e compatibilidade estão em [Arquitetura, seção 9](ARCHITECTURE.md#9-qualidade).

Pendências de design:

- Consolidar escala tipográfica, espaçamentos e grid como sistema, a partir do que o hero e a exposição já usam.
- Definir estados de interação.
- Avaliar refinamentos visuais (profundidade, iluminação, parallax) só se justificados em legibilidade e desempenho.

Ver também: [Briefing](BRIEFING.md) e [Arquitetura](ARCHITECTURE.md).
