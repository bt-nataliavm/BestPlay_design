#!/usr/bin/env python3
"""Pick up the designer's changes to the Home, Events, Leaderboard, Treasure Trove, Tasks and Money Safe components in Figma.

  python3 tools/figma_home_sync.py diff FRESH.json   what changed in Figma since design-system/figma-home/snapshot.json,
                                                     with the place in the app each change belongs to
  python3 tools/figma_home_sync.py check             the colours: the palette (Figma "Palette") in app/palette.css, each colour
                                                     once (no name that points at a twin), every colour of the components a
                                                     palette colour with the palette's value (there are no screen colour sets),
                                                     and no colour names of a screen's own in the app's stylesheets; and
                                                     the type: every text size, in Figma and in the app's screens, one of its
                                                     font and weight's scale (SCALES)

FRESH.json is the result of design-system/figma-home/extract.js run through use_figma (the plain JSON, or the tool result saved as
it came back). Nothing here changes any file: it reads and prints. See design-system/figma-home/README.md for the whole routine."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SNAP = ROOT / "design-system/figma-home/snapshot.json"
PALETTE_CSS = ROOT / "app/palette.css"
CSS = [ROOT / "app/home.css", ROOT / "app/events.css", ROOT / "app/leaders.css", ROOT / "app/trove.css", ROOT / "app/tasks.css", ROOT / "app/onboarding.css", ROOT / "app/first-cash.css", ROOT / "app/roulette.css", ROOT / "app/referral.css", ROOT / "app/help.css", ROOT / "app/banner.css", ROOT / "app/lucky-draw.css", ROOT / "app/bonuses.css", ROOT / "app/motion.css"]
TOL = 0.6   # Figma pixels
# the type scale, in Figma pixels (the screens are 1080 wide), one set per font and weight, as the library's text styles are named
# (Jakarta/Medium/28, Jakarta/Bold/36, Baloo/Regular/72, ...): no other size, in Figma or in the app (CLAUDE.md, "colours and type")
SCALES = {"Jakarta Medium": {28, 36, 42, 48}, "Jakarta Bold": {36, 42, 48, 52, 60, 72, 100, 140}, "Baloo": {48, 52, 60, 72, 100}, "Pixelify": {28}}
SCALE = set().union(*SCALES.values())   # every size of some style: what a size in the app is held to when its weight is not on the same line
SRC = ROOT / "app/src"


def load(path):
    data = json.loads(Path(path).read_text())
    if isinstance(data, list):   # a saved tool result: [{"type": "text", "text": "<json>"}]
        data = json.loads("".join(x.get("text", "") for x in data if isinstance(x, dict)))
    return data


def same(a, b):
    if isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        return all(same(x, y) for x, y in zip(a, b))
    if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool):
        return abs(a - b) <= TOL
    return a == b


def keyed(layers):
    """layers by (kind, name, nth time that name appears), so two layers called the same are told apart"""
    seen, out = {}, {}
    for layer in layers:
        base = (layer["k"], layer["name"])
        seen[base] = seen.get(base, 0) + 1
        out[base + (seen[base],)] = layer
    return out


FIELDS = ["chars", "font", "size", "fill", "stroke", "weight", "radius", "main", "props", "box"]


def diff(fresh_path):
    snap, fresh = load(SNAP), load(fresh_path)
    lines = []
    for name in sorted(set(snap.get("palette", {})) | set(fresh.get("palette", {}))):
        a, b = snap.get("palette", {}).get(name), fresh.get("palette", {}).get(name)
        if a is None:
            lines.append(f"palette NEW       {name} = {b['hex']}  ({b['css']}): add it to app/palette.css")
        elif b is None:
            lines.append(f"palette REMOVED   {name} ({a['css']}): take it out of app/palette.css")
        elif a["hex"].lower() != b["hex"].lower():
            lines.append(f"palette CHANGED   {name}: {a['hex']} -> {b['hex']}   set {a['css']} in app/palette.css")
        if b is not None and b.get("alias"):
            lines.append(f"palette ALIAS     {name} points at {b['alias']}: one colour, one name. In Figma rebind its layers to "
                         f"{b['alias']} and delete it; in the app write {fresh['palette'].get(b['alias'], {}).get('css', b['alias'])} for {b['css']}")
    for cname in sorted(set(snap["components"]) | set(fresh["components"])):
        a, b = snap["components"].get(cname), fresh["components"].get(cname)
        if a is None:
            lines.append(f"{cname}: NEW component (node {b['id']}): build it in the app")
            continue
        if b is None:
            lines.append(f"{cname}: component REMOVED or renamed")
            continue
        where = a.get("code", "")
        here = []
        if not same(a["size"], b["size"]):
            here.append(f"size {a['size']} -> {b['size']}")
        for p in sorted(set(a["props"]) | set(b["props"])):
            if a["props"].get(p) != b["props"].get(p):
                here.append(f"property '{p}': {a['props'].get(p)!r} -> {b['props'].get(p)!r}")
        ka, kb = keyed(a["layers"]), keyed(b["layers"])
        for key, la in ka.items():
            lb = kb.get(key)
            if lb is None:
                here.append(f"layer '{key[1]}' is gone")
                continue
            for f in FIELDS:
                if f in la and not same(la[f], lb.get(f)):
                    here.append(f"'{key[1]}' {f}: {la[f]!r} -> {lb.get(f)!r}")
        for key, lb in kb.items():
            if key not in ka and (lb["k"] == "text" or "var:" in str(lb.get("fill", ""))):
                what = lb.get("chars", lb.get("fill", ""))
                here.append(f"new layer '{key[1]}' ({lb['k']}): {what!r} @ {lb.get('box')}")
        if here:
            lines.append(f"{cname}  (node {b['id']}; app: {where})")
            lines.extend("    " + h for h in here)
    if not lines:
        print("Nothing changed since the snapshot.")
        return 0
    print("\n".join(lines))
    print("\nThen: update the app, and save the fresh extract over design-system/figma-home/snapshot.json (keep the 'code' lines).")
    return 1


def css_hex(value):
    """a Figma colour as palette.css writes it: #rrggbb, or #rrggbbaa for one with transparency (#000000@40 -> #00000066)"""
    if "@" in value:
        h, a = value.split("@")
        return h.lower() + "%02x" % round(int(a) * 255 / 100)
    return value.lower()


