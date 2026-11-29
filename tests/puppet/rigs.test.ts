import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const rigs = JSON.parse(readFileSync(new URL('../../public/data/rigs.json', import.meta.url), 'utf8')) as Record<string, { parts: { id: string; texture: string; parent?: string }[]; heads?: Record<string, string> }>;
const assets = JSON.parse(readFileSync(new URL('../../public/data/assets.json', import.meta.url), 'utf8')) as { entries: { key: string }[] };

test('три рига Ксюши', () => expect(Object.keys(rigs).sort()).toEqual(['ksyusha_back', 'ksyusha_front', 'ksyusha_side']));

test('у каждой детали рига есть запись в assets.json, родитель существует', () => {
  const keys = new Set(assets.entries.map(e => e.key));
  for (const [id, rig] of Object.entries(rigs)) {
    const parts = new Set(rig.parts.map(p => p.id));
    for (const p of rig.parts) {
      expect(keys.has(p.texture), `${id}.${p.id}: ${p.texture}`).toBe(true);
      if (p.parent) expect(parts.has(p.parent), `${id}.${p.id} → ${p.parent}`).toBe(true);
    }
    for (const h of Object.values(rig.heads ?? {})) expect(keys.has(h), `${id} head ${h}`).toBe(true);
    expect(parts.has('head'), `${id} has a head`).toBe(true);
  }
});
