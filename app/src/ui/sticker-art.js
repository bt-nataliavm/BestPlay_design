/* The Sticker look's pictures, all drawn here in code: flat shapes with one ink outline (navy/600), a white die-cut edge and a hard little
   shadow, as stickers. No picture files, no gradients, no filters: each is a small SVG, made once when it is first shown and handed to an
   <img>, so the phone paints it once and then only moves it. Every colour is the shared palette, read from palette.css (c.navy600 is
   navy/600), so a colour changed there changes here too.

     <${Pic} n="coin" w=${120} />            a picture as a sticker, w Figma pixels wide with its edge
     <${Pic} n="coin" w=${56} look="flat" /> without the white edge and the shadow: small, in a row or a chip
     <${Parts} of=${["crate", "crateLid"]} w=${240} />   parts as one sticker, each still able to move
     src("coin", "flat")                     its address, for a picture that flies (ui/fly.js)

   A picture that moves in parts is several (the crate and its lid, the fox: his tail, arm, ears, eyes, hat): drawn on the same
   canvas, so laid one over the other they fit. */
import { html } from "../../vendor/htm-preact.js";

const OUT = 5, DIE = 9, PAD = 16;   // the ink's width, the white edge's, and the room round the drawing for both

let palette = null;
function colours() {
  if (palette) return palette;
  const css = getComputedStyle(document.documentElement), get = (n) => css.getPropertyValue("--p-" + n).trim();
  palette = {};
  for (const n of ["white", "purple-800", "green-500", "navy-600", "blue-150", "blue-350", "blue-550", "cyan-450", "teal-600", "teal-700", "green-150", "green-200", "green-450", "green-600", "yellow-50", "yellow-100", "yellow-200", "amber-200", "amber-400", "amber-600", "orange-450", "red-300", "red-500", "pink-500", "purple-500", "purple-600"]) palette[n.replace("-", "")] = get(n);
  return palette;
}

