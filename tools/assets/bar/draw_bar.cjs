// Временная графика бара «Без пяти»: рисует SVG и сохраняет PNG в указанную папку.
// Запуск: node tools/assets/bar/draw_bar.cjs <папка>. Окончательные картинки — docs/fix/BAR_CHATGPT.md.
const { chromium } = require('playwright');
const out = process.argv[2];
const INK = '#2b1610';
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const g = (id, a, b, v = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const glow = (id, c, o) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

function planks(x, y, w, h, n, cols) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const px = x + (w / n) * i;
    s += `<rect x="${px}" y="${y}" width="${w / n + 1}" height="${h}" fill="${cols[i % cols.length]}"/><path d="M${px} ${y}v${h}" stroke="#1d0e0a" stroke-width="4" opacity=".7"/>`;
    for (let k = 0; k < 4; k++) { const gx = px + 12 + rnd() * (w / n - 24), gy = y + rnd() * h * .8; s += `<path d="M${gx} ${gy}q${rnd() * 12 - 6} 50 0 ${70 + rnd() * 80}" stroke="#1d0e0a" stroke-width="2" fill="none" opacity=".35"/>`; }
  }
  return s;
}
function bottle(x, base, c, t) {
  const h = 74 + t * 14, w = 26 + (t % 2) * 10;
  return `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M${x - w / 2} ${base}v${-h * .55}q0 -12 ${w / 2 - 6} -18v${-h * .25}h12v${h * .25}q${w / 2 - 6} 6 ${w / 2 - 6} 18v${h * .55}z" fill="${c}"/><rect x="${x - w / 2 + 3}" y="${base - h * .42}" width="${w - 6}" height="${h * .22}" fill="#e2c794" stroke-width="2"/></g><path d="M${x - w / 2 + 7} ${base - 8}v${-h * .42}" stroke="#fff" stroke-width="3" opacity=".35"/>`;
}
function lamp(x, y) {
  return `<path d="M${x} 0V${y}" stroke="#160b08" stroke-width="7"/><circle cx="${x}" cy="${y + 70}" r="300" fill="url(#lampglow)"/><path d="M${x - 62} ${y + 54}q8 -54 62 -58q54 4 62 58z" fill="#3f6b63" stroke="${INK}" stroke-width="6"/><ellipse cx="${x}" cy="${y + 56}" rx="40" ry="15" fill="#ffe3a0" stroke="${INK}" stroke-width="4"/>`;
}
const COL = ['#5f7f4a', '#7d3b4a', '#b5813a', '#46647d', '#8a5a2e', '#6d5a86'];
const shelf = y => `<rect x="640" y="${y}" width="640" height="16" fill="#8b5630" stroke="${INK}" stroke-width="4"/>` +
  Array.from({ length: 13 }, (_, i) => bottle(674 + i * 48, y - 1, COL[(i * 5 + y) % 6], (i * 7 + y) % 3)).join('');

