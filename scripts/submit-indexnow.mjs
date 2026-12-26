import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("../", import.meta.url));
const host = "ironicineptocracy.com";
const verificationFile = "a7c9e2d4f6814b03b1e5a9c7d2f8460b.txt";
const indexNowToken = (await readFile(new URL(`../${verificationFile}`, import.meta.url), "utf8")).trim();
const keyLocation = `https://${host}/${verificationFile}`;

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const sitemapFlagIndex = args.indexOf("--sitemap");
if (sitemapFlagIndex >= 0 && (!args[sitemapFlagIndex + 1] || args[sitemapFlagIndex + 1].startsWith("--"))) {
  throw new Error("--sitemap requires a file path.");
}
const explicitSitemap =
  (sitemapFlagIndex >= 0 ? args[sitemapFlagIndex + 1] : undefined) || process.env.INDEXNOW_SITEMAP;

async function resolveSitemapPath() {
  if (explicitSitemap) {
    const candidate = resolve(process.cwd(), explicitSitemap);
    await access(candidate);
    return candidate;
  }

  // Always prefer the generated Next.js static export sitemap over the legacy root file.
  const candidates = [
    resolve(rootDir, "dist/sitemap.xml"),
    resolve(rootDir, "next-daylight/out/sitemap.xml"),
  ];
  for (const candidate of candidates) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      // Try next generated location.
    }
  }

  throw new Error(
    "No generated sitemap found at dist/sitemap.xml or next-daylight/out/sitemap.xml. Run `npm run build` first (or pass --sitemap <path>).",
  );
}

const sitemapPath = await resolveSitemapPath();
const sitemap = await readFile(sitemapPath, "utf8");
const urlList = [
  ...new Set(
    [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].replaceAll("&amp;", "&").trim()),
  ),
];

if (!urlList.length) {
  throw new Error(`No URLs found in ${sitemapPath}.`);
}
if (!indexNowToken) {
  throw new Error(`Empty IndexNow verification file: ${verificationFile}`);
}
for (const u of urlList) {
  let parsed;
  try {
    parsed = new URL(u);
  } catch {
    throw new Error(`Invalid URL in ${sitemapPath}: ${u}`);
  }
  if (parsed.protocol !== "https:" || parsed.hostname !== host) {
    throw new Error(`Unexpected host in ${sitemapPath}: ${u}`);
  }
}

const payload = { host, key: indexNowToken, keyLocation, urlList };

if (dryRun) {
  console.log(
    JSON.stringify({
      dryRun: true,
      sitemapPath,
      urlCount: urlList.length,
      host,
      keyLocation,
      sampleUrls: urlList.slice(0, 5),
    }),
  );
  process.exit(0);
}

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload),
});

if (![200, 202].includes(response.status)) {
  throw new Error(`IndexNow submission failed with HTTP ${response.status}: ${await response.text()}`);
}

console.log(`IndexNow accepted ${urlList.length} canonical URLs from ${sitemapPath} with HTTP ${response.status}.`);
