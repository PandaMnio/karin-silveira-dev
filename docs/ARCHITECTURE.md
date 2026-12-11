# Arquitetura técnica — Karin Silveira

> Documento vivo

## 1. Stack

HTML, CSS e JavaScript nativos. Site estático multipágina, sem framework, backend, CMS, npm ou build. Ferramentas novas só entram quando uma necessidade concreta justificar, com discussão e registro. Não criar um framework próprio para substituir o que foi dispensado. Os projetos do acervo podem usar qualquer stack, em ambientes independentes.

Princípio: simplicidade na arquitetura, sofisticação na experiência.

## 2. Aprimoramento progressivo

1. **HTML:** conteúdo, semântica, links e navegação funcionam sem JS.
2. **CSS:** identidade, layout e responsividade; boa parte do movimento, inclusive o guiado por scroll.
3. **JavaScript:** interações, filtros e coordenação de estados como aprimoramento.
4. **Camada criativa:** geometria e experimentos carregados sob demanda.

Sem JS, sem uma API ou com movimento reduzido, a página continua completa e os projetos acessíveis. Não esconder conteúdo à espera do JavaScript.

## 3. Estrutura

```text
├── index.html, 404.html, sitemap.xml, robots.txt
├── projetos/
│   ├── index.html               # acervo: lista única, filtrável por categoria (?categoria=)
│   ├── spectrum/, psicologia/, sites-institucionais/, wp-editorial/   # um diretório por estudo de caso
│   └── advocacia/               # página mínima de redirecionamento para sites-institucionais/
├── servicos/, laboratorio/, curriculo/
├── styles/
│   ├── global.css               # fontes, tokens, atmosferas, elementos e componentes compartilhados
│   ├── shared.css               # cabeçalho, rodapé e regras usadas por mais de uma página
│   └── home, projetos, case, sites-institucionais, wp-editorial, servicos, laboratorio, curriculo (.css)
├── scripts/
│   ├── theme.js                 # tema claro/escuro; script clássico e síncrono no <head> de todas as páginas
│   ├── nav.js                   # menu mobile e o menu recolhível também usado pelo índice do Laboratório; importado por main.js, servicos.js e lab.js, e carregado por <script> nas demais páginas
│   ├── main.js                  # homepage: abertura, carrossel e cópia do e-mail
│   ├── acervo.js                # filtros do acervo
│   ├── servicos.js, curriculo.js
│   ├── lab.js                   # experimentos do Laboratório
│   ├── bancada.js               # preenchimento dos controles, avisos e downloads, comuns a lab.js e projecao.js
│   ├── escultura.js             # geometria da escultura, usada por dev/ e, sob demanda, por lab.js
│   ├── projecao.js              # experimento 05, carregado sob demanda por lab.js
│   ├── caracteres.js            # projeção, tom e rasterização em caracteres, importado por projecao.js
│   └── imagem.js                # validação e decodificação das imagens do visitante, carregada ao escolher a origem Imagem
├── assets/                      # fonts (WOFF2 e licenças OFL), icons (sprites SVG), images (WebP), share
├── dev/escultura.mjs            # gera o SVG do hero (Node 22.12+); fora do artefato publicado
├── dev/site.json                # fonte única das informações globais (URL base, autoria, contatos, perfis)
├── dev/sincronizar.mjs          # grava site.json nos arquivos estáticos e verifica consistência e integridade
├── docs/                        # BRIEFING, DESIGN, ARCHITECTURE e style-guide.html
└── .github/workflows/pages.yml
```

Arquivos e diretórios novos são criados quando houver conteúdo real para eles. Preferir links reais e HTML estático: repetir cabeçalho e rodapé é aceitável, e a navegação não é carregada por JS para evitar repetição.

## 4. HTML

