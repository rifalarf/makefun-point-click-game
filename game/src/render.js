// Responsive canvas scaling, scene & UI rendering, title screen, dawn ending, and custom cursor.
import {
  drawCottageBackdrop,
  drawCustomCursor,
  drawHotspotGlint,
  drawHotspotTooltip,
  drawKeeper,
  drawKikiCat,
  drawLampRoomBackdrop,
  drawSkyAndSea,
  drawVignetteAndGrain,
} from './art.js';
import {
  DIALOGUE_ZONE,
  FONT_SANS,
  FONT_SERIF,
  HUD_ZONE,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PALETTE,
  SCENE_ZONE,
} from './config.js';
import { drawDialogueBox } from './dialogue.js';
import { drawInventoryStrip } from './inventory.js';
import {
  SCENE_COTTAGE,
  getHotspotGlintPos,
  getHotspotRect,
  getSceneHotspots,
} from './world.js';

export const TITLE_START_RECT = { x: 490, y: 500, w: 300, h: 64 };
export const ENDING_RESTART_RECT = { x: 960, y: 122, w: 230, h: 52 };
export const HUD_MUTE_RECT = { x: 1152, y: 12, w: 108, h: 32 };
export const HUD_RESTART_RECT = { x: 1028, y: 12, w: 112, h: 32 };

