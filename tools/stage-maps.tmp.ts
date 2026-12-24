// Запуск: node --experimental-strip-types tools/build-maps.ts
// Собирает Tiled JSON (`public/assets/maps/*.json`) из ЖИВЫХ экранов `src/scenes`: одна правда — экран.
// Раньше JSON собирался из ручных спецификаций `tools/maps/*.ts`; они отстали от экранов (положения, масштабы),
// поэтому тесты эквивалентности `tests/scene` падали. Спецификации `tools/maps` удалены; остались `tower_mechanism.ts` и `fair_backyard.ts` — их импортируют тесты.
// Модули грузятся через Vite (ssrLoadModule): исходники игры импортируют друг друга без расширений.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

// fileURLToPath, а не .pathname: на Windows .pathname даёт «/C:/…» и оставляет кириллицу в %-кодировке.
const root = fileURLToPath(new URL('..', import.meta.url));
const outDir = new URL('../public/assets/maps/', import.meta.url);

/** Имя JSON → модуль экрана. Должно совпадать с таблицами в `tests/scene/*Equivalence*.test.ts`. */
const SCREENS: Record<string, string> = {
  chapel: 'chapel/chapel', tower_mechanism: 'chapel/tower',
  fair_entrance: 'fair/entrance', fair_backyard: 'fair/backyard',
  factory_yard: 'factory/yard', factory_hall: 'factory/hall', factory_storage: 'factory/storage',
  forest_path: 'forest/path', cave_inside: 'cave/cave',
  home_apartment: 'home/apartment', home_street: 'home/street', home_party: 'home/party',
  square_post: 'square/post', square_press: 'square/press', square_pond: 'square/pond',
  square: 'square/square', square_gate: 'square/gate', square_sleigh: 'square/sleigh', square_tree: 'square/tree', square_bar: 'square/bar',
  station_platform: 'station/platform', train_corridor: 'station/corridor', train_corridor_rear: 'station/corridor_rear',
  train_samovarova: 'station/samovarova', train_fifa: 'station/fifa', train_peacock: 'station/peacock',
  train_plombir: 'station/plombir', train_ledenchik: 'station/ledenchik', train_gromov: 'station/gromov',
  train_compartment: 'station/compartment', train_dining: 'station/dining',
};

const vite = await createServer({
  root, configFile: false, optimizeDeps: {noDiscovery:true}, appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, watch: null },
});
try {
  const { buildTiledMap } = await vite.ssrLoadModule('/tools/mapSpec.ts') as typeof import('./mapSpec.ts');
  const { compileScreen } = await vite.ssrLoadModule('/src/game/scene/compile.ts') as typeof import('../src/game/scene/compile.ts');
  for (const [file, screen] of Object.entries(SCREENS)) {
    if (!'square square_tree square_pond square_bar square_press chapel home_street cave_inside fair_entrance factory_yard factory_hall station_platform train_dining train_corridor train_corridor_rear train_gromov'.split(' ').includes(file)) continue; const mod = await vite.ssrLoadModule(`/src/scenes/${screen}.ts`) as { default: Parameters<typeof compileScreen>[0] };
    const { map } = compileScreen(mod.default);
    const { widthPx, depthScale, ...rest } = map;
    // Экран хранит масштаб как {y, scale}, спецификация карты — как пары [Y, масштаб].
    const spec = {
      ...rest, width: widthPx,
      ...(depthScale ? { depthScale: {
        stops: depthScale.stops.map(s => [s.y, s.scale] as [number, number]),
        ...(depthScale.zone ? { zone: depthScale.zone } : {}),
      } } : {}),
    } as Parameters<typeof buildTiledMap>[0];
    writeFileSync(new URL(`${file}.json`, outDir), JSON.stringify(buildTiledMap(spec), null, 2) + '\n', 'utf8');
    console.log(`Карта ${file}.json собрана из экрана ${screen}`);
  }
} finally {
  await vite.close();
}

