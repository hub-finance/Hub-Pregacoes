import { HAS_RHEMA, SPECIAL_EDITION } from './edition';
import { getLang } from './i18n';

/**
 * Novidades — o que mudou em cada atualização, em palavras do usuário.
 *
 * Depois de atualizar, a tela de Novidades abre uma vez com as entradas que
 * ainda não foram vistas. Para acrescentar uma: ponha a nova NO TOPO, com um
 * `id` novo (nunca reaproveite), e escreva o que a pessoa vê e onde tocar.
 * `full: true` marca o que só existe na edição completa (Rhema, Escola);
 * `special: true` (na entrada), o que só existe na edição limitada.
 */

export interface WhatsNewItem {
  title: string;
  text: string;
  full?: boolean;
}

export interface WhatsNewEntry {
  id: string;
  title: string;
  /** Título na edição 2.0, quando o normal cita algo que só existe na completa. */
  reducedTitle?: string;
  items: WhatsNewItem[];
  /**
   * A mesma entrada em inglês. Com o app em inglês só aparecem as entradas que
   * têm esta versão: o histórico antigo descreve telas em português.
   */
  en?: { title: string; items: WhatsNewItem[] };
  /** Só na edição limitada (o tema exclusivo e o selo). */
  special?: boolean;
}

const ENTRIES: WhatsNewEntry[] = [
  {
    id: '2027-01-02-plano-igreja',
    title: 'Plano da sua igreja',
    items: [
      { title: 'Importe o plano da igreja', text: 'Em Menu › Plano de leitura › Plano da sua igreja, toque em "Importar plano (PDF ou texto)" e escolha o arquivo. Cada dia vira uma leitura para marcar, com os trechos por versículo (Lucas 5:27-39) e a data de cada dia. O plano fica só no seu aparelho.' },
      { title: 'Hoje no plano', text: 'Num plano com datas, a leitura em destaque é a do dia de hoje, para você ler junto com a igreja. Marcou a de hoje? O plano passa para o dia seguinte, e você pode adiantar a leitura quanto quiser.' },
      { title: 'Intercalados com os profetas', text: 'Os planos intercalados de 1 ano e de 6 meses agora trazem, por dia, a história do Antigo Testamento, o Novo Testamento e os Salmos, sábios e profetas. Vale para planos começados a partir de agora; os já começados continuam como estão.' },
    ],
    en: {
      title: "Your church's plan",
      items: [
        { title: "Import your church's plan", text: 'In Menu › Reading plan › Your church\'s plan, tap "Import plan (PDF or text)" and choose the file. Each day becomes a reading to mark, with verse passages (Luke 5:27-39) and the date of each day. The plan stays on your device only.' },
        { title: 'Today in the plan', text: "In a plan with dates, the highlighted reading is today's, so you read along with your church. Marked today's? The plan moves to the next day, and you can read ahead as much as you like." },
        { title: 'Interleaved with the prophets', text: 'The 1-year and 6-month interleaved plans now bring, each day, the Old Testament history, the New Testament and the Psalms, wisdom books and prophets. This applies to plans started from now on; plans already started stay as they are.' },
      ],
    },
  },
  {
    id: '2026-12-30-palavras-simples',
    title: 'Planos intercalados e palavras mais simples',
    items: [
      { title: 'Planos intercalados', text: 'Dois planos novos em Menu › Plano de leitura: Bíblia em 1 ano e Bíblia em 6 meses, intercaladas. Cada dia traz três trilhas — Antigo Testamento, Novo Testamento e Salmos ou Provérbios —, em vez de um livro inteiro antes do outro. Os planos em ordem continuam.' },
      { title: 'Palavra do dia a dia', text: 'A IA agora prefere palavras simples às difíceis: "leis sobre alimentos" em vez de "rituais dietéticos", por exemplo. Termos teológicos como justificação e aliança continuam, explicados na primeira vez.' },
      { title: 'Folha da análise', text: 'Ao mandar uma análise para o Centro de Estudos, a folha é a mesma da aula — hora, cronômetro, menu e tópicos — com a letra e os azuis da tela de análise.' },
    ],
    en: {
      title: 'Interleaved plans and simpler words',
      items: [
        { title: 'Interleaved plans', text: 'Two new plans in Menu › Reading plan: Bible in 1 year and Bible in 6 months, interleaved. Each day brings three tracks — Old Testament, New Testament and Psalms or Proverbs — instead of a whole book before the next. The in-order plans remain.' },
        { title: 'Everyday words', text: 'AI now prefers simple words over difficult ones: "food laws" instead of "dietary rituals", for example. Theological terms like justification and covenant remain, explained the first time.' },
        { title: 'Analysis sheet', text: 'When you send an analysis to the Study Center, the sheet is the same as the lesson one — clock, timer, menu and topics — with the font and blues of the analysis screen.' },
      ],
    },
  },
  {
    id: '2026-12-29-temas-saem',
    title: 'Menos temas',
    items: [
      { title: 'Clássico e Estudo saíram', text: 'A pedido, os temas Clássico (branco com vermelho) e Estudo (branco com azul-marinho e menu preto) saíram. Quem usava um deles passa ao Institucional, também claro. Troque em Configurações › Tema ou no ícone de sol no alto.' },
      { title: 'Conheça o assistente', text: 'O cartão do assistente agora fica numa etiqueta pequena e só abre quando você toca.' },
      { title: 'Estudo com a cara da análise', text: 'Ao mandar uma análise para o Centro de Estudos, o formato novo "Estudo como na tela de análise" (já vem marcado) leva a mesma letra e o mesmo painel azul-claro da tela. Também aparece em "Gerar em HTML" no assistente.' },
      { title: 'Número do capítulo à vista', text: 'Na Bíblia, o título e o número grande do capítulo ficavam cobertos pela barra de cima. Agora começam logo abaixo dela, no celular e no tablet.' },
    ],
    en: {
      title: 'Fewer themes',
      items: [
        { title: 'Classic and Study removed', text: 'As requested, the Classic (white with red) and Study (white with navy and black menu) themes were removed. Anyone using one moves to Institutional, also light. Change it in Settings › Theme or with the sun icon at the top.' },
        { title: 'Meet the assistant', text: 'The assistant card now sits in a small tag and only opens when you tap it.' },
        { title: 'Study that looks like the analysis', text: 'When you send an analysis to the Study Center, the new format "Study like the analysis screen" (selected by default) keeps the same font and light-blue panel as the screen. It is also in "Generate HTML" in the assistant.' },
        { title: 'Chapter number in view', text: 'In the Bible, the chapter title and big number were covered by the top bar. Now they start right below it, on phone and tablet.' },
      ],
    },
  },
  {
    id: '2026-12-29-salvacao-perseveranca',
    title: 'Eleição e perseverança na sua linha',
    items: [
      { title: 'A IA segue a sua linha', text: 'A eleição e a predestinação são em Cristo; quem está nele tem segurança plena, mas pode retroceder da fé. A IA não ensina mais "uma vez salvo, salvo para sempre" nem chama o selo do Espírito de "indelével".' },
      { title: 'Revisor e conferência', text: 'O revisor doutrinário corrige esses pontos, e sem IA a "Conferência automática" avisa se aparecer "uma vez salvo, salvo para sempre", "selo indelével" ou "eleição incondicional".' },
      { title: 'Estudos já salvos', text: 'Um estudo ou análise feito antes não muda sozinho: abra e toque em "Gerar novamente".' },
    ],
    en: {
      title: 'Election and perseverance in your line',
      items: [
        { title: 'AI follows your line', text: 'Election and predestination are in Christ; whoever is in him has full security, yet can fall back from the faith. AI no longer teaches "once saved, always saved" nor calls the seal of the Spirit "indelible".' },
        { title: 'Reviewer and check', text: 'The doctrinal reviewer corrects these points, and without AI the "Automatic check" warns if "once saved, always saved", "indelible seal" or "unconditional election" appears.' },
        { title: 'Studies already saved', text: 'A study or analysis made earlier does not change by itself: open it and tap "Generate again".' },
      ],
    },
  },
  {
    id: '2026-12-29-analise-do-livro',
    title: 'Análise do livro inteiro',
    items: [
      { title: 'Versículo, capítulo e livro', text: 'Na análise do capítulo (a estrelinha no alto da Bíblia), escolha "Livro inteiro": Exegese do livro, Contexto histórico, Ligações na Bíblia e Estrutura de estudo, sobre o livro todo e em forma compacta.' },
      { title: 'Exegese do livro', text: 'Dados de orientação, visão geral, como ler bem o livro, uma caminhada capítulo a capítulo, os temas centrais, palavras do original e Cristo e a Nova Aliança. Fica salva e entra no "Juntar as análises em um estudo".' },
      { title: 'Conheça o assistente', text: 'No alto do Assistente, um cartão apresenta o que ele entrega, como trabalha e o que o revisor doutrinário confere antes de cada estudo chegar a você.' },
    ],
    en: {
      title: 'Whole-book analysis',
      items: [
        { title: 'Verse, chapter and book', text: 'In the chapter analysis (the sparkle at the top of the Bible), choose "Whole book": Book exegesis, Historical context, Connections in the Bible and Study outline, about the whole book and in compact form.' },
        { title: 'Book exegesis', text: 'Orientation facts, overview, how to read the book well, a walk through it chapter by chapter, central themes, original words and Christ and the New Covenant. It is saved and goes into "Combine the analyses into one study".' },
        { title: 'Meet the assistant', text: 'At the top of the Assistant, a card presents what it delivers, how it works and what the doctrinal reviewer checks before each study reaches you.' },
      ],
    },
  },
  {
    id: '2026-12-28-juntar-analises',
    title: 'As análises num estudo só',
    items: [
      { title: 'Juntar as análises', text: 'Na Bíblia › Análise, com duas ou mais análises salvas da passagem, toque em "Juntar as análises em um estudo". Marque quais entram e a ficha do livro, escolha o formato e as cores, e mande para o Centro de Estudos em HTML ou baixe em PDF. Não gasta IA de novo.' },
    ],
    en: {
      title: 'The analyses in one study',
      items: [
        { title: 'Combine the analyses', text: 'In Bible › Analysis, with two or more saved analyses of the passage, tap "Combine the analyses into one study". Tick which ones go in and the book card, choose format and colors, and send it to the Study Center as HTML or download a PDF. No new AI use.' },
      ],
    },
  },
  {
    id: '2026-12-28-regra-mestra',
    title: 'Estudo pela regra-mestra',
    items: [
      { title: 'A pregação é sua', text: 'O assistente entrega estudos, folhas de apoio e resumos. A inspiração e a pregação são do pregador: a IA não escreve pregação.' },
      { title: 'Estudo aprofundado', text: 'Estudo sistemático com profundidade Profunda segue 14 partes, do tema e do texto até a síntese das conclusões. É o único estudo com aplicação.' },
      { title: 'A ficha do livro', text: 'Autor, destinatários, data, gênero e propósito dos 66 livros, sem IA: na aba Análise ("O livro de…") e no Contexto dos estudos.' },
      { title: 'Análise do capítulo mais fiel', text: 'Sem IA, o estudo de um capítulo inteiro só traz trechos das apostilas e da sua base que tratam do assunto dele — não mais o que só cita um versículo de passagem.' },
      { title: 'A IA segue as suas regras', text: 'Quatro níveis (o que o texto diz, o que significa, o que se conclui, a aplicação), nenhum versículo isolado, Cristo e a Nova Aliança em toda exegese, e a ordem: Bíblia e originais, apostilas, sua base, depois as ferramentas.' },
      { title: 'Ajuda', text: 'Novos tópicos: Início, Planos de leitura, Português ou inglês e Novidades.' },
    ],
    en: {
      title: 'Study by the master rule',
      items: [
        { title: 'The sermon is yours', text: 'The assistant gives studies, support sheets and summaries. The inspiration and the preaching belong to the preacher: AI does not write sermons.' },
        { title: 'In-depth study', text: 'A systematic study with In-depth depth follows 14 parts, from the theme and text to a summary of conclusions. It is the only study with application.' },
        { title: 'The book card', text: 'Author, first readers, date, genre and purpose of all 66 books, without AI: in the Analysis tab ("The book of…") and in the Context of studies.' },
        { title: 'More faithful chapter analysis', text: 'Without AI, a whole-chapter study only brings handout passages and base steps that deal with its subject — no longer those that merely cite one verse in passing.' },
        { title: 'AI follows your rules', text: 'Four levels (what the text says, what it means, what we conclude, the application), no verse in isolation, Christ and the New Covenant in every exegesis, and the order: Bible and originals, handouts, your base, then the tools.' },
        { title: 'Help', text: 'New topics: Home, Reading plans, Portuguese or English and What\'s new.' },
      ],
    },
  },
  {
    id: '2026-12-27-base-sincroniza',
    title: 'A base doutrinária sincroniza',
    items: [
      { title: 'Em todos os seus aparelhos', text: 'Com a conta ligada em Configurações › Sincronização, a sua base doutrinária vai para a sua área privada e chega sozinha aos outros aparelhos. Acrescente os livros num aparelho só.' },
    ],
    en: {
      title: 'The doctrinal base syncs',
      items: [
        { title: 'On all your devices', text: 'With your account on in Settings › Sync, your doctrinal base goes to your private area and reaches your other devices on its own. Add books on one device only.' },
      ],
    },
  },
  {
    id: '2026-12-26-apostilas-no-motor',
    title: 'As apostilas entram no estudo',
    items: [
      { title: 'Ordem do pregador', text: 'Os estudos e as análises consultam: 1º a Bíblia, 2º as apostilas do Rhema, 3º a sua base doutrinária (os livros), depois o resto.', full: true },
      { title: 'Sozinhas, sem escolher', text: 'O app procura nas apostilas em PDF ou Word guardadas no Rhema os trechos sobre o seu pedido. Sem IA, eles aparecem em "Nas apostilas"; com IA, vão junto. O nome da apostila nunca aparece.', full: true },
      { title: 'Primeira leitura', text: 'Ao abrir o Rhema, o app lê as apostilas aos poucos. A primeira vez pode levar um pouco; depois é imediato.', full: true },
    ],
    en: {
      title: 'Handouts now feed the study',
      items: [
        { title: 'The preacher\'s order', text: 'Studies and analyses consult: 1st the Bible, 2nd the Rhema handouts, 3rd your doctrinal base (the books), then everything else.', full: true },
        { title: 'On their own, no choosing', text: 'The app searches the PDF or Word handouts stored in Rhema for passages about your request. Without AI they appear under "In the handouts"; with AI they go along. The handout\'s name never appears.', full: true },
        { title: 'First reading', text: 'When you open Rhema, the app reads the handouts little by little. The first time may take a moment; after that it is immediate.', full: true },
      ],
    },
  },
  {
    id: '2026-12-26-base-na-biblia',
    title: 'A sua base doutrinária na Bíblia',
    items: [
      { title: 'Na aba Análise, sem IA', text: 'Toque num versículo › Análise. Se o texto aparece num guia da sua base, o cartão "Na sua linha doutrinária" abre em cima, mesmo sem chave de IA e sem internet: o passo do guia, a explicação, as palavras do original e os textos.' },
      { title: 'Estudo sem IA mais rico', text: 'No Assistente sem IA, as palavras do original que a sua base explica entram primeiro em "Língua original".' },
      { title: 'Ajuda', text: 'Em Ajuda › Guias doutrinários está explicado para que serve a base e como ela é usada com IA e sem IA.' },
    ],
    en: {
      title: 'Your doctrinal base in the Bible',
      items: [
        { title: 'In the Analysis tab, without AI', text: 'Tap a verse › Analysis. If the text appears in one of your base\'s guides, the "In your doctrinal line" card opens at the top, even without an AI key or internet: the guide step, the explanation, the original words and the texts.' },
        { title: 'Richer study without AI', text: 'In the Assistant without AI, the original words your base explains come first under "Original language".' },
        { title: 'Help', text: 'Help › Doctrinal guides now explains what the base is for and how it is used with and without AI.' },
      ],
    },
  },
  {
    id: '2026-12-26-backup-ingles',
    title: 'Backup em inglês',
    items: [
      { title: 'Botões traduzidos', text: 'Com o app em inglês, os botões do backup (Salvar no Google Drive, Baixar o arquivo) e o aviso de backup restaurado aparecem em inglês.' },
    ],
    en: {
      title: 'Backup in English',
      items: [
        { title: 'Translated buttons', text: 'With the app in English, the backup buttons (Save to Google Drive, Download the file) and the backup restored notice now appear in English.' },
      ],
    },
  },
  {
    id: '2026-12-26-biblia-jerusalem',
    title: 'Bíblia de Jerusalém no catálogo',
    items: [
      {
        title: 'Em português e em inglês',
        text: 'A Bíblia de Jerusalém (BJ) e a New Jerusalem Bible (NJB) estão no catálogo de traduções, como as outras protegidas por direitos autorais. Toque na tradução e importe a sua cópia (arquivo JSON ou módulo MyBible). O texto fica só no seu aparelho e não sincroniza. Os livros que não estão nos 66 ficam de fora.',
      },
    ],
    en: {
      title: 'Jerusalem Bible in the catalog',
      items: [
        {
          title: 'In Portuguese and English',
          text: 'The Bíblia de Jerusalém (BJ) and the New Jerusalem Bible (NJB) are in the translation catalog, like the other copyrighted ones. Tap the translation and import your own copy (JSON file or MyBible module). The text stays on your device only and does not sync. Books outside the 66 are left out.',
        },
      ],
    },
  },
  {
    id: '2026-12-24-analise-capitulo',
    title: 'Análise do versículo lendo o capítulo',
    items: [
      {
        title: 'O contexto do capítulo entra sempre',
        text: 'Na Bíblia, a Análise e o Assistente agora mandam para a IA o capítulo inteiro do versículo, com o trecho marcado, para a interpretação nascer do contexto e não do versículo solto. O texto vem da sua Bíblia.',
      },
      {
        title: 'Vários versículos de uma vez',
        text: 'Selecione um trecho (por exemplo, Provérbios 16:1-3) e toque em Análise: a análise vale para o trecho todo.',
      },
      {
        title: 'Análises novas e sem molde',
        text: 'Temas e Referências cruzadas viraram "Ligações na Bíblia", que explica por que cada texto se liga. Entrou "Para ensinar": ideia central, poucos pontos, a dúvida do ouvinte e um equívoco comum. A Exegese e a Estrutura de estudo se adaptam ao tipo de texto.',
      },
      {
        title: 'Sem aplicação',
        text: 'Estudos, folhas de apoio, análises e respostas não trazem mais seção de aplicação: ficam no texto, no sentido e na doutrina. Se quiser aplicação, peça com essas palavras.',
      },
      {
        title: 'Painel do versículo no tablet',
        text: 'Com letra grande, as abas do painel não empurram mais a página para o lado.',
      },
    ],
    en: {
      title: 'Verse analysis that reads the chapter',
      items: [
        { title: 'The chapter context always goes along', text: 'In the Bible, Analysis and the Assistant now send the AI the whole chapter of the verse, with the passage marked, so the interpretation comes from the context, not from the verse alone. The text comes from your Bible.' },
        { title: 'Several verses at once', text: 'Select a passage (for example, Proverbs 16:1-3) and tap Analysis: it covers the whole passage.' },
        { title: 'New analyses, no fixed mould', text: 'Themes and Cross references became "Links across the Bible", which explains why each text connects. "To teach" is new: central idea, a few points, the listener\'s doubt and a common misreading. Exegesis and Study outline adapt to the kind of text.' },
        { title: 'No application', text: 'Studies, handouts, analyses and answers no longer include an application section: they stay with the text, its meaning and doctrine. If you want application, ask for it in those words.' },
        { title: 'Verse panel on tablets', text: 'With large text, the panel tabs no longer push the page sideways.' },
      ],
    },
  },
  {
    id: '2026-12-24-estudos-menos-engessados',
    title: 'Assistente: estudos que ensinam, não fichas',
    items: [
      {
        title: 'A pergunta decide a forma',
        text: 'Com a IA, o estudo e a folha de apoio deixam de seguir sempre o mesmo molde. Quando você faz uma pergunta, como "como saber se estou na fé?", a resposta vem logo no começo, e o resto se organiza em volta dela. O texto fala com você, cresce de um ponto para o outro, responde à dúvida que o ouvinte teria, corrige um equívoco comum de leitura e traz aplicação que nasce do texto. A régua: um membro novo entende, e um pastor aprende algo novo. Vale também para as respostas da conversa.',
      },
      {
        title: 'Arquivos mais limpos',
        text: 'No PDF e no Word, as referências vão entre parênteses no fim da frase, e a folha de apoio sai com linhas de verdade para anotar.',
      },
    ],
    en: {
      title: 'Assistant: studies that teach, not reference sheets',
      items: [
        {
          title: 'The question shapes the study',
          text: 'With AI, the study and the handout no longer always follow the same mould. When you ask a question, such as "how do I know I am in the faith?", the answer comes right at the start, and the rest is organised around it. The text speaks to you, builds from one point to the next, answers the doubt a listener would have, corrects a common misreading and gives an application drawn from the text. The rule: a new member understands it, and a pastor learns something new. This also applies to answers in the conversation.',
        },
        {
          title: 'Cleaner files',
          text: 'In PDF and Word, references go in parentheses at the end of the sentence, and the handout comes with real lines for notes.',
        },
      ],
    },
  },
  {
    id: '2026-12-23-menu-nomes',
    title: 'Menu mais enxuto e nomes novos',
    items: [
      {
        title: 'Gerador agora é Sermões',
        text: 'A tela onde você prepara as mensagens passou a se chamar Sermões, no menu e em todo o app. Tudo o que estava lá continua igual.',
      },
      {
        title: 'Cursos agora é Cursos e Treinamentos',
        text: 'Mesmo lugar e mesmo material, com o nome novo no menu.',
      },
      {
        title: 'Favoritos e Gerar e Exportar saíram do menu',
        text: 'Nada foi apagado: a estrela na Bíblia continua guardando versículos, e "Personalizar no Gerar e Exportar", no documento do assistente, continua abrindo com capa, tema e sumário. Os favoritos abrem pela Ajuda.',
      },
    ],
    en: {
      title: 'A leaner menu and new names',
      items: [
        {
          title: 'Sermon Builder is now Sermons',
          text: 'The screen where you prepare messages is now called Sermons, in the menu and across the app. Everything that was there stays the same.',
        },
        {
          title: 'Courses is now Courses & Training',
          text: 'Same place and same material, with the new name in the menu.',
        },
        {
          title: 'Favorites and Create & Export left the menu',
          text: 'Nothing was deleted: the star in the Bible still saves verses, and "Customize in Create and Export", in the assistant\'s document, still opens with cover, theme and table of contents. Favorites open from Help.',
        },
      ],
    },
  },
  {
    id: '2026-12-23-varios-temas',
    title: 'Assistente: vários temas, um de cada vez',
    items: [
      {
        title: 'Primeiro o significado, depois cada tema',
        text: 'Quando você pede mais de um assunto no mesmo estudo, como "graça, verdade e poder", o assistente agora começa pelo significado de cada um, com a palavra no hebraico e no grego e um versículo-chave. Depois trabalha um tema por vez, na ordem que você pediu, e fecha com "Como se ligam", trazendo versículos em que os temas aparecem juntos, como João 1:14. Vale com IA e sem IA.',
      },
    ],
    en: {
      title: 'Assistant: several themes, one at a time',
      items: [
        {
          title: 'First the meaning, then each theme',
          text: 'When you ask for more than one subject in the same study, such as "grace, truth and power", the assistant now starts with the meaning of each one, with the word in Hebrew and Greek and a key verse. Then it works through one theme at a time, in the order you asked, and closes with "How they connect", bringing verses where the themes appear together, such as John 1:14. Works with and without AI.',
        },
      ],
    },
  },
  {
    id: '2026-12-23-documento-junta-respostas',
    title: 'Assistente: o documento junta os estudos novos',
    items: [
      {
        title: 'Nenhuma resposta fica de fora',
        text: 'Se você já tinha montado o documento e depois pediu outro estudo na mesma conversa, ele ficava só com o primeiro. Agora, ao tocar em "Abrir documento", as respostas novas entram no fim, cada uma com o seu título, e o que você já tinha editado continua igual. Se não quiser, toque em Desfazer. Depois é só gerar o HTML, o Word ou o PDF.',
      },
    ],
    en: {
      title: 'Assistant: the document picks up new studies',
      items: [
        {
          title: 'No answer is left out',
          text: 'If you had already built the document and then asked for another study in the same conversation, it kept only the first one. Now, when you tap "Open document", the new answers go at the end, each with its own title, and what you had already edited stays the same. If you don\'t want them, tap Undo. Then generate the HTML, Word or PDF as usual.',
        },
      ],
    },
  },
  {
    id: '2026-12-21-edicao-limitada',
    special: true,
    title: 'Limited Edition',
    items: [
      {
        title: 'Um design só seu: Petróleo e ouro',
        text: 'Esta edição vem com um tema exclusivo: menu e barras em azul-petróleo, o conteúdo em branco para ler e os destaques em dourado. Para trocar de tema, toque no botão de tema no alto ou vá em Configurações › Aparência e leitura.',
      },
      {
        title: 'Tudo da edição completa',
        text: 'O aplicativo inteiro, em português e inglês, com Rhema e Escola de Ministros. O selo Limited Edition aparece no menu, no Início e em Configurações › Sobre.',
      },
    ],
    en: {
      title: 'Limited Edition',
      items: [
        {
          title: 'A design of your own: Petrol and gold',
          text: 'This edition comes with an exclusive theme: menu and bars in petrol blue, content in white for reading and highlights in gold. To change the theme, tap the theme button at the top or go to Settings › Appearance and reading.',
        },
        {
          title: 'Everything in the complete edition',
          text: 'The whole app, in English and Portuguese, with Rhema and the School of Ministry. The Limited Edition seal appears in the menu, on Home and in Settings › About.',
        },
      ],
    },
  },
  {
    id: '2026-12-22-bilingue',
    title: 'O app agora também em inglês',
    items: [
      {
        title: 'Bandeiras no alto da tela',
        text: 'Ao lado da busca ficam as bandeiras do Brasil e dos Estados Unidos. Toque na dos Estados Unidos e o aplicativo inteiro passa para o inglês: menus, telas, Ajuda, manual e as respostas do assistente. Toque na do Brasil para voltar. O português continua sendo o padrão.',
      },
      {
        title: 'Bíblias em inglês',
        text: 'Entraram quatro Bíblias em inglês de domínio público: World English Bible, American Standard Version, Young\'s Literal Translation e Bible in Basic English, além da King James. NIV, NKJV, ESV e GNT ficam no catálogo para quem tiver a própria cópia. A Bíblia que você lê é escolhida à parte do idioma: dá para usar o app em português lendo a King James, e vice-versa.',
      },
    ],
    en: {
      title: 'The app is now also in English',
      items: [
        {
          title: 'Flags at the top of the screen',
          text: 'Next to search you will find the flags of Brazil and the United States. Tap the US flag and the whole app switches to English: menus, screens, Help, the user guide and the assistant\'s answers. Tap the Brazilian flag to go back.',
        },
        {
          title: 'English Bibles',
          text: 'Four public-domain English Bibles were added: World English Bible, American Standard Version, Young\'s Literal Translation and Bible in Basic English, alongside the King James Version. NIV, NKJV, ESV and GNT are in the catalog for those who have their own copy. The Bible you read is chosen separately from the app language.',
        },
      ],
    },
  },
  {
    id: '2026-12-21-versiculo-compacto',
    title: 'Versículo do dia mais compacto',
    items: [
      {
        title: 'O quadro do farol ficou menor',
        text: 'No Início, o quadro com o farol e o versículo do dia ficou mais baixo e enxuto, no celular, no tablet e no computador. O farol continua do mesmo tamanho. Os botões Ler o capítulo, Levar para mensagem, compartilhar e favoritar continuam no mesmo lugar.',
      },
    ],
  },
  {
    id: '2026-12-16-foco-aspas',
    title: 'O assistente respeita o que vai entre aspas',
    items: [
      {
        title: 'Aspas marcam o foco do estudo',
        text: 'No Assistente bíblico, o que você puser entre aspas vira o centro obrigatório. Por exemplo, em O poder da ressurreição de "Jesus", o estudo inteiro fica na ressurreição de Jesus, e o que é sobre o crente ou outros temas entra só como consequência, em uma ou duas frases. O revisor doutrinário confere isso antes de entregar, e o documento montado segue o mesmo foco.',
      },
    ],
  },
  {
    id: '2026-12-15-html-estilo-app',
    title: 'Novo modelo de HTML no estilo do app',
    items: [
      {
        title: 'Estudo em azul-marinho e dourado',
        text: 'Ao gerar ou baixar um HTML, escolha o formato "Estudo no estilo do app": capa azul-marinho com o título, cada tópico num cartão branco com a barra dourada e os versículos em destaque. Fica no "Gerar em HTML" do assistente, no "Levar este estudo" e no botão HTML dos arquivos PDF e Word.',
      },
    ],
  },
  {
    id: '2026-12-15-tema-estudo',
    title: 'Tema Estudo: preto, azul-marinho e cinza',
    items: [
      {
        title: 'No estilo de um estudo impresso',
        text: 'Página branca, títulos em letra de livro com um traço preto embaixo, menu preto e o azul-marinho nos botões e nos números dos versículos. Para escolher: Configurações → Tema → Estudo, ou o botão "Aa" na leitura.',
      },
    ],
  },
  {
    id: '2026-12-14-classico-farol',
    title: 'Farol mais visível no tema Clássico',
    items: [
      {
        title: 'O farol do Início agora aparece',
        text: 'No tema Clássico, o farol ao lado do versículo do dia estava apagado demais. Agora vem em grafite, como o do menu.',
      },
    ],
  },
  {
    id: '2026-12-14-tema-classico',
    title: 'Tema Clássico, como a Bíblia impressa',
    items: [
      {
        title: 'Branco, preto e um toque de vermelho',
        text: 'Fundo todo branco, letra preta e cinza, menu branco com os nomes em preto e o número do capítulo em vermelho. Para escolher: Configurações → Tema → Clássico, ou o botão "Aa" na leitura.',
      },
    ],
  },
  {
    id: '2026-12-14-conversas-no-backup',
    title: 'Conversas do assistente no backup',
    items: [
      {
        title: 'As conversas voltam a ir no backup',
        text: 'Na versão anterior as conversas do Assistente bíblico ficaram fora do backup. Agora vão de novo, na parte "Assistente bíblico" (Configurações → Backup e privacidade).',
      },
      {
        title: 'Backup antigo devolve conversas que sumiram',
        text: 'Se você tem um arquivo de backup antigo, use "Restaurar de um arquivo": as conversas dele são somadas às do aparelho, sem apagar nenhuma. Assim voltam as que tinham sumido pelo antigo limite de 40.',
      },
    ],
  },
  {
    id: '2026-12-13-conversas-sem-limite',
    title: 'Conversas do assistente sem limite',
    items: [
      {
        title: 'Nenhum estudo some mais',
        text: 'O Assistente bíblico guardava só as 40 conversas mais recentes, e a mais antiga sumia a cada conversa nova. Agora não há limite: em "Conversas" ficam todas. As que você já tinha passaram para o novo lugar sem perda.',
      },
    ],
  },
  {
    id: '2026-12-13-conferencia-sem-ia',
    title: 'Conferência automática no estudo sem IA',
    items: [
      {
        title: 'Uma checagem no fim do estudo',
        text: 'No Assistente bíblico sem IA, todo estudo termina com "Conferência automática": quantas referências foram conferidas na sua Bíblia, quais guias da sua base doutrinária entraram e um aviso se aparecer algum termo que você vetou (cura interior, maldição hereditária, pecador salvo pela graça, Espírito que entra e sai, regressão), com a resposta da Escritura. Embaixo vem um roteiro curto para você mesmo revisar. Não substitui o revisor doutrinário, que precisa da IA.',
      },
    ],
  },
  {
    id: '2026-12-13-revisor-documento',
    title: 'Revisor doutrinário também no documento',
    items: [
      {
        title: 'O documento final é conferido',
        text: 'No Assistente bíblico, no Documento, quando a IA redige o texto ("Redigir com a IA" ou "Redigir de novo") ou faz um ajuste que você pediu, o revisor doutrinário confere o texto e a IA aplica as correções antes de mostrar. Embaixo aparece "Revisão doutrinária do documento", com o parecer. "Desfazer" volta o texto anterior.',
      },
    ],
  },
  {
    id: '2026-12-13-revisor-doutrinario',
    title: 'Revisor doutrinário antes da entrega',
    items: [
      {
        title: 'Todo estudo passa pelo revisor',
        text: 'No Assistente bíblico com IA, quando você constrói um Estudo, uma Folha de apoio ou um Resumo, a resposta passa sozinha por um revisor doutrinário antes de aparecer. Ele confere a fidelidade bíblica, a exegese, a coerência com a sua base doutrinária e a aplicação. Se achar algo, a IA corrige e só então entrega. Demora um pouco mais.',
      },
      {
        title: 'O parecer fica à mão',
        text: 'Embaixo do estudo aparece "Revisão doutrinária", com o parecer (Aprovado, Aprovado com ajustes ou Necessitava revisão). Toque para ver o relatório completo: pontos aprovados, correções feitas e aprofundamentos sugeridos. Dúvidas rápidas no "Pedido livre" continuam saindo direto.',
      },
    ],
  },
  {
    id: '2026-12-13-base-primeiro',
    title: 'Ordem de consulta: Bíblia, base doutrinária, depois o resto',
    items: [
      {
        title: 'Sua base logo depois da Bíblia',
        text: 'A IA e o estudo sem IA seguem a sua ordem: 1º a Bíblia, Palavra infalível e inerrante; 2º a sua base doutrinária (Guias Doutrinários); 3º o resto (dicionário, léxico, comentários, conhecimento geral), sempre dentro da linha da Palavra da Fé. No estudo sem IA, a seção "Na sua linha doutrinária" vem logo depois do texto. Quando nenhum guia trata do assunto, a IA recebe a lista dos seus guias para responder no mesmo espírito.',
      },
    ],
  },
  {
    id: '2026-12-13-base-qualquer-arquivo',
    title: 'Base doutrinária: arquivo encontrado no celular',
    items: [
      {
        title: 'O arquivo .json aparece para escolher',
        text: 'Em Guias Doutrinários, ao tocar em "Acrescentar" ou "Importar", o celular agora mostra todos os arquivos, inclusive o .json recebido por aplicativo de conversa, que antes ficava apagado. Se o arquivo escolhido não for uma base doutrinária, o app avisa e não muda nada.',
      },
    ],
  },
  {
    id: '2026-12-12-menu-enxuto',
    title: 'Menu mais enxuto',
    items: [
      {
        title: 'Saíram dois itens',
        text: '"Modo Pregação" e "Minha vida ministerial" não aparecem mais no menu nem nos atalhos da tela inicial, e o botão de pregação saiu do alto da Bíblia. Para pregar uma mensagem com a Bíblia ao lado, abra a mensagem e toque em "Modo Pregação": esse caminho continua igual.',
      },
    ],
  },
  {
    id: '2026-12-12-palavras-simples',
    title: 'IA com palavras simples',
    items: [
      {
        title: 'Sem palavras rebuscadas',
        text: 'A IA agora evita palavras difíceis que só enfeitam, como "nevrálgico", "arquitetônico" e "solidariedade representativa". Se alguma escapar, ela é trocada sozinha por uma palavra comum ("central", "estrutural", "identificação").',
      },
      {
        title: 'Acrescente as suas',
        text: 'Em Configurações › IA › "Palavras que a IA não deve usar", escreva uma por linha. Para escolher a troca, escreva "palavra = troca". Vale para o assistente, os estudos e as mensagens.',
      },
    ],
  },
  {
    id: '2026-12-11-leitura-continua',
    title: 'Leitura contínua na Bíblia',
    items: [
      {
        title: 'É só rolar',
        text: 'Ligue em "Aa" › Leitura contínua. Ao chegar ao fim do capítulo, o seguinte já vem logo abaixo; no começo, o anterior aparece em cima. Passa de um livro para o outro também.',
      },
      {
        title: 'O resto continua igual',
        text: 'O nome do capítulo no alto muda sozinho, deslizar para os lados continua trocando de capítulo, e marcações, favoritos e anotações aparecem em todos. Vem desligada: quem prefere um capítulo por vez não percebe diferença.',
      },
    ],
  },
  {
    id: '2026-12-10-ouvir-mensagem',
    title: 'Ouvir a mensagem em voz alta',
    items: [
      {
        title: 'Ouvir a mensagem toda',
        text: 'Na mensagem em HTML, toque em "Ouvir", na barra de cima, e o aparelho lê a mensagem inteira. Toque em "Parar" para interromper.',
      },
      {
        title: 'Ouvir só um trecho',
        text: 'Selecione um trecho: na barra das cores do marca-texto há agora um alto-falante. Ele lê só o que foi selecionado. Tocar num trecho marcado também mostra o alto-falante.',
      },
      {
        title: 'Com a voz do aparelho',
        text: 'A leitura usa a voz do próprio celular ou computador, em português, e funciona sem internet quando a voz já está instalada.',
      },
    ],
  },
  {
    id: '2026-12-10-marca-texto-html',
    title: 'Marca-texto nas mensagens em HTML',
    items: [
      {
        title: 'Selecione e escolha a cor',
        text: 'Na mensagem em HTML, selecione um trecho com o dedo ou a caneta: aparece uma barra com amarelo, verde, azul e rosa. Toque na cor e o trecho fica marcado.',
      },
      {
        title: 'Trocar a cor ou apagar',
        text: 'Toque num trecho marcado para trocar a cor ou tocar em "Apagar".',
      },
      {
        title: 'As marcas ficam guardadas',
        text: 'Elas voltam quando você abre a mensagem de novo, também no Modo Pregação, e passam para os outros aparelhos da sua conta. O arquivo da mensagem não é alterado. Se o trecho marcado for mudado depois, aquela marca some.',
      },
    ],
  },
  {
    id: '2026-12-09-grafite-sem-filete',
    title: 'Bíblia no Grafite e menta sem a linha ao lado',
    items: [
      {
        title: 'Igual aos outros temas',
        text: 'No tema Grafite e menta, a linha verde ao lado do texto da Bíblia saiu. O nome do livro e o número do capítulo continuam em verde musgo.',
      },
    ],
  },
  {
    id: '2026-12-09-temas-grafite-e-indigo',
    title: 'Dois temas novos: Grafite e menta e Índigo noturno',
    items: [
      {
        title: 'Grafite e menta',
        text: 'Fundo grafite azulado, detalhes em cinza aço e botões em verde menta. Na Bíblia, o texto fica num branco com toque de menta, e o nome do livro e o número do capítulo, em verde musgo. Para usar: Configurações › Aparência e leitura › Tema, ou na Bíblia, em Aa.',
      },
      {
        title: 'Índigo noturno',
        text: 'Fundo índigo, detalhes em lavanda e botões em coral. Fica no mesmo lugar: Configurações › Aparência e leitura › Tema.',
      },
      {
        title: 'Institucional mais legível',
        text: 'O botão "Ler o capítulo" do painel, os rótulos dos cartões e o item escolhido no menu agora aparecem bem.',
      },
    ],
  },
  {
    id: '2026-12-09-temas-sem-repeticao',
    title: 'Menos temas, cada um com cara própria',
    items: [
      {
        title: 'Saíram o Claro e o Noite azul',
        text: 'Eram quase iguais a outros. Quem usava o Claro passa ao Marinho e ouro; quem usava o Noite azul, ao Ministerial. Ficam sete: Sépia, Institucional, Marinho e ouro, Vinho e mel, Ministerial, Preto e Preto e amarelo.',
      },
      {
        title: 'Ministerial todo em azul',
        text: 'O farol, o botão do painel e os destaques agora são azuis, sem o dourado que ele misturava.',
      },
    ],
  },
  {
    id: '2026-12-09-tema-vinho-e-mel',
    title: 'Novo tema: Vinho e mel',
    items: [
      {
        title: 'Cinza seda, vinho bordô e amarelo mel',
        text: 'O conteúdo em cinza seda para ler com calma, o menu e os títulos em vinho bordô e os botões principais em amarelo mel. Para usar: Configurações › Aparência e leitura › Tema › Vinho e mel, ou na Bíblia, em Aa.',
      },
    ],
  },
  {
    id: '2026-12-08-deslizar-capitulo',
    title: 'Troque de capítulo deslizando',
    items: [
      {
        title: 'Com o dedo ou a caneta',
        text: 'Na Bíblia, deslize o texto para a esquerda para ir ao próximo capítulo, e para a direita para voltar ao anterior. Os botões Anterior e Próximo continuam. Se preferir sem o gesto: Aa › Trocar de capítulo deslizando › Desligado.',
      },
    ],
  },
  {
    id: '2026-12-07-biblia-azul-dourado',
    title: 'A Bíblia em azul e dourado',
    items: [
      {
        title: 'O visual do assistente, agora na leitura',
        text: 'É uma opção: na Bíblia, toque em Aa › Estilo do texto bíblico e escolha letras azuis ou pretas com dourado (números, capitular e título em dourado, com um filete dourado ao lado). Vem com a letra das respostas do assistente (Source Sans), mas você pode trocar em Tipo de letra. Para voltar, escolha Cores do tema.',
      },
    ],
  },
  {
    id: '2026-12-07-farol-nos-temas-pretos',
    title: 'O farol nas cores dos temas pretos',
    items: [
      {
        title: 'Sem o tom marrom',
        text: 'Os temas pretos agora são só preto com os detalhes na cor deles: no Preto, o farol do menu e do painel é azul; no Preto e amarelo, é amarelo, e os fundos que puxavam para o marrom ficaram cinza-escuro. Para trocar de tema: Configurações › Aparência e leitura.',
      },
    ],
  },
  {
    id: '2026-12-06-assistente-no-assunto',
    title: 'O assistente fica no assunto que você pediu',
    items: [
      {
        title: 'Sem desvio para outros temas',
        text: 'No Assistente bíblico, o estudo, a folha de apoio e o resumo ficam no assunto pedido. Se você pede um estudo sobre fé, ele trata de fé: temas vizinhos, como justiça ou graça, aparecem só numa menção curta e, sem IA, numa linha no fim ("Assuntos ligados, que pedem um estudo próprio"). Vale para qualquer assunto, também quando ele vem em verbos: em "Ouça, creia e declare", o estudo trata de ouvir a Palavra, crer e declarar, nessa ordem. Quando você informa só uma passagem, sem tema, o estudo segue o versículo como antes.',
      },
    ],
  },
  {
    id: '2026-12-06-farol-na-imagem',
    title: 'Versículo em imagem com o farol e no formato de story',
    items: [
      {
        title: 'O farol em marca d\'água',
        text: 'Ao compartilhar um versículo como imagem (botão de compartilhar no versículo do dia, ou na Bíblia), a imagem traz o farol ao fundo. Escolha a cor dele logo abaixo da prévia: Dourado, Cor do realce, Branco, Prata, Preto ou Sem farol.',
      },
      {
        title: 'Formato Story',
        text: 'Acima da prévia, escolha Quadrado (WhatsApp e feed) ou Story (vertical, ocupa a tela toda no status e no story).',
      },
    ],
  },
  {
    id: '2026-12-05-sincronizacao',
    title: 'Os mesmos dados no tablet, no notebook e no celular',
    items: [
      {
        title: 'Sincronização com a sua conta',
        text: 'Em Configurações › Sincronização, toque em "Criar conta" com o seu e-mail e uma senha. Nos outros aparelhos, toque em "Entrar" com os mesmos dados. Mensagens, estudos, cursos, materiais, anotações, marcações, favoritos, planos e arquivos passam a ser os mesmos em todos.',
      },
      {
        title: 'Só para quem entrar',
        text: 'É opcional: quem não entra numa conta continua com tudo só no próprio aparelho, como sempre. Cada conta vê apenas o que é dela. As Bíblias importadas e as chaves de IA não sobem: ficam em cada aparelho.',
      },
    ],
  },
  {
    id: '2026-12-05-inicio-estruturado',
    title: 'Início mais limpo, Centro de Estudos e tópicos certos no HTML',
    items: [
      {
        title: 'Tela inicial mais estruturada',
        text: 'O versículo do dia vem em destaque, com o farol sobre o mar. Logo abaixo, três cartões: Continue lendo, Plano de leitura e Próxima pregação. Depois, a grade com todos os ícones e, no fim, os Recentes.',
      },
      {
        title: 'Transformar em HTML acerta os tópicos e os assuntos',
        text: 'Ao transformar um PDF ou Word em HTML, o app agora lê os títulos também pela letra: o título maior vira tópico (com a etiqueta, como "TÓPICO 2"), e o subtítulo em negrito ou um nível abaixo vira assunto dentro dele, no menu ☰. O nome do documento vira o título da mensagem, e a introdução, a abertura.',
      },
      {
        title: 'Estudos agora é Centro de Estudos',
        text: 'A aba mudou de nome no menu; o que estava lá continua no mesmo lugar.',
      },
    ],
  },
  {
    id: '2026-12-05-farol-dourado',
    title: 'O farol de sempre, em dourado — e um painel mais leve',
    items: [
      {
        title: 'O farol voltou',
        text: 'O ícone do aplicativo, o menu e a tela inicial voltaram a ter o farol de sempre — o mesmo desenho, agora em dourado sobre azul-grafite.',
      },
      {
        title: 'Letras menores e na fonte do aplicativo',
        text: 'A tela inicial e o nome no menu voltaram para a mesma fonte do resto do app, em tamanho mais harmonioso. Saiu o bloco "O que vamos fazer hoje?". No tema Preto, o botão "Ler o capítulo" voltou a aparecer.',
      },
    ],
  },
  {
    id: '2026-12-05-identidade',
    title: 'Novo brasão, novo menu e um painel vivo',
    items: [
      {
        title: 'O brasão do Farol',
        text: 'Escudo com o farol sobre a Bíblia aberta, em azul-grafite e dourado — no ícone do aplicativo, no menu e na tela inicial.',
      },
      {
        title: 'Menu pelo caminho do pregador',
        text: 'Ler, Preparar, Ensinar e Pregar, com a busca e "Continuar lendo" no alto e o seu cartão (tema e configurações) embaixo. No celular, o botão dourado + cria mensagem, estudo, pergunta ou anotação.',
      },
      {
        title: 'Painel na tela inicial',
        text: 'Versículo do dia em destaque (leve para uma mensagem com um toque), onde você parou com o plano, os números do seu ministério, os recentes, a semana de leitura e a próxima pregação.',
      },
      {
        title: 'Saíram os temas Esmeralda e Azul safira',
        text: 'Quem usava um deles passou para o Marinho e ouro. Os demais temas continuam.',
      },
    ],
  },
  {
    id: '2026-12-03-busca-levar',
    title: 'Da Busca para a mensagem',
    items: [
      {
        title: 'Copiar, enviar e levar versículos',
        text: 'Na Busca, toque num resultado: o versículo já vem marcado, e você pode tocar em outros do capítulo para juntar. Depois: Copiar, Enviar (WhatsApp, e-mail…) ou "Levar para mensagem ou estudo" — uma mensagem nova no Gerador, um estudo novo em Estudos, ou acrescentar a um que você já tem.',
      },
    ],
  },
  {
    id: '2026-12-02-html-escuro',
    title: 'HTML no escuro: preto e dourado',
    items: [
      {
        title: 'Preto e dourado (escuro)',
        text: 'Ao gerar o HTML (do PDF, do assistente ou da análise da Bíblia), escolha "Preto e dourado (escuro)". Na Aula — folha de apostila, o botão ◐ troca entre claro e escuro a qualquer momento (no celular, fica no menu ☰). Impresso e PDF saem sempre claros.',
      },
    ],
  },
  {
    id: '2026-12-02-ia-direta',
    title: 'IA mais direta',
    items: [
      {
        title: 'Respostas objetivas e profundas',
        text: 'O assistente e as análises da Bíblia agora respondem de forma prática e direta: sem introdução genérica nem palavreado, cada parágrafo com conteúdo e a referência que o sustenta. Na exegese, cada parte traz só o essencial, e a parte que não se aplica ao texto é pulada.',
      },
    ],
  },
  {
    id: '2026-12-01-levar-analise',
    title: 'A análise da IA vai para Estudos',
    items: [
      {
        title: 'Levar este estudo',
        text: 'Na Bíblia, depois da análise da IA (como a exegese do capítulo), o quadro "Levar este estudo" manda para Estudos em HTML — na Aula, folha de apostila, por tópicos ou A4, nas cores que escolher — ou baixa em PDF.',
      },
      {
        title: 'Análise mais legível',
        text: 'Negritos, itálicos, listas e títulos da análise agora aparecem formatados, sem os asteriscos.',
      },
    ],
  },
  {
    id: '2026-11-30-aula-folha',
    title: 'Novo formato: Aula — folha de apostila',
    items: [
      {
        title: 'A folha de apostila com tópicos e cronômetro',
        text: 'Ao gerar o HTML (no assistente ou no botão "HTML" do arquivo, no Gerador, Cursos, Estudos, Rhema e Escola), escolha "Aula — folha de apostila": a folha em letra de livro, com a hora atual, o cronômetro 40, 45 e 50 já na sua meta, os tópicos no menu, marcar onde parou e A−/A+.',
      },
      {
        title: 'Cor Vinho e creme',
        text: 'Mais uma opção de cores, ao lado de Azul e dourado e Vermelho e preto.',
      },
    ],
  },
  {
    id: '2026-11-30-fonte-pontos',
    title: 'Tamanho da letra em números',
    items: [
      {
        title: 'Como no Word: 10, 11, 12…',
        text: 'Em "Aa" e em Configurações › Aparência e leitura, o tamanho da letra da Bíblia vai de 10 a 24, como no Word. O padrão é 13; quem já tinha ajustado continua com a mesma letra.',
      },
    ],
  },
  {
    id: '2026-11-30-preto-amarelo',
    title: 'Temas escuros em preto',
    items: [
      {
        title: 'Fundo preto no Preto e no Preto e amarelo',
        text: 'Os dois temas escuros agora têm fundo preto. O item selecionado do menu e os quadradinhos dos ícones ficaram em grafite, sem o tom azulado nem o marrom: no Preto os ícones são azuis, no Preto e amarelo, amarelos.',
      },
    ],
  },
  {
    id: '2026-11-30-pdf-em-html',
    title: 'PDF vira HTML, e duas cores',
    items: [
      {
        title: 'Transformar PDF ou Word em HTML',
        text: 'Abra a mensagem ou a apostila (Gerador, Estudos, Cursos…) e toque em "HTML", na barra do arquivo. Os títulos viram tópicos e o HTML entra como um item novo na mesma aba, sem apagar o original.',
      },
      {
        title: 'Azul e dourado ou Vermelho e preto',
        text: 'Ao gerar o HTML (no assistente ou a partir de um arquivo), escolha as cores. O PDF feito depois sai nas mesmas cores.',
      },
      {
        title: 'Título e tópicos acompanham a letra',
        text: 'Na mensagem em HTML, A− e A+ mudam o texto, o título e os tópicos juntos. E o cronômetro já abre com a meta do Modo Pregação, como 45 ou 50 minutos.',
      },
      {
        title: 'Só a mensagem na tela',
        text: 'Nas mensagens em HTML (e em tudo o que está em Estudos com arquivo), a tela mostra só o documento: Tema, Categoria, seções, versículos e etiquetas saem de baixo. Se você já tinha escrito algo neles, continuam à vista.',
      },
      {
        title: 'O "Tamanho geral da tela" saiu',
        text: 'O site voltou ao tamanho de antes.',
      },
    ],
  },
  {
    id: '2026-11-29-html-assistente',
    title: 'Estudo do assistente em HTML e letra nova nos arquivos',
    items: [
      {
        title: 'Gerar em HTML',
        text: 'No documento do assistente, no fim: escolha "Mensagem por tópicos" ou "Apostila em página A4" e toque em "Gerar e abrir". Vai para Estudos (ou para a aba que você escolher) e abre no Modo Pregação e no Modo Aula, com os versículos da sua Bíblia.',
      },
      {
        title: 'Marca-texto Creme na Bíblia',
        text: 'Toque no versículo e escolha a bolinha Creme: o mesmo creme das mensagens em HTML. Nos temas escuros ele fica mais suave, para a letra continuar legível.',
      },
      {
        title: 'Source Sans em tudo o que você baixa ou imprime',
        text: 'Os PDF de todos os modelos saem agora com a mesma letra da tela do app, a Source Sans. No Word, a mais parecida: Calibri.',
      },
    ],
  },
  {
    id: '2026-11-26-estudos',
    title: 'Nova aba Estudos',
    items: [
      {
        title: 'Material de apoio para estudar e pregar',
        text: 'No menu, acima de Cursos: Estudos guarda apostilas, estudos e mensagens prontas em PDF, Word ou HTML. Toque em Importar, ou em Novo para escrever. Abre com a Bíblia ao lado no Modo Aula.',
      },
    ],
  },
  {
    id: '2026-11-26-groq-modelos',
    title: 'Groq corrigida',
    items: [
      {
        title: 'Modelos da Groq em dia',
        text: 'Ao tocar em "Testar" no cartão Groq, o app pergunta à própria Groq quais modelos estão no ar e escolhe um que funciona. Acabou o "Modelo não encontrado".',
      },
    ],
  },
  {
    id: '2026-11-26-groq',
    title: 'Groq como opção de IA',
    items: [
      {
        title: 'Mais uma IA com plano gratuito',
        text: 'Em Configurações › IA — chaves de API há agora o cartão Groq. Crie a chave em console.groq.com, cole, toque em "Testar" e depois em "Usar esta". É muito rápida; em português o Gemini ainda escreve melhor.',
      },
    ],
  },
  {
    id: '2026-11-24-guia-html',
    title: 'Passo a passo da mensagem em HTML',
    items: [
      {
        title: 'Guia com as telas do app',
        text: 'Na Ajuda, "Mensagem em HTML — passo a passo (PDF)" mostra como importar, andar pelos tópicos e assuntos, mudar o tamanho da letra da mensagem e da Bíblia, e pregar só com a mensagem ou com a Bíblia ao lado.',
      },
    ],
  },
  {
    id: '2026-11-25-temas',
    title: 'Dois temas novos e mensagens em HTML',
    items: [
      {
        title: 'Mensagens em HTML',
        text: 'Gerador, Rhema, Cursos e Escola de Ministros aceitam a mensagem em HTML (por tópicos ou página A4). Ela funciona dentro do app, também no Modo Aula: menu, tópicos, marcar onde parou. Na barra do arquivo, "PDF" gera o arquivo para imprimir ou enviar.',
      },
      {
        title: 'Marinho e ouro e Preto e amarelo',
        text: 'Em "Aa" ou em Configurações › Aparência e leitura. Saíram o Escuro, o Azul e branco e o Verde e branco; quem usava um deles passou para o mais parecido (Preto, Azul safira e Esmeralda).',
      },
    ],
  },
  {
    id: '2026-11-24-leitor',
    title: 'Leitura melhor de livros e apostilas',
    items: [
      {
        title: 'O assistente segue a sua base doutrinária',
        text: 'Agora a sua base entra também nos pedidos por tema, sem versículo ("Estude a unção", "a autoridade do crente"), e em todas as passagens do pedido. Sem IA aparece "Na sua linha doutrinária"; com IA, ela orienta a interpretação.',
      },
      {
        title: 'A base doutrinária soma, não substitui',
        text: 'Em Guias Doutrinários, "Acrescentar" junta os guias de um arquivo novo aos que você já tem; um guia repetido é atualizado. Para tirar um só, abra o guia e toque em "Remover este guia".',
      },
      {
        title: 'Word antigo (.doc)',
        text: 'No assistente, "Importar PDF ou Word" agora aceita também o .doc, o formato antigo do Word em que circulam muitos e-books.',
      },
      {
        title: 'Livros mais bem divididos e mais versículos reconhecidos',
        text: 'Os cabeçalhos repetidos das páginas saem, os capítulos são achados mesmo com o título quebrado, e referências como "Romanos 5. 17", "I Coríntios" e "SI 23" (livro escaneado) passam a ser reconhecidas.',
      },
    ],
  },
  {
    id: '2026-11-22-novidades',
    title: 'Tela de Novidades',
    items: [
      {
        title: 'Novidades depois de cada atualização',
        text: 'Esta tela aparece uma vez sempre que o aplicativo for atualizado, com o que mudou. Para ver de novo: Configurações › Sobre › Novidades.',
      },
    ],
  },
  {
    id: '2026-11-22',
    title: 'Salmos, Estudo guiado e atualização segura',
    items: [
      {
        title: 'Títulos dos Salmos',
        text: 'O título ("Salmo de Davi, quando fugia de Absalão…") aparece acima do salmo, em itálico, separado do versículo 1. Vale também para as Bíblias que você importou.',
      },
      {
        title: 'Aprofundar no assistente',
        text: 'Toque no versículo › Análise: as análises continuam no alto, e no rodapé "Aprofundar no assistente" abre o assistente com a passagem e o pedido preenchidos. Sem chave de IA, as opções continuam à vista e as análises salvas abrem.',
      },
      {
        title: 'Aviso de Atenção antes de atualizar (aplicativo Android)',
        text: 'Quando sair versão nova, o app avisa no alto. Ao tocar em Atualizar, a tela de Atenção lembra o backup e pede para instalar por cima, sem desinstalar.',
      },
      {
        title: 'Guia "Como atualizar sem perder nada"',
        text: 'Em PDF, na Ajuda, para guardar ou enviar.',
      },
      {
        title: 'Ajuda em dia',
        text: 'A Ajuda explica tudo isso, e o Manual completo agora acompanha a Ajuda.',
      },
    ],
  },
  {
    id: '2026-11-21',
    title: 'Tema Preto e Escola de Ministros',
    reducedTitle: 'Tema Preto e backup por item',
    items: [
      {
        title: 'Tema Preto',
        text: 'Para ler à noite: quase preto, com as letras e os botões em relevo leve. Em "Aa" ou em Configurações › Aparência e leitura.',
      },
      {
        title: 'Escola de Ministros',
        text: 'Uma aba igual ao Rhema, com as apostilas da Escola guardadas à parte e o Modo Aula.',
        full: true,
      },
      {
        title: 'Backup escolhido item por item',
        text: 'Em Configurações › Backup e privacidade › "O que levar na cópia". Backups grandes não fecham mais o aplicativo.',
      },
      {
        title: 'Manual do iPhone e do iPad',
        text: 'Passo a passo em PDF, com QR Code, na Ajuda.',
      },
    ],
  },
];

