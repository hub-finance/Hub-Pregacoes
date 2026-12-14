import Dexie, { type Table } from 'dexie';
import type { AssistantConversation } from '../data/assistant';
import type {
  AiAnalysis,
  Attachment,
  BackupSnapshot,
  CachedBook,
  CommentaryEntry,
  CommentaryInfo,
  DictionaryEntry,
  DictionaryInfo,
  Devotional,
  DocMark,
  ExportDoc,
  ExportFile,
  ExportVersion,
  Favorite,
  Highlight,
  KeyValue,
  LibraryDoc,
  Note,
  ReadingEvent,
  ReadingPlan,
  Sermon,
  Study,
  UserProfile,
} from './types';

/**
 * Banco local (IndexedDB via Dexie).
 *
 * Regras de schema:
 *  - toda tabela do usuário tem `userId` indexado (preparo p/ multiusuário);
 *  - `updatedAt` indexado permite sincronização incremental futura;
 *  - o texto bíblico fica em tabela separada (`books`) e pode ser limpo sem
 *    afetar dados pessoais.
 */
export class HubBibleDB extends Dexie {
  settings!: Table<KeyValue, string>;
  users!: Table<UserProfile, string>;
  favorites!: Table<Favorite, string>;
  highlights!: Table<Highlight, string>;
  notes!: Table<Note, string>;
  sermons!: Table<Sermon, string>;
  studies!: Table<Study, string>;
  devotionals!: Table<Devotional, string>;
  libraryDocs!: Table<LibraryDoc, string>;
  plans!: Table<ReadingPlan, string>;
  readingEvents!: Table<ReadingEvent, string>;
  books!: Table<CachedBook, string>;
  attachments!: Table<Attachment, string>;
  backups!: Table<BackupSnapshot, string>;
  dictionaries!: Table<DictionaryInfo, string>;
  dictionaryEntries!: Table<DictionaryEntry, string>;
  commentaries!: Table<CommentaryInfo, string>;
  commentaryEntries!: Table<CommentaryEntry, string>;
  aiAnalyses!: Table<AiAnalysis, string>;
  exportDocs!: Table<ExportDoc, string>;
  exportVersions!: Table<ExportVersion, string>;
  exportFiles!: Table<ExportFile, string>;
  docMarks!: Table<DocMark, string>;
  assistantConversations!: Table<AssistantConversation, string>;

  constructor() {
    super('hub-bible');
    this.version(1).stores({
      settings: 'key',
      users: 'id',
      favorites: 'id, userId, category, createdAt, updatedAt, reference, [userId+category]',
      highlights: 'id, userId, chapterKey, category, updatedAt, [chapterKey+verse]',
      notes: 'id, userId, targetType, parentId, reference, updatedAt, createdAt',
      sermons: 'id, userId, category, date, updatedAt, createdAt, title',
      studies: 'id, userId, category, updatedAt, createdAt, title',
      devotionals: 'id, userId, category, date, updatedAt, createdAt, title',
      libraryDocs: 'id, userId, category, updatedAt, createdAt, title',
      plans: 'id, userId, templateId, updatedAt, archived',
      readingEvents: 'id, userId, day, at, [userId+day]',
      books: 'key, translation, savedAt',
    });

    // v2 — arquivos importados (sermões em PDF/Word). Acrescenta uma tabela
    // nova; nenhuma tabela existente muda, então não há migração de dados.
    this.version(2).stores({
      attachments: 'id, userId, docId, createdAt',
    });

    // v3 — cópias de segurança guardadas no próprio aparelho. Também só
    // acrescenta tabela: nada do que já existe é tocado.
    this.version(3).stores({
      backups: 'id, at',
    });

    // v4 — dicionários importados (léxico de Strong e afins). `topicKey` é o
    // verbete normalizado: é por ele que a consulta acha "H430" venha o
    // arquivo com "H0430", "0430" ou "H430".
    this.version(4).stores({
      dictionaries: 'id, name, createdAt',
      dictionaryEntries: 'id, dictionaryId, topicKey, [dictionaryId+topicKey]',
    });

    // v5 — comentários bíblicos importados (Bíblia de Estudo, Genebra, NVT…).
    // `chapterKey` é `${commentaryId}:${book}:${chapter}` — busca rápida dos
    // comentários que aparecem num capítulo aberto.
    this.version(5).stores({
      commentaries: 'id, name, createdAt',
      commentaryEntries: 'id, commentaryId, chapterKey, [commentaryId+chapterKey]',
    });

    // v6 — análises de IA salvas automaticamente. `lookupKey` é
    // `${task}:${reference}:${translation}` — recarrega o resultado quando
    // o usuário reabre a mesma análise sem gastar API.
    this.version(6).stores({
      aiAnalyses: 'id, userId, task, reference, lookupKey, updatedAt, createdAt',
    });

    // v7 — Gerar e Exportar Arquivos: o documento em revisão, as versões
    // aprovadas e os arquivos gerados (Word, PDF, Markdown). Só acrescenta
    // tabelas; nada do que já existe é tocado.
    this.version(7).stores({
      exportDocs: 'id, userId, category, status, updatedAt, createdAt, title',
      exportVersions: 'id, docId, [docId+version], createdAt',
      exportFiles: 'id, docId, versionId, format, createdAt',
    });

    // v8 — marca-texto das mensagens em HTML. A marca guarda o trecho e um
    // pouco do texto em volta, não a posição: o arquivo da mensagem continua
    // intacto, e a marca volta mesmo que a página seja desenhada de novo.
    this.version(8).stores({
      docMarks: 'id, attachmentId, updatedAt',
    });

    // v9 — conversas do assistente numa tabela própria. Ficavam numa chave de
    // `settings`, com teto de 40: a cada conversa nova a mais antiga sumia, e
    // o pregador perdia estudos. Agora não há teto; a migração leva as que
    // estavam na chave para a tabela e apaga a chave.
    this.version(9)
      .stores({ assistantConversations: 'id, updatedAt' })
      .upgrade(async (tx) => {
        const row = await tx.table('settings').get('assistant:conversations');
        const list = Array.isArray(row?.value) ? row.value : [];
        if (list.length) await tx.table('assistantConversations').bulkPut(list);
        await tx.table('settings').delete('assistant:conversations');
      });
  }
}

