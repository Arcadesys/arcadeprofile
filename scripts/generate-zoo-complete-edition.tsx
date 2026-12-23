import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { put } from '@vercel/blob';

import { ZOO_CHAPTERS } from '@/lib/zoo-collection';
import { renderZooCompleteEditionPdf } from '@/lib/zoo-complete-edition';

const localUrl = '/editions/it-takes-a-zoo-complete.pdf';
const outputPath = path.join(process.cwd(), 'public', 'editions', 'it-takes-a-zoo-complete.pdf');
const manifestPath = path.join(process.cwd(), 'data', 'zoo-collection-assets.json');
const pdf = await renderZooCompleteEditionPdf();
const sha256 = createHash('sha256').update(pdf).digest('hex');

const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as Record<string, unknown>;
let url = localUrl;

if (process.argv.includes('--upload')) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error('BLOB_READ_WRITE_TOKEN is required for --upload.');
  const blob = await put(
    `collections/it-takes-a-zoo/complete/${sha256}/it-takes-a-zoo-complete.pdf`,
    pdf,
    { access: 'public', addRandomSuffix: false, contentType: 'application/pdf' },
  );
  url = blob.url;
}

const edition = { url, sha256, bytes: pdf.byteLength, chapterCount: ZOO_CHAPTERS.length };
manifest.completeEdition = edition;
await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, pdf);
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ output: path.relative(process.cwd(), outputPath), ...edition }));
