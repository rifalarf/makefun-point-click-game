// Inventory catalog, item selection state, hit-testing, and painterly satchel strip renderer.
import { drawItemIcon } from './art.js';
import { FONT_SANS, INVENTORY_ZONE, PALETTE } from './config.js';

export const ITEMS = {
  dried_fish: {
    id: 'dried_fish',
    name: 'Dried Fish',
    shortDesc: 'Cured silver herring',
  },
  oil_can: {
    id: 'oil_can',
    name: 'Oil Can',
    shortDesc: 'Full brass fuel can',
  },
  flint: {
    id: 'flint',
    name: 'Flint Striker',
    shortDesc: 'Dry stone & steel',
  },
};

const SLOT_COUNT = 4;
const SLOT_W = 132;
const SLOT_H = 84;
const SLOT_GAP = 16;
const SLOTS_START_X = 250;
const SLOTS_Y = INVENTORY_ZONE.y + 16;
const TOGGLE_RECT = { x: 26, y: INVENTORY_ZONE.y + 26, w: 184, h: 64 };
const COLLAPSED_TAB_RECT = { x: 26, y: 742, w: 196, h: 46 };

export function createInventory() {
  return {
    items: [],
    selectedId: null,
    open: true,
  };
}

export function addItem(inv, itemId) {
  if (!inv.items.includes(itemId)) {
    inv.items.push(itemId);
  }
}

export function removeItem(inv, itemId) {
  inv.items = inv.items.filter((id) => id !== itemId);
  if (inv.selectedId === itemId) {
    inv.selectedId = null;
  }
}

export function hasItem(inv, itemId) {
  return inv.items.includes(itemId);
}

export function selectItem(inv, itemId) {
  if (!itemId || !inv.items.includes(itemId)) {
    inv.selectedId = null;
    return null;
  }
  inv.selectedId = inv.selectedId === itemId ? null : itemId;
  return inv.selectedId;
}

export function selectSlotByIndex(inv, index) {
  if (index < 0 || index >= inv.items.length) return null;
  inv.open = true;
  return selectItem(inv, inv.items[index]);
}

export function toggleInventory(inv) {
  inv.open = !inv.open;
  return inv.open;
}

export function getInventorySlotRects() {
  const rects = [];
  for (let i = 0; i < SLOT_COUNT; i++) {
    rects.push({
      index: i,
      x: SLOTS_START_X + i * (SLOT_W + SLOT_GAP),
      y: SLOTS_Y,
      w: SLOT_W,
      h: SLOT_H,
    });
  }
  return rects;
}

