import { expressCabin } from '../expressCabin.ts';
import { rect } from '../mapSpec.ts';

// Купе экспресса целиком собирается в tools/expressCabin.ts (ходьба, выход в коридор, точки появления).
// Здесь задаётся только кликабельная улика купе: hotspot { id, shape, approach, facing, cursor } —
// область клика, куда подойдёт Ксюша, куда она смотрит и значок курсора (eye / talk / hand / exit).

export default expressCabin('samovarova', {
    id: 'order_drawer', shape: rect(400, 686, 502, 155), approach: { x: 650, y: 909 }, facing: 'ul', cursor: 'hand',
}, [{ id: 'saucer', shape: rect(634, 609, 77, 46), approach: { x: 683, y: 917 }, facing: 'ul', cursor: 'eye' }], [
    { name: 'saucer', texture: 'train_tea_order', pos: { x: 675, y: 653 } },
]);
