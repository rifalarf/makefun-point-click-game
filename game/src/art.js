// Procedural canvas painting engine: sky, sea, ship, cottage, lamp room, characters, items, glints.
import { FONT_SANS, FONT_SERIF, PALETTE, SCENE_ZONE, createSeededRng } from './config.js';

/** Build a tileable subtle paper/canvas grain texture once for atmospheric warmth. */
export function createGrainCanvas(seed = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const rng = createSeededRng(seed + 77);
  const img = ctx.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const shade = rng() > 0.5 ? 255 : 0;
    img.data[i] = shade;
    img.data[i + 1] = shade;
    img.data[i + 2] = shade;
    img.data[i + 3] = Math.floor(rng() * 14);
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Paint sky, stars/sun/moon, Blacktooth Reef, rolling sea, and the schooner The Halcyon. */
export function drawSkyAndSea(ctx, rect, mode, time, shipProgress = 0.45) {
  const { x, y, w, h } = rect;
  const horizonY = y + h * 0.62;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Sky gradient
  const skyGrad = ctx.createLinearGradient(x, y, x, horizonY);
  if (mode === 'dawn') {
    skyGrad.addColorStop(0, PALETTE.dawnTop);
    skyGrad.addColorStop(0.45, PALETTE.dawnMid);
    skyGrad.addColorStop(0.82, PALETTE.dawnCoral);
    skyGrad.addColorStop(1, PALETTE.dawnGold);
  } else if (mode === 'storm') {
    skyGrad.addColorStop(0, PALETTE.stormTop);
    skyGrad.addColorStop(0.6, PALETTE.stormMid);
    skyGrad.addColorStop(1, PALETTE.stormHorizon);
  } else {
    skyGrad.addColorStop(0, PALETTE.nightTop);
    skyGrad.addColorStop(0.55, PALETTE.nightMid);
    skyGrad.addColorStop(0.88, PALETTE.duskHorizon);
    skyGrad.addColorStop(1, PALETTE.duskRose);
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(x, y, w, horizonY - y + 4);

  // Stars or Dawn Sun
  if (mode === 'dawn') {
    const sunX = x + w * 0.72;
    const sunY = horizonY - h * 0.04;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, w * 0.34);
    glow.addColorStop(0, 'rgba(255, 244, 198, 0.95)');
    glow.addColorStop(0.22, 'rgba(247, 202, 119, 0.55)');
    glow.addColorStop(0.6, 'rgba(223, 138, 104, 0.18)');
    glow.addColorStop(1, 'rgba(223, 138, 104, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, w, horizonY - y + 20);

    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(w, h) * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const starRng = createSeededRng(42);
    for (let i = 0; i < 36; i++) {
      const sx = x + starRng() * w;
      const sy = y + starRng() * (horizonY - y) * 0.75;
      const twinkle = 0.35 + 0.65 * Math.sin(time * (1.2 + starRng() * 2) + i);
      ctx.fillStyle = `rgba(235, 242, 255, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.8 + starRng() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crescent moon
    const mx = x + w * 0.22;
    const my = y + (horizonY - y) * 0.3;
    const mr = Math.max(10, Math.min(w, h) * 0.055);
    ctx.fillStyle = 'rgba(245, 232, 196, 0.88)';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mode === 'storm' ? PALETTE.stormMid : PALETTE.nightMid;
    ctx.beginPath();
    ctx.arc(mx + mr * 0.42, my - mr * 0.18, mr * 0.86, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting clouds
  for (let c = 0; c < 4; c++) {
    const drift = ((time * (8 + c * 3) + c * 210) % (w + 180)) - 90;
    const cy = y + (horizonY - y) * (0.25 + c * 0.15);
    ctx.fillStyle =
      mode === 'dawn'
        ? 'rgba(255, 212, 178, 0.28)'
        : 'rgba(145, 168, 200, 0.14)';
    ctx.beginPath();
    ctx.ellipse(x + drift, cy, w * 0.14, h * 0.05, 0, 0, Math.PI * 2);
    ctx.ellipse(x + drift + w * 0.07, cy - h * 0.015, w * 0.1, h * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sea body
  const seaGrad = ctx.createLinearGradient(x, horizonY, x, y + h);
  if (mode === 'dawn') {
    seaGrad.addColorStop(0, PALETTE.dawnSeaLight);
    seaGrad.addColorStop(0.3, '#2d6687');
    seaGrad.addColorStop(1, PALETTE.dawnSeaDeep);
  } else {
    seaGrad.addColorStop(0, PALETTE.seaMid);
    seaGrad.addColorStop(1, PALETTE.seaDeep);
  }
  ctx.fillStyle = seaGrad;
  ctx.fillRect(x, horizonY, w, y + h - horizonY);

  // Dawn sun reflection shimmer on water
  if (mode === 'dawn') {
    const sunX = x + w * 0.72;
    for (let r = 0; r < 9; r++) {
      const ry = horizonY + 8 + r * ((y + h - horizonY) / 10);
      const rw = 26 + r * 9 + Math.sin(time * 2.5 + r) * 8;
      ctx.fillStyle = `rgba(255, 224, 150, ${(0.55 - r * 0.045).toFixed(2)})`;
      ctx.fillRect(sunX - rw / 2, ry, rw, 3);
    }
  }

  // Blacktooth Reef jagged rocks on the left side
  const reefRight = x + w * 0.34;
  ctx.fillStyle = PALETTE.reefDark;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + h);
  ctx.lineTo(x - 10, horizonY + h * 0.12);
  ctx.lineTo(x + w * 0.08, horizonY - h * 0.08);
  ctx.lineTo(x + w * 0.15, horizonY + h * 0.06);
  ctx.lineTo(x + w * 0.22, horizonY - h * 0.02);
  ctx.lineTo(reefRight, horizonY + h * 0.22);
  ctx.lineTo(reefRight + w * 0.04, y + h);
  ctx.closePath();
  ctx.fill();

  // Reef foam line
  ctx.strokeStyle = mode === 'dawn' ? 'rgba(255, 240, 220, 0.55)' : 'rgba(175, 215, 228, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let px = x; px <= reefRight + 16; px += 12) {
    const py = horizonY + h * 0.21 + Math.sin(time * 3 + px * 0.08) * 3;
    if (px === x) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // The Schooner "The Halcyon" (framed cleanly on the right sea expanse away from the central lamp)
  const shipX =
    mode === 'dawn'
      ? x + w * 0.81
      : x + w * (0.86 - shipProgress * 0.14);
  const shipY = horizonY + h * 0.12 + Math.sin(time * 1.9) * 2.5;
  const shipScale = Math.max(0.55, Math.min(1.45, w / 250));
  drawSchooner(ctx, shipX, shipY, shipScale, mode === 'dawn' ? 1 : -1, mode, time);

  // Rolling wave crests
  for (let row = 0; row < 4; row++) {
    const wy = horizonY + (y + h - horizonY) * (0.28 + row * 0.21);
    ctx.strokeStyle =
      mode === 'dawn'
        ? `rgba(255, 232, 198, ${(0.28 - row * 0.04).toFixed(2)})`
        : `rgba(158, 199, 209, ${(0.24 - row * 0.04).toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let px = x; px <= x + w; px += 18) {
      const waveOffset = Math.sin(px * 0.045 + time * (1.8 + row * 0.35) + row * 2) * (2.5 + row);
      if (px === x) ctx.moveTo(px, wy + waveOffset);
      else ctx.lineTo(px, wy + waveOffset);
    }
    ctx.stroke();
  }

  // Seabirds in dawn mode
  if (mode === 'dawn') {
    ctx.strokeStyle = 'rgba(42, 34, 48, 0.75)';
    ctx.lineWidth = 1.8;
    for (let b = 0; b < 4; b++) {
      const bx = x + w * (0.34 + b * 0.11) + Math.sin(time + b) * 8;
      const by = y + h * (0.22 + (b % 2) * 0.08) + Math.cos(time * 1.6 + b) * 4;
      const flap = Math.sin(time * 5 + b * 1.3) * 3;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 8, by + flap);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawSchooner(ctx, cx, cy, scale, dir, mode, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir * scale, scale);
  ctx.rotate(Math.sin(time * 1.6) * 0.035);

  // Hull
  ctx.fillStyle = '#141a24';
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(28, -2);
  ctx.lineTo(35, -7);
  ctx.lineTo(22, 9);
  ctx.lineTo(-20, 9);
  ctx.closePath();
  ctx.fill();

  // Masts
  ctx.strokeStyle = '#2c221b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-6, -34);
  ctx.moveTo(11, -1);
  ctx.lineTo(11, -28);
  ctx.stroke();

  // Sails
  ctx.fillStyle = mode === 'dawn' ? '#f7e1c0' : '#9aa9ba';
  ctx.beginPath();
  ctx.moveTo(-5, -31);
  ctx.quadraticCurveTo(6, -19, -5, -6);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(12, -25);
  ctx.quadraticCurveTo(21, -16, 12, -5);
  ctx.closePath();
  ctx.fill();

  // Bow lantern
  ctx.fillStyle = '#ffcf70';
  ctx.beginPath();
  ctx.arc(24, -4, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Paint Scene 1: The Keeper's Cottage (dusk interior). */
export function drawCottageBackdrop(ctx, world, time) {
  const top = SCENE_ZONE.y;
  const bottom = SCENE_ZONE.y + SCENE_ZONE.h;
  const floorY = 478;

  // Timber & stone wall backdrop
  const wallGrad = ctx.createLinearGradient(0, top, 0, floorY);
  wallGrad.addColorStop(0, '#1e1612');
  wallGrad.addColorStop(1, PALETTE.wallCedar);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, top, 1280, floorY - top);

  // Vertical wood planks left & center
  ctx.strokeStyle = PALETTE.wallPlankDark;
  ctx.lineWidth = 2;
  for (let px = 40; px < 820; px += 52) {
    ctx.beginPath();
    ctx.moveTo(px, top);
    ctx.lineTo(px, floorY);
    ctx.stroke();
  }

  // Curved stone lighthouse tower wall on the right
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.fillRect(805, top, 475, floorY - top);
  ctx.strokeStyle = '#1b2029';
  ctx.lineWidth = 2;
  for (let row = 0; row < 8; row++) {
    const sy = top + row * 54;
    ctx.beginPath();
    ctx.moveTo(805, sy);
    ctx.lineTo(1280, sy);
    ctx.stroke();
    const offset = (row % 2) * 44;
    for (let sx = 825 + offset; sx < 1280; sx += 88) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, Math.min(floorY, sy + 54));
      ctx.stroke();
    }
  }

  // Ceiling timber beams
  ctx.fillStyle = '#19110d';
  ctx.fillRect(0, top, 1280, 26);
  for (let bx = 90; bx < 1200; bx += 220) {
    ctx.fillStyle = '#241913';
    ctx.fillRect(bx, top + 20, 24, 24);
  }

  // Oak plank floor
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, bottom);
  floorGrad.addColorStop(0, '#322219');
  floorGrad.addColorStop(0.45, PALETTE.floorOak);
  floorGrad.addColorStop(1, '#261a13');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, 1280, bottom - floorY);

  ctx.strokeStyle = 'rgba(18, 10, 6, 0.65)';
  ctx.lineWidth = 1.8;
  for (let fy = floorY + 18; fy < bottom; fy += 24) {
    ctx.beginPath();
    ctx.moveTo(0, fy);
    ctx.lineTo(1280, fy);
    ctx.stroke();
  }

  // Hearth / Fireplace (center-left decorative warmth)
  drawHearth(ctx, 495, 268, time);

  // Pantry Cupboard (left hotspot: x 96..268, y 165..478)
  drawPantryCupboard(ctx, world.flags.fishTaken);

  // Workbench with Oil Can (x 312..468, y 346..478)
  drawWorkbenchAndOilCan(ctx, world.flags.oilCanTaken, time);

  // Sea Window (x 836..1026, y 126..328)
  drawCottageWindow(ctx, time);

  // Iron Spiral Tower Stairs (x 1068..1234, y 154..512)
  drawSpiralStairsUp(ctx, time);

  // Braided Oval Rug & Hidden Flint (center x 720, y 522)
  drawBraidedRugAndFlint(ctx, world.memory.kikiFed, world.flags.flintTaken);

  // Small cat saucer near hearth (visible once Kiki moves there or always ready)
  drawCatSaucer(ctx, 514, 526, world.memory.kikiFed);
}

function drawHearth(ctx, x, y, time) {
  // Stone chimney breast
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(x - 62, 76, 124, 402);
  ctx.fillStyle = '#3b373d';
  ctx.fillRect(x - 72, y - 12, 144, 18); // Mantle shelf

  // Brass clock & candlestick on mantle
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(x - 42, y - 34, 24, 22);
  ctx.fillStyle = '#efe0be';
  ctx.beginPath();
  ctx.arc(x - 30, y - 23, 7, 0, Math.PI * 2);
  ctx.fill();

  // Hearth opening
  ctx.fillStyle = '#140c09';
  ctx.beginPath();
  ctx.roundRect(x - 44, y + 18, 88, 192, [34, 34, 0, 0]);
  ctx.fill();

  // Warm ambient spill on walls and floor
  const flicker = 0.88 + Math.sin(time * 9.5) * 0.08 + Math.sin(time * 15.2) * 0.04;
  const hearthLight = ctx.createRadialGradient(x, y + 170, 12, x, y + 180, 230);
  hearthLight.addColorStop(0, `rgba(255, 166, 72, ${(0.38 * flicker).toFixed(2)})`);
  hearthLight.addColorStop(0.5, `rgba(235, 118, 42, ${(0.14 * flicker).toFixed(2)})`);
  hearthLight.addColorStop(1, 'rgba(235, 118, 42, 0)');
  ctx.fillStyle = hearthLight;
  ctx.beginPath();
  ctx.arc(x, y + 180, 230, 0, Math.PI * 2);
  ctx.fill();

  // Logs & flames
  ctx.fillStyle = '#331c10';
  ctx.fillRect(x - 30, y + 190, 60, 14);
  for (let f = -1; f <= 1; f++) {
    const sway = Math.sin(time * 10 + f * 2) * 4;
    ctx.fillStyle = f === 0 ? PALETTE.emberCore : PALETTE.hearthGlow;
    ctx.beginPath();
    ctx.moveTo(x + f * 15 - 12, y + 194);
    ctx.quadraticCurveTo(x + f * 15 + sway, y + 138, x + f * 15 + 12, y + 194);
    ctx.fill();
  }
}

function drawPantryCupboard(ctx, fishTaken) {
  const x = 104;
  const y = 164;
  const w = 158;
  const h = 314;

  // Shadow & cabinet body
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 8, y + 10, w, h);
  ctx.fillStyle = '#473022';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#24160e';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  // Crown molding
  ctx.fillStyle = '#5a3d2b';
  ctx.fillRect(x - 6, y - 10, w + 12, 14);

  // Upper glass display niche
  ctx.fillStyle = '#251a14';
  ctx.fillRect(x + 14, y + 18, w - 28, 128);
  ctx.strokeStyle = '#6c4b35';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 14, y + 18, w - 28, 128);

  // Shelf & jars
  ctx.fillStyle = '#5a3d2b';
  ctx.fillRect(x + 16, y + 88, w - 32, 7);
  ctx.fillStyle = '#739a8e';
  ctx.fillRect(x + 26, y + 54, 22, 34);
  ctx.fillStyle = '#c4904b';
  ctx.fillRect(x + 56, y + 60, 20, 28);

  // Hanging Dried Herring inside pantry (disappears when taken!)
  if (!fishTaken) {
    const fx = x + 114;
    const fy = y + 48;
    ctx.strokeStyle = '#c9b38b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fx, y + 18);
    ctx.lineTo(fx, fy - 4);
    ctx.stroke();
    drawItemIcon(ctx, 'dried_fish', fx, fy + 16, 46);
  }

  // Lower paneled doors
  ctx.fillStyle = '#3d281c';
  ctx.fillRect(x + 14, y + 160, 61, 134);
  ctx.fillRect(x + 83, y + 160, 61, 134);
  ctx.strokeStyle = '#24160e';
  ctx.strokeRect(x + 14, y + 160, 61, 134);
  ctx.strokeRect(x + 83, y + 160, 61, 134);

  // Brass knobs
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(x + 67, y + 225, 4, 0, Math.PI * 2);
  ctx.arc(x + 91, y + 225, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawWorkbenchAndOilCan(ctx, oilCanTaken, time) {
  const x = 312;
  const y = 374;
  // Wooden table legs & top
  ctx.fillStyle = '#291b13';
  ctx.fillRect(x + 10, y + 12, 14, 94);
  ctx.fillRect(x + 122, y + 12, 14, 94);
  ctx.fillStyle = '#5a3b28';
  ctx.fillRect(x, y, 148, 16);
  ctx.strokeStyle = '#24160e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 148, 16);

  // Coiled rope & rag on bench
  ctx.strokeStyle = '#8b7352';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(x + 114, y - 5, 18, 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Brass Oil Can sitting on the bench until collected
  if (!oilCanTaken) {
    const gleam = 0.5 + 0.5 * Math.sin(time * 2.5);
    ctx.save();
    ctx.fillStyle = `rgba(243, 203, 116, ${(0.12 + gleam * 0.1).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x + 56, y - 22, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawItemIcon(ctx, 'oil_can', x + 56, y - 22, 54);
  }
}

function drawCottageWindow(ctx, time) {
  const wx = 838;
  const wy = 128;
  const ww = 186;
  const wh = 198;

  // Moonlit floor spill below window
  ctx.save();
  const spill = ctx.createLinearGradient(wx + ww / 2, wy + wh, wx + ww / 2 - 40, 540);
  spill.addColorStop(0, 'rgba(130, 175, 220, 0.14)');
  spill.addColorStop(1, 'rgba(130, 175, 220, 0)');
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.moveTo(wx + 12, wy + wh);
  ctx.lineTo(wx + ww - 12, wy + wh);
  ctx.lineTo(wx + ww + 20, 545);
  ctx.lineTo(wx - 70, 545);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Deep stone sill
  ctx.fillStyle = '#1b2029';
  ctx.beginPath();
  ctx.roundRect(wx - 10, wy - 10, ww + 20, wh + 24, [24, 24, 6, 6]);
  ctx.fill();

  // Sea view through glass
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, [18, 18, 2, 2]);
  ctx.clip();
  drawSkyAndSea(ctx, { x: wx, y: wy, w: ww, h: wh }, 'dusk', time, 0.55);
  ctx.restore();

  // Mullions & wooden frame
  ctx.strokeStyle = '#3c291d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, [18, 18, 2, 2]);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy);
  ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.moveTo(wx, wy + wh * 0.48);
  ctx.lineTo(wx + ww, wy + wh * 0.48);
  ctx.stroke();

  // Stone sill ledge
  ctx.fillStyle = PALETTE.stoneLight;
  ctx.fillRect(wx - 14, wy + wh + 4, ww + 28, 14);
}

function drawSpiralStairsUp(ctx, time) {
  const sx = 1072;
  const sy = 154;
  const sw = 158;
  const sh = 352;

  // Stone archway
  ctx.fillStyle = '#121822';
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, [76, 76, 0, 0]);
  ctx.fill();

  // Cool draft glow from lamp room above
  const draft = ctx.createRadialGradient(sx + sw / 2, sy + 64, 8, sx + sw / 2, sy + 90, 120);
  draft.addColorStop(0, `rgba(140, 188, 230, ${(0.22 + 0.04 * Math.sin(time * 2)).toFixed(2)})`);
  draft.addColorStop(1, 'rgba(140, 188, 230, 0)');
  ctx.fillStyle = draft;
  ctx.fillRect(sx, sy, sw, sh);

  // Center iron pole
  ctx.fillStyle = '#3c4859';
  ctx.fillRect(sx + sw / 2 - 5, sy + 28, 10, sh - 28);

  // Spiraling steps
  for (let i = 0; i < 8; i++) {
    const stepY = sy + sh - 22 - i * 36;
    const dir = i % 2 === 0 ? -1 : 1;
    const stepW = 58 - i * 2;
    const stepX = sx + sw / 2 + (dir < 0 ? -stepW : 0);
    ctx.fillStyle = i % 2 === 0 ? '#2b3442' : '#394557';
    ctx.fillRect(stepX, stepY, stepW, 11);
    ctx.strokeStyle = '#5c6e85';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(stepX, stepY, stepW, 11);
  }

  // Stone arch trim
  ctx.strokeStyle = PALETTE.stoneLight;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, [76, 76, 0, 0]);
  ctx.stroke();
}

function drawBraidedRugAndFlint(ctx, kikiFed, flintTaken) {
  const rx = 720;
  const ry = 524;

  // Rug shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(rx, ry + 5, 96, 31, 0, 0, Math.PI * 2);
  ctx.fill();

  // Concentric braided rings
  const rings = [
    { rx: 94, ry: 29, color: '#6b2622' },
    { rx: 76, ry: 23, color: '#a86c32' },
    { rx: 56, ry: 17, color: '#283d54' },
    { rx: 34, ry: 10, color: '#8f352e' },
  ];
  for (const ring of rings) {
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.ellipse(rx, ry, ring.rx, ring.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 12, 8, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Once Kiki steps off, fold corner back and show glint of hidden Flint
  if (kikiFed) {
    ctx.fillStyle = '#332319';
    ctx.beginPath();
    ctx.ellipse(rx + 46, ry + 4, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Folded rug flap
    ctx.fillStyle = '#8b4135';
    ctx.beginPath();
    ctx.moveTo(rx + 26, ry - 12);
    ctx.lineTo(rx + 60, ry - 2);
    ctx.lineTo(rx + 36, ry + 14);
    ctx.closePath();
    ctx.fill();

    if (!flintTaken) {
      drawItemIcon(ctx, 'flint', rx + 46, ry + 3, 30);
    }
  }
}

function drawCatSaucer(ctx, x, y, filled) {
  ctx.fillStyle = '#c8c0b4';
  ctx.beginPath();
  ctx.ellipse(x, y, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = filled ? '#d98a4e' : '#857d72';
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 11, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Paint Scene 2: The Lamp Room (or Dawn panorama). */
export function drawLampRoomBackdrop(ctx, world, time) {
  const top = SCENE_ZONE.y;
  const bottom = SCENE_ZONE.y + SCENE_ZONE.h;
  const deckY = 456;
  const isDawn = world.phase === 'ending';
  const seaMode = isDawn ? 'dawn' : 'storm';
  const shipProgress = isDawn ? 0 : 0.85;

  // Panoramic sea & sky through cupola glass
  drawSkyAndSea(ctx, { x: 0, y: top, w: 1280, h: deckY - top + 12 }, seaMode, time, shipProgress);

  // Dark cupola ceiling ring & wrought-iron mullions
  ctx.fillStyle = '#121822';
  ctx.fillRect(0, top, 1280, 32);

  ctx.strokeStyle = PALETTE.ironDark;
  ctx.lineWidth = 10;
  for (let mx = 160; mx <= 1120; mx += 160) {
    ctx.beginPath();
    ctx.moveTo(mx, top + 24);
    ctx.lineTo(mx, deckY);
    ctx.stroke();
  }
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, top + 165);
  ctx.lineTo(1280, top + 165);
  ctx.stroke();

  // Iron gallery railing
  ctx.strokeStyle = PALETTE.ironMid;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, deckY - 62);
  ctx.lineTo(1280, deckY - 62);
  ctx.stroke();
  for (let rx = 48; rx < 1280; rx += 96) {
    ctx.beginPath();
    ctx.moveTo(rx, deckY - 62);
    ctx.lineTo(rx, deckY);
    ctx.stroke();
  }

  // Riveted cast-iron gallery deck
  const deckGrad = ctx.createLinearGradient(0, deckY, 0, bottom);
  deckGrad.addColorStop(0, isDawn ? '#384659' : '#202834');
  deckGrad.addColorStop(1, '#121822');
  ctx.fillStyle = deckGrad;
  ctx.fillRect(0, deckY, 1280, bottom - deckY);

  // Warm ambient bounce when lamp is lit or lighting
  if (world.flags.lampLit || world.phase === 'lighting' || isDawn) {
    const pulse = world.phase === 'lighting' ? Math.min(1, world.lightingTimer / 1.1) : 1;
    const beamAngle = Math.sin(time * 0.9) * 0.14;
    ctx.save();
    ctx.translate(640, 260);
    ctx.rotate(beamAngle);
    for (const dir of [-1, 1]) {
      const beam = ctx.createLinearGradient(0, 0, dir * 640, 0);
      beam.addColorStop(0, `rgba(255, 224, 130, ${(0.52 * pulse).toFixed(2)})`);
      beam.addColorStop(0.5, `rgba(255, 198, 92, ${(0.22 * pulse).toFixed(2)})`);
      beam.addColorStop(1, 'rgba(255, 198, 92, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(dir * 660, -145);
      ctx.lineTo(dir * 660, 135);
      ctx.lineTo(0, 28);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Far-left Spiral Hatch Down (x 74..176, y 418..524)
  drawLampHatchDown(ctx);

  // Left Shelf & Damp Logbook (x 198..304, y 334..434)
  drawLogbookShelf(ctx);

  // Center-left Brass Oil Tank + feed pipe to Great Lamp (x 370..464, y 322..474)
  drawOilTank(ctx, world.flags.lampOiled, time);

  // Centerpiece Great Fresnel Lamp (x 562..718, y 140..478)
  drawGreatFresnelLamp(ctx, world, time);
}

function drawLampHatchDown(ctx) {
  const hx = 78;
  const hy = 446;
  ctx.fillStyle = '#0e131b';
  ctx.beginPath();
  ctx.ellipse(hx + 46, hy + 28, 48, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ironEdge;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Warm glow rising from cottage below
  const upGlow = ctx.createRadialGradient(hx + 46, hy + 26, 4, hx + 46, hy + 26, 42);
  upGlow.addColorStop(0, 'rgba(245, 160, 74, 0.35)');
  upGlow.addColorStop(1, 'rgba(245, 160, 74, 0)');
  ctx.fillStyle = upGlow;
  ctx.fill();

  // Brass railing curve
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(hx + 46, hy + 10, 44, Math.PI, Math.PI * 2);
  ctx.stroke();
}

function drawLogbookShelf(ctx) {
  const sx = 200;
  const sy = 374;
  ctx.fillStyle = '#473020';
  ctx.fillRect(sx, sy, 102, 12);
  ctx.fillStyle = '#2d3746';
  ctx.fillRect(sx + 10, sy + 12, 8, 30);
  ctx.fillRect(sx + 84, sy + 12, 8, 30);

  // Open leather logbook
  ctx.fillStyle = '#5c2b21';
  ctx.fillRect(sx + 10, sy - 10, 52, 10);
  ctx.fillStyle = '#ede0c4';
  ctx.beginPath();
  ctx.moveTo(sx + 13, sy - 8);
  ctx.quadraticCurveTo(sx + 26, sy - 15, sx + 36, sy - 8);
  ctx.quadraticCurveTo(sx + 46, sy - 15, sx + 59, sy - 8);
  ctx.lineTo(sx + 59, sy - 2);
  ctx.lineTo(sx + 13, sy - 2);
  ctx.closePath();
  ctx.fill();

  // Damp match tin beside logbook
  ctx.fillStyle = '#657587';
  ctx.fillRect(sx + 70, sy - 14, 22, 14);
}

function drawOilTank(ctx, lampOiled, time) {
  const tx = 382;
  const ty = 328;
  const tw = 74;
  const th = 142;

  // Copper feed pipe to Great Lamp
  ctx.strokeStyle = lampOiled ? '#d49a4c' : '#7a5838';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(tx + tw, ty + th - 26);
  ctx.lineTo(598, ty + th - 26);
  ctx.stroke();

  // Legs
  ctx.fillStyle = PALETTE.ironDark;
  ctx.fillRect(tx + 8, ty + th - 12, 10, 20);
  ctx.fillRect(tx + tw - 18, ty + th - 12, 10, 20);

  // Cylindrical brass tank
  const tankGrad = ctx.createLinearGradient(tx, ty, tx + tw, ty);
  tankGrad.addColorStop(0, PALETTE.brassDark);
  tankGrad.addColorStop(0.45, PALETTE.brassBright);
  tankGrad.addColorStop(1, '#5e421b');
  ctx.fillStyle = tankGrad;
  ctx.beginPath();
  ctx.roundRect(tx, ty, tw, th - 10, 14);
  ctx.fill();
  ctx.strokeStyle = '#3d2a10';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Funnel cap on top
  ctx.fillStyle = PALETTE.brassMid;
  ctx.beginPath();
  ctx.moveTo(tx + 22, ty - 14);
  ctx.lineTo(tx + 52, ty - 14);
  ctx.lineTo(tx + 43, ty);
  ctx.lineTo(tx + 31, ty);
  ctx.closePath();
  ctx.fill();

  // Sight gauge glass
  const gx = tx + 29;
  const gy = ty + 24;
  const gh = 80;
  ctx.fillStyle = '#151f2b';
  ctx.fillRect(gx, gy, 16, gh);
  if (lampOiled) {
    const level = 64 + Math.sin(time * 2) * 2;
    const oilGrad = ctx.createLinearGradient(gx, gy + gh - level, gx, gy + gh);
    oilGrad.addColorStop(0, '#ffe38d');
    oilGrad.addColorStop(1, '#d98128');
    ctx.fillStyle = oilGrad;
    ctx.fillRect(gx + 2, gy + gh - level, 12, level - 2);
  }
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2;
  ctx.strokeRect(gx, gy, 16, gh);
}

function drawGreatFresnelLamp(ctx, world, time) {
  const cx = 640;
  const baseY = 478;
  const lit = world.flags.lampLit || world.phase === 'lighting' || world.phase === 'ending';

  // Cast-iron pedestal
  ctx.fillStyle = PALETTE.ironDark;
  ctx.beginPath();
  ctx.moveTo(cx - 64, baseY);
  ctx.lineTo(cx - 46, baseY - 115);
  ctx.lineTo(cx + 46, baseY - 115);
  ctx.lineTo(cx + 64, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ironEdge;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Brass collar tray
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fillRect(cx - 58, baseY - 130, 116, 18);

  // Fresnel glass lens housing (y 190..348)
  const lensTop = 188;
  const lensBottom = 348;
  const lensCenterY = (lensTop + lensBottom) / 2;

  // Inner chamber glow
  if (lit) {
    const flare = 0.92 + Math.sin(time * 12) * 0.08;
    const halo = ctx.createRadialGradient(cx, lensCenterY, 10, cx, lensCenterY, 170 * flare);
    halo.addColorStop(0, 'rgba(255, 252, 224, 0.98)');
    halo.addColorStop(0.25, 'rgba(255, 212, 112, 0.72)');
    halo.addColorStop(0.65, 'rgba(245, 146, 54, 0.25)');
    halo.addColorStop(1, 'rgba(245, 146, 54, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, lensCenterY, 175, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric glass lens body
  const lensGrad = ctx.createLinearGradient(cx - 52, lensTop, cx + 52, lensBottom);
  if (lit) {
    lensGrad.addColorStop(0, '#fff2bc');
    lensGrad.addColorStop(0.5, '#f6c967');
    lensGrad.addColorStop(1, '#d88c3a');
  } else {
    lensGrad.addColorStop(0, 'rgba(130, 175, 198, 0.65)');
    lensGrad.addColorStop(0.5, 'rgba(84, 128, 152, 0.55)');
    lensGrad.addColorStop(1, 'rgba(42, 72, 92, 0.72)');
  }
  ctx.fillStyle = lensGrad;
  ctx.beginPath();
  ctx.roundRect(cx - 50, lensTop, 100, lensBottom - lensTop, 28);
  ctx.fill();

  // Concentric bullseye Fresnel prism rings
  for (let r = 18; r <= 54; r += 12) {
    ctx.strokeStyle = lit ? 'rgba(255, 250, 220, 0.72)' : 'rgba(203, 230, 240, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, lensCenterY, r * 0.85, r * 1.18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Central wick or roaring flame
  if (lit) {
    const flicker = Math.sin(time * 16) * 4;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(cx - 18, lensCenterY + 26);
    ctx.quadraticCurveTo(cx + flicker, lensCenterY - 46, cx + 18, lensCenterY + 26);
    ctx.fill();

    ctx.fillStyle = '#fff9d6';
    ctx.beginPath();
    ctx.moveTo(cx - 10, lensCenterY + 22);
    ctx.quadraticCurveTo(cx - flicker * 0.5, lensCenterY - 26, cx + 10, lensCenterY + 22);
    ctx.fill();
  } else {
    // Brass burner + unlit wick (glistening golden if oiled!)
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(cx - 14, lensCenterY + 12, 28, 18);
    ctx.fillStyle = world.flags.lampOiled ? '#f2c15a' : '#242930';
    ctx.fillRect(cx - 4, lensCenterY - 4, 8, 18);
  }

  // Brass ribs & dome cap
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx - 50, lensTop, 100, lensBottom - lensTop, 28);
  ctx.stroke();

  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.moveTo(cx - 54, lensTop + 4);
  ctx.quadraticCurveTo(cx, lensTop - 44, cx + 54, lensTop + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 12, lensTop - 38, 24, 18);
}

/** Paint the Lighthouse Keeper with a clear silhouette, sou'wester cap, scarf, and stride. */
export function drawKeeper(ctx, x, y, facing = 1, walkCycle = 0, carryingLight = true, time = 0) {
  ctx.save();
  ctx.translate(x, y);

  // Soft contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const stride = Math.sin(walkCycle * 9) * 10;
  const bob = Math.abs(Math.sin(walkCycle * 9)) * 3 + Math.sin(time * 2.2) * 1.2;

  ctx.scale(facing, 1);
  ctx.translate(0, -bob);

  // Boots
  ctx.fillStyle = '#181412';
  ctx.beginPath();
  ctx.roundRect(-12 + stride * 0.7, -22, 12, 22, 4);
  ctx.roundRect(2 - stride * 0.7, -22, 12, 22, 4);
  ctx.fill();

  // Oilskin coat flare
  ctx.fillStyle = PALETTE.keeperCoat;
  ctx.beginPath();
  ctx.moveTo(-24, -18);
  ctx.lineTo(-16, -98);
  ctx.lineTo(16, -98);
  ctx.lineTo(26, -18);
  ctx.closePath();
  ctx.fill();

  // Coat shading & brass buttons
  ctx.fillStyle = PALETTE.keeperCoatShade;
  ctx.beginPath();
  ctx.moveTo(-24, -18);
  ctx.lineTo(-16, -98);
  ctx.lineTo(-2, -98);
  ctx.lineTo(-4, -18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.brassBright;
  for (let by = -82; by <= -38; by += 14) {
    ctx.beginPath();
    ctx.arc(6, by, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crimson wool scarf
  ctx.fillStyle = PALETTE.keeperScarf;
  ctx.beginPath();
  ctx.roundRect(-16, -104, 32, 14, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-14, -96);
  ctx.lineTo(-24, -72);
  ctx.lineTo(-12, -70);
  ctx.closePath();
  ctx.fill();

  // Head & beard
  ctx.fillStyle = PALETTE.keeperSkin;
  ctx.beginPath();
  ctx.arc(2, -118, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b9c2cc';
  ctx.beginPath();
  ctx.arc(4, -112, 11, 0, Math.PI);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#1b222c';
  ctx.beginPath();
  ctx.arc(8, -120, 2, 0, Math.PI * 2);
  ctx.fill();

  // Peaked watch cap
  ctx.fillStyle = '#152436';
  ctx.beginPath();
  ctx.arc(0, -125, 15, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0e1826';
  ctx.beginPath();
  ctx.moveTo(-14, -125);
  ctx.lineTo(22, -122);
  ctx.lineTo(15, -128);
  ctx.closePath();
  ctx.fill();

  // Forward arm holding small dim brass hand-lantern
  ctx.strokeStyle = PALETTE.keeperCoat;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -88);
  ctx.lineTo(23, -64 - stride * 0.25);
  ctx.stroke();

  if (carryingLight) {
    const lx = 25;
    const ly = -54 - stride * 0.25;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 28);
    glow.addColorStop(0, 'rgba(255, 224, 140, 0.55)');
    glow.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.brassMid;
    ctx.fillRect(lx - 5, ly - 8, 10, 14);
    ctx.fillStyle = '#ffe59c';
    ctx.fillRect(lx - 3, ly - 5, 6, 8);
  }

  ctx.restore();
}

/** Paint Kiki the Lighthouse Cat with expressive ears, blinking amber eyes, and swishing tail. */
export function drawKikiCat(ctx, x, y, mood = 'stubborn', walkCycle = 0, time = 0) {
  ctx.save();
  ctx.translate(x, y);

  // Contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const purrBob = mood === 'happy' ? Math.sin(time * 4) * 1.2 : 0;
  const walkHop = walkCycle > 0 ? Math.abs(Math.sin(walkCycle * 11)) * 4 : 0;
  ctx.translate(0, -purrBob - walkHop);

  // Swishing striped tail
  const tailWag = Math.sin(time * (mood === 'annoyed' ? 5.2 : 2.6)) * 9;
  ctx.strokeStyle = PALETTE.kikiFur;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, -10);
  ctx.quadraticCurveTo(32, -16 + tailWag, 28, -36 + tailWag * 0.5);
  ctx.stroke();

  // Plump body
  ctx.fillStyle = PALETTE.kikiFur;
  ctx.beginPath();
  ctx.ellipse(0, -18, 17, 19, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cream chest bib
  ctx.fillStyle = PALETTE.kikiCream;
  ctx.beginPath();
  ctx.ellipse(-3, -15, 9, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tabby back stripes
  ctx.strokeStyle = PALETTE.kikiStripe;
  ctx.lineWidth = 2.5;
  for (let s = -1; s <= 1; s++) {
    ctx.beginPath();
    ctx.moveTo(6, -24 + s * 6);
    ctx.lineTo(14, -22 + s * 6);
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = PALETTE.kikiFur;
  ctx.beginPath();
  ctx.arc(-3, -40, 14, 0, Math.PI * 2);
  ctx.fill();

  // Pointed ears (flattened slightly if annoyed)
  const earTilt = mood === 'annoyed' ? 4 : 0;
  ctx.fillStyle = PALETTE.kikiFur;
  ctx.beginPath();
  ctx.moveTo(-14, -47);
  ctx.lineTo(-16, -63 + earTilt);
  ctx.lineTo(-5, -52);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(2, -52);
  ctx.lineTo(11, -63 + earTilt);
  ctx.lineTo(11, -47);
  ctx.closePath();
  ctx.fill();

  // Inner ear pink
  ctx.fillStyle = '#e79e8d';
  ctx.beginPath();
  ctx.moveTo(-13, -49);
  ctx.lineTo(-14, -58 + earTilt);
  ctx.lineTo(-7, -51);
  ctx.closePath();
  ctx.fill();

  // Blinking amber eyes
  const isBlinking = Math.sin(time * 1.4) > 0.96;
  if (isBlinking || mood === 'happy') {
    ctx.strokeStyle = '#2d1c10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-8, -40, 3, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -40, 3, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f8cc4b';
    ctx.beginPath();
    ctx.arc(-8, -40, 3.2, 0, Math.PI * 2);
    ctx.arc(2, -40, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181410';
    ctx.fillRect(-8.8, -42.5, 1.6, 5);
    ctx.fillRect(1.2, -42.5, 1.6, 5);
  }

  // Nose & whiskers
  ctx.fillStyle = '#e0867e';
  ctx.beginPath();
  ctx.arc(-3, -35, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 245, 230, 0.72)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-11, -35);
  ctx.lineTo(-22, -37);
  ctx.moveTo(-11, -33);
  ctx.lineTo(-21, -32);
  ctx.moveTo(5, -35);
  ctx.lineTo(16, -37);
  ctx.moveTo(5, -33);
  ctx.lineTo(15, -32);
  ctx.stroke();

  // Paws
  ctx.fillStyle = PALETTE.kikiCream;
  ctx.beginPath();
  ctx.ellipse(-9, -1, 5, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(3, -1, 5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Happy purr note floating above when fed
  if (mood === 'happy') {
    const floatY = -72 - ((time * 14) % 16);
    const alpha = 1 - ((time * 14) % 16) / 16;
    ctx.fillStyle = `rgba(246, 212, 128, ${alpha.toFixed(2)})`;
    ctx.font = `bold 16px ${FONT_SERIF}`;
    ctx.fillText('♪', 14, floatY);
  }

  ctx.restore();
}

/** Paint crisp, recognizable inventory/world icons for dried_fish, oil_can, and flint. */
export function drawItemIcon(ctx, itemId, cx, cy, size = 48) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 48;
  ctx.scale(s, s);

  if (itemId === 'dried_fish') {
    // Dried silver-blue cured herring
    ctx.rotate(-0.22);
    const fishGrad = ctx.createLinearGradient(-18, -8, 18, 8);
    fishGrad.addColorStop(0, '#c6dae6');
    fishGrad.addColorStop(0.5, '#7ba0b8');
    fishGrad.addColorStop(1, '#4c6d82');
    ctx.fillStyle = fishGrad;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(0, -13, 14, -2);
    ctx.lineTo(22, -9);
    ctx.lineTo(19, 0);
    ctx.lineTo(22, 9);
    ctx.lineTo(14, 2);
    ctx.quadraticCurveTo(0, 13, -18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#243746';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Eye & twine tie
    ctx.fillStyle = '#18242e';
    ctx.beginPath();
    ctx.arc(-11, -1.5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9bf8c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, -4);
    ctx.lineTo(13, 4);
    ctx.stroke();
  } else if (itemId === 'oil_can') {
    // Brass oil can with curved spout & handle
    const brass = ctx.createLinearGradient(-12, -10, 12, 14);
    brass.addColorStop(0, '#f5d484');
    brass.addColorStop(0.55, '#c28d3a');
    brass.addColorStop(1, '#75501c');

    // Spout
    ctx.strokeStyle = '#d4a34f';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.quadraticCurveTo(16, -14, 21, -20);
    ctx.stroke();

    // Handle
    ctx.strokeStyle = '#996a24';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(-12, 2, 8, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    // Can body
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.moveTo(-12, 15);
    ctx.lineTo(-9, -4);
    ctx.lineTo(9, -4);
    ctx.lineTo(12, 15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#473010';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Dome cap
    ctx.fillStyle = '#ebd086';
    ctx.beginPath();
    ctx.ellipse(0, -4, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'flint') {
    // Faceted dark charcoal flint stone + curved steel striker + golden spark
    ctx.fillStyle = '#3b424c';
    ctx.beginPath();
    ctx.moveTo(-16, 4);
    ctx.lineTo(-8, -12);
    ctx.lineTo(6, -8);
    ctx.lineTo(11, 8);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#738294';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Forged steel striker loop
    ctx.strokeStyle = '#b4c2d1';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(8, 2, 11, -Math.PI * 0.7, Math.PI * 0.7);
    ctx.stroke();

    // Tiny golden spark emblem
    ctx.fillStyle = '#ffdf78';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(3, -11);
    ctx.lineTo(10, -9);
    ctx.lineTo(3, -7);
    ctx.lineTo(0, 0);
    ctx.lineTo(-3, -7);
    ctx.lineTo(-10, -9);
    ctx.lineTo(-3, -11);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/** Paint a subtle breathing brass glint + focus ring so usable hotspots read clearly. */
export function drawHotspotGlint(ctx, x, y, time, isHovered, isFocused) {
  const pulse = 0.55 + 0.45 * Math.sin(time * 3.1 + x * 0.02);
  const scale = isHovered || isFocused ? 1.38 : 0.92 + pulse * 0.2;
  const alpha = isHovered || isFocused ? 0.95 : 0.52 + pulse * 0.28;

  ctx.save();
  ctx.translate(x, y);

  // Outer brass ring
  ctx.strokeStyle = `rgba(243, 203, 116, ${(alpha * 0.55).toFixed(2)})`;
  ctx.lineWidth = isHovered || isFocused ? 2.2 : 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 12 * scale, 0, Math.PI * 2);
  ctx.stroke();

  // Four-point star glint
  ctx.fillStyle = `rgba(255, 232, 166, ${alpha.toFixed(2)})`;
  const arm = 9 * scale;
  const waist = 2.4 * scale;
  ctx.beginPath();
  ctx.moveTo(0, -arm);
  ctx.lineTo(waist, -waist);
  ctx.lineTo(arm, 0);
  ctx.lineTo(waist, waist);
  ctx.lineTo(0, arm);
  ctx.lineTo(-waist, waist);
  ctx.lineTo(-arm, 0);
  ctx.lineTo(-waist, -waist);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/** Paint hover/focus label tooltip above a hotspot. */
export function drawHotspotTooltip(ctx, x, y, label, actionHint) {
  ctx.save();
  ctx.font = `bold 15px ${FONT_SANS}`;
  const textWidth = ctx.measureText(label).width;
  ctx.font = `12px ${FONT_SANS}`;
  const hintWidth = actionHint ? ctx.measureText(actionHint).width : 0;
  const boxW = Math.max(textWidth, hintWidth) + 28;
  const boxH = actionHint ? 46 : 30;
  const bx = Math.max(16, Math.min(1280 - boxW - 16, x - boxW / 2));
  const by = Math.max(66, y - boxH - 18);

  ctx.fillStyle = 'rgba(11, 18, 30, 0.92)';
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.uiGold;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.uiText;
  ctx.font = `bold 15px ${FONT_SANS}`;
  ctx.fillText(label, bx + boxW / 2, by + 19);

  if (actionHint) {
    ctx.fillStyle = PALETTE.uiGold;
    ctx.font = `12px ${FONT_SANS}`;
    ctx.fillText(actionHint, bx + boxW / 2, by + 37);
  }
  ctx.restore();
}

/** Paint custom painterly cursor (eye = look, hand = take/use, speech = talk, stairs = climb). */
export function drawCustomCursor(ctx, x, y, mode, armedItemId) {
  ctx.save();
  ctx.translate(x, y);

  // Subtle brass pointer tip
  ctx.fillStyle = PALETTE.uiGold;
  ctx.strokeStyle = '#0e141f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(15, 9);
  ctx.lineTo(8, 11);
  ctx.lineTo(12, 19);
  ctx.lineTo(8, 21);
  ctx.lineTo(4, 13);
  ctx.lineTo(0, 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (mode !== 'default') {
    ctx.translate(24, 22);
    ctx.fillStyle = 'rgba(13, 21, 35, 0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.uiGold;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (mode === 'item' && armedItemId) {
      drawItemIcon(ctx, armedItemId, 0, 0, 22);
    } else if (mode === 'eye') {
      ctx.strokeStyle = PALETTE.uiText;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.quadraticCurveTo(0, -7, 8, 0);
      ctx.quadraticCurveTo(0, 7, -8, 0);
      ctx.stroke();
      ctx.fillStyle = PALETTE.uiGold;
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'speech') {
      ctx.fillStyle = PALETTE.uiText;
      ctx.beginPath();
      ctx.roundRect(-7, -6, 14, 10, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.lineTo(-6, 8);
      ctx.lineTo(0, 4);
      ctx.fill();
    } else if (mode === 'hand' || mode === 'stairs') {
      ctx.fillStyle = PALETTE.uiGold;
      ctx.beginPath();
      if (mode === 'stairs') {
        ctx.moveTo(0, -7);
        ctx.lineTo(6, 0);
        ctx.lineTo(2, 0);
        ctx.lineTo(2, 7);
        ctx.lineTo(-2, 7);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-6, 0);
      } else {
        ctx.roundRect(-5, -3, 10, 9, 3);
        ctx.rect(-5, -8, 2.5, 6);
        ctx.rect(-1.2, -9, 2.5, 7);
        ctx.rect(2.5, -8, 2.5, 6);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

/** Paint faint paper grain and edge vignette across the logical viewport. */
export function drawVignetteAndGrain(ctx, width, height, grainCanvas, warmth = 0) {
  if (grainCanvas) {
    ctx.save();
    ctx.globalAlpha = 0.25;
    const pattern = ctx.createPattern(grainCanvas, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    width * 0.34,
    width * 0.5,
    height * 0.5,
    width * 0.72
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(
    1,
    warmth > 0 ? 'rgba(28, 16, 14, 0.32)' : 'rgba(5, 9, 16, 0.46)'
  );
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
}
