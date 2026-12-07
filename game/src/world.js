// World state machine, scene hotspots, puzzle chain, NPC memory, particles, and walking tween.
import { FLOOR_BAND, KEEPER_SPEED, LIGHTING_DURATION, MAX_PARTICLES, createSeededRng } from './config.js';
import {
  createDialogueState,
  getExamineDialogue,
  getFeedKikiDialogue,
  getKikiTalkDialogue,
  getRugRefusalDialogue,
  openDialogue,
  updateDialogue,
} from './dialogue.js';
import { ITEMS, addItem, createInventory, removeItem, selectItem } from './inventory.js';

export const SCENE_COTTAGE = 'cottage';
export const SCENE_LAMPROOM = 'lamproom';

export const HOTSPOTS = [
  {
    id: 'pantry',
    scene: SCENE_COTTAGE,
    label: 'Oak Pantry',
    rect: { x: 100, y: 162, w: 168, h: 318 },
    glintPos: { x: 214, y: 222 },
    standX: 252,
    standY: 518,
    cursorMode: (world) => (world.flags.fishTaken ? 'eye' : 'hand'),
    actionHint: (world) =>
      world.flags.fishTaken ? 'Inspect Pantry' : 'Take Dried Fish',
  },
  {
    id: 'oil_can',
    scene: SCENE_COTTAGE,
    label: 'Brass Oil Can',
    rect: { x: 316, y: 312, w: 146, h: 162 },
    glintPos: { x: 368, y: 350 },
    standX: 392,
    standY: 522,
    cursorMode: (world) => (world.flags.oilCanTaken ? 'eye' : 'hand'),
    actionHint: (world) =>
      world.flags.oilCanTaken ? 'Inspect Workbench' : 'Take Oil Can',
  },
  {
    id: 'kiki',
    scene: SCENE_COTTAGE,
    label: 'Kiki the Cat',
    rect: { x: 482, y: 448, w: 280, h: 98 },
    glintPos: { x: 660, y: 472 },
    standX: 598,
    standY: 526,
    dynamicRect: (world) => ({
      x: world.kiki.x - 44,
      y: world.kiki.y - 76,
      w: 88,
      h: 88,
    }),
    dynamicGlintPos: (world) => ({
      x: world.kiki.x + 24,
      y: world.kiki.y - 54,
    }),
    dynamicStandX: (world) => (world.kiki.x > 600 ? world.kiki.x - 95 : world.kiki.x + 86),
    cursorMode: (world) =>
      world.inventory.selectedId === 'dried_fish' ? 'hand' : 'speech',
    actionHint: (world) =>
      world.inventory.selectedId === 'dried_fish'
        ? 'Give Dried Fish to Kiki'
        : 'Talk to Kiki',
  },
  {
    id: 'rug',
    scene: SCENE_COTTAGE,
    label: 'Braided Rug',
    rect: { x: 632, y: 494, w: 186, h: 64 },
    glintPos: { x: 786, y: 528 },
    standX: 626,
    standY: 530,
    cursorMode: (world) => (world.flags.flintTaken ? 'eye' : 'hand'),
    actionHint: (world) =>
      !world.memory.kikiFed
        ? 'Lift Rug Corner'
        : world.flags.flintTaken
        ? 'Inspect Rug'
        : 'Take Flint Striker',
  },
  {
    id: 'window_cottage',
    scene: SCENE_COTTAGE,
    label: 'Sea Window',
    rect: { x: 834, y: 124, w: 196, h: 206 },
    glintPos: { x: 978, y: 186 },
    standX: 904,
    standY: 516,
    cursorMode: () => 'eye',
    actionHint: () => 'Watch The Halcyon',
  },
  {
    id: 'stairs_up',
    scene: SCENE_COTTAGE,
    label: 'Tower Stairs',
    rect: { x: 1068, y: 154, w: 166, h: 356 },
    glintPos: { x: 1152, y: 278 },
    standX: 1066,
    standY: 514,
    cursorMode: () => 'stairs',
    actionHint: () => 'Climb to Lamp Room',
  },
  {
    id: 'stairs_down',
    scene: SCENE_LAMPROOM,
    label: 'Cottage Hatch',
    rect: { x: 72, y: 424, w: 112, h: 100 },
    glintPos: { x: 124, y: 454 },
    standX: 196,
    standY: 516,
    cursorMode: () => 'stairs',
    actionHint: () => 'Descend to Cottage',
  },
  {
    id: 'logbook',
    scene: SCENE_LAMPROOM,
    label: 'Keeper Logbook',
    rect: { x: 196, y: 344, w: 112, h: 90 },
    glintPos: { x: 250, y: 364 },
    standX: 262,
    standY: 516,
    cursorMode: () => 'eye',
    actionHint: () => 'Read Logbook',
  },
  {
    id: 'oil_tank',
    scene: SCENE_LAMPROOM,
    label: 'Oil Tank',
    rect: { x: 374, y: 310, w: 92, h: 168 },
    glintPos: { x: 420, y: 342 },
    standX: 468,
    standY: 518,
    cursorMode: (world) =>
      !world.flags.lampOiled && world.inventory.selectedId === 'oil_can' ? 'hand' : 'eye',
    actionHint: (world) =>
      world.flags.lampOiled
        ? 'Gauge Full'
        : world.inventory.selectedId === 'oil_can'
        ? 'Pour Oil into Tank'
        : 'Check Oil Gauge',
  },
  {
    id: 'great_lamp',
    scene: SCENE_LAMPROOM,
    label: 'Great Fresnel Lamp',
    rect: { x: 566, y: 146, w: 148, h: 336 },
    glintPos: { x: 640, y: 268 },
    standX: 546,
    standY: 522,
    cursorMode: (world) => {
      if (world.flags.lampLit) return 'eye';
      if (world.inventory.selectedId === 'flint' || world.inventory.selectedId === 'oil_can') {
        return 'hand';
      }
      return 'eye';
    },
    actionHint: (world) => {
      if (world.flags.lampLit) return 'Beacon Blazing';
      if (world.inventory.selectedId === 'flint') return 'Strike Flint at Lamp';
      if (world.inventory.selectedId === 'oil_can') return 'Pour Oil';
      return 'Inspect Great Lamp';
    },
  },
  {
    id: 'window_lamp',
    scene: SCENE_LAMPROOM,
    label: 'Storm Glass & Reef',
    rect: { x: 864, y: 120, w: 320, h: 270 },
    glintPos: { x: 1020, y: 240 },
    standX: 938,
    standY: 516,
    cursorMode: () => 'eye',
    actionHint: () => 'Scan Blacktooth Reef',
  },
];

