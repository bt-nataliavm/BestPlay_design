/* The Sticker look's pictures, all drawn here in code: flat shapes with one ink outline (navy/600), a white die-cut edge and a hard little
   shadow, as stickers. No picture files, no gradients, no filters: each is a small SVG, made once when it is first shown and handed to an
   <img>, so the phone paints it once and then only moves it. Every colour is the shared palette, read from palette.css (c.navy600 is
   navy/600), so a colour changed there changes here too.

     <${Pic} n="coin" w=${120} />            a picture as a sticker, w Figma pixels wide with its edge
     <${Pic} n="coin" w=${56} look="flat" /> without the white edge and the shadow: small, in a row or a chip
     <${Parts} of=${["crate", "crateLid"]} w=${240} />   parts as one sticker, each still able to move
     src("coin", "flat")                     its address, for a picture that flies (ui/fly.js)

   A picture that moves in parts is several (the crate and its lid, the bell and its clapper, the fox and its eyes): drawn on the same
   canvas, so laid one over the other they fit. */
import { html } from "../../vendor/htm-preact.js";

let palette = null;
function colours() {
  if (palette) return palette;
  const css = getComputedStyle(document.documentElement), get = (n) => css.getPropertyValue("--p-" + n).trim();
  palette = {};
  for (const n of ["white", "grey-50", "purple-800", "green-500", "navy-600", "blue-150", "blue-350", "blue-550", "cyan-450", "teal-600", "teal-700", "green-150", "green-200", "green-450", "green-600", "yellow-50", "yellow-100", "yellow-200", "amber-200", "amber-400", "amber-600", "orange-450", "red-300", "red-500", "pink-500", "purple-500", "purple-600"]) palette[n.replace("-", "")] = get(n);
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
const tileBg = (col) => `<rect x="6" y="6" width="188" height="188" rx="46" fill="${col}"/>`;

/* the fox's head, eyes and mouth apart (they change): on a 240 x 220 canvas */
const foxEars = (c) => `<path d="M44 96L30 18Q29 6 41 11L104 52z" fill="${c.amber400}"/><path d="M196 96L210 18Q211 6 199 11L136 52z" fill="${c.amber400}"/>
  <path d="M55 74L45 32 82 56z" fill="${c.navy600}" stroke="none"/><path d="M185 74L195 32 158 56z" fill="${c.navy600}" stroke="none"/>`;
const foxFace = (c) => `<path d="M120 42C168 42 202 70 210 108 213 122 224 134 234 141 216 146 206 154 192 168 172 190 146 200 120 200 94 200 68 190 48 168 34 154 24 146 6 141 16 134 27 122 30 108 38 70 72 42 120 42z" fill="${c.amber400}"/>
  <path d="M9 141C36 132 64 128 82 138 98 146 110 132 120 112 130 132 142 146 158 138 176 128 204 132 231 141 214 147 205 154 191 167 171 188 146 197 120 197 94 197 69 188 49 167 35 154 26 147 9 141z" fill="${c.white}" stroke="none"/>
  <path d="M104 46Q120 78 136 46 120 42 104 46z" fill="${c.amber200}" stroke="none"/>
  <ellipse cx="60" cy="152" rx="14" ry="9" fill="${c.red300}" stroke="none"/><ellipse cx="180" cy="152" rx="14" ry="9" fill="${c.red300}" stroke="none"/>
  <path d="M108 141Q120 134 132 141 134 152 120 158 106 152 108 141z" fill="${c.navy600}" stroke-width="4"/>`;
const foxEyes = (c) => `<g stroke="none"><ellipse cx="82" cy="114" rx="13" ry="17" fill="${c.navy600}"/><ellipse cx="158" cy="114" rx="13" ry="17" fill="${c.navy600}"/>
  <circle cx="87" cy="107" r="5.5" fill="${c.white}"/><circle cx="163" cy="107" r="5.5" fill="${c.white}"/><circle cx="78" cy="121" r="3" fill="${c.white}"/><circle cx="154" cy="121" r="3" fill="${c.white}"/></g>
  <path d="M64 88Q76 78 90 84M176 88Q164 78 150 84" fill="none"/>`;
const foxShut = () => `<path d="M68 114Q82 100 96 114M144 114Q158 100 172 114" fill="none" stroke-width="8"/><path d="M64 86Q76 76 90 82M176 86Q164 76 150 82" fill="none"/>`;
const foxMouth = (c) => `<path d="M98 163Q120 172 142 163 140 188 120 188 100 188 98 163z" fill="${c.navy600}" stroke-width="5"/><path d="M107 179Q120 171 133 179 129 186 120 186 111 186 107 179z" fill="${c.red300}" stroke="none"/>`;
const foxHat = (c) => `<g><path d="M66 58L74-16Q120-30 166-16L174 58z" fill="${c.green450}"/><path d="M68 40L70 20Q120 32 170 20L172 40Q120 54 68 40z" fill="${c.navy600}" stroke="none"/>
  <rect x="104" y="16" width="32" height="32" rx="6" fill="${c.yellow200}"/><rect x="113" y="25" width="14" height="14" rx="2" fill="${c.navy600}" stroke="none"/><path d="M44 58Q120 84 196 58 204 72 190 78 120 100 50 78 36 72 44 58z" fill="${c.green450}"/></g>`;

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
  safe: [260, 240, (c) => billArt(c, 84, 46, -22, .62) + billArt(c, 176, 44, 18, .62) + `<path d="M52 214v18M208 214v18" stroke-width="18"/><rect x="18" y="52" width="224" height="168" rx="30" fill="${c.green500}"/><rect x="42" y="74" width="176" height="124" rx="16" fill="${c.green450}"/>
    <path d="M42 100V90Q42 74 58 74H202Q218 74 218 90V100z" fill="${c.green150}" stroke="none"/><rect x="42" y="74" width="176" height="124" rx="16" fill="none"/><circle cx="118" cy="138" r="36" fill="${c.white}"/><circle cx="118" cy="138" r="13" fill="${c.yellow200}"/>
    <path d="M118 112v-6M118 170v-6M92 138h-6M150 138h-6" stroke-width="6"/><path d="M184 116v44" stroke-width="15"/>`],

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
  dots: [200, 200, (c) => tileBg(c.teal700) + `<g fill="none" stroke-width="15"><path d="M52 52V148H100V100H148" stroke="${c.green450}"/><path d="M100 52H148" stroke="${c.yellow200}"/></g>
    <g stroke="none"><circle cx="52" cy="52" r="16" fill="${c.green450}"/><circle cx="148" cy="100" r="16" fill="${c.green450}"/><circle cx="100" cy="52" r="16" fill="${c.yellow200}"/><circle cx="148" cy="52" r="16" fill="${c.yellow200}"/><circle cx="148" cy="148" r="16" fill="${c.red500}"/></g>`],

  // the fox: the head whole (popups, the ticket), and in parts for the event (the body with the hat, the eyes, the eyes shut, the arm)
  fox: [240, 210, (c) => foxEars(c) + foxFace(c) + foxEyes(c) + foxMouth(c)],
  foxHead: [320, 390, (c) => `<g transform="translate(40 28)">${foxEars(c)}${foxFace(c)}${foxMouth(c)}${foxHat(c)}</g>`],
  foxOpen: [320, 390, (c) => `<g transform="translate(40 28)">${foxEyes(c)}</g>`, true],
  foxBlink: [320, 390, (c) => `<g transform="translate(40 28)">${foxShut()}</g>`, true],
  foxBody: [320, 390, (c) => `<g transform="translate(32 174)"><path d="M206 206C250 190 262 128 232 92 226 124 206 134 192 152z" fill="${c.amber400}"/><path d="M232 92C226 124 214 126 204 138 224 142 238 132 243 120 242 108 238 100 232 92z" fill="${c.white}" stroke="none"/>
    <path d="M66 214C54 150 62 84 100 44H156C194 84 202 150 190 214z" fill="${c.green450}"/><path d="M104 44L128 104 152 44z" fill="${c.white}"/><path d="M128 74L108 58V92zM128 74L148 58V92z" fill="${c.red500}"/>
    <path d="M128 104V214" />${pips([[142, 134], [142, 166]], 6, c.yellow200)}</g>`],
  foxArm: [320, 390, (c) => `<path d="M112 296C70 290 44 262 38 226L74 214C80 240 98 252 124 254z" fill="${c.green450}"/><path d="M34 228C12 214 8 184 26 172 44 160 70 176 78 212z" fill="${c.amber400}"/>`],
};

