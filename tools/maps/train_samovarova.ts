import { expressCabin } from '../expressCabin.ts';
import { rect } from '../mapSpec.ts';

export default expressCabin('samovarova', {
    id: 'order_drawer', shape: rect(400, 686, 502, 155), approach: { x: 650, y: 909 }, facing: 'ul', cursor: 'hand',
});
