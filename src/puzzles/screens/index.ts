// Registers the v2 puzzle screens as overlay screens.
import { registerScreen } from '../../game/scenes/OverlayScene';
import { WiresScreen } from './WiresScreen';

registerScreen('P-GEN', () => new WiresScreen());
import { SacksScreen } from './SacksScreen';

registerScreen('P-SACKS', () => new SacksScreen());
import { EvidenceScreen } from './EvidenceScreen';
import { VerdictScreen } from './VerdictScreen';

registerScreen('P-ASK-SAMOVAROVA', () => new EvidenceScreen('samovarova'));
registerScreen('P-ASK-FIFA', () => new EvidenceScreen('fifa'));
registerScreen('P-ASK-PEACOCK', () => new EvidenceScreen('peacock'));
registerScreen('P-ASK-PLOMBIR', () => new EvidenceScreen('plombir'));
registerScreen('P-ASK-LEDENCHIK', () => new EvidenceScreen('ledenchik'));
registerScreen('P-VERDICT', () => new VerdictScreen());
