import { useLoaderData } from "react-router";
import type { LoaderArgs, MetaFunction } from "@aihot/web/lib/route-types";
import type { Work, WorksResponse } from "../types";
import { apiIn, L, localeOf, useT } from "@aihot/web/lib/i18n";
import { cachedPage, loadOr404, pageHeaders, pagePathname } from "@aihot/web/lib/api.server";
import { pageReuse } from "@aihot/web/lib/page-reuse";
import { titled } from "@aihot/web/lib/seo";
import { EmptyState } from "@aihot/web/components/ui/Page";
import { formatCount } from "@aihot/web/lib/format";
import type { Screen } from "@aihot/web/components/shell/screens";

export const handle: Screen = { tab: "aigc", name: L("AIGC 作品", "AIGC Works") };
export { pageHeaders as headers };
export const { clientLoader, shouldRevalidate } = pageReuse<typeof loader>();

export async function loader({ request }: LoaderArgs) {
  const data = await loadOr404<WorksResponse>(apiIn("/aigc-works", localeOf(pagePathname(request))), { signal: request.signal });
  return cachedPage(60, { data });
}

export const meta: MetaFunction = () => [{ title: titled("AIGC 作品") }];

function WorkCard({ work, rank }: { work: Work; rank: number }) {
  const t = useT();
  const thumb = work.media[0];
  return (
    <a href={work.url} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-xl border border-border bg-surface">
      <div className="relative aspect-square overflow-hidden bg-muted">
        {thumb ? (
          <img src={thumb.url} alt={thumb.alt ?? work.title} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-[1.03]" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted" />
        )}
        <span className="absolute left-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-xs font-semibold text-white">
          {rank}
        </span>
      </div>
      <div className="space-y-1 p-3">
        <p className="line-clamp-2 text-sm font-medium leading-snug">{work.title}</p>
        <p className="text-xs text-muted">@{work.author}</p>
        <p className="text-xs text-muted">
          {formatCount(work.favorite)} {t("赞", "likes")} · {formatCount(work.retweet)} {t("转", "reposts")} · {formatCount(work.views)} {t("看", "views")}
        </p>
      </div>
    </a>
  );
}

export default function AigcWorksPage() {
  const { data } = useLoaderData<typeof loader>();
  const t = useT();
  if (data.works.length === 0) {
    return <EmptyState title={t("还没有 AIGC 作品", "No AIGC works yet")} />;
  }
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-2 text-2xl font-semibold">{t("AIGC 作品热榜", "AIGC Works")}</h1>
      <p className="mb-6 text-sm text-muted">{t("近 7 天按互动量排行的 AI 作品", "AI works by engagement, last 7 days")}</p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {data.works.map((w, i) => (
          <WorkCard key={w.id} work={w} rank={i + 1} />
        ))}
      </div>
    </div>
  );
}
