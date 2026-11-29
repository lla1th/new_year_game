// Registers the v2 puzzle screens as overlay screens.
import { registerScreen } from '../../game/scenes/OverlayScene';
import { WiresScreen } from './WiresScreen';

registerScreen('P-GEN', () => new WiresScreen());
import { SacksScreen } from './SacksScreen';

registerScreen('P-SACKS', () => new SacksScreen());
