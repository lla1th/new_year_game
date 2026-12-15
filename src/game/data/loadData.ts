import { TextBank } from './TextBank';
import type { CharactersFile, DialogsFile, ItemsFile, TalksFile } from './schemas';
import { parseManifest, type Manifest } from '../assets/manifest';
import { parseMobileAssets, setMobileAssets, wantsMobileAssets } from '../assets/mobile';

export interface GameData { texts: TextBank; items: ItemsFile; characters: CharactersFile; dialogs: DialogsFile; talks: TalksFile; manifest: Manifest }

async function fetchJson<T>(path: string): Promise<T> {
    const url = `${import.meta.env.BASE_URL}data/${path}`;
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`cannot load ${url}: HTTP ${res.status}`);
    return (await res.json()) as T;
}

/** Loads texts and data files from public/data (respects Vite's base URL). */
export async function loadData(): Promise<GameData> {
    const [ru, items, characters, dialogs, talks, assets, mobile] = await Promise.all([
        fetchJson<Record<string, string>>('texts/ru.json'),
        fetchJson<ItemsFile>('items.json'),
        fetchJson<CharactersFile>('characters.json'),
        fetchJson<DialogsFile>('dialogs.json'),
        fetchJson<TalksFile>('talks.json'),
        fetchJson<unknown>('assets.json').catch((e: unknown) => { console.warn('[assets] no manifest, placeholders only', e); return { entries: [] }; }),
        // Телефон: лёгкие копии картинок и роликов (assets/mobile.ts). Нет списка — грузятся исходники.
        wantsMobileAssets()
            ? fetchJson<unknown>('assets-mobile.json').catch((e: unknown) => { console.warn('[assets] no mobile copies', e); return null; })
            : Promise.resolve(null),
    ]);
    setMobileAssets(mobile === null ? null : parseMobileAssets(mobile));
    let manifest: Manifest = { entries: [] };
    try {
        manifest = parseManifest(assets);
    } catch (e) {
        console.warn('[assets] broken manifest, placeholders only', e);   // the game still runs on placeholders
    }
    return { texts: new TextBank(ru, characters.names), items, characters, dialogs, talks, manifest };
}
