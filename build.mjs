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

const bookstallScreens = [
  ['desktop-home', 'Desktop · Home', 'BookStall Saathi desktop demo workspace and upcoming bookstall'],
  ['desktop-stock', 'Desktop · Central Stock', 'BookStall Saathi desktop inventory, stock filters, and book quantities'],
  ['desktop-collections', 'Desktop · Collections &amp; Distributions', 'BookStall Saathi desktop collection totals and sample transactions'],
  ['mobile-home', 'Mobile · Home', 'BookStall Saathi mobile demo workspace and upcoming bookstall'],
  ['mobile-stock', 'Mobile · Central Stock', 'BookStall Saathi mobile inventory and stock filters'],
  ['mobile-collections', 'Mobile · Collections &amp; Distributions', 'BookStall Saathi mobile collection totals and payment filters'],
];

function updateBookstallProject(html) {
  if (html.includes('data-play-gallery-video')) return html;
  const hadFramedPreview = html.includes('class="showcase showcase--web bookstall-showcase"');
  const images = bookstallScreens.map(([file, caption, alt], index) => {
    const dimensions = file.startsWith('desktop') ? 'width="1440" height="900"' : 'width="780" height="1688"';
    return `<img src="bookstall-saathi-${file}.png" ${dimensions} alt="${alt}" data-caption="${caption}" data-picture-index="${index}" loading="lazy" decoding="async">`;
  });
  const frame = index => {
    const [, caption] = bookstallScreens[index];
    return `<button class="screenshot" type="button" data-gallery="bookstall-saathi" data-index="${index}" aria-haspopup="dialog" aria-label="View BookStall Saathi screenshot · ${caption}">${images[index]}</button>`;
  };
  const card = /<article class="project project--(?:pao-aur-gao|bookstall-saathi) project--web"[^>]*>[\s\S]*?<\/article>/;
  const content = html.replace(card, () => `<article class="project project--bookstall-saathi project--web" id="bookstall-saathi" aria-labelledby="bookstall-saathi-heading">
          <div class="project-stage">
            <div class="showcase showcase--web bookstall-showcase">
              ${frame(0)}
              ${frame(3)}
            </div>
          </div>
          <div hidden>
            ${[1, 2, 4, 5].map(index => images[index]).join('\n            ')}
            <img src="bookstall-saathi-walkthrough-preview.jpg" data-preview-desktop="bookstall-saathi-walkthrough-desktop.jpg" data-video="bookstall-saathi-walkthrough-457.mp4" data-caption="Walkthrough · 4:57" data-picture-index="6" alt="BookStall Saathi walkthrough preview" loading="lazy" decoding="async">
          </div>
          <div class="project-info">
            <div class="project-meta"><span>Bookstall management</span><span class="project-status">Live web app</span></div>
            <h3 id="bookstall-saathi-heading">BookStall Saathi</h3>
            <p>A web app for volunteer bookstall teams to track inventory and sales, log purchases, plan stalls, and record volunteer attendance.</p>
            <div class="project-actions">
              <button class="gallery-button quiet-link" type="button" data-gallery="bookstall-saathi" aria-haspopup="dialog">View gallery (7)</button>
              <button class="gallery-button quiet-link" type="button" data-gallery="bookstall-saathi" data-index="6" data-play-gallery-video aria-haspopup="dialog">Watch walkthrough · 4:57</button>
              <a class="quiet-link" href="https://bookstallsaathi.pages.dev/" target="_blank" rel="noopener noreferrer">Visit BookStall Saathi</a>
            </div>
          </div>
        </article>`);
  if (content === html) throw new Error('Missing the BookStall Saathi project card.');

  if (hadFramedPreview) return content;

  // Also accept a standalone export from before the framed previews.
  return content.replaceAll('.project--pao-aur-gao', '.project--bookstall-saathi')
    .replace('<a href="https://paoaurgaowebsite.netlify.app/" target="_blank" rel="noopener noreferrer">Pao Aur Gao</a>',
      '<a href="https://bookstallsaathi.pages.dev/" target="_blank" rel="noopener noreferrer">BookStall Saathi</a>')
    .replace(/    \.(?:bookstall-media|walkthrough-cover) \{[\s\S]*?(?=  <\/style>)/, '')
    .replace('  </style>',
      '    .showcase--web .screenshot:first-child { border-width: 3px; }\n' +
      '    .showcase--web .screenshot + .screenshot, .showcase--phones .screenshot { border-width: 2px; }\n' +
      '    .bookstall-showcase .screenshot:first-child { aspect-ratio: 1.6; }\n    .bookstall-showcase .screenshot + .screenshot { z-index: 3; aspect-ratio: 780 / 1688; }\n  </style>')
    .replace(/  <dialog class="gallery walkthrough-dialog"[\s\S]*?<\/dialog>\r?\n/, '')
    .replace(/    const walkthroughLink = [\s\S]*?(?=    const navigation = )/, '')
    .replace(".gallery:not(.walkthrough-dialog)", ".gallery");
}

function updateProjectGallery(html) {
  if (html.includes('const galleryVideo = gallery.querySelector')) return html;
  // Older standalone exports already have the former phone-only rotation.
  html = html.replace(/\n    const phonePreviewPictures = new Map\(\);[\s\S]*?(?=\n    const galleryTitle =)/, '');
  html = applyWelcomeChanges(html, [
    [`    const gallery = document.querySelector('.gallery');`, `    const gallery = document.querySelector('.gallery');
    const previewPictures = new Map();
    let inlineWalkthrough;

    function getProjectPictures(project) {
      const rotatingPictures = previewPictures.get(project);
      return rotatingPictures || [...project.querySelectorAll('img[data-caption]')]
        .sort((first, second) => Number(first.dataset.pictureIndex) - Number(second.dataset.pictureIndex));
    }

    const projectPreviews = new Map();
    const visibleProjectPreviews = new Set();
    const pointerCanHover = window.matchMedia('(hover: hover)');
    const projectPreviewObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visibleProjectPreviews.add(entry.target);
        else visibleProjectPreviews.delete(entry.target);
      }
    }, { threshold: 0.25 });

    for (const showcase of document.querySelectorAll('.showcase--phones, .bookstall-showcase')) {
      const project = showcase.closest('.project');
      const pictures = getProjectPictures(project).map(image => ({
        src: image.currentSrc || image.src,
        alt: image.alt,
        caption: image.dataset.caption,
        desktopPreview: image.dataset.previewDesktop ? new URL(image.dataset.previewDesktop, document.baseURI).href : '',
        video: image.dataset.video ? new URL(image.dataset.video, document.baseURI).href : ''
      }));
      const frames = [...showcase.querySelectorAll('button.screenshot')];
      if (pictures.length <= frames.length) continue;
      previewPictures.set(project, pictures);
      const sequence = showcase.classList.contains('bookstall-showcase')
        ? [[0, 3], [1, 4], [2, 5], [6, 6]]
        : pictures.map((_, offset) => frames.map((_, index) => (offset + index) % pictures.length));
      projectPreviews.set(showcase, { frames, pictures, sequence, offset: 0, loading: false });
      projectPreviewObserver.observe(showcase);
    }

    function canRotatePreview(showcase) {
      if (!visibleProjectPreviews.has(showcase) || document.hidden || motionPreference.matches ||
          gallery.open || inlineWalkthrough?.showcase === showcase) return false;
      if (showcase.classList.contains('bookstall-showcase')) return true;
      return !showcase.matches(':focus-within') &&
        !(pointerCanHover.matches && showcase.matches(':hover'));
    }

    function playWalkthroughInFrame(button, picture) {
      // Use the same player if the other frame is selected while the video is open.
      if (inlineWalkthrough) {
        inlineWalkthrough.video.focus({ preventScroll: true });
        inlineWalkthrough.video.play().catch(() => {});
        return;
      }
      const showcase = button.closest('.bookstall-showcase');
      const video = document.createElement('video');
      video.className = 'inline-walkthrough';
      video.controls = true;
      video.playsInline = true;
      video.poster = picture.src;
      video.src = picture.video;
      video.setAttribute('aria-label', 'BookStall Saathi walkthrough');

      function positionPlayer() {
        video.style.left = button.offsetLeft + 'px';
        video.style.top = button.offsetTop + 'px';
        video.style.width = button.offsetWidth + 'px';
        video.style.height = button.offsetHeight + 'px';
        video.style.borderRadius = getComputedStyle(button).borderRadius;
      }

      let resumeTimer;
      function resumePreviews() {
        if (document.fullscreenElement === video) return;
        clearTimeout(resumeTimer);
        observer.disconnect();
        inlineWalkthrough = null;
        video.remove();
        button.disabled = false;
        advanceProjectPreview(showcase);
      }

      function scheduleResume() {
        clearTimeout(resumeTimer);
        resumeTimer = window.setTimeout(resumePreviews, 5000);
      }

      const observer = new ResizeObserver(positionPlayer);
      inlineWalkthrough = { showcase, video, finish: resumePreviews };
      showcase.append(video);
      button.disabled = true;
      positionPlayer();
      observer.observe(showcase);
      video.addEventListener('play', () => clearTimeout(resumeTimer));
      video.addEventListener('pause', scheduleResume);
      video.addEventListener('ended', scheduleResume);
      video.addEventListener('error', resumePreviews);
      video.addEventListener('keydown', event => {
        if (event.key === 'Escape') resumePreviews();
      });
      video.focus({ preventScroll: true });
      video.play().catch(scheduleResume);
    }

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && inlineWalkthrough?.video.paused) inlineWalkthrough.finish();
    });

    async function advanceProjectPreview(showcase) {
      const preview = projectPreviews.get(showcase);
      if (preview.loading || !canRotatePreview(showcase)) return;
      const offset = (preview.offset + 1) % preview.sequence.length;
      const slides = preview.sequence[offset].map((index, position) => {
        const picture = preview.pictures[index];
        return { picture, index, src: position === 0 && picture.desktopPreview || picture.src };
      });
      preview.loading = true;
      try {
        await Promise.all(slides.map(slide => {
          const image = new Image();
          image.src = slide.src;
          return image.decode();
        }));
        if (!canRotatePreview(showcase)) return;
        preview.frames.forEach((button, position) => {
          const { picture, index, src } = slides[position];
          const image = button.querySelector('img');
          image.src = src;
          image.alt = picture.alt;
          button.dataset.index = index;
          button.toggleAttribute('data-video-preview', Boolean(picture.video));
          button.setAttribute('aria-label', picture.video ? 'Play BookStall Saathi walkthrough · 4:57' : 'View screenshot · ' + picture.caption);
        });
        preview.offset = offset;
      } catch {
        // Leave the current screenshots visible if a replacement cannot be loaded.
      } finally {
        preview.loading = false;
      }
    }

    if (projectPreviews.size) {
      window.setInterval(() => {
        for (const showcase of visibleProjectPreviews) advanceProjectPreview(showcase);
      }, 5000);
    }`],
    [`        pictures = [...project.querySelectorAll('img[data-caption]')]
          .sort((first, second) => Number(first.dataset.pictureIndex) - Number(second.dataset.pictureIndex));`,
      `        pictures = getProjectPictures(project);`],
  ].filter(([before]) => html.includes(before)));
  return applyWelcomeChanges(html, [
    ['  </style>', `
    .gallery-figure video { max-width: 100%; max-height: 65vh; max-height: 65dvh; border-radius: 6px; }
    .gallery-figure :is(video, .gallery-stage)[hidden] { display: none; }
    .bookstall-showcase .screenshot img { position: absolute; inset: 0; display: block; }
    .bookstall-showcase .screenshot:disabled { opacity: 0; }
    .bookstall-showcase .inline-walkthrough { position: absolute; z-index: 4; object-fit: contain; background: #0a0810; }
    .bookstall-showcase [data-video-preview]:first-child img { object-fit: cover; }
    .bookstall-showcase [data-video-preview]:last-child::before,
    .bookstall-showcase [data-video-preview]:last-child::after {
      position: absolute;
      z-index: 1;
      background: #231936ed;
      color: #fff;
      pointer-events: none;
    }
    .bookstall-showcase [data-video-preview]:last-child::before {
      content: '▶';
      inset: 50% auto auto 50%;
      transform: translate(-50%, -50%);
      display: grid;
      place-items: center;
      width: 50%;
      aspect-ratio: 1;
      border: 1px solid #ffffffbd;
      border-radius: 50%;
      font-size: clamp(10px, 1.6vw, 18px);
    }
    .bookstall-showcase [data-video-preview]:last-child::after {
      content: '4:57';
      right: 3px;
      bottom: 4px;
      padding: 1px 4px;
      border-radius: 4px;
      line-height: 1.3;
      font: 700 .7rem/1.3 var(--heading);
    }
  </style>`],
    ['      <figure class="gallery-figure">\n', '      <figure class="gallery-figure">\n        <video controls playsinline preload="none" hidden aria-label="BookStall Saathi walkthrough"></video>\n'],
    ["    const galleryImage = gallery.querySelector('img');", "    const galleryImage = gallery.querySelector('img');\n    const galleryStage = gallery.querySelector('.gallery-stage');\n    const galleryVideo = gallery.querySelector('video');"],
    [`      galleryImage.alt = picture.alt;
      galleryImage.src = picture.currentSrc || picture.src;
      galleryCaption.textContent = picture.dataset.caption;`, `      galleryVideo.pause();
      galleryVideo.hidden = !picture.video;
      galleryStage.hidden = Boolean(picture.video);
      if (picture.video) {
        galleryVideo.poster = picture.src;
        galleryVideo.src = picture.video;
      } else {
        galleryVideo.removeAttribute('src');
        galleryVideo.load();
        galleryImage.alt = picture.alt;
        galleryImage.src = picture.currentSrc || picture.src;
      }
      galleryCaption.textContent = picture.caption || picture.dataset.caption;`],
    [`        galleryTitle.textContent = project.querySelector('h3').textContent;`, `        if (button.hasAttribute('data-video-preview')) {
          playWalkthroughInFrame(button, pictures[Number(button.dataset.index)]);
          return;
        }
        inlineWalkthrough?.finish();
        galleryTitle.textContent = project.querySelector('h3').textContent;`],
    [`        gallery.showModal();`, `        gallery.showModal();
        if (button.hasAttribute('data-play-gallery-video') && !galleryVideo.hidden) {
          galleryVideo.play().catch(() => {});
        }`],
    [`    gallery.addEventListener('close', () => galleryImage.removeAttribute('src'));`, `    gallery.addEventListener('close', () => {
      galleryImage.removeAttribute('src');
      galleryVideo.pause();
      galleryVideo.removeAttribute('src');
      galleryVideo.load();
    });`],
    [`      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {`, `      if (event.target !== galleryVideo && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {`],
  ]);
}


function keepWelcomePlaying(html) {
  if (!html.includes('function nextTributePause(after)')) return html;
  return applyWelcomeChanges(html, [
    ["      function nextTributePause(after) {\n        const lap = journey.getLap(after);\n        const pauseIn = route => {\n          const tribute = route.encounters.find(scene => scene.kind === 'tribute');\n          if (!tribute) return Infinity;\n          const facingForwardAt = route.startTime + tribute.start + laikaTiming.returnEnd;\n          fillWelcomeStarts(facingForwardAt);\n          return welcomeStarts.find(start => start >= facingForwardAt) + welcomeSettlesAt;\n        };\n        const current = pauseIn(journey.getRoute(lap));\n        return current > after ? current : pauseIn(journey.getRoute(lap + 1));\n      }\n\n", ""],
    ["return { resize, render, seekWormhole, nextTributePause };", "return { resize, render, seekWormhole };"],
    ["    let hasPausedForTribute = false;\n    const tributePauseAt = gridRenderer.nextTributePause(0);\n", ""],
    ["    function renderGridFrame(now) {\n      let elapsed = gridElapsed(now);\n      if (!motionPreference.matches && !hasPausedForTribute && elapsed >= tributePauseAt) {\n        // Freeze the fully revealed welcome even if playback steps past the checkpoint.\n        elapsed = tributePauseAt;\n        pausedElapsed = elapsed;\n        motionStart = null;\n        hasPausedForTribute = true;\n        setPaused(true);\n      }\n      gridRenderer.render(elapsed, motionPreference.matches);\n    }", "    function renderGridFrame(now) {\n      gridRenderer.render(gridElapsed(now), motionPreference.matches);\n    }"],
  ]);
}

function stabilizeBookstallPreviews(html) {
  if (html.includes('--bookstall-stage-height')) return html;
  return applyWelcomeChanges(html, [
    [`    .bookstall-showcase .screenshot:first-child { aspect-ratio: 1.6; }`, `    .bookstall-showcase {
      --bookstall-stage-height: calc(var(--original-stage-height) * 1.16);
      position: absolute;
      inset: 0;
      width: auto;
      height: auto;
      padding: 0;
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(0, 1fr);
    }
    .bookstall-showcase .screenshot:first-child {
      width: min(88%, calc((var(--bookstall-stage-height) - 32px) * 1.6));
      aspect-ratio: 8 / 5;
    }
    .bookstall-showcase .screenshot + .screenshot {
      right: max(9px, calc((100% - (var(--bookstall-stage-height) - 32px) * 1.6) / 2 - 12px));
    }`],
    [`        await Promise.all(slides.map(slide => {
          const image = new Image();
          image.src = slide.src;
          return image.decode();
        }));`, `        const nextImages = await Promise.all(slides.map(async ({ picture, src }) => {
          const image = new Image();
          image.alt = picture.alt;
          image.src = src;
          await image.decode();
          return image;
        }));`],
    [`          const { picture, index, src } = slides[position];
          const image = button.querySelector('img');
          image.src = src;
          image.alt = picture.alt;`, `          const { picture, index } = slides[position];
          button.querySelector('img').replaceWith(nextImages[position]);`],
  ]).replace(/(<div class="showcase showcase--web bookstall-showcase">[\s\S]*?<\/div>)/, stage =>
    stage.replaceAll('loading="lazy"', 'loading="eager"'));
}

const pageSource = fitWelcomeCanvas(readFileSync('kdm.html', 'utf8'));
const source = stabilizeBookstallPreviews(updateProjectGallery(keepWelcomePlaying(updateBookstallProject(updatePortfolioBio(updateWelcomeJourney(pageSource)))))).replace(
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
  'bookstall-saathi-walkthrough-457.mp4',
  'bookstall-saathi-walkthrough-preview.jpg',
  'bookstall-saathi-walkthrough-desktop.jpg',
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
