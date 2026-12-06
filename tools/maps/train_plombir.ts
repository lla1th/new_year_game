import { expressCabin } from '../expressCabin.ts';
import { rect } from '../mapSpec.ts';

// Купе экспресса целиком собирается в tools/expressCabin.ts (ходьба, выход в коридор, точки появления).
// Здесь задаётся только кликабельная улика купе: hotspot { id, shape, approach, facing, cursor } —
// область клика, куда подойдёт Ксюша, куда она смотрит и значок курсора (eye / talk / hand / exit).

export default expressCabin('plombir', {
    id: 'sandals', shape: rect(414, 686, 520, 195), approach: { x: 758, y: 914 }, facing: 'ul', cursor: 'hand',
}, [
    { id: 'snapshot', shape: rect(836, 410, 100, 145), approach: { x: 886, y: 929 }, facing: 'ul', cursor: 'eye' },
    { id: 'slippers', shape: rect(955, 765, 149, 109), approach: { x: 1028, y: 934 }, facing: 'ur', cursor: 'eye' },
], [{ name: 'slippers', texture: 'train_slippers', pos: { x: 1030, y: 867 }, scale: 0.78 }]);
