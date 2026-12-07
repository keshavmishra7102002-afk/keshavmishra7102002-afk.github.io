import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const homepage = 'https://keshavmishra7102002-afk.github.io/';
const siteName = 'Keshav Dutt Mishra';
const previewFile = 'welcome-preview.jpg';
const previewUrl = new URL(previewFile, homepage).href;
const siteMetadata = [
  '  <link rel="canonical" href="' + homepage + '">',
  '  <link rel="icon" href="/favicon.png" type="image/png" sizes="64x64">',
  '  <meta property="og:site_name" content="' + siteName + '">',
  '  <meta property="og:image" content="' + previewUrl + '">',
  '  <meta property="og:image:alt" content="The portfolio welcome display, with stars above a blue perspective grid.">',
  '  <script type="application/ld+json">' + JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: homepage,
  }) + '</script>',
  '  <script type="application/ld+json">' + JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: homepage,
    primaryImageOfPage: previewUrl,
  }) + '</script>',
].join('\n');

const output = 'dist';
const assets = output + '/assets';
mkdirSync(assets, { recursive: true });

// Apply the welcome canvas fix when building the original single-file upload.
// Updated exports already contain the same renderer changes.
function fitWelcomeCanvas(source) {
  const html = source.replace(/\r\n/g, '\n');
  if (html.includes('function clearFrame(context)')) return html;
  const changes = [
    [`      mask-image: linear-gradient(#000 calc(100% - 5px * (1 - var(--grid-blackout, 0))), transparent);
`, ``],
    [`      let scale = 0;
      let hasRevealedEarth = false;`, `      let pixelRatio = 0;
      let hasRevealedEarth = false;`],
    [`      function resize() {
        if (!ctx) return;
        const nextWidth = canvas.clientWidth;
        const nextHeight = canvas.clientHeight;
        const nextScale = Math.min(window.devicePixelRatio || 1, 2);
        if (!nextWidth || !nextHeight || (width === nextWidth && height === nextHeight && scale === nextScale)) return;
        width = nextWidth;
        height = nextHeight;
        scale = nextScale;
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
      }
`, `      function resize() {
        if (!ctx) return;
        const { width: nextWidth, height: nextHeight } = canvas.getBoundingClientRect();
        const nextPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        if (!nextWidth || !nextHeight || (width === nextWidth && height === nextHeight && pixelRatio === nextPixelRatio)) return;
        width = nextWidth;
        height = nextHeight;
        pixelRatio = nextPixelRatio;
        canvas.width = Math.max(1, Math.round(width * pixelRatio));
        canvas.height = Math.max(1, Math.round(height * pixelRatio));
      }

      function clearFrame(context) {
        // Clear in backing pixels so a rounded edge cannot retain part of an earlier frame.
        context.resetTransform();
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      }
`],
    [`        dustContext.setTransform(scale, 0, 0, scale, 0, 0);
        dustContext.clearRect(0, 0, width, height);`, `        clearFrame(dustContext);`],
    [`        ctx.clearRect(0, 0, width, height);
        drawSky(elapsed, still, lens, descent, view);`, `        clearFrame(ctx);
        drawSky(elapsed, still, lens, descent, view);`],
  ];
  return changes.reduce((page, [before, after]) => {
    if (!page.includes(before)) throw new Error('Unexpected welcome canvas source.');
    return page.replace(before, after);
  }, html);
}

const source = fitWelcomeCanvas(readFileSync('kdm.html', 'utf8'));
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
)
  .replace(/<link\b(?=[^>]*\brel=["']icon["'])(?=[^>]*\bhref=["']data:image\/)[^>]*>\r?\n?/i, '')
  .replace('</head>', siteMetadata + '\n</head>');

if (Buffer.byteLength(html) >= 2_000_000) throw new Error('Homepage is above the Googlebot HTML limit.');
writeFileSync(output + '/index.html', html);
const previewImage = readFileSync(previewFile + '.base64', 'utf8');
writeFileSync(output + '/' + previewFile, Buffer.from(previewImage, 'base64'));
// 64×64 PNG export of the portfolio’s existing K favicon for Google Search.
writeFileSync(output + '/favicon.png', Buffer.from(`
iVBORw0KGgoAAAANSUhEUgAAAEAAAABABAMAAABYR2ztAAAAMFBMVEVMaXHJ0//H1f/H1f/D0fzH1f/H1f/H1f/H1f8V
IDqotd1FUW+Om8AoM09gbY5/jK9VF6t+AAAACHRSTlMAEsZH7510tw9FRqYAAAAJcEhZcwAACxMAAAsTAQCanBgA
AAGpSURBVEjHrZW/S8NQEMdTxbqKOjgqiGRUcOiqLl0EJ+lYBKGjY1abaI9adD5p6VpB97o7qGTsUv+C+ie4mbw0
L3fvvfRA/C6BvA937368O8/7V21c7taj4/ODkuPKBcy1t+Y6Xw5Aq7PvOPeBqG0RlQYwdUwvh2DohJ+vgKUz5iCw
gTZ1sg4O7RADvgsgJpbAqSsNNNzAjc4RlCjP1mYZcLTYg/ZR6iH3oWN4jt/STy+OP+d/thVQy4FXfMw+OJn/CRUQ
cOAecVDPa6rSCBz4LgwApMmscuAhMTDSv5oszwr4QPwqwkhvucWAHjMA1zQIBTwxAyqMFgW6U2YAblmiE+AFs1zQ
ZPsE6E8Rx6xpEqBOgAEiDikQGYDSyACAAQPDhwXEhg/TRT+9yGjBHd7TTI05QMMcqmr3eZgNXqxoWrRDlqiW0Q8/
iDOW6poB3FEfoVVugC5pOVVuo2FUz81ow1RN4JRUtOloWtWVtGm9oPxldfjDsRUuGh/F0xMfr/j85QEijiBxiHmr
0hgUB6k4ip3DnG8MaR3IC0VeSeJSk9eivFjl1fxH/QLmLP5ZieNYnAAAAABJRU5ErkJggg==
`, 'base64'));
// A sprite sheet contains several frames and makes a misleading search thumbnail.
const spriteSheets = new Set(
  (html.match(/<img\b[^>]*\bdata-spin-grid="(?:[2-9]|[1-9]\d+)"[^>]*>/g) ?? [])
    .map(tag => /\bsrc="(\/assets\/[^"]+)"/.exec(tag)?.[1])
    .filter(Boolean),
);
const robots = ['User-agent: *', 'Allow: /', ''];
if (spriteSheets.size > 0) {
  robots.push('User-agent: Googlebot', 'User-agent: Googlebot-Image');
  for (const path of spriteSheets) robots.push('Disallow: ' + path);
  robots.push('');
}
robots.push('Sitemap: ' + homepage + 'sitemap.xml', '');
writeFileSync(output + '/robots.txt', robots.join('\n'));
writeFileSync(output + '/sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  '  <url><loc>' + homepage + '</loc></url>\n</urlset>\n');
for (const file of readdirSync('.').filter(name => /^google[a-f0-9]+\.html$/.test(name))) {
  copyFileSync(file, output + '/' + file);
}