def check():
    snap = load(SNAP)
    bad = 0
    # the palette: every colour of Figma's "Palette" in app/palette.css, with the same value, and nothing else there
    pcss = PALETTE_CSS.read_text()
    defined = dict(re.findall(r"(--p-[\w-]+)\s*:\s*(#[0-9a-fA-F]{6,8})", pcss))
    palette = snap.get("palette", {})
    by_css = {}
    for name, v in sorted(palette.items()):
        by_css[v["css"]] = name
        got = defined.get(v["css"])
        if got is None:
            print(f"MISSING  {v['css']} (Figma palette {name} = {v['hex']}) is not in app/palette.css")
            bad += 1
        elif got.lower() != css_hex(v["hex"]):
            print(f"DIFFERS  {v['css']}: app {got}, Figma palette {name} = {v['hex']} (app/palette.css)")
            bad += 1
    for css in sorted(set(defined) - set(by_css)):
        print(f"EXTRA    {css} is in app/palette.css but not in Figma's palette")
        bad += 1
    # one colour, one name: a palette colour that points at another (an alias, merged into its twin) goes, its layers on the twin
    for name, v in sorted(palette.items()):
        if v.get("alias"):
            print(f"ALIAS    {name} points at {v['alias']}: rebind its layers to {v['alias']} in Figma, delete it, and write the twin in the app")
            bad += 1
    # the components: every colour a palette colour (var:<palette name> #hex), the stops of a gradient too; none loose, none unknown
    used = 0
    for cname, comp in sorted(snap["components"].items()):
        for layer in comp["layers"]:
            for key in ("fill", "stroke"):
                paint = layer.get(key) or ""
                for part in re.split(r" \+ ", paint) if paint else []:
                    stops = part[part.index("[") + 1:-1].split(", ") if part.startswith("G") else [part]
                    for stop in stops:
                        if stop in ("IMG", "mixed") or not stop.startswith(("var:", "#")):
                            continue
                        m = re.match(r"var:(.+?) (#[0-9a-fA-F]{6})", stop)
                        if not m:
                            print(f"LOOSE    {cname}: '{layer['name']}' {key} {stop} is not a palette colour (Figma)")
                            bad += 1
                        elif m.group(1) not in palette:
                            print(f"UNKNOWN  {cname}: '{layer['name']}' {key} wears {m.group(1)}, which is not in the palette")
                            bad += 1
                        elif m.group(2).lower() != palette[m.group(1)]["hex"][:7].lower():
                            # the snapshot agrees with itself: a layer shows its palette colour's value (a paint's own opacity aside)
                            print(f"STALE    {cname}: '{layer['name']}' {key} has {m.group(1)} as {m.group(2)}, the palette has {palette[m.group(1)]['hex']}")
                            bad += 1
                        else:
                            used += 1
    # the app: the screens write the palette as Figma names it (var(--p-navy-350)), with no colour names of their own in between. A custom
    # property set to a palette colour in one place only is such a name; one that a variant or a screen sets again (--s-band, the band's
    # colour on each screen; a leaderboard row's --bg by kind) is a setting, and fine
    found = {}
    for f in CSS:
        for i, line in enumerate(f.read_text().splitlines(), 1):
            for m in re.finditer(r"(--[a-z][\w-]*)\s*:\s*([^;}]+)", line):
                found.setdefault(m.group(1), []).append((f, i, m.group(2).strip()))
    for name, sets in sorted(found.items()):
        if len(sets) == 1 and re.fullmatch(r"var\(--p-[\w-]+\)", sets[0][2]):
            f, i, value = sets[0]
            print(f"OWN NAME {f.relative_to(ROOT)}:{i}: {name} only names {value}; write {value} where it is used")
            bad += 1
    # and every var(--p-...) the app writes, in a stylesheet or a screen, is a colour of the palette (one Figma removed is caught here)
    for f in [f for f in sorted((ROOT / "app").glob("*.css")) if f != PALETTE_CSS] + sorted(SRC.rglob("*.js")):
        for i, line in enumerate(f.read_text().splitlines(), 1):
            for m in re.finditer(r"var\((--p-[\w-]+)\)", line):
                if m.group(1) not in defined:
                    print(f"UNKNOWN  {f.relative_to(ROOT)}:{i}: {m.group(1)} is not a palette colour (app/palette.css)")
                    bad += 1
    if not bad:
        print(f"The app's colours match Figma: {len(palette)} palette colours, {used} colours of the components, all from the palette.")
    bad += check_type(snap)
    if bad:
        print(f"{bad} to fix.")
    return 1 if bad else 0


