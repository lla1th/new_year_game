import { defineScreen, sceneObject, rect } from '../../game/scene/define';
import type { ScreenGame } from '../../game/scene/types';

/*
 * Городские ворота: Сова-бабушка на левом столбе (ART_BIBLE T23, «Отдельный экран Ворота»).
 * `at` — подошвы в пикселях; `click`, `approach` — смещения от `at`.
 */

/** Сова-бабушка спит: лай шпица будит её, «В лес идите и орите!» — ворота открыты (`docs/QUESTS.md` 5.6). */
async function openGate(g: ScreenGame): Promise<void> {
  await g.dialog('gate_owl_1');
  await g.play('spitz_bark');
  await g.dialog('gate_owl_2');
  await g.cutscene('open_town_gate');
  g.set('GATES_OPEN');
  g.checkpoint();
}

async function tryGate(g: ScreenGame): Promise<void> {
  if (!g.has('SQUARE_STAR_LIT')) return g.say('ksyusha', 'square.gate.need_star');
  if (!g.has('DEDUCED')) return g.say('ksyusha', 'square.gate.need_deduction');
  await openGate(g);
}

const inspectGate = (g: ScreenGame) => g.say('ksyusha', 'square.gate.inspect');

export default defineScreen({
  id: 'gate', district: 'SQUARE',
  background: 'bg_square_gate', footsteps: 'snow', music: 'mus_square',
  depthScale: { stops: [[780, 0.7], [960, 0.96], [1060, 1.02]] },
  walkable: [
    [[40, 880], [1880, 880], [1880, 1060], [40, 1060]],
    [[1110, 840], [1530, 840], [1530, 912], [1110, 912]],
    [[420, 765], [585, 765], [700, 895], [400, 895]],
  ],
  blockers: [[[800, 815], [1100, 815], [1100, 894], [800, 894]], [[1530, 810], [1770, 810], [1770, 901], [1530, 901]]],
  // Пока ворота заперты, проход к ним перекрыт.
  blockersUntil: 'GATES_OPEN', closedBlockers: [rect(1110, 840, 420, 40)],
  points: { spawn: [490, 907], spitz_spawn: [440, 945] },
  arrivals: { path: { ksyusha: [1316, 871], spitz: [1255, 899] } },
  objects: {
    gate_closed: sceneObject({ at: [1316, 842], scale: 1.45, sprite: { texture: 'prop_town_gate_closed' }, states: [{ when: 'GATES_OPEN', visible: false }] }),
    gate_open: sceneObject({ at: [1316, 842], scale: 1.45, sprite: { texture: 'prop_town_gate_open' }, states: [{ when: { not: 'GATES_OPEN' }, visible: false }] }),
    // Сова спит на левом столбе с первого прихода: игрок сразу видит сторожа. Будить её — после звезды и озарения (tryGate).
    owl: sceneObject({
      at: [935, 472], scale: 0.72,
      sprite: { texture: 'owl_body', anim: 'owl_sleep', ambient: 'ambient.owl_sleep' },
      states: [{ when: 'GATES_OPEN', visible: false }],
      click: { size: [172, 190], offset: [0, 5] }, approach: { at: [380, 409], face: 'ul' }, cursor: 'talk',
      highlight: { mode: 'glow', with: ['owl_awake'] },
      async onUse(g) {
        if (g.has('CAVE_DONE')) await g.say('owl', 'square.owl.vasilisa_rescued');
        else if (g.has('GATES_OPEN')) await g.say('owl', 'square.owl.after');
        else await tryGate(g);
      },
      async onInspect(g) {
        await g.say('ksyusha', g.has('GATES_OPEN') ? 'square.owl.awake.inspect' : 'square.owl.inspect');
      },
    }),
    owl_awake: sceneObject({
      at: [935, 472], scale: 0.72,
      sprite: { texture: 'owl_body', anim: 'owl_knit', speaker: 'owl', ambient: 'ambient.owl_knit' },
      states: [{ when: { not: 'GATES_OPEN' }, visible: false }],
    }),
    gate: sceneObject({
      at: [1316, 843], click: { size: [502, 430] }, approach: { at: [0, 63], face: 'ur' }, cursor: 'hand', hiddenIf: 'GATES_OPEN',
      highlight: { mode: 'glow', with: ['gate_closed', 'gate_open'] },
      onUse: tryGate, onInspect: inspectGate,
    }),
    to_forest: sceneObject({
      at: [1316, 843], approach: { at: [0, 28], face: 'ur' }, cursor: 'exit', enabledIf: 'GATES_OPEN',
      click: { absolute: true, shape: [[1050, 897], [1100, 620], [1080, 400], [1520, 400], [1530, 650], [1550, 897]] },
      exit: { to: { district: 'FOREST' }, side: 'up' },
      onInspect: inspectGate,
    }),
    to_square: sceneObject({
      at: [495, 820], approach: { at: [15, 5], face: 'ul' }, cursor: 'exit',
      click: { absolute: true, shape: [[335, 884], [385, 550], [330, 405], [350, 190], [410, 88], [510, 88], [568, 213], [629, 424], [640, 642], [677, 884]] },
      exit: { to: { district: 'SQUARE', screen: 'square' }, side: 'left' },
    }),
  },
});
