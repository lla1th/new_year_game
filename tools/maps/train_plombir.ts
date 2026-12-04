import { expressCabin } from '../expressCabin.ts';
import { rect } from '../mapSpec.ts';

export default expressCabin('plombir', {
    id: 'sandals', shape: rect(414, 686, 520, 195), approach: { x: 758, y: 914 }, facing: 'ul', cursor: 'hand',
}, [{ id: 'snapshot', shape: rect(836, 410, 100, 145), approach: { x: 886, y: 929 }, facing: 'ul', cursor: 'eye' }]);
