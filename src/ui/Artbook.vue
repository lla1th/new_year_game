<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import {
    ARTBOOK_GALLERY, ARTBOOK_PROCESS, filterArtbookCharacters,
    characterIllustration, characterGallery, characterThumbnail,
    type ArtbookPicture, type CharacterGroup,
} from '../game/artbook';
import { mobileAssets } from '../game/assets/mobile';
import ArtbookImage from './ArtbookImage.vue';

const emit = defineEmits<{ back: [] }>();
type Section = 'characters' | 'gallery' | 'process';
const sections: { id: Section; title: string }[] = [
    { id: 'characters', title: 'Персонажи' },
    { id: 'gallery', title: 'Иллюстрации' },
    { id: 'process', title: 'За кулисами' },
];
const groups: (CharacterGroup | 'Все')[] = ['Все', 'Герои и подруги', 'Жители Полночья', 'Новогодний экспресс'];
const section = ref<Section>('characters');
const group = ref<CharacterGroup | 'Все'>('Все');
const query = ref('');
const characterId = ref('ksyusha');
const galleryId = ref(ARTBOOK_GALLERY[0].id);
const processId = ref(ARTBOOK_PROCESS[0].id);
const enlarged = ref<ArtbookPicture | null>(null);
const close = ref<HTMLButtonElement | null>(null);
const closePicture = ref<HTMLButtonElement | null>(null);
const list = ref<HTMLElement | null>(null);
const detail = ref<HTMLElement | null>(null);
let previousFocus: HTMLElement | null = null;

const characters = computed(() => filterArtbookCharacters(query.value, group.value));
const selectedCharacter = computed(() => characters.value.find(c => c.id === characterId.value) ?? characters.value[0]);
const entries = computed(() => section.value === 'gallery' ? ARTBOOK_GALLERY : ARTBOOK_PROCESS);
const selectedEntry = computed(() => entries.value.find(e => e.id === (section.value === 'gallery' ? galleryId.value : processId.value)) ?? entries.value[0]);
const selectedGallery = computed(() => selectedCharacter.value ? characterGallery(selectedCharacter.value) : []);
const currentIndex = computed(() => section.value === 'characters'
    ? characters.value.findIndex(c => c.id === selectedCharacter.value?.id)
    : entries.value.findIndex(e => e.id === selectedEntry.value.id));
const pageCount = computed(() => section.value === 'characters' ? characters.value.length : entries.value.length);
watch(() => `${section.value}:${section.value === 'characters' ? selectedCharacter.value?.id : selectedEntry.value.id}`, () => {
    if (detail.value) detail.value.scrollTop = 0;
});

function imageUrl (image: string) {
    const path = `img/${image}`;
    const mobile = mobileAssets()?.pictures[path];
    return `${import.meta.env.BASE_URL}assets/${mobile?.path ?? path}`;
}

function selectSection (value: Section) {
    section.value = value;
    if (list.value) list.value.scrollTop = 0;
}

function selectEntry (id: string) {
    if (section.value === 'gallery') galleryId.value = id;
    else processId.value = id;
}

function step (direction: number) {
    const index = currentIndex.value + direction;
    if (index < 0 || index >= pageCount.value) return;
    if (section.value === 'characters') characterId.value = characters.value[index].id;
    else selectEntry(entries.value[index].id);
    void nextTick(() => list.value?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' }));
}

function expand (picture: ArtbookPicture) {
    previousFocus = document.activeElement as HTMLElement | null;
    enlarged.value = picture;
    void nextTick(() => closePicture.value?.focus());
}

function dismissImage () {
    enlarged.value = null;
    void nextTick(() => previousFocus?.focus());
}

function onKey (event: KeyboardEvent) {
    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (enlarged.value) dismissImage();
        else emit('back');
    }
    if (event.key === 'Tab' && enlarged.value) {
        event.preventDefault();
        closePicture.value?.focus();
    }
}

onMounted(() => close.value?.focus());
</script>