export const db = new HubBibleDB();

/** Identificador curto e ordenável no tempo. */
export function uid(prefix = ''): string {
  const rnd =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}${Date.now().toString(36)}${rnd}`;
}

export const now = () => Date.now();

/** Data local no formato yyyy-mm-dd (sem deslocamento de fuso). */
export function today(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Remove todos os dados pessoais (mantém o texto bíblico em cache). */
export async function clearUserData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.favorites,
      db.highlights,
      db.notes,
      db.sermons,
      db.studies,
      db.devotionals,
      db.libraryDocs,
      db.plans,
      db.readingEvents,
      db.attachments,
      db.aiAnalyses,
      db.exportDocs,
      db.exportVersions,
      db.exportFiles,
    ],
    async () => {
      await Promise.all([
        db.favorites.clear(),
        db.highlights.clear(),
        db.notes.clear(),
        db.sermons.clear(),
        db.studies.clear(),
        db.devotionals.clear(),
        db.libraryDocs.clear(),
        db.plans.clear(),
        db.readingEvents.clear(),
        db.attachments.clear(),
        db.aiAnalyses.clear(),
        db.exportDocs.clear(),
        db.exportVersions.clear(),
        db.exportFiles.clear(),
      ]);
    },
  );
}

/** Remove o texto bíblico baixado (libera espaço). */
export async function clearScriptureCache(translation?: string): Promise<void> {
  if (translation) await db.books.where('translation').equals(translation).delete();
  else await db.books.clear();
}

/**
 * Corrige versículos onde a remoção de tags `<pb/>` / `<br/>` do MyBible colou
 * palavras ("DaviContende" → "Davi Contende"). Roda uma única vez; o flag
 * `repair:joined-words` evita repetição.
 */
const JOINED = /([a-záàâãéèêíìîóòôõúùûç,.;:!?])([A-ZÁÀÂÃÉÈÊÍÌÎÓÒÔÕÚÙÛ])/g;

export async function repairJoinedWords(): Promise<void> {
  const done = await db.settings.get('repair:joined-words');
  if (done) return;

  const allBooks = await db.books.toArray();
  let fixed = 0;

  for (const record of allBooks) {
    let changed = false;
    for (const chapter of record.chapters) {
      for (let v = 0; v < chapter.length; v++) {
        const original = chapter[v];
        if (!original) continue;
        const repaired = original.replace(JOINED, '$1 $2');
        if (repaired !== original) {
          chapter[v] = repaired;
          changed = true;
          fixed++;
        }
      }
    }
    if (changed) await db.books.put(record);
  }

  await db.settings.put({ key: 'repair:joined-words', value: fixed });
}