/* ---------- pieces used in more than one picture ---------- */
const dollar = (x, y, s, col, w) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${col}" stroke-width="${w}"><path d="M15-13C10-22-15-23-15-9-15 5 16-3 16 11 16 25-11 24-16 13"/><path d="M0-31V33"/></g>`;
const billArt = (c, x = 0, y = 0, r = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-104" y="-56" width="208" height="112" rx="16" fill="${c.green600}"/>
  <rect x="-86" y="-38" width="172" height="76" rx="8" fill="${c.green450}" stroke="none"/><circle r="30" fill="${c.white}" stroke="none"/>${dollar(0, 0, .72, c.green600, 9)}
  <circle cx="-66" r="8" fill="${c.green600}" stroke="none"/><circle cx="66" r="8" fill="${c.green600}" stroke="none"/></g>`;
const coinArt = (c, x = 100, y = 100, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="88" fill="${c.yellow200}"/>
  <path d="M30-79A84 84 0 0 1 30 79 96 96 0 0 0 30-79z" fill="${c.amber200}" stroke="none"/><circle r="60" fill="${c.yellow100}" stroke="${c.amber200}"/>
  <path d="M26-24A36 36 0 1 0 26 24" fill="none" stroke="${c.amber400}" stroke-width="19"/><path d="M-68-24A72 72 0 0 1-42-58" fill="none" stroke="${c.white}" stroke-width="10"/></g>`;
const gemArt = (c, x = 100, y = 85, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-48-69H48L88-31V31L48 69H-48L-88 31V-31z" fill="${c.green450}"/>
  <g stroke="none"><path d="M-46-65H46L32-34H-32z" fill="${c.green150}"/><path d="M-46-65L-32-34-54-14-84-30z" fill="${c.green200}"/><path d="M46-65L32-34 54-14 84-30z" fill="${c.green450}"/>
  <path d="M84-30V30L54 14V-14z" fill="${c.green450}"/><path d="M84 30L46 65 32 34 54 14z" fill="${c.green600}"/><path d="M46 65H-46L-32 34H32z" fill="${c.green450}"/><path d="M-46 65L-84 30-54 14-32 34z" fill="${c.green200}"/>
  <path d="M-32-34H32L54-14V14L32 34H-32L-54 14V-14z" fill="${c.green200}"/><path d="M-32-34H8L-30 34H-32L-54 14V-14z" fill="${c.white}" opacity=".42"/></g></g>`;
const clover = (c, x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${col}" stroke="none"><circle cx="0" cy="-16" r="14"/><circle cx="-15" cy="6" r="14"/><circle cx="15" cy="6" r="14"/><path d="M-3 0h6l5 34h-9z"/></g>`;
const pips = (xs, r, col) => xs.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="none"/>`).join("");
const cubes = (c, cols) => cols.map((col, i) => `<rect x="${4 + i * 54}" y="4" width="50" height="50" rx="12" fill="${col}" stroke-width="4"/><path d="M${17 + i * 54} 17h14" stroke="${c.white}" stroke-width="5"/>`).join("");
const tube = (c, fills) => `<path d="M12 12V118A20 20 0 0 0 52 118V12z" fill="${c.white}"/><g stroke="none">${fills.map((col, i) => i ? `<path d="M15 ${134 - (i + 1) * 32}h34v32h-34z" fill="${col}"/>` : `<path d="M15 102h34v16A17 17 0 0 1 15 118z" fill="${col}"/>`).join("")}</g><path d="M12 12V118A20 20 0 0 0 52 118V12" fill="none"/><path d="M6 12h52" stroke-width="8"/>`;
const tileBg = (col) => `<rect x="6" y="6" width="188" height="188" rx="46" fill="${col}"/>`;

/* the fox, after the app's own (assets/trove/fox-sack.webp): white eyes with warm brown irises, strong brows, big dark-tipped ears, a crooked
   hat, a hug round the sack. His face is drawn on a 240 x 210 head, each thing that moves on its own */
const foxEar = (c) => `<path d="M42 100L24 22Q22 3 40 9L106 56z" fill="${c.amber400}"/><path d="M27 26Q24 8 39 13L64 30 34 52z" fill="${c.navy600}" stroke="none"/><path d="M56 82L45 46 82 62z" fill="${c.white}" stroke="none"/>`;
const foxEarR = (c) => `<g transform="matrix(-1 0 0 1 240 0)">${foxEar(c)}</g>`;
const foxFace = (c) => `<path d="M120 40C166 40 200 68 207 106 210 122 219 131 231 139 220 150 209 156 197 168 177 191 150 203 120 203 90 203 63 191 43 168 31 156 20 150 9 139 21 131 30 122 33 106 40 68 74 40 120 40z" fill="${c.amber400}"/>
  <path d="M13 140C38 132 62 134 80 144 98 152 111 140 120 122 129 140 142 152 160 144 178 134 202 132 227 140 217 148 207 154 195 166 176 188 149 199.500 120 199.500 91 199.500 64 188 45 166 33 154 23 148 13 140z" fill="${c.white}" stroke="none"/>
  <path d="M106 147Q120 139 134 147 135 158 120 164 105 158 106 147z" fill="${c.navy600}" stroke-width="4"/><path d="M111 149Q116 146 121 147" fill="none" stroke="${c.white}" stroke-width="4"/>`;
const foxWhites = (c) => `<g fill="${c.white}" stroke="none"><ellipse cx="83" cy="117" rx="18" ry="21"/><ellipse cx="157" cy="117" rx="18" ry="21"/></g>`;
const foxIris = (c) => `<g stroke="none">${[86, 154].map((x) => `<ellipse cx="${x}" cy="117" rx="15" ry="19" fill="${c.amber600}"/><ellipse cx="${x}" cy="116" rx="11" ry="15" fill="${c.navy600}"/><circle cx="${x + 5}" cy="109" r="6" fill="${c.white}"/><circle cx="${x - 5}" cy="125" r="3" fill="${c.white}"/>`).join("")}</g>`;
const foxLids = () => `<path d="M63 114C65 98 74 93 84 93 95 93 102 101 103 113M177 114C175 98 166 93 156 93 145 93 138 101 137 113" fill="none" stroke-width="6.500"/>`;
const foxShut = () => `<path d="M64 117Q83 133 102 117M138 117Q157 133 176 117" fill="none" stroke-width="6.500"/>`;
const foxHappy = () => `<path d="M64 121Q83 97 102 121M138 121Q157 97 176 121" fill="none" stroke-width="7"/>`;
const foxBrows = () => `<path d="M64 87Q78 74 95 81M176 87Q162 74 145 81" fill="none" stroke-width="8"/>`;
const foxSmile = () => `<path d="M120 164V168M92 165Q102 182 120 170 138 182 148 165" fill="none" stroke-width="5.500"/>`;
const foxLaugh = (c) => `<path d="M90 166Q105 172 120 168 135 172 150 166 150 196 120 196 90 196 90 166z" fill="${c.navy600}" stroke-width="5"/><path d="M103 188Q120 176 137 188 131 194 120 194 109 194 103 188z" fill="${c.red500}" stroke="none"/>`;
const foxTuft = (c) => `<path d="M98 48Q100 26 116 30 122 12 138 20 134 32 142 48z" fill="${c.amber400}"/>`;
const foxHat = (c) => `<g transform="rotate(-8 114 50) translate(0 -9)"><path d="M72 48L78-14Q112-27 148-16L156 48z" fill="${c.green450}"/><path d="M73 32L75 12Q114 23 152 10L155 32Q114 45 73 32z" fill="${c.navy600}" stroke="none"/>
  <rect x="99" y="11" width="30" height="30" rx="6" fill="${c.yellow200}"/><rect x="108" y="20" width="12" height="12" rx="2" fill="${c.navy600}" stroke="none"/><path d="M50 46Q114 72 178 44 189 58 174 65 114 88 57 67 42 60 50 46z" fill="${c.green450}"/></g>`;
/* the whole fox with his sack stands on one 490 x 430 canvas, so his parts fit laid one over the other (screens/sticker-ui.js, Fox) */
const onFox = (draw, bare = false) => [490, 430, (c) => `<g transform="translate(-50 0)">${draw(c)}</g>`, bare], onHead = (draw, bare) => onFox((c) => `<g transform="translate(214 34)">${draw(c)}</g>`, bare);

/* ---------- the pictures: [width, height, draw(colours)] ---------- */
const ART = {
  coin: [200, 200, (c) => coinArt(c)],
  bill: [220, 130, (c) => billArt(c, 110, 65)],
  gem: [200, 170, (c) => gemArt(c)],
  coins: [280, 220, (c) => coinArt(c, 84, 138, .74) + coinArt(c, 196, 142, .74) + coinArt(c, 142, 82, .8)],
  cash: [300, 230, (c) => billArt(c, 146, 82, -16, .92) + billArt(c, 160, 122, 6, .96) + billArt(c, 142, 160, -5, 1)],
  gems: [300, 200, (c) => gemArt(c, 82, 128, .78) + gemArt(c, 222, 132, .74) + gemArt(c, 150, 78, .86)],

  target: [220, 220, (c) => `<path d="M52 176L34 212M150 176L168 212" stroke-width="14"/><circle cx="101" cy="112" r="92" fill="${c.red500}"/><g stroke="none"><circle cx="101" cy="112" r="68" fill="${c.white}"/><circle cx="101" cy="112" r="45" fill="${c.red500}"/><circle cx="101" cy="112" r="21" fill="${c.white}"/></g>
    <path d="M101 112L178 38" stroke-width="13"/><path d="M160 32L190 6 192 30 214 34 186 62 162 56z" fill="${c.yellow200}"/>`],
  flame: [160, 200, (c) => `<path d="M82 8C92 44 146 66 146 126 146 168 116 192 80 192 42 192 14 166 14 126 14 98 32 82 40 60 52 70 56 80 58 90 76 72 84 42 82 8z" fill="${c.orange450}"/><path d="M82 92C88 112 114 122 114 150 114 172 98 184 80 184 60 184 46 170 46 150 46 134 56 126 60 112 68 118 70 122 72 128 80 118 84 106 82 92z" fill="${c.yellow200}" stroke="none"/>`],
  list: [220, 240, (c) => `<rect x="18" y="26" width="164" height="206" rx="24" fill="${c.purple600}"/><rect x="36" y="48" width="128" height="166" rx="10" fill="${c.white}"/>
    <g stroke="none">${[84, 126, 168].map((y, i) => `<circle cx="62" cy="${y}" r="13" fill="${i < 2 ? c.green500 : c.blue150}"/><rect x="86" y="${y - 6}" width="${[60, 48, 56][i]}" height="12" rx="6" fill="${c.blue150}"/>`).join("")}</g>
    <path d="M56 84l5 5 8-9M56 126l5 5 8-9" fill="none" stroke="${c.white}" stroke-width="5"/><path d="M66 44V34Q66 24 76 24H82Q84 8 100 8 116 8 118 24H124Q134 24 134 34V44Q134 54 124 54H76Q66 54 66 44z" fill="${c.yellow200}"/>
    <g transform="translate(166 160) rotate(28)"><path d="M-15-86H15V44L0 74-15 44z" fill="${c.orange450}"/><path d="M-15 44H15L0 74z" fill="${c.yellow50}"/><path d="M-15-86H15V-64H-15z" fill="${c.red300}"/></g>`],
  // the safe: the box with what is in it, and its door on the left hinge
  safeBox: [260, 240, (c) => billArt(c, 84, 46, -22, .62) + billArt(c, 176, 44, 18, .62) + `<path d="M52 214v18M208 214v18" stroke-width="14"/><rect x="18" y="52" width="224" height="168" rx="30" fill="${c.green500}"/><rect x="42" y="74" width="176" height="124" rx="16" fill="${c.teal700}"/>` + [176, 164, 152].map((y) => billArt(c, 130, y, 0, .58)).join("")],
  safeDoor: [260, 240, (c) => `<rect x="42" y="74" width="176" height="124" rx="16" fill="${c.green450}"/><path d="M45 100V90Q45 77 58 77H202Q215 77 215 90V100z" fill="${c.green150}" stroke="none"/><circle cx="118" cy="138" r="36" fill="${c.white}"/><circle cx="118" cy="138" r="13" fill="${c.yellow200}"/>
    <path d="M118 112v-6M118 170v-6M92 138h-6M150 138h-6"/><path d="M184 118v40" stroke-width="11"/>`],

  bell: [200, 220, (c) => `<circle cx="100" cy="188" r="20" fill="${c.orange450}"/><path d="M100 24C142 24 160 56 160 94 160 134 172 144 182 158 188 168 182 178 170 178H30C18 178 12 168 18 158 28 144 40 134 40 94 40 56 58 24 100 24z" fill="${c.yellow200}"/>
    <path d="M128 34C150 48 157 70 157 94 157 134 168 146 177 160 180 168 176 174 168 174H132C146 150 144 74 128 34z" fill="${c.amber200}" stroke="none"/><path d="M66 74Q72 52 88 46" fill="none" stroke="${c.white}" stroke-width="10"/><circle cx="100" cy="20" r="13" fill="${c.amber200}"/>`],
  gift: [260, 250, (c) => `<path d="M34 106H226V222Q226 242 206 242H54Q34 242 34 222z" fill="${c.red500}"/><path d="M186 109H223V222Q223 239 206 239H186z" fill="${c.navy600}" opacity=".22" stroke="none"/><path d="M106 106h48v136h-48z" fill="${c.yellow200}"/>`],
  giftLid: [260, 250, (c) => `<path d="M128 62C96 66 62 58 62 36 62 14 96 8 128 60z" fill="${c.yellow200}"/><path d="M132 62C164 66 198 58 198 36 198 14 164 8 132 60z" fill="${c.yellow200}"/><path d="M118 52Q100 28 82 34M142 52Q160 28 178 34" fill="none"/>
    <rect x="18" y="62" width="224" height="52" rx="16" fill="${c.pink500}"/><path d="M102 62h56v52h-56z" fill="${c.yellow200}"/><rect x="116" y="46" width="28" height="24" rx="10" fill="${c.amber200}"/>`],
  crate: [280, 240, (c) => `<rect x="22" y="78" width="236" height="152" rx="18" fill="${c.amber400}"/><g stroke="none"><path d="M26 128h228v8H26zM26 178h228v8H26z" fill="${c.amber600}"/></g>
    <rect x="22" y="78" width="40" height="152" rx="14" fill="${c.amber200}"/><rect x="218" y="78" width="40" height="152" rx="14" fill="${c.amber200}"/>${pips([[42, 100], [42, 208], [238, 100], [238, 208]], 6, c.navy600)}
    <circle cx="140" cy="154" r="48" fill="${c.purple600}"/><path d="M122 140C122 118 158 118 158 140 158 154 140 154 140 168" fill="none" stroke="${c.white}" stroke-width="14"/><circle cx="140" cy="186" r="8" fill="${c.white}" stroke="none"/>`],
  crateLid: [280, 240, (c) => `<rect x="10" y="40" width="260" height="46" rx="16" fill="${c.amber200}"/><path d="M58 43h12v40H58zM210 43h12v40h-12z" fill="${c.amber600}" stroke="none"/>${pips([[34, 63], [246, 63]], 6, c.navy600)}`],
  cratePile: [280, 240, (c) => gemArt(c, 88, 84, .56) + gemArt(c, 192, 84, .56) + gemArt(c, 140, 66, .66)],
  sack: [280, 270, (c) => billArt(c, 86, 58, -30, .6) + billArt(c, 196, 56, 26, .6) + billArt(c, 140, 40, -4, .6) + `<path d="M84 78C42 112 14 158 20 206 24 244 58 260 140 260 222 260 256 244 260 206 266 158 238 112 196 78z" fill="${c.purple600}"/>
    <path d="M196 80C236 112 262 158 257 206 253 242 222 256 172 257 214 214 214 130 196 80z" fill="${c.purple800}" stroke="none"/><path d="M74 64Q140 92 206 64 218 78 206 92 140 116 74 92 62 78 74 64z" fill="${c.yellow200}"/><circle cx="136" cy="180" r="42" fill="${c.white}"/>${clover(c, 136, 176, 1.05, c.green500)}`],
  plane: [220, 200, (c) => `<path d="M12 96L208 14 150 182 98 128z" fill="${c.white}"/><path d="M98 128L208 14 92 110 88 170z" fill="${c.blue350}"/><path d="M88 170L112 142" /><path d="M98 128L208 14 150 182z" fill="${c.blue150}" />`],
  lock: [180, 200, (c) => `<path d="M50 92V66C50 34 68 16 90 16 112 16 130 34 130 66V92" fill="none" stroke-width="20"/><path d="M50 92V66C50 34 68 16 90 16 112 16 130 34 130 66V92" fill="none" stroke="${c.blue150}" stroke-width="7"/><rect x="24" y="86" width="132" height="104" rx="26" fill="${c.yellow200}"/><circle cx="90" cy="130" r="13" fill="${c.navy600}" stroke="none"/><path d="M90 134v24" stroke-width="10"/>`],

  // the games: our own icons for the games on the Home and the event
  domino: [200, 200, (c) => tileBg(c.red500) + `<g transform="translate(78 104) rotate(-14)"><rect x="-32" y="-62" width="64" height="124" rx="14" fill="${c.white}"/><path d="M-22 0H22" stroke-width="5"/>${pips([[-13, -44], [13, -18], [0, -31], [-13, 18], [13, 44], [-13, 44], [13, 18]], 6.5, c.navy600)}</g>
    <g transform="translate(134 110) rotate(16)"><rect x="-32" y="-62" width="64" height="124" rx="14" fill="${c.yellow200}"/><path d="M-22 0H22" stroke-width="5"/>${pips([[-13, -31], [13, -31], [0, 31], [-13, 47], [13, 15]], 6.5, c.navy600)}</g>`],
  dice: [200, 200, (c) => tileBg(c.amber400) + `<g transform="translate(76 84) rotate(-12)"><rect x="-42" y="-42" width="84" height="84" rx="22" fill="${c.white}"/>${pips([[-19, -19], [19, 19], [0, 0], [-19, 19], [19, -19]], 8, c.navy600)}</g>
    <g transform="translate(130 130) rotate(14)"><rect x="-40" y="-40" width="80" height="80" rx="21" fill="${c.yellow200}"/>${pips([[-17, -17], [17, 17], [0, 0]], 8, c.navy600)}</g>`],
  blocks: [200, 200, (c) => tileBg(c.blue550) + [[40, 40, c.red500], [80, 40, c.yellow200], [120, 40, c.yellow200], [40, 80, c.green450], [80, 80, c.green450], [120, 80, c.yellow200], [40, 120, c.green450], [80, 120, c.purple500], [120, 120, c.purple500]]
    .map(([x, y, col]) => `<rect x="${x}" y="${y}" width="40" height="40" rx="9" fill="${col}" stroke-width="6"/><path d="M${x + 11} ${y + 12}h12" stroke="${c.white}" stroke-width="5"/>`).join("")],
  tubes: [200, 200, (c) => tileBg(c.purple600) + [[48, [c.red500, c.yellow200]], [100, [c.green450, c.cyan450, c.red500]], [152, [c.yellow200]]].map(([x, w], k) => {
    const h = 26, y0 = 156;
    return `<path d="M${x - 17} 44V${y0 - 8}A17 17 0 0 0 ${x + 17} ${y0 - 8}V44z" fill="${c.white}"/><g stroke="none">${w.map((col, i) => i ? `<path d="M${x - 13} ${y0 - 4 - (i + 1) * h}h26v${h}h-26z" fill="${col}"/>` : `<path d="M${x - 13} ${y0 - 4 - h}h26v${h - 5}A13 13 0 0 1 ${x - 13} ${y0 - 9}z" fill="${col}"/>`).join("")}</g><path d="M${x - 22} 44h44" stroke-width="10"/>`; }).join("")],
  // and what the games' tiles are made of: a domino that falls, dice that roll, rows that clear, tubes that pour
  bone: [76, 136, (c) => `<rect x="6" y="6" width="64" height="124" rx="14" fill="${c.white}"/><path d="M18 68H58" stroke-width="4"/>${pips([[25, 24], [51, 50], [38, 37], [25, 86], [51, 112], [25, 112], [51, 86]], 6, c.navy600)}`],
  boneGold: [76, 136, (c) => `<rect x="6" y="6" width="64" height="124" rx="14" fill="${c.yellow200}"/><path d="M18 68H58" stroke-width="4"/>${pips([[25, 37], [51, 37], [38, 99], [25, 113], [51, 85]], 6, c.navy600)}`],
  die: [96, 96, (c) => `<rect x="6" y="6" width="84" height="84" rx="22" fill="${c.white}"/>${pips([[29, 29], [67, 67], [48, 48], [29, 67], [67, 29]], 8, c.red500)}`],
  dieGold: [96, 96, (c) => `<rect x="6" y="6" width="84" height="84" rx="22" fill="${c.yellow200}"/>${pips([[29, 29], [67, 67], [48, 48]], 8, c.navy600)}`],
  row0: [168, 56, (c) => cubes(c, [c.red500, c.yellow200, c.yellow200])], row1: [168, 56, (c) => cubes(c, [c.green450, c.green450, c.yellow200])], row2: [168, 56, (c) => cubes(c, [c.purple500, c.orange450, c.orange450])],
  tube0: [64, 150, (c) => tube(c, [c.red500, c.yellow200])], tube1: [64, 150, (c) => tube(c, [c.yellow200])], tube2: [64, 150, (c) => tube(c, [c.green450, c.purple500, c.red500])],
  dots: [200, 200, (c) => tileBg(c.teal700) + `<g fill="none" stroke-width="15"><path d="M52 52V148H100V100H148" stroke="${c.green450}"/><path d="M100 52H148" stroke="${c.yellow200}"/></g>
    <g stroke="none"><circle cx="52" cy="52" r="16" fill="${c.green450}"/><circle cx="148" cy="100" r="16" fill="${c.green450}"/><circle cx="100" cy="52" r="16" fill="${c.yellow200}"/><circle cx="148" cy="52" r="16" fill="${c.yellow200}"/><circle cx="148" cy="148" r="16" fill="${c.red500}"/></g>`],

  // the fox: his head whole and still (the ticket), then the parts he moves by
  fox: [240, 210, (c) => foxEar(c) + foxEarR(c) + foxTuft(c) + foxFace(c) + foxWhites(c) + foxIris(c) + foxLids() + foxBrows() + foxLaugh(c)],
  fxTail: onFox((c) => { const d = "M380 424C446 430 500 396 502 338 503 298 486 268 462 250 458 290 430 300 412 332 398 358 388 388 380 424z"; return `<path d="${d}" fill="${c.amber400}"/><path d="M462 250C459 274 450 286 440 297 452 298 456 308 468 304 476 314 488 310 499 318 497 290 482 266 462 250z" fill="${c.white}" stroke="none"/><path d="${d}" fill="none"/>`; }),
  fxArm: onFox((c) => `<path d="M395 252L439 341 401 360 355 272A23 23 0 0 1 395 252z" fill="${c.green450}"/><rect x="-25" y="-9" width="50" height="19" rx="8" transform="translate(420 350) rotate(-26)" fill="${c.white}"/>`),
  fxPaw: onFox((c) => `<g transform="translate(420 350) rotate(-26)"><path d="M-16 20C-32 14-38 30-28 38-24 42-18 40-15 36z" fill="${c.amber400}"/><path d="M-19 0C-27 28-22 56 0 58 22 56 27 28 19 0z" fill="${c.amber400}"/><path d="M-7 55V43M8 55V43" fill="none" stroke-width="5"/></g>`),
  fxBody: onFox((c) => `<g transform="translate(206 180)"><path d="M62 250C50 160 60 88 100 44H156C196 88 206 160 194 250z" fill="${c.green450}"/><path d="M102 44L128 126 154 44z" fill="${c.white}"/><path d="M100 46L128 128V160L84 92zM156 46L128 128V160L172 92z" fill="${c.green600}" stroke-width="5"/><path d="M128 158V250"/>
    <path d="M128 72L104 56V90zM128 72L152 56V90z" fill="${c.amber200}"/><circle cx="128" cy="73" r="8" fill="${c.amber200}"/>${pips([[143, 182], [143, 212]], 6, c.yellow200)}</g>`),
  fxEarL: onHead(foxEar), fxEarR: onHead(foxEarR), fxFace: onHead(foxFace), fxHat: onHead(foxHat),
  fxWhites: onHead(foxWhites, true), fxIris: onHead(foxIris, true), fxLids: onHead(foxLids, true), fxShut: onHead(foxShut, true), fxHappy: onHead(foxHappy, true), fxBrows: onHead(foxBrows, true), fxSmile: onHead(foxSmile, true), fxLaugh: onHead(foxLaugh, true),
  fxSack: onFox((c) => `<g transform="translate(54 206) scale(.84)">${ART.sack[2](c)}</g>`),
  fxHug: onFox((c) => `<path d="M322 276C296 280 272 294 250 312L266 346C286 336 304 332 326 332z" fill="${c.green450}" stroke="none"/><path d="M322 276C296 280 272 294 250 312M266 346C286 336 304 332 326 332" fill="none"/>
    <path d="M254 312C232 306 208 316 208 334 208 354 238 360 264 346z" fill="${c.amber400}"/><path d="M212 326H224M213 341H226" fill="none" stroke-width="5"/><rect x="-10" y="-22" width="19" height="44" rx="8" transform="translate(259 328) rotate(-25)" fill="${c.white}"/>`, true),
};

/* the fox's parts, each cut to its own box of his canvas [x, y, width, height] so the phone moves small pictures, and the joint it turns
   about [x, y] */
const CUT = {
  fxTail: [[315, 235, 204, 211], [344, 408]], fxArm: [[289, 228, 123, 163], [326, 266]], fxPaw: [[325, 325, 106, 113], [370, 350]], fxBody: [[198, 209, 172, 242], [284, 430]],
  fxEarL: [[172, 26, 113, 129], [236, 114]], fxEarR: [[283, 26, 113, 129], [332, 114]], fxFace: [[158, 59, 252, 199], [284, 228]], fxHat: [[185, -20, 178, 152], [278, 84]],
  fxWhites: [[223, 124, 122, 54], [284, 150]], fxIris: [[223, 124, 122, 54], [284, 150]], fxLids: [[221, 118, 126, 38], [284, 150]], fxShut: [[222, 143, 124, 24], [284, 150]], fxHappy: [[222, 135, 124, 28], [284, 150]],
  fxBrows: [[222, 104, 124, 25], [284, 116]], fxSmile: [[250, 190, 68, 27], [284, 202]], fxLaugh: [[248, 192, 72, 46], [284, 202]], fxSack: [[1, 189, 242, 257], [120, 429]], fxHug: [[152, 268, 130, 94], [284, 430]],
};
const pc = (n) => n.toFixed(2) + "%";
/** where a part of the fox goes on his canvas (522 x 468, its edges' room included), and its joint */
export const cut = (name) => { const [[x, y, w, h], [jx, jy]] = CUT[name]; return `left:${pc((x + PAD) / 5.22)};top:${pc((y + PAD) / 4.68)};width:${pc(w / 5.22)};height:${pc(h / 4.68)};transform-origin:${pc((jx - x) / w * 100)} ${pc((jy - y) / h * 100)};`; };

/* ---------- from a drawing to a picture ---------- */
const made = {};

/** a picture's address (a data: URI, made once). look: "" the sticker (the ink, over its white edge and shadow), "flat" the ink alone, cut
    close; and, on the sticker's own canvas, "edge" the white edge and shadow alone and "ink" the ink alone: for a picture in parts (Parts) */
export function src(name, look = "") {
  const id = name + "|" + look;
  if (made[id]) return made[id].src;
  const c = colours(), [w, h, draw, bare] = ART[name], art = draw(c), flat = look === "flat", pad = flat ? OUT / 2 : PAD;
  const edge = !bare && (look === "" || look === "edge"), ink = look !== "edge";
  const all = (col) => `{fill:${col}!important;stroke:${col}!important;stroke-width:${OUT + DIE * 2}!important;opacity:1}`;
  const [X, Y, W, H] = CUT[name] ? CUT[name][0] : [-pad, -pad, w + pad * 2, h + pad * 2 + (flat ? 0 : 6)];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X} ${Y} ${W} ${H}" width="${W}" height="${H}"><style>svg>g{stroke:${c.navy600};stroke-width:${OUT};stroke-linejoin:round;stroke-linecap:round}${edge ? `.d *${all(c.white)}.s *${all(c.navy600)}` : ""}</style>`
    + (edge ? `<g class="s" transform="translate(0 6)" opacity=".16">${art}</g><g class="d">${art}</g>` : "") + (ink ? `<g>${art}</g>` : "") + "</svg>";
  made[id] = { src: "data:image/svg+xml," + encodeURIComponent(svg), w: W, h: H };
  return made[id].src;
}

export function Pic({ n, w, look = "", class: cls = "", style = "", ...rest }) {
  const at = src(n, look), m = made[n + "|" + look];
  return html`<img class=${"sk-pic" + (cls ? " " + cls : "")} src=${at} alt="" draggable="false" width=${m.w} height=${m.h} style=${(w ? `width:calc(${w} * var(--u));` : "") + style} ...${rest} />`;
}

/** a picture in parts, one over the other, as one sticker: every part's white edge first, then every part's ink, so no edge shows between two
    parts. A part's edge and ink carry the same class (p-<name>), so a move given to that class takes both */
export function Parts({ of, w, class: cls = "", ...rest }) {
  return html`<span class=${"sk-parts" + (cls ? " " + cls : "")} style=${`width:calc(${w} * var(--u))`} ...${rest}>
    ${["edge", "ink"].map((look) => of.map((n) => html`<${Pic} n=${n} look=${look} class=${"p-" + n} />`))}</span>`;
}

export const NAMES = Object.keys(ART);

/* ---------- the event's forest ----------
   One SVG, no outline: a flat ground for the stickers. */
const scene = (w, h, body, fit = "xMidYMax slice") => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${fit}">${body}</svg>`);
const places = {};

const pine = (x, y, s, col) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-150L52-66H28L70 0H-70L-28-66H-52z" fill="${col}"/>`;
/** the forest: the sky, two rows of pines, two hills; w by h (the tile on the Home, the page's head). foot: the page's white rises into it */
export const forest = (w, h, foot = false) => places[`f${w}x${h}`] ||= (() => {
  const c = colours(), far = [], near = [];
  for (let i = 0, x = -10; x < w + 60; i++, x += 118) far.push(pine(x, h * .74 + (i % 3) * 14, 1.25 + (i % 2) * .34, c.teal600));
  for (let i = 0, x = 50; x < w + 60; i++, x += 246) near.push(pine(x, h * .88 + (i % 2) * 18, 1.5 + (i % 2) * .4, c.green600));
  return scene(w, h, `<path d="M0 0H${w}V${h}H0z" fill="${c.teal700}"/><circle cx="${w * .7}" cy="${h * .5}" r="${h * .44}" fill="${c.teal600}"/><circle cx="${w * .7}" cy="${h * .5}" r="${h * .3}" fill="${c.green500}" opacity=".45"/>${far.join("")}
    <path d="M0 ${h * .76}C${w * .24} ${h * .64} ${w * .5} ${h * .7} ${w} ${h * .8}V${h}H0z" fill="${c.green600}"/>${near.join("")}<path d="M0 ${h * .9}C${w * .3} ${h * .78} ${w * .62} ${h * .82} ${w} ${h * .9}V${h}H0z" fill="${c.green500}"/>
    <g fill="${c.teal600}">${[.08, .22, .39, .56, .9].map((k, i) => `<path transform="translate(${w * k} ${h * (.955 + (i % 2) * .02)})" d="M-16 0Q-16-15-20-20-8-18-5-6-4-20 0-26 4-20 5-6 8-18 20-20 16-15 16 0z"/>`).join("")}</g>${foot ? `<path d="M0 ${h - 56}C${w * .22} ${h - 104} ${w * .46} ${h - 24} ${w * .66} ${h - 46}S${w * .9} ${h - 96} ${w} ${h - 70}V${h}H0z" fill="${c.white}"/>` : ""}`);
})();
