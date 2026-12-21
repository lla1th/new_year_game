import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { ARTBOOK_CHARACTERS, ARTBOOK_GALLERY, ARTBOOK_PROCESS, canAccessArtbook, characterGallery, characterIllustration, characterThumbnail, filterArtbookCharacters, hasCompletedAdventure, type ArtbookPicture } from '../../src/game/artbook';

function verifyPicture (picture: ArtbookPicture) {
    expect(existsSync(join('public/assets/img', picture.image)), picture.image).toBe(true);
    expect(picture.caption).toBeTruthy();
    if (!picture.frame) return;
    const manifest = JSON.parse(readFileSync('public/data/assets.json', 'utf8')) as { entries: { path: string; kind: string; frameWidth?: number; frameHeight?: number }[] };
    const asset = manifest.entries.find(e => e.path === `img/${picture.image}`);
    expect(asset, picture.image).toBeDefined();
    if (asset?.kind === 'spritesheet') {
        expect(picture.frame).toEqual({ x: 0, y: 0, width: asset.frameWidth, height: asset.frameHeight });
    } else if (asset?.kind === 'atlas') {
        const atlas = JSON.parse(readFileSync(join('public/assets/img', picture.image.replace(/\.[^.]+$/, '.json')), 'utf8')) as { frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }> };
        const first = atlas.frames['0'].frame;
        expect(picture.frame).toEqual({ x: first.x, y: first.y, width: first.w, height: first.h });
    } else throw new Error(`Unknown frame source: ${picture.image}`);
}

test('артбук содержит всех персонажей из игрового справочника без возрастов', () => {
    const data = JSON.parse(readFileSync('public/data/characters.json', 'utf8')) as { names: Record<string, string> };
    expect(ARTBOOK_CHARACTERS.map(c => c.id).sort()).toEqual([...Object.keys(data.names), 'm'].sort());
    for (const character of ARTBOOK_CHARACTERS) {
        if (character.id !== 'm') expect(character.name).toContain(data.names[character.id]);
        expect(character.traits.length).toBeGreaterThan(0);
        for (const info of [character.story, character.adventure, character.design]) expect(info.length, character.name).toBeGreaterThan(30);
        expect(character.interests?.trim().length, character.name).toBeGreaterThan(15);
        expect(character).not.toHaveProperty('age');
        expect(character.illustration, character.name).not.toMatch(/_body|^portraits\//);
        verifyPicture(characterIllustration(character));
        expect(existsSync(join('public/assets/img', characterThumbnail(character))), character.name).toBe(true);
        for (const picture of characterGallery(character)) verifyPicture(picture);
    }
});

test('поиск учитывает регистр, ё и группу персонажей', () => {
    expect(filterArtbookCharacters('  ЛЕХА ', 'Все').map(c => c.id)).toEqual(['lekha']);
    expect(filterArtbookCharacters('детектив', 'Герои и подруги').map(c => c.id)).toEqual(['lekha']);
    expect(filterArtbookCharacters('Лёха', 'Новогодний экспресс')).toEqual([]);
    expect(filterArtbookCharacters('', 'Все')).toHaveLength(ARTBOOK_CHARACTERS.length);
});

test('у всех страниц галереи и разработки есть реальные иллюстрации и подписи', () => {
    const entries = [...ARTBOOK_GALLERY, ...ARTBOOK_PROCESS];
    expect(new Set(entries.map(e => e.id)).size).toBe(entries.length);
    for (const entry of entries) {
        expect(entry.pictures.length).toBeGreaterThan(0);
        expect(entry.description).toBeTruthy();
        for (const picture of entry.pictures) {
            verifyPicture(picture);
        }
    }
    expect(ARTBOOK_GALLERY.find(e => e.id === 'finale')).toBeDefined();
});

test('завершение приключения определяется по состоянию и сохранению', () => {
    expect(hasCompletedAdventure(false, null)).toBe(false);
    expect(hasCompletedAdventure(false, { completed: false, flags: {} })).toBe(false);
    expect(hasCompletedAdventure(false, { completed: true, flags: {} })).toBe(true);
    expect(hasCompletedAdventure(false, { completed: false, flags: { GAME_COMPLETED: true } })).toBe(true);
    expect(hasCompletedAdventure(true, null)).toBe(true);
});

test('артбук доступен после финала или в debug-режиме', () => {
    expect(canAccessArtbook(false, false)).toBe(false);
    expect(canAccessArtbook(false, true)).toBe(true);
    expect(canAccessArtbook(true, false)).toBe(true);
    expect(canAccessArtbook(true, true)).toBe(true);
});

test('у Светы и Ники используются готовые целые фигуры, а не элементы рига', () => {
    expect(ARTBOOK_CHARACTERS.find(c => c.id === 'sveta')?.illustration).toBe('artbook/sveta_assembled.png');
    expect(ARTBOOK_CHARACTERS.find(c => c.id === 'nika')?.illustration).toBe('artbook/nika_assembled.png');
    expect(ARTBOOK_CHARACTERS.find(c => c.id === 'snail')?.frame).toEqual({ x: 0, y: 0, width: 384, height: 384 });
});
