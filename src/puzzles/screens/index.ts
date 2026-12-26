// Registers the v2 puzzle screens as overlay screens.
import { registerScreen } from '../../game/scenes/OverlayScene';
import { WiresScreen } from './WiresScreen';

registerScreen('P-GEN', () => new WiresScreen());
import { SacksScreen } from './SacksScreen';

registerScreen('P-SACKS', () => new SacksScreen());
import { HideScreen } from './HideScreen';

registerScreen('P-HIDE', () => new HideScreen());
import { BakeScreen } from './BakeScreen';

registerScreen('P-BAKE', () => new BakeScreen());
import { EvidenceScreen } from './EvidenceScreen';
import { VerdictScreen } from './VerdictScreen';

registerScreen('P-ASK-SAMOVAROVA', () => new EvidenceScreen('samovarova'));
registerScreen('P-ASK-FIFA', () => new EvidenceScreen('fifa'));
registerScreen('P-ASK-PEACOCK', () => new EvidenceScreen('peacock'));
registerScreen('P-ASK-PLOMBIR', () => new EvidenceScreen('plombir'));
registerScreen('P-ASK-LEDENCHIK', () => new EvidenceScreen('ledenchik'));
registerScreen('P-VERDICT', () => new VerdictScreen());
import { GearsScreen } from './GearsScreen';
import { DeduceScreen } from './DeduceScreen';

registerScreen('P-GEARS', () => new GearsScreen());
registerScreen('P-DEDUCE', () => new DeduceScreen());

import { GalleryScreen } from './GalleryScreen';
registerScreen('X1-GALLERY', () => new GalleryScreen());

import { FrostScreen } from './FrostScreen';
import { SignalScreen } from './SignalScreen';
registerScreen('P-FROST', () => new FrostScreen());
registerScreen('P-SIGNALS', () => new SignalScreen());

import { EchoScreen } from './EchoScreen';
// Резерв для старых сценариев. Клетка использует P-LOCK15.
registerScreen('P-LATCH', () => new EchoScreen());
import { TracksScreen } from './TracksScreen';
for (const n of [1, 2, 3] as const) registerScreen(`P-ECHO-${n}`, () => new TracksScreen(n));

import { FifteenScreen } from './FifteenScreen';
registerScreen('P-LOCK15', () => new FifteenScreen());

import { DuelScreen } from './DuelScreen';
registerScreen('P-DUEL', () => new DuelScreen());
