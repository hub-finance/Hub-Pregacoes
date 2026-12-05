/**
 * Os números e os recentes do painel da tela inicial (pedido do dono: um
 * painel mais vivo). Tudo lido do aparelho; nada sai dele.
 */
import { db } from '../db/db';
import { studyRoute } from './documents';
import { HAS_RHEMA } from '../edition';

export interface DashboardCounts {
  sermons: number;
  studies: number;
  notes: number;
}

export interface RecentItem {
  id: string;
  kind: 'Mensagem' | 'Estudo' | 'Rhema' | 'Escola' | 'Curso';
  icon: 'sermon' | 'folder' | 'study' | 'school' | 'library';
  title: string;
  path: string;
  updatedAt: number;
}

export async function dashboardCounts(): Promise<DashboardCounts> {
  const [sermons, studies, notes, highlights] = await Promise.all([
    db.sermons.count(),
    db.studies.count(),
    db.notes.count(),
    db.highlights.count(),
  ]);
  return { sermons, studies, notes: notes + highlights };
}

/** As últimas mensagens, estudos e cursos mexidos, do mais recente. */
export async function recentItems(limit = 5): Promise<RecentItem[]> {
  const [sermons, studies, courses] = await Promise.all([
    db.sermons.orderBy('updatedAt').reverse().limit(limit).toArray().catch(() => db.sermons.toArray()),
    db.studies.toArray(),
    db.devotionals.toArray(),
  ]);
  const items: RecentItem[] = [
    ...sermons.map((s) => ({ id: s.id, kind: 'Mensagem' as const, icon: 'sermon' as const, title: s.title || 'Mensagem sem título', path: `/sermoes/${s.id}`, updatedAt: s.updatedAt })),
    ...studies
      // na edição 2.0, Rhema e Escola não aparecem
      .filter((s) => HAS_RHEMA || s.shelf === 'estudos')
      .map((s) => {
        const kind = s.shelf === 'estudos' ? 'Estudo' : s.shelf === 'escola' ? 'Escola' : 'Rhema';
        return {
          id: s.id,
          kind,
          icon: (kind === 'Estudo' ? 'folder' : kind === 'Escola' ? 'school' : 'study') as RecentItem['icon'],
          title: s.title || 'Estudo sem título',
          path: `${studyRoute(s)}/${s.id}`,
          updatedAt: s.updatedAt,
        } as RecentItem;
      }),
    ...courses.map((c) => ({ id: c.id, kind: 'Curso' as const, icon: 'library' as const, title: c.title || 'Curso sem título', path: `/cursos/${c.id}`, updatedAt: c.updatedAt })),
  ];
  return items.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit);
}

/** A mensagem mexida por último: a "próxima pregação" do painel. */
export async function latestSermon() {
  const all = await db.sermons.toArray();
  return all.sort((a, b) => b.updatedAt - a.updatedAt)[0];
}

/** "hoje", "ontem", "3 dias", "12/11". */
export function sinceLabel(ts: number, now = Date.now()): string {
  const day = (t: number) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000);
  const diff = day(now) - day(ts);
  if (diff <= 0) return 'hoje';
  if (diff === 1) return 'ontem';
  if (diff < 7) return `${diff} dias`;
  return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}
