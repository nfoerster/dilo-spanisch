import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const progress = sqliteTable("progress", {
  owner: text("owner").primaryKey(),
  revision: integer("revision").notNull(),
  change: text("change_id").notNull(),
  saved: integer("saved").notNull(),
  snapshot: text("snapshot").notNull(),
});

// One private PC, one in-flight request. Message bodies are encrypted in
// the learner's browser and the desktop process. There is no chat history.
export const tutor = sqliteTable("tutor", {
  slot: integer("slot").primaryKey(),
  owner: text("owner"),
  session: text("session").notNull(),
  pub: text("pub").notNull(),
  seen: integer("seen").notNull(),
  job: text("job"),
  stage: text("stage"),
  expires: integer("expires"),
  envelope: text("envelope"),
});
