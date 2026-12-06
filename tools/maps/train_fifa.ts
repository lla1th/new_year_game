import { expressCabin } from '../expressCabin.ts';
import { rect } from '../mapSpec.ts';

// Купе экспресса целиком собирается в tools/expressCabin.ts (ходьба, выход в коридор, точки появления).
// Здесь задаётся только кликабельная улика купе: hotspot { id, shape, approach, facing, cursor } —
// область клика, куда подойдёт Ксюша, куда она смотрит и значок курсора (eye / talk / hand / exit).

export default expressCabin('fifa', {
    id: 'hat', shape: rect(449, 340, 310, 238), approach: { x: 618, y: 911 }, facing: 'ul', cursor: 'hand',
}, [{ id: 'watch_case', shape: rect(1137, 548, 86, 126), approach: { x: 1178, y: 915 }, facing: 'ur', cursor: 'eye' }], [
    { name: 'watch_case', texture: 'train_watch_case', pos: { x: 1180, y: 669 }, scale: 0.9 },
]);
