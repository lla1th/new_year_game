import { rect, stretchX, type MapSpec } from '../mapSpec.ts';

/** Пряничная фабрика: цех (`docs/WORLD_MAP.md` §3 (5a)). Разметка — по bg_factory_hall; трубы слева — fg_factory_hall. */
const spec: MapSpec = {
  levelId: 'FACTORY', background: 'bg_factory_hall', pixelArt: false, footsteps: 'floor', music: 'mus_town',
  walkable: [rect(60, 800, 1820, 260), rect(1700, 760, 180, 60)],
  hotspots: [
    { id: 'marmeladych', shape: rect(250, 560, 160, 340), approach: { x: 450, y: 920 }, facing: 'ul', cursor: 'talk' },
    { id: 'konditer', shape: rect(560, 470, 170, 420), approach: { x: 770, y: 930 }, facing: 'ul', cursor: 'talk' },
    { id: 'lekha', shape: rect(900, 490, 160, 390), approach: { x: 1090, y: 930 }, facing: 'ul', cursor: 'talk' },
    { id: 'pryanya', shape: rect(1390, 560, 180, 320), approach: { x: 1360, y: 930 }, facing: 'ur', cursor: 'talk' },
    { id: 'ovens', shape: rect(150, 300, 400, 260), approach: { x: 450, y: 880 }, facing: 'ul', cursor: 'eye' },
    { id: 'vat', shape: rect(1060, 180, 400, 300), approach: { x: 1250, y: 860 }, facing: 'ur', cursor: 'hand' },
    { id: 'conveyor', shape: rect(1100, 620, 290, 170), approach: { x: 1240, y: 860 }, facing: 'ur', cursor: 'eye' },
    { id: 'to_station', shape: rect(1740, 420, 160, 340), approach: { x: 1790, y: 790 }, facing: 'ur', cursor: 'exit' },
    { id: 'to_storage', shape: rect(0, 700, 110, 300), approach: { x: 140, y: 880 }, facing: 'ul', cursor: 'exit' },
    { id: 'to_square', shape: rect(700, 1010, 500, 70), approach: { x: 950, y: 1040 }, facing: 'dl', cursor: 'exit' },
  ],
  points: { spawn: { x: 1190, y: 900 }, spitz_spawn: { x: 1280, y: 920 }, konditer_oven: { x: 480, y: 870 }, konditer_desk: { x: 760, y: 900 } },
  sprites: [
    { name: 'marmeladych', anim: 'marmeladych_hide', ambient: 'ambient.marmeladych_hide', texture: 'marmeladych_body', pos: { x: 330, y: 900 }, depthY: 900 },
    { name: 'konditer', anim: 'konditer_papers', ambient: 'ambient.konditer_papers', route: ['konditer_oven', 'konditer_desk'], texture: 'konditer_body', pos: { x: 760, y: 900 }, depthY: 900 },
    { name: 'lekha', ambient: 'ambient.lekha', texture: 'lekha_body', pos: { x: 980, y: 880 }, depthY: 880, frozenUntil: 'FACTORY_DONE' },
    { name: 'pryanya', anim: 'pryanya_strike', ambient: 'ambient.pryanya_strike', canTurn: true, texture: 'pryanya_body_strike', pos: { x: 1480, y: 880 }, depthY: 880, flip: true, hideIf: 'FACTORY_RECONCILED' },
    { name: 'pryanya_happy', anim: 'pryanya_sleigh', ambient: 'ambient.pryanya_sleigh', canTurn: true, speaker: 'pryanya', texture: 'pryanya_body_happy', pos: { x: 1480, y: 880 }, depthY: 880, flip: true, showIf: 'FACTORY_RECONCILED' },
  ],
};
export default { file: 'factory_hall', spec: stretchX(spec, 2880) };
