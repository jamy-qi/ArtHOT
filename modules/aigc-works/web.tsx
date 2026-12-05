// What the AIGC works leaderboard adds to the site's navigation.
import { defineWebModule } from "@aihot/web/modules";
import { IconSparkles } from "@aihot/web/components/icons";
import { L } from "@aihot/web/lib/i18n";

export default defineWebModule({
  name: "aigc-works",
  sidebar: {
    section: L("AIGC", "AIGC"),
    items: [{ to: "/aigc", label: L("AIGC 作品", "AIGC Works"), icon: IconSparkles }],
  },
  tabs: [{ key: "aigc", to: "/aigc", label: L("AIGC", "AIGC"), icon: IconSparkles }],
});
