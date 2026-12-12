import { defineScreen, rect } from '../../game/scene/define';

/** Финальный кадр праздника дома после вызова Курьера. Персонажи уже расставлены на иллюстрации. */
export default defineScreen({
  id: 'party', district: 'HOME',
  background: 'bg_apartment_party', footsteps: 'floor', music: 'mus_finale',
  walkable: [rect(40, 900, 1840, 160)],
  points: { spawn: [760, 992] },
  async onEnter(g) {
    if (!g.has('GAME_COMPLETED')) {
      // ролик «Все дома» (docs/cutscenes/CUTSCENES.md §11): последний кадр — этот же фон с гостями
      await g.cutscene('home_party');
      await g.dialog('finale_party');
      g.set('GAME_COMPLETED');
      g.checkpoint();
    }
    await g.play('finale_ending');
  },
  objects: {},
});
