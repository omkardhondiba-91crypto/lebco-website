import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ORIG_DIR = 'original-images';
const PRODUCTS_ORIG_DIR = path.join(ORIG_DIR, 'products');
const ASSETS_DIR = 'src/assets';
const PRODUCTS_ASSETS_DIR = path.join(ASSETS_DIR, 'products');

const TARGET_WIDTHS = [320, 480, 640, 960, 1280, 1600];
const VIEWER_MAX_WIDTH = 2560;
const MAX_FILE_BYTES = 250 * 1024; // 250 KB hard cap

const PRODUCT_SLUGS = [
  '2d-ss',
  '3d',
  'short-arm',
  'channel',
  'tandem',
  'thali-stand',
  'pvc-cutlery',
  'pullout',
  'pantry',
  'magic-corner',
  'rolling-shutter',
  'anti-slip-matt',
  'wicker-basket',
];

function extractSlideOrder(filename) {
  // Matches "<slug>-1-hero.jpg", "<slug>-2.jpg", or "hero.jpg"
  const m = filename.match(/-(\d+)(?:-hero)?\.(?:jpg|jpeg|png|webp)$/i);
  if (m) return Number(m[1]);
  if (/^hero\./i.test(filename)) return 1;
  return 999;
}

function getResponsiveWidths(nativeWidth) {
  const widths = TARGET_WIDTHS.filter((w) => w <= nativeWidth);
  // Include native width if it is smaller than 1600 and not already in TARGET_WIDTHS
  if (nativeWidth < 1600 && !widths.includes(nativeWidth)) {
    widths.push(nativeWidth);
  }
  // Include 2560w for full-screen viewer only when source is large enough
  if (nativeWidth >= VIEWER_MAX_WIDTH && !widths.includes(VIEWER_MAX_WIDTH)) {
    widths.push(VIEWER_MAX_WIDTH);
  } else if (nativeWidth > 1600 && nativeWidth < VIEWER_MAX_WIDTH && !widths.includes(nativeWidth)) {
    widths.push(nativeWidth);
  }
  widths.sort((a, b) => a - b);
  return widths;
}

async function encodeUnderCap(pipelineFn, qualities, formatLabel) {
  let buf;
  for (const q of qualities) {
    buf = await pipelineFn(q).toBuffer();
    if (buf.length <= MAX_FILE_BYTES) {
      return buf;
    }
  }
  console.warn(`Warning: ${formatLabel} is ${(buf.length / 1024).toFixed(1)} KB (exceeds 250 KB cap even at lowest quality)`);
  return buf;
}

async function processImageFile(origPath, targetDir, baseName, meta) {
  const origStat = fs.statSync(origPath);
  const widths = getResponsiveWidths(meta.width);
  const cardAndDetailWidths = widths.filter((w) => w <= 1600);
  const viewerWidths = widths;

  fs.mkdirSync(targetDir, { recursive: true });

  const generatedSizes = {};

  for (const w of widths) {
    const avifPath = path.join(targetDir, `${baseName}-${w}w.avif`);
    const webpPath = path.join(targetDir, `${baseName}-${w}w.webp`);
    const jpgPath = path.join(targetDir, `${baseName}-${w}w.jpg`);

    const needsRegen = (p) => !fs.existsSync(p) || fs.statSync(p).mtimeMs < origStat.mtimeMs;

    if (needsRegen(avifPath)) {
      const avifBuf = await encodeUnderCap(
        (q) => sharp(origPath).rotate().resize(w, null, { withoutEnlargement: true }).avif({ quality: q, effort: 5 }),
        [55, 48, 40],
        `${baseName}-${w}w.avif`
      );
      fs.writeFileSync(avifPath, avifBuf);
    }

    if (needsRegen(webpPath)) {
      const webpBuf = await encodeUnderCap(
        (q) => sharp(origPath).rotate().resize(w, null, { withoutEnlargement: true }).webp({ quality: q, effort: 5 }),
        [80, 72, 62],
        `${baseName}-${w}w.webp`
      );
      fs.writeFileSync(webpPath, webpBuf);
    }

    if (needsRegen(jpgPath)) {
      const jpgBuf = await encodeUnderCap(
        (q) =>
          sharp(origPath)
            .rotate()
            .resize(w, null, { withoutEnlargement: true })
            .jpeg({ quality: q, progressive: true, mozjpeg: true }),
        [82, 74, 65, 55],
        `${baseName}-${w}w.jpg`
      );
      fs.writeFileSync(jpgPath, jpgBuf);
    }

    generatedSizes[w] = {
      avif: fs.statSync(avifPath).size,
      webp: fs.statSync(webpPath).size,
      jpg: fs.statSync(jpgPath).size,
    };
  }

  // Generate 20px blur-up LQIP placeholder (inline base64 WebP)
  const lqipBuf = await sharp(origPath)
    .rotate()
    .resize(20, null, { withoutEnlargement: true })
    .webp({ quality: 40 })
    .toBuffer();
  const placeholder = `data:image/webp;base64,${lqipBuf.toString('base64')}`;

  // Choose default src (closest to 640w or largest <= 640w) and viewerSrc (largest available)
  const defaultWidth =
    cardAndDetailWidths.find((w) => w >= 640) || cardAndDetailWidths[cardAndDetailWidths.length - 1];
  const viewerMaxW = viewerWidths[viewerWidths.length - 1];

  return {
    baseName,
    width: meta.width,
    height: meta.height,
    widths: cardAndDetailWidths,
    viewerWidths,
    defaultWidth,
    viewerMaxW,
    placeholder,
    generatedSizes,
  };
}

