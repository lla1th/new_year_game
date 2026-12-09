import { resolve, sep } from 'node:path';
import ts from 'typescript';

/** Значение, которое редактор может записать в литерал. */
export type EditValue = number | string | boolean | number[] | number[][];
/** Правка: путь от объекта внутри `defineScreen({...})` (имена свойств и индексы массивов) и новое значение. */
export interface Edit { path: (string | number)[]; value: EditValue }
export type EditErrorCode = 'NOT_LITERAL' | 'NOT_FOUND' | 'SYNTAX' | 'FORBIDDEN_PATH' | 'BAD_VALUE';

export class EditError extends Error {
    constructor (public readonly code: EditErrorCode, message: string)
    {
        super(message);
        this.name = 'EditError';
    }
}

const WRAPPERS = new Set(['sceneObject', 'defineScreen']);

const parse = (text: string) => ts.createSourceFile('screen.ts', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

function assertSyntax (text: string, what: string): void
{
    const { diagnostics } = ts.transpileModule(text, { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ES2020 } });
    const bad = (diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error);
    if (bad.length > 0) throw new EditError('SYNTAX', `${what}: синтаксическая ошибка (${ts.flattenDiagnosticMessageText(bad[0].messageText, '\n')})`);
}

function findRoot (sf: ts.SourceFile): ts.ObjectLiteralExpression | undefined
{
    let found: ts.ObjectLiteralExpression | undefined;
    const visit = (n: ts.Node): void => {
        if (found) return;
        if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'defineScreen'
            && n.arguments[0] && ts.isObjectLiteralExpression(n.arguments[0])) { found = n.arguments[0]; return; }
        ts.forEachChild(n, visit);
    };
    visit(sf);
    return found;
}

const keyName = (p: ts.ObjectLiteralElementLike): string | undefined =>
    ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) ? p.name.text : undefined;

function unwrap (n: ts.Node): ts.Node
{
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && WRAPPERS.has(n.expression.text) && n.arguments[0]) return n.arguments[0];
    return n;
}

function isLiteralValue (n: ts.Node): boolean
{
    if (ts.isNumericLiteral(n) || ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return true;
    if (n.kind === ts.SyntaxKind.TrueKeyword || n.kind === ts.SyntaxKind.FalseKeyword) return true;
    if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(n.operand)) return true;
    if (ts.isArrayLiteralExpression(n)) return n.elements.every(isLiteralValue);
    return false;
}

function fmtNumber (v: number, round2: boolean): string
{
    if (!Number.isFinite(v)) throw new EditError('BAD_VALUE', `число ${v} не годится для записи`);
    const r = round2 ? Math.round(v * 100) / 100 : Math.round(v);
    return String(Object.is(r, -0) ? 0 : r);
}

function fmtValue (v: EditValue, quote: string, round2: boolean): string
{
    if (typeof v === 'number') return fmtNumber(v, round2);
    if (typeof v === 'boolean') return String(v);
    if (typeof v === 'string') {
        const esc = v.replace(/\\/g, '\\\\').replace(new RegExp(quote, 'g'), `\\${quote}`).replace(/\n/g, '\\n');
        return `${quote}${esc}${quote}`;
    }
    if (Array.isArray(v)) return `[${(v as EditValue[]).map(x => fmtValue(x, quote, round2)).join(', ')}]`;
    throw new EditError('BAD_VALUE', 'неподдерживаемое значение');
}

function applyOne (text: string, edit: Edit): string
{
    const sf = parse(text);
    const root = findRoot(sf);
    const where = edit.path.join('.');
    if (!root) throw new EditError('NOT_FOUND', 'в файле нет defineScreen({ … })');
    if (edit.path.length === 0) throw new EditError('NOT_FOUND', 'пустой путь');
    let node: ts.Node = root;
    for (let i = 0; i < edit.path.length; i++) {
        const key = edit.path[i];
        const last = i === edit.path.length - 1;
        const at = edit.path.slice(0, i + 1).join('.');
        node = unwrap(node);
        if (typeof key === 'number') {
            if (!ts.isArrayLiteralExpression(node)) throw new EditError('NOT_LITERAL', `${at}: не литерал-массив, правка невозможна`);
            const el = node.elements[key];
            if (!el) throw new EditError('NOT_FOUND', `${at}: элемента нет (файл изменился после загрузки страницы?)`);
            node = el;
            continue;
        }
        if (!ts.isObjectLiteralExpression(node)) throw new EditError('NOT_LITERAL', `${at}: не литерал-объект, правка невозможна`);
        const prop = node.properties.find(p => keyName(p) === key) as ts.PropertyAssignment | undefined;
        if (!prop) {
            if (!last) throw new EditError('NOT_FOUND', `${at}: свойства нет (файл изменился после загрузки страницы?)`);
            return addProperty(text, node, key, edit.value);
        }
        node = prop.initializer;
    }
    if (!isLiteralValue(node)) {
        throw new EditError('NOT_LITERAL', `${where}: значение — выражение или вызов, а не число/строка/массив; правка в редакторе невозможна, поправьте в файле`);
    }
    const lastKey = edit.path[edit.path.length - 1];
    const round2 = lastKey === 'scale';
    const quote = ts.isStringLiteral(node) ? text[node.getStart(sf)] : "'";
    return text.slice(0, node.getStart(sf)) + fmtValue(edit.value, quote, round2) + text.slice(node.getEnd());
}

function addProperty (text: string, obj: ts.ObjectLiteralExpression, key: string, value: EditValue): string
{
    const sf = obj.getSourceFile();
    const item = `${key}: ${fmtValue(value, "'", key === 'scale')}`;
    const props = obj.properties;
    if (props.length === 0) return `${text.slice(0, obj.getStart(sf) + 1)} ${item} ${text.slice(obj.getEnd() - 1)}`;
    const last = props[props.length - 1];
    const multiline = text.slice(obj.getStart(sf), obj.getEnd()).includes('\n');
    let insert: string;
    if (multiline) {
        const nl = text.includes('\r\n') ? '\r\n' : '\n';
        const lineStart = text.lastIndexOf('\n', last.getStart(sf)) + 1;
        const indent = /^[ \t]*/.exec(text.slice(lineStart))![0];
        insert = `,${nl}${indent}${item}`;
    } else insert = `, ${item}`;
    return text.slice(0, last.getEnd()) + insert + text.slice(last.getEnd());
}

/** Применяет правки к исходнику экрана, меняя только текст литералов. Бросает EditError; исходник не трогает. */
export function applyEdits (source: string, edits: Edit[]): string
{
    assertSyntax(source, 'исходный файл');
    let text = source;
    for (const e of edits) text = applyOne(text, e);
    assertSyntax(text, 'результат правки');
    return text;
}

/** Абсолютный путь файла экрана; только `.ts` внутри `src/scenes/`. */
export function resolveScreenFile (rel: string, root: string): string
{
    const base = resolve(root, 'src/scenes') + sep;
    const abs = resolve(root, rel);
    if (!abs.startsWith(base) || !abs.endsWith('.ts')) {
        throw new EditError('FORBIDDEN_PATH', `редактор пишет только в src/scenes/*.ts, а не в «${rel}»`);
    }
    return abs;
}
