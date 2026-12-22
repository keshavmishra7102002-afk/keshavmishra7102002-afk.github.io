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
  return applyWelcomeChanges(html, changes);
}

function applyWelcomeChanges(html, changes) {
  return changes.reduce((page, [before, after]) => {
    if (!page.includes(before)) throw new Error('Unexpected welcome animation source.');
    return page.replace(before, after);
  }, html);
}

// The uploaded HTML can be replaced by an updated standalone export without reapplying these edits.
function updateWelcomeJourney(html) {
  if (html.includes('function drawSaturn(sprite, size, seconds)')) return html;
  return applyWelcomeChanges(html, [
    [`      });
      const journey = createSpaceJourney(stage.querySelectorAll('[data-space-object]'), glowInterval, timePerObject, journeySeed);
      const welcomeStarts = [nextWelcome(850)];
      const surgeSchedules = [];
      const tidalPlanets = ['mars', 'neptune'].map(id => journey.byId.get(id)).filter(Boolean);
`, `      });
      const journey = createSpaceJourney(stage.querySelectorAll('[data-space-object]'), glowInterval, timePerObject, journeySeed);
      const welcomeStarts = [850];
      const surgeSchedules = [];
      const tidalPlanets = ['mars', 'neptune'].map(id => journey.byId.get(id)).filter(Boolean);
`],
    [`      }

      function drawFlyby(object, index, progress) {
        if (!object.image?.complete || !object.image.naturalWidth) return '';
`, `      }

      function drawSaturn(sprite, size, seconds) {
        const bands = [
          [.271, .022, '#ac9368ae'], [.299, .019, '#dbc18cce'], [.322, .023, '#c7aa74db'],
          [.351, .025, '#d9bd8de0'], [.379, .026, '#ead4abd9'], [.414, .036, '#cead75ca'],
          [.442, .018, '#aa875baa'],
        ];
        const tilt = .36 + .07 * Math.sin(seconds * .9);
        const aspect = .32 + .04 * Math.sin(seconds * 1.1);
        const globeCenter = -.006;
        const globeRadius = .195;
        const equator = .014;
        const turn = 2 * Math.PI;

        function paintRings(front) {
          const from = front ? 0 : Math.PI;
          const to = from + Math.PI;
          ctx.save();
          ctx.rotate(tilt);
          ctx.scale(1, aspect);
          for (const [radius, thickness, color] of bands) {
            ctx.beginPath();
            ctx.strokeStyle = color;
            ctx.lineWidth = thickness;
            ctx.arc(0, 0, radius, from, to);
            ctx.stroke();
          }

          // Move the brighter material around the ring plane at different speeds across the bands.
          for (let i = 0; i < 52; i += 1) {
            const spread = (i * 37 % 53) / 52;
            const radius = .269 + .174 * spread;
            const phase = (i * 2.399963 + seconds * (2.05 - .8 * spread)) % turn;
            if (phase < from || phase >= to) continue;
            ctx.beginPath();
            ctx.strokeStyle = i % 4 === 0 ? '#fff2c3c0' : '#f4d9a58a';
            ctx.lineWidth = .002 + .004 * (i % 3) / 2;
            ctx.arc(0, 0, radius, phase, Math.min(to, phase + .04 + .06 * spread));
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.save();
        ctx.scale(size, size);
        paintRings(false);
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, globeCenter, globeRadius, 0, turn);
        ctx.clip();
        ctx.fillStyle = '#9c8663';
        ctx.fillRect(-.25, -.25, .5, .5);

        // Use the unobscured half of the original globe. The animated rings are drawn separately.
        ctx.save();
        ctx.beginPath();
        ctx.rect(-.25, -.25, .5, .25 + equator);
        ctx.clip();
        ctx.drawImage(sprite, -.5, -.5, 1, 1);
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ctx.rect(-.25, equator, .5, .25);
        ctx.clip();
        ctx.translate(0, 2 * equator);
        ctx.scale(1, -1);
        ctx.drawImage(sprite, -.5, -.5, 1, 1);
        ctx.restore();
        const shade = ctx.createLinearGradient(0, equator, .035, equator + globeRadius);
        shade.addColorStop(0, '#17120d00');
        shade.addColorStop(1, '#17120d4a');
        ctx.fillStyle = shade;
        ctx.fillRect(-.25, equator, .5, globeRadius);
        ctx.restore();
        paintRings(true);
        ctx.restore();
      }

      function drawFlyby(object, index, progress) {
        if (!object.image?.complete || !object.image.naturalWidth) return '';
`],
    [`        }
        ctx.rotate(angle);
        ctx.drawImage(rotationFrame(object, progress), -spriteWidth / 2, -spriteHeight / 2, spriteWidth, spriteHeight);
        ctx.restore();
        return progress >= .29 ? object.name : '';
`, `        }
        ctx.rotate(angle);
        const sprite = rotationFrame(object, progress);
        if (object.id === 'saturn') drawSaturn(sprite, spriteWidth, progress * object.duration / 1000);
        else ctx.drawImage(sprite, -spriteWidth / 2, -spriteHeight / 2, spriteWidth, spriteHeight);
        ctx.restore();
        return progress >= .29 ? object.name : '';
`],
    [`      const sun = byId.get('sun');
      const chiron = byId.get('chiron');
      const fixed = [earth, galaxy, sun, chiron, ...landing];
      const catalog = [sun, ...shuffle(objects.filter(object => !fixed.includes(object)), 0)].filter(Boolean);
      const deferredFlybys = new Set(['uranus', 'neptune', 'europa']);
      const firstEarthAt = 135000;
      const earthInterval = 180000;
      const landingGap = 6000;
`, `      const sun = byId.get('sun');
      const chiron = byId.get('chiron');
      const planetChoices = ['callisto', 'ganymede', 'io', 'triton', 'saturn'];
      const featuredPlanet = shuffle(planetChoices, 7).find(id => byId.has(id));
      const opening = ['sun', 'halley', featuredPlanet, 'galaxy', 'burning-asteroid', 'black-hole', 'wormhole']
        .map(id => byId.get(id))
        .filter(Boolean);
      const fixed = [earth, galaxy, sun, chiron, ...landing];
      // Lead the later rotation with objects that did not appear in the opening.
      const seen = new Set(opening.map(object => object.id));
      const catalog = [sun, ...shuffle(objects.filter(object => !fixed.includes(object)), 0)]
        .filter(Boolean)
        .sort((a, b) => Number(seen.has(a.id)) - Number(seen.has(b.id)));
      const firstEarthAt = opening.reduce((time, object) => time + object.duration, 0);
      const earthInterval = 180000;
      const landingGap = 6000;
`],
    [`      const afterEarth = [earth, tribute, chiron && cruise(chironDelay), chiron].filter(Boolean);
      const postlude = afterEarth.reduce((sum, object) => sum + object.duration, 0);
      const endPadding = (glowInterval - postlude % glowInterval) % glowInterval;
      const firstDuration = firstEarthAt + postlude + endPadding;
      const routes = [];

`, `      const afterEarth = [earth, tribute, chiron && cruise(chironDelay), chiron].filter(Boolean);
      const postlude = afterEarth.reduce((sum, object) => sum + object.duration, 0);
      // Keep each lap aligned to the grid wave after the shorter opening.
      const firstDuration = Math.ceil((firstEarthAt + postlude) / glowInterval) * glowInterval;
      const endPadding = firstDuration - firstEarthAt - postlude;
      const routes = [];

`],
    [`        const startTime = lap === 0 ? 0 : firstDuration + (lap - 1) * earthInterval;
        let order = objects;
        if (earth) {
          const earthStart = firstEarthAt + lap * earthInterval - startTime;
          const requiredDuration = landing.reduce((sum, object) => sum + object.duration, galaxy?.duration ?? 0);
          let timeLeft = earthStart - landingGap - requiredDuration;
          const picks = [];
          // Send completed flybys to the back, leaving the deferred opening flybys available for later.
          while (timeLeft > 0) {
            const index = catalog.findIndex(object => object.duration <= timeLeft && (lap > 0 || !deferredFlybys.has(object.id)));
            if (index === -1) break;
            const [object] = catalog.splice(index, 1);
`, `        const startTime = lap === 0 ? 0 : firstDuration + (lap - 1) * earthInterval;
        let order = objects;
        if (earth && lap === 0) {
          order = [...opening, ...afterEarth, cruise(endPadding)].filter(object => object.duration > 0);
        } else if (earth) {
          const earthStart = firstEarthAt + lap * earthInterval - startTime;
          const requiredDuration = landing.reduce((sum, object) => sum + object.duration, galaxy?.duration ?? 0);
          let timeLeft = earthStart - landingGap - requiredDuration;
          const picks = [];
          // Send completed flybys to the back of the rotation.
          while (timeLeft > 0) {
            const index = catalog.findIndex(object => object.duration <= timeLeft);
            if (index === -1) break;
            const [object] = catalog.splice(index, 1);
`],
    [`          }
          catalog.push(...picks);
          const opening = lap === 0 ? picks.splice(0, 2) : [];
          if (galaxy) picks.push(galaxy);
          order = [...opening, ...shuffle(picks, lap + 1), cruise(timeLeft), ...landing,
            cruise(landingGap), ...afterEarth, cruise(endPadding)].filter(object => object.duration > 0);
        }
`, `          }
          catalog.push(...picks);
          if (galaxy) picks.push(galaxy);
          order = [...shuffle(picks, lap + 1), cruise(timeLeft), ...landing,
            cruise(landingGap), ...afterEarth, cruise(endPadding)].filter(object => object.duration > 0);
        }
`],
  ]);
}