function generateManifest(manifestEntries) {
  const lines = [
    '// Generated automatically by scripts/optimize-images.mjs - DO NOT EDIT MANUALLY',
    'export interface ResponsiveImage {',
    '  src: string;',
    '  viewerSrc: string;',
    '  viewerSrcset: string;',
    '  avifSrcset: string;',
    '  webpSrcset: string;',
    '  fallbackSrcset: string;',
    '  placeholder: string;',
    '  width: number;',
    '  height: number;',
    '}',
    '',
  ];

  for (const entry of manifestEntries) {
    const varPrefix = 'img_' + entry.id.replace(/[^a-zA-Z0-9]/g, '_');
    for (const w of entry.viewerWidths) {
      if (entry.widths.includes(w)) {
        lines.push(`import ${varPrefix}_avif_${w} from "@/assets/${entry.destDir}/${entry.baseName}-${w}w.avif";`);
        lines.push(`import ${varPrefix}_jpg_${w} from "@/assets/${entry.destDir}/${entry.baseName}-${w}w.jpg";`);
      }
      lines.push(`import ${varPrefix}_webp_${w} from "@/assets/${entry.destDir}/${entry.baseName}-${w}w.webp";`);
    }
    lines.push('');
  }

  const buildObjLines = (entry, indent = '  ') => {
    const varPrefix = 'img_' + entry.id.replace(/[^a-zA-Z0-9]/g, '_');
    const avifSrcset = entry.widths.map((w) => `\${${varPrefix}_avif_${w}} ${w}w`).join(', ');
    const webpSrcset = entry.widths.map((w) => `\${${varPrefix}_webp_${w}} ${w}w`).join(', ');
    const fallbackSrcset = entry.widths.map((w) => `\${${varPrefix}_jpg_${w}} ${w}w`).join(', ');
    const viewerSrcset = entry.viewerWidths.map((w) => `\${${varPrefix}_webp_${w}} ${w}w`).join(', ');

    return [
      `${indent}src: ${varPrefix}_jpg_${entry.defaultWidth},`,
      `${indent}viewerSrc: ${varPrefix}_webp_${entry.viewerMaxW},`,
      `${indent}viewerSrcset: \`${viewerSrcset}\`,`,
      `${indent}avifSrcset: \`${avifSrcset}\`,`,
      `${indent}webpSrcset: \`${webpSrcset}\`,`,
      `${indent}fallbackSrcset: \`${fallbackSrcset}\`,`,
      `${indent}placeholder: ${JSON.stringify(entry.placeholder)},`,
      `${indent}width: ${entry.width},`,
      `${indent}height: ${entry.height},`,
    ];
  };

  // Export productImages (hero image keyed by slug, plus hero-showcase)
  lines.push('export const productImages: Record<string, ResponsiveImage> = {');
  const seenSlugs = new Set();
  for (const entry of manifestEntries) {
    if (entry.isHero && !seenSlugs.has(entry.slug)) {
      seenSlugs.add(entry.slug);
      lines.push(`  "${entry.slug}": {`);
      lines.push(...buildObjLines(entry, '    '));
      lines.push('  },');
    }
  }
  lines.push('};');
  lines.push('');

  // Export productGalleries (all slides in order keyed by product slug)
  lines.push('export const productGalleries: Record<string, ResponsiveImage[]> = {');
  const bySlug = new Map();
  for (const entry of manifestEntries) {
    if (!entry.isProduct) continue;
    if (!bySlug.has(entry.slug)) bySlug.set(entry.slug, []);
    bySlug.get(entry.slug).push(entry);
  }
  for (const [slug, items] of bySlug.entries()) {
    lines.push(`  "${slug}": [`);
    for (const entry of items) {
      lines.push('    {');
      lines.push(...buildObjLines(entry, '      '));
      lines.push('    },');
    }
    lines.push('  ],');
  }
  lines.push('};');
  lines.push('');

  fs.writeFileSync('src/data/product-images.ts', lines.join('\n'), 'utf-8');
  console.log('Generated src/data/product-images.ts successfully!');
}

