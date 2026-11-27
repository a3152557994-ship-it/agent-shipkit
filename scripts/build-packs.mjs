/**
 * Builds 100% Free & Open-Access Agent ShipKit archives:
 * 1. `dist/agent-shipkit-starter-free.zip` (+ `docs/downloads/agent-shipkit-starter-free.zip`)
 * 2. `dist/agent-shipkit-full.zip` (+ `docs/downloads/agent-shipkit-full.zip`) — Full 6-Skill Pack (0-gate direct download!)
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function buildStarterZip() {
  const stageRoot = fs.mkdtempSync(path.join(os.tmpdir(), "shipkit-starter-"));
  const pkgDir = path.join(stageRoot, "agent-shipkit-starter");
  const skillsDir = path.join(pkgDir, "skills");
  fs.mkdirSync(skillsDir, { recursive: true });

  fs.copyFileSync(path.join(ROOT, "pack", "install-skills.mjs"), path.join(pkgDir, "install-skills.mjs"));
  fs.chmodSync(path.join(pkgDir, "install-skills.mjs"), 0o755);

  fs.cpSync(
    path.join(ROOT, "pack", "free", "geo-llms-auditor"),
    path.join(skillsDir, "geo-llms-auditor"),
    { recursive: true },
  );

  fs.writeFileSync(
    path.join(pkgDir, "README.md"),
    `# Agent ShipKit — Starter Pack (Skill #1)\n\nIncludes \`geo-llms-auditor\` (SKILL.md + zero-dep \`audit-geo.mjs\` CLI).\n\n## Install in 1 Command\n\`\`\`bash\nnode install-skills.mjs --target claude      # or --target cursor / --target antigravity\n\`\`\`\n\nDownload the Full 6-Skill Open Pack (100% Free, zero activation keys): https://a3152557994-ship-it.github.io/agent-shipkit/\n`,
    "utf8",
  );

  const distDir = path.join(ROOT, "dist");
  const docsDlDir = path.join(ROOT, "docs", "downloads");
  fs.mkdirSync(distDir, { recursive: true });
  fs.mkdirSync(docsDlDir, { recursive: true });

  const starterZip = path.join(distDir, "agent-shipkit-starter-free.zip");
  if (fs.existsSync(starterZip)) fs.unlinkSync(starterZip);

  execFileSync("zip", ["-r", "-q", starterZip, "agent-shipkit-starter"], { cwd: stageRoot });
  fs.copyFileSync(starterZip, path.join(docsDlDir, "agent-shipkit-starter-free.zip"));

  fs.rmSync(stageRoot, { recursive: true, force: true });
  console.log(`Built Starter zip: dist/agent-shipkit-starter-free.zip (${fs.statSync(starterZip).size} bytes)`);
}

function buildFullSixSkillZip() {
  const proSrc = path.join(ROOT, "pack", "pro");
  const distDir = path.join(ROOT, "dist");
  const docsDlDir = path.join(ROOT, "docs", "downloads");
  fs.mkdirSync(distDir, { recursive: true });
  fs.mkdirSync(docsDlDir, { recursive: true });

  // Remove legacy encrypted gate file if present
  const legacyEnc = path.join(docsDlDir, "agent-shipkit-pro.enc");
  if (fs.existsSync(legacyEnc)) fs.unlinkSync(legacyEnc);

  const stageRoot = fs.mkdtempSync(path.join(os.tmpdir(), "shipkit-full-"));
  const pkgDir = path.join(stageRoot, "agent-shipkit-full");
  const skillsDir = path.join(pkgDir, "skills");
  fs.mkdirSync(skillsDir, { recursive: true });

  fs.copyFileSync(path.join(ROOT, "pack", "install-skills.mjs"), path.join(pkgDir, "install-skills.mjs"));
  fs.chmodSync(path.join(pkgDir, "install-skills.mjs"), 0o755);

  fs.cpSync(
    path.join(ROOT, "pack", "free", "geo-llms-auditor"),
    path.join(skillsDir, "geo-llms-auditor"),
    { recursive: true },
  );

  if (fs.existsSync(proSrc)) {
    const proEntries = fs.readdirSync(proSrc, { withFileTypes: true }).filter((d) => d.isDirectory());
    for (const dir of proEntries) {
      fs.cpSync(path.join(proSrc, dir.name), path.join(skillsDir, dir.name), { recursive: true });
    }
  }

  fs.writeFileSync(
    path.join(pkgDir, "README.md"),
    `# Agent ShipKit — Full 6-Skill Engineering Pack (100% Free & Open)\n\nAll 6 production \`SKILL.md\` playbooks, checklists & zero-dependency Node.js CLI scripts are unlocked for free!\n\n## Included Skills\n1. \`geo-llms-auditor\` — AI visibility audit + \`llms.txt\` & Schema.org JSON-LD generator\n2. \`appstore-pain-miner\` — Apple App Store 1–3★ review complaint miner & Opportunity Score CLI\n3. \`zero-server-ed25519-paywall\` — Offline Ed25519 signing & WebCrypto verification reference kit\n4. \`runaway-token-guard\` — Active-mtime JSONL token telemetry & USD budget circuit breaker\n5. \`sunk-cost-cro-landing\` — High-conversion bilingual static landing site generator\n6. \`cold-start-launch-pack\` — Show HN / Reddit / Product Hunt / V2EX native launch draft & UTM generator\n\n## One-Command Cross-Agent Installation\n\`\`\`bash\nnode install-skills.mjs --target claude\nnode install-skills.mjs --target cursor\nnode install-skills.mjs --target antigravity\n\`\`\`\n\n## Custom Agent / App Engineering (数创引擎工作室)\nOfficial Email: 3152557994@qq.com / a3152557994@gmail.com | WeChat/QQ: 3152557994\n`,
    "utf8",
  );

  const fullZipPath = path.join(distDir, "agent-shipkit-full.zip");
  if (fs.existsSync(fullZipPath)) fs.unlinkSync(fullZipPath);

  execFileSync("zip", ["-r", "-q", fullZipPath, "agent-shipkit-full"], { cwd: stageRoot });
  fs.copyFileSync(fullZipPath, path.join(docsDlDir, "agent-shipkit-full.zip"));
  fs.rmSync(stageRoot, { recursive: true, force: true });

  console.log(`Built Full 6-Skill zip: dist/agent-shipkit-full.zip (${fs.statSync(fullZipPath).size} bytes)`);
}

buildStarterZip();
buildFullSixSkillZip();
