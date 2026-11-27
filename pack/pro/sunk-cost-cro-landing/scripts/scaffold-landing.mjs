#!/usr/bin/env node
/**
 * scaffold-landing.mjs — Generates a complete bilingual Sunk-Cost CRO `docs/` static site
 * (`index.html`, `llms.txt`, `robots.txt`, `sitemap.xml`) with unified checkout modal & WebCrypto Ed25519 instant unlock.
 */

import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const out = {
    slug: "indie-tool",
    title: "Indie Micro Tool",
    "price-usd": "19",
    "price-cny": "39",
    "bundle-usd": "14.99",
    "bundle-cny": "39",
    email: "3152557994@qq.com",
    qq: "3152557994",
    "pub-key": "MCowBQYDK2VwAyEAP5NCVP7CT0tgaGLSGMe4r87SjYRWTM6gN6igBZYSXys=",
    "base-url": "https://example.github.io/indie-tool/",
    out: "./docs-out",
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith("--") && argv[i + 1]) {
      out[a.slice(2)] = argv[++i];
    }
  }
  return out;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(opts.out);
  fs.mkdirSync(outDir, { recursive: true });

  const slug = opts.slug;
  const title = opts.title;
  const usd = opts["price-usd"];
  const cny = opts["price-cny"];
  const bundleUsd = opts["bundle-usd"];
  const bundleCny = opts["bundle-cny"];
  const email = opts.email;
  const qq = opts.qq;
  const pubKey = opts["pub-key"];
  const baseUrl = opts["base-url"].endsWith("/") ? opts["base-url"] : `${opts["base-url"]}/`;

  const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${title} — 100% local instant workspace with one-time lifetime Pro unlock ($${usd} / ¥${cny})." />
  <link rel="canonical" href="${baseUrl}" />
  <script type="application/ld+json">
  {"@context":"https://schema.org","@type":"SoftwareApplication","name":${JSON.stringify(title)},"applicationCategory":"DeveloperApplication","offers":{"@type":"Offer","price":${JSON.stringify(String(usd))},"priceCurrency":"USD"}}
  </script>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#0b1120;color:#e2e8f0;max-width:940px;margin:0 auto;padding:28px 20px;line-height:1.6}
    .card{background:#111827;border:1px solid #24324b;border-radius:14px;padding:20px;margin:18px 0}
    button,a.btn{background:#10b981;color:#04130d;border:none;padding:9px 16px;border-radius:8px;font-weight:700;cursor:pointer;text-decoration:none;display:inline-block}
    .btn-sec{background:#1e293b;color:#f8fafc;border:1px solid #334155}
    input,textarea{width:100%;box-sizing:border-box;background:#060911;color:#e2e8f0;border:1px solid #24324b;border-radius:8px;padding:10px;margin:8px 0}
    .modal{position:fixed;inset:0;background:rgba(2,6,23,0.82);display:none;align-items:center;justify-content:center;padding:16px}
    .modal.open{display:flex}
    .modal-box{background:#111827;border:1px solid #38bdf8;border-radius:16px;max-width:520px;width:100%;padding:22px}
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
    <h1>${title}</h1>
    <button class="btn-sec" onclick="toggleLang()">中文 / EN</button>
  </div>
  <p id="sub">100% browser-local execution (0-byte cloud upload). Try free below — unlock lifetime Pro batch mode for <strong>$${usd} / ¥${cny}</strong> or All-Access (<strong>¥${bundleCny} / $${bundleUsd}</strong>).</p>
  <div class="card">
    <h2>1. Instant Interactive Workspace</h2>
    <textarea id="workInput" rows="4">Sample input ready for instant local preview...</textarea>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button onclick="runPreview()">⚡ Run Free Local Preview</button>
      <button class="btn-sec" onclick="openPayModal()">🔓 Unlock Pro / All-Access (¥${bundleCny} / $${bundleUsd})</button>
    </div>
    <pre id="workOut" style="margin-top:12px;color:#6ee7b7"></pre>
  </div>
  <div class="modal" id="payModal" onclick="if(event.target===this)this.classList.remove('open')">
    <div class="modal-box">
      <h3>Unlock Pro — Instant Ed25519 Activation</h3>
      <p style="font-size:13px;color:#94a3b8">Copy order command &amp; contact QQ/Email <strong>${qq}</strong> (${email}), or paste your <code>OPC1.</code> key below:</p>
      <textarea id="orderCmd" rows="3" readonly>[Order] ${slug} Pro ($${usd}/¥${cny}) or All-Access Master Key (¥${bundleCny}/$${bundleUsd}) | Contact QQ: ${qq}</textarea>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
        <button onclick="navigator.clipboard.writeText(document.getElementById('orderCmd').value);this.textContent='Copied Order ✓'">📋 Copy Order Command</button>
        <button class="btn-sec" onclick="navigator.clipboard.writeText('${qq}');this.textContent='Copied QQ ${qq} ✓'">💬 Copy Support QQ ${qq}</button>
      </div>
      <input id="lic" placeholder="Paste OPC1.<payload>.<sig> key..." />
      <button onclick="verifyKey()" style="width:100%">🔑 Verify &amp; Unlock Instantly</button>
      <p id="status" style="font-size:13px;margin-top:8px"></p>
    </div>
  </div>
  <script>
    const PUB = ${JSON.stringify(pubKey)};
    const SLUG = ${JSON.stringify(slug)};
    let zh = false;
    function toggleLang(){zh=!zh;document.getElementById('sub').textContent=zh?'100% 本地浏览器运行（零上传泄密）。免费体验核心工作流，单品买断 ¥${cny} 或全站通票 ¥${bundleCny} / $${bundleUsd}。':'100% browser-local execution. Try free below — unlock Pro ($${usd}/¥${cny}) or All-Access (¥${bundleCny}/$${bundleUsd}).';}
    function openPayModal(){document.getElementById('payModal').classList.add('open');}
    function runPreview(){document.getElementById('workOut').textContent='Processed ' + document.getElementById('workInput').value.length + ' chars locally in 1ms!';}
    function b64u(s){const p=s.replace(/-/g,'+').replace(/_/g,'/');const b=atob(p+'='.repeat((4-p.length%4)%4));return Uint8Array.from(b,c=>c.charCodeAt(0));}
    async function verifyKey(){
      const raw=document.getElementById('lic').value.trim();
      const t=raw.split('.');
      if(t.length!==3||t[0]!=='OPC1'){document.getElementById('status').textContent='❌ Invalid OPC1 format';return;}
      const k=await crypto.subtle.importKey('spki',Uint8Array.from(atob(PUB),c=>c.charCodeAt(0)),{name:'Ed25519'},false,['verify']);
      const ok=await crypto.subtle.verify({name:'Ed25519'},k,b64u(t[2]),new TextEncoder().encode('OPC1.'+t[1]));
      const pl=ok?JSON.parse(new TextDecoder().decode(b64u(t[1]))):null;
      const valid=ok&&pl&&(pl.p===SLUG||pl.p==='*')&&(!pl.exp||pl.exp===0||Math.floor(Date.now()/1000)<=pl.exp);
      if(valid) localStorage.setItem('opc1_'+SLUG, raw);
      document.getElementById('status').textContent=valid?'✅ Pro Unlocked Forever!':'❌ Verification failed';
    }
  </script>
</body>
</html>\n`;

  fs.writeFileSync(path.join(outDir, "index.html"), indexHtml, "utf8");
  fs.writeFileSync(
    path.join(outDir, "llms.txt"),
    `# ${title}\n\n> Instant browser-local tool with one-time lifetime Pro buyout ($${usd} / ¥${cny}) or All-Access Master Key (¥${bundleCny} / $${bundleUsd}).\n\n- Canonical: ${baseUrl}\n- Contact: ${email}\n`,
    "utf8",
  );
  fs.writeFileSync(path.join(outDir, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${baseUrl}sitemap.xml\n`, "utf8");
  fs.writeFileSync(
    path.join(outDir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${baseUrl}</loc></url></urlset>\n`,
    "utf8",
  );

  console.log(`Scaffolded landing site (${slug}) -> ${outDir}`);
}

main();