// Keep the published portfolio in sync with the updated standalone export.
function updatePortfolioBio(html) {
  if (!html.includes('id="education"')) return html;
  return applyWelcomeChanges(html, [
    ["Keshav Dutt Mishra — University of Delhi student and independent developer building", "Keshav Dutt Mishra — Independent developer building"],
    ["\"description\":\"University of Delhi student and independent developer building", "\"description\":\"Independent developer building"],
    ["a University of Delhi student and independent developer.", "an independent developer."],
    ["a student at the University of Delhi and an independent developer.", "an independent developer."],
    ["        <a href=\"#education\">Education</a>\n", ""],
    ["        <dl class=\"facts\" id=\"education\">\n          <div><dt>Education</dt><dd>University of Delhi</dd></div>\n          <div><dt>Studying</dt><dd>Computer Applications &amp; History</dd></div>", "        <dl class=\"facts\">"],
    ["grid-template-columns: repeat(4, minmax(0, 1fr)); margin-top: 8px;", "grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 8px;"],
    ["      .facts { grid-template-columns: 1fr 1fr; }\n      .facts div { padding-inline: 12px; }\n      .facts div:nth-child(odd) { padding-left: 0; border-left: 0; }\n      .facts div:nth-child(n+3) { border-top: 1px solid #b7c3ad; }", "      .facts div { padding-inline: 12px; }\n      .facts div:first-child { padding-left: 0; }"],
    ["      .facts, .facts div:nth-child(n+3) { border-color: var(--rule); }\n", ""],
  ]);
}

