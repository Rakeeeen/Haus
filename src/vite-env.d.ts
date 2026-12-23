/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The Cloudflare Worker that tells Slack about tasks (worker/README.md). Public: it only takes signed-in requests. */
  readonly VITE_WORKER_URL?: string;
  /** goldapi.io key for the gold spot price. */
  readonly VITE_GOLD_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
