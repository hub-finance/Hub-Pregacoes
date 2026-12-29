import { useState } from 'react';
import { HAS_RHEMA } from '../../core/edition';
import { getLang } from '../../core/i18n';

/**
 * Apresentação do assistente (pedido do dono): o que ele faz, o que entrega,
 * como trabalha e o revisor doutrinário. Abre sozinha na primeira visita e
 * depois fica fechada, a um toque. O texto descreve o que o código faz de
 * fato — se o fluxo mudar, mude aqui também.
 */

const SEEN_KEY = 'hub-bible:assistant-intro-seen';

interface Content {
  title: string;
  sub: string;
  what: string;
  deliversTitle: string;
  delivers: string[];
  processTitle: string;
  process: string[];
  reviewerTitle: string;
  reviewer: string;
  reviewerChecks: string[];
  withoutAiTitle: string;
  withoutAi: string;
  limitsTitle: string;
  limits: string[];
}

const PT: Content = {
  title: 'Conheça o assistente',
  sub: 'o que ele faz, o que entrega e como trabalha',
  what:
    'O assistente é um pesquisador bíblico ao seu lado: exegeta, hermeneuta e teólogo bíblico, na linha da Palavra da Fé. Ele estuda o texto com você e prepara o material. A inspiração e a pregação são suas.',
  deliversTitle: 'O que ele entrega',
  delivers: [
    'Pergunta livre — tire uma dúvida, estude uma palavra, um versículo ou um tema.',
    'Estudo sistemático — texto, contexto, original, doutrina e Cristo e a Nova Aliança. Na profundidade Profunda, o estudo aprofundado em 14 partes, o único com aplicação.',
    'Folha de apoio — para acompanhar a aula: texto-base, ideia central, pontos com versículos e espaço para anotar.',
    'Resumo — o essencial em poucos pontos, com os textos-chave.',
    'Documento pronto — monte o documento a partir da conversa e leve em Word, PDF ou HTML — em HTML ele vai para o Centro de Estudos ou para Sermões e abre no Modo Aula.',
  ],
  processTitle: 'Como ele trabalha',
  process: [
    'Você faz o pedido e, se quiser, anexa materiais em PDF ou Word.',
    HAS_RHEMA
      ? 'Ele consulta as fontes na sua ordem: 1º a Bíblia, com o hebraico, o aramaico e o grego; 2º as apostilas; 3º a sua base doutrinária (os livros); 4º as ferramentas — léxico, dicionário, comentários.'
      : 'Ele consulta as fontes na sua ordem: 1º a Bíblia, com o hebraico, o aramaico e o grego; 2º a sua base doutrinária (os livros); 3º as ferramentas — léxico, dicionário, comentários.',
    'Escreve pela regra-mestra: separa o que o texto diz, o que significa e o que se conclui; nenhum versículo isolado; Cristo e a Nova Aliança em toda exegese.',
    'Nos estudos, folhas e resumos, o revisor doutrinário confere tudo antes de entregar, e as correções são aplicadas.',
    'Os versículos citados são conferidos na sua Bíblia. O texto bíblico vem sempre do aparelho, nunca da IA.',
    'Você revisa, edita e decide. O documento é seu.',
  ],
  reviewerTitle: 'O revisor doutrinário',
  reviewer: 'Uma segunda leitura, feita antes de o estudo chegar a você. Ele confere:',
  reviewerChecks: [
    'fidelidade bíblica — cada afirmação com base nas Escrituras e os versículos no contexto;',
    'exegese — o sentido do texto e os termos hebraicos e gregos corretos;',
    'coerência doutrinária — na linha da Palavra da Fé e da sua base;',
    ...(HAS_RHEMA ? ['as apostilas — se o estudo está coerente com elas;'] : []),
    'profundidade — o que ficou de fora, as ligações entre Antigo e Novo Testamento;',
    'salvação e perseverança na sua linha — a eleição em Cristo, a segurança de quem permanece nele, sem "uma vez salvo, salvo para sempre";',
    'erros de interpretação, um por um — eisegese, versículo solto, alegoria indevida, anacronismo, confusão entre as alianças;',
    'aplicação fora do lugar e pregação escrita pela IA — ele manda tirar;',
    'o foco — se o estudo trata do que você pediu.',
  ],
  withoutAiTitle: 'Sem IA',
  withoutAi: HAS_RHEMA
    ? 'Sem chave de IA, o aparelho monta o estudo sozinho com a Bíblia, as apostilas e a sua base: textos-chave, contexto, a ficha do livro e os pontos da sua linha doutrinária.'
    : 'Sem chave de IA, o aparelho monta o estudo sozinho com a Bíblia e a sua base: textos-chave, contexto, a ficha do livro e os pontos da sua linha doutrinária.',
  limitsTitle: 'O que ele não faz',
  limits: [
    'Não escreve a sua pregação.',
    'Não traduz a Bíblia nem apresenta comentário como Escritura.',
    'Não inventa versículos: referência que não existe na sua Bíblia fica de fora.',
  ],
};