/** Create a fresh deterministic world state. */
export function createWorld(seed = 1) {
  return {
    seed,
    rng: createSeededRng(seed),
    phase: 'title',
    scene: SCENE_COTTAGE,
    time: 0,
    lightingTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    keeper: {
      x: 338,
      y: 528,
      targetX: 338,
      targetY: 528,
      facing: 1,
      walkCycle: 0,
      walking: false,
      stepAccum: 0,
      pendingAction: null,
    },
    kiki: {
      x: 718,
      y: 522,
      targetX: 718,
      targetY: 522,
      walkCycle: 0,
      moving: false,
      mood: 'stubborn',
    },
    inventory: createInventory(),
    dialogue: createDialogueState(),
    memory: {
      triedRugBeforeFeed: false,
      kikiFed: false,
      talkedToKiki: 0,
    },
    flags: {
      fishTaken: false,
      oilCanTaken: false,
      flintTaken: false,
      lampOiled: false,
      lampLit: false,
    },
    particles: [],
    ripples: [],
    stagedHoverId: null,
    stagedCursorPos: null,
  };
}

export function resetWorld(world, seed = world.seed) {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
}

export function startGame(world, audio, instantDialogue = false) {
  world.phase = 'playing';
  audio?.unlock?.();
  audio?.setSceneMood?.('dusk');
  openDialogue(
    world.dialogue,
    'Lantern Keeper',
    'The Halcyon is closing on Blacktooth Reef, and the great lamp is dark. I need fuel oil and a dry spark before dawn.',
    'keeper',
    instantDialogue
  );
}

