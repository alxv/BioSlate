import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { optimize, type Config } from "svgo";

type IconCategory =
  | "Cells"
  | "Organelles"
  | "Nucleic Acids"
  | "Proteins & Receptors"
  | "Lab Equipment"
  | "Model Organisms"
  | "Clinical & Anatomy"
  | "Arrows & Pathways";

type LicenseId = "CC0" | "CC-BY-4.0" | "CC-BY-3.0" | "MIT";
type IconSource = "Bioicons" | "NIH BioArt" | "SciDraw" | "Servier Medical Art" | "Community";

interface RawIconMetadata {
  file: string;
  id: string;
  name: string;
  category: IconCategory;
  tags: string[];
  source: IconSource;
  author: string;
  license: LicenseId;
  licenseUrl: string;
  recolorable: boolean;
}

interface BioIconMetadata {
  id: string;
  name: string;
  category: IconCategory;
  tags: string[];
  source: IconSource;
  author: string;
  license: LicenseId;
  licenseUrl: string;
  svgPath: string;
  recolorable: boolean;
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RAW_ROOT = path.join(ROOT, "raw-assets");
const OUTPUT_ROOT = path.join(ROOT, "public", "assets", "icons");
const INDEX_PATH = path.join(ROOT, "public", "assets", "icons-index.json");

const ALLOWED_LICENSES = new Set<LicenseId>(["CC0", "CC-BY-4.0", "CC-BY-3.0", "MIT"]);
const ALLOWED_CATEGORIES = new Set<IconCategory>([
  "Cells",
  "Organelles",
  "Nucleic Acids",
  "Proteins & Receptors",
  "Lab Equipment",
  "Model Organisms",
  "Clinical & Anatomy",
  "Arrows & Pathways",
]);

const SVGO_CONFIG: Config = {
  multipass: true,
  plugins: [
    "preset-default",
    "removeDimensions",
    "removeScripts",
    "removeComments",
    {
      name: "removeAttrs",
      params: {
        attrs: ["on*", "width", "height"],
      },
    },
  ],
};

function categorySlug(category: IconCategory): string {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function assertMetadata(value: unknown, sourceDir: string): asserts value is RawIconMetadata[] {
  if (!Array.isArray(value)) {
    throw new Error(`${sourceDir}/metadata.json must be an array`);
  }
}

function ensureViewBox(optimized: string, original: string): string {
  if (/viewBox\s*=\s*["'][^"']+["']/i.test(optimized)) {
    return optimized;
  }

  const width = original.match(/\bwidth\s*=\s*["']([\d.]+)(px)?["']/i)?.[1];
  const height = original.match(/\bheight\s*=\s*["']([\d.]+)(px)?["']/i)?.[1];
  if (!width || !height) {
    return optimized;
  }

  return optimized.replace(/<svg\b/i, `<svg viewBox="0 0 ${width} ${height}"`);
}

function sanitizeSvg(svg: string, filePath: string): string {
  if (/<script[\s>]/i.test(svg)) {
    throw new Error(`${filePath} contains a script tag`);
  }

  const xmlSafeSvg = svg.replace(/\u00a0/g, " ").replace(/&nbsp;/gi, " ");
  const result = optimize(xmlSafeSvg, { path: filePath, ...SVGO_CONFIG });
  if ("error" in result && result.error) {
    throw new Error(`SVGO failed for ${filePath}: ${result.error}`);
  }

  const optimized = ensureViewBox(
    result.data
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, ""),
    svg,
  );

  if (!/viewBox\s*=\s*["'][^"']+["']/i.test(optimized)) {
    throw new Error(`${filePath} is missing a viewBox after optimization`);
  }
  if (/<script[\s>]/i.test(optimized)) {
    throw new Error(`${filePath} still contains a script tag after optimization`);
  }
  return optimized;
}

async function loadSourceMetadata(sourceDir: string): Promise<RawIconMetadata[]> {
  const metadataPath = path.join(sourceDir, "metadata.json");
  const raw = JSON.parse(await readFile(metadataPath, "utf8")) as unknown;
  assertMetadata(raw, sourceDir);
  return raw;
}

async function buildIndex(): Promise<BioIconMetadata[]> {
  await rm(OUTPUT_ROOT, { recursive: true, force: true });
  await mkdir(OUTPUT_ROOT, { recursive: true });

  const sourceEntries = await readdir(RAW_ROOT, { withFileTypes: true });
  const index: BioIconMetadata[] = [];
  const seenIds = new Set<string>();

  for (const entry of sourceEntries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const sourceDir = path.join(RAW_ROOT, entry.name);
    try {
      await readFile(path.join(sourceDir, "metadata.json"), "utf8");
    } catch {
      continue;
    }
    const records = await loadSourceMetadata(sourceDir);

    for (const record of records) {
      if (!ALLOWED_LICENSES.has(record.license)) {
        throw new Error(`${record.id} uses disallowed license ${record.license}`);
      }
      if (!ALLOWED_CATEGORIES.has(record.category)) {
        throw new Error(`${record.id} uses unknown category ${record.category}`);
      }
      if (seenIds.has(record.id)) {
        throw new Error(`Duplicate icon id ${record.id}`);
      }

      const inputPath = path.join(sourceDir, record.file);
      let svg: string;
      try {
        svg = await readFile(inputPath, "utf8");
      } catch {
        console.warn(`Skipping missing SVG for ${record.id}`);
        continue;
      }

      let optimized: string;
      try {
        optimized = sanitizeSvg(svg, inputPath);
      } catch (error) {
        console.warn(`Skipping ${record.id}: ${error instanceof Error ? error.message : String(error)}`);
        continue;
      }
      const slug = categorySlug(record.category);
      const outputDir = path.join(OUTPUT_ROOT, slug);
      await mkdir(outputDir, { recursive: true });
      const outputName = `${record.id}.svg`;
      await writeFile(path.join(outputDir, outputName), optimized, "utf8");

      seenIds.add(record.id);
      index.push({
        id: record.id,
        name: record.name,
        category: record.category,
        tags: record.tags,
        source: record.source,
        author: record.author,
        license: record.license,
        licenseUrl: record.licenseUrl,
        svgPath: `/assets/icons/${slug}/${outputName}`,
        recolorable: record.recolorable,
      });
    }
  }

  if (index.length < 50) {
    throw new Error(`Starter library must contain at least 50 icons, found ${index.length}`);
  }

  index.sort((left, right) => left.name.localeCompare(right.name));
  await mkdir(path.dirname(INDEX_PATH), { recursive: true });
  await writeFile(INDEX_PATH, `${JSON.stringify(index)}\n`, "utf8");
  return index;
}

const built = await buildIndex();
console.log(`Indexed ${built.length} icons -> ${path.relative(ROOT, INDEX_PATH)}`);
