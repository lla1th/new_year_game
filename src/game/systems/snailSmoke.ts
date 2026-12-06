const CUES: Readonly<Partial<Record<string, string>>> = {
    'chapel.brief.1': 'anim_smoke_cat',
    'chapel.brief.9': 'anim_smoke_key',
    'chapel.brief.11': 'anim_smoke_ring',
    'chapel.snail.riddle.1': 'anim_smoke_question',
    'chapel_cage_intro.1': 'anim_smoke_cage',
    'chapel.snail.riddle.4': 'anim_smoke_tree',
};

export function smokeForSnailLine(textKey: string): string | undefined {
    return CUES[textKey];
}