/** Single resize helper: applies DPR (capped at 2) and computes uniform logical transform. */
export function resizeCanvas(canvas, ctx) {
  const rect = canvas.getBoundingClientRect();
  const cssW = Math.max(1, rect.width || window.innerWidth);
  const cssH = Math.max(1, rect.height || window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const scale = Math.min(cssW / LOGICAL_WIDTH, cssH / LOGICAL_HEIGHT);
  const offsetX = (cssW - LOGICAL_WIDTH * scale) / 2;
  const offsetY = (cssH - LOGICAL_HEIGHT * scale) / 2;

  return { scale, offsetX, offsetY, dpr, cssW, cssH };
}

/** Paint the entire frame in 1280x800 logical coordinates. */
export function renderGame(ctx, world, uiState, audio, grainCanvas, transform) {
  ctx.save();
  ctx.fillStyle = '#070b13';
  ctx.fillRect(0, 0, transform.cssW, transform.cssH);

  ctx.translate(transform.offsetX, transform.offsetY);
  ctx.scale(transform.scale, transform.scale);

  // Micro screenshake on lamp ignition
  if (world.shakeTimer > 0) {
    const mag = world.shakeIntensity * (world.shakeTimer / 0.35);
    const sx = Math.sin(world.time * 75) * mag;
    const sy = Math.cos(world.time * 62) * mag * 0.6;
    ctx.translate(sx, sy);
  }

  ctx.beginPath();
  ctx.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.clip();

  if (world.phase === 'title') {
    drawTitleScreen(ctx, world, uiState);
  } else {
    drawActiveGameplay(ctx, world, uiState, audio);
  }

  drawVignetteAndGrain(
    ctx,
    LOGICAL_WIDTH,
    LOGICAL_HEIGHT,
    grainCanvas,
    world.phase === 'ending' ? 1 : 0
  );

  // Paint custom cursor in logical space (when pointer active or staged for shot)
  const cursorPos = world.stagedCursorPos ?? (uiState.pointerInside ? uiState.pointerPos : null);
  if (cursorPos) {
    drawCustomCursor(
      ctx,
      cursorPos.x,
      cursorPos.y,
      uiState.cursorMode,
      world.inventory.selectedId
    );
  }

  ctx.restore();
}

function drawTitleScreen(ctx, world, uiState) {
  drawSkyAndSea(ctx, { x: 0, y: 0, w: LOGICAL_WIDTH, h: LOGICAL_HEIGHT }, 'dusk', world.time, 0.52);

  // Lighthouse tower silhouette on left cliff
  ctx.fillStyle = '#121923';
  ctx.beginPath();
  ctx.moveTo(148, 800);
  ctx.lineTo(176, 220);
  ctx.lineTo(256, 220);
  ctx.lineTo(288, 800);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d2736';
  ctx.fillRect(166, 206, 100, 18);
  ctx.fillStyle = 'rgba(130, 175, 200, 0.35)';
  ctx.fillRect(184, 148, 64, 58);
  ctx.fillStyle = '#0d131c';
  ctx.beginPath();
  ctx.moveTo(174, 148);
  ctx.lineTo(216, 106);
  ctx.lineTo(258, 148);
  ctx.closePath();
  ctx.fill();

  // Title plaque
  ctx.fillStyle = 'rgba(10, 17, 29, 0.84)';
  ctx.beginPath();
  ctx.roundRect(300, 162, 680, 290, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.uiGold;
  ctx.font = `bold 15px ${FONT_SANS}`;
  ctx.fillText('BLACKTOOTH POINT LIGHTHOUSE  •  NIGHT WATCH', 640, 208);

  ctx.fillStyle = PALETTE.uiText;
  ctx.font = `bold 58px ${FONT_SERIF}`;
  ctx.fillText('The Lantern Keeper', 640, 278);

  ctx.fillStyle = PALETTE.uiMuted;
  ctx.font = `20px ${FONT_SERIF}`;
  ctx.fillText(
    'A storm drives The Halcyon toward the reef, and the great lamp is dark.',
    640,
    336
  );
  ctx.fillText(
    'Bribe Kiki the cat, claim the dry flint and oil, and wake the beacon before dawn.',
    640,
    370
  );

  ctx.fillStyle = '#9db3c7';
  ctx.font = `14px ${FONT_SANS}`;
  ctx.fillText(
    'Mouse: Click to walk & interact • Right-click: Look  |  Keyboard: Tab / Arrows, Enter, I, 1-4',
    640,
    418
  );

  // Start button
  const btn = TITLE_START_RECT;
  const hovered = uiState.hoveredButton === 'start';
  ctx.fillStyle = hovered ? '#c6933f' : '#9a6e28';
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = '#121822';
  ctx.font = `bold 22px ${FONT_SERIF}`;
  ctx.fillText('Begin the Watch', btn.x + btn.w / 2, btn.y + 40);
}

function drawActiveGameplay(ctx, world, uiState, audio) {
  if (world.scene === SCENE_COTTAGE) {
    drawCottageBackdrop(ctx, world, world.time);
  } else {
    drawLampRoomBackdrop(ctx, world, world.time);
  }

  // Click destination ripples on the floor
  for (const r of world.ripples) {
    const t = r.age / r.maxAge;
    ctx.strokeStyle = `rgba(243, 203, 116, ${(1 - t).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 10 + t * 24, 4 + t * 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Draw Kiki & Keeper sorted cleanly by Y depth
  const actors = [];
  if (world.scene === SCENE_COTTAGE || world.phase === 'ending') {
    actors.push({
      y: world.kiki.y,
      draw: () =>
        drawKikiCat(ctx, world.kiki.x, world.kiki.y, world.kiki.mood, world.kiki.walkCycle, world.time),
    });
  }
  actors.push({
    y: world.keeper.y,
    draw: () =>
      drawKeeper(
        ctx,
        world.keeper.x,
        world.keeper.y,
        world.keeper.facing,
        world.keeper.walkCycle,
        !world.flags.lampLit,
        world.time
      ),
  });
  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) actor.draw();

  // Hotspot glints & hover outline during play
  if (world.phase === 'playing') {
    const spots = getSceneHotspots(world);
    const activeId = world.stagedHoverId ?? uiState.activeHotspotId;
    for (const spot of spots) {
      const glint = getHotspotGlintPos(spot, world);
      const isActive = activeId === spot.id;
      drawHotspotGlint(
        ctx,
        glint.x,
        glint.y,
        world.time,
        uiState.hoveredHotspotId === spot.id || world.stagedHoverId === spot.id,
        isActive
      );
      if (isActive) {
        const r = getHotspotRect(spot, world);
        ctx.save();
        ctx.strokeStyle = 'rgba(243, 203, 116, 0.58)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 8);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (activeId) {
      const activeSpot = spots.find((s) => s.id === activeId);
      if (activeSpot) {
        const glint = getHotspotGlintPos(activeSpot, world);
        const hint = world.inventory.selectedId
          ? activeSpot.actionHint(world)
          : activeSpot.actionHint(world);
        drawHotspotTooltip(ctx, glint.x, glint.y, activeSpot.label, hint);
      }
    }
  }

  // Particles (sparks, oil droplets, flame embers)
  for (const p of world.particles) {
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Dawn Ending banner & Play Again button
  if (world.phase === 'ending') {
    drawDawnEndingOverlay(ctx, uiState);
  }

  // Top HUD bar, Dialogue box, and Inventory strip
  drawTopHud(ctx, world, uiState, audio);
  drawDialogueBox(ctx, world.dialogue, world.time);
  if (world.phase !== 'ending') {
    drawInventoryStrip(ctx, world.inventory, uiState.hoveredSlotIndex, world.time);
  } else {
    drawEndingFooterBar(ctx);
  }
}

function drawTopHud(ctx, world, uiState, audio) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 16, 28, 0.92)';
  ctx.fillRect(HUD_ZONE.x, HUD_ZONE.y, HUD_ZONE.w, HUD_ZONE.h);
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, HUD_ZONE.h);
  ctx.lineTo(LOGICAL_WIDTH, HUD_ZONE.h);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.uiGold;
  ctx.font = `bold 20px ${FONT_SERIF}`;
  ctx.fillText('THE LANTERN KEEPER', 24, 35);

  const locationLabel =
    world.phase === 'ending'
      ? 'DAWN  •  THE HALCYON SAFE'
      : world.scene === SCENE_COTTAGE
      ? "SCENE 1: KEEPER'S COTTAGE (DUSK)"
      : 'SCENE 2: THE LAMP ROOM';
  ctx.fillStyle = PALETTE.uiText;
  ctx.font = `bold 14px ${FONT_SANS}`;
  ctx.fillText(locationLabel, 290, 34);

  // Objective status pill
  const objective = getObjectiveText(world);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.uiMuted;
  ctx.font = `13px ${FONT_SANS}`;
  ctx.fillText(objective, 1006, 33);

  // Restart & Mute buttons
  drawHudButton(ctx, HUD_RESTART_RECT, 'Restart [R]', uiState.hoveredButton === 'hud_restart');
  const muteLabel = audio?.isMuted?.() ? 'Sound: Off' : 'Sound: On';
  drawHudButton(ctx, HUD_MUTE_RECT, muteLabel, uiState.hoveredButton === 'hud_mute');
  ctx.restore();
}

function drawHudButton(ctx, rect, label, hovered) {
  ctx.fillStyle = hovered ? 'rgba(65, 86, 118, 0.9)' : 'rgba(26, 37, 56, 0.9)';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 7);
  ctx.fill();
  ctx.strokeStyle = hovered ? PALETTE.brassBright : PALETTE.brassDark;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.uiText;
  ctx.font = `bold 13px ${FONT_SANS}`;
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 21);
}

function getObjectiveText(world) {
  if (world.phase === 'ending') return 'Beacon lit — ship saved!';
  if (world.phase === 'lighting') return 'The Great Fresnel Lamp ignites!';
  if (!world.memory.kikiFed && !world.flags.fishTaken) return 'Goal: Find food for Kiki & fuel for the lamp';
  if (!world.memory.kikiFed) return 'Goal: Give the Dried Fish to Kiki';
  if (!world.flags.flintTaken) return 'Goal: Claim the Flint from under the rug';
  if (!world.flags.oilCanTaken) return 'Goal: Grab the Brass Oil Can on the bench';
  if (!world.flags.lampOiled) return 'Goal: Climb the stairs & pour oil into the tank';
  return 'Goal: Strike the Flint at the Great Fresnel Lamp';
}

function drawDawnEndingOverlay(ctx, uiState) {
  ctx.save();
  // Floating celebration card upper-left
  ctx.fillStyle = 'rgba(14, 23, 38, 0.84)';
  ctx.beginPath();
  ctx.roundRect(62, 92, 468, 128, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.uiGold;
  ctx.font = `bold 14px ${FONT_SANS}`;
  ctx.fillText('WATCH COMPLETE  •  DAWN AT BLACKTOOTH POINT', 86, 124);
  ctx.fillStyle = PALETTE.uiText;
  ctx.font = `bold 32px ${FONT_SERIF}`;
  ctx.fillText('The Beacon Burns True', 86, 165);
  ctx.fillStyle = PALETTE.uiMuted;
  ctx.font = `15px ${FONT_SERIF}`;
  ctx.fillText('The Halcyon cleared the reef by first light.', 86, 196);

  // Play Again button upper-right
  const btn = ENDING_RESTART_RECT;
  const hovered = uiState.hoveredButton === 'ending_restart';
  ctx.fillStyle = hovered ? '#d9a44a' : '#b27f30';
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 11);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#121822';
  ctx.font = `bold 18px ${FONT_SERIF}`;
  ctx.fillText('Play Again [Enter]', btn.x + btn.w / 2, btn.y + 32);
  ctx.restore();
}

function drawEndingFooterBar(ctx) {
  ctx.save();
  ctx.fillStyle = '#0d1421';
  ctx.fillRect(0, 684, LOGICAL_WIDTH, 116);
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 684);
  ctx.lineTo(LOGICAL_WIDTH, 684);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.uiGold;
  ctx.font = `bold 18px ${FONT_SERIF}`;
  ctx.fillText(
    'Thank you for keeping the light — press Enter, R, or click Play Again to restart.',
    640,
    748
  );
  ctx.restore();
}
