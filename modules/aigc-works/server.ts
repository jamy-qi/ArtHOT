// The backend of the AIGC works leaderboard: a source use and one HTTP route.
import { defineServerModule } from "@aihot/backend/modules";
import { listWorks } from "./backend/rank.ts";

export default defineServerModule({
  name: "aigc-works",
  sourceUses: { "aigc-works": { label: "AIGC 作品热榜", minutes: 60 } },
  http(app) {
    app.get("/api/site/aigc-works", async () => {
      const works = await listWorks();
      return { generatedAt: new Date().toISOString(), works };
    });
  },
});