export function getSceneHotspots(world) {
  return HOTSPOTS.filter((h) => h.scene === world.scene);
}

export function getHotspotRect(hotspot, world) {
  return hotspot.dynamicRect ? hotspot.dynamicRect(world) : hotspot.rect;
}

export function getHotspotGlintPos(hotspot, world) {
  return hotspot.dynamicGlintPos ? hotspot.dynamicGlintPos(world) : hotspot.glintPos;
}

export function getHotspotStandPos(hotspot, world) {
  return {
    x: hotspot.dynamicStandX ? hotspot.dynamicStandX(world) : hotspot.standX,
    y: hotspot.standY,
  };
}

export function findHotspotAt(world, x, y) {
  const list = getSceneHotspots(world);
  // Check top-priority interactive entities (Kiki before rug)
  for (const spot of list) {
    const r = getHotspotRect(spot, world);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return spot;
    }
  }
  return null;
}

/** Issue a walk command to a floor point with immediate ripple feedback. */
export function commandWalkTo(world, x, y) {
  if (world.phase !== 'playing') return;
  const clampedX = Math.max(FLOOR_BAND.minX, Math.min(FLOOR_BAND.maxX, x));
  const clampedY = Math.max(FLOOR_BAND.minY, Math.min(FLOOR_BAND.maxY, y));
  world.keeper.targetX = clampedX;
  world.keeper.targetY = clampedY;
  world.keeper.walking = true;
  world.keeper.pendingAction = null;
  if (Math.abs(clampedX - world.keeper.x) > 4) {
    world.keeper.facing = clampedX >= world.keeper.x ? 1 : -1;
  }
  spawnRipple(world, clampedX, clampedY);
}

/** Walk to a hotspot and execute look/use action on arrival (or immediately for look). */
export function commandHotspot(world, hotspotId, mode = 'use', audio = null, instantDialogue = false) {
  if (world.phase !== 'playing') return;
  const spot = HOTSPOTS.find((h) => h.id === hotspotId && h.scene === world.scene);
  if (!spot) return;

  const armedItem = world.inventory.selectedId;
  if (mode === 'look') {
    if (Math.abs(spot.glintPos.x - world.keeper.x) > 8) {
      world.keeper.facing = spot.glintPos.x >= world.keeper.x ? 1 : -1;
    }
    executeHotspotAction(world, hotspotId, 'look', armedItem, audio, instantDialogue);
    return;
  }

  const stand = getHotspotStandPos(spot, world);
  spawnRipple(world, stand.x, stand.y);
  const dist = Math.hypot(stand.x - world.keeper.x, stand.y - world.keeper.y);
  if (dist < 14) {
    world.keeper.walking = false;
    world.keeper.facing = spot.glintPos.x >= world.keeper.x ? 1 : -1;
    executeHotspotAction(world, hotspotId, mode, armedItem, audio, instantDialogue);
    return;
  }

  world.keeper.targetX = stand.x;
  world.keeper.targetY = stand.y;
  world.keeper.walking = true;
  world.keeper.facing = stand.x >= world.keeper.x ? 1 : -1;
  world.keeper.pendingAction = {
    hotspotId,
    mode,
    itemId: armedItem,
    instantDialogue,
  };
}