const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080"><defs>
${glow('lampglow', '#ffc765', .42)}${glow('fire', '#ff8a2b', .6)}${g('floor', '#5a3524', '#2c1811')}${g('counter', '#8e4f2b', '#4c2718')}${g('top', '#c78649', '#8a5128')}${g('door', '#2f7a78', '#1a4a4d')}${g('night', '#14245c', '#3a4d95')}${g('stone', '#83776e', '#4c423d')}
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#0d0710" stop-opacity="0"/><stop offset="1" stop-color="#0d0710" stop-opacity=".7"/></radialGradient></defs>
${planks(0, 0, 1920, 560, 18, ['#583322', '#623a26', '#51301f'])}
<rect y="545" width="1920" height="255" fill="#3f2318"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${12 + i * 161}" y="580" width="138" height="190" rx="4" fill="#4b2b1d" stroke="#23110c" stroke-width="5"/>`).join('')}
<rect y="540" width="1920" height="22" fill="#7d4a2b" stroke="${INK}" stroke-width="4"/><rect y="0" width="1920" height="46" fill="#301a12" stroke="${INK}" stroke-width="5"/>
<path d="M0 800H1920V1080H0z" fill="url(#floor)"/>${[830, 872, 926, 995].map(y => `<path d="M0 ${y}H1920" stroke="#1d0e0a" stroke-width="4" opacity=".6"/>`).join('')}
${Array.from({ length: 30 }, (_, i) => { const r = i % 4, y0 = [830, 872, 926, 995][r], y1 = [872, 926, 995, 1080][r], x = 60 + rnd() * 1800; return `<path d="M${x} ${y0}L${x + (x - 960) * .04} ${y1}" stroke="#1d0e0a" stroke-width="4" opacity=".5"/>`; }).join('')}
<g stroke="${INK}" stroke-width="7"><path d="M84 836V400Q84 268 206 268T328 400V836z" fill="#7d4a2b"/><path d="M110 836V404Q110 296 206 296T302 404V836z" fill="url(#door)"/><circle cx="206" cy="440" r="50" fill="url(#night)"/><path d="M206 390v100M156 440h100" stroke-width="6"/><circle cx="278" cy="610" r="11" fill="#e0b04e"/></g><path d="M148 520v300M206 510v310M262 520v300" stroke="#123a3c" stroke-width="5" opacity=".7"/><path d="M70 836h272l22 30H50z" fill="#9b3f3a" stroke="${INK}" stroke-width="5"/>
<g transform="translate(445 300) rotate(-3)"><rect x="-78" y="-70" width="156" height="150" rx="8" fill="#d9bd88" stroke="${INK}" stroke-width="6"/><path d="M0 -48L38 14H18L46 52H-46L-18 14H-38z" fill="#4f7a46" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cy="4" r="62" fill="none" stroke="#b33a2c" stroke-width="12"/><path d="M-44 -40L44 48" stroke="#b33a2c" stroke-width="12"/></g>
<rect x="622" y="116" width="676" height="420" fill="#331b13" stroke="${INK}" stroke-width="8"/>${shelf(240)}${shelf(378)}${shelf(516)}
<g transform="translate(1410 220)"><circle r="78" fill="#a86a34" stroke="${INK}" stroke-width="7"/><circle r="60" fill="#f0dcae" stroke="${INK}" stroke-width="4"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0 -54v11" stroke="${INK}" stroke-width="5" transform="rotate(${i * 30})"/>`).join('')}<path d="M0 0L-23 -40" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M0 0L-3 -33" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><circle r="6" fill="${INK}"/></g>
<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M1590 0h150v330h-150z" fill="#6c5f58"/><path d="M1510 836V430q0 -110 155 -110t155 110V836z" fill="url(#stone)"/>${[[1530, 440, 90, 44], [1636, 390, 96, 42], [1722, 450, 82, 46], [1526, 740, 76, 60], [1734, 730, 72, 66], [1740, 560, 66, 54], [1526, 590, 60, 52]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#94877c" stroke-width="4"/>`).join('')}<path d="M1590 806V610q0 -76 75 -76t75 76V806z" fill="#1a0c0a"/><path d="M1488 836h354v34h-354z" fill="#5d514b"/></g>
<circle cx="1665" cy="730" r="230" fill="url(#fire)"/><path d="M1612 800q-14 -64 24 -100q2 34 18 40q0 -70 30 -96q-4 60 22 84q10 -16 6 -34q28 50 6 106z" fill="#f0752a"/><path d="M1636 800q-4 -40 18 -60q4 26 14 28q6 -26 18 -38q16 40 -2 70z" fill="#ffd45e"/>
<g stroke="${INK}" stroke-width="6"><path d="M540 632H1390V842H540z" fill="url(#counter)"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${562 + i * 138}" y="664" width="116" height="146" rx="6" fill="#70391f" stroke-width="5"/>`).join('')}<path d="M512 600H1418V636H512z" fill="url(#top)"/><path d="M540 842H1390" stroke-width="9"/></g><path d="M524 607H1404" stroke="#f2c07c" stroke-width="5" opacity=".7"/>
<g stroke="${INK}" stroke-width="4"><path d="M824 604v-44h38v44z" fill="#c9862f"/><path d="M862 568q20 0 20 14t-20 14" fill="none" stroke-width="6"/><path d="M774 604v-34h32v34z" fill="#b87428"/></g>
${lamp(560, 130)}${lamp(1210, 90)}<rect width="1920" height="1080" fill="url(#vig)"/></svg>`;

const badgerFace = (eyes, brows, mouth) => `
<g stroke="${INK}" stroke-width="7" stroke-linejoin="round">
<circle cx="112" cy="88" r="27" fill="#4b4a52"/><circle cx="288" cy="88" r="27" fill="#4b4a52"/><circle cx="112" cy="90" r="11" fill="#c79a90" stroke="none"/><circle cx="288" cy="90" r="11" fill="#c79a90" stroke="none"/>
<path d="M200 40Q306 40 312 138Q310 196 262 214Q240 262 200 262T138 214Q90 196 88 138Q94 40 200 40z" fill="#ece5d8"/>
<path d="M130 60Q166 44 174 92Q178 150 152 206Q104 190 102 138Q104 84 130 60zM270 60Q234 44 226 92Q222 150 248 206Q296 190 298 138Q296 84 270 60z" fill="#38363e" stroke="none"/></g>
${eyes}${brows}<path d="M128 164q20 12 42 2M230 166q22 10 42 -2" stroke="#8d8794" stroke-width="4" fill="none"/>
<ellipse cx="200" cy="196" rx="25" ry="18" fill="#2b2226"/><path d="M190 189q8 -6 16 -2" stroke="#fff" stroke-width="4" opacity=".6" fill="none"/>
${mouth}
<path d="M142 214l-34 10M146 226l-28 20M258 214l34 10M254 226l28 20" stroke="#b9b1a4" stroke-width="4"/>`;
const EYES = `<g stroke="${INK}" stroke-width="5"><ellipse cx="150" cy="142" rx="21" ry="17" fill="#fff6dc"/><ellipse cx="250" cy="142" rx="21" ry="17" fill="#fff6dc"/><path d="M127 138q23 -16 46 2zM227 140q23 -18 46 -2z" fill="#55525c"/></g>
<circle cx="154" cy="146" r="7" fill="${INK}"/><circle cx="246" cy="146" r="7" fill="${INK}"/>
`;
const BROWS = `<path d="M118 112L178 130M282 112L222 130" stroke="#d9d2c4" stroke-width="15" stroke-linecap="round"/>
`;
const MOUTH = `<path d="M200 214v10M166 240q34 -24 68 0" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
const badgerHead = badgerFace(EYES, BROWS, MOUTH);
const line = (d, w = 6) => `<path d="${d}" stroke="${INK}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
const wide = `<g stroke="${INK}" stroke-width="5"><circle cx="150" cy="142" r="24" fill="#fff6dc"/><circle cx="250" cy="142" r="24" fill="#fff6dc"/></g><circle cx="150" cy="146" r="10" fill="${INK}"/><circle cx="250" cy="146" r="10" fill="${INK}"/>`;
const side = `<g stroke="${INK}" stroke-width="5"><ellipse cx="150" cy="142" rx="21" ry="17" fill="#fff6dc"/><ellipse cx="250" cy="142" rx="21" ry="17" fill="#fff6dc"/></g><circle cx="162" cy="140" r="8" fill="${INK}"/><circle cx="262" cy="140" r="8" fill="${INK}"/>`;
const shut = `<path d="M130 144q20 14 40 0M230 144q20 14 40 0" stroke="#fff6dc" stroke-width="7" fill="none" stroke-linecap="round"/>`;
const soft = '<path d="M122 112Q148 96 176 112M224 112Q252 96 278 112" stroke="#d9d2c4" stroke-width="15" stroke-linecap="round" fill="none"/>';
const steam = '<path d="M92 176q-22 -14 -8 -32q14 -18 -4 -34M320 176q22 -14 8 -32q-14 -18 4 -34" stroke="#f3e3bd" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>';
const FACES = {
  polish: badgerFace(side, BROWS, MOUTH),
  sniff: badgerFace(EYES, BROWS, line('M200 214v8M176 230q24 -8 48 0')) + steam,
  yawn: badgerFace(shut, soft, `<ellipse cx="200" cy="238" rx="26" ry="24" fill="#6b2430" stroke="${INK}" stroke-width="6"/><path d="M182 248q18 -14 36 0q-18 16 -36 0z" fill="#d9727c"/>`),
  watch: badgerFace(wide, BROWS, MOUTH),
  asleep: badgerFace(shut, soft, line('M200 214v8M184 232q16 8 32 0')) + '<circle cx="232" cy="206" r="15" fill="#bfe0ea" opacity=".75" stroke="#2b1610" stroke-width="3"/>',
  won: badgerFace(shut, soft, line('M200 214v8M164 226q36 28 72 0')) + '<ellipse cx="116" cy="186" rx="17" ry="10" fill="#ee7f63" opacity=".6"/><ellipse cx="284" cy="186" rx="17" ry="10" fill="#ee7f63" opacity=".6"/>',
};
const badgerFig = face => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="440"><defs>${g('vest', '#75405f', '#4a2540')}${g('fur', '#85828c', '#5b5963')}</defs>
<g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M50 440Q44 262 136 226H264Q356 262 350 440z" fill="url(#fur)"/><path d="M112 440Q96 300 146 236L200 330L254 236Q304 300 288 440z" fill="url(#vest)"/><path d="M146 236L200 330L254 236z" fill="#e8dcc2"/></g>
${[356, 392, 426].map(y => `<circle cx="200" cy="${y}" r="8" fill="#e0b04e" stroke="${INK}" stroke-width="4"/>`).join('')}<path d="M124 330q20 12 8 34t10 40M276 330q-20 12 -8 34t-10 40" stroke="#9c6485" stroke-width="5" fill="none"/>
${face}
<g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M56 330Q40 420 128 414L142 380Q104 380 110 320z" fill="#77747e"/><path d="M344 330Q360 420 272 414L252 380Q296 380 290 320z" fill="#77747e"/><path d="M150 344h72v78h-72z" fill="#c58c3a"/><path d="M150 360q-28 0 -28 22t28 22" fill="none" stroke-width="10"/><path d="M216 396q24 -30 54 -14l-6 46h-52z" fill="#f0e8d6"/><ellipse cx="148" cy="396" rx="24" ry="20" fill="#4b4a52"/><ellipse cx="256" cy="396" rx="26" ry="20" fill="#4b4a52"/></g></svg>`;