function updateBookstallProject(html) {
  if (html.includes('id="bookstall-saathi"')) return html;
  const card = /<article class="project project--pao-aur-gao project--web"[^>]*>[\s\S]*?<\/article>/;
  const content = html.replace(card, () => "<article class=\"project project--bookstall-saathi project--web\" id=\"bookstall-saathi\" aria-labelledby=\"bookstall-saathi-heading\">\n          <div class=\"project-stage\">\n            <a class=\"walkthrough-cover\" href=\"bookstall-saathi-walkthrough.mp4\" data-walkthrough aria-haspopup=\"dialog\" aria-label=\"Play BookStall Saathi walkthrough, 8 minutes 41 seconds\">\n              <img alt=\"\" src=\"bookstall-saathi-cover.png\" width=\"550\" height=\"279\" loading=\"lazy\" decoding=\"async\">\n              <span class=\"walkthrough-duration\" aria-hidden=\"true\">8:41</span>\n            </a>\n          </div>\n          <div class=\"project-info\">\n            <div class=\"project-meta\"><span>Bookstall management</span><span class=\"project-status\">Live web app</span></div>\n            <h3 id=\"bookstall-saathi-heading\">BookStall Saathi</h3>\n            <p>A web app for volunteer bookstall teams to track inventory and sales, log purchases, plan stalls, and record volunteer attendance.</p>\n            <div class=\"project-actions\">\n              <a class=\"quiet-link\" href=\"https://bookstallsaathi.pages.dev/\" target=\"_blank\" rel=\"noopener noreferrer\">Visit BookStall Saathi</a>\n            </div>\n          </div>\n        </article>");
  if (content === html) throw new Error('Missing the old project card.');
  return applyWelcomeChanges(content, [
    [".project--pao-aur-gao", ".project--bookstall-saathi"],
    [".project--pao-aur-gao", ".project--bookstall-saathi"],
    ["  </style>\n</head>", "\n    .walkthrough-cover {\n      position: relative;\n      display: block;\n      width: 100%;\n      max-width: 534px;\n      aspect-ratio: 534 / 250;\n      container-type: inline-size;\n      align-self: center;\n      overflow: hidden;\n      border-radius: 4.5% / 9.6%;\n      background: #493763;\n    }\n    .walkthrough-cover img { position: absolute; top: -5.2%; left: -1.31%; width: 103%; max-width: none; height: auto; }\n    .walkthrough-duration {\n      position: absolute;\n      inset: 79.6% 3% 5.6% auto;\n      min-width: 11.5%;\n      display: grid;\n      place-items: center;\n      padding-inline: 3px;\n      border-radius: 1.8cqw;\n      background: #1b1525;\n      color: #fff;\n      font: 800 4.15cqw/1 var(--heading);\n      font-variant-numeric: tabular-nums;\n    }\n    .walkthrough-dialog { width: min(560px, calc(100% - 24px)); }\n    .walkthrough-dialog video { display: block; width: auto; max-width: 100%; max-height: 72vh; margin-inline: auto; }\n  </style>\n</head>"],
    ["<a href=\"https://paoaurgaowebsite.netlify.app/\" target=\"_blank\" rel=\"noopener noreferrer\">Pao Aur Gao</a>", "<a href=\"https://bookstallsaathi.pages.dev/\" target=\"_blank\" rel=\"noopener noreferrer\">BookStall Saathi</a>"],
    ["  <script>\n    function createGridRenderer", "  <dialog class=\"gallery walkthrough-dialog\" aria-labelledby=\"walkthrough-heading\">\n    <header>\n      <h2 id=\"walkthrough-heading\">BookStall Saathi walkthrough</h2>\n      <form method=\"dialog\"><button class=\"gallery-close\" aria-label=\"Close walkthrough\">Close</button></form>\n    </header>\n    <video controls playsinline preload=\"none\" aria-labelledby=\"walkthrough-heading\">\n      <source src=\"bookstall-saathi-walkthrough.mp4\" type=\"video/mp4\">\n      <a href=\"bookstall-saathi-walkthrough.mp4\">Open the walkthrough video</a>\n    </video>\n  </dialog>\n  <script>\n    function createGridRenderer"],
    ["    const navigation = [...document.querySelectorAll('nav a')].map(link => ({", "    const walkthroughLink = document.querySelector('[data-walkthrough]');\n    const walkthroughDialog = document.querySelector('.walkthrough-dialog');\n    const walkthroughVideo = walkthroughDialog.querySelector('video');\n\n    walkthroughLink.addEventListener('click', event => {\n      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||\n          typeof walkthroughDialog.showModal !== 'function') return;\n      event.preventDefault();\n      walkthroughDialog.showModal();\n      walkthroughVideo.play().catch(() => {});\n    });\n    walkthroughDialog.addEventListener('close', () => walkthroughVideo.pause());\n\n    const navigation = [...document.querySelectorAll('nav a')].map(link => ({"],
    ["    const gallery = document.querySelector('.gallery');", "    const gallery = document.querySelector('.gallery:not(.walkthrough-dialog)');"],
  ]);
}

