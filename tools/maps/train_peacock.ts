import { expressCabin } from '../expressCabin.ts';
import { rect } from '../mapSpec.ts';

export default expressCabin('peacock', {
    id: 'music_stand', shape: rect(544, 483, 252, 205), approach: { x: 660, y: 911 }, facing: 'ul', cursor: 'hand',
});
