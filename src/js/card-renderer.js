import { BRAND } from "./templates.js";

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawFirework(ctx, x, y, radius, color, rays = 12) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  for (let ray = 0; ray < rays; ray += 1) {
    const angle = (Math.PI * 2 * ray) / rays;
    const inner = radius * .36;
    const outer = radius * (ray % 2 === 0 ? 1 : .82);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
    ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSparkle(ctx, x, y, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size * .14, y - size * .14, x + size, y);
  ctx.quadraticCurveTo(x + size * .14, y + size * .14, x, y + size);
  ctx.quadraticCurveTo(x - size * .14, y + size * .14, x - size, y);
  ctx.quadraticCurveTo(x - size * .14, y - size * .14, x, y - size);
  ctx.fill();
  ctx.restore();
}

function drawPhotoContent(ctx, photo, x, y, width, height, background, photoFit, photoPan) {
  ctx.fillStyle = background;
  ctx.fillRect(x, y, width, height);
  if (!photo) {
    const inset = Math.min(24, width * .04);
    ctx.save();
    ctx.strokeStyle = "rgba(32,33,59,.32)";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(x + inset, y + inset, width - inset * 2, height - inset * 2);
    ctx.setLineDash([]);
    ctx.fillStyle = "#59657b";
    ctx.font = "500 26px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Clique pour ajouter ta photo", x + width / 2, y + height / 2);
    ctx.restore();
    return;
  }

  const photoWidth = photo.naturalWidth || photo.width;
  const photoHeight = photo.naturalHeight || photo.height;
  const scale = photoFit === "cover"
    ? Math.max(width / photoWidth, height / photoHeight)
    : Math.min(width / photoWidth, height / photoHeight);
  const renderedWidth = photoWidth * scale;
  const renderedHeight = photoHeight * scale;
  const panX = Math.max(-1, Math.min(1, photoPan?.x || 0));
  const panY = Math.max(-1, Math.min(1, photoPan?.y || 0));
  const drawX = x + (width - renderedWidth) / 2 + (Math.abs(width - renderedWidth) / 2) * panX;
  const drawY = y + (height - renderedHeight) / 2 + (Math.abs(height - renderedHeight) / 2) * panY;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.drawImage(photo, drawX, drawY, renderedWidth, renderedHeight);
  ctx.restore();
}

function drawPhotoFrameDetails(ctx, x, y, width, height, radius, recipient) {
  if (!recipient) return;
  ctx.save();
  if (recipient === "love") {
    ctx.strokeStyle = BRAND.pink;
    ctx.lineWidth = 2;
    roundedRect(ctx, x + 4, y + 4, width - 8, height - 8, Math.max(4, radius - 4));
    ctx.stroke();
    drawHeart(ctx, x - 9, y - 9, 11, BRAND.pink);
    drawHeart(ctx, x + width + 9, y - 9, 11, BRAND.pink);
    drawHeart(ctx, x - 9, y + height + 9, 11, BRAND.pink);
    drawHeart(ctx, x + width + 9, y + height + 9, 11, BRAND.pink);
  } else if (recipient === "family") {
    ctx.strokeStyle = BRAND.orange;
    ctx.lineWidth = 2;
    roundedRect(ctx, x + 4, y + 4, width - 8, height - 8, Math.max(4, radius - 4));
    ctx.stroke();
    drawSparkle(ctx, x - 10, y - 10, 9, BRAND.orange);
    drawSparkle(ctx, x + width + 10, y - 10, 9, BRAND.orange);
    drawSparkle(ctx, x - 10, y + height + 10, 9, BRAND.orange);
    drawSparkle(ctx, x + width + 10, y + height + 10, 9, BRAND.orange);
  } else if (recipient === "friend") {
    const corners = [[x - 10, y - 10], [x + width + 10, y - 10], [x - 10, y + height + 10], [x + width + 10, y + height + 10]];
    corners.forEach(([cx, cy], index) => {
      ctx.fillStyle = [BRAND.pink, BRAND.purple, BRAND.orange, BRAND.gold][index];
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(cx + (index % 2 ? -9 : 9), cy);
      ctx.rotate(index % 2 ? -.7 : .7);
      ctx.fillRect(-2, -6, 4, 12);
      ctx.restore();
    });
  } else if (recipient === "colleague") {
    ctx.strokeStyle = "#6979a0";
    ctx.lineWidth = 2;
    roundedRect(ctx, x + 5, y + 5, width - 10, height - 10, Math.max(4, radius - 5));
    ctx.stroke();
  }
  ctx.restore();
}

