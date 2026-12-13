# Pendências — retomar daqui

Estado em **07/11/2026**. Tudo o que está descrito abaixo foi levantado e
verificado; nada aqui é suposição. O que já foi entregue está no `README.md`.

---

### Sincronização (05/12/2026)

Ligada nas duas edições: Configurações › Sincronização, com e-mail e senha
(opcional). Servidor: o projeto Supabase padrão do dono (não o
fiscal-intelligence, que não deve ser pausado nem tocado). Detalhes em
`docs/ARQUITETURA.md`, seção "Sincronização".

- **No servidor, "Confirm email" está ligado.** O e-mail padrão do Supabase só
  chega a quem é da equipe do projeto. Para o dono criar a conta sem depender do
  e-mail: Supabase › Authentication › Sign In / Providers › Email › desligar
  "Confirm email". Ou ele cria a conta e confirma pelo e-mail que chegar.
- Ainda não sincronizam: conversas do assistente e materiais dele (ficam em
  `settings`), Gerar e Exportar, análises de IA e o histórico de leitura.
- O plano gratuito do Supabase pausa o projeto depois de uma semana sem uso; a
  primeira chamada o acorda (pode levar alguns segundos).

---

### Retomar daqui (07/11) — próxima sessão

**No ar em 07/11:** site e APK #70 (PRs #99 e #100). O usuário testou o
assistente sem IA no tablet e aprovou ("está muito top"); a importação de PDF
e Word foi publicada logo depois, e ele ainda vai testá-la no aparelho.
Tamanho: com a saída da Concordância, o download do APK caiu de 26,6 MB (#68)
para 17,8 MB (#69/#70), e `public/` de 53,6 MB para 26,3 MB.

O que falta, na ordem combinada:

1. **Prompt Mestre integral.** Hoje `ASSISTANT_PROMPT` (`src/core/ai/assistant.ts`)
   condensa as 21 seções. Trocar pelo texto literal (o usuário tem o arquivo
   `Prompt_Mestre_Palavra_da_Fe.md`; pedir de novo se preciso). As travas do
   app ficam acima dele: comentário nunca é Escritura, referências conferidas,
   limites de sã doutrina.
2. **Ligar com as pregações do usuário.** No assistente, mostrar "O que você
   já pregou e anotou sobre isso": sermões (Gerador), estudos (Rhema) e
   anotações que citam a passagem ou o tema. Com IA, mandar esse material como
   "memória pessoal". Em "Conferir interpretação", escolher uma mensagem do
   Gerador para a auditoria. Só ligar o que já existe, sem duplicar telas.
3. **Testar com a IA real.** Todos os testes com IA usaram IA simulada.
   Revisar com o usuário uma resposta, uma auditoria, um documento e um
   material importado, gerados com a chave dele.
4. **Retorno do teste de PDF e Word no tablet.** Se algum arquivo dele não for
   lido direito (partes erradas, títulos quebrados), ajustar `materialImport.ts`
   com o arquivo real.
5. **Hub Resumos:** levar a correção do título em MAIÚSCULAS quebrado em duas
   linhas no PDF (feita em `hub-bible/src/core/data/materialImport.ts`) para
   `splitIntoSections` em `hub-resumos/src/core/text.ts`.
6. **Backup:** conversas (`assistant:conversations`) e materiais importados
   (`assistant:material:*`) ficam fora do backup. O documento pode ir para
   anotação, Gerador ou Rhema, que entram. Avaliar com o usuário se conversas
   e materiais devem entrar (materiais podem ser grandes).

**✅ Feito em 29/11** (`highlightVars`, `--hl-creme` e `--hl-creme-mix`: 70% nos temas claros, 30% no Preto e no Preto e amarelo). Pedido original de 24/11: marca-texto **Creme** na
Bíblia. O dono gostou do creme dourado das mensagens em HTML (`#f3e7c8`).
Atenção: o marca-texto pinta a cor a 26% (`reader.css`, `.hl` com
`color-mix`). Com `#f3e7c8` ele some no branco e no sépia. Usar um creme mais
forte, perto de `#e9c987`, para que a 26% dê o creme visível, e conferir nos
temas claros, no Marinho (conteúdo branco), no Preto e no Preto e amarelo.
Entra como categoria nova em `HIGHLIGHT_CATEGORIES` (`src/core/categories.ts`)
e como token `--hl-creme` em `tokens.css`, com entrada em Novidades.

**✅ Feito em 29/11 (antes era "para outro dia"): "Gerar em HTML" no assistente** — `src/core/ai/assistantHtml.ts`, modelo em `src/core/export/modelo-mensagem-topicos.html`. Pedido original: Quando
o dono gostar de um estudo feito pelo assistente bíblico, ele toca num botão
e o app monta o HTML pronto, em um de dois formatos:
- **mensagem por tópicos**: o modelo do Gerador, com menu, "Próximo",
  marcar onde parou e cronômetro;
- **apostila em página A4**: para o Rhema, a Escola e Estudos.

**Destino (decisão do dono):** o HTML vai para **Estudos** por padrão. Só
vai para outra aba (Gerador, Rhema ou Escola) quando ele escolher na hora.
Abre no Modo Pregação ou no Modo Aula como qualquer HTML importado.

Base: o modelo por tópicos lê o conteúdo de um bloco JSON
(`script#mensagem`, com `titulo`, `abertura` e `topicos[].blocos` dos tipos
`p`, `vs`, `h`, `b`, `q`, `fr`, `txt` e `decl`). Ver
`docs/manual-mensagem-html/exemplo-mensagem.html` e
`src/core/export/htmlMessage.ts`.

Regras:
- os versículos vêm da Bíblia do aparelho, nunca da IA;
- o texto da IA continua marcado como comentário;
- sem nome de livro, autor ou instituição no texto gerado.

**Para depois (pergunta de 30/11): edição em inglês da completa.** Viável,
em etapas:
1. preparar o app para trocar de idioma (hoje os textos estão escritos direto
   nos componentes);
2. traduzir as telas principais;
3. traduzir o assistente (prompts, estudo sem IA, tipologia, guias) e a Ajuda;
4. reconhecer os nomes dos livros em inglês;
5. gerar como terceira edição (como a 2.0).

A KJV (`public/bible/en_kjv`) já está no app. Antes de começar, perguntar ao
dono:
- para quem é a edição;
- se precisa de tudo (Rhema, Escola, assistente);
- se o inglês fica no mesmo app ou num APK separado.

Pendências anteriores que continuam abertas:

- **Piscada escura ao desbloquear o tablet** — ver "Retomar daqui (05/11)":
  falta o usuário dizer se é no APK ou no navegador e com qual tema.
- Melhorar os guias embutidos com versículos.
- Gerador: modelo de mensagem e design do texto conforme as mensagens do
  usuário.
- Leitor: `?v=N` não seleciona o versículo no primeiro toque.
- Verificar no aparelho o compartilhar versículo/imagem no APK.

Já resolvidos da lista de 06/11: "Experimente pedir" fora da tela e o motor
sem IA (0t); Concordância removida (0u); importação de PDF e Word (0v).

---

## Entregues em 07/11/2026

### 0t. ✅ Assistente sem IA (como o Hub Resumos) e tela limpa

- **"Experimente pedir" saiu.** O usuário achou as frases prontas
  "premeditadas". A caixa de pedido fica no alto; "O que você vai construir?"
  virou uma linha de botões com a explicação do escolhido embaixo.
- **Motor sem IA** (`src/core/data/studyEngine.ts`, `buildStudyWithoutAi`).
  Segue o princípio de autoria do Hub Resumos: nada é inventado, tudo vem
  literal das fontes do aparelho, e a interpretação fica para o pregador
  ("Para você escrever").
  - Ordem do prompt: texto → contexto imediato e referências cruzadas →
    original → dicionário → Cristo e Nova Aliança (tipologia) → guias e base
    doutrinária → "O texto diz / A interpretação sugere / A doutrina conclui /
    A aplicação propõe".
  - Mensagem vira esboço; resumo traz o essencial; auditoria traz os textos
    citados e um roteiro de conferência (seção 17 do prompt).
  - Tema fora do dicionário vira busca na Bíblia (`searchScripture`, depois
    de `ensureSearchable`), com prioridade ao que vem depois de "sobre" e às
    palavras mais longas.
  - Léxico: usa o importado (em português); do embutido entram só a palavra e
    a transliteração, porque ele é em inglês.
  - "Como produzir": Com IA / Sem IA. Sem chave, já começa sem IA. A resposta
    leva o selo "Montado do aparelho, sem IA".
- **Documento sem IA:** as respostas viram um texto só (título da primeira,
  sem o aviso repetido). O PDF abre com um aviso próprio, sem falar em IA.
- **PDF:** as letras hebraicas e gregas saem do arquivo (a fonte não as tem e
  apareciam quadradinhos); fica a transliteração. Na tela continuam.
- **Correção:** "Nova conversa" passou a limpar a passagem em foco.

### 0az. ⏳ Biblioteca doutrinária — leitor corrigido; a construir

**O que o usuário quer:** que o sistema "capte de forma inteligente" os livros
e isso influencie o assistente e a interpretação. Ele vai pôr **um livro por
dia**. Desenho combinado:
1. **Estante** (aba própria): importa PDF/Word; fica só no aparelho; o nome do
   livro nunca aparece no texto gerado.
2. **Perfil de cada livro:** por doutrina, a posição do autor (2–3 frases), os
   versículos-base, as palavras do original e os trechos-chave com página. Com
   IA, a IA lê; sem IA, definições, citações e frases centrais.
3. **Tela "O que aprendi com este livro":** aceitar / ajustar / recusar cada
   doutrina. Divergência entre livros aparece lado a lado. Doutrinas vetadas
   são recusadas sozinhas.
4. **Influência:** com IA, o perfil aprovado vai em todo pedido como linha
   doutrinária (a Escritura acima); sem IA, entra em "A interpretação sugere" e
   em "O que a sua biblioteca diz" (3–5 trechos). Na leitura, aba "Biblioteca".
5. Backup: item próprio em "O que levar na cópia".

**Decisão do usuário:** livro de doutrinas **prevalece** sobre o de Gordon Fee
("Entendes o que lês?"). Fee entra como **método** (regras por gênero:
epístolas, narrativas, Atos, parábolas, lei, profetas, salmos, sabedoria,
apocalipse); nas doutrinas, vale o livro de doutrinas. Ponto de atrito
conhecido: o capítulo de Atos (precedente histórico só é norma se o autor quis
ensiná-lo) × doutrinas tiradas de Atos (batismo no Espírito com línguas,
imposição de mãos).

**Feito (leitor, `materialImport.ts`), testado com os dois livros reais (não
ficam no repositório):**
- `stripRunningLines`: cabeçalho/rodapé repetido sai antes de montar o texto
  (o da apostila trazia o nome da instituição 33 vezes e virava título de
  parte). A linha do sumário e a primeira ocorrência do título ficam.
- `fixOcr`: "SI"→"Sl", "lCoríntios"→"1Coríntios", "M t 5.17"→"Mt 5.17" (só se
  virar referência válida) e, só em livro claramente escaneado, "D o"→"Do".
- Títulos de capítulo comparados sem espaços e em até 4 linhas; linha de
  sumário não se emenda à seguinte.
- Resultado: apostila 37 → 19 partes certas, 0 menções à instituição; Fee
  11 → 16 partes (os 13 capítulos), versículos 355 → 474.
- Falta: títulos do sumário com palavra partida pelo OCR ("dim ensões",
  "Isra e l"); os índices do fim do livro de Fee entram no último capítulo.
  Levar as mesmas correções para `hub-resumos/src/core/importers.ts`/`text.ts`.

**Segundo lote (24/11): três livros de Kenneth E. Hagin** ("O Espírito dentro
de nós e o Espírito sobre nós", "A autoridade do crente", "Compreendendo a
unção" em .doc). **Decisão do usuário: são a doutrina dele, "sem reservas"** —
na Biblioteca entram com prioridade máxima (acima do livro de doutrinas e de
Fee). Feito no leitor:
- `.doc` (Word 97–2003): `docToText` lê o Compound File e a tabela de peças;
  41 mil palavras, igual ao LibreOffice. O seletor do assistente aceita `.doc`.
- `normalizeReferences`: "Romanos 5. 17", "I Coríntios 14. 14", "2 REIS 3. 15"
  viram reconhecíveis (só se a referência existir). Unção: 2 → 132 versículos.
- Sumário: entradas seguidas com a mesma página são um título só.
- `withoutInstitution` (assistantMaterials): frase que cita a instituição
  ("Centro de Treinamento Bíblico RHEMA") não vira frase central nem vai à IA;
  a palavra grega rhēma continua.
- Doutrinas vetadas: nenhuma nos três. Atenção para a Biblioteca: "a unção se
  foi" (unção *sobre*, para o ministério, que varia) **não** é a vetada
  "Espírito que entra e sai" (o Espírito *dentro*, permanente). O filtro precisa
  distinguir as duas.
- Próximo (passo 2): as "frases centrais" de hoje são quase sempre citações
  bíblicas. O perfil precisa separar o que o autor AFIRMA ("Quando Cristo subiu
  aos céus, transferiu Sua autoridade à Igreja") do que ele cita, e descartar
  ficha de edição ("Título original… Tradução…").

**"Compreendendo a unção" fechado (24/11), a pedido do usuário:** em vez de
esperar a Biblioteca, virou uma **base doutrinária** (.json, formato
`hub-bible/base-doutrinaria`) com 6 guias / 22 passos — unção dentro e sobre;
Jesus, modelo do ministério ungido; dons ministeriais; aumentar e entregar-se;
cura; unção coletiva. Escrita com palavras próprias, sem nome do livro nem do
autor, e com a distinção explícita "o Espírito que habita não entra e sai; o
que varia é a manifestação da unção para o serviço". Testada: o app aceita, os
guias abrem e o assistente sem IA usa a base em Atos 10:38. O arquivo foi
entregue ao usuário e **não fica no repositório**.
- **Resolvido:** `importDoctrinalPack` agora **soma** (guia novo entra, mesmo
  `id` atualiza) e devolve `{pack, added, updated}`; `removePackGuide(id)` tira
  um guia só. Na tela: "Acrescentar", "Remover tudo" e, no guia, "Remover este
  guia". Teste: 30.
- **Base entregue (24/11): "Minha base doutrinária", 15 guias / 54 passos** —
  Unção (6), O Espírito dentro e sobre nós (3), A autoridade do crente (3) e
  Doutrinas Básicas (3: sã doutrina; inspiração e confiabilidade; os seis
  fundamentos de Hebreus 6). Usuário não tinha base importada. Arquivo fora do
  repositório; o assistente sem IA usa a base em Efésios 1:20, Hebreus 6:1 e
  João 7:38. O livro de Fee não entrou: é método, fica para a Biblioteca.
- **Terceiro lote (13/12): "Zoe"** (livro escaneado, lido inteiro). Virou
  uma base de 7 guias, 35 passos e 121 referências, com ids `zoe-*`: vida de
  Deus; nova criatura; andar na luz; receber e senhorio; reinar em união;
  resistir ao diabo; dom da justiça. Os testemunhos, os nomes de pregadores e
  a visão ficaram de fora. O arquivo foi entregue e não fica no repositório; o
  usuário importou ("7 guias acrescentados"). O seletor recusava o .json no
  Android, então tiramos o `accept` e passamos a tolerar BOM (PR #161, APK 130).
- **Próximos livros:** cada um vira um .json com ids próprios (prefixo do
  tema) e é importado com "Acrescentar".
- **A base influencia o assistente (24/11):** `findGuidesForRequest` (em
  `doctrinalPack.ts`) acha guias por **todas** as passagens do pedido e pelo
  **tema** (título do guia, ou duas palavras do passo, ou o nome do passo;
  palavras genéricas como "mundo" e "poder" não contam). Sem IA: seção "Na sua
  linha doutrinária", pontos da Folha de apoio e do Resumo vêm da base, e um
  pedido só por tema usa os versículos dos guias. Com IA: o bloco vai com
  "interprete dentro dela; os guias vêm em ordem de prioridade" e a regra 1 do
  prompt diz que a Escritura fica acima. A aba Análise do versículo continua
  pela passagem (`findGuidesForPassage`). Teste: 12 + 16 temas (10 na base, 6
  fora, sem falso positivo).
- **Mensagens em HTML (25/11):** formato `html` em `attachments.ts` (Gerador,
  Rhema, Cursos e Escola usam o mesmo sistema). `DocumentViewer` exibe num
  `iframe` com `sandbox="allow-scripts allow-modals allow-popups"` — os scripts
  da mensagem rodam (menu, tópicos, cronômetro), sem acesso aos dados do app;
  por isso a marca de onde parou e o tamanho da letra dela não ficam salvos ao
  fechar. "Imprimir" (só no site) manda `postMessage('hub-imprimir')` a um
  ouvinte injetado; "PDF" (`core/export/htmlMessage.ts`) lê o bloco
  `script#mensagem` (formato do "Modo Púlpito" do usuário) ou, sem ele, a
  página comum (h1/h2 abrem tópicos) e monta com pdfmake em marinho e dourado
  (`pdfFromDefinition` em `pdf.ts`). Teste: 44.
  **Correção (APK 95 → 96):** no Modo Pregação/Aula a barra de baixo some em 3 s
  e volta com um toque no documento — mas o toque dentro do `iframe` não chega
  ao app, e o pregador ficou sem o botão da Bíblia ao lado. Com HTML,
  `DocumentStage` deixa a barra sempre à vista e fixa embaixo (sem A−/A+ e
  aparar, que são da página PDF), e a mensagem ocupa o palco até ela. Teste: 18.
- **Regra do usuário para os livros (24/11): ler o livro INTEIRO, do começo ao
  fim, e cobrir TODOS os assuntos que ele trata** — não trabalhar com amostra
  de frases. Na entrega, mostrar a tabela "tema → onde está no livro → em que
  guia entrou" e dizer o que ficou de fora e por quê. O Doutrinas Básicas vol. 1
  foi feito por amostra e ficou incompleto (pecado/queda, salvação,
  regeneração, Espírito Santo, últimas coisas, criação–queda–redenção–
  glorificação): **refazer amanhã (25/11)**, lendo tudo; ids `doutrina-*` para
  atualizar sem duplicar. Deus, justificação e santificação quase não aparecem
  no vol. 1 — pedir os volumes seguintes.
- **Para depois (pedido do usuário, "depois fazemos"): a automação.** O app
  fazer sozinho o que foi feito à mão: em Guias Doutrinários, "Criar guias de
  um livro" → lê o livro (PDF/Word/.doc) → um passo por capítulo (conceito do
  título; resumo e explicação = afirmações do autor, não citações nem relatos
  em 1ª pessoa; textos = versículos mais usados no capítulo; aplicação; termos
  do original do dicionário). Com IA, capítulo a capítulo em JSON, com
  palavras próprias e sem nomes. Tela "O que aprendi com este livro": nome do
  guia (nunca o do livro), marcar/desmarcar passos, "Salvar na minha base"
  (soma). Nada foi implementado ainda.

### 0ay. ✅ Análise: as opções voltam ao alto, também sem chave

O usuário achou pior a aba Análise do 0av ("o antigo era melhor"): no tablet
dele não há chave de IA ativa, e a aba mostrava só o convite ao assistente.
Agora a lista das 6 análises (4 no capítulo) fica sempre no alto. Sem chave,
as análises já salvas abrem; as outras mostram o aviso com "Configurar a IA".
"Aprofundar no assistente" virou botão pequeno no rodapé. Teste: 40.

### 0ax. ✅ Tela de Novidades

`src/core/whatsNew.ts` guarda o que mudou em cada atualização, em palavras do
usuário. **A cada PR com mudança visível, acrescente uma entrada no topo, com
`id` novo.** `WhatsNewPrompt` abre uma vez, depois da atualização, com o que
não foi visto (`hub-bible:novidades:visto`); quem nunca viu recebe as duas
últimas; quem acabou de instalar (sem `hub-bible:appearance`) não recebe nada.
Página `#/novidades`, com atalho em Configurações › Sobre. `full: true` e
`reducedTitle` escondem da edição 2.0 o que cita Rhema e Escola. Teste: 20.

### 0aw. ✅ Ajuda em dia, e o manual completo gerado da Ajuda

- Ajuda: títulos dos Salmos (Ler a Bíblia); as duas edições do APK e qual é
  esta; "Aprofundar no assistente" no tópico do assistente; a folha de apoio
  sem IA (o texto ainda falava em "esboço… e apelo"); Cursos e backup sem citar
  o Rhema na edição 2.0 (os textos usam `HAS_RHEMA`).
- Os tópicos saíram de `HelpPage.tsx` para `src/features/help/topics.ts` (só
  texto). `scripts/build-manual.mjs` gera `public/manual.html` desses tópicos;
  roda em `npm run build` (e `npm run manual:build`). O manual escrito à mão
  estava meses atrás; os tópicos "Problemas comuns" e "O que ainda não existe",
  que só havia nele, saíram. Teste: 27.

### 0av. ✅ Estudo guiado leva ao assistente ("Aprofundar no assistente")

Decisão (o usuário deixou "veja o melhor e faça"): manter as análises rápidas
da aba "Análise" (salvas no aparelho, abrem sem gastar a API) e ligá-las ao
assistente, em vez de substituí-las.
- Botão "Aprofundar no assistente" no fim da lista e depois de cada análise:
  abre `#/assistente?ref=…&pedido=…`. O assistente preenche a passagem em foco,
  o pedido ("Estude João 3:16.") e o objetivo "Estudo sistemático", e limpa o
  endereço. **Não envia sozinho**: com IA, enviar gasta a chave.
- **Sem chave de IA a aba "Análise" e a ação "Análise" da seleção agora
  aparecem** (antes sumiam, e o usuário estranhou no iPad). Levam ao assistente,
  que funciona sem IA. O botão de exegese do capítulo, no alto, continua só com
  IA.
- Ajuda: dois passos novos no tópico "Estudo guiado". Teste: 38.

### 0au. ✅ Aviso de "Atenção" antes de atualizar o APK, e o PDF "Como atualizar"

- **Aviso de versão nova no APK** (`src/core/apkUpdate.ts`,
  `ApkUpdatePrompt` em `src/app/UpdatePrompt.tsx`). Só no APK (no site quem
  atualiza é o service worker): 4 s depois de abrir, consulta
  `releases/latest` do GitHub, lê o número de `apk-vN` e compara com
  `__HUB_BUILD__`. Oferece **só o arquivo da mesma edição** instalada
  (`farol-da-palavra.apk` ou `farol-da-palavra-2.0.apk`). "Depois" guarda a
  versão dispensada (`hub-bible:apk-update:dismissed`). Sem internet, nada
  aparece. Só funciona a partir do primeiro APK compilado com este código.
- **"Atualizar" abre "Atenção antes de atualizar"**: backup antes (com a data do
  último backup fora do aparelho, ou o aviso em vermelho de que nunca houve),
  instalar por cima e nunca desinstalar, permitir a fonte e tocar Atualizar,
  conferir a versão em Sobre, e qual edição é. Botões "Fazer o backup antes"
  (vai para Configurações) e "Baixar a versão N".
- **PDF "Como atualizar sem perder nada"** em `public/como-atualizar.pdf`, com
  cartão na Ajuda (usa `deliverFile`, funciona no APK). A fonte é
  `docs/manual-atualizar/manual.html`; para refazer, imprima no Chromium em A4
  com fundo. Não cita Rhema (o arquivo é público).
- Ajuda: o tópico do APK deixou de dizer que não há aviso de versão nova.
- **PDF "Mensagem em HTML — passo a passo"** em `public/mensagem-html.pdf`
  (15 páginas 16:9, fotos reais do app com marcas douradas numeradas), cartão
  na Ajuda. Gerado por `docs/manual-mensagem-html/gerar.mjs` (instruções no
  topo do arquivo) sobre a edição 2.0, para o menu não mostrar Rhema/Escola.
  A mensagem das fotos é um exemplo neutro (`conteudo-exemplo.json`, Salmo 23,
  textos da Almeida 1911) — nunca use uma mensagem real do dono: o arquivo é
  público. Refaça o PDF quando a tela do Gerador ou do Modo Pregação mudar.

### 0at. ✅ Edição 2.0: sem Rhema e sem Escola de Ministros (só APK)

Mesmo código, mesmo nome "Farol da Palavra".
- `HUB_EDITION=reduzida` no build vira `__HUB_EDITION__`; `src/core/edition.ts`
  exporta `HAS_RHEMA` e `APP_VERSION` (`1.0.N` na completa, `2.0.N` na 2.0).
  Sem `HAS_RHEMA` saem do menu, do Início, da Ajuda, da seleção do versículo e
  do editor os acessos ao Rhema e à Escola.
- `android.yml` gera os dois APKs na mesma versão (Release) do GitHub:
  `farol-da-palavra.apk` (completa, `app.hubbible.leitor`, que nunca muda) e
  `farol-da-palavra-2.0.apk` (`app.hubbible.leitor.v2`, instala ao lado, com
  dados próprios). O site e o iPad continuam na completa; não há site da 2.0.
- O pedido do usuário: cada edição instalada só atualiza para ela mesma.

### 0as. ✅ Tema "Preto" — leitura à noite, com relevo

Pedido do usuário, com foto de um app em fundo preto: "design nesta cor preta,
leitura à noite… podem ter um relevo para destacar". O tema novo é `preto`.
- **Fundo:** quase preto (`#141518`), não preto puro, pela mesma razão do
  Escuro: no preto absoluto, a borda das letras claras vibra.
- **Superfícies e destaque:** superfícies grafite e destaque azul-claro
  (`#a8c7fa`).
- **Relevo (`styles/preto.css`):** sombra escura embaixo das letras (Bíblia,
  títulos, assistente, aba Estudar) e brilho quase invisível em cima; cartões,
  botões e o item ativo do menu levemente elevados, e os botões afundam ao
  toque.
- **Onde aparece:** Configurações, o "Aa" da Bíblia e o ciclo do botão de
  tema; alto contraste incluído.
- **Ajuda:** agora fala em onze temas.

Teste: fundo e relevo aplicados, contraste do texto de 14,9:1 e sem rolagem
lateral.

Ajuste pedido depois, com print do tablet: os ícones do menu lateral passaram
a usar o mesmo azul dos ícones do Início (`--accent-strong`), também no item
ativo. Os outros temas não mudam.

### 0ar. ✅ Aba "Escola de Ministros", igual ao Rhema

Pedido do usuário: "crie a aba Escola de Ministros igual a Rhema, só muda o
nome": importar a apostila e dar aula no Modo Aula.

Usa o mesmo documento `study`, o mesmo editor (`RhemaEditorPage`) e o mesmo
Modo Aula. O campo novo `Study.shelf = 'escola'` não tem índice, então não
muda o esquema do banco, e vai no backup. `DocList` ganhou `filter`: o Rhema
esconde os da Escola, e a Escola (`EscolaPage.tsx`, rotas `/escola` e
`/escola/:id`) mostra só os dela. O botão de voltar do editor e do Modo Aula
leva à aba do estudo (`studyRoute`). O menu ganhou o ícone `school` (capelo),
logo depois do Rhema. No backup, o item virou "Apostilas do Rhema e da Escola
de Ministros (arquivos)". A Ajuda ganhou um tópico.

Teste: 15 (390 e 1280 px): menu, importar PDF, Modo Aula, voltar à Escola e
listas separadas nos dois sentidos. Testes de backup sem falhas.

### 0aq. ✅ Correção: o app fechava ao baixar o backup grande (APK)

O usuário mandou print: "Farol da Palavra foi fechado forçadamente devido a
um erro interno" ao tocar em "Baixar o arquivo". Com as Bíblias e as
apostilas, o backup passa de dezenas de MB. O app fazia
`JSON.stringify` do backup inteiro (um texto único), convertia tudo para
base64 e mandava numa só chamada `Filesystem.writeFile` à ponte do Android,
copiando dezenas de MB várias vezes. Isso esgotava a memória, e o Android
fechava o app.

Agora:
- `backupToBlob` (`backup.ts`) monta o mesmo JSON em pedaços, cada livro de
  Bíblia e cada arquivo num trecho;
- `writeInChunks` (`nativeFiles.ts`) grava em partes de 1 MB: `writeFile` na
  primeira e `appendFile` nas seguintes. Vale para "Baixar o arquivo", para
  "Salvar no Google Drive" e para os PDFs gerados.

Teste (sem aparelho; a gravação foi simulada): backup de 35 MB com 3
Bíblias e um PDF de 5 MB. Saiu idêntico ao `JSON.stringify` e foi gravado em
36 partes de no máximo 1,33 MB, contra um bloco único de uns 47 MB antes. O
arquivo saiu igual byte a byte e restaurou intacto. Regressões de backup e
`test:export` sem falhas. Falta confirmar no tablet.

Ainda a observar: restaurar um arquivo muito grande **no próprio tablet** lê o
arquivo inteiro de uma vez (`readJsonFile`). No notebook não preocupa; no
tablet, se fechar também, é o próximo ponto a mudar.

### 0ap. ✅ Manual de instalação no iPhone e no iPad (PDF)

Pedido do usuário: o manual de instalar no iPad e no iPhone, em PDF, para
baixar. São 2 páginas A4, com as fontes e as cores do app:
- QR Code para `https://hub-pregacoes.vercel.app/` (lido de volta do PDF
  para conferir);
- passo a passo pelo Safari, com onde fica o Compartilhar no iPhone e no iPad;
- primeiros passos e como trazer os dados do tablet pelo backup;
- dia a dia e "Se algo não funcionar";
- o aviso de que ainda não foi testado em aparelho Apple.

O PDF está em `public/manual-iphone-ipad.pdf` (o site o serve). A Ajuda tem o
cartão "Manual de instalação — iPhone e iPad (PDF)" › Baixar PDF, que usa
`deliverFile` e por isso funciona também no APK. A fonte do PDF está em
`docs/manual-iphone-ipad/` (HTML + `qr.svg`); para refazer, abra o
`manual.html` no Chromium e salve em PDF A4 com fundo.

Na mesma mudança, o passo de backup na Ajuda do iPhone deixou de citar o nome
antigo "Exportar meus dados". Teste: 6.

### 0ao. ✅ Backup: Sermões e Cursos à parte, desmarcados

Pedido do usuário: "para este tipo de backup não vai cursos e sermões; só vai
a apostila do Rhema". As novas partes são `sermons` (tabela `sermons`) e
`courses` (tabela `devotionals`), com `off: true`, ou seja, desmarcadas.

O arquivo de cada anexo vai com a parte a que pertence (`attachmentOwners`).
"Apostilas do Rhema (arquivos)" leva só os anexos que não são de sermão nem
de curso.

Parte desmarcada fica **fora** do arquivo, e não como lista vazia. Assim
`restoreBackup`, mesmo em `replace`, não apaga os sermões e cursos do outro
aparelho. As cópias automáticas continuam levando sermões e cursos.

Teste: 9. O teste das escolhas passou a esperar 9 itens. O
`e2e-backup-ui`, da antiga caixinha "Levar tudo", ficou obsoleto.

### 0an. ✅ Backup: escolher item por item o que levar

Pedido do usuário: "levar todas as Bíblias e os tipos de coisas quero
escolher". O "Levar tudo" virou a lista "O que levar na cópia":
- **sempre:** Meus textos;
- **para escolher:** Bíblias importadas, arquivos das apostilas e cursos,
  Assistente bíblico (com as análises do Estudo guiado), base doutrinária,
  dicionários e comentários importados, configurações.

Tudo vem marcado. A escolha fica em `hub-bible:backup:parts`. Cada item
mostra o que tem e quanto ocupa (`estimateBackupParts`; os verbetes dos
dicionários são medidos por amostra).

No núcleo, `BackupOptions.parts` e `wants()`. O antigo `complete` vale como
tudo marcado, e as cópias automáticas continuam leves. A restauração não
mudou: devolve o que estiver no arquivo.

Teste: 22 (390 e 1280 px). O arquivo com Assistente e Dicionários
desmarcados leva as duas Bíblias, o PDF, a base, as configurações e os
textos, sem o que foi desmarcado; a escolha fica guardada; a restauração
num aparelho vazio funciona. O teste do backup completo segue com 11 de 11.

### 0am. ✅ Menu: só "Farol da Palavra", numa linha

Pedido do usuário, com print do tablet: o subtítulo "Bíblia e ministério"
saiu, e o nome ficava em duas linhas ("Farol da" / "Palavra"), porque a letra
do sistema Android estava aumentada. Agora `.rail-brand-name` não quebra
linha, e `useFitOneLine` (`AppLayout.tsx`) mede o nome já desenhado e reduz
a letra só o necessário para caber ao lado da marca e do botão de recolher.
A medida real enxerga o aumento do sistema, que um cálculo pelo CSS não vê.
Teste: 5 combinações de largura, letra (1×, 1,5×, 1,8×) e tema.

### 0al. ✅ "Mensagem" virou "Folha de apoio"; Dicionário com o léxico em português

Pedidos e decisões do usuário (revisão do que não tinha função):

- **Folha de apoio** no lugar de "Mensagem" no assistente. O id interno segue
  `mensagem`, para as conversas já salvas não se perderem. O conteúdo é o de
  sempre, mas sem estrutura de pregação ("não coloque apelo").
  - Formato: Texto-base, Ideia central, Pontos (com o conteúdo e os
    versículos), Cristo e a Nova Aliança, No original, Para refletir
    (perguntas) e Para anotar.
  - Vale para a IA (`GOAL_HINT`/`DRAFT_SHAPE`) e para as três montagens sem IA
    (`messageText`, material, dois materiais).
  - O documento segue para o Rhema ("Continuar no Rhema"); `sendToSermon` saiu.
  - No Gerar e Exportar abre como "Estudo para pequenos grupos" (com espaço
    para anotar).
  - Teste: 32. Os testes antigos passaram a esperar a folha.
- **Dicionário** (`DictionaryPage.tsx`): em "Todos", vem primeiro o léxico
  grego e hebraico em português, o mesmo do assistente (`LexiconHitCard`
  separado em `LexiconPanel.tsx`), e depois os dicionários importados. O
  Strong embutido, em inglês, não aparece solto: fica fechado no verbete. Com
  um dicionário escolhido, a busca é só nele, como antes. Os versículos abrem
  ao lado. Teste: 20.
- **Ficam como estão (decisão do usuário):** a seção Sincronização, a Bíblia
  em inglês (KJV), Cursos e Rhema separados, os endereços antigos que só
  redirecionam e a antiga Biblioteca sem tela.
- **Em andamento:** a "Biblioteca doutrinária" — ver 0az.

### 0ak. ✅ Backup completo: levar o tablet inteiro para o notebook

Pedido do usuário: o backup deve levar "tudo — Bíblia, tudo que eu fiz".
Antes ficavam de fora:
- os arquivos importados (PDF/Word das apostilas, cursos e sermões);
- o Assistente bíblico;
- os dicionários e comentários importados;
- as análises do Estudo guiado.

Agora `createBackup(settings, { complete: true })` acrescenta `extra`:
- `attachments`, com o arquivo em base64 que volta como Blob;
- `dictionaries`/`dictionaryEntries` e `commentaries`/`commentaryEntries`;
- `aiAnalyses`;
- os registros de `settings` que são do usuário (`assistant:*`,
  `doctrinal-pack`, `export:*` e `book:*`, este para o livro que vem). As marcas
  internas (`repair:*`) ficam fora.

Com `complete`, as Bíblias importadas também vão. As chaves de IA
(localStorage) não vão, de propósito. `restoreBackup` devolve tudo, tabela por
tabela, e a tela aplica as configurações do arquivo (tema, letra, tamanho).

Na tela, "Levar tudo (recomendado para trocar de aparelho)" vem marcado por
padrão. As cópias automáticas dentro do app continuam leves, sem `complete`.

Teste: viagem tablet → notebook em dois navegadores limpos. Chegaram a
anotação, o estudo, o PDF idêntico byte a byte, a conversa e o material do
assistente, a base doutrinária, o dicionário, o comentário, a Bíblia importada
e o tema. A marca interna ficou fora e não havia chave de IA no arquivo. Pela
tela: "Levar tudo" marcado, o arquivo baixado leva tudo e a restauração por
"Restaurar de um arquivo" funciona.

### 0aj. ✅ Assistente: "Refazer" a última resposta da IA

Pedido do usuário. Na última resposta da IA (não nas montadas sem IA, que
sairiam iguais) há "Refazer". Ele manda o mesmo pedido com as mesmas escolhas:
texto, modo, profundidade, passagem, objetivo e materiais. Para isso o pedido
passou a guardar `materialId`/`materialId2`; nas conversas antigas, o material
é achado pelo título. A resposta nova entra no lugar da antiga, que fica em
`previous`. "Voltar à versão anterior" troca uma pela outra, e as duas ficam
salvas na conversa. Se a IA falhar, a resposta atual continua e o erro aparece.
Teste: 30 (390 e 1280 px).

### 0ai. ✅ Salmos: o título sai do versículo 1 e vai para cima, em itálico

O usuário mandou exemplo de outro app: o título do salmo ("Salmo de Davi
quando fugia de Absalão, seu filho") em itálico acima do texto, e o
versículo 1 só com o texto bíblico.

`core/bible/psalmTitles.ts`: `splitPsalmTitle` reconhece o começo típico de
título, só no versículo 1 dos Salmos. São frases iniciadas por "Salmo",
"Ao mestre de canto", "Cântico", "Oração", "Masquil", "Mictão" etc., até 4
frases, e "Ele disse:" fecha o título do Sl 18. "Aleluia!" fica no texto.

`separatePsalmTitles` tira o título, ajusta as posições dos números Strong e
guarda o título em `pericopes` com `kind: 'superscription'` (marca
`psalmTitlesSeparated`). Roda em dois momentos:
- na importação (`storeTranslation`);
- uma vez em cada tradução já importada, ao abrir o app
  (`separateImportedPsalmTitles` em `App.tsx`), sem precisar reimportar.

O leitor mostra `.psalm-title` acima do número do capítulo, depois do
subtítulo do trecho. Busca, citações e assistente passam a ver o versículo
sem o título.

Teste: 13 títulos reais (inclusive Sl 51 e 18 longos; Sl 1 e 91 sem título;
Sl 111 e 150 com "Aleluia"); 9 no app (importação, correção da tradução já
importada, Strong nas palavras certas, título em itálico acima).

### 0ah. ✅ Tamanho da letra, léxico grego e hebraico, e vocabulário proibido

Pedidos do usuário:
- **Tamanho da letra** no assistente e na aba Estudar: `assistantScale` em
  `SettingsContext.tsx` (padrão 1, de 85% a 160%), variável `--assistant-scale`.
  Controle A− / A+ (`components/TextSizeControl.tsx`) no alto das duas telas, e
  também em Configurações. O PDF e o Word não mudam.
- **Léxico grego e hebraico no assistente** (`core/data/lexiconLookup.ts` e
  `features/assistant/LexiconPanel.tsx`). Aceita a palavra em português, a
  transliteração, o número de Strong ou a palavra no original (com ou sem
  sinais, `findByLemma`). Mostra primeiro o que está em português: dicionário
  teológico, grupos de sentido e dicionários importados. Depois, os versículos
  da tradução com Strong. A definição de Strong embutida, em inglês, fica num
  "detalhes" fechado no fim.
  - Abre pelo botão "Léxico".
  - Abre pelos números de Strong das respostas, que viraram link (`onStrong`
    no `Markdown`).
  - Abaixo do versículo tocado (sugestão do usuário): `passageWords` lista as
    palavras do original da passagem (dicionário teológico + Strong da
    tradução), e o verbete abre ali mesmo, sob o texto.
- **Doutrinas que não entram** (bloco "DOUTRINAS E LINGUAGEM QUE NÃO ENTRAM"
  no prompt do assistente, `assistant.ts`, e do Estudo guiado,
  `chatProvider.ts`). Cada uma vai com a resposta bíblica:
  - maldição hereditária;
  - cura interior / restauração interior (e "cura das emoções" etc.);
  - regressão;
  - "pecador redimido" como identidade do crente;
  - o Espírito Santo que entra e sai do cristão;
  - autocomiseração.

  Se o tema vier no pedido ou num material, a IA não o desenvolve: diz em
  poucas linhas, com a Escritura, por que não se sustenta. O conteúdo embutido
  do app não traz nenhuma delas (conferido). Teste: as sete marcas vão no
  pedido à IA.

Teste: 48 (24 em 390 px e 24 em 1280 px). Regressões sem falhas. O teste
antigo do assistente passou a esperar o G4102 como link.

### 0ag. ✅ Gerar e Exportar: aba "Estudar" com links nos versículos

Pedido do usuário: estudar dentro do app o que foi criado, com link 🔗 nos
versículos como no assistente. Decidido com ele: aba no documento do Gerar e
Exportar (onde tudo chega — assistente, Gerador, Rhema), não módulo novo.
`features/export/StudyTab.tsx` desenha o mesmo `RenderDoc` do PDF em letra
de leitura; toda referência achada no texto (`findInlineReferences`, inclusive
"Jo 10.11") e conferida na tradução (`validateReferences`) vira botão que
abre o `VersePreview` — painel lateral em tela larga, folha no celular. Não
altera o documento nem os arquivos. Teste: 22 (390 e 1280 px).

**Correção achada no teste:** pedir um capítulo inteiro ao assistente sem IA
("Salmo 23", "João 3") devolvia só o título. Agora capítulo de até 10
versículos entra inteiro; o mais longo entra pelos versículos-chave que o
dicionário teológico conhece nele (Jo 3:3, 3:5, 3:14, 3:16), e as doutrinas
ligadas ao capítulo entram no estudo (`gather` em `studyEngine.ts`).

### 0af. ✅ APK direto, sem zip

O zip do Artifacts (v77) deu "Não foi possível extrair" no tablet do usuário,
embora estivesse completo (17,83 MB, o mesmo tamanho do GitHub). O
`android.yml` agora publica também uma versão (Release) `apk-vN` com o arquivo
`farol-da-palavra.apk` — baixa sem login e instala com um toque. Link fixo da
última: `releases/latest/download/farol-da-palavra.apk`. O Artifacts continua.

### 0ae. ✅ Assistente: dois materiais lidos juntos

Pedido do usuário: trabalhar dois arquivos correlacionados num estudo só.
Com um material escolhido e mais de um importado, aparece "Segundo material
(opcional)". Sem IA, `buildFromTwoMaterials` (`studyEngine.ts`) cruza os dois:
primeiro os versículos que ambos citam (com o texto da Bíblia e uma frase de
cada um — `sentencesCiting` em `assistantMaterials.ts`), depois as doutrinas
em comum (`sentencesAbout`), e por fim o que cada um acrescenta. Funciona em
estudo, mensagem, resumo e conferir. Nos textos aparecem só "Material 1" e
"Material 2", nunca o nome do arquivo. Com IA, os dois vão separados
(`=== MATERIAL 1/2 ===`, até 20 mil caracteres cada) com `TWO_MATERIALS_RULES`:
comparar e integrar, e quando divergem o texto bíblico decide. Teste: 30 (390 e
1280 px), regressões do assistente sem falhas.

Conferido com dois PDFs reais do usuário sobre o Salmo 23 (que não ficam no
repositório). O que isso corrigiu:
- **Títulos grudados nas frases:** no PDF, uma linha curta e sem pontuação,
  entre uma frase terminada e uma maiúscula, é título e fica fora
  (`paragraphsOf`). Número de lista que o PDF solta no fim da linha
  ("alimento,1.") e hífen com espaço ("Leva- me") são limpos.
- **Frase que não é do autor:** sai a que é só referência e citação bíblica,
  o pedaço final de uma citação, a introdução de lista terminada em ":" e o
  trecho em que o material transcreve a Bíblia com número de versículo
  (`authorWords`).
- **Repetição:** cada frase aparece uma vez no estudo inteiro.
- **Versículos em comum** contam por sobreposição (Sl 23:1-4 e Sl 23:3 são o
  mesmo trecho) e são agrupados por passagem: o salmo sai citado uma vez, não
  Sl 23:1, 23:4, 23:1-4… em sequência.
- **Título:** quando os dois giram em torno da mesma passagem, o estudo leva o
  nome dela ("Salmos 23 — dois materiais").

### 0ad. ✅ Ministerial com visual novo e tema Institucional

Pedido do usuário, com imagens de referência de outro sistema dele ("Centro
de Gestão Integrada"), uma escura e uma clara.
- **Ministerial** deixa o marinho com dourado e vira azul-marinho profundo com
  destaque azul-claro; item ativo do menu em pílula azul cheia (`#3a78c8`,
  para o branco ter contraste), monograma azul. Tokens em `tokens.css`,
  detalhes em `styles/institucional.css`.
- **Institucional** (tema novo, `institucional`): conteúdo claro cinza-azulado
  com cartões brancos e títulos em marinho; menu lateral e barra de baixo em
  azul sólido `#1f4373` (tokens redefinidos só dentro deles, como no
  Esmeralda); topo branco. Entra no ciclo do botão de tema, em
  Configurações e no "Aa".
- O "Aa" passou a listar também Ministerial e Azul safira, que só existiam em
  Configurações.

### 0ac. ✅ Letra própria para o Assistente bíblico

Pedido do usuário ("onde escolho a letra dos resumos?" — do assistente). A
letra da leitura não valia para o assistente. Novo `assistantFont` em
`SettingsContext.tsx` (padrão `sans`, a letra que ele sempre teve), variável
`--font-assistant` aplicada às respostas, à prévia e ao texto do documento
(`assistant.css`). Seletor "Letra" no alto da tela do assistente e em
Configurações, com as mesmas quatro opções (`READER_FONT_OPTIONS`). O PDF
continua com as fontes do tema de exportação. Teste: 14.

### 0ab. ✅ O app passa a se chamar "Farol da Palavra"

Pedido do usuário: "Hub Bible" era quase o inverso de *Bible Hub*. Nome
escolhido por ele: **"Farol da Palavra"** — no ícone, no título e em todo lugar,
sem o "O" (ele pediu para tirar) (Sl 119:105). O ícone já era um farol desde o começo — não mudou;
o monograma do menu passou de "HB" para "FP".
- Mudou o nome **visível**: menu, tela inicial, título da janela, manifesto
  do PWA (`name`/`short_name`), `capacitor.config.ts` e `strings.xml` do
  Android, Ajuda, manual, "Sobre" (com "Antes se chamava Hub Bible"), imagem
  do versículo, metadados do PDF/Word, rodapé do backup em HTML e o prompt
  da IA.
- **Não mudou, de propósito:** pasta `hub-bible/`, `applicationId`/`appId`
  `app.hubbible.leitor`, o banco Dexie, as chaves `hub-bible:*` e o formato do
  backup. Mudar apagaria os dados ou faria o Android instalar como outro app.
- **Pendente:** o Hub Resumos ainda escreve "Hub Bible" nos textos dele
  (envio ao Hub Bible, endereço do Hub Bible). O usuário pediu "somente ele
  agora".
- Também pendente, pedido para depois: o livro em PDF "As doutrinas da
  Bíblia" — ler e montar uma base doutrinária só para o aparelho dele, ou
  enriquecer o app se for domínio público ou ele tiver autorização.

### 0aa. ✅ Mais duas opções de letra na leitura: Lora e Source Sans

Pedido do usuário. As fontes já vinham no app para os PDFs (`public/fonts`,
licença OFL, no precache do service worker), então não há download nem
aumento de tamanho. `ReaderFont` e `READER_FONT_OPTIONS` em
`SettingsContext.tsx` (o seletor de "Aa" e o de Configurações usam a mesma
lista); `src/styles/fonts.ts` registra o `@font-face` a partir de
`import.meta.env.BASE_URL` (base './' do Vite). As duas opções antigas não
mudaram. Teste: as quatro opções, as duas novas carregando de verdade.

### 0z. ✅ "Montar documento" usa o texto da conversa, como está

O usuário notou que "Montar documento" mandava a IA reescrever tudo — e o que
já tinha vindo na conversa estava "muito bem montado e o suficiente"; o texto
novo podia perder o que ficou bom (e custava outra chamada). Agora
`openDocument` (AssistantPage.tsx) só junta as respostas
(`documentFromAnswers`), sem IA. "Redigir com a IA" continua no documento,
como escolha, com Desfazer. Versículos no fim vêm ligados quando a conversa
teve resposta da IA (ela só cita a referência). Teste do documento: 44.

### 0y. ✅ Uma chave para cada IA: ChatGPT, Claude e Gemini

Pedido do usuário: lugar nas Configurações para as chaves do ChatGPT e do
Claude. Antes havia uma chave só, apagada ao trocar de provedor.
- `core/ai/config.ts`: `AiSettings` guarda `keys` e `models` por provedor e
  qual está em uso; `loadAiConfig()` continua devolvendo a configuração em uso
  (o resto do app não mudou). O formato antigo `{ provider, apiKey, model }` é
  convertido ao ler, sem perder a chave.
- `AiConfigPanel.tsx`: "IA em uso" e uma caixa por provedor (chave, modelo,
  Testar, Usar esta, Apagar chave). A primeira chave cadastrada já entra em
  uso; apagar a chave em uso passa para outra que tenha chave.
  `testAiKey()` (em `chatProvider.ts`) testa sem precisar pôr em uso.
- A seção das Configurações virou "IA — chaves de API (ChatGPT, Claude,
  Gemini)"; Ajuda e o aviso da Análise do leitor apontam para ela.
- Testes: chaves 26 (migração, três chaves juntas, testar cada uma,
  assistente pelo Claude e depois pelo ChatGPT sem redigitar), mais as
  baterias anteriores; todas passando.

### 0x. ✅ Motor sem IA mais rico, com o que o Hub já tem

O usuário pediu "santidade" e veio só Antigo Testamento. Duas causas: o
verbete se chama "Santidade de Deus" (o motor exigia o nome exato) e a busca
devolve na ordem da Bíblia, com limite de 5 (só Êxodo e Levítico).

- **Verbetes pela raiz** (`matchEntries` em `studyEngine.ts`): o nome
  escrito, o verbete que começa pela palavra e a mesma raiz ("santidade" →
  Santidade de Deus e Santificação).
- **Dois Testamentos** (`balance`): metade de cada, um livro por vez antes de
  repetir; o texto sai em "No Antigo Testamento" / "No Novo Testamento". Vale
  para estudo, mensagem e resumo. A busca agora varre até 400 resultados
  antes de escolher.
- **Família de palavras** (`semantic-groups.json`): hagios, hagiazō,
  hagiasmos… com o sentido em português.
- **Concordância no original** (`findVersesWithStrong`): se houver Bíblia com
  Strong no aparelho (as embutidas não têm; só importadas), "Onde a Bíblia usa
  qadosh (H6918)": total e alguns versículos espalhados.
- **Dicionário bíblico importado** (`lookupTopic`) e **comentários
  importados** (`lookupCommentary`, no versículo principal) entram no estudo.
- Seções numeradas só as que existem; linha do léxico em inglês sai quando a
  palavra já veio pelo dicionário teológico.
- **Correção na tela:** citações seguidas viravam um bloco só (Markdown.tsx);
  agora uma por versículo. O PDF já separava.
- Testes: santidade 11 (com Bíblia Strong, dicionário e comentários de teste
  importados), mais as baterias anteriores, todas passando.

### 0w. ✅ Documento limpo e relatório sem a seção 7

Pedido do usuário depois de testar no tablet ("ficou excelente"):
- **Sem a faixa "Preparado com o Assistente bíblico…"** no alto do PDF e do
  Word (`documentContent` em `assistantDocument.ts`). O arquivo é dele e sai só
  com o título e o texto. Dentro do app, cada resposta continua com o selo
  "Comentário da IA" ou "Montado do aparelho, sem IA".
- **Sem a seção "7. Interpretação e aplicação"** (os espaços "Para você
  escrever") no estudo sem IA, nem a equivalente no estudo de material
  (`studyEngine.ts`). Mensagem e auditoria mantêm os seus espaços para
  escrever (aplicação, conclusão, "Sua conclusão").

### 0v. ✅ Assistente lê PDF e Word importados

Pedido do usuário: importar material para o assistente, como o Hub Resumos,
com a qualidade teológica do motor.

- **Leitura** (`src/core/data/materialImport.ts`): cópia da leitura do Hub
  Resumos (`hub-resumos/src/core/importers.ts` e `text.ts`). PDF pelos
  marcadores, pelo sumário ou pelos títulos; Word pelos estilos. A parte sem
  texto do começo (o "Título" do Word, a capa) dá o nome ao material.
  Melhoria só aqui: título em MAIÚSCULAS quebrado em duas linhas no PDF é
  juntado. **Levar a mesma correção ao Hub Resumos** (`splitIntoSections`).
- **Guarda** (`src/core/data/assistantMaterials.ts`): uma chave por material
  em `settings` (`assistant:material:<id>`) e o índice em
  `assistant:materials`. Fica só no aparelho, fora do backup.
- **Leitura teológica sem IA** (`readMaterialTheology`): versículos citados e
  contados, doutrinas do dicionário (incluindo "fé"), termos do original pelo
  vocabulário do dicionário teológico (pistis, dikaioō, homologeō…, sem
  confundir com palavras do português), números de Strong e frases centrais
  do autor (pontuadas por referência, doutrina e marcas de tese).
- **Motor** (`buildFromMaterial` em `studyEngine.ts`): estudo (caminho, parte
  a parte, versículos mais citados, doutrinas, original, tipologia, espaços
  para escrever), mensagem, resumo e auditoria do material. "estude a parte
  3" foca uma parte. O título vem da doutrina principal, **nunca do nome do
  material** (as apostilas do Rhema não podem aparecer como fonte).
- **Com IA**: o sumário e o texto das partes mais ligadas ao pedido (até
  ~40 mil caracteres) com `MATERIAL_RULES`: separar o que o autor escreveu,
  a análise e a aplicação; não escrever o nome do material nem do autor.
- **Tela**: campo "Material" no pedido, "Importar PDF ou Word", "Materiais"
  para renomear e apagar; dá para estudar sem escrever com material escolhido.
- **Testes**: material 42 (Word e PDF de exemplo, sem IA e com IA simulada),
  mais as baterias anteriores, todas passando; `npm run test:export` 20/20.

### 0u. ✅ Concordância removida

A pedido do usuário ("nunca usei"). Saíram a tela, o item do menu, o atalho da
tela inicial, a seção da Ajuda, os 28 MB de `public/concordance/`, o script
`build-concordance.mjs`, o cache do service worker e o download junto com a
tradução em Configurações › Traduções. `#/concordancia` leva à Busca. Na barra
de baixo do celular, o lugar ficou para o Assistente. `core/legacyCleanup.ts`
apaga, no aparelho, o cache `hub-bible-concordance` e os índices
`concordance:*`.

Testes (Playwright, 390 e 1280px): sem IA 47, documento 40, assistente 61,
Gemini e leitor 10, concordância 11, todos passando, sem erro de página e sem
nenhuma chamada a serviço de IA no modo sem IA; `npm run test:export` 20/20.

---

## Entregues em 06/11/2026

### 0s. ✅ Assistente bíblico (aba nova, `#/assistente`)

Pedido do usuário: transformar o "Prompt Mestre — Assistente bíblico
doutrinário da Palavra da Fé" numa aba do Hub Bible, produzindo com o que o
aplicativo já tem.

- **Prompt**: `src/core/ai/assistant.ts` (`ASSISTANT_PROMPT`) traz as 21 seções
  do Prompt Mestre condensadas — identidade, profundidade adaptável,
  hierarquia de interpretação, justificação/santificação/glorificação,
  léxicos, LXX, palavra e confissão ("não é poder mágico"), cura, provisão,
  autoridade, identidade em Cristo, auditoria exegética, divergências e regras
  de precisão — somado ao `SYSTEM_PROMPT` de sempre (limites da sã doutrina
  continuam valendo).
- **Dados do aparelho** (`buildAssistantContext`): texto bíblico das
  referências do pedido e da passagem em foco (até 8; capítulo até 60
  versículos), referências cruzadas, verbetes do dicionário teológico (pelo
  versículo e pelos termos citados, ex.: "justificação"), tipologia, léxico
  Strong por código (G4102) ou por transliteração (pistis, emunah, rhema —
  `findByTransliteration` em `lexicon.ts`, com lista de palavras comuns do
  português para não confundir "para" com παρά) e a base doutrinária
  importada, que fica só no aparelho do usuário.
- **Conversa**: as chamadas de `chatProvider.ts` passaram a aceitar turnos
  (`ChatTurn[]`; no Gemini o papel da IA é `model`). `chatComplete()` usa a
  mesma configuração do Estudo guiado. O assistente manda as 8 últimas
  mensagens. As tarefas do leitor continuam com um turno só (testado).
- **Tela** (`features/assistant/`): pedido livre ou "Conferir interpretação",
  profundidade automática/objetiva/profunda, passagem em foco com "Onde
  parei", exemplos do Prompt Mestre, Markdown próprio sem innerHTML,
  referências tocáveis só quando conferidas na tradução (prévia ao lado no
  tablet, embaixo no celular), Copiar, Salvar como anotação, histórico de
  conversas em `settings` (`assistant:conversations`, até 40; não entra no
  backup — a anotação entra).
- **Documento exportável** (`src/core/ai/assistantDocument.ts`,
  `features/assistant/DocumentEditor.tsx`): no começo o pregador escolhe o
  objetivo (estudo sistemático, mensagem, resumo), que vai à IA em cada
  pedido. "Montar documento" junta as respostas e, com IA, pede o
  **texto corrido** inteiro (`draftDocumentText` em `assistant.ts`). O
  pregador pediu explicitamente que as partes não ficassem em cartões
  soltos — a primeira versão em cartões foi descartada. Editor num campo só
  (Ver como fica / Editar texto), "Pedir um ajuste à IA" devolve o documento
  inteiro revisto, Desfazer guarda uma versão. Saídas: PDF e Word pelo
  gerador do Gerar e Exportar (com aviso de IA e, opcional, "Textos bíblicos
  citados" com o texto da tradução em uso), Gerador, Rhema e "Personalizar
  no Gerar e Exportar". Sem IA o documento são as respostas juntas.
  Ainda falta o **motor sem IA** completo (montar estudo só com os dados do
  aparelho) e a ligação com as pregações do usuário — combinados com ele.
- **Testes** (Playwright, IA simulada, 390 e 1280px): contexto enviado
  (texto, G4102, Justificação, referências cruzadas), refs inválidas não viram
  toque, prévia, histórico em 3 turnos, erro da API em português devolvendo o
  pedido, anotação salva, conversa reaberta após recarregar, Gemini com
  papéis user/model, exegese do leitor intacta, sem rolagem horizontal.
  Documento: falha da IA cai nas respostas juntas, redação com título da
  IA, ajuste e Desfazer, PDF e Word abertos e conferidos (texto editado,
  partes em ordem, versículos, aviso), salvo após recarregar, Gerador,
  Rhema e Gerar e Exportar recebem o texto; `npm run test:export` 20/20.
  Nos testes de download, rodar com `LANG=C.UTF-8`: sem locale UTF-8 o
  Chromium headless troca nomes com acento por "download".

---

## Entregues em 05/11/2026

### 0p. ✅ Versículo tocável nas abas Comentários e Referências

- `features/bible/VersePreview.tsx` — prévia do versículo no próprio painel
  (ou na folha, no celular), como na busca: capítulo com o trecho destacado
  (intervalos também), "Voltar" e "Abrir no leitor". `usePreview()` guarda a
  rolagem da lista e a devolve ao voltar; a lista fica montada e escondida,
  para não recarregar.
- Referências: cada cartão virou botão (mínimo de 44px).
- Comentários: `core/bible/linkify.ts` acha as referências no texto do módulo
  (`findInlineReferences`) e as marca como botões `.ref-link`, montados por
  DOM. O link interno do MyBible some na importação (`sanitizeHtml`), por isso
  a referência é achada no texto. Referências relativas ("v. 16") não viram
  toque.

Testado em 1280 e 390px com um módulo de comentário de teste (Jo 3:16, com
"Rm 5.8", "1Jo 4:9-10", "Ef 2:8", "Gn 22:2" no texto): as quatro viram toque,
a prévia destaca o versículo (dois no intervalo), Voltar devolve a lista,
Abrir no leitor navega e, no celular, fecha a folha. Sem erro de página.

### 0q. ✅ Tema Esmeralda (creme por dentro, verde por fora) e alto contraste

- Tema `esmeralda`, pedido do usuário a partir do visual do Hub Resumos:
  **conteúdo em creme** (papel #f5efe2, destaques em verde #1d5c4d) e
  **moldura em verde-escuro com menta** (#123d33 e #9fe0c8): menu lateral,
  barra do alto e barra de baixo. O usuário recusou a primeira versão, toda
  verde ("dentro eu quero creme e as outras partes verdes").
- `tokens.css` tem as cores do conteúdo; `styles/esmeralda.css` redefine os
  tokens só dentro de `.topbar`, `.rail` e `.bottom-nav`, e traz os detalhes:
  rótulos de seção em verde, número grande em verde nos indicadores, círculos
  numerados verdes nos Guias (`.step-num`), pílula menta no item ativo da barra
  de baixo e fio verde no versículo do dia. Nenhum outro tema muda (conferido).
- Contraste WCAG ≥ 4,5 em todos os pares de texto, no creme e na moldura.
- **Correção:** com alto contraste ligado, o tema Ministerial ficava com texto
  preto sobre o azul-escuro — a regra dos temas de papel, mais específica por
  causa dos `:not()`, vencia a do Ministerial. Agora a regra exclui os temas
  escuros.

### 0r. ✅ Menu lateral recolhível (só ícones)

Pedido do usuário, a partir do programa contábil dele: uma setinha no alto do
menu lateral recolhe o menu e deixa só os ícones. Preferência
`railCollapsed` em `AppSettings` (guardada no aparelho); `AppLayout` marca a
casca com `.rail-collapsed`, que muda `--rail-w` de 264 para 76px. Recolhido,
os rótulos dos grupos viram um fio, cada item mantém `aria-label` e mostra o
nome no `title`. Celular não muda (lá o menu lateral não aparece). Na leitura
imersiva o menu continua saindo inteiro, como antes.

Testado em 1280 e 960px, nos temas Claro e Esmeralda: 264 → 76px, 18/18 itens
com o nome, escolha guardada depois de recarregar, a setinha abre de novo,
tocar no ícone navega, sem rolagem horizontal e sem erro de página.

### Retomar daqui (05/11)

- **Piscada escura ao desbloquear o tablet** (relatada em novembro, ainda sem
  correção): é a cor de fundo do app aparecendo enquanto o Android redesenha.
  No navegador o `background_color` do manifesto é #0f1115 (escuro); no APK o
  fundo segue o modo do sistema. Correção pensada: o fundo acompanhar o tema
  de leitura. Falta o usuário confirmar onde acontece (APK ou navegador) e com
  qual tema. Também: o `<meta name="theme-color">` sem `media` não existe no
  `index.html`, então `THEME_COLOR` nunca é aplicado.

---

## Entregues em 12/10/2026

### 0n. ✅ Gerar e Exportar Arquivos — fases 1 e 2

Pedido do usuário: módulo "Gerar e Exportar Arquivos" (Word, PDF, Markdown) com
o princípio de autoria 70% humano / 30% IA. Decisões do usuário (12/10): manter
tudo local, sem servidor e sem login; fazer agora as fases 1 (estrutura, Word,
PDF, revisão, download) e 2 (biblioteca, histórico, versões, filtros,
re-exportação). Documentação completa em `docs/GERAR-EXPORTAR.md`.

- Rota `#/exportar` (menu Ministério › "Gerar e Exportar"). Nenhuma tela antiga
  mudou; o banco ganhou só tabelas novas (v7).
- O módulo **não chama a IA**: só formata o texto do autor.
- Testes: `npm run test:export` (16 casos, todos passando em 12/10) e um teste de
  ponta a ponta no navegador (390px e 1280px): criar a partir de uma mensagem,
  revisar, PDF de conferência, aprovar, gerar Word + PDF + Markdown, baixar os
  três, editar (volta a Rascunho), pesquisar na biblioteca; sem rolagem
  horizontal e sem erro de página. O .docx também foi aberto no LibreOffice.

### 0o. ✅ Gerar e Exportar — fase 3 (integração e compilados)

Atalhos nas telas de origem (Gerador, Cursos, Rhema, Plano de leitura), plano
de leitura como origem, vários conteúdos num documento só (séries e planos
devocionais de 7/14/21/30 dias) e material do instrutor e do participante.
Detalhes em `docs/GERAR-EXPORTAR.md`. Testes: `npm run test:export` (20
casos) e teste no navegador do fluxo inteiro, em 390px, sem erros.

### Retomar daqui — Gerar e Exportar: o que falta do prompt original

Conferido item por item contra o prompt do usuário ("HUB BIBLE — MÓDULO DE
GERAÇÃO, FORMATAÇÃO E EXPORTAÇÃO DE DOCUMENTOS") em 13/10. Fases 1, 2 e 3 estão
feitas. Falta:

**IA (princípio 70/30, seções 2 e 11 do prompt)**
1. Sugestões da IA no documento: organizar, apontar lacunas e sugerir melhorias,
   sempre marcadas como sugestão, com **aceitar, editar ou rejeitar** cada uma,
   sem nunca entrar no texto sem a ação do autor e com o original recuperável.
   (O Hub Resumos já usa o Gemini com chave do usuário; dá para seguir o mesmo
   modelo aqui.)

**Modelos que o prompt pede e ainda não existem (seção 4)**
2. Pregações: "Mensagem com aplicações práticas", "Roteiro de apelo ou
   conclusão" e "Versão para apresentação em slides".
3. Devocionais: "Série de devocionais" (hoje há os planos de 7/14/21/30 dias).
4. Treinamentos: "Exercícios e avaliações".

**Formatos (seção 5)**
5. PowerPoint (.pptx) — junto com a versão em slides.
6. Texto simples (.txt) e HTML.
7. Imagens dentro do documento (hoje só o logotipo da capa), em Word e PDF.

**Editor e editorial (seções 6, 7 e 8)**
8. Escolha da família da letra (hoje vem do modelo visual; só o tamanho é livre).
9. Escolha do modelo de capa (hoje a capa segue o modelo visual).
10. Opção de numerar ou não a capa (hoje a capa nunca recebe número).
11. Modelos visuais personalizados pelo usuário (além dos 5 prontos e do
    "usar como meu padrão").

**Por decisão do usuário (só no aparelho, sem conta), não feitos (seções 9, 11, 13)**
12. Servidor, login, permissões entre usuários, links de download protegidos e
    política de retenção. Se um dia houver contas, retomar daqui.

**Conferências**
13. Conferir no APK o download (grava em Documentos) e o compartilhamento dos
    arquivos gerados — testado só no navegador.

### 0l. ✅ Base doutrinária importável e "Leitura na linha da fé"

- `core/bible/doctrinalPack.ts` — importar/remover uma base doutrinária
  (.json, formato `hub-bible/base-doutrinaria`), validar as referências, achar
  os guias que tocam a passagem e montar o bloco que vai para a IA (até 2
  guias, no máximo 14 mil caracteres). Fica em `settings`, fora do backup e da
  sincronização.
- `features/guides/GuidesPage.tsx` — Importar/Substituir/Remover; os guias
  importados aparecem em "Da sua base", acima dos que acompanham o app, com
  explicação, termo no original e aplicação.
- `core/ai/chatProvider.ts` — seção **"Leitura na linha da fé"**, separada da
  análise do texto, nas duas exegeses (8 na do versículo, no lugar de
  "Perspectiva da fé"; 6 na do capítulo). Quando há base, os guias da passagem
  vão junto no pedido.

Testado no navegador (390px), com a chamada à IA interceptada: importar 11
guias, abrir o detalhe, exegese de Ef 2:6 (envia "Autoridade do crente"),
exegese de Ef 2 (envia "Justiça de Deus" e "Autoridade do crente"), remover a
base e conferir que a exegese deixa de enviar os guias. Sem erro de página.

Conteúdo: 11 guias, 106 passos, 813 referências conferidas contra a Almeida.
**Decisão do usuário (12/10): ficam só no aparelho dele.** O conteúdo não está
no repositório (o rascunho foi retirado; segue no histórico do Git até o
commit do PR #77) nem dentro do app. O arquivo .json está com o usuário.

Para passar a outra pessoa, os Guias têm o botão **"Compartilhar base"**:
`doctrinalPackFile()` remonta o .json a partir do que está gravado no
aparelho, e `shareFile()` abre a folha de compartilhamento. Para editar a base
numa sessão futura, peça o arquivo ao usuário.

### 0m. ✅ Limites de sã doutrina na IA e rótulos da home

- O prompt ganhou "LIMITES DA PESQUISA — SÃ DOUTRINA": cânon de 66 livros
  como fonte, fé cristã histórica na linha da Palavra da Fé, nada de
  esoterismo, numerologia, mapas do mundo espiritual ou teorias marginais, e
  dizer que a Escritura se cala onde ela se cala. Motivo: análises estranhas
  em Efésios. Análises antigas continuam salvas; "Gerar novamente" as refaz.
- Home: quadros de no mínimo 128px no tablet/computador; no celular, três
  colunas com letra menor. Medido de 320 a 1600px: nenhum rótulo sai do
  quadro nem é partido ao meio.

### Retomar daqui

1. Melhorar os 8 guias que acompanham o app com mais versículos (pedido do
   usuário), escritos só a partir da Bíblia. A base pessoal não entra no app.
2. **Conferir no aparelho** o compartilhamento no APK (texto, imagem do
   versículo e "Compartilhar base"). Corrigido em 12/10 sem teste em aparelho:
   a WebView do Android não tem Web Share API, então `shareText` copiava e
   `shareImage` baixava para lugar nenhum; agora os dois passam pelo plugin
   nativo (`@capacitor/share`, `shareFileNatively`).
3. Gerador: usar o modelo e o desenho de texto das mensagens do usuário como
   padrão de sermão.
4. Leitor: abrir com `?v=N` destaca o versículo, mas o primeiro toque nele não
   seleciona (visto no teste de 12/10; não investigado).

---

## Entregues em 11/10/2026 (PR #74)

### 0h. ✅ Prompt da IA ampliado — a IA como apoio ao pregador

O `SYSTEM_PROMPT` de `core/ai/chatProvider.ts` foi ampliado sem remover nada do
que existia. Os prompts por tarefa (`TASK_PROMPTS`) não mudaram. Entraram:

- Princípio central: "a IA acelera o processo; o pregador permanece no comando".
  Ordem de autoridade: Escritura → discernimento do pregador → contexto
  ministerial. A IA nunca apresenta sugestão como revelação, doutrina fechada ou
  orientação pastoral definitiva, e pode discordar do usuário com base bíblica.
- Protocolo de estudo de palavras (original, transliteração, Strong, campo
  semântico; significado lexical ≠ interpretação) e de referências cruzadas
  classificadas (direta, conceitual, terminológica, temática, contextual), cada
  uma com o porquê da ligação.
- Camada de fundamento teológico (justiça, fé e graça, Espírito Santo,
  autoridade do crente, cura, oração, vida cristã), escrita como **resumo de
  princípios com palavras próprias** e referências bíblicas.
- Fluxo de preparação Ideia → Estudo → Argumentação → Esboço → Sermão, e as dez
  categorias de anotação.

Fontes: o documento do usuário `Ajustes_Finos_Hub_Bible.pdf` (v55) e o
material de estudo do próprio usuário. **Regra do usuário: o repositório não
pode citar nem indicar a origem desse material** — só o entendimento, com
palavras próprias e versículos. Mantenha assim ao mexer no prompt ou nos guias.

Testado pelo usuário em 11/10 com chave de API real: exegese do versículo e do
capítulo funcionando bem.

**O que ficou de fora:**
- Do `Ajustes_Finos_Hub_Bible.pdf` foram usadas as páginas 1–20; o restante
  não foi lido. 
- As "sete funcionalidades" do documento (Explorar, Pesquisar, Examinar,
  Conectar, Organizar, Desenvolver, Recuperar) e a classificação visual de
  autoridade existem **só no prompt**, como orientação de resposta. Não há
  botão nem selo na interface para elas. Se forem virar tela, é trabalho novo.
- O Gerador (editor de sermão) não chama IA. Os três modelos de mensagem do
  usuário (Relacionamentos que Transformam, O Coração Pastoral de Deus, Aula
  Pastoral Membresia) entraram apenas como a estrutura genérica de sermão
  descrita no prompt.

### 0i. ✅ Busca com pré-visualização, ícones da home e "Gerador"

- Busca: tocar num resultado abre a pré-visualização da passagem — painel
  lateral em tela larga (`useIsWide`, ≥ 1080px), folha inferior no celular.
  `features/search/SearchPage.tsx`, `styles/reader.css`.
- Home: ícones maiores. `styles/app.css`, `features/home/HomePage.tsx`.
- "Sermões" passa a se chamar **Gerador** na navegação, na lista e no painel
  ("Mensagens criadas"). A rota não mudou.

### 0k. ✅ Uso sem internet — referências e concordância

O usuário usa o app **quase sempre sem internet**. Teste de 11/10, com
servidor imitando os cabeçalhos da Vercel (`max-age=0, must-revalidate`),
mostrou que `reference/*.json` e `lexicon/*.json` falhavam offline mesmo
depois de usados com internet: não estavam no precache nem em cache de
runtime.

- `reference/*.json` (~2 MB: referências cruzadas, dicionário teológico,
  guias, tipologia, famílias semânticas) entrou no precache do service worker
  (`vite.config.ts`).
- A concordância das traduções embutidas vem junto no botão "Baixar para uso
  offline" (`core/bible/concordanceOffline.ts`), gravada no mesmo cache que o
  service worker consulta. O botão volta a aparecer quando o texto já está
  baixado mas a concordância não. No APK não faz nada: os arquivos já estão no
  pacote.
- **O léxico Strong embutido (inglês) continua precisando de internet.** O
  usuário usa léxicos importados, que ficam no IndexedDB e funcionam offline;
  quando o embutido não carrega, `lexicon.ts` devolve vazio sem erro. A Ajuda
  foi corrigida, porque dizia que ele funcionava offline.

Conferido sem internet, em 390px: app abre, Bíblia baixada, concordância
("graça", 198 ocorrências, com o detalhe e os trechos dos versículos), guias
doutrinários e arquivos de referência respondendo 200.

### 0j. ✅ Ajuda reescrita

O tópico da IA chama-se "Estudo guiado — a IA como apoio": diz que a IA é
suporte e não substitui oração, Palavra, direção do Espírito nem
discernimento; que pode errar e deve ser conferida; e lista só as análises que
existem. O tópico de sermão virou "Gerador". O `public/manual.html` ficou defasado em relação à Ajuda
(resolvido em 0aw: agora é gerado dos tópicos da Ajuda).

---

## Entregues em 07/10/2026

### 0f. ✅ Exegese do capítulo inteiro (PR #72)

Tarefa `exegese-capitulo`, ao lado da exegese por versículo: visão geral,
divisão em perícopes, contexto, palavras-chave, temas, versículos-chave,
aplicação e referências cruzadas. `max_tokens` 12288.

### 0g. ✅ Temas Azul Safira e Ministerial (PRs #70 e #71)

Dois temas novos de aparência, e mensagens de erro das APIs de IA em
linguagem simples (chave inválida, limite de uso, serviço fora, modelo não
encontrado).

---

## Entregues em 06/10/2026

### 0e. ✅ Exegese completa com comparação multi-tradução

O prompt de exegese foi reescrito com protocolo estruturado de 10 seções:
texto e traduções, palavras-chave no original, análise gramatical, estrutura
literária, contexto histórico-cultural, contexto literário, teologia bíblica,
perspectiva da fé, aplicação pastoral e referências cruzadas.

Inclui proteção contra falácia etimológica, distinção dado/inferência/aplicação,
e o princípio "a IA pesquisa e organiza, o pregador discerne e aplica".

Na exegese, o sistema busca o versículo em **todas as traduções disponíveis**
(embutidas e importadas) e envia ao modelo para análise de divergências entre
traduções. O `max_tokens` da exegese é 8192 (demais tarefas continuam 2048).

O system prompt geral foi reforçado para todos os provedores.

Arquivos: `core/ai/chatProvider.ts` (comparação multi-tradução, prompts,
max_tokens dinâmico).

---

## Entregues em 04/10/2026

### 0d. ✅ Estudo guiado (IA)

Módulo de estudo assistido por IA configurável nas Configurações. Suporta
Google Gemini, OpenAI e Anthropic Claude. Sete tarefas: exegese, contexto
histórico, temas relacionados, referências cruzadas, perguntas de estudo,
estrutura de estudo e comparação de passagens. A interface não usa o termo
"IA" — chama-se "Estudo guiado" nas configurações e "Análise" no painel do
versículo. Análises são salvas no IndexedDB e reutilizadas sem gastar a API.

Arquivos: `core/ai/config.ts`, `core/ai/chatProvider.ts`, `core/ai/provider.ts`,
`core/data/aiAnalyses.ts`, `core/db/db.ts` (v6), `core/db/types.ts`,
`features/settings/AiConfigPanel.tsx`, `features/bible/AiContent.tsx`,
`features/bible/AiSheet.tsx`. Todo comentário gerado é identificado como tal e
separado do texto bíblico.

### 0. ✅ Concordância exaustiva

Script ETL (`scripts/build-concordance.mjs`) indexa toda palavra de cada
tradução embutida. Dados em `public/concordance/<tradução>/<letra>.json`.
Tela em `/concordancia` com navegação por letra, busca com debounce, lista
de palavras com contagem, e detalhe com todas as referências clicáveis.

Corrigido em 04/10: a tradução padrão do usuário pode ser uma importada (ACF,
NVI etc.) que não tem concordância. Agora faz fallback automático para
`pt_almeida` e permite trocar a tradução por um seletor na tela.

Service worker: adicionado `navigateFallbackDenylist` para `/concordance/`,
`/lexicon/`, `/bible/` e runtime caching CacheFirst para concordância.

### 0b. ✅ Remoção da Biblioteca Ministerial

Menu, rotas, importações e referências removidos. `/biblioteca` redireciona
para `/rhema`. Concordância assumiu o lugar na barra inferior.

### 0c. ✅ Dicionário: busca em todos os dicionários

Buscar por palavra (ex: "Deus") agora procura também nas **definições** dos
dicionários Strong, não só nos gerais. Antes só retornava resultado do
dicionário português.

---

## Próximos passos — concordância e dicionário (pesquisa de 04/10/2026)

### A. Concordância: mostrar fragmento do versículo

**Problema atual:** a concordância mostra só a referência (ex: "Gênesis 1:1").
O pastor precisa ver o trecho do verso com a palavra em destaque para saber se
é o versículo que procura, sem clicar em cada um.

**Solução:** ao abrir o detalhe de uma palavra, carregar o texto dos versículos
listados (já temos `getChapter()`) e mostrar um fragmento de ~80 caracteres ao
redor da palavra, com ela em negrito. Padrão de apps como SwordSearcher e
Olive Tree: referência + snippet com palavra destacada.

**Implementação:**
1. No detalhe da palavra, para cada ref `[book, ch, vs]`, buscar o texto via
   `getChapter(concordanceTranslation, book, ch)` — agrupar por livro/capítulo
   para minimizar fetches (mesmo padrão do CrossRefContent).
2. Extrair o fragmento ao redor da palavra e envolver em `<mark>`.
3. Carregar em lotes (30 primeiros, depois "ver mais") para não travar.

### B. Concordância: filtro por livro/testamento

Permitir filtrar "onde aparece 'graça' só no NT?" ou "só nas cartas de Paulo?".
Chip row com AT/NT + seletor de livro opcional.

### C. ✅ Concordância para traduções importadas

Traduções importadas (ACF, NVI etc.) agora aparecem no seletor de tradução da
concordância. No primeiro acesso, o índice é gerado localmente a partir dos
versículos no IndexedDB (~5 s para 31 mil versículos) e gravado na tabela
`settings` para consultas seguintes. Não roda novamente.

Implementação em `core/data/concordanceBuilder.ts`: `buildLocalConcordance()`
lê todos os livros da tradução, tokeniza cada versículo, agrupa por letra e
grava índice + dados por letra com chaves `concordance:<tradução>:*` na tabela
`settings` (sem migração de schema).

### D. ✅ Dicionário: léxico embutido integrado

O léxico Strong em inglês (Open Scriptures, CC BY-SA) agora aparece como
"Léxico Strong (embutido)" na lista de dicionários, sem necessidade de
importação. São 14.197 verbetes (5.523 grego + 8.674 hebraico).

O menu Dicionário funciona "de fábrica": busca por código Strong (H430, G26)
ou por texto (love, father) retorna resultados do léxico embutido. Quando o
usuário também importou um dicionário, ambos aparecem lado a lado.

Implementação: `core/bible/lexicon.ts` carrega os JSON sob demanda e mantém
em cache; `core/data/dictionaries.ts` integra o léxico como dicionário virtual
em `listDictionaries()`, `lookupStrong()` e `lookupTopic()`.

### E. Dicionário: fontes abertas encontradas

Pesquisa de 04/10/2026 — fontes utilizáveis para melhorar o dicionário:

| Fonte | Conteúdo | Licença | Uso |
|---|---|---|---|
| `openscriptures/strongs` (GitHub) | Léxico Strong 1890 completo (H+G) | CC BY-SA, domínio público | Já mapeado em §2 |
| `scrollmapper/bible_databases` | 140 traduções + 340k referências cruzadas, SQL/JSON/CSV | aberto | Concordância KJV com Strong |
| `crizin/bible-db` | KJV/hebraico/grego com Strong por palavra | aberto | Dados de concordância Strong |
| `damarals/biblias` | 18 Bíblias PT em XML/SQLite/JSON | misto | Já em uso |
| `WagnerFFreitas/Biblia` | Concordância + dicionário em JSON (PT) | verificar licença | Possível fonte de concordância PT |
| Dicionário Strong em PT (Internet Archive) | Léxico H+G traduzido | ⚠️ direitos da SBB | Não embutível sem autorização |

**Próximos passos:**
1. Implementar o snippet de versículo na concordância (item A) — maior ganho de UX
2. Adicionar filtro AT/NT na concordância (item B)

---

## Entregues em 02/10/2026

### 1. ✅ Clique palavra por palavra no texto bíblico (estilo Olive Tree)

Nas traduções com números Strong, cada palavra do versículo com código Strong
fica clicável (sublinhado pontilhado, classe `.strong-tap`). Tocar na palavra
abre o painel lateral na aba Original com a palavra já selecionada e sua
definição visível. Funciona em desktop (abre no painel lateral) e mobile
(abre no Sheet flutuante). O `initialWord` é passado por toda a cadeia:
`BiblePage → VersePanel → StrongContent` e `BiblePage → StrongSheet`.

### 2. ✅ Referências cruzadas com texto inline no painel

O `CrossRefContent` agora carrega o texto de cada versículo referenciado
(na tradução ativa do leitor) e mostra inline, como cards com a referência
e o texto abaixo. Não navega mais para outro capítulo — o usuário continua
no capítulo principal de estudo. Os textos são carregados agrupados por
livro/capítulo para minimizar fetches.

### 3. ✅ Seletor de comentário (picker)

Quando há mais de um módulo de comentário instalado, o painel de comentários
agora mostra chips para escolher qual comentário visualizar, em vez de
exibir os três de uma vez. O primeiro módulo fica selecionado por padrão.
Componente: `CommentaryContent` em `CommentarySheet.tsx`.

---

## Entregues em 29–30/09/2026

### A. ✅ Referências cruzadas: 418 → 26.195 versículos

Expandido de 418 versículos (1.678 conexões) para **26.195 versículos**
(148.745 conexões). Fonte: openbible.info (CC-BY), filtrado por votos ≥ 3 e
limitado a 10 alvos por versículo para manter o JSON sob 2 MB.

As referências curadas por tema continuam presentes e bidirecionais.
Corrigidos três códigos OSIS errados nas curadas (PHI→PHP, JDE→JUD, EZE→EZK)
que deixavam esses versículos silenciosamente quebrados.

O script baixa a fonte na primeira execução e guarda em `scripts/.cache/`.
Comando: `npm run xrefs:build`.

### B. ✅ Dicionário teológico: 22 → 115 verbetes

115 verbetes cobrindo todas as categorias previstas em §4-§15 — soteriologia,
escatologia, eclesiologia, anjos e demônios, família cristã, ministério
pastoral, hermenêutica, entre outras. Referências bíblicas e relacionamentos
cruzados validados (zero referências pendentes).

Famílias semânticas: 17 grupos, 72 termos.
Comando: `npm run dict:build`.

### C. ✅ Guias doutrinários por tema — recurso NOVO

8 guias com 47 passos no total, em `public/reference/doctrinal-guides.json`.
Cada passo liga a um verbete do dicionário e traz textos-chave.

Tela acessível em `/guias`, com navegação pelo menu lateral (grupo Ministério).
Cada guia mostra os passos numerados, com resumo, links para os versículos
bíblicos e expansão para o verbete do dicionário teológico.

Temas: Justificação pela fé, Identidade em Cristo, Palavra e confissão,
Cura divina, Provisão e prosperidade, Autoridade do crente, Graça, AT → NT.

### D. ✅ Importação de dicionário em JSON

Concluído em 29/09/2026. O mesmo botão de importação aceita JSON com
`verbetes` (objeto ou array) e módulos `.dictionary.SQLite3` do MyBible.
Auto-detecção de tipo Strong. Verbetes ficam no aparelho (IndexedDB).
Consultados antes do léxico embutido em inglês.

---

---

## 1. Títulos de perícope

Os subtítulos que aparecem no meio do texto em leitores como o Olive Tree —
por exemplo *"A criação dos céus e da terra e de tudo o que neles há"* antes de
Gênesis 1.

### Resolvido em 17/08/2026 — pela mesma porta do Strong

Não pelo lado que estava sendo procurado. Nenhuma tradução **embutível** traz
títulos, e isso não mudou; o que mudou é que o app passou a ler módulos do
MyBible, e esses **trazem**, na tabela `stories`.

- `readPericopes()` em `core/bible/mybible.ts` lê `stories` e resolve o livro
  pela mesma regra do texto (número ou nome, decidida por arquivo).
- Guardados em `CachedBook.pericopes` (`Pericope = { chapter, verse, title }`),
  ao lado do texto, que continua puro.
- `getChapterPericopes()` no repositório devolve um mapa versículo → título;
  vazio nas traduções que não têm, e a tela não sabe a diferença.
- Desenhados por `.pericope` em `reader.css`: itálico, sem numeração, cor de
  destaque — aparato editorial, e a tipografia diz isso. Ficam **fora** do
  `<span>` do versículo, então não entram na seleção nem na cópia.

Conferido: módulo com 7 títulos importado, "A criação dos céus e da terra" e
"A criação do homem" aparecendo em Gênesis 1, zero títulos na Almeida embutida,
e o título fora da seleção ao tocar no versículo 1.

**A restrição de direitos continua valendo** e é o motivo de isto só existir por
importação: títulos de perícope são trabalho editorial de quem os escreveu.
Vindos do arquivo de quem já tem a edição, ficam no aparelho como o resto —
nunca embutidos no aplicativo.

### O levantamento que continua valendo

**Situação das fontes embutíveis:** os arquivos que temos **não trazem** esses
títulos.

O `por-almeida.usfx.xml` (fonte da tradução `pt_almeida`) contém apenas cinco
tipos de marcação — conferido com contagem de tags:

| Tag | Ocorrências |
|---|---|
| `<book>` | 66 |
| `<h>` (nome do livro) | 66 |
| `<c>` (capítulo) | 1.189 |
| `<v>` / `<ve>` (versículo) | 31.098 |

Não há `<s>`, que é a tag USFX de título de seção. As outras três traduções
(`pt_blivre`, `pt_tb`, `pt_alm1911`) vêm em JSON de array canônico, que também
não carrega títulos.

**Pista do Zefania: descartada em 13/08/2026.** Baixei os três XML Zefania de
domínio público de `damarals/biblias` e contei as tags. Nenhum traz títulos:

| Arquivo | `<CAPTION>` | `<NOTE>` | `<STYLE>` |
|---|---|---|---|
| `BLIVRE.xml` | 0 | 0 | 0 |
| `TB.xml` | 0 | 0 | 0 |
| `ALM1911.xml` | 0 | 0 | 0 |

Os três contêm apenas `XMLBIBLE > BIBLEBOOK > CHAPTER > VERS`. O
`por-almeida.usfx.xml` também não tem `<s>`. Ou seja: **nenhuma das quatro
traduções em português embutidas tem títulos de perícope na origem.**

**Obstáculo estrutural, não só de disponibilidade.** Títulos de perícope são
trabalho editorial — quem os escreveu detém direitos sobre eles, mesmo quando o
texto bíblico embaixo está em domínio público. Os títulos do leitor de
referência pertencem àquela edição. Portanto isto não se resolve "achando o
arquivo certo": ou se encontra uma edição cujos títulos estejam comprovadamente
livres, ou se obtém autorização, ou o recurso não entra.

**Impacto no código:** o payload de livro ganharia um campo opcional
`headings: Array<{ chapter, verse, text }>`, gerado por
`scripts/build-bible-data.mjs` e renderizado em `BiblePage` antes do versículo
correspondente. Não quebra as traduções que não tiverem títulos.

---

## 2. Palavras com números de Strong

As palavras coloridas do print de referência: cada uma ligada ao dicionário
hebraico/grego (Strong). Aparecem na *Bíblia Almeida Strong*.

### O que já está feito (17/08/2026) — a via do MyBible

O caminho que resolveu a falta de fonte livre foi **não procurar fonte**: o
usuário já tem, no aparelho dele, um módulo do MyBible com Strong em português
(a *Bíblia+*, 16,5 MB). O app passou a ler esse formato.

- `src/core/sqlite/reader.ts` — leitor de SQLite somente-leitura, escrito à mão
  (árvore-B de tabela, registros, páginas de transbordo). Sem WebAssembly, que
  custaria ~1,2 MB no cache do PWA para um recurso usado uma vez. Conferido
  contra 7.200 linhas geradas pelo `sqlite3` do Python, com páginas de 512,
  4096 e 65536 bytes, UTF-8 e UTF-16, transbordo e todos os tipos.
- `src/core/bible/mybible.ts` — tabelas `info`/`books`/`verses`, a numeração de
  livros do formato, a limpeza da marcação e a extração das etiquetas Strong
  com a posição da palavra.
- `src/core/bible/mybibleImport.ts` — grava como tradução do aparelho.
- Guardadas em `CachedBook.strongs` (`StrongTag = [palavra, código]`), ao lado
  do texto, que continua puro. `TranslationInfo.hasStrong` marca a tradução.

Conferido no navegador com um módulo de 11,7 MB montado no formato: 66 livros,
31.101 versículos, importação em ~1,1 s, leitura sem marcação vazando, busca
encontrando o texto importado.

### Concluído em 17/08/2026 — a consulta e o dicionário

- `core/data/dictionaries.ts` — importa módulos `*.dictionary.SQLite3`, grava em
  `dictionaries` + `dictionaryEntries` (Dexie v4) e consulta por código.
  `topicKey()` normaliza o verbete, porque os arquivos discordam na grafia do
  mesmo código: `H430`, `H0430`, `0430`, `430` caem todos na mesma chave.
- **Um botão só.** Bíblia e dicionário chegam no mesmo formato; o próprio
  arquivo diz o que é (`moduleKind`), então não se pede ao usuário que saiba.
- `features/bible/StrongSheet.tsx` — o versículo palavra por palavra. Abre pela
  ação **"No original"** da barra do versículo, que só existe quando a tradução
  tem `hasStrong`.

**Por que não é toque na palavra dentro do texto:** no tablet, palavra em meio a
parágrafo é alvo pequeno demais, e tocar no texto já significa selecionar o
versículo. Na folha cada palavra vira botão de 34 px.

Conferido: Bíblia com Strong e dicionário de 803 verbetes importados pelo mesmo
botão; Gn 1.1 abre com `No H7225 · principio H7225 · creou H1254 · Deus H430`, e
tocar em "No" traz *"reshit — princípio, primeiro, o melhor"*. Na Almeida
embutida a ação não aparece.

Falta só o que depende de licença: **nenhum léxico em português é embutível**, então
a consulta continua dependendo do arquivo do usuário. O levantamento abaixo
explica por quê.

O levantamento abaixo continua valendo para quem quiser uma fonte **embutível**
— que segue não existindo em português.

**Situação das traduções embutidas:** nenhuma das cinco tem marcação palavra a
palavra, e isso não mudou.

**Varredura de 13/08/2026 — nada em português.** Nas fontes alcançáveis, texto
com números de Strong só existe em inglês e francês:

| Catálogo | Com Strong | Idioma |
|---|---|---|
| `scrollmapper/bible_databases` | KJV, KJVA, RLT | inglês |
| `scrollmapper/bible_databases` | FreJND (Darby) | francês |
| `seven1m/open-bibles` | nenhum em português | — |

Os números de Strong em si são de 1890 e estão em domínio público. O que não
existe livre é o **mapeamento** desses números sobre um texto em português —
isso é trabalho editorial de quem fez, com direitos próprios.

**Levantamento de 14/08/2026 — as fontes existem, mas em inglês.** Conferido
baixando os arquivos:

| Fonte | O que é | Licença | Tamanho |
|---|---|---|---|
| `openscriptures/strongs` | Léxico de Strong (1890) completo | CC BY-SA, sobre texto em domínio público | grego 1,2 MB · hebraico 2,0 MB |
| `STEPBible/STEPBible-Data` | TBESG e TBESH, léxicos breves da Tyndale House | CC BY 4.0 | — |

**Em português, nada com licença utilizável.** O "Dicionário Bíblico Strong"
em português é da Sociedade Bíblica do Brasil e tem direitos autorais; os PDFs
que circulam em SlideShare e Internet Archive não são fonte licenciada. Busca
no GitHub por léxico bíblico em português só devolve dicionários da língua
portuguesa (fserb/pt-br, unitex-pt-br e afins), que não servem.

**Caminho viável hoje:** aplicar Strong sobre a **KJV**, que já está embutida e
tem versão com Strong em domínio público, com as definições em inglês. Daria a
palavra clicável com o original hebraico/grego — ferramenta de estudo ao lado
do texto em português.

**Para ter as definições em português**, três saídas, em ordem de custo:

1. **Traduzir o léxico de Strong.** O texto de 1890 é domínio público, então a
   tradução é permitida e seria nossa. São ~14.000 verbetes curtos; feito por
   máquina, precisa vir rotulado como tradução automática, sem se passar por
   obra de referência revisada.
2. **Licenciar** um léxico em português de uma editora.
3. **Deixar em inglês** e assumir isso na interface.

**Impacto no código — o ponto mais importante desta lista.** Hoje um versículo
é uma `string` simples:

```ts
CachedBook.chapters: string[][]   // capítulo -> versículo -> texto
```

Strong exige nível de palavra. A abordagem que **não** quebra o que já existe:
manter `chapters` como está (é o que alimenta busca, compartilhamento e Modo
Pregação) e acrescentar uma estrutura paralela opcional:

```ts
tokens?: Array<Array<Array<{ t: string; s?: string }>>>  // t = texto, s = Strong
```

Quem tiver `tokens` renderiza palavras clicáveis; quem não tiver segue com a
`string`. Sem `tokens`, nada muda. Arquivos a tocar: `core/db/types.ts`,
`core/bible/repository.ts`, `features/bible/BiblePage.tsx` e o ETL.

Atenção ao tamanho: com marcação por palavra o arquivo cresce muito — provavelmente
vale servir a versão com Strong como tradução separada, e não substituir a atual.

---

## 3. Notas de rodapé

Os marcadores † do texto de referência.

**Situação:** mesma de 1 e 2 — a fonte atual não traz. Em USFX viriam em `<f>`.
Se a fonte encontrada para os títulos de perícope também trouxer notas, os dois
itens saem juntos.

---

## 4. Ensinar a importar as traduções com direitos autorais

**Pendência de explicação, não de código.** O recurso está pronto e funcionando:
*Configurações › Traduções*, e também pela sigla da tradução dentro da leitura.
Ver `TranslationManager.tsx`, `TranslationPicker.tsx`, o gancho compartilhado
`features/bible/useTranslationImport.tsx` e `normalizeImportedBible()` em
`core/bible/repository.ts`.

Espaços reservados (17/08/2026): os **quinze** títulos protegidos de
`damarals/biblias` — ACF, ARA, ARC, AS21, JFAA, KJA, KJF, NAA, NBV, NTLH, NVI,
NVT, OL, MENS, VFL. Nenhum traz texto; só nome, sigla e editora.

Decisão do usuário, registrada aqui para não se perder: **uso pessoal, sem
distribuição.** O que isso mudou foi o caminho de importação, não a regra — o
build segue sem nenhum texto protegido. Conferido ponta a ponta com o JSON de
release de `damarals/biblias` (formato "lista canônica", 4 MB): *66 livros e
31.101 versículos neste aparelho*, tradução aparecendo no seletor, na comparação
e na busca.

Falta entregar ao usuário:

1. Passo a passo com prints da importação no tablet.
2. Os três formatos de JSON aceitos, com exemplo de cada.
3. **Modelo de carta** pedindo autorização de uso à Sociedade Bíblica do Brasil
   (ARA, NTLH, NAA), à Biblica/Editora Vida (NVI) e à BV Books (KJA), para uso
   pessoal e ministerial, não comercial.

**Limite a deixar claro na conversa:** o app aceita o arquivo, mas quem responde
pela origem dele é o usuário. O caminho correto é uma cópia licenciada ou
autorização da editora. O texto importado fica apenas no dispositivo, em
IndexedDB — não é distribuído nem sincronizado.

---

## 5. Continuar os testes no tablet

Já verificado em navegador headless a 390px, 1024px e 2000px. Falta o uso real:

- [ ] Largura de leitura ficou boa em paisagem? (padrão novo: 58rem; preset
      "Cheia" = 76rem)
- [ ] Cronômetro legível de relance à distância do púlpito
- [ ] Modo Pregação com um sermão real, do início ao apelo
- [ ] Instalação na tela inicial e funcionamento em modo avião
- [ ] Baixar todas as traduções para uso offline e conferir o espaço ocupado
- [ ] Escrever um sermão inteiro no editor de blocos, com o teclado do tablet
- [ ] Colar um trecho do Word dentro de um bloco e ver se o negrito veio junto
- [ ] Importar as ~20 apostilas do Rhema Brasil e conferir o espaço ocupado
      (verificado em Chromium com uma apostila de 56 páginas: só 2 a 4 páginas
      ficam desenhadas por vez, 7 MB de memória; falta a medição no tablet real
      com PDFs cheios de imagem)
- [ ] Dar uma aula inteira no Modo Aula, com a Bíblia ao lado
- [ ] Abrir um curso real em `.pptx` — o desenho da apresentação é reconstruído
      pelo `pptx-preview`, não pelo PowerPoint, e vale conferir num arquivo de
      verdade (com imagens, máscaras e SmartArt) se algum slide escorrega. O
      caminho seguro, quando escorregar, é salvar como PDF.

---

## 6. iPhone e iPad — ainda não verificado

O aplicativo é um PWA e o Safari do iOS suporta PWA desde a versão 11.3, então
a expectativa é de que funcione. Mas **isto ainda não foi verificado em aparelho
Apple nenhum** — toda a verificação até aqui foi feita em Chromium.

Pontos que precisam de conferência no iOS, por serem onde o Safari costuma
divergir:

- Instalação: no iPhone é Compartilhar › "Adicionar à Tela de Início" (não há
  aviso automático de instalação como no Chrome).
- IndexedDB: o Safari apaga os dados de sites sem uso por 7 dias. Um aplicativo
  *instalado na tela de início* está isento dessa limpeza, mas convém confirmar
  — é o que guarda sermões, anotações e as Bíblias baixadas.
- `contenteditable` no editor de blocos: a seleção e a barra de formatação
  precisam ser testadas com o teclado virtual do iOS.
- `execCommand('foreColor')` e o comportamento do Enter dentro dos blocos.
- Wake Lock (manter a tela acesa no Modo Pregação): o Safari só passou a
  suportar na versão 16.4; em iOS mais antigo a tela apaga durante a pregação.
- `env(safe-area-inset-*)` no iPhone com entalhe — já usamos, falta ver.
- Impressão/PDF pelo `window.open` — o bloqueio de pop-up do Safari é mais
  rígido.

---

## Traduções protegidas — as três vias investigadas (13/08/2026)

Levantamento fechado. Resultado de cada uma:

### 1. API licenciada — não avaliável daqui, mas é a via mais promissora

A rede do ambiente de trabalho bloqueia todos os serviços de API bíblica
(`api.scripture.api.bible`, `abibliadigital.com.br`, `bolls.life`,
`getbible.net` — todos respondem `000`/403 no proxy). Não deu para verificar
quais traduções em português cada um oferece nem sob que termos, e construir
uma integração sem conseguir testá-la seria trabalho no escuro.

**O que precisa ser feito, por alguém com rede aberta:**

1. Verificar em cada serviço quais traduções em português estão disponíveis e
   sob quais condições — em geral é preciso aceitar um contrato por tradução,
   não basta a chave.
2. Confirmar se o uso pretendido (app gratuito, não comercial, distribuído a
   terceiros) está coberto.
3. Só então implementar.

**Como implementar quando houver serviço confirmado.** O repositório já tem o
`TranslationInfo` com `requiresLicense`, e o leitor busca o texto por
`getChapter(translation, book, chapter)` em `core/bible/repository.ts`. Um
provedor on-line entra como um terceiro degrau na cascata, depois de memória e
IndexedDB: busca o capítulo pela API, grava no IndexedDB e segue igual. Nenhuma
tela precisa mudar. A chave do usuário fica em `settings`, nunca no repositório.

### 2. Mais traduções em domínio público — nada novo encontrado

Varri os catálogos alcançáveis. Em português existem apenas:

| Fonte | Tradução | Situação |
|---|---|---|
| `seven1m/open-bibles` | Almeida | **já embutida** |
| `damarals/biblias` | Bíblia Livre, Tradução Brasileira, Almeida 1911 | **já embutidas** |
| `wldeh/bible-api` | Bíblia Livre Para Todos (BLT) | campo de copyright **vazio** — sem declaração de licença; e os arquivos de texto retornam 404 no repositório |
| `wldeh/bible-api` | Translation for Translators | **só Novo Testamento** |
| `gratis-bible/bible` | nenhuma em português | — |

Conclusão: **as quatro que o app já traz são o que existe de livre e completo
em português** nas fontes públicas alcançáveis. Campo de copyright vazio não é
declaração de domínio público, e por isso a BLT não entrou.

### 3. Autorização das editoras — pronta para enviar

`IMPORTAR-TRADUCOES.md` traz o modelo de carta para SBB (ARA, ARC, NTLH, NAA),
BV Books (KJA), Mundo Cristão (NVT), Biblica (NVI) e Trinitariana (ACF), com o
que pedir e o que guardar da resposta.

É a via mais curta e definitiva: com a autorização, embutir a tradução é
trabalho de minutos.

---

## Fontes já investigadas

Para não repetir trabalho:

| Fonte | Conteúdo | Serve? |
|---|---|---|
| `seven1m/open-bibles` | `por-almeida.usfx.xml`, domínio público | ✅ em uso — mas sem títulos/notas/Strong |
| `damarals/biblias` | 18 Bíblias em português; 3 marcadas † domínio público | ✅ em uso (BLIVRE, TB, ALM1911) — verificar os XML Zefania para títulos |
| `bibleapi/bibleapi-bibles-json` | KJV e outras | ✅ em uso (KJV) |
| `thiagobodruk/biblia` | NVI, ACF, AA | ❌ direitos reservados às editoras — não usar |
| `ebible.org` | catálogo amplo | ⚠️ inacessível pela rede do ambiente de trabalho; usar espelhos no GitHub |

---

## 7. Salvar os dados fora do aparelho — decidido em 17/08/2026

Hoje tudo vive no IndexedDB de um aparelho só. O usuário decidiu o caminho, em
duas etapas:

1. **Agora — cópia no Google. ✅ construído em 17/08/2026.**
   `core/backupStore.ts` traz as duas camadas: cópias automáticas no próprio
   Dexie (tabela `backups`, as 6 últimas, uma a cada 3 dias, disparadas 8 s
   depois da abertura) e o envio para fora pelo contrato `BackupTarget` — hoje
   a folha de compartilhamento do Android, onde "Salvar no Drive" é um toque, e
   o arquivo baixado. A tela é `features/settings/BackupPanel.tsx`, organizada
   pela pergunta *"se eu perder este tablet agora, o que sobra?"*: o estado da
   cópia **fora** do aparelho vem primeiro, em vermelho enquanto não houver
   nenhuma. Restaurar — de arquivo ou de uma cópia local — grava antes o estado
   atual, para haver caminho de volta.

   Duas armadilhas encontradas na verificação: a assinatura que evita cópias
   repetidas **não pode** incluir `exportedAt`, que muda a cada chamada de
   `createBackup` (sem isso nada nunca é igual e a lista enche de repetições); e
   `navigator.share` não existe no Chromium sem interface, então o destino da
   folha some no teste — o do arquivo cobre a verificação.

   *O upload automático de verdade no Drive (sem o toque) exigiria um client ID
   OAuth criado pelo usuário no Google Cloud; entra como mais um `BackupTarget`
   se a folha se mostrar insuficiente.*
2. **Servidor com conta e sincronização — feito em 05/12/2026.** Ver
   `docs/ARQUITETURA.md`, seção "Sincronização".

**A trava de licença vale aqui também.** As traduções importadas (ARA, Bíblia+…)
**não podem** subir para servidor nem sincronizar entre pessoas: sair do aparelho
deixa de ser uso pessoal e vira distribuição. `SYNCABLE_TABLES` não inclui
`books` — manter assim. `attachments` passou a sincronizar em 05/12/2026, por
decisão do dono: as apostilas (Rhema e Escola incluídas) vão para a área
privada da conta dele.

Ao construir, usar um contrato de destino (`BackupTarget`) em vez de chamar o
Google direto das telas, para que o servidor da etapa 2 entre pelo mesmo lugar.
O upload automático de verdade no Drive (sem o toque na folha) exige um client ID
OAuth criado pelo próprio usuário no Google Cloud — só vale a pena se a folha de
compartilhamento se mostrar insuficiente.

---

## 8. Rodar como aplicativo empacotado

### Android — feito em 17/08/2026, com Capacitor

**Capacitor e não TWA**, e a razão é uma só: armazenamento. O TWA é mais simples
de montar, mas quem roda por baixo é o próprio Chrome, com os dados do Chrome —
limpar o navegador continuaria apagando tudo, que é exatamente o problema que
motivou empacotar. No Capacitor a WebView tem armazenamento próprio, na pasta do
aplicativo.

- `capacitor.config.ts` — `appId: app.hubbible.leitor`, `webDir: dist`,
  `androidScheme: 'https'` (mantém origem segura, e com ela IndexedDB, service
  worker e a API de armazenamento persistente).
- `android/` versionado, menos o que é gerado: `assets/public/` sai de `dist/`
  a cada build e são 24 MB — versionar duplicaria o repositório e ficaria
  desatualizado no primeiro commit.
- Ícones gerados de `public/icons/` para as cinco densidades; fundo adaptativo
  no dourado da marca.
- `UpdatePrompt` não monta no app: não há servidor de onde buscar versão nova, e
  um service worker cacheando por cima dos arquivos do próprio pacote só criaria
  chance de servir tela velha. Lá, atualizar é instalar o APK novo.
- `core/platform.ts` — `isNativeApp()` e `installKind()`. O painel de backup usa
  para dizer em qual instalação o usuário está, porque **as duas não compartilham
  dados**: sermão escrito numa não aparece na outra.

**A compilação é no GitHub, não aqui.** `.github/workflows/android.yml` roda em
`workflow_dispatch` ou em tag `v*`, e o APK sai como artefato da execução.
Motivo: `dl.google.com` responde **403** nesta rede — conferido, o
`assembleDebug` falha em `com.google.gms:google-services`. O runner do GitHub já
traz o SDK.

`assembleDebug` sai assinado com a chave de depuração, suficiente para instalar
no aparelho. Play Store exigiria chave de release guardada como secret.

**As duas formas convivem, por decisão do usuário.** O endereço na web continua
sendo o caminho recomendado para quem só quer usar; o APK é para quem quer os
dados fora do alcance da limpeza do navegador.

### iOS — continua pendente

Exige **Mac** para compilar e conta Apple de **US$ 99/ano**. Não é limitação de
ferramenta: é regra da Apple. Enquanto isso, no iPhone e no iPad o caminho segue
sendo instalar pelo Safari. Antes de investir nisso, verificar o app num aparelho
Apple de verdade (§6).
