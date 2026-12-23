// Deploys the built game to the owner's Cloudflare account as nomanscraft.
// Run npm run build first. ChatGPT Sites keeps using dist/server/wrangler.json.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { projectRoot } from "./sites-env.mjs";

const id = process.env.D1_DATABASE_ID?.trim() ?? "";
if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
  console.error("Set D1_DATABASE_ID to the ID of the nomanscraft D1 database. See docs/cloudflare.md.");
  process.exit(1);
}

const server = path.join(projectRoot, "dist/server");
const config = JSON.parse(readFileSync(path.join(server, "wrangler.json"), "utf8"));
config.name = config.topLevelName = "nomanscraft";
config.d1_databases = [{
  binding: "DB",
  database_name: "nomanscraft",
  database_id: id,
  migrations_dir: "../../drizzle",
}];
// Where fix requests from the game are delivered. The address is not a secret.
// CLAUDE_FIRE_TOKEN and FIX_PASSWORD are, and stay in Cloudflare.
config.vars = {
  ...config.vars,
  CLAUDE_FIRE_URL: "https://api.anthropic.com/v1/claude_code/routines/trig_01JhEqf559SD2hJ1cncsc6ug/fire",
};
// Keep the workers.dev address for checks. The custom domain is attached in
// the dashboard, so a deploy still works while its DNS is pending.
config.workers_dev = true;
config.preview_urls = false;

const target = path.join(server, "wrangler.cloudflare.json");
writeFileSync(target, JSON.stringify(config, null, 2) + "\n");
const result = spawnSync(process.execPath, [
  path.join(projectRoot, "node_modules/wrangler/bin/wrangler.js"),
  "deploy", "--config", target, ...process.argv.slice(2),
], { stdio: "inherit" });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