/** Hit-test inventory strip or collapsed tab; returns { type: 'toggle' | 'slot' | 'bar', itemId? }. */
export function hitTestInventory(inv, x, y) {
  if (!inv.open) {
    if (pointInRect(x, y, COLLAPSED_TAB_RECT)) {
      return { type: 'toggle' };
    }
    return null;
  }
  if (y < INVENTORY_ZONE.y) return null;
  if (pointInRect(x, y, TOGGLE_RECT)) {
    return { type: 'toggle' };
  }
  const slots = getInventorySlotRects();
  for (const slot of slots) {
    if (pointInRect(x, y, slot)) {
      const itemId = inv.items[slot.index] ?? null;
      return { type: 'slot', index: slot.index, itemId };
    }
  }
  return { type: 'bar' };
}

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Render the inventory satchel strip (or compact collapsed tab). */
export function drawInventoryStrip(ctx, inv, hoveredSlotIndex, time) {
  ctx.save();
  if (!inv.open) {
    const r = COLLAPSED_TAB_RECT;
    ctx.fillStyle = PALETTE.uiPanelBg;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, [10, 10, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.uiGold;
    ctx.font = `bold 14px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(`[I] SATCHEL (${inv.items.length}) ▲`, r.x + r.w / 2, r.y + 28);
    ctx.restore();
    return;
  }

  const { x, y, w, h } = INVENTORY_ZONE;
  const barGrad = ctx.createLinearGradient(0, y, 0, y + h);
  barGrad.addColorStop(0, '#181414');
  barGrad.addColorStop(1, '#0d131f');
  ctx.fillStyle = barGrad;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(w, y);
  ctx.stroke();

  // Left satchel toggle button
  ctx.fillStyle = 'rgba(34, 46, 66, 0.85)';
  ctx.beginPath();
  ctx.roundRect(TOGGLE_RECT.x, TOGGLE_RECT.y, TOGGLE_RECT.w, TOGGLE_RECT.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.uiGold;
  ctx.font = `bold 15px ${FONT_SANS}`;
  ctx.fillText('KEEPER SATCHEL', TOGGLE_RECT.x + 14, TOGGLE_RECT.y + 27);
  ctx.fillStyle = PALETTE.uiMuted;
  ctx.font = `12px ${FONT_SANS}`;
  ctx.fillText('[I] Hide  •  [1-4] Arm', TOGGLE_RECT.x + 14, TOGGLE_RECT.y + 48);

  // Item slots
  const slots = getInventorySlotRects();
  for (const slot of slots) {
    const itemId = inv.items[slot.index] ?? null;
    const isSelected = itemId !== null && inv.selectedId === itemId;
    const isHovered = hoveredSlotIndex === slot.index && itemId !== null;

    ctx.fillStyle = isSelected
      ? 'rgba(72, 54, 24, 0.92)'
      : isHovered
      ? 'rgba(38, 52, 74, 0.9)'
      : 'rgba(20, 29, 44, 0.88)';
    ctx.beginPath();
    ctx.roundRect(slot.x, slot.y, slot.w, slot.h, 10);
    ctx.fill();

    const pulse = isSelected ? 0.7 + 0.3 * Math.sin(time * 6) : 1;
    ctx.strokeStyle = isSelected
      ? `rgba(243, 203, 116, ${pulse.toFixed(2)})`
      : isHovered
      ? PALETTE.brassBright
      : '#3b4a61';
    ctx.lineWidth = isSelected ? 2.6 : 1.5;
    ctx.stroke();

    // Slot key number badge
    ctx.fillStyle = PALETTE.uiMuted;
    ctx.font = `bold 11px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${slot.index + 1}`, slot.x + 8, slot.y + 16);

    if (itemId && ITEMS[itemId]) {
      drawItemIcon(ctx, itemId, slot.x + slot.w / 2, slot.y + 34, 44);
      ctx.textAlign = 'center';
      ctx.fillStyle = isSelected ? PALETTE.uiGold : PALETTE.uiText;
      ctx.font = `bold 13px ${FONT_SANS}`;
      ctx.fillText(ITEMS[itemId].name, slot.x + slot.w / 2, slot.y + slot.h - 10);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(130, 148, 170, 0.35)';
      ctx.font = `12px ${FONT_SANS}`;
      ctx.fillText('Empty', slot.x + slot.w / 2, slot.y + 47);
    }
  }

  // Right status / controls guide
  const guideX = 862;
  ctx.textAlign = 'left';
  if (inv.selectedId && ITEMS[inv.selectedId]) {
    ctx.fillStyle = PALETTE.uiGold;
    ctx.font = `bold 15px ${FONT_SANS}`;
    ctx.fillText(`USING: ${ITEMS[inv.selectedId].name.toUpperCase()}`, guideX, y + 40);
    ctx.fillStyle = PALETTE.uiText;
    ctx.font = `13px ${FONT_SANS}`;
    ctx.fillText('Click a hotspot or press Enter to use • Esc cancels', guideX, y + 64);
  } else {
    ctx.fillStyle = PALETTE.uiText;
    ctx.font = `bold 14px ${FONT_SANS}`;
    ctx.fillText('CONTROLS', guideX, y + 36);
    ctx.fillStyle = PALETTE.uiMuted;
    ctx.font = `13px ${FONT_SANS}`;
    ctx.fillText('Click: Walk & Use • Right-Click / [L]: Look', guideX, y + 58);
    ctx.fillText('[Tab] / Arrows: Cycle Hotspots • [Enter]: Use • [M]: Audio', guideX, y + 79);
  }

  ctx.restore();
}
