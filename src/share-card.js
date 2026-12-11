// The tall picture a player shares (Keli, 2026-12-10): their painting, which of the ten they are, the shape of their
// life curve and a QR code back to the site. It is drawn on a canvas so it can be saved as an image, in the page's
// language. The birthday and birthplace are left off on purpose: the picture may travel far.
const ShareCard = (() => {
  const WIDTH = 1080;
  const HEIGHT = 1920; // a phone screen's shape, for stories and 小红书
  const MARGIN = 80;
  const SITE_URL = "https://keliz222.github.io/life-curve/"; // the QR code opens the live site, even from a test copy
  const PAPER = "#efe8d6";
  const MUTED = "#b4ab98";
  const GOOD = "#8fbfa6"; // the curve's colors on the site
  const HARD = "#e2a085";
  const SANS = '"Noto Sans SC", "PingFang SC", -apple-system, sans-serif';
  const SERIF = '"Noto Serif SC", "Songti SC", serif';
  const ART_HEIGHT = 1150; // the painting's part of the picture, fading into the ground below it
  const CURVE = { top: 1420, height: 270, left: MARGIN + 50, width: WIDTH - 2 * MARGIN - 60 };
  const SMOOTHING_PASSES = 3; // softens year-to-year jitter so the curve reads as a few big hills and valleys

  // Each year's score averaged with its neighbors, a few times over. The ends are kept in place.
  function smoothed(scores) {
    let values = scores.slice();
    for (let pass = 0; pass < SMOOTHING_PASSES; pass++) {
      values = values.map((v, i) => (values[Math.max(0, i - 1)] + 2 * v + values[Math.min(values.length - 1, i + 1)]) / 4);
    }
    return values;
  }

  // Text shrunk, if needed, so it fits `maxWidth`.
  function fitText(context, text, x, y, size, maxWidth, family, weight = 400) {
    let fontSize = size;
    context.font = `${weight} ${fontSize}px ${family}`;
    while (context.measureText(text).width > maxWidth && fontSize > 10) {
      fontSize -= 1;
      context.font = `${weight} ${fontSize}px ${family}`;
    }
    context.fillText(text, x, y);
  }

  function roundedRect(context, x, y, width, height, radius) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
  }

  function drawArt(context, art, colors) {
    context.fillStyle = colors.ground;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    if (art) {
      // Cover the top part, a little above center so the subject sits clear of the words below it.
      const scale = Math.max(WIDTH / art.naturalWidth, ART_HEIGHT / art.naturalHeight);
      const width = art.naturalWidth * scale;
      const height = art.naturalHeight * scale;
      context.drawImage(art, (WIDTH - width) / 2, (ART_HEIGHT - height) * 0.3 - 70, width, height);
    }
    const fade = context.createLinearGradient(0, 0, 0, ART_HEIGHT + 20);
    fade.addColorStop(0, `${colors.ground}d9`);
    fade.addColorStop(0.16, `${colors.ground}00`);
    fade.addColorStop(0.55, `${colors.ground}00`);
    fade.addColorStop(0.96, colors.ground);
    context.fillStyle = fade;
    context.fillRect(0, 0, WIDTH, ART_HEIGHT + 20);
    context.fillStyle = colors.ground;
    context.fillRect(0, ART_HEIGHT + 19, WIDTH, HEIGHT);
  }

  function drawHeader(context, colors, language) {
    context.textBaseline = "alphabetic";
    context.textAlign = "left";
    context.fillStyle = colors.light;
    context.font = `900 46px ${SERIF}`;
    context.fillText(I18n.t("share.brand", {}, language), MARGIN, 112);
    context.textAlign = "right";
    context.fillStyle = MUTED;
    context.font = `400 28px ${SANS}`;
    context.fillText(I18n.t("share.brandNote", {}, language), WIDTH - MARGIN, 108);
    context.textAlign = "left";
  }

  function drawName(context, stem, colors, language) {
    const profile = Characters.profile(stem, language);
    const baziName = Characters.PROFILES[stem].baziName;
    context.fillStyle = MUTED;
    context.font = `400 38px ${SANS}`;
    context.fillText(I18n.t("share.lead", {}, language), MARGIN, 836);
    context.fillStyle = colors.light;
    context.font = `900 136px ${SERIF}`;
    context.fillText(baziName, MARGIN, 990);
    const nameX = MARGIN + context.measureText(baziName).width + 24;
    context.fillStyle = PAPER;
    fitText(context, profile.name, nameX, 984, 72, WIDTH - MARGIN - nameX, language === "zh" ? SERIF : SANS, 700);
    fitText(context, profile.tagline, MARGIN, 1068, 48, WIDTH - 2 * MARGIN, SERIF, 600);
  }

  // All ten, with the player's own lit, so a stranger sees this is one of ten and wonders which they'd be.
  function drawTen(context, stem, colors, language) {
    const gap = 8;
    const cell = (WIDTH - 2 * MARGIN - gap * 9) / 10;
    Characters.STEMS.forEach((each, i) => {
      const x = MARGIN + i * (cell + gap);
      const mine = each === stem;
      context.fillStyle = mine ? colors.light : "rgba(239, 232, 214, 0.07)";
      roundedRect(context, x, 1200, cell, 104, 12);
      context.fill();
      context.fillStyle = mine ? colors.ground : "#8f8a7e";
      context.textAlign = "center";
      context.font = `600 40px ${SERIF}`;
      context.fillText(each, x + cell / 2, 1252);
      const name = Characters.profile(each, language).name.replace(/^The /, "");
      fitText(context, name, x + cell / 2, 1288, 20, cell - 8, SANS);
    });
    context.textAlign = "left";
  }

  // The life curve as on the site, with its ages and which way is good, but no years or scores.
  function drawCurve(context, scores, language) {
    context.fillStyle = PAPER;
    context.font = `600 34px ${SANS}`;
    const title = I18n.t("share.curveTitle", {}, language);
    context.fillText(title, MARGIN, 1390);
    const titleWidth = context.measureText(title).width;
    context.fillStyle = MUTED;
    fitText(context, I18n.t("share.curveNote", {}, language), MARGIN + titleWidth + 16, 1390, 26,
      WIDTH - 2 * MARGIN - titleWidth - 16, SANS);

    const { top, height, left, width } = CURVE;
    const plotTop = top + 10;
    const plotHeight = height - 60;
    const y = (score) => plotTop + plotHeight - ((Math.min(95, Math.max(10, score)) - 10) / 85) * plotHeight;
    const middle = y(50);
    const values = smoothed(scores);
    const points = values.map((score, i) => [left + (i * width) / (values.length - 1), y(score)]);
    const line = new Path2D();
    points.forEach(([px, py], i) => (i ? line.lineTo(px, py) : line.moveTo(px, py)));
    const area = new Path2D(line);
    area.lineTo(left + width, middle);
    area.lineTo(left, middle);
    area.closePath();

    // Above the middle in green, below in red, by clipping the same shapes twice.
    for (const [color, clipTop, clipBottom] of [[GOOD, 0, middle], [HARD, middle, HEIGHT]]) {
      context.save();
      context.beginPath();
      context.rect(0, clipTop, WIDTH, clipBottom - clipTop);
      context.clip();
      context.fillStyle = `${color}59`;
      context.fill(area);
      context.strokeStyle = color;
      context.lineWidth = 5;
      context.lineJoin = "round";
      context.stroke(line);
      context.restore();
    }
    context.save();
    context.setLineDash([6, 8]);
    context.strokeStyle = "rgba(239, 232, 214, 0.35)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(left, middle);
    context.lineTo(left + width, middle);
    context.stroke();
    context.restore();

    context.font = `400 28px ${SANS}`;
    context.fillStyle = GOOD;
    context.fillText(I18n.t("share.good", {}, language), MARGIN, plotTop + 30);
    context.fillStyle = HARD;
    context.fillText(I18n.t("share.hard", {}, language), MARGIN, plotTop + plotHeight);
    context.fillStyle = MUTED;
    context.font = `400 24px ${SANS}`;
    for (const age of [0, 20, 40, 60, 80, 100]) {
      context.textAlign = age === 100 ? "right" : "center";
      context.fillText(I18n.t("share.age", { age }, language), left + (age / 100) * width, top + height - 8);
    }
    context.textAlign = "left";
  }

  function drawQr(context, x, y, size) {
    const qr = qrcode(0, "M");
    qr.addData(SITE_URL);
    qr.make();
    const count = qr.getModuleCount();
    const padding = 10;
    context.fillStyle = PAPER;
    roundedRect(context, x, y, size, size, 14);
    context.fill();
    const module = (size - 2 * padding) / count;
    context.fillStyle = "#16181c";
    for (let row = 0; row < count; row++) {
      for (let column = 0; column < count; column++) {
        // A hair of overlap so no seams show between the squares.
        if (qr.isDark(row, column)) {
          context.fillRect(x + padding + column * module, y + padding + row * module, module + 0.5, module + 0.5);
        }
      }
    }
  }

  function drawFooter(context, language) {
    const size = 150;
    const top = HEIGHT - 56 - size;
    drawQr(context, MARGIN, top, size);
    const textX = MARGIN + size + 36;
    context.fillStyle = PAPER;
    fitText(context, I18n.t("share.ask", {}, language), textX, top + 78, 46, WIDTH - MARGIN - textX, SANS, 600);
    context.fillStyle = MUTED;
    fitText(context, I18n.t("share.scan", {}, language), textX, top + 122, 26, WIDTH - MARGIN - textX, SANS);
  }

  // Draws the whole picture on `canvas`. `art` is the loaded painting, or null to leave it out.
  function draw(canvas, { stem, scores, language, art }) {
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext("2d");
    const colors = Characters.COLORS[stem];
    drawArt(context, art, colors);
    drawHeader(context, colors, language);
    drawName(context, stem, colors, language);
    drawTen(context, stem, colors, language);
    drawCurve(context, scores, language);
    drawFooter(context, language);
    return canvas;
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Couldn't load ${src}`));
      image.src = src;
    });
  }

  // The finished picture as a PNG, once the painting and the web fonts are in.
  async function make({ stem, scores, language }) {
    const art = await loadImage(Characters.PAINTINGS[stem].card.file);
    await Promise.all([
      document.fonts.load(`900 136px "Noto Serif SC"`, Characters.PROFILES[stem].baziName),
      document.fonts.load(`600 48px "Noto Serif SC"`, Characters.profile(stem, language).tagline),
      document.fonts.load(`400 28px "Noto Sans SC"`, I18n.t("share.scan", {}, language)),
    ]).catch(() => {}); // without the web fonts the system's fonts are used, which still read fine
    const canvas = draw(document.createElement("canvas"), { stem, scores, language, art });
    return new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't make the image"))), "image/png"),
    );
  }

  return { WIDTH, HEIGHT, SITE_URL, smoothed, draw, make };
})();
