import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const config = readFileSync(resolve(root, "supabase/config.toml"), "utf8");
const projectId = config.match(/^\s*project_id\s*=\s*"([^"]+)"/m)?.[1];
if (!projectId) {
  throw new Error("project_id tidak ditemukan di supabase/config.toml");
}

const container = `supabase_db_${projectId}`;
const sql = readFileSync(resolve(root, "supabase/test-data.sql"), "utf8");

let running;
try {
  running = execFileSync(
    "docker",
    ["inspect", "--format", "{{.State.Running}}", container],
    { encoding: "utf8" },
  ).trim();
} catch {
  throw new Error(
    `Container ${container} tidak ditemukan. Jalankan "pnpm db:start" terlebih dahulu.`,
  );
}

if (running !== "true") {
  throw new Error(
    `Container ${container} sedang berhenti. Jalankan "pnpm db:start" terlebih dahulu.`,
  );
}

execFileSync(
  "docker",
  [
    "exec",
    "-i",
    container,
    "psql",
    "-U",
    "postgres",
    "-d",
    "postgres",
    "-v",
    "ON_ERROR_STOP=1",
  ],
  { input: sql, stdio: ["pipe", "inherit", "inherit"] },
);
