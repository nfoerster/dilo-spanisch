declare namespace Cloudflare {
  interface Env {
    DILO_BRIDGE_SHA256?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
