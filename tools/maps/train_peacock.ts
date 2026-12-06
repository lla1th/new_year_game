import { expressCabin } from '../expressCabin.ts';
import { rect } from '../mapSpec.ts';

// Купе экспресса целиком собирается в tools/expressCabin.ts (ходьба, выход в коридор, точки появления).
// Здесь задаётся только кликабельная улика купе: hotspot { id, shape, approach, facing, cursor } —
// область клика, куда подойдёт Ксюша, куда она смотрит и значок курсора (eye / talk / hand / exit).

export default expressCabin('peacock', {
    id: 'music_stand', shape: rect(544, 483, 252, 205), approach: { x: 660, y: 911 }, facing: 'ul', cursor: 'hand',
}, [{ id: 'earplug_packet', shape: rect(1212, 627, 75, 79), approach: { x: 1240, y: 915 }, facing: 'ur', cursor: 'eye' }], [
    { name: 'earplug_packet', texture: 'train_earplug_packet', pos: { x: 1249, y: 700 }, scale: 0.8 },
]);