const badger = badgerFig(badgerHead);
// Отвернулся: затылок, жилетка со спины, лапа тянется к полке.
const badgerBack = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="440"><defs>${g('vest', '#75405f', '#4a2540')}${g('fur', '#85828c', '#5b5963')}</defs><g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M296 270Q370 220 346 120l-36 6Q318 206 256 236z" fill="#77747e"/><circle cx="328" cy="112" r="24" fill="#4b4a52"/><path d="M50 440Q44 262 136 226H264Q356 262 350 440z" fill="url(#fur)"/><path d="M96 440Q88 292 140 232H260Q312 292 304 440z" fill="url(#vest)"/><path d="M200 236v204" stroke="#9c6485" stroke-width="5"/><circle cx="112" cy="88" r="27" fill="#4b4a52"/><circle cx="288" cy="88" r="27" fill="#4b4a52"/><path d="M200 40Q306 40 312 138Q310 206 262 232Q200 262 138 232Q90 206 88 138Q94 40 200 40z" fill="#77747e"/><path d="M178 44Q200 120 186 246h28Q200 120 222 44z" fill="#ece5d8" stroke="none"/></g></svg>`;

const salHead = `
<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M60 118Q52 60 120 52Q150 44 180 52Q248 60 240 118Q232 164 150 166T60 118z" fill="url(#sal)"/><ellipse cx="96" cy="66" rx="25" ry="27" fill="#ffd95c"/><ellipse cx="204" cy="66" rx="25" ry="27" fill="#ffd95c"/></g>
<ellipse cx="100" cy="68" rx="7" ry="17" fill="${INK}"/><ellipse cx="200" cy="68" rx="7" ry="17" fill="${INK}"/>
<path d="M82 118Q150 168 218 118" fill="#5a1520" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M82 118Q150 134 218 118" fill="none" stroke="${INK}" stroke-width="5"/><path d="M136 142q14 -12 30 0l12 30q-10 14 -20 2z" fill="#ff9a5a" stroke="${INK}" stroke-width="4"/>
<circle cx="140" cy="100" r="3" fill="${INK}"/><circle cx="160" cy="100" r="3" fill="${INK}"/>${[[150, 66, 10], [72, 104, 8], [228, 104, 8], [128, 82, 5], [176, 84, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4c23c"/>`).join('')}`;
const sal = `<svg xmlns="http://www.w3.org/2000/svg" width="330" height="300"><defs>${g('sal', '#a83546', '#6b1a2c')}</defs>
<path d="M190 262Q318 288 312 206Q306 150 262 168Q240 186 268 200" fill="none" stroke="${INK}" stroke-width="38" stroke-linecap="round"/><path d="M190 262Q318 288 312 206Q306 150 262 168Q240 186 268 200" fill="none" stroke="#8d2838" stroke-width="26" stroke-linecap="round"/>
<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M92 294Q72 180 118 146H182Q228 190 212 294z" fill="url(#sal)"/><path d="M118 292Q108 200 150 168Q190 200 182 292z" fill="#f0a868"/><path d="M80 294q-6 -30 30 -30t32 30zM166 294q-2 -30 32 -30t30 30z" fill="#8d2838"/></g>
${[[98, 214, 9], [104, 246, 6], [205, 216, 9], [204, 246, 6], [296, 224, 7], [280, 262, 7], [240, 268, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4c23c"/>`).join('')}${salHead}
<g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M112 206Q64 210 58 176l18 -6q8 14 42 12z" fill="#8d2838"/><path d="M186 206Q236 214 244 186l-16 -10q-10 12 -42 8z" fill="#8d2838"/><path d="M28 190L36 138L84 146l-8 18l10 14l-12 16z" fill="#d9bd88"/></g></svg>`;

const nutFace = `
<g stroke="${INK}" stroke-width="5"><ellipse cx="116" cy="186" rx="22" ry="24" fill="#fff6dc"/><ellipse cx="184" cy="186" rx="22" ry="24" fill="#fff6dc"/></g><circle cx="120" cy="190" r="8" fill="${INK}"/><circle cx="180" cy="190" r="8" fill="${INK}"/><path d="M92 178q24 -20 48 0M160 178q24 -20 48 0" stroke="${INK}" stroke-width="6" fill="#d8a23c"/>
<circle cx="116" cy="188" r="29" fill="none" stroke="#7b4a86" stroke-width="5"/><circle cx="184" cy="188" r="29" fill="none" stroke="#7b4a86" stroke-width="5"/><path d="M145 188h10" stroke="#7b4a86" stroke-width="5"/>
<ellipse cx="86" cy="226" rx="15" ry="9" fill="#ee7f63" opacity=".6"/><ellipse cx="214" cy="226" rx="15" ry="9" fill="#ee7f63" opacity=".6"/><path d="M146 212q6 8 12 0M118 238q32 22 64 -4" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const nutBody = `<path d="M150 24v-14" stroke="#b9b3c6" stroke-width="6"/><circle cx="150" cy="22" r="13" fill="none" stroke="#b9b3c6" stroke-width="6"/>
<path d="M150 50Q256 58 254 182Q250 306 150 318Q50 306 46 182Q44 58 150 50z" fill="url(#gold)" stroke="${INK}" stroke-width="7"/>
<path d="M150 54Q136 180 150 314" stroke="#a36a18" stroke-width="5" fill="none"/>${['M70 260l30 -18l-6 34l32 -10', 'M232 250l-30 -8l12 32l-34 -4', 'M78 154l-16 22M226 142l12 28', 'M96 292l22 -20M204 292l-20 -22'].map(d => `<path d="${d}" stroke="#a36a18" stroke-width="4" fill="none"/>`).join('')}<path d="M72 246l22 -30M212 278l24 -34M66 200l6 -20" stroke="#fff3b8" stroke-width="7" stroke-linecap="round"/>
<path d="M44 162Q56 40 150 40T256 162Q222 112 150 110T44 162z" fill="#6d9a94" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>${[[92, 98], [130, 74], [174, 74], [212, 100], [152, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#f3e3bd"/>`).join('')}`;
const nut = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="520"><defs>${g('gold', '#ffd873', '#c4872a')}</defs>
<g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="M96 340L66 512M204 340L234 512M84 440H216" stroke-width="20"/><path d="M96 340L66 512M204 340L234 512M84 440H216" stroke="#7d4a2b" stroke-width="9"/><path d="M112 306L96 392M190 306L204 392" stroke-width="14"/><path d="M112 306L96 392M190 306L204 392" stroke="#d8a23c" stroke-width="5"/><path d="M62 398q34 -26 54 -2v14H62zM188 396q30 -14 52 4v12h-52z" fill="#7b4a86"/><ellipse cx="150" cy="328" rx="84" ry="20" fill="#9b3f3a"/></g>
${nutBody}${nutFace}
<path d="M58 226Q20 262 70 280M244 226Q300 250 282 206" stroke="${INK}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M58 226Q20 262 70 280M244 226Q300 250 282 206" stroke="#d8a23c" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M262 158h44l-8 48h-28z" fill="#c9862f" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/></svg>`;

const portrait = (defs, art, tf, back) => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><defs>${defs}<radialGradient id="pb"><stop offset="0" stop-color="${back}"/><stop offset="1" stop-color="#2a1a26"/></radialGradient></defs><rect width="256" height="256" fill="url(#pb)"/><g transform="${tf}">${art}</g></svg>`;
const coaster = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="110"><g transform="translate(80 55)"><ellipse rx="72" ry="44" cy="5" fill="${INK}"/><ellipse rx="70" ry="42" fill="#d9bd88" stroke="${INK}" stroke-width="5"/><ellipse rx="54" ry="31" fill="none" stroke="#b33a2c" stroke-width="5"/><path d="M0 -24L16 4H8L20 18H-20L-8 4H-16z" fill="#4f7a46"/><path d="M-30 -18L30 20" stroke="#b33a2c" stroke-width="7"/></g></svg>`;

(async () => {
  const art = {
    bg_bar_t23: bg, hmurych_idle: badger, shkoda_idle: sal, folga_idle: nut, prop_bar_coaster: coaster,
    duel_mug: `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M104 56q36 0 36 28t-36 28" fill="none" stroke-width="12"/><path d="M18 34h90l-8 108H26z" fill="#c58c3a"/><path d="M22 66h82M25 112h76" stroke="#7a4a20" stroke-width="9"/><ellipse cx="63" cy="34" rx="45" ry="14" fill="#7f9a52"/></g><path d="M44 16q-8 -8 0 -14M66 14q8 -6 0 -12" stroke="#f3e3bd" stroke-width="4" fill="none" opacity=".8"/></svg>`,
    ...Object.fromEntries(Object.entries(FACES).map(([k, f]) => ['duel_' + k, badgerFig(f)])), duel_away: badgerBack,
    portrait_hmurych: portrait('', `<path d="M50 330Q60 232 136 226H264Q340 232 350 330z" fill="#75405f" stroke="${INK}" stroke-width="7"/>${badgerHead}`, 'translate(-22 -8) scale(.75)', '#8a6a4a'),
    portrait_shkoda: portrait(g('sal', '#a83546', '#6b1a2c'), salHead, 'translate(-16 22) scale(.96)', '#d98a4a'),
    portrait_folga: portrait(g('gold', '#ffd873', '#c4872a'), nutBody + nutFace, 'translate(4 0) scale(.83)', '#6b5a86'),
  };
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const [name, svg] of Object.entries(art)) {
    await p.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
    await p.locator('svg').screenshot({ path: `${out}/${name}.png`, omitBackground: true });
  }
  await b.close();
})();
