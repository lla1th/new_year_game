import { expressCabin } from '../expressCabin.ts';
import { rect } from '../mapSpec.ts';

export default expressCabin('ledenchik', {
    id: 'wrapper', shape: rect(1170, 645, 292, 153), approach: { x: 1280, y: 925 }, facing: 'ur', cursor: 'hand',
});
