// Story dialogue lines, NPC memory responses, and painterly dialogue box renderer.
import { DIALOGUE_ZONE, FONT_SANS, FONT_SERIF, PALETTE, TYPEWRITER_CPS } from './config.js';

/** Create an empty dialogue state. */
export function createDialogueState() {
  return {
    active: false,
    speaker: '',
    fullText: '',
    shownChars: 0,
    portrait: 'keeper',
    hint: 'Click or press Enter',
  };
}

/** Open a dialogue line with optional instant reveal (for staged shots). */
export function openDialogue(dialogue, speaker, text, portrait = 'keeper', instant = false) {
  dialogue.active = true;
  dialogue.speaker = speaker;
  dialogue.fullText = text;
  dialogue.portrait = portrait;
  dialogue.shownChars = instant ? text.length : 0;
}

/** Advance typewriter reveal. */
export function updateDialogue(dialogue, dt) {
  if (!dialogue.active) return;
  if (dialogue.shownChars < dialogue.fullText.length) {
    dialogue.shownChars = Math.min(
      dialogue.fullText.length,
      dialogue.shownChars + TYPEWRITER_CPS * dt
    );
  }
}

/** Complete typewriter if still typing; otherwise dismiss the dialogue box. */
export function finishOrDismissDialogue(dialogue) {
  if (!dialogue.active) return false;
  if (dialogue.shownChars < dialogue.fullText.length) {
    dialogue.shownChars = dialogue.fullText.length;
    return true;
  }
  dialogue.active = false;
  return true;
}

export function dismissDialogue(dialogue) {
  dialogue.active = false;
}

/** Memory-aware dialogue when talking to Kiki the cat. */
export function getKikiTalkDialogue(world) {
  const { memory, flags } = world;
  if (memory.kikiFed) {
    if (!flags.flintTaken) {
      return {
        speaker: 'Kiki the Cat',
        portrait: 'kiki',
        text: 'Mrrrow... That salted herring hit the spot! I rolled off your precious braided rug—go check the corner before the fog swallows that ship.',
      };
    }
    return {
      speaker: 'Kiki the Cat',
      portrait: 'kiki',
      text: 'Purrr... You have your flint now, Keeper. Climb the iron stairs and give The Halcyon a proper star to steer by!',
    };
  }
  if (memory.triedRugBeforeFeed) {
    return {
      speaker: 'Kiki the Cat',
      portrait: 'kiki',
      text: 'Hmph! I remember you trying to shoo me off the warm rug empty-handed. Bring me the dried herring from the pantry first, and we can talk.',
    };
  }
  return {
    speaker: 'Kiki the Cat',
    portrait: 'kiki',
    text: 'Mrow? My paws are freezing on these oak planks, Keeper. Unless you have something fishy from the pantry, I am staying right on this rug.',
  };
}

/** Dialogue when trying the rug before Kiki has been fed. */
export function getRugRefusalDialogue() {
  return {
    speaker: 'Kiki the Cat',
    portrait: 'kiki',
    text: 'Hiss-mrow! Hands off my rug, Keeper! A working mouser does not budge on an empty belly—check the pantry if you want me to move.',
  };
}

/** Dialogue when feeding Kiki the dried fish (acknowledging if Keeper tried rug earlier). */
export function getFeedKikiDialogue(triedRugBeforeFeed) {
  if (triedRugBeforeFeed) {
    return {
      speaker: 'Kiki the Cat',
      portrait: 'kiki',
      text: 'Aha—now THAT is an apology a cat understands! Keep your rug, Keeper; something sharp and metallic was poking my tail underneath it anyway.',
    };
  }
  return {
    speaker: 'Kiki the Cat',
    portrait: 'kiki',
    text: 'Mrrrow! Best herring on Blacktooth Point! I shall nap by the hearth—and look, the folded rug corner was hiding your brass-box flint.',
  };
}

