import { getStatAdjectives } from "./engine.js";

/**
 * Draw share-style ending summary to canvas.
 */
export function drawEndingCard(canvas, { ending, stats, totalEndings, discoveredCount }) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const pad = 20;
  const imgH = Math.round(h * 0.28);
  const imgY = pad;
  const boxW = w - pad * 2;

  function paintFrame() {
    ctx.fillStyle = "#12051f";
    ctx.fillRect(0, 0, w, h);
  }

  function drawFallbackImageArea() {
    const g = ctx.createLinearGradient(0, imgY, w, imgY + imgH);
    g.addColorStop(0, "#581c87");
    g.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = g;
    roundRect(ctx, pad, imgY, boxW, imgH, 14);
    ctx.fill();
  }

  function drawTextFrom(yStart) {
    ctx.textBaseline = "top";
    ctx.textAlign = "center";
    let y = yStart;

    ctx.fillStyle = "#faf5ff";
    ctx.font = "700 22px Nunito, system-ui, sans-serif";
    y += writeWrapped(ctx, ending.title, w / 2, y, boxW, 28) + 12;

    ctx.fillStyle = "rgba(250, 245, 255, 0.88)";
    ctx.font = "400 14px Nunito, system-ui, sans-serif";
    y += writeWrapped(ctx, ending.description, w / 2, y, boxW, 21) + 18;

    const adjectives = getStatAdjectives(stats);
    ctx.fillStyle = "#e9d5ff";
    ctx.font = "600 13px Nunito, system-ui, sans-serif";
    for (const [k, label] of Object.entries(adjectives)) {
      const name = k.charAt(0).toUpperCase() + k.slice(1);
      y += writeWrapped(ctx, `You got: ${name} — ${label}`, w / 2, y, boxW, 19) + 8;
    }

    y += 10;
    ctx.fillStyle = "#f0abfc";
    ctx.font = "italic 15px Georgia, 'Times New Roman', serif";
    if (ending.fakePlayerPercent) {
      y += writeWrapped(ctx, ending.fakePlayerPercent, w / 2, y, boxW, 22) + 16;
    }

    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.font = "600 12px Nunito, system-ui, sans-serif";
    writeWrapped(
      ctx,
      `Progress: ${discoveredCount} / ${totalEndings} endings discovered`,
      w / 2,
      y,
      boxW,
      18
    );
  }

  function finishWithImage(img) {
    paintFrame();
    ctx.save();
    roundRect(ctx, pad, imgY, boxW, imgH, 14);
    ctx.clip();
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(boxW / iw, imgH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = pad + (boxW - dw) / 2;
    const dy = imgY + (imgH - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    drawTextFrom(imgY + imgH + 22);
  }

  function finishFallback() {
    paintFrame();
    drawFallbackImageArea();
    drawTextFrom(imgY + imgH + 22);
  }

  const image = new Image();
  image.onload = () => finishWithImage(image);
  image.onerror = () => finishFallback();
  image.src = ending.image;
}

function roundRect(ctx, x, y, width, height, r) {
  const rr = Math.min(r, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + width, y, x + width, y + height, rr);
  ctx.arcTo(x + width, y + height, x, y + height, rr);
  ctx.arcTo(x, y + height, x, y, rr);
  ctx.arcTo(x, y, x + width, y, rr);
  ctx.closePath();
}

/** @returns total height used */
function writeWrapped(ctx, text, centerX, y, maxWidth, lineHeight) {
  if (!text) return 0;
  const words = String(text).split(/\s+/);
  let line = "";
  let yy = y;
  let used = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, centerX, yy);
      line = words[i];
      yy += lineHeight;
      used += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, centerX, yy);
    used += lineHeight;
  }
  return used;
}
