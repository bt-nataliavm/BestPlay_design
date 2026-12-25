/* Read-only. Paste into a use_figma call (file xx3Wl01iiG5MWSoqtC0vz8) to read the Home, Events, Leaderboard, Treasure Trove, Tasks and
   Money Safe components as the designer left them. It returns { palette, components }, the same shape as snapshot.json, so the
   two can be compared with `python3 tools/figma_home_sync.py diff <saved result>`.  Nothing is changed in the file.
   SECTIONS are "Home components", "Events and Leaderboard components", "Events, Treasure Trove, Tasks and Money Safe components" and
   the page PAGE itself, whose loose components are the Treasure Trove flow's (Trove/Page, Trove/Info, Trove/Share block,
   Trove/Trend, Trove/Qualification, Trove/Popup card, Trove/To win, Trove/Bell, Trove/Prize, Trove/Claim: their section is gone),
   on the page PAGE, "Roulette components" on the page "Home - Roulette",
   "Referral components" on the page "Engage · Referral flow", "Help components" on the page "Home - Help", "First cash out
   components" on the page "Home - First cash out new", and the page "Home - First cash out current" itself, whose components sit
   loose on it (the Home as the app shows it now, Current UI/..., and the first cash out's parts on it), and "Banner components" on the
   page "Games · Integrated banner" (the BestPlay bar over a partner game, Banner/...), and the pages "Home - Lucky Draw" (Lucky Draw/...)
   and "Home - Bonuses" (Double coins/..., Streak/..., Shortcut/..., Rate us/...) themselves: a page in SECTIONS is read
   like a section, its top-level components (each section is read on its own page). PALETTE is the collection "Palette", the shared colours, which every layer wears directly
   (there are no screen colour sets): a layer's colour is read as "var:<palette name> #hex". A component set (Tab bar, Events/Card, Leaderboard/Row, Trove/Game card,
   Tasks/Task card, Money Safe/Gem bar, Onboarding/Boost card) is read variant by variant, as "<set> / <variant>". A page or screen component (a
   name ending in "/Page" or "/Screen", or " page" or " screen": Trove/Page, the whole Treasure Trove page that its screen frames are instances of; Home/Page, the
   Home's scrolling page, and Home/Screen, the top strip, that page and the tab bar; Help/Profile page, Help/Profile screen, Help/Home
   page and Help/All questions page; Current UI/Home screen, the Home as the app shows it now, a set by Head) is read as its rows' instances only, each with its
   props and where it sits: what is inside them is read with their own components. The whole result is over the 48 KB a
   use_figma call returns: set ONLY to a pattern of component names to read a part at a time (null reads all). */
