import { LEVELS } from '../game/levels';
import type { Editor } from './Editor';

/** Панель редактора: подпись файла, «Сохранить/Отменить», флаги предпросмотра, инспектор выбранного объекта. Только dev. */
export function mountPanel (ed: Editor): void {
    const root = document.createElement('div');
    root.setAttribute('data-test', 'editor-panel');
    Object.assign(root.style, {
        position: 'fixed', left: '0', right: '0', bottom: '0', zIndex: '99999', background: '#101418ee', color: '#fff',
        font: '14px system-ui, sans-serif', padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '6px',
    });
    // клики по панели не должны доходить до игры
    for (const type of ['mousedown', 'pointerdown', 'touchstart']) root.addEventListener(type, e => e.stopPropagation());
    document.body.appendChild(root);

    const el = (tag: string, props: Record<string, unknown> = {}, parent?: HTMLElement): HTMLElement & HTMLInputElement => {
        const n = Object.assign(document.createElement(tag), props) as unknown as HTMLElement & HTMLInputElement;
        parent?.appendChild(n);
        return n;
    };
    const num = (parent: HTMLElement, value: number, onChange: (v: number) => void) => {
        const i = el('input', { type: 'number', value: String(value), step: 'any' }, parent);
        i.style.width = '72px';
        i.addEventListener('change', () => { const v = Number(i.value); if (Number.isFinite(v)) onChange(v); });
        return i;
    };

    const render = () => {
        root.textContent = '';
        const top = el('div', {}, root);
        Object.assign(top.style, { display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' });
        el('b', { textContent: 'Редактор:' }, top);
        const pick = el('select', {}, top);
        pick.setAttribute('data-test', 'editor-screen');
        const current = `${ed.def.district}/${ed.def.id}`;
        for (const [lid, lvl] of Object.entries(LEVELS)) {
            for (const sid of Object.keys(lvl.screens)) {
                el('option', { value: `${lid}/${sid}`, textContent: `${lid} / ${sid}`, selected: `${lid}/${sid}` === current }, pick);
            }
        }
        pick.addEventListener('change', () => {
            if (ed.dirty && !confirm('Есть несохранённые правки. Перейти на другой экран без сохранения?')) { pick.value = current; return; }
            const [level, screen] = pick.value.split('/');
            const q = new URLSearchParams(location.search);
            q.set('level', level); q.set('screen', screen);
            location.search = q.toString();
        });
        el('span', { textContent: `(${ed.file})` }, top).style.opacity = '0.7';
        const save = el('button', { textContent: ed.dirty ? 'Сохранить *' : 'Сохранить' }, top);
        save.setAttribute('data-test', 'editor-save');
        save.addEventListener('click', () => void ed.save());
        el('button', { textContent: 'Отменить' }, top).addEventListener('click', () => void ed.cancel());
        const zones = el('label', {}, top);
        const zc = el('input', { type: 'checkbox', checked: ed.showZones }, zones);
        zones.append(' зоны ходьбы, точки');
        zc.addEventListener('change', () => { ed.showZones = zc.checked; ed.redraw(); });
        const st = el('span', { textContent: ed.status }, top);
        st.setAttribute('data-test', 'editor-status');
        st.style.color = ed.statusError ? '#ff8a80' : '#9be19b';

        const flags = ed.previewFlags();
        if (flags.length > 0) {
            const row = el('div', {}, root);
            Object.assign(row.style, { display: 'flex', gap: '10px', flexWrap: 'wrap' });
            el('span', { textContent: 'Флаги (предпросмотр):' }, row);
            for (const f of flags) {
                const l = el('label', {}, row);
                const c = el('input', { type: 'checkbox', checked: ed.has(f) }, l);
                l.append(` ${f}`);
                c.addEventListener('change', () => ed.setFlag(f, c.checked));
            }
        }

        const name = ed.selected;
        const o = name ? ed.def.objects[name] : undefined;
        if (name && o) {
            const row = el('div', {}, root);
            Object.assign(row.style, { display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' });
            el('b', { textContent: `Объект: ${name}` }, row);
            const at = (ed.def.objects[name].at);
            el('span', { textContent: 'at' }, row);
            const [ax, ay] = at;
            const xi = num(row, ax, v => ed.setField(name, 'at', [v, ed.def.objects[name].at[1]]));
            const yi = num(row, ay, v => ed.setField(name, 'at', [ed.def.objects[name].at[0], v]));
            void xi; void yi;
            if (o.sprite) {
                el('span', { textContent: 'scale' }, row);
                num(row, o.scale ?? 1, v => ed.setField(name, 'scale', v));
                const fl = el('label', {}, row);
                const fc = el('input', { type: 'checkbox', checked: o.flip === true }, fl);
                fl.append(' flip');
                fc.addEventListener('change', () => ed.setField(name, 'flip', fc.checked));
            }
            el('span', { textContent: `пишу в: ${ed.target(name, 'at')}` }, row).style.opacity = '0.8';
        } else {
            el('span', { textContent: 'Кликните по объекту или его белому кружку. Перетаскивайте квадраты и кружки; колесо над выбранным — масштаб; фон тянется мышью.' }, root).style.opacity = '0.8';
        }
    };
    ed.onChange = render;
    render();
}
