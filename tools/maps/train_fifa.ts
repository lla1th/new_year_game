import { expressCabin } from '../expressCabin.ts';
import { rect } from '../mapSpec.ts';

export default expressCabin('fifa', {
    id: 'hat', shape: rect(449, 340, 310, 238), approach: { x: 618, y: 911 }, facing: 'ul', cursor: 'hand',
});