def scale_of(font, weight=None):
    """the style set a text belongs to: from a Figma font ("Plus Jakarta Sans Bold", "Baloo Regular") or, in the app, a CSS weight"""
    font = str(font or "")
    if font.startswith("Baloo"):
        return "Baloo"
    if font.startswith("Pixelify"):
        return "Pixelify"
    if font.startswith("Plus Jakarta Sans"):
        return "Jakarta Bold" if font.endswith("Bold") else "Jakarta Medium" if font.endswith("Medium") else None
    if weight is not None:
        return "Jakarta Bold" if weight >= 700 else "Jakarta Medium"
    return None


def check_type(snap):
    """every text on the type scale of its font and weight (SCALES): in Figma (the snapshot's text layers) and in the app's Figma-sized
    screens (--fs: N in the markup and the CSS, font-size / font: calc(N * var(--u)) in the stylesheets, and the onboarding's at(..., N)).
    In the app a size is held to its weight's set when the weight is on the same line (font: 700 calc(...), font-weight: 500 beside an
    --fs, Baloo in the font); otherwise to the sizes of every style. Plus Jakarta Sans comes in Medium and Bold only, and QUARTZO is gone
    from the file (Baloo replaced it): a text in another weight, or in QUARTZO, fails too."""
    bad, sizes = 0, 0
    for cname, comp in sorted(snap["components"].items()):
        for layer in comp["layers"]:
            if layer["k"] != "text" or not isinstance(layer.get("size"), (int, float)):
                continue
            size = round(layer["size"], 2)
            # a text in more than one style (a bold run in a Medium 42 sentence) has each of them, joined by " + ", on its scale
            for font in str(layer.get("font", "")).split(" + "):
                kind = scale_of(font)
                if kind is None:
                    print(f"FONT     {cname}: '{layer['chars'][:30]}' is in {font}: the styles are Plus Jakarta Sans Medium and Bold, Baloo and Pixelify (QUARTZO is gone)")
                    bad += 1
                elif size not in SCALES[kind]:
                    print(f"TYPE     {cname}: '{layer['chars'][:30]}' is {kind} {size:g}, not a size of {kind} {sorted(SCALES[kind])} (Figma)")
                    bad += 1
    files = sorted(SRC.rglob("*.js")) + [p for p in sorted((ROOT / "app").glob("*.css"))]
    pat = re.compile(r"--fs:\s*([0-9.]+)|font-size:\s*calc\(([0-9.]+) \* var\(--u\)\)|font:\s*(\d+)\s+calc\(([0-9.]+) \* var\(--u\)\)|\bat\((?:[^(),]+,){4}\s*([0-9.]+)\)|font-size:\"?\s*\+\s*u\(([0-9.]+)\)")
    weight_pat = re.compile(r"font-weight:\s*(\d+)")
    for f in files:
        for i, line in enumerate(f.read_text().splitlines(), 1):
            for m in pat.finditer(line):
                size = float(m.group(1) or m.group(2) or m.group(4) or m.group(5) or m.group(6))
                sizes += 1
                weight = int(m.group(3)) if m.group(3) else None
                if weight is None:
                    w = weight_pat.search(line)
                    weight = int(w.group(1)) if w else None
                kind = "Baloo" if "Baloo" in line else scale_of("", weight) if weight is not None else None
                allowed = SCALES[kind] if kind else SCALE
                if size not in allowed:
                    print(f"TYPE     {f.relative_to(ROOT)}:{i}: text size {size:g}{' ' + kind if kind else ''}, not a size of {sorted(allowed)}")
                    bad += 1
    if not bad:
        print(f"Every text size is on the scale of its font and weight: the Figma components and {sizes} sizes in the app.")
    return bad

if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "diff":
        sys.exit(diff(sys.argv[2]))
    if len(sys.argv) == 2 and sys.argv[1] == "check":
        sys.exit(check())
    print(__doc__)
    sys.exit(2)
