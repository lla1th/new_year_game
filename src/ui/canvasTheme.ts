// The canvas renders its own text. Match the fonts and colors of the Vue UI in theme.css.
export const UI_FONT = '"Shantell Sans", "Trebuchet MS", sans-serif';

export const UI_CREAM = '#fff0cf';
export const UI_GOLD = '#f3cf89';
export const UI_INK = '#3e271d';
export const UI_PAPER = '#fcf0d7';

export const canvasLabel = { fontFamily: UI_FONT, color: UI_CREAM };
export const canvasButton = { ...canvasLabel, backgroundColor: '#642836', padding: { x: 24, y: 12 } };
