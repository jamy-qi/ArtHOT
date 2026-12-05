// Rank the posts of sources marked for the AIGC works leaderboard by a time-decayed engagement score.
import { sql, type Db } from "@aihot/backend/db";
import { newsCondition, type MediaItem } from "@aihot/backend/content/materials";
import { proxiedImage } from "@aihot/backend/media/imgproxy";
import type { Work, WorkMedia } from "../types.ts";

/** The source use the operator marks AI-art accounts with (server.ts declares it). */
export const USE = "aigc-works";
/** How far back the leaderboard looks, by the post's timeline time. */
export const WINDOW_MS = 7 * 24 * 3600_000;
/** How many works the page shows. */
export const LIMIT = 60;
/** One retweet counts as this many favorites. */
export const RETWEET_WEIGHT = 3;
/** Views are divided by this before adding, so they weigh like favorites. */
export const VIEWS_DIVISOR = 100;
/** Hours added to a post's age so a brand-new post is not infinite. */
export const AGE_HOURS_OFFSET = 12;

interface Row {
  id: string;
  url: string;
  title: string;
  author: string | null;
  published_at: Date | null;
  timeline_at: Date;
  media: MediaItem[];
  raw: { favorite?: number; retweet?: number; views?: number } | null;
  /** Whether the source's full text (X text and pictures) may be shown on the site. */
  site_fulltext: boolean;
  /** Present for editorial sources; withdrawn works stay out of the gallery. */
  visibility: string | null;
  /** Withholds the original text and media (pending review, an editor's override). */
  suppress_original: boolean | null;
}

const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

function mediaView(m: MediaItem): WorkMedia | null {
  const source = m.kind === "video" && m.poster ? m.poster : m.url;
  const url = proxiedImage(source, "card");
  if (!url) return null;
  return {
    kind: m.kind === "video" ? "video" : "image",
    url,
    poster: m.kind === "video" && m.poster ? proxiedImage(m.poster, "card") : null,
    width: m.width ?? null,
    height: m.height ?? null,
    alt: m.alt ?? null,
  };
}

export async function listWorks(now: Date = new Date(), db: Db = sql): Promise<Work[]> {
  const sources = await db<{ id: string }[]>`SELECT id FROM sources WHERE ${USE} = ANY(uses)`;
  if (sources.length === 0) return [];
  const ids = sources.map((s) => s.id);
  const windowStart = new Date(now.getTime() - WINDOW_MS);
  const rows = await db<Row[]>`
    SELECT a.id, a.url, a.title, a.author, a.published_at, a.timeline_at, a.media, a.raw,
           s.site_fulltext, p.visibility, p.suppress_original
    FROM articles a
    JOIN sources s ON s.id = a.source_id
    LEFT JOIN publications p ON p.article_id = a.id
    WHERE (a.source_id = ANY(${ids}::text[])
       OR a.id IN (SELECT article_id FROM article_discoveries WHERE source_id = ANY(${ids}::text[])))
      AND ${newsCondition}
      AND jsonb_array_length(a.media) > 0
      AND a.timeline_at >= ${windowStart}
      AND (p.article_id IS NULL OR p.visibility <> 'withdrawn')`;
  return rows
    .map((row) => {
      const favorite = num(row.raw?.favorite);
      const retweet = num(row.raw?.retweet);
      const views = num(row.raw?.views);
      const engagement = favorite + RETWEET_WEIGHT * retweet + Math.round(views / VIEWS_DIVISOR);
      const ageHours = Math.max(0, (now.getTime() - row.timeline_at.getTime()) / 3600_000);
      // X text and pictures count as full text on this site: expose them only when the source allows
      // it and the publication does not withhold the original.
      const media = row.site_fulltext && !(row.suppress_original ?? false)
        ? row.media.map(mediaView).filter((m): m is WorkMedia => m !== null)
        : [];
      return {
        work: {
          id: row.id,
          url: row.url,
          title: row.title,
          author: row.author ?? "",
          publishedAt: row.published_at?.toISOString() ?? null,
          media,
          favorite,
          retweet,
          views,
          score: engagement / (ageHours + AGE_HOURS_OFFSET),
        } satisfies Work,
        engagement,
      };
    })
    .filter((w) => w.engagement > 0)
    .sort((a, b) => b.work.score - a.work.score)
    .slice(0, LIMIT)
    .map((w) => w.work);
}