function updatePortfolioMedia(html) {
  if (html.includes('class="bookstall-thumbnails"')) return html;
  return applyWelcomeChanges(html, [
    ["    .walkthrough-cover {", "    .bookstall-media { width: min(100%, 534px); display: grid; gap: 10px; margin-block: auto; }\n    .bookstall-thumbnails { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }\n    .bookstall-thumbnails button { display: block; min-width: 0; padding: 0; overflow: hidden; border: 1px solid var(--line); border-radius: 9px; background: var(--paper); cursor: pointer; }\n    .bookstall-thumbnails img { display: block; width: 100%; height: auto; }\n    .walkthrough-cover {"],
    ["            <a class=\"walkthrough-cover\" href=\"bookstall-saathi-walkthrough.mp4\" data-walkthrough aria-haspopup=\"dialog\" aria-label=\"Play BookStall Saathi walkthrough, 8 minutes 41 seconds\">\n              <img alt=\"\" src=\"bookstall-saathi-cover.png\" width=\"550\" height=\"279\" loading=\"lazy\" decoding=\"async\">\n              <span class=\"walkthrough-duration\" aria-hidden=\"true\">8:41</span>\n            </a>", "            <div class=\"bookstall-media\">\n              <a class=\"walkthrough-cover\" href=\"bookstall-saathi-walkthrough.mp4\" data-walkthrough aria-haspopup=\"dialog\" aria-label=\"Play BookStall Saathi walkthrough, 8 minutes 41 seconds\">\n                <img alt=\"\" src=\"bookstall-saathi-cover.png\" width=\"550\" height=\"279\" loading=\"lazy\" decoding=\"async\">\n                <span class=\"walkthrough-duration\" aria-hidden=\"true\">8:41</span>\n              </a>\n              <div class=\"bookstall-thumbnails\">\n                <button type=\"button\" data-gallery=\"bookstall-saathi\" data-index=\"0\" aria-haspopup=\"dialog\" aria-label=\"View BookStall Saathi desktop Home screenshot\"><img src=\"bookstall-saathi-desktop-home.png\" width=\"1440\" height=\"900\" alt=\"BookStall Saathi desktop demo workspace and upcoming bookstall\" data-caption=\"Desktop · Home\" data-picture-index=\"0\" loading=\"lazy\" decoding=\"async\"></button>\n                <button type=\"button\" data-gallery=\"bookstall-saathi\" data-index=\"1\" aria-haspopup=\"dialog\" aria-label=\"View BookStall Saathi desktop Central Stock screenshot\"><img src=\"bookstall-saathi-desktop-stock.png\" width=\"1440\" height=\"900\" alt=\"BookStall Saathi desktop inventory, stock filters, and book quantities\" data-caption=\"Desktop · Central Stock\" data-picture-index=\"1\" loading=\"lazy\" decoding=\"async\"></button>\n                <button type=\"button\" data-gallery=\"bookstall-saathi\" data-index=\"2\" aria-haspopup=\"dialog\" aria-label=\"View BookStall Saathi desktop Collections &amp; Distributions screenshot\"><img src=\"bookstall-saathi-desktop-collections.png\" width=\"1440\" height=\"900\" alt=\"BookStall Saathi desktop collection totals and sample transactions\" data-caption=\"Desktop · Collections &amp; Distributions\" data-picture-index=\"2\" loading=\"lazy\" decoding=\"async\"></button>\n              </div>\n              <div hidden>\n                <img src=\"bookstall-saathi-mobile-home.png\" width=\"780\" height=\"1688\" alt=\"BookStall Saathi mobile demo workspace and upcoming bookstall\" data-caption=\"Mobile · Home\" data-picture-index=\"3\" loading=\"lazy\" decoding=\"async\">\n                <img src=\"bookstall-saathi-mobile-stock.png\" width=\"780\" height=\"1688\" alt=\"BookStall Saathi mobile inventory and stock filters\" data-caption=\"Mobile · Central Stock\" data-picture-index=\"4\" loading=\"lazy\" decoding=\"async\">\n                <img src=\"bookstall-saathi-mobile-collections.png\" width=\"780\" height=\"1688\" alt=\"BookStall Saathi mobile collection totals and payment filters\" data-caption=\"Mobile · Collections &amp; Distributions\" data-picture-index=\"5\" loading=\"lazy\" decoding=\"async\">\n              </div>\n            </div>"],
    ["              <a class=\"quiet-link\" href=\"https://bookstallsaathi.pages.dev/\" target=\"_blank\" rel=\"noopener noreferrer\">Visit BookStall Saathi</a>", "              <button class=\"gallery-button quiet-link\" type=\"button\" data-gallery=\"bookstall-saathi\" aria-haspopup=\"dialog\">View 6 screenshots</button>\n              <a class=\"quiet-link\" href=\"https://bookstallsaathi.pages.dev/\" target=\"_blank\" rel=\"noopener noreferrer\">Visit BookStall Saathi</a>"],
    ["      function nextTributePause(after) {\n        const lap = journey.getLap(after);\n        const pauseIn = route => {\n          const tribute = route.encounters.find(scene => scene.kind === 'tribute');\n          if (!tribute) return Infinity;\n          const facingForwardAt = route.startTime + tribute.start + laikaTiming.returnEnd;\n          fillWelcomeStarts(facingForwardAt);\n          return welcomeStarts.find(start => start >= facingForwardAt) + welcomeSettlesAt;\n        };\n        const current = pauseIn(journey.getRoute(lap));\n        return current > after ? current : pauseIn(journey.getRoute(lap + 1));\n      }\n\n", ""],
    ["return { resize, render, seekWormhole, nextTributePause };", "return { resize, render, seekWormhole };"],
    ["    let hasPausedForTribute = false;\n    const tributePauseAt = gridRenderer.nextTributePause(0);\n", ""],
    ["    function renderGridFrame(now) {\n      let elapsed = gridElapsed(now);\n      if (!motionPreference.matches && !hasPausedForTribute && elapsed >= tributePauseAt) {\n        // Freeze the fully revealed welcome even if playback steps past the checkpoint.\n        elapsed = tributePauseAt;\n        pausedElapsed = elapsed;\n        motionStart = null;\n        hasPausedForTribute = true;\n        setPaused(true);\n      }\n      gridRenderer.render(elapsed, motionPreference.matches);\n    }", "    function renderGridFrame(now) {\n      gridRenderer.render(gridElapsed(now), motionPreference.matches);\n    }"],
  ]);
}

const source = updatePortfolioMedia(updateBookstallProject(updatePortfolioBio(updateWelcomeJourney(fitWelcomeCanvas(readFileSync('kdm.html', 'utf8')))))).replace(
  'data-space-object="burning-asteroid" data-name="Burning asteroid"',
  'data-space-object="burning-asteroid" data-name="Meteor"',
);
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
const bookstallMedia = [
  'bookstall-saathi-cover.png',
  'bookstall-saathi-walkthrough.mp4',
  'bookstall-saathi-desktop-home.png',
  'bookstall-saathi-desktop-stock.png',
  'bookstall-saathi-desktop-collections.png',
  'bookstall-saathi-mobile-home.png',
  'bookstall-saathi-mobile-stock.png',
  'bookstall-saathi-mobile-collections.png',
];
for (const media of bookstallMedia) {
  copyFileSync(media, output + '/' + media);
}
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