/** Resolve the full puzzle chain, inventory updates, and Kiki memory reactions. */
export function executeHotspotAction(
  world,
  hotspotId,
  mode,
  itemId,
  audio = null,
  instantDialogue = false
) {
  if (mode === 'look') {
    openDialogue(
      world.dialogue,
      'Lantern Keeper',
      getExamineDialogue(hotspotId, world),
      'keeper',
      instantDialogue
    );
    return;
  }

  switch (hotspotId) {
    case 'pantry': {
      if (!world.flags.fishTaken) {
        world.flags.fishTaken = true;
        addItem(world.inventory, 'dried_fish');
        audio?.playPickup?.();
        spawnSparkBurst(world, 214, 232, '#a8d3e8', 14);
        openDialogue(
          world.dialogue,
          'Lantern Keeper',
          'Took the cured Dried Fish from the oak pantry. Kiki can smell a herring through stone walls.',
          'keeper',
          instantDialogue
        );
      } else {
        openDialogue(
          world.dialogue,
          'Lantern Keeper',
          getExamineDialogue('pantry', world),
          'keeper',
          instantDialogue
        );
      }
      return;
    }

    case 'oil_can': {
      if (!world.flags.oilCanTaken) {
        world.flags.oilCanTaken = true;
        addItem(world.inventory, 'oil_can');
        audio?.playPickup?.();
        spawnSparkBurst(world, 368, 352, '#f5cc6c', 14);
        openDialogue(
          world.dialogue,
          'Lantern Keeper',
          'Picked up the full Brass Oil Can. Heavy enough to feed the Great Fresnel Lamp.',
          'keeper',
          instantDialogue
        );
      } else {
        openDialogue(
          world.dialogue,
          'Lantern Keeper',
          getExamineDialogue('oil_can', world),
          'keeper',
          instantDialogue
        );
      }
      return;
    }

    case 'kiki': {
      if (itemId === 'dried_fish' && !world.memory.kikiFed) {
        removeItem(world.inventory, 'dried_fish');
        selectItem(world.inventory, null);
        world.memory.kikiFed = true;
        world.kiki.mood = 'happy';
        world.kiki.targetX = 514;
        world.kiki.targetY = 524;
        world.kiki.moving = true;
        audio?.playPurr?.();
        spawnSparkBurst(world, world.kiki.x, world.kiki.y - 38, '#ffcf70', 18);
        const line = getFeedKikiDialogue(world.memory.triedRugBeforeFeed);
        openDialogue(world.dialogue, line.speaker, line.text, line.portrait, instantDialogue);
        return;
      }

      if (itemId && itemId !== 'dried_fish') {
        audio?.playMeow?.(true);
        openDialogue(
          world.dialogue,
          'Kiki the Cat',
          `Sniff-sniff... That ${ITEMS[itemId]?.name ?? 'thing'} is no herring, Keeper!`,
          'kiki',
          instantDialogue
        );
        return;
      }

      world.memory.talkedToKiki += 1;
      audio?.playMeow?.(world.memory.triedRugBeforeFeed && !world.memory.kikiFed);
      const talk = getKikiTalkDialogue(world);
      openDialogue(world.dialogue, talk.speaker, talk.text, talk.portrait, instantDialogue);
      return;
    }

    case 'rug': {
      if (!world.memory.kikiFed) {
        world.memory.triedRugBeforeFeed = true;
        world.kiki.mood = 'annoyed';
        audio?.playMeow?.(true);
        const refusal = getRugRefusalDialogue();
        openDialogue(world.dialogue, refusal.speaker, refusal.text, refusal.portrait, instantDialogue);
        return;
      }
      if (!world.flags.flintTaken) {
        world.flags.flintTaken = true;
        addItem(world.inventory, 'flint');
        audio?.playPickup?.();
        spawnSparkBurst(world, 766, 526, '#ffe082', 18);
        openDialogue(
          world.dialogue,
          'Lantern Keeper',
          'Found the dry Flint Striker hidden beneath the braided rug! Now up to the Lamp Room.',
          'keeper',
          instantDialogue
        );
      } else {
        openDialogue(
          world.dialogue,
          'Lantern Keeper',
          getExamineDialogue('rug', world),
          'keeper',
          instantDialogue
        );
      }
      return;
    }

    case 'window_cottage': {
      openDialogue(
        world.dialogue,
        'Lantern Keeper',
        getExamineDialogue('window_cottage', world),
        'keeper',
        instantDialogue
      );
      return;
    }

    case 'stairs_up': {
      world.scene = SCENE_LAMPROOM;
      world.keeper.x = 205;
      world.keeper.y = 522;
      world.keeper.targetX = 205;
      world.keeper.targetY = 522;
      world.keeper.facing = 1;
      world.keeper.walking = false;
      world.keeper.pendingAction = null;
      audio?.playStep?.('iron');
      audio?.setSceneMood?.('storm');
      openDialogue(
        world.dialogue,
        'Lantern Keeper',
        'Top of the tower. The Great Fresnel Lamp stands dark above Blacktooth Reef—oil the tank, then strike the flint.',
        'keeper',
        instantDialogue
      );
      return;
    }

    case 'stairs_down': {
      world.scene = SCENE_COTTAGE;
      world.keeper.x = 1040;
      world.keeper.y = 522;
      world.keeper.targetX = 1040;
      world.keeper.targetY = 522;
      world.keeper.facing = -1;
      world.keeper.walking = false;
      world.keeper.pendingAction = null;
      audio?.playStep?.('wood');
      audio?.setSceneMood?.('dusk');
      openDialogue(
        world.dialogue,
        'Lantern Keeper',
        'Back down in the warm cottage.',
        'keeper',
        instantDialogue
      );
      return;
    }

    case 'oil_tank': {
      if (itemId === 'oil_can' && !world.flags.lampOiled) {
        world.flags.lampOiled = true;
        removeItem(world.inventory, 'oil_can');
        selectItem(world.inventory, null);
        audio?.playOilPour?.();
        spawnSparkBurst(world, 420, 355, '#f2b84b', 16);
        openDialogue(
          world.dialogue,
          'Lantern Keeper',
          'Poured clear fuel into the brass tank. Golden oil rises up the gauge and saturates the great wick!',
          'keeper',
          instantDialogue
        );
        return;
      }
      openDialogue(
        world.dialogue,
        'Lantern Keeper',
        getExamineDialogue('oil_tank', world),
        'keeper',
        instantDialogue
      );
      return;
    }

    case 'great_lamp': {
      if (itemId === 'oil_can' && !world.flags.lampOiled) {
        world.flags.lampOiled = true;
        removeItem(world.inventory, 'oil_can');
        selectItem(world.inventory, null);
        audio?.playOilPour?.();
        spawnSparkBurst(world, 420, 355, '#f2b84b', 16);
        openDialogue(
          world.dialogue,
          'Lantern Keeper',
          'Filled the lamp’s reservoir through the brass feed! The wick is primed—now strike the flint.',
          'keeper',
          instantDialogue
        );
        return;
      }
      if (itemId === 'flint' && !world.flags.lampLit) {
        if (!world.flags.lampOiled) {
          audio?.playFlintStrike?.(true);
          spawnSparkBurst(world, 640, 272, '#ffd478', 12);
          openDialogue(
            world.dialogue,
            'Lantern Keeper',
            'Sparks fly, but the wick is bone dry! I must pour oil from the Oil Can into the tank first.',
            'keeper',
            instantDialogue
          );
          return;
        }
        lightGreatLamp(world, audio, instantDialogue);
        return;
      }
      openDialogue(
        world.dialogue,
        'Lantern Keeper',
        getExamineDialogue('great_lamp', world),
        'keeper',
        instantDialogue
      );
      return;
    }

    case 'logbook':
    case 'window_lamp': {
      openDialogue(
        world.dialogue,
        'Lantern Keeper',
        getExamineDialogue(hotspotId, world),
        'keeper',
        instantDialogue
      );
      return;
    }
  }
}