const PAGE = '31477:3594', SECTIONS = ['31505:1610', '31669:2533', '31712:2405', PAGE, '31950:617', '31445:911', '32246:3', '32315:3', '32518:34576', '32624:18', '32815:10', '32821:660'];
const PALETTE = 'VariableCollectionId:31729:621';
const ONLY = null;   // e.g. /^Home\// for the Home's components only
const page = await figma.getNodeByIdAsync(PAGE);
await figma.setCurrentPageAsync(page);
const hex = (c, o) => '#' + [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('') + (o !== undefined && o < 1 ? '@' + Math.round(o * 100) : '');
const r1 = (v) => Math.round(v * 10) / 10;
const cssOf = (v) => ((v.codeSyntax && v.codeSyntax.WEB) || '').replace(/^var\((.*)\)$/, '$1');

// the palette: Figma name -> value and the CSS custom property it is written as. A colour merged into its twin points at it (an
// alias): it is read with the twin's value and its name ("alias": "navy/600"), so the check asks for it to go (one colour, one name)
const names = new Map(), palette = {};
const pal = await figma.variables.getVariableCollectionByIdAsync(PALETTE);
for (const id of pal.variableIds) {
  const v = await figma.variables.getVariableByIdAsync(id);
  names.set(v.id, v.name);
  let c = v.valuesByMode[pal.modes[0].modeId], twin = null;
  while (c && c.type === 'VARIABLE_ALIAS') { const t = await figma.variables.getVariableByIdAsync(c.id); twin = t.name; c = t.valuesByMode[Object.keys(t.valuesByMode)[0]]; }
  palette[v.name] = twin ? { hex: hex(c, c.a), css: cssOf(v), alias: twin } : { hex: hex(c, c.a), css: cssOf(v) };
}
const paintStr = (p, bound) => {
  if (p.visible === false) return null;
  // the paint's own binding first: a node's boundVariables.fills does not always line up with its paints
  const own = p.boundVariables && p.boundVariables.color;
  const b = (own && names.get(own.id)) || (bound && bound.id && names.get(bound.id));
  if (p.type === 'SOLID') return (b ? 'var:' + b + ' ' : '') + hex(p.color, p.opacity ?? 1);
  if (p.type.startsWith('GRADIENT')) return p.type.replace('GRADIENT_', 'G') + '[' + p.gradientStops.map(s => {
    const sb = s.boundVariables && s.boundVariables.color && names.get(s.boundVariables.color.id);
    return (sb ? 'var:' + sb + ' ' : '') + hex(s.color, s.color.a) + ' ' + r1(s.position * 100);
  }).join(', ') + ']';
  if (p.type === 'IMAGE') return 'IMG';
  return p.type;
};
const paints = (n, which) => {
  const arr = n[which]; if (arr === figma.mixed) return 'mixed'; if (!arr || !arr.length) return '';
  const bv = (n.boundVariables && n.boundVariables[which]) || [];
  return arr.map((p, i) => paintStr(p, arr.length === 1 ? bv[0] : null)).filter(Boolean).join(' + ');
};
const visible = (n, root) => { for (let x = n; x && x !== root; x = x.parent) if (x.visible === false) return false; return true; };
const out = {};
const read = (comp, name, defs) => {
  const abs = comp.absoluteBoundingBox;
  const rel = (n) => { const b = n.absoluteBoundingBox; return b ? [r1(b.x - abs.x), r1(b.y - abs.y), r1(b.width), r1(b.height)] : null; };
  const props = {};
  for (const k of Object.keys(defs)) if (defs[k].type !== 'VARIANT') props[k.replace(/#[^#]+$/, '')] = defs[k].defaultValue;
  const layers = [];
  // a component that is one shape (a progress bar's Track or Fill), or that wears a palette colour itself under its layers (a button, the
  // onboarding pill), has that colour read as the layer "(itself)"
  const own = paints(comp, 'fills');
  if (!comp.children.length || own.includes('var:')) layers.push({ k: 'shape', name: '(itself)', fill: paints(comp, 'fills'), stroke: paints(comp, 'strokes'), weight: comp.strokes.length ? comp.strokeWeight : 0, radius: comp.cornerRadius === figma.mixed ? 'mixed' : comp.cornerRadius, box: [0, 0, r1(comp.width), r1(comp.height)] });
  // a page or screen component: only the instances in its rows, not what is inside them
  const inInstance = (n) => { for (let x = n.parent; x && x !== comp; x = x.parent) if (x.type === 'INSTANCE') return true; return false; };
  const wanted = /[\/ ](Page|Screen|page|screen)$/.test(name.split(' / ')[0])   // a set's variants by the set's name
    ? (x) => x.type === 'INSTANCE' && !inInstance(x)
    : (x) => x.type === 'TEXT' || x.type === 'RECTANGLE' || x.type === 'ELLIPSE' || x.type === 'INSTANCE' || x.type === 'VECTOR';
  for (const n of comp.findAll(wanted)) {
    if (!visible(n, comp)) continue;
    const g = rel(n); if (!g) continue;
    if (n.type === 'TEXT') {
      let font = 'mixed', size = 'mixed';
      try { if (n.fontName !== figma.mixed) font = n.fontName.family + ' ' + n.fontName.style; if (n.fontSize !== figma.mixed) size = n.fontSize; } catch (e) {}
      // a text in more than one style (a bold run in a Medium 42 sentence): its styles, in order, joined by " + "
      if (font === 'mixed') try { font = [...new Set(n.getStyledTextSegments(['fontName']).map(s => s.fontName.family + ' ' + s.fontName.style))].join(' + '); } catch (e) {}
      layers.push({ k: 'text', name: n.name, chars: n.characters, font, size, fill: paints(n, 'fills'), box: g });
    } else if (n.type === 'INSTANCE') {
      let main = ''; try { main = (n.mainComponent && n.mainComponent.name) || ''; } catch (e) {}
      layers.push({ k: 'instance', name: n.name, main, props: Object.fromEntries(Object.entries(n.componentProperties || {}).map(([a, b]) => [a.replace(/#[^#]+$/, ''), b.value])), box: g });
    } else {
      if (g[2] < 12) continue;
      const fill = paints(n, 'fills'); if (fill === 'IMG') continue;
      if (n.type === 'VECTOR' && !(fill + ' ' + paints(n, 'strokes')).includes('var:')) continue;   // a vector only when it wears a palette colour
      layers.push({ k: 'shape', name: n.name, fill, stroke: paints(n, 'strokes'), weight: n.strokes && n.strokes.length ? n.strokeWeight : 0, radius: n.cornerRadius === figma.mixed ? 'mixed' : n.cornerRadius, box: g });
    }
  }
  out[name] = { id: comp.id, size: [r1(comp.width), r1(comp.height)], props, layers };
};
const missing = [];
for (const sid of SECTIONS) {
  const section = await figma.getNodeByIdAsync(sid);
  if (!section) { missing.push(sid); continue; }   // a section that is not in the file any more: said in the result, not read
  let pg = section; while (pg.type !== 'PAGE') pg = pg.parent;
  await figma.setCurrentPageAsync(pg);
  for (const node of section.children) {
    if (node.type === 'COMPONENT' && (!ONLY || ONLY.test(node.name))) read(node, node.name, node.componentPropertyDefinitions);
    else if (node.type === 'COMPONENT_SET' && (!ONLY || ONLY.test(node.name))) for (const v of node.children) read(v, node.name + ' / ' + v.name, node.componentPropertyDefinitions);
  }
}
return missing.length ? { missing, palette, components: out } : { palette, components: out };