<template>
    <section class="artbook" role="dialog" aria-modal="true" aria-labelledby="artbook-title" data-test="artbook" @keydown="onKey">
        <div class="book-body" :inert="!!enlarged">
            <header class="book-header">
                <div class="book-title">
                    <p>Операция: Новый год</p>
                    <h2 id="artbook-title">Артбук</h2>
                </div>
                <nav class="book-tabs" aria-label="Разделы артбука">
                    <button v-for="s in sections" :key="s.id" class="book-tab" :aria-pressed="section === s.id" :data-test="`artbook-tab-${s.id}`" @click="selectSection(s.id)">{{ s.title }}</button>
                </nav>
                <button ref="close" class="brass-button secondary close-button" aria-label="В главное меню" data-test="artbook-close" @click="emit('back')">×</button>
            </header>

            <div class="spread">
                <aside class="index-page">
                    <template v-if="section === 'characters'">
                        <div class="filters">
                            <input v-model="query" type="search" placeholder="Найти персонажа" aria-label="Найти персонажа" data-test="artbook-search" />
                            <select v-model="group" aria-label="Группа персонажей" data-test="artbook-group">
                                <option v-for="g in groups" :key="g" :value="g">{{ g }}</option>
                            </select>
                        </div>
                        <div ref="list" class="index-list">
                            <button v-for="c in characters" :key="c.id" class="index-item" :aria-current="c.id === selectedCharacter?.id ? 'page' : undefined" :data-test="`artbook-character-${c.id}`" @click="characterId = c.id">
                                <span class="mini-portrait" :style="{ '--accent': c.accent }"><img :src="imageUrl(characterThumbnail(c))" alt="" loading="lazy" /></span>
                                <span>{{ c.name }}<small>{{ c.role }}</small></span>
                            </button>
                            <p v-if="!characters.length" class="empty">Персонажи не найдены.</p>
                        </div>
                    </template>
                    <template v-else>
                        <h3 class="index-heading">{{ section === 'gallery' ? 'Галерея Полночья' : 'Создание игры' }}</h3>
                        <div ref="list" class="index-list">
                            <button v-for="entry in entries" :key="entry.id" class="index-item chapter-item" :aria-current="entry.id === selectedEntry.id ? 'page' : undefined" :data-test="`artbook-entry-${entry.id}`" @click="selectEntry(entry.id)">
                                <ArtbookImage class="chapter-preview" :picture="entry.pictures[0]" />
                                <span>{{ entry.title }}</span>
                            </button>
                        </div>
                    </template>
                </aside>

                <main ref="detail" class="detail-page" aria-live="polite">
                    <article v-if="section === 'characters' && selectedCharacter" :key="selectedCharacter.id" class="profile" :style="{ '--accent': selectedCharacter.accent }">
                        <div class="portrait-page">
                            <button class="illustration character-illustration" :aria-label="`Рассмотреть: ${selectedCharacter.name}`" @click="expand(characterIllustration(selectedCharacter))">
                                <ArtbookImage class="character-art" :picture="characterIllustration(selectedCharacter)" />
                            </button>
                            <div v-if="selectedGallery.length" class="character-gallery" aria-label="Другие иллюстрации">
                                <figure v-for="picture in selectedGallery" :key="picture.image">
                                    <button class="illustration" :aria-label="`Рассмотреть: ${picture.caption}`" @click="expand(picture)"><ArtbookImage :picture="picture" /></button>
                                    <figcaption>{{ picture.caption }}</figcaption>
                                </figure>
                            </div>
                            <blockquote v-if="selectedCharacter.quote">{{ selectedCharacter.quote }}</blockquote>
                        </div>
                        <div class="profile-story">
                            <header>
                                <p class="field-role">{{ selectedCharacter.role }}</p>
                                <h3 data-test="artbook-character-name">{{ selectedCharacter.name }}</h3>
                            </header>
                            <p class="description">{{ selectedCharacter.story }}</p>
                            <h4>Характер</h4>
                            <ul class="traits"><li v-for="trait in selectedCharacter.traits" :key="trait">{{ trait }}</li></ul>
                            <template v-if="selectedCharacter.interests">
                                <h4>Интересы и занятия</h4>
                                <p class="interests">{{ selectedCharacter.interests }}</p>
                            </template>
                            <h4>История в игре</h4>
                            <p class="interests">{{ selectedCharacter.adventure }}</p>
                            <h4>Художественный образ</h4>
                            <p class="interests">{{ selectedCharacter.design }}</p>
                        </div>
                    </article>
                    <div v-else-if="section === 'characters'" class="empty-state">Попробуй изменить поиск или выбрать другую группу.</div>
                    <article v-else :key="selectedEntry.id" class="gallery-page">
                        <h3>{{ selectedEntry.title }}</h3>
                        <p class="gallery-description">{{ selectedEntry.description }}</p>
                        <div class="pictures">
                            <figure v-for="picture in selectedEntry.pictures" :key="picture.image">
                                <button class="illustration gallery-illustration" :aria-label="`Рассмотреть: ${picture.caption}`" @click="expand(picture)"><ArtbookImage :picture="picture" /></button>
                                <figcaption>{{ picture.caption }}</figcaption>
                            </figure>
                        </div>
                    </article>
                </main>
            </div>

            <footer class="book-footer">
                <span>Light Moon</span>
                <nav class="page-nav" aria-label="Листать страницы">
                    <button class="brass-button secondary" aria-label="Предыдущая страница" data-test="artbook-prev" :disabled="currentIndex <= 0" @click="step(-1)">←</button>
                    <span v-if="pageCount" class="page-number">{{ currentIndex + 1 }} / {{ pageCount }}</span>
                    <button class="brass-button secondary" aria-label="Следующая страница" data-test="artbook-next" :disabled="currentIndex < 0 || currentIndex >= pageCount - 1" @click="step(1)">→</button>
                </nav>
            </footer>
        </div>

        <div v-if="enlarged" class="lightbox" role="dialog" aria-modal="true" :aria-label="enlarged.caption" data-test="artbook-lightbox" @click.self="dismissImage">
            <button ref="closePicture" class="brass-button secondary close-button" aria-label="Закрыть иллюстрацию" data-test="artbook-image-close" @click="dismissImage">×</button>
            <figure><ArtbookImage class="enlarged-art" :key="enlarged.image" :picture="enlarged" full-resolution /><figcaption>{{ enlarged.caption }}</figcaption></figure>
        </div>
    </section>
