import { test } from 'vitest';
import apartment from '../../src/scenes/home/apartment';
import street from '../../src/scenes/home/street';
import party from '../../src/scenes/home/party';
import { expectEquivalent } from './equivalence';

const flagSets = [new Set<string>(), new Set(['HOME_SPITZ_FREED', 'HOME_NOTEBOOK_GOT', 'TOWER_CABINET_OPEN'])];

test('квартира сохраняет разметку home_apartment.json вне новой зоны подбора мандарина', () => {
  expectEquivalent({
    ...apartment,
    objects: {
      ...apartment.objects,
      table_tangerine: { ...apartment.objects.table_tangerine, click: undefined },
    },
  }, 'assets/maps/home_apartment.json', flagSets);
});
test('улица нового формата эквивалентна home_street.json', () => expectEquivalent(street, 'assets/maps/home_street.json', flagSets));
test('праздник нового формата эквивалентен home_party.json', () => expectEquivalent(party, 'assets/maps/home_party.json', flagSets));