function lightGreatLamp(world, audio, instantDialogue) {
  world.flags.lampLit = true;
  removeItem(world.inventory, 'flint');
  selectItem(world.inventory, null);
  world.phase = 'lighting';
  world.lightingTimer = 0;
  world.shakeTimer = 0.35;
  world.shakeIntensity = 6;
  audio?.playFlintStrike?.(false);
  audio?.playFlameCatch?.();
  spawnSparkBurst(world, 640, 268, '#ffe680', 48);
  openDialogue(
    world.dialogue,
    'Lantern Keeper',
    'The flint catches! Golden light roars through the Fresnel lens and sweeps across the surf—The Halcyon sees the reef!',
    'keeper',
    instantDialogue
  );
}

export function transitionToDawnEnding(world, audio) {
  world.phase = 'ending';
  world.scene = SCENE_LAMPROOM;
  world.kiki.x = 768;
  world.kiki.y = 518;
  world.kiki.mood = 'happy';
  audio?.setSceneMood?.('dawn');
  openDialogue(
    world.dialogue,
    'Lantern Keeper',
    'Dawn breaks calm and rose-gold over Blacktooth Point. The Halcyon steers safely into harbor—well kept, Kiki.',
    'keeper',
    true
  );
}

export function spawnRipple(world, x, y) {
  world.ripples.push({ x, y, age: 0, maxAge: 0.45 });
  if (world.ripples.length > 8) world.ripples.shift();
}