/* ---------- from a drawing to a picture ---------- */
const OUT = 7, DIE = 11, PAD = 16;   // the ink's width, the white edge's, and the room round the drawing for both
const made = {};

/** a picture's address (a data: URI, made once). look: "" the sticker (the ink, over its white edge and shadow), "flat" the ink alone, cut
    close; and, on the sticker's own canvas, "edge" the white edge and shadow alone and "ink" the ink alone: for a picture in parts (Parts) */
export function src(name, look = "") {
  const id = name + "|" + look;
  if (made[id]) return made[id].src;
  const c = colours(), [w, h, draw, bare] = ART[name], art = draw(c), flat = look === "flat", pad = flat ? OUT / 2 : PAD;
  const edge = !bare && (look === "" || look === "edge"), ink = look !== "edge";
  const all = (col) => `{fill:${col}!important;stroke:${col}!important;stroke-width:${OUT + DIE * 2}!important;opacity:1}`;
  const W = w + pad * 2, H = h + pad * 2 + (flat ? 0 : 6);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${W} ${H}" width="${W}" height="${H}"><style>svg>g{stroke:${c.navy600};stroke-width:${OUT};stroke-linejoin:round;stroke-linecap:round}${edge ? `.d *${all(c.white)}.s *${all(c.navy600)}` : ""}</style>`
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

/* ---------- the two places: the Home's violet head with its waves, and the event's forest ----------
   One SVG each, no outline: a flat ground for the stickers. */
const scene = (w, h, body, fit = "xMidYMax slice") => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${fit}">${body}</svg>`);
const places = {};

/** the games drawn faint on the head's violet, as today's head has them: a tile that repeats */
export const doodles = () => places.doodles ||= (() => {
  const c = colours();
  return scene(360, 300, `<g fill="none" stroke="${c.white}" stroke-opacity=".13" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <g transform="translate(74 66) rotate(-12)"><rect x="-46" y="-26" width="92" height="54" rx="26"/><path d="M-24-8v18M-33 1h18M18-4h.1M30 6h.1"/></g><g transform="translate(262 60) rotate(14)"><rect x="-27" y="-27" width="54" height="54" rx="13"/><path d="M-11-11h.1M11 11h.1M0 0h.1"/></g>
    <g transform="translate(166 158) rotate(9)"><rect x="-21" y="-38" width="42" height="76" rx="9"/><path d="M-21 0h42M-8-20h.1M8-20h.1M0 19h.1"/></g><path d="M306 176l9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3z"/>
    <circle cx="64" cy="222" r="30"/><path d="M73 213a13 13 0 1 0 0 18"/><path d="M214 246h28v-22h24v44h-52z"/></g>`);
})();

/** the foot of the head: two swells, then the page */
export const waves = () => places.waves ||= (() => {
  const c = colours();
  return scene(1080, 150, `<path d="M0 62C150 6 300 6 470 54S800 116 1080 34V150H0z" fill="${c.purple600}"/><path d="M0 98C190 44 350 54 540 94S880 134 1080 76V150H0z" fill="${c.purple500}"/><path d="M0 128C210 88 400 92 580 124S900 150 1080 112V150H0z" fill="${c.grey50}"/>`, "none");
})();

/** the same foot under the head once the page scrolls beneath it: nothing under the swells */
export const crest = () => places.crest ||= (() => {
  const c = colours();
  return scene(1080, 60, `<path d="M0 0H1080V26C880 62 700 20 520 40S180 62 0 34z" fill="${c.purple600}"/><path d="M0 0H1080V14C880 46 700 6 520 26S180 46 0 20z" fill="${c.purple800}"/>`, "none");
})();

const pine = (x, y, s, col) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-150L52-66H28L70 0H-70L-28-66H-52z" fill="${col}"/>`;
/** the forest: the sky, two rows of pines, two hills; w by h (the tile on the Home, the page's head). foot: the page's own green rises into it */
export const forest = (w, h, foot = false) => places[`f${w}x${h}`] ||= (() => {
  const c = colours(), far = [], near = [];
  for (let i = 0, x = -10; x < w + 60; i++, x += 118) far.push(pine(x, h * .74 + (i % 3) * 14, 1.25 + (i % 2) * .34, c.teal600));
  for (let i = 0, x = 50; x < w + 60; i++, x += 246) near.push(pine(x, h * .88 + (i % 2) * 18, 1.5 + (i % 2) * .4, c.green600));
  return scene(w, h, `<path d="M0 0H${w}V${h}H0z" fill="${c.teal700}"/><circle cx="${w * .7}" cy="${h * .5}" r="${h * .44}" fill="${c.teal600}"/><circle cx="${w * .7}" cy="${h * .5}" r="${h * .3}" fill="${c.green500}" opacity=".45"/>${far.join("")}
    <path d="M0 ${h * .76}C${w * .24} ${h * .64} ${w * .5} ${h * .7} ${w} ${h * .8}V${h}H0z" fill="${c.green600}"/>${near.join("")}<path d="M0 ${h * .9}C${w * .3} ${h * .78} ${w * .62} ${h * .82} ${w} ${h * .9}V${h}H0z" fill="${c.green500}"/>
    <g fill="${c.teal600}">${[.08, .22, .39, .56, .9].map((k, i) => `<path transform="translate(${w * k} ${h * (.955 + (i % 2) * .02)})" d="M-16 0Q-16-15-20-20-8-18-5-6-4-20 0-26 4-20 5-6 8-18 20-20 16-15 16 0z"/>`).join("")}</g>${foot ? `<path d="M0 ${h - 56}C${w * .22} ${h - 104} ${w * .46} ${h - 24} ${w * .66} ${h - 46}S${w * .9} ${h - 96} ${w} ${h - 70}V${h}H0z" fill="${c.teal700}"/>` : ""}`);
})();