/** Contextual examine lines for every hotspot in both scenes. */
export function getExamineDialogue(hotspotId, world) {
  const { flags, memory } = world;
  switch (hotspotId) {
    case 'pantry':
      return flags.fishTaken
        ? 'Only pickled kelp and salt jars left in the oak pantry. Kiki already claimed the last cured herring.'
        : 'Inside the glass-fronted pantry hangs a cured silver herring—Kiki’s favorite bribe on stormy nights.';
    case 'oil_can':
      return flags.oilCanTaken
        ? 'Just rope twine and brass polish left on the workbench.'
        : 'A long-spouted brass oil can rests on the bench, heavy with clear whale-lamp fuel.';
    case 'rug':
      if (!memory.kikiFed) {
        return 'Kiki is curled squarely over the braided rug’s corner. Something hard glints just under the edge.';
      }
      return flags.flintTaken
        ? 'With the rug corner folded back, the oak boards beneath are empty.'
        : 'The folded rug reveals your forged steel striker and flint stone resting on the floorboards.';
    case 'window_cottage':
      return 'Through the salt-streaked glass, the schooner The Halcyon pitches toward Blacktooth Reef under a dying dusk.';
    case 'stairs_up':
      return 'Cold sea air drafts down the iron spiral stairs from the Lamp Room high above.';
    case 'oil_tank':
      return flags.lampOiled
        ? 'Golden fuel fills the brass sight-gauge, feeding smoothly into the Great Fresnel Lamp.'
        : 'The brass reservoir tank is bone dry—its sight-gauge reads empty. It needs fuel from the oil can.';
    case 'great_lamp':
      if (flags.lampLit) {
        return 'The Great Fresnel Lamp blazes across the dark water, turning The Halcyon clear of the rocks!';
      }
      if (flags.lampOiled) {
        return 'The wick gleams with fresh amber oil. One dry spark from the flint striker will wake the beacon!';
      }
      return 'The Great Fresnel Lamp stands dark and cold. Its copper feed pipe is empty—pour oil into the tank first.';
    case 'logbook':
      return 'Tonight’s log reads: "Matches ruined by sea spray. Must rely on the old flint striker—if Kiki lets me near the rug."';
    case 'window_lamp':
      return flags.lampLit
        ? 'Dawn is breaking pale rose and gold, and The Halcyon glides safely past Blacktooth Reef.'
        : 'White surf hammers Blacktooth Reef below. Without the beacon, The Halcyon has only minutes before she strikes.';
    case 'stairs_down':
      return 'Warm hearthlight drifts up the iron hatch from the Keeper’s Cottage below.';
    default:
      return 'The sea wind hums against the old lighthouse glass.';
  }
}

/** Paint the dialogue box inside DIALOGUE_ZONE. */
export function drawDialogueBox(ctx, dialogue, time) {
  if (!dialogue.active) return;
  const { x, y, w, h } = DIALOGUE_ZONE;

  ctx.save();
  // Panel background + double brass trim
  ctx.fillStyle = PALETTE.uiPanelBg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();

  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(185, 137, 61, 0.38)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 8);
  ctx.stroke();

  // Portrait medallion
  const px = x + 52;
  const py = y + h / 2;
  ctx.fillStyle = '#182436';
  ctx.beginPath();
  ctx.arc(px, py, 33, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassMid;
  ctx.lineWidth = 2;
  ctx.stroke();

  drawSpeakerMedallion(ctx, px, py, dialogue.portrait);

  // Speaker name
  const textX = x + 104;
  ctx.fillStyle = PALETTE.uiGold;
  ctx.font = `bold 15px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(dialogue.speaker.toUpperCase(), textX, y + 29);

  // Typewriter text with word wrap
  const visible = dialogue.fullText.slice(0, Math.floor(dialogue.shownChars));
  ctx.fillStyle = PALETTE.uiText;
  ctx.font = `19px ${FONT_SERIF}`;
  const lines = wrapText(ctx, visible, w - 140);
  for (let i = 0; i < Math.min(2, lines.length); i++) {
    ctx.fillText(lines[i], textX, y + 57 + i * 25);
  }

  // Continue prompt
  const bob = Math.sin(time * 5) * 2;
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.uiMuted;
  ctx.font = `12px ${FONT_SANS}`;
  ctx.fillText('Click / Enter ▾', x + w - 18, y + h - 14 + bob * 0.5);

  ctx.restore();
}

function drawSpeakerMedallion(ctx, cx, cy, portrait) {
  ctx.save();
  ctx.translate(cx, cy);
  if (portrait === 'kiki') {
    ctx.fillStyle = PALETTE.kikiFur;
    ctx.beginPath();
    ctx.arc(0, 4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(-14, -20);
    ctx.lineTo(-3, -9);
    ctx.moveTo(3, -9);
    ctx.lineTo(14, -20);
    ctx.lineTo(12, -4);
    ctx.fill();
    ctx.fillStyle = '#f8cc4b';
    ctx.beginPath();
    ctx.arc(-5, 3, 2.5, 0, Math.PI * 2);
    ctx.arc(5, 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = PALETTE.keeperCoat;
    ctx.beginPath();
    ctx.arc(0, 24, 21, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.keeperScarf;
    ctx.beginPath();
    ctx.roundRect(-13, 9, 26, 8, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.keeperSkin;
    ctx.beginPath();
    ctx.arc(0, -2, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8d0d8';
    ctx.beginPath();
    ctx.arc(0, 2, 10, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#18202c';
    ctx.beginPath();
    ctx.arc(-4, -3, 1.5, 0, Math.PI * 2);
    ctx.arc(4, -3, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#152436';
    ctx.beginPath();
    ctx.arc(0, -6, 12, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d1522';
    ctx.fillRect(-15, -7, 30, 4);
  }
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}