- `lang` conforme o idioma real; landmarks (`header`, `nav`, `main`, `footer`) e títulos hierárquicos.
- Links para navegar, botões para ações, texto alternativo em imagens e rótulos em controles.
- Cada página tem título, descrição, canonical, metadados sociais e dados estruturados. As informações globais vêm de `dev/site.json` e são gravadas nos arquivos por `dev/sincronizar.mjs` em desenvolvimento; os arquivos continuam estáticos e completos, sem processamento no navegador. A publicação verifica o artefato com o mesmo script (ver [README](../README.md#informações-globais)).
- Texto essencial nunca apenas em Canvas, imagem ou SVG.

## 5. CSS

Cada página carrega, por `<link>` direto e nesta ordem, `global.css`, `shared.css` e o arquivo da sua responsabilidade, sem `@import`. A 404, `projetos/advocacia/` e `docs/style-guide.html` usam só os dois primeiros.

- `global.css`: o que é base ou compartilhado por todas as páginas.
- `shared.css`: regras usadas por mais de uma página ou família (cabeçalho, rodapé, índice dos estudos, acervo, animações compartilhadas).
- Arquivos de página: estilos exclusivos, com seus breakpoints, movimento e `@keyframes`. `case.css` atende os estudos de caso; `sites-institucionais.css` e `wp-editorial.css` vêm depois dele só nas páginas dos respectivos estudos, com a direção de arte exclusiva de cada um; `curriculo.css` inclui a impressão.

Uma regra vai para `shared.css` apenas quando mais de uma família a usa, e nenhuma regra de página depende de outra para vencer a cascata. Compor com as classes existentes antes de criar regras novas; utilitários e variáveis só entram com reúso real.

- Custom Properties para tokens primitivos e semânticos; atmosferas definidas por seção.
- Grid, Flexbox, propriedades lógicas, `clamp()` e media/container queries quando adequados.
- Classes em `kebab-case`, criadas quando houver estilo a aplicar; estados como `is-active`.
- Evitar seletores acoplados à estrutura interna e `!important`.

## 6. JavaScript

ES Modules nativos, um módulo de entrada por página (`type="module"`), criados só quando a funcionalidade existir. JS coordena estados, CSS descreve a aparência; `data-*` serve de hook de comportamento quando isso desacopla das classes de estilo.

Detectar suporte (`CSS.supports` ou equivalente), respeitar `prefers-reduced-motion`, não interceptar o scroll e evitar listeners que forcem layout repetidamente. Animações contínuas são suspensas fora da tela. Em JS, sem `innerHTML` e afins: usar `textContent`, `append` e `createElement` (ver CSP).

## 7. Conteúdo

O HTML estático é a fonte do conteúdo profissional, o que garante acesso sem JS e favorece SEO. Não renderizar a galeria a partir de JSON via `fetch`. Os dados pessoais e profissionais têm fonte única no [Briefing](BRIEFING.md#dados-profissionais-confirmados). Campos ausentes não são inventados. Demos externas entram por link. Nunca publicar segredos ou materiais confidenciais de antigos empregadores.

## 8. Publicação

Servir por HTTP, não por `file://`; execução local e publicação estão no [README](../README.md). Hospedagem no GitHub Pages, em <https://karinsilveira.com/> (raiz do domínio); as páginas usam caminhos relativos, e a 404 usa caminhos a partir da raiz. Contato por links reais; formulário com envio exigiria um serviço adicional.

## 9. Qualidade

SEO, performance, responsividade e acessibilidade são requisitos de toda implementação; as regras de trabalho estão no [AGENTS.md](../AGENTS.md).

**Metas** (objetivos, não garantias):

| Indicador | Meta |
| --- | --- |
| Lighthouse (desempenho, acessibilidade, boas práticas, SEO) | 95 ou mais em cada categoria |
| LCP | até 2,5 s |
| INP | até 200 ms |
| CLS | até 0,1 |
| Acessibilidade | WCAG 2.2 AA como referência (a verificar, não uma certificação) |
| Transferência da homepage | até 600 KB (revisável com justificativa) |

**Navegadores:** Chrome, Safari, Firefox e navegadores móveis.

**Testar:** teclado, foco, contraste, zoom, telas pequenas, redução de movimento, JS desativado, links, console e HTML válido.

**Mídia:** fotos em WebP, geradas com `cwebp` sem metadados, em várias larguras com `srcset`; dimensões declaradas; carregamento sob demanda fora da primeira dobra.

**SEO:** títulos, descrições e textos reais e específicos em cada página; diretrizes editoriais em [Design](DESIGN.md#seo-editorial).

## 10. Decisões

- **Stack nativa sem dependências**, aprimoramento progressivo, estrutura mínima que cresce com a necessidade e independência dos projetos.
- **Fontes WOFF2 locais:** Anybody e Geologica variáveis, em subconjunto latin com setas e sinais usados no site, `font-display: swap` e faixas de peso e largura declaradas no `@font-face`; nenhum recurso externo. Só a homepage faz preload das duas.
- **Tema:** claro por padrão; o escuro é `data-theme="dark"` no `<html>`, aplicado por `theme.js` antes da primeira pintura e guardado em `localStorage` (`karin-silveira-dev:tema`). As diferenças ficam nos tokens de `global.css`, sob `@media screen`, para que a impressão seja sempre clara. Sem JS ou sem armazenamento, vale o claro. A CSP não mudou: o script é arquivo próprio (`script-src 'self'`).
- **Movimento em CSS**, com JS apenas coordenando estados.
- **CSP por `<meta>`** em todas as páginas (o GitHub Pages não permite cabeçalhos), sem `unsafe-eval` e só com `style-src-attr 'unsafe-inline'` para as variáveis em `style=""`; `frame-ancestors` não é possível por meta. Trusted Types exigidos (`require-trusted-types-for 'script'`, `trusted-types 'none'`, sem políticas). Recurso externo novo exige ajustar a CSP; script embutido exigiria hash. Sem `upgrade-insecure-requests`: os recursos são relativos e o Pages já força HTTPS (301 e HSTS), e a diretiva fazia o Safari pedir os recursos por HTTPS ao servidor local, sem executar nenhum script.
- **Workflow com Actions fixadas por SHA de commit**, versão em comentário; ao atualizar, resolver o novo SHA da tag. O lockfile nativo do GitHub (`gh actions-lock`) exige Enterprise Cloud.
- **Redirecionamento:** a hospedagem estática não oferece redirecionamento HTTP; `projetos/advocacia/` (endereço anterior do estudo) usa `meta refresh`, link de reserva e `canonical` para `projetos/sites-institucionais/`, e fica fora do `sitemap.xml`. O filtro do acervo continua em `projetos/?categoria=sites-institucionais`.
- **Imagens do visitante (experimento 05):** o arquivo é dado não confiável e nunca sai do dispositivo: sem rede, armazenamento, logs ou nome do arquivo na interface e nas exportações. Aceita só JPEG, PNG e WebP estáticos, identificados pela assinatura e pela estrutura mínima (JPEG até o fim da imagem, PNG até `IEND` e sem `acTL`, WebP pelo tamanho RIFF e sem animação); extensão, MIME e `accept` não contam. Limites: 10 MiB, 8.192 px por lado e 16 MP (16.777.216 px), conferidos no cabeçalho e de novo no bitmap decodificado, que precisa ter as dimensões declaradas (ou trocadas pela orientação EXIF). A decodificação é do navegador (`createImageBitmap`) sobre os bytes já validados, com a orientação padrão, que aplica o EXIF; o valor `from-image` não é passado, porque navegadores que não o reconhecem recusariam a chamada; o bitmap é reduzido a 2.048 px num canvas e fechado. Processamento: até 256 × 72 células; exportação PNG com células de 13 × 24 px, redesenhada numa folha nova e sem metadados do original (o Safari acrescenta um `eXIf` próprio, só com espaço de cor e dimensões da folha). Uma leitura por vez, com no máximo uma escolha à espera; resultados superados ou removidos são descartados e liberados. A remoção zera canvases e referências. Downloads usam URLs `blob:` revogadas logo após o clique, o que não depende da CSP; a CSP e os Trusted Types não mudaram.
- **Compatibilidade:** `color-mix` (Chrome 111, Safari 16.2, Firefox 113) é usado livremente; o fallback `@supports not` cobre só o que afeta legibilidade ou função. Animações guiadas por scroll têm suporte parcial; sem ele, o estado final é estático.

## 11. Pendências

- Validar o HTML no W3C Nu.
- Validar o experimento 05 (modos Escultura e Imagem) em Firefox e dispositivos reais (iOS e Android, incluindo fotos de 24 MP). Por HTTP local, sob a CSP efetiva, passou no Chrome 159 (headless, 1440 e 390 px, nos dois temas) e no Safari 27.2 (macOS): 40 arquivos sintéticos pelo fluxo real, concorrência, remoção durante a leitura, exportações e nenhuma requisição externa. Diferenças do Safari: aplica o EXIF também em WebP (o Chrome não), aceita um PNG com IHDR menor que os dados (64 × 48, inofensivo) e, sem `fontStretch` no canvas, comprime os glifos por transformação.
- Validar abertura, transição pelo scroll, carrossel (`:has`, subgrid) e efeitos em Safari, Firefox e dispositivos reais.
- Medir INP e consultar dados reais de uso (CrUX), indisponíveis até agora.
- Após publicar a identidade Óptica, repetir o PageSpeed Insights da página inicial e só então atualizar a seção de desempenho do estudo Spectrum, que mantém a medição histórica de 25 de novembro de 2026.
- Testar a importação do PDF do currículo na Gupy.

Ver também: [Briefing](BRIEFING.md) e [Design](DESIGN.md).