function drawPhotoFrame(ctx, photo, x, y, width, height, options) {
  const border = options.border;
  const fill = options.fill || BRAND.paper;
  const inset = options.inset || 16;
  const radius = options.radius || 18;
  ctx.save();
  roundedRect(ctx, x, y, width, height, radius);
  ctx.fillStyle = border;
  ctx.fill();
  drawPhotoFrameDetails(ctx, x, y, width, height, radius, options.recipient);
  roundedRect(ctx, x + inset, y + inset, width - inset * 2, height - inset * 2, Math.max(2, radius - inset / 2));
  ctx.clip();
  drawPhotoContent(ctx, photo, x + inset, y + inset, width - inset * 2, height - inset * 2, fill, options.photoFit, options.photoPan);
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawMessage(ctx, text, x, y, width, color) {
  let size = 66;
  let lines = [];
  while (size >= 42) {
    ctx.font = "italic " + size + "px Georgia, \"Times New Roman\", serif";
    lines = wrapText(ctx, text, width);
    if (lines.length <= 3) break;
    size -= 2;
  }
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  lines.slice(0, 3).forEach((line, index) => ctx.fillText(line, x, y + index * size * 1.12, width));
}

function drawHeading(ctx, width, yearColor, labelColor, yearY, recipientName) {
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = labelColor;
  const greeting = recipientName ? "BONNE ANNÉE, " + recipientName.trim().toLocaleUpperCase("fr") : "BONNE ANNÉE";
  let labelSize = 24;
  ctx.font = "700 " + labelSize + "px Arial, sans-serif";
  while (ctx.measureText(greeting).width > width - 150 && labelSize > 16) {
    labelSize -= 1;
    ctx.font = "700 " + labelSize + "px Arial, sans-serif";
  }
  ctx.fillText(greeting, width / 2, 58);
  ctx.fillStyle = yearColor;
  ctx.font = "800 154px Arial, sans-serif";
  ctx.fillText("2027", width / 2, yearY);
}

function drawSignature(ctx, signature, width, height, color) {
  ctx.fillStyle = color;
  ctx.font = "600 22px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText(signature ? "— " + signature : "— Avec affection", width / 2, height - 48, width - 130);
}

function getPhotoFrameGeometry(templateId, width, story) {
  if (templateId === "eclat") {
    return { x: 104, y: story ? 440 : 330, width: width - 208, height: story ? 840 : 565, inset: 17, rotation: 0 };
  }
  if (templateId === "instants") {
    return { x: (width - 828) / 2, y: story ? 445 : 335, width: 828, height: story ? 830 : 570, inset: 18, rotation: -.012 };
  }
  if (templateId === "lumiere") {
    return { x: 115, y: story ? 450 : 345, width: width - 230, height: story ? 820 : 565, inset: 18, rotation: 0 };
  }
  return { x: 112, y: story ? 450 : 350, width: width - 224, height: story ? 820 : 560, inset: 18, rotation: 0 };
}

export function getPhotoViewport(templateId, format) {
  const frame = getPhotoFrameGeometry(templateId, 1080, format === "story");
  return {
    x: frame.x + frame.inset,
    y: frame.y + frame.inset,
    width: frame.width - frame.inset * 2,
    height: frame.height - frame.inset * 2,
    rotation: frame.rotation,
  };
}

export function getPhotoPanRange(photo, templateId, format, photoFit) {
  if (!photo) return { x: 0, y: 0 };
  const viewport = getPhotoViewport(templateId, format);
  const photoWidth = photo.naturalWidth || photo.width;
  const photoHeight = photo.naturalHeight || photo.height;
  const scale = photoFit === "cover"
    ? Math.max(viewport.width / photoWidth, viewport.height / photoHeight)
    : Math.min(viewport.width / photoWidth, viewport.height / photoHeight);
  return {
    x: Math.abs(viewport.width - photoWidth * scale) / 2,
    y: Math.abs(viewport.height - photoHeight * scale) / 2,
  };
}

function drawEclat(ctx, photo, message, signature, recipientName, recipient, photoFit, photoPan, width, height, story) {
  const background = ctx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#672ed8");
  background.addColorStop(1, "#35108e");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  drawFirework(ctx, 138, story ? 300 : 255, 78, BRAND.gold);
  drawFirework(ctx, width - 145, story ? 295 : 250, 64, BRAND.pink, 10);
  drawSparkle(ctx, 170, story ? 1285 : 1080, 19, BRAND.gold);
  drawSparkle(ctx, width - 168, story ? 1300 : 1085, 16, BRAND.sky);
  drawHeading(ctx, width, BRAND.paper, BRAND.gold, story ? 125 : 110, recipientName);
  const frame = getPhotoFrameGeometry("eclat", width, story);
  drawPhotoFrame(ctx, photo, frame.x, frame.y, frame.width, frame.height, { border: BRAND.gold, fill: "#fff6de", inset: frame.inset, radius: 22, photoFit, photoPan, recipient });
  drawMessage(ctx, message, width / 2, story ? 1360 : 940, width - 180, BRAND.paper);
  drawSignature(ctx, signature, width, height, BRAND.paper);
}

function drawInstants(ctx, photo, message, signature, recipientName, recipient, photoFit, photoPan, width, height, story) {
  ctx.fillStyle = "#fff1df";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#f7d3bd";
  ctx.fillRect(0, 0, 26, height);
  drawFirework(ctx, 130, story ? 325 : 255, 54, BRAND.pink, 10);
  drawFirework(ctx, width - 145, story ? 350 : 270, 62, BRAND.orange);
  drawSparkle(ctx, 135, story ? 1290 : 925, 20, BRAND.purple);
  drawSparkle(ctx, width - 132, story ? 1280 : 920, 18, BRAND.gold);
  drawHeading(ctx, width, "#ec6b65", BRAND.purple, story ? 135 : 118, recipientName);
  const frame = getPhotoFrameGeometry("instants", width, story);
  ctx.save();
  ctx.translate(frame.x + frame.width / 2, frame.y + frame.height / 2);
  ctx.rotate(frame.rotation);
  drawPhotoFrame(ctx, photo, -frame.width / 2, -frame.height / 2, frame.width, frame.height, { border: "#fff", fill: "#ffdcc9", inset: frame.inset, radius: 12, photoFit, photoPan, recipient });
  ctx.restore();
  drawMessage(ctx, message, width / 2, story ? 1350 : 940, width - 190, BRAND.ink);
  drawSignature(ctx, signature, width, height, "#e76763");
}

function drawNouveauJour(ctx, photo, message, signature, recipientName, recipient, photoFit, photoPan, width, height, story) {
  ctx.fillStyle = BRAND.sky;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "rgba(255,255,255,.25)";
  ctx.beginPath();
  ctx.arc(width / 2, story ? 970 : 690, story ? 540 : 440, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = BRAND.gold;
  ctx.beginPath();
  ctx.arc(width - 180, story ? 315 : 250, 82, 0, Math.PI * 2);
  ctx.fill();
  drawFirework(ctx, 140, story ? 320 : 250, 56, BRAND.pink, 10);
  drawFirework(ctx, width - 145, story ? 1170 : 940, 50, BRAND.purple, 10);
  drawSparkle(ctx, 170, story ? 1295 : 915, 16, BRAND.orange);
  drawHeading(ctx, width, BRAND.purple, BRAND.ink, story ? 132 : 112, recipientName);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = BRAND.purpleDark;
  ctx.font = "italic 34px Georgia, \"Times New Roman\", serif";
  ctx.fillText("un nouveau départ", width / 2, story ? 328 : 285);
  const frame = getPhotoFrameGeometry("nouveau-jour", width, story);
  drawPhotoFrame(ctx, photo, frame.x, frame.y, frame.width, frame.height, { border: BRAND.paper, fill: "#e8f5fb", inset: frame.inset, radius: 17, photoFit, photoPan, recipient });
  drawMessage(ctx, message, width / 2, story ? 1360 : 930, width - 190, BRAND.ink);
  drawSignature(ctx, signature, width, height, BRAND.purpleDark);
}

function drawLumiere(ctx, photo, message, signature, recipientName, recipient, photoFit, photoPan, width, height, story) {
  ctx.fillStyle = "#f5dce8";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#fee8c5";
  ctx.beginPath();
  ctx.arc(width / 2, story ? 555 : 440, story ? 420 : 360, 0, Math.PI * 2);
  ctx.fill();
  drawFirework(ctx, 150, story ? 300 : 245, 56, BRAND.orange, 10);
  drawFirework(ctx, width - 150, story ? 310 : 250, 56, BRAND.purple, 10);
  drawSparkle(ctx, 165, story ? 1290 : 930, 18, BRAND.pink);
  drawSparkle(ctx, width - 160, story ? 1300 : 925, 20, BRAND.gold);
  drawHeading(ctx, width, "#48227c", "#d95c7a", story ? 132 : 112, recipientName);
  const frame = getPhotoFrameGeometry("lumiere", width, story);
  drawPhotoFrame(ctx, photo, frame.x, frame.y, frame.width, frame.height, { border: "#fff", fill: "#fff8ef", inset: frame.inset, radius: 28, photoFit, photoPan, recipient });
  drawMessage(ctx, message, width / 2, story ? 1360 : 935, width - 185, "#40264f");
  drawSignature(ctx, signature, width, height, "#d95c7a");
}

function drawHeart(ctx, x, y, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + size * .72);
  ctx.bezierCurveTo(x - size * 1.2, y + size * .08, x - size * .82, y - size * .72, x, y - size * .28);
  ctx.bezierCurveTo(x + size * .82, y - size * .72, x + size * 1.2, y + size * .08, x, y + size * .72);
  ctx.fill();
  ctx.restore();
}

function drawDecoration(ctx, decoration, width, height, story) {
  if (decoration === "none") return;
  const top = story ? 390 : 285;
  const bottom = story ? 1320 : 925;
  const points = [[48, top], [width - 48, top], [48, bottom], [width - 48, bottom]];
  if (decoration === "hearts") {
    points.forEach(([x, y], index) => drawHeart(ctx, x, y, 18, index % 2 ? BRAND.pink : BRAND.purple));
    return;
  }
  if (decoration === "stars") {
    points.forEach(([x, y], index) => drawSparkle(ctx, x, y, index % 2 ? 20 : 15, index % 2 ? BRAND.gold : BRAND.pink));
    return;
  }

  const colors = [BRAND.pink, BRAND.gold, BRAND.purple, BRAND.orange];
  const rows = story ? [390, 550, 730, 950, 1160, 1390, 1600] : [285, 380, 500, 660, 820, 980, 1120];
  rows.forEach((y, index) => {
    [48, width - 48].forEach((x, side) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((index + side) % 2 ? -.45 : .45);
      ctx.fillStyle = colors[(index + side) % colors.length];
      ctx.fillRect(-4, -10, 8, 20);
      ctx.fillStyle = colors[(index + side + 1) % colors.length];
      ctx.beginPath();
      ctx.arc(side ? -14 : 14, 8, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  });
  drawSparkle(ctx, width / 2, height - 145, 13, BRAND.gold);
}

export function drawCard(canvas, { templateId, format, photo, message, signature, recipient, recipientName, decoration, photoFit, photoPan }) {
  const width = 1080;
  const height = format === "story" ? 1920 : 1350;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  canvas.classList.toggle("is-story", format === "story");
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, width, height);
  const story = format === "story";
  const renderers = {
    eclat: drawEclat,
    instants: drawInstants,
    "nouveau-jour": drawNouveauJour,
    lumiere: drawLumiere,
  };
  (renderers[templateId] || drawNouveauJour)(ctx, photo, message, signature, recipientName, recipient, photoFit, photoPan, width, height, story);
  drawDecoration(ctx, decoration, width, height, story);
}
