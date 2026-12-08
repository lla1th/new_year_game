import { expect, test } from 'vitest';
import { STATION } from '../../src/game/levels/STATION';
import { harness } from './harness';

test('передача сразу сохраняет улику, а загруженная урна остаётся пустой', async () => {
    const station = harness(STATION);
    station.state.setFlag('STATION_TURNSTILE_OPEN');
    await station.click('bin');
    expect(station.log.slice(0, 3)).toEqual([
        'anim:station_spitz_hotdog', 'checkpoint', 'say:ksyusha:station.hotdog.taken',
    ]);

    const loaded = harness(STATION);
    loaded.state.loadFrom(station.state.toSaveData());
    await loaded.inspect('bin');
    await loaded.click('bin');
    expect(loaded.log).toEqual(['say:ksyusha:station.bin.empty', 'say:ksyusha:station.bin.empty']);
    expect(loaded.state.toSaveData().clues.filter(clue => clue === 'CLUE_HOTDOG')).toHaveLength(1);
});
