// Deterministic screenshot staging behind ?shot=1|2|3|4 by playing real world rules forward.
import { FIXED_DT } from './config.js';
import { selectItem } from './inventory.js';
import {
  commandHotspot,
  createWorld,
  startGame,
  stepWorld,
} from './world.js';

/** Advance the real simulation until Keeper and Kiki finish any active walking tween. */
function runUntilSettled(world, maxSeconds = 6) {
  const steps = Math.ceil(maxSeconds / FIXED_DT);
  for (let i = 0; i < steps; i++) {
    stepWorld(world, FIXED_DT, null);
    if (!world.keeper.walking && !world.kiki.moving && world.keeper.pendingAction === null) {
      break;
    }
  }
}

/** Step forward by an exact number of seconds. */
function advanceSeconds(world, seconds) {
  const steps = Math.ceil(seconds / FIXED_DT);
  for (let i = 0; i < steps; i++) {
    stepWorld(world, FIXED_DT, null);
  }
}

/**
 * Play the real rules from a fresh world to stage ?shot=1|2|3|4 deterministically.
 * 1-cover.jpg:    Cottage, Keeper + Kiki, 3+ hotspots, Kiki refusal dialogue, fish + oil can in strip.
 * 2-lamp.jpg:     Lamp Room, lamp unlit, hotspots visible, dialogue line, flint + oil can in strip.
 * 3-lighting.jpg: Lamp Room flame ignition moment, spark burst, volumetric beam, celebration line.
 * 4-dawn.jpg:     Dawn ending, beacon lit, ship safe, Keeper + Kiki together.
 */
export function stageShot(shotId, seed = 1) {
  const world = createWorld(seed);
  startGame(world, null, true);

  // Shot 1 path: take dried fish, take oil can, try rug -> Kiki remembers & refuses!
  commandHotspot(world, 'pantry', 'use', null, true);
  runUntilSettled(world);
  commandHotspot(world, 'oil_can', 'use', null, true);
  runUntilSettled(world);
  commandHotspot(world, 'rug', 'use', null, true);
  runUntilSettled(world);

  if (shotId === '1' || shotId === 'cover') {
    world.stagedHoverId = 'kiki';
    world.stagedCursorPos = { x: 706, y: 496 };
    return { world, cursorMode: 'speech' };
  }

  // Shot 2 path: feed Kiki fish, take flint from rug, climb stairs to Lamp Room, inspect lamp
  selectItem(world.inventory, 'dried_fish');
  commandHotspot(world, 'kiki', 'use', null, true);
  runUntilSettled(world);
  commandHotspot(world, 'rug', 'use', null, true);
  runUntilSettled(world);
  commandHotspot(world, 'stairs_up', 'use', null, true);
  runUntilSettled(world);
  commandHotspot(world, 'great_lamp', 'look', null, true);
  runUntilSettled(world);

  if (shotId === '2' || shotId === 'lamp') {
    world.stagedHoverId = 'great_lamp';
    world.stagedCursorPos = { x: 646, y: 282 };
    return { world, cursorMode: 'eye' };
  }

  // Shot 3 path: pour oil into tank, strike flint on Great Lamp, step into peak flame burst
  selectItem(world.inventory, 'oil_can');
  commandHotspot(world, 'oil_tank', 'use', null, true);
  runUntilSettled(world);
  selectItem(world.inventory, 'flint');
  commandHotspot(world, 'great_lamp', 'use', null, true);
  runUntilSettled(world);
  advanceSeconds(world, 0.38);

  if (shotId === '3' || shotId === 'lighting') {
    world.stagedHoverId = null;
    world.stagedCursorPos = null;
    return { world, cursorMode: 'default' };
  }

  // Shot 4 path: advance past lighting climax into Dawn Ending
  advanceSeconds(world, 3.2);
  world.stagedHoverId = null;
  world.stagedCursorPos = null;
  return { world, cursorMode: 'default' };
}