</template>

<style scoped>
.artbook { position: relative; width: 1740px; height: 946px; max-width: 100%; max-height: 100%; box-sizing: border-box; border: 3px solid #c89852; border-radius: 22px; background: #47272b; padding: 18px; box-shadow: inset 0 0 0 5px #341c27, 0 28px 80px #080811ba; color: var(--ui-ink); }
.book-body { height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 12px; min-height: 0; }
.book-header { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 0 18px; color: var(--ui-cream); }
.book-title { min-width: 300px; }
.book-title p { margin: 0; font-size: 23px; color: var(--ui-gold); }
.book-title h2 { margin: 0; font-size: 52px; font-weight: 750; line-height: 1.08; font-variation-settings: var(--ui-display-style); }
.book-tabs { display: flex; gap: 12px; }
.book-tab { min-height: max(66px, var(--min-touch)); border: 1px solid #97634b; padding: 10px 24px; color: var(--ui-cream); background: #321e29; border-radius: 10px 10px 3px 3px; font-size: 30px; font-weight: 650; }
.book-tab[aria-pressed='true'] { color: #532c2b; background: #f3deb5; border-color: #e2b875; }
.book-tab:not([aria-pressed='true']):hover { background: #5b323b; }
.close-button { min-width: max(64px, var(--min-touch)); min-height: max(64px, var(--min-touch)); }
.spread { min-height: 0; display: grid; grid-template-columns: 430px minmax(0, 1fr); overflow: hidden; border-radius: 8px; background: var(--ui-paper); }
.index-page { min-width: 0; min-height: 0; display: flex; flex-direction: column; padding: 24px; background: linear-gradient(90deg, #f8ebd0, #f2dfb9 96%, #c9aa7c); }
.filters { display: flex; flex-direction: column; gap: 9px; margin-bottom: 16px; }
.filters input, .filters select { box-sizing: border-box; width: 100%; min-height: max(57px, var(--min-touch)); border: 1px solid #b89669; color: #4c342c; background: #fff9e9; border-radius: 7px; padding: 7px 12px; font: 550 27px/1.1 var(--ui-font); }
.filters select { cursor: var(--cursor-action); }
.index-heading { font-size: 30px; margin: 0 0 18px; color: #765044; }
.index-list { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-color: #b28c65 transparent; display: flex; flex-direction: column; gap: 9px; padding: 4px; }
.index-item { flex: none; display: grid; grid-template-columns: 86px minmax(0, 1fr); gap: 13px; align-items: center; min-height: max(86px, var(--min-touch)); text-align: left; font-size: 28px; line-height: 1.15; font-weight: 680; padding: 8px 10px; border: 1px solid transparent; border-radius: 9px; background: transparent; color: #573b31; }
.index-item:hover { background: #b07d5122; }
.index-item[aria-current='page'] { background: #fff7e2; border-color: #bd9664; box-shadow: 0 2px 6px #66402e22; color: #702b30; }
.index-item small { display: block; margin-top: 5px; font-size: 20px; font-weight: 500; color: #795b48; }
.mini-portrait { width: 80px; height: 80px; display: grid; place-items: center; border-radius: 50%; overflow: hidden; background: var(--accent, #bba78b); border: 3px solid #fff3da; box-sizing: border-box; }
.mini-portrait img { display: block; max-width: 100%; max-height: 100%; object-fit: contain; }
.chapter-preview { width: 86px; height: 64px; border-radius: 5px; overflow: hidden; background: #e5d2ac; }
.detail-page { min-width: 0; min-height: 0; overflow: hidden auto; overscroll-behavior: contain; scrollbar-color: #b28c65 transparent; background: linear-gradient(90deg, #a37c512b, transparent 4%), #fff2d6; }
.profile { min-height: 100%; box-sizing: border-box; display: grid; grid-template-columns: minmax(0, 40%) minmax(0, 1fr); gap: 32px; align-items: start; padding: 34px; }
.portrait-page { min-width: 0; display: flex; flex-direction: column; gap: 18px; align-items: center; }
.illustration { display: block; width: 100%; min-width: 0; border: 1px solid #ba956b; cursor: zoom-in; padding: 0; overflow: hidden; box-shadow: 0 5px 15px #7043262e; background: #f1dfbf; }
.illustration:hover { border-color: #8d5543; box-shadow: 0 6px 20px #70432652; }
.character-illustration { position: relative; height: 500px; border: 10px solid #fffaf0; outline: 1px solid #bf9b72; background: radial-gradient(ellipse at 50% 40%, #fff8df 10%, var(--accent, #bd9e75) 160%); }
.character-art { padding: 15px; }
.character-gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(max(125px, var(--min-touch)), 1fr)); gap: 15px; width: 100%; align-items: start; }
.character-gallery figure { min-width: 0; margin: 0; }
.character-gallery .illustration { width: 100%; height: max(128px, var(--min-touch)); border: 5px solid #fffaf0; }
.character-gallery figcaption { margin-top: 6px; font-size: 21px; line-height: 1.15; text-align: center; color: #765044; overflow-wrap: anywhere; }
blockquote { margin: 0; text-align: center; font-size: 30px; font-weight: 600; color: #815749; }
.profile-story { align-self: start; padding: 6px 0; min-width: 0; }
.field-role { margin: 0 0 7px; color: #805a48; font-size: 27px; }
.profile-story h3, .gallery-page h3 { margin: 0 0 24px; color: #702b30; font-size: 54px; font-variation-settings: var(--ui-display-style); font-weight: 750; line-height: 1.08; overflow-wrap: anywhere; }
.description, .interests { white-space: pre-line; font-size: 30px; line-height: 1.4; margin: 0 0 20px; font-weight: 500; }
.profile-story h4 { font-size: 25px; color: #8b5a43; margin: 16px 0 10px; }
.traits { margin: 0 0 25px; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: 9px; }
.traits li { font-size: 25px; font-weight: 600; padding: 5px 12px; border: 1px solid #bd9870; border-radius: 6px; background: #f0dfbd; }
.gallery-page { min-height: 100%; box-sizing: border-box; padding: 34px 42px; }
.gallery-page h3 { font-size: 47px; margin-bottom: 12px; }
.gallery-description { white-space: pre-line; margin: 0 0 28px; font-size: 29px; font-weight: 500; line-height: 1.4; }
.pictures { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; align-items: start; }
.pictures figure { margin: 0; min-width: 0; }
.gallery-illustration { height: 380px; border: 8px solid #fffaf0; background: #ebd8b8; }
.pictures figcaption { margin-top: 12px; text-align: center; font-size: 25px; color: #765044; }
.book-footer { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 0 18px; color: #e7c793; font-size: 24px; }
.page-nav { display: flex; gap: 15px; align-items: center; }
.page-nav button { min-width: max(92px, var(--min-touch)); font-size: 32px; }
.page-number { width: 107px; text-align: center; font-variant-numeric: tabular-nums; }
.empty { font-size: 27px; padding: 12px; color: #805a48; }
.empty-state { display: grid; place-items: center; min-height: 350px; padding: 40px; font-size: 36px; text-align: center; color: #805a48; }
.lightbox { position: absolute; inset: 0; border-radius: 18px; display: grid; place-items: center; z-index: 1; background: #191420f5; color: var(--ui-cream); }
.lightbox .close-button { position: absolute; top: 16px; right: 16px; z-index: 1; }
.lightbox figure { width: 94%; height: 92%; display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 0; gap: 14px; }
.enlarged-art { flex: 1 1 0; }
.lightbox figcaption { font-size: 31px; text-align: center; }
@media (prefers-reduced-motion: no-preference) { .profile, .gallery-page { animation: page-in .18s ease-out; } @keyframes page-in { from { opacity: .7; transform: translateX(4px); } to { opacity: 1; transform: none; } } }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .artbook { width: min(2300px, 100%); height: 100%; padding: 12px; }
    .book-header { gap: 12px; padding: 0 8px; }
    .book-title { min-width: 0; }
    .book-title p { display: none; }
    .book-title h2 { font-size: var(--mobile-title); }
    .book-tabs { min-width: 0; gap: 8px; overflow-x: auto; }
    .book-tab { flex-shrink: 0; padding: 8px 14px; font-size: var(--mobile-small); }
    .spread { grid-template-columns: minmax(0, 36%) minmax(0, 1fr); }
    .index-page { padding: 12px; }
    .filters { gap: 6px; margin-bottom: 8px; }
    .filters input, .filters select { font-size: max(var(--mobile-small), calc(var(--min-touch) * 16 / 44)); }
    .index-item { grid-template-columns: 72px minmax(0, 1fr); font-size: var(--mobile-text); gap: 8px; overflow-wrap: anywhere; }
    .index-item small { font-size: var(--mobile-small); }
    .mini-portrait { width: 72px; height: 72px; }
    .chapter-preview { max-width: 100%; }
    .index-heading { font-size: var(--mobile-text); }
    .profile { display: block; padding: 24px; }
    .portrait-page { gap: 12px; }
    .character-illustration { height: min(460px, calc(var(--min-touch) * 3)); }
    .character-art { padding: 12px; }
    .character-gallery { grid-template-columns: repeat(auto-fit, minmax(calc(var(--min-touch) * 2.1), 1fr)); }
    .character-gallery figcaption { font-size: var(--mobile-small); }
    .profile-story { padding-top: 20px; }
    .profile-story h3, .gallery-page h3 { font-size: var(--mobile-title); margin-bottom: 14px; }
    .description, .interests, .gallery-description, blockquote { font-size: var(--mobile-text); }
    .field-role, .profile-story h4, .traits li, .pictures figcaption, .lightbox figcaption, .empty, .empty-state { font-size: var(--mobile-small); }
    .gallery-page { padding: 24px; }
    .pictures { grid-template-columns: 1fr; }
    .gallery-illustration { height: min(420px, calc(var(--min-touch) * 3)); }
    .book-footer { padding: 0; font-size: var(--mobile-small); }
    .book-footer > span { visibility: hidden; }
    .page-number { width: auto; min-width: 115px; white-space: nowrap; }
}
</style>