export function spawnSparkBurst(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    if (world.particles.length >= MAX_PARTICLES) {
      world.particles.shift();
    }
    const angle = world.rng() * Math.PI * 2;
    const speed = 35 + world.rng() * 145;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: 0,
      maxLife: 0.45 + world.rng() * 0.55,
      size: 2 + world.rng() * 3.5,
      color,
    });
  }
}

/** Step world simulation forward by dt seconds. */
export function stepWorld(world, dt, audio = null) {
  world.time += dt;
  updateDialogue(world.dialogue, dt);

  if (world.shakeTimer > 0) {
    world.shakeTimer = Math.max(0, world.shakeTimer - dt);
  }

  // Click ripples
  for (let i = world.ripples.length - 1; i >= 0; i--) {
    world.ripples[i].age += dt;
    if (world.ripples[i].age >= world.ripples[i].maxAge) {
      world.ripples.splice(i, 1);
    }
  }

  // Particles
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
    if (p.life >= p.maxLife) {
      world.particles.splice(i, 1);
    }
  }

  // Keeper walking tween + arrival execution
  if (world.keeper.walking) {
    const dx = world.keeper.targetX - world.keeper.x;
    const dy = world.keeper.targetY - world.keeper.y;
    const dist = Math.hypot(dx, dy);
    const step = KEEPER_SPEED * dt;
    if (dist <= step) {
      world.keeper.x = world.keeper.targetX;
      world.keeper.y = world.keeper.targetY;
      world.keeper.walking = false;
      world.keeper.walkCycle = 0;
      const pending = world.keeper.pendingAction;
      world.keeper.pendingAction = null;
      if (pending) {
        const spot = HOTSPOTS.find((h) => h.id === pending.hotspotId);
        if (spot) {
          const lookTarget = getHotspotGlintPos(spot, world).x;
          if (Math.abs(lookTarget - world.keeper.x) > 4) {
            world.keeper.facing = lookTarget >= world.keeper.x ? 1 : -1;
          }
        }
        executeHotspotAction(
          world,
          pending.hotspotId,
          pending.mode,
          pending.itemId,
          audio,
          pending.instantDialogue
        );
      }
    } else {
      world.keeper.x += (dx / dist) * step;
      world.keeper.y += (dy / dist) * step;
      world.keeper.walkCycle += dt;
      world.keeper.stepAccum += dt;
      if (world.keeper.stepAccum >= 0.28) {
        world.keeper.stepAccum = 0;
        audio?.playStep?.(world.scene === SCENE_LAMPROOM ? 'iron' : 'wood');
      }
    }
  }

  // Kiki walking tween when moving off the rug
  if (world.kiki.moving) {
    const dx = world.kiki.targetX - world.kiki.x;
    const dy = world.kiki.targetY - world.kiki.y;
    const dist = Math.hypot(dx, dy);
    const step = 190 * dt;
    if (dist <= step) {
      world.kiki.x = world.kiki.targetX;
      world.kiki.y = world.kiki.targetY;
      world.kiki.moving = false;
      world.kiki.walkCycle = 0;
    } else {
      world.kiki.x += (dx / dist) * step;
      world.kiki.y += (dy / dist) * step;
      world.kiki.walkCycle += dt;
    }
  }

  // Lighting climax sparks & transition to Dawn Ending
  if (world.phase === 'lighting') {
    world.lightingTimer += dt;
    if (world.rng() < 0.45) {
      spawnSparkBurst(world, 640, 268, '#ffde7d', 2);
    }
    if (world.lightingTimer >= LIGHTING_DURATION) {
      transitionToDawnEnding(world, audio);
    }
  }
}
