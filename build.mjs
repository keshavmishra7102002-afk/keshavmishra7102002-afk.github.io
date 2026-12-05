import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const homepage = 'https://keshavmishra7102002-afk.github.io/';
const output = 'dist';
const assets = output + '/assets';
mkdirSync(assets, { recursive: true });

const source = readFileSync('kdm.html', 'utf8');
const html = source.replace(
  /data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})/g,
  (_, encoded) => {
    const image = Buffer.from(encoded, 'base64');
    const extension = image.toString('ascii', 8, 12) === 'WEBP' ? 'webp'
      : image.toString('hex', 0, 8) === '89504e470d0a1a0a' ? 'png'
      : image.toString('hex', 0, 3) === 'ffd8ff' ? 'jpg'
      : null;
    if (!extension) throw new Error('Embedded image has an unexpected format.');
    const name = createHash('sha256').update(image).digest('hex') + '.' + extension;
    writeFileSync(assets + '/' + name, image);
    return '/assets/' + name;
  },
).replace('</head>', '  <link rel="canonical" href="' + homepage + '">\n</head>');

if (Buffer.byteLength(html) >= 2_000_000) throw new Error('Homepage is above the Googlebot HTML limit.');
writeFileSync(output + '/index.html', html);
writeFileSync(output + '/robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + homepage + 'sitemap.xml\n');
writeFileSync(output + '/sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  '  <url><loc>' + homepage + '</loc></url>\n</urlset>\n');
for (const file of readdirSync('.').filter(name => /^google[a-f0-9]+\.html$/.test(name))) {
  copyFileSync(file, output + '/' + file);
}