const EN: Content = {
  title: 'Meet the assistant',
  sub: 'what it does, what it delivers and how it works',
  what:
    'The assistant is a Bible researcher at your side: exegete, interpreter and biblical theologian, in the Word of Faith line. It studies the text with you and prepares the material. The inspiration and the preaching are yours.',
  deliversTitle: 'What it delivers',
  delivers: [
    'Open question — clear up a doubt, study a word, a verse or a theme.',
    'Systematic study — text, context, original, doctrine and Christ and the New Covenant. With In-depth depth, the 14-part in-depth study, the only one with application.',
    'Support sheet — to follow the class: main text, central idea, points with verses and room for notes.',
    'Summary — the essentials in a few points, with the key texts.',
    'Finished document — build it from the conversation and take it as Word, PDF or HTML — as HTML it goes to the Study Center or Sermons and opens in Class Mode.',
  ],
  processTitle: 'How it works',
  process: [
    'You make the request and, if you like, attach materials in PDF or Word.',
    HAS_RHEMA
      ? 'It consults the sources in your order: 1st the Bible, with the Hebrew, Aramaic and Greek; 2nd the handouts; 3rd your doctrinal base (the books); 4th the tools — lexicon, dictionary, commentaries.'
      : 'It consults the sources in your order: 1st the Bible, with the Hebrew, Aramaic and Greek; 2nd your doctrinal base (the books); 3rd the tools — lexicon, dictionary, commentaries.',
    'It writes by the master rule: it keeps apart what the text says, what it means and what we conclude; no verse in isolation; Christ and the New Covenant in every exegesis.',
    'For studies, sheets and summaries, the doctrinal reviewer checks everything before delivery, and the corrections are applied.',
    'Cited verses are checked against your Bible. Bible text always comes from the device, never from AI.',
    'You review, edit and decide. The document is yours.',
  ],
  reviewerTitle: 'The doctrinal reviewer',
  reviewer: 'A second reading, done before the study reaches you. It checks:',
  reviewerChecks: [
    'biblical faithfulness — every claim grounded in Scripture and verses in context;',
    'exegesis — the meaning of the text and correct Hebrew and Greek terms;',
    'doctrinal coherence — in the Word of Faith line and your base;',
    ...(HAS_RHEMA ? ['the handouts — whether the study agrees with them;'] : []),
    'depth — what was left out, links between Old and New Testament;',
    'salvation and perseverance in your line — election in Christ, the security of those who remain in him, without "once saved, always saved";',
    'interpretation errors, one by one — eisegesis, proof-texting, undue allegory, anachronism, confusing the covenants;',
    'misplaced application and sermons written by AI — it has them removed;',
    'focus — whether the study deals with what you asked.',
  ],
  withoutAiTitle: 'Without AI',
  withoutAi: HAS_RHEMA
    ? 'Without an AI key, the device builds the study on its own with the Bible, the handouts and your base: key texts, context, the book card and the points of your doctrinal line.'
    : 'Without an AI key, the device builds the study on its own with the Bible and your base: key texts, context, the book card and the points of your doctrinal line.',
  limitsTitle: 'What it does not do',
  limits: [
    'It does not write your sermon.',
    'It does not translate the Bible or present commentary as Scripture.',
    'It does not invent verses: a reference that does not exist in your Bible is left out.',
  ],
};

export function AssistantIntro() {
  const c = getLang() === 'en' ? EN : PT;
  const [open, setOpen] = useState(() => {
    try { return !localStorage.getItem(SEEN_KEY); } catch { return false; }
  });
  const onToggle = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    const isOpen = e.currentTarget.open;
    setOpen(isOpen);
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* sem armazenamento: abre de novo na próxima */ }
  };
  return (
    <details className="card base-line assistant-intro" open={open} onToggle={onToggle}>
      <summary>
        <strong>{c.title}</strong>
        <span className="small dim"> — {c.sub}</span>
      </summary>
      <div className="stack" style={{ gap: 'var(--sp-2)', marginTop: 'var(--sp-2)' }}>
        <p style={{ margin: 0 }}>{c.what}</p>

        <h3 className="assistant-intro-h">{c.deliversTitle}</h3>
        <ul className="assistant-intro-list">
          {c.delivers.map((d) => <li key={d}>{d}</li>)}
        </ul>

        <h3 className="assistant-intro-h">{c.processTitle}</h3>
        <ol className="assistant-intro-list">
          {c.process.map((d) => <li key={d}>{d}</li>)}
        </ol>

        <h3 className="assistant-intro-h">{c.reviewerTitle}</h3>
        <p style={{ margin: 0 }}>{c.reviewer}</p>
        <ul className="assistant-intro-list">
          {c.reviewerChecks.map((d) => <li key={d}>{d}</li>)}
        </ul>

        <h3 className="assistant-intro-h">{c.withoutAiTitle}</h3>
        <p style={{ margin: 0 }}>{c.withoutAi}</p>

        <h3 className="assistant-intro-h">{c.limitsTitle}</h3>
        <ul className="assistant-intro-list">
          {c.limits.map((d) => <li key={d}>{d}</li>)}
        </ul>
      </div>
    </details>
  );
}
