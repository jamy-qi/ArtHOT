// The AIGC works leaderboard's shapes, shared by the backend (rank.ts) and the web page (web/aigc.tsx).
// Pure types: imported by both compilation projects, so no runtime imports here.

export interface WorkMedia {
  kind: "image" | "video";
  /** Signed image-proxy URL of the image, or of the video's poster. */
  url: string;
  /** The video's cover, proxied; null for images and videos without a poster. */
  poster: string | null;
  width: number | null;
  height: number | null;
  alt: string | null;
}

export interface Work {
  id: string;
  /** The original post (X status) URL. */
  url: string;
  /** The post's first line, truncated by the engine. */
  title: string;
  /** The X handle that posted it. */
  author: string;
  publishedAt: string | null;
  media: WorkMedia[];
  favorite: number;
  retweet: number;
  views: number;
  /** Time-decayed engagement score; higher is hotter. */
  score: number;
}

export interface WorksResponse {
  generatedAt: string;
  works: Work[];
}
