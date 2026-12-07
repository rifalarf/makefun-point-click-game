// Boot module: initializes canvas, audio, world (or ?shot= state), input, and animation loop.
import { createGrainCanvas } from './art.js';
import { createAudioEngine } from './audio.js';
import { FIXED_DT } from './config.js';
import { createInputController } from './input.js';
import { renderGame, resizeCanvas } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, stepWorld } from './world.js';

function boot() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shotParam = params.get('shot');
  const seedParam = Number(params.get('seed') ?? '1') || 1;

  const audio = createAudioEngine();
  const grainCanvas = createGrainCanvas(seedParam);

  let world;
  let frozenForShot = false;
  let stagedCursorMode = null;

  if (shotParam) {
    const staged = stageShot(shotParam, seedParam);
    world = staged.world;
    stagedCursorMode = staged.cursorMode;
    frozenForShot = true;
  } else {
    world = createWorld(seedParam);
  }

  let transform = resizeCanvas(canvas, ctx);
  const input = createInputController(
    canvas,
    world,
    audio,
    () => transform,
    () => {
      if (frozenForShot) {
        frozenForShot = false;
        world.stagedHoverId = null;
        world.stagedCursorPos = null;
      }
    }
  );

  if (stagedCursorMode) {
    input.uiState.cursorMode = stagedCursorMode;
  }

  function handleResize() {
    transform = resizeCanvas(canvas, ctx);
  }
  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', handleResize);

  let paused = false;
  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
  });

  // Read-only state handle for automated playtest verification (never uses network).
  window.__LANTERN_STATE__ = () => ({
    phase: world.phase,
    scene: world.scene,
    keeper: { x: world.keeper.x, y: world.keeper.y, walking: world.keeper.walking },
    kiki: { x: world.kiki.x, y: world.kiki.y, mood: world.kiki.mood },
    inventory: [...world.inventory.items],
    selectedItem: world.inventory.selectedId,
    inventoryOpen: world.inventory.open,
    memory: { ...world.memory },
    flags: { ...world.flags },
    dialogue: {
      active: world.dialogue.active,
      speaker: world.dialogue.speaker,
      text: world.dialogue.fullText,
    },
  });

  let lastTime = performance.now();
  let accumulator = 0;

  function frame(now) {
    const elapsed = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    if (!paused && !frozenForShot) {
      accumulator += elapsed;
      while (accumulator >= FIXED_DT) {
        stepWorld(world, FIXED_DT, audio);
        accumulator -= FIXED_DT;
      }
      if (!world.stagedHoverId) {
        input.refreshHover();
      }
    }

    renderGame(ctx, world, input.uiState, audio, grainCanvas, transform);
    if (shotParam && !window.__SHOT_READY) {
      window.__SHOT_READY = true;
    }
    window.requestAnimationFrame(frame);
  }

  renderGame(ctx, world, input.uiState, audio, grainCanvas, transform);
  if (shotParam) {
    window.__SHOT_READY = true;
  }
  window.requestAnimationFrame(frame);
}

boot();