const SEEN_KEY = 'hub-bible:novidades:visto';
/** As configurações já gravadas indicam alguém que usava o app antes desta versão. */
const SETTINGS_KEY = 'hub-bible:appearance';

function visible(entry: WhatsNewEntry): WhatsNewEntry {
  if (entry.special && !SPECIAL_EDITION) return { ...entry, items: [] };
  if (getLang() === 'en') {
    if (!entry.en) return { ...entry, items: [] };
    entry = { ...entry, title: entry.en.title, reducedTitle: undefined, items: entry.en.items };
  }
  if (HAS_RHEMA) return entry;
  return { ...entry, title: entry.reducedTitle ?? entry.title, items: entry.items.filter((i) => !i.full) };
}

/** Todas as novidades, da mais nova para a mais antiga (para a página). */
export function allWhatsNew(): WhatsNewEntry[] {
  return ENTRIES.map(visible).filter((e) => e.items.length > 0);
}

/**
 * O que mostrar ao abrir: as entradas ainda não vistas. Quem nunca viu
 * nenhuma recebe só as duas mais recentes; quem acabou de instalar não recebe
 * nada (para quem chega agora, tudo é novo — a Ajuda é o lugar dele).
 */
export function unseenWhatsNew(): WhatsNewEntry[] {
  try {
    const seen = localStorage.getItem(SEEN_KEY);
    // a posição vem da lista inteira: a entrada vista pode estar escondida
    // (sem versão em inglês, ou só da edição completa)
    const shown = (list: WhatsNewEntry[]) => list.map(visible).filter((e) => e.items.length > 0);
    const entries = shown(ENTRIES);
    if (!seen) {
      if (!localStorage.getItem(SETTINGS_KEY)) {
        markWhatsNewSeen();
        return [];
      }
      return entries.slice(0, 2);
    }
    const index = ENTRIES.findIndex((e) => e.id === seen);
    return index === -1 ? entries.slice(0, 2) : shown(ENTRIES.slice(0, index));
  } catch {
    return [];
  }
}

export function markWhatsNewSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, ENTRIES[0].id);
  } catch {
    /* armazenamento indisponível: a tela volta na próxima abertura, sem prejuízo */
  }
}