async function optimizeLogo() {
  const logoSrc = path.join(ORIG_DIR, 'logo.png');
  if (!fs.existsSync(logoSrc)) return;

  const origStat = fs.statSync(logoSrc);
  const logoPngPath = path.join(ASSETS_DIR, 'logo.png');
  const logoWebpPath = path.join(ASSETS_DIR, 'logo.webp');
  const logoHero640 = path.join(ASSETS_DIR, 'logo-hero-640w.webp');
  const logoHero1280 = path.join(ASSETS_DIR, 'logo-hero-1280w.webp');

  if (!fs.existsSync(logoHero1280) || fs.statSync(logoHero1280).mtimeMs < origStat.mtimeMs) {
    fs.writeFileSync(logoHero1280, await sharp(logoSrc).resize(1280).webp({ quality: 85, effort: 6 }).toBuffer());
    fs.writeFileSync(logoHero640, await sharp(logoSrc).resize(640).webp({ quality: 85, effort: 6 }).toBuffer());
    fs.writeFileSync(logoWebpPath, await sharp(logoSrc).resize(400).webp({ quality: 85, effort: 6 }).toBuffer());
    fs.writeFileSync(logoPngPath, await sharp(logoSrc).resize(400).png({ compressionLevel: 9, effort: 10 }).toBuffer());
  }
}

async function optimize() {
  console.log('--- Optimizing images with Sharp ---');
  await optimizeLogo();

  const manifestEntries = [];
  const report = [];

  for (const slug of PRODUCT_SLUGS) {
    // Support both original-images/products/<slug> and original-images/<slug>
    let origFolder = path.join(PRODUCTS_ORIG_DIR, slug);
    if (!fs.existsSync(origFolder)) {
      origFolder = path.join(ORIG_DIR, slug);
    }
    if (!fs.existsSync(origFolder)) {
      console.warn(`Missing source folder for ${slug}`);
      continue;
    }

    const files = fs
      .readdirSync(origFolder)
      .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
      .sort((a, b) => extractSlideOrder(a) - extractSlideOrder(b));

    const targetDir = path.join(PRODUCTS_ASSETS_DIR, slug);

    // Clean any stale generated files in targetDir
    if (fs.existsSync(targetDir)) {
      const expectedPrefixes = new Set(files.map((f) => path.parse(f).name));
      for (const existing of fs.readdirSync(targetDir)) {
        if (existing.endsWith('.svg')) continue;
        const matchesAny = [...expectedPrefixes].some((prefix) => existing.startsWith(`${prefix}-`));
        if (!matchesAny) {
          fs.unlinkSync(path.join(targetDir, existing));
        }
      }
    }

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const origPath = path.join(origFolder, f);
      const baseName = path.parse(f).name;
      const meta = await sharp(origPath).rotate().metadata();
      const origSize = fs.statSync(origPath).size;

      const info = await processImageFile(origPath, targetDir, baseName, meta);

      manifestEntries.push({
        id: `${slug}_${i + 1}_${baseName}`,
        slug,
        isProduct: true,
        isHero: i === 0,
        destDir: `products/${slug}`,
        ...info,
      });

      const w480 = info.generatedSizes[480];
      const w640 = info.generatedSizes[640];
      const maxW = info.widths[info.widths.length - 1];
      const wMax = info.generatedSizes[maxW];

      report.push({
        file: `${slug}/${f}`,
        role: i === 0 ? 'HERO (Slide 1)' : `Slide ${i + 1}`,
        px: `${meta.width}x${meta.height}`,
        origKB: (origSize / 1024).toFixed(1),
        card480: w480 ? `${(w480.avif / 1024).toFixed(1)}/${(w480.webp / 1024).toFixed(1)} KB` : '-',
        detail640: w640 ? `${(w640.avif / 1024).toFixed(1)}/${(w640.webp / 1024).toFixed(1)} KB` : '-',
        maxWidth: `${maxW}w: ${(wMax.avif / 1024).toFixed(1)}/${(wMax.webp / 1024).toFixed(1)}/${(wMax.jpg / 1024).toFixed(1)} KB`,
      });
    }
  }

  // Also keep hero-showcase
  const heroShowcaseOrig = path.join(ORIG_DIR, 'hero', 'hardware-showcase.jpg');
  if (fs.existsSync(heroShowcaseOrig)) {
    const meta = await sharp(heroShowcaseOrig).rotate().metadata();
    const info = await processImageFile(
      heroShowcaseOrig,
      path.join(ASSETS_DIR, 'hero'),
      'hardware-showcase',
      meta
    );
    manifestEntries.push({
      id: 'hero_showcase',
      slug: 'hero-showcase',
      isProduct: false,
      isHero: true,
      destDir: 'hero',
      ...info,
    });
  }

  generateManifest(manifestEntries);

  console.log('\n================ IMAGE OPTIMIZATION SUMMARY ================');
  console.table(report);
}

optimize().catch((err) => {
  console.error(err);
  process.exit(1);
});
