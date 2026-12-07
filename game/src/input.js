// Unified Pointer Events and keyboard controls, hotspot picking, and contextual cursor state.
import { DIALOGUE_ZONE, SCENE_ZONE } from './config.js';
import { finishOrDismissDialogue } from './dialogue.js';
import {
  hitTestInventory,
  selectItem,
  selectSlotByIndex,
  toggleInventory,
} from './inventory.js';
import {
  ENDING_RESTART_RECT,
  HUD_MUTE_RECT,
  HUD_RESTART_RECT,
  TITLE_START_RECT,
} from './render.js';
import {
  commandHotspot,
  commandWalkTo,
  findHotspotAt,
  getSceneHotspots,
  resetWorld,
  startGame,
  transitionToDawnEnding,
} from './world.js';

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Create input controller handling mouse/touch pointer events and full keyboard play. */
export function createInputController(canvas, world, audio, getTransform, onUserActivity) {
  const uiState = {
    pointerPos: { x: 640, y: 360 },
    pointerInside: false,
    hoveredHotspotId: null,
    hoveredSlotIndex: -1,
    hoveredButton: null,
    focusedIndex: -1,
    activeHotspotId: null,
    cursorMode: 'default',
  };

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const tr = getTransform();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;
    return {
      x: (cx - tr.offsetX) / tr.scale,
      y: (cy - tr.offsetY) / tr.scale,
    };
  }

  function refreshHover(lx, ly) {
    uiState.hoveredButton = null;
    uiState.hoveredSlotIndex = -1;
    uiState.hoveredHotspotId = null;

    if (world.phase === 'title') {
      if (pointInRect(lx, ly, TITLE_START_RECT)) {
        uiState.hoveredButton = 'start';
        uiState.cursorMode = 'hand';
      } else {
        uiState.cursorMode = 'default';
      }
      uiState.activeHotspotId = null;
      return;
    }

    if (pointInRect(lx, ly, HUD_MUTE_RECT)) {
      uiState.hoveredButton = 'hud_mute';
      uiState.cursorMode = 'hand';
      uiState.activeHotspotId = null;
      return;
    }
    if (pointInRect(lx, ly, HUD_RESTART_RECT)) {
      uiState.hoveredButton = 'hud_restart';
      uiState.cursorMode = 'hand';
      uiState.activeHotspotId = null;
      return;
    }

    if (world.phase === 'ending') {
      if (pointInRect(lx, ly, ENDING_RESTART_RECT)) {
        uiState.hoveredButton = 'ending_restart';
        uiState.cursorMode = 'hand';
      } else {
        uiState.cursorMode = 'default';
      }
      uiState.activeHotspotId = null;
      return;
    }

    const invHit = hitTestInventory(world.inventory, lx, ly);
    if (invHit) {
      if (invHit.type === 'slot' && invHit.itemId) {
        uiState.hoveredSlotIndex = invHit.index;
        uiState.cursorMode = 'hand';
      } else if (invHit.type === 'toggle') {
        uiState.cursorMode = 'hand';
      } else {
        uiState.cursorMode = 'default';
      }
      uiState.activeHotspotId = null;
      return;
    }

    if (world.phase === 'playing') {
      const spot = findHotspotAt(world, lx, ly);
      if (spot) {
        uiState.hoveredHotspotId = spot.id;
        uiState.activeHotspotId = spot.id;
        uiState.cursorMode = world.inventory.selectedId
          ? 'item'
          : spot.cursorMode(world);
        return;
      }
    }

    uiState.activeHotspotId =
      uiState.focusedIndex >= 0
        ? getSceneHotspots(world)[uiState.focusedIndex]?.id ?? null
        : null;
    uiState.cursorMode = world.inventory.selectedId ? 'item' : 'default';
  }

  function handlePointerMove(e) {
    const pos = toLogical(e.clientX, e.clientY);
    uiState.pointerPos = pos;
    uiState.pointerInside = true;
    uiState.focusedIndex = -1;
    refreshHover(pos.x, pos.y);
  }

  function handlePointerLeave() {
    uiState.pointerInside = false;
    uiState.hoveredHotspotId = null;
    uiState.hoveredButton = null;
    uiState.hoveredSlotIndex = -1;
  }

  function handlePointerDown(e) {
    e.preventDefault();
    onUserActivity?.();
    audio?.unlock?.();
    const pos = toLogical(e.clientX, e.clientY);
    uiState.pointerPos = pos;
    uiState.pointerInside = true;
    refreshHover(pos.x, pos.y);

    if (world.phase === 'title') {
      if (pointInRect(pos.x, pos.y, TITLE_START_RECT) || pos.y > 140) {
        audio?.playUiTick?.();
        startGame(world, audio);
      }
      return;
    }

    if (pointInRect(pos.x, pos.y, HUD_MUTE_RECT)) {
      audio?.toggleMute?.();
      return;
    }
    if (pointInRect(pos.x, pos.y, HUD_RESTART_RECT)) {
      audio?.playUiTick?.();
      resetWorld(world);
      startGame(world, audio);
      uiState.focusedIndex = -1;
      return;
    }

    if (world.phase === 'lighting') {
      transitionToDawnEnding(world, audio);
      return;
    }

    if (world.phase === 'ending') {
      if (pointInRect(pos.x, pos.y, ENDING_RESTART_RECT)) {
        audio?.playUiTick?.();
        resetWorld(world);
        startGame(world, audio);
      }
      return;
    }

    // Inventory clicks
    const invHit = hitTestInventory(world.inventory, pos.x, pos.y);
    if (invHit) {
      if (invHit.type === 'toggle') {
        audio?.playUiTick?.();
        toggleInventory(world.inventory);
      } else if (invHit.type === 'slot' && invHit.itemId) {
        audio?.playUiTick?.();
        selectItem(world.inventory, invHit.itemId);
      }
      refreshHover(pos.x, pos.y);
      return;
    }

    // Dialogue box click completes typewriter or dismisses
    if (world.dialogue.active && pointInRect(pos.x, pos.y, DIALOGUE_ZONE)) {
      audio?.playUiTick?.();
      finishOrDismissDialogue(world.dialogue);
      return;
    }

    // Right click cancels armed item or examines hotspot
    if (e.button === 2) {
      const spot = findHotspotAt(world, pos.x, pos.y);
      if (spot) {
        commandHotspot(world, spot.id, 'look', audio);
      } else if (world.inventory.selectedId) {
        selectItem(world.inventory, null);
      }
      refreshHover(pos.x, pos.y);
      return;
    }

    // Scene hotspot or floor walk
    if (pointInRect(pos.x, pos.y, SCENE_ZONE)) {
      const spot = findHotspotAt(world, pos.x, pos.y);
      if (spot) {
        commandHotspot(world, spot.id, 'use', audio);
      } else {
        commandWalkTo(world, pos.x, pos.y);
      }
      refreshHover(pos.x, pos.y);
    }
  }

  function handleKeyDown(e) {
    const key = e.key;
    onUserActivity?.();
    audio?.unlock?.();

    if (['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(key)) {
      e.preventDefault();
    }

    if (key === 'm' || key === 'M') {
      audio?.toggleMute?.();
      return;
    }

    if (world.phase === 'title') {
      if (key === 'Enter' || key === ' ') {
        audio?.playUiTick?.();
        startGame(world, audio);
      }
      return;
    }

    if (key === 'r' || key === 'R') {
      audio?.playUiTick?.();
      resetWorld(world);
      startGame(world, audio);
      uiState.focusedIndex = -1;
      uiState.activeHotspotId = null;
      return;
    }

    if (world.phase === 'lighting') {
      if (key === 'Enter' || key === ' ') {
        transitionToDawnEnding(world, audio);
      }
      return;
    }

    if (world.phase === 'ending') {
      if (key === 'Enter' || key === ' ') {
        audio?.playUiTick?.();
        resetWorld(world);
        startGame(world, audio);
      }
      return;
    }

    if (key === 'i' || key === 'I') {
      audio?.playUiTick?.();
      toggleInventory(world.inventory);
      return;
    }

    if (['1', '2', '3', '4'].includes(key)) {
      const idx = Number(key) - 1;
      if (idx < world.inventory.items.length) {
        audio?.playUiTick?.();
        selectSlotByIndex(world.inventory, idx);
      }
      return;
    }

    if (key === 'Escape') {
      if (world.inventory.selectedId) {
        selectItem(world.inventory, null);
      } else if (world.dialogue.active) {
        finishOrDismissDialogue(world.dialogue);
      }
      return;
    }

    const spots = getSceneHotspots(world);
    if (key === 'Tab' || key === 'ArrowRight' || key === 'ArrowDown') {
      const delta = e.shiftKey && key === 'Tab' ? -1 : 1;
      uiState.focusedIndex =
        uiState.focusedIndex < 0
          ? 0
          : (uiState.focusedIndex + delta + spots.length) % spots.length;
      uiState.activeHotspotId = spots[uiState.focusedIndex]?.id ?? null;
      audio?.playUiTick?.();
      return;
    }

    if (key === 'ArrowLeft' || key === 'ArrowUp') {
      uiState.focusedIndex =
        uiState.focusedIndex < 0
          ? spots.length - 1
          : (uiState.focusedIndex - 1 + spots.length) % spots.length;
      uiState.activeHotspotId = spots[uiState.focusedIndex]?.id ?? null;
      audio?.playUiTick?.();
      return;
    }

    if (key === 'l' || key === 'L') {
      const focused = spots[uiState.focusedIndex];
      if (focused) {
        commandHotspot(world, focused.id, 'look', audio);
      }
      return;
    }

    if (key === 'Enter' || key === ' ') {
      const focused = spots[uiState.focusedIndex];
      if (focused) {
        commandHotspot(world, focused.id, 'use', audio);
        return;
      }
      if (world.dialogue.active) {
        finishOrDismissDialogue(world.dialogue);
      }
    }
  }

  function handleContextMenu(e) {
    e.preventDefault();
  }

  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerleave', handlePointerLeave);
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('contextmenu', handleContextMenu);
  window.addEventListener('keydown', handleKeyDown);

  return {
    uiState,
    refreshHover: () => refreshHover(uiState.pointerPos.x, uiState.pointerPos.y),
    destroy: () => {
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    },
  };
}
