"""Build everything generated in this repo from its sources.

  python3 tools/build.py           the flows, the web-app page and the ticket film
  python3 tools/build.py --site    the same, then the published site in dist/ (what GitHub Pages serves)
  python3 tools/build.py --check   rebuild, then fail if a committed file changed (CI runs this)
  python3 tools/build.py --artifact [flow]   the site in dist/ as a Claude artifact, opening on that flow, and
                                   artifact-files.json: its files as publish_files takes them (README, "Sharing as an artifact")

Sources                                   Generated
tools/src/webapp.html, tools/src/kit.js ->  prototype/webapp-prototype.html: the real web app (app/) in a phone, with a flow's scenarios
                                          beside it (each entry of the website's Flows tab but the film)
tools/ticket-film/                   ->   prototype/tickets-film.html: the ticket film, played live by code (the Flows tab's Ticket film)
design-system/onboarding-flow.json   ->   app/src/core/onboarding-flow.js
design-system/cashout-flow.json      ->   app/src/core/cashout-flow.js
website/index.html and design-system/tokens.css are sources, written by hand; --site copies them into dist/.
"""
import base64, datetime, hashlib, json, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def P(*a): return os.path.join(ROOT, *a)
def read(p): return open(p, encoding='utf-8').read()
def write(p, s): open(p, 'w', encoding='utf-8').write(s)

GENERATED = ['app/src/core/onboarding-flow.js', 'app/src/core/cashout-flow.js', 'prototype/webapp-prototype.html', 'prototype/tickets-film.html']
FILM = 'tickets-film.html'   # the one section of the Flows page that is not the web app


def check_website_sections():
    """Every section of the website's Flows page frames the web app at the flow it is named after (data-page="referral":
    prototype/webapp.html?flow=referral). The flows themselves are the app's (startEmbed in app/src/main.js).
    The film's section (data-kind="film") is the exception: it frames prototype/tickets-film.html."""
    page = read(P('website', 'index.html'))
    found = re.findall(r'<section class="page proto-sec" data-page="([^"]+)"([^>]*)>.*?<iframe[^>]*src="([^"]+)"', page, re.S)
    if not found:
        sys.exit('website/index.html has no Flows sections (<section class="page proto-sec" data-page="..."> with an iframe).')
    for pg, attrs, src in found:
        if 'data-kind="film"' in attrs:
            if src != 'prototype/' + FILM:
                sys.exit('website/index.html: the film section "%s" frames %s; it must frame prototype/%s.' % (pg, src, FILM))
        elif src != 'prototype/webapp.html?flow=' + pg:
            sys.exit('website/index.html: the Flows section "%s" frames %s; it must frame prototype/webapp.html?flow=%s.' % (pg, src, pg))


# ---------- the web-app page ----------
def html_document(fragment):
    """The page's source is a fragment (title, styles, markup, script). Wrap it as a complete page: opened from disk
    without a doctype and a charset, a browser uses quirks mode and guesses the encoding (garbled text, 8 px of extra height)."""
    return ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            '<style>html,body{margin:0}</style>\n</head>\n<body>\n' + fragment + '\n</body>\n</html>\n')


def webapp_page():
    """prototype/webapp-prototype.html (dist/prototype/webapp.html): the real web app in a phone, with its debug menu beside it, for any
    flow the app's embed runs (?flow=onboarding). The page holds nothing about a flow: the app sends it its menu (app/src/core/embed.js)."""
    h = read(P('tools', 'src', 'webapp.html')).replace('{{kit_js}}', read(P('tools', 'src', 'kit.js')))
    left = re.findall(r'\{\{(\w+)\}\}', h)
    assert not left, 'tools/src/webapp.html: unfilled placeholders %s' % sorted(set(left))
    write(P('prototype', 'webapp-prototype.html'), html_document(h))


def film_page():
    """prototype/tickets-film.html: the ticket film and its player in one page that needs no other file (tools/ticket-film/README.md)."""
    d = P('tools', 'ticket-film')
    def b64(*a):
        with open(os.path.join(d, *a), 'rb') as f:
            return base64.b64encode(f.read()).decode()
    src = os.path.join(d, 'src')
    parts = {
        'fonts': '\n'.join('@font-face { font-family: "Inter Display"; font-weight: %d; src: url(data:font/woff2;base64,%s) format("woff2"); }'
                           % (w, b64('vendor', 'InterDisplay-%s-subset.woff2' % n)) for n, w in (('Medium', 500), ('SemiBold', 600), ('Bold', 700))),
        'css': read(os.path.join(d, 'player', 'player.css')),
        'sound': b64('sound.mp3'),
        'three': read(os.path.join(d, 'vendor', 'three.js')),
        'film': '\n'.join(read(os.path.join(src, n)) for n in sorted(os.listdir(src)) if n.endswith('.js')),
        'player': read(os.path.join(d, 'player', 'player.js')),
    }
    page = re.sub(r'\{\{(\w+)\}\}', lambda m: parts[m[1]], read(os.path.join(d, 'player', 'page.html')))
    write(P('prototype', FILM), page)


def site():
    """dist/: the home page at the root, the web-app page under prototype/, the installable app's manifest, icons and service worker,
    and the web app under app/, as GitHub Pages serves them."""
    out = P('dist')
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(os.path.join(out, 'prototype'))
    shutil.copyfile(P('website', 'index.html'), os.path.join(out, 'index.html'))
    shutil.copyfile(P('prototype', 'webapp-prototype.html'), os.path.join(out, 'prototype', 'webapp.html'))   # already a complete page: see html_document()
    shutil.copyfile(P('prototype', FILM), os.path.join(out, 'prototype', FILM))
    site_install(out)
    build_app(out)


def site_install(out):
    """The website's phone version as an installable app: website/manifest.webmanifest and website/icons/ as they are, and website/sw.js with
    its two "stamped" lines filled in: the pages under prototype/ (today the web-app page; the worker keeps them for offline use) and a hash
    of every file the app is made of, so a deploy that changes any of them changes sw.js and the phone installs the new worker."""
    with open(P('website', 'manifest.webmanifest'), encoding='utf-8') as f:
        manifest = json.load(f)
    for icon in manifest.get('icons', []):   # a wrong path would quietly make the app not installable
        if not os.path.isfile(P('website', icon['src'])):
            sys.exit('website/manifest.webmanifest lists %s, which is not in website/. Run `node tools/make_icons.js`.' % icon['src'])
    shutil.copyfile(P('website', 'manifest.webmanifest'), os.path.join(out, 'manifest.webmanifest'))
    shutil.copytree(P('website', 'icons'), os.path.join(out, 'icons'))
    protos = ['prototype/' + n for n in sorted(os.listdir(os.path.join(out, 'prototype')))]
    files = ['index.html', 'manifest.webmanifest'] + ['icons/' + n for n in sorted(os.listdir(os.path.join(out, 'icons')))] + protos
    h = hashlib.sha256()
    for rel in files:
        with open(os.path.join(out, rel), 'rb') as f:
            h.update(rel.encode() + b'\0' + f.read() + b'\0')
    with open(P('website', 'sw.js'), encoding='utf-8') as f:
        sw = f.read()
    sw, n1 = re.subn(r'^var VERSION = .*$', lambda m: 'var VERSION = %s;                    // stamped' % json.dumps(h.hexdigest()[:12]), sw, flags=re.M)
    sw, n2 = re.subn(r'^var PROTOTYPES = .*$', lambda m: 'var PROTOTYPES = %s;   // stamped: the pages under prototype/, as paths from this file' % json.dumps(protos), sw, flags=re.M)
    if (n1, n2) != (1, 1):
        sys.exit('website/sw.js has lost its `var VERSION = ...` or `var PROTOTYPES = ...` line: tools/build.py fills them in.')
    with open(os.path.join(out, 'sw.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(sw)


def build_info():
    """Which commit this build is made from, for the app to show (a + means there are changes that are not committed)."""
    def git(*a):
        r = subprocess.run(['git'] + list(a), cwd=ROOT, capture_output=True, text=True)
        return r.stdout.strip() if r.returncode == 0 else ''
    sha = git('rev-parse', '--short', 'HEAD')
    if not sha:
        return {'id': 'dev', 'date': ''}
    day = git('log', '-1', '--format=%cs', 'HEAD')
    try:
        d = datetime.date.fromisoformat(day); day = '%d %s' % (d.day, d.strftime('%b %Y'))
    except ValueError:
        day = ''
    return {'id': sha + ('+' if git('status', '--porcelain') else ''), 'date': day}


def build_app(out):
    """The app (app/) as dist/app/: its own page, manifest, worker and icons, the design tokens (tokens.css), which build it is as a module
    (src/build-info.js, for the debug menu), and sw.js with its two "stamped" lines: the app's files, and a hash of all of them, so a deploy
    that changes any file changes the worker."""
    dst = os.path.join(out, 'app')
    shutil.copytree(P('app'), dst, ignore=shutil.ignore_patterns('*.md'))
    shutil.copyfile(P('design-system', 'tokens.css'), os.path.join(dst, 'tokens.css'))
    os.makedirs(os.path.join(dst, 'assets', 'cashout'))
    # the info box's bulb (First cash out/Bulb, the Referral's info row), under its own name (the Storybook serves tools/assets/icons/ at
    # the same path)
    shutil.copyfile(P('tools', 'assets', 'icons', 'tip-bulb.png'), os.path.join(dst, 'assets', 'cashout', 'tip-bulb.png'))
    write(os.path.join(dst, 'src', 'build-info.js'), '/* generated by tools/build.py */\nexport const build = %s;\n' % json.dumps(build_info()))
    with open(P('app', 'manifest.webmanifest'), encoding='utf-8') as f:
        m = json.load(f)
    for icon in m.get('icons', []):   # a wrong path would quietly make the app not installable
        if not os.path.isfile(P('app', icon['src'])):
            sys.exit('app/manifest.webmanifest lists %s, which is not in app/. Run `node tools/make_icons.js`.' % icon['src'])
    files = sorted(os.path.relpath(os.path.join(d, f), dst).replace(os.sep, '/') for d, _, fs in os.walk(dst) for f in fs)
    files = [f for f in files if f != 'sw.js']
    shell = ['./'] + [f for f in files if f != 'index.html']
    h = hashlib.sha256()
    for rel in files:
        with open(os.path.join(dst, rel), 'rb') as f:
            h.update(rel.encode() + b'\0' + f.read() + b'\0')
    sw = read(P('app', 'sw.js'))
    for name, value, tail in (('VERSION', h.hexdigest()[:12], ''), ('SHELL', shell, ': the app\'s own files, as paths from this file')):
        sw, n = re.subn(r'^var %s = .*$' % name, lambda mo: 'var %s = %s;  // stamped%s' % (name, json.dumps(value), tail), sw, flags=re.M)
        if n != 1:
            sys.exit('app/sw.js has lost its `var %s = ...` line: tools/build.py fills it in.' % name)
    write(os.path.join(dst, 'sw.js'), sw)

# ---------- the flows: design-system/<name>-flow.json ----------
FLOW_KINDS = {'cashout': ('home', 'sheet', 'history')}   # a flow with states: the kinds its states are
FLOW_VARS = {'onboarding': ('n', 'game', 'time', 'cash', 'converted', 'left', 'goal', 'coin', 'bills'),   # all the app's: {coin} and {bills} are its pictures
             'cashout': ('amount', 'convert', 'wait', 'goal', 'left', 'coin', 'bills')}     # all the app's: the balance, the Home's Convert in time, the clock, the first cash out's minimum and what is left to it, the coin and the bills (pictures)


def flow_load(name='onboarding'):
    """design-system/<name>-flow.json, checked. What every flow with states (FLOW_KINDS) is checked for is here: its states (unique ids,
    a kind, a Figma node or null when the page does not draw it, where they go) and its phases (every state once). What only one flow has
    is checked by its own function below. The words, amounts and states are in the file; the layout is the app's."""
    W = 'design-system/%s-flow.json' % name
    f = json.load(open(P(W), encoding='utf-8'))
    def bad(msg): sys.exit('%s: %s' % (W, msg))
    if f['id'] != name: bad('id is "%s", the file name says "%s"' % (f['id'], name))

    byid = {}
    if name in FLOW_KINDS:
        kinds = FLOW_KINDS[name]
        ids = [x['id'] for x in f['states']]
        if len(set(ids)) != len(ids): bad('state ids are not unique: %s' % sorted({i for i in ids if ids.count(i) > 1}))
        byid = {x['id']: x for x in f['states']}
        for x in f['states']:
            where = 'state %s' % x['id']
            if x['kind'] not in kinds: bad('%s: kind "%s" is not one of %s' % (where, x['kind'], ', '.join(kinds)))
            if x['figma'] is not None and not re.fullmatch(r'\d+:\d+', x['figma']): bad('%s: figma "%s" is not a node id like 31599:1667 (or null)' % (where, x['figma']))
            for nx in x['next']:
                if nx['to'] not in byid: bad('%s: goes to "%s", which is not a state' % (where, nx['to']))
        placed = [i for ph in f['phases'] for i in ph['states']]
        if sorted(placed) != sorted(ids): bad('phases must list every state once: missing %s, extra %s' % (sorted(set(ids) - set(placed)), sorted(set(placed) - set(ids)) + sorted({i for i in placed if placed.count(i) > 1})))

    f = {'onboarding': _onboarding_checks, 'cashout': _cashout_checks}[name](f, bad, byid)
    def fill(v, path):   # what is left in {braces} has to be one the apps fill in
        if isinstance(v, str):
            for var in re.findall(r'\{(\w+)\}', v):
                if var not in FLOW_VARS[name]: bad('%s: {%s} is not one of %s' % (path, var, ', '.join('{%s}' % k for k in FLOW_VARS[name])))
            return v
        if isinstance(v, list): return [fill(x, path) for x in v]
        if isinstance(v, dict): return {k: x if k == 'about' else fill(x, '%s.%s' % (path, k)) for k, x in v.items()}   # 'about' explains the {braces}
        return v
    return fill(f, 'flow')


ONBOARDING_AT = ('start', 'done')   # where a scenario of the first cash out starts the onboarding (onboarding.start in app/src/core/onboarding.js)


def _onboarding_checks(f, bad, byid):
    """The onboarding's own (it has no states: the first cash out's scenarios start it): a cash amount for each task, the card's words for
    each, its sets of tasks, the goal the card's $5 stays under, and where each scenario starts the onboarding (ONBOARDING_AT)."""
    C = f['cash']
    card, n = C['card'], len(C['card']['tasks'])
    if not n or len(card['games']) != n: bad('cash.card: a game (or null) for each of the %d tasks' % n)
    if card['games'][0] is not None or not all(card['games'][1:]): bad('cash.card.games: the welcome bonus (the first) opens its reward, every task after it a game')
    if len(card['lines']) > n: bad('cash.card.lines: a coach line for a task at most')
    if not isinstance(card['set'], int) or card['set'] < 1 or n % card['set']: bad('cash.card.set: the tasks come in sets of %s, so their number (%d) is a whole number of sets' % (card['set'], n))
    if len(C['missions']) != n or min(C['missions']) <= 0: bad('cash.missions: one amount above 0 for each of the %d tasks' % n)
    if C['complete'] <= 0 or C['fly'] <= 0 or C['alerts']['amount'] <= 0 or C['convert']['coins'] <= 0 or C['convert']['cash'] <= 0: bad('cash: complete, fly, alerts.amount and convert are above 0')
    if sum(C['missions']) + C['complete'] + C['alerts']['amount'] >= C['goal']: bad('cash: the onboarding alone reaches the goal ($%s)' % C['goal'])
    for k, sc in C['scenarios'].items():
        if sc['at'] not in ONBOARDING_AT: bad('cash.scenarios.%s: at "%s" is not one of %s' % (k, sc['at'], ', '.join(ONBOARDING_AT)))
        if sc['notif'] not in ('ask', 'off', 'on'): bad('cash.scenarios.%s: notif is ask, off or on' % k)
        if sc['paid'] and sc['balance'] >= C['goal']: bad('cash.scenarios.%s: after the first cash out the balance starts again under the goal' % k)
    return f


CASHOUT_SHEETS = ('earned', 'empty', 'pending', 'success')
CASHOUT_VIEWS = ('home', 'sheet', 'history', 'success')


def cashout_key(at, sc):
    """Which state a moment of the cash-out flow is, as a short key. The web app (app/src/core/cashout.js, key()) works it out the same
    way from where the player is, so it can say which state that is; here every state has to have a key of its own."""
    v = at['view']
    if v == 'home': return 'home:' + ('money' if sc['balance'] > 0 else 'zero')
    if v == 'success': return 'success'
    if v == 'history': return 'history:' + ('paid' if sc['paid'] else 'none')
    if at.get('cashing'): return 'sheet:cashing'
    mode = ('limit' if sc['limit'] else 'earned') if sc['balance'] > 0 else 'pending' if sc['wait'] else 'empty'
    return 'sheet:' + mode


def _cashout_checks(f, bad, byid):
    """The cash-out's own: its scenarios, the four sheets, the history rows, and where each state is (a scenario and a view), which has
    to say which state it is without doubt, since the app goes the other way, from where the player is to the state."""
    for k, sc in f['scenarios'].items():
        where = 'scenario "%s"' % k
        if not sc.get('name'): bad('%s needs a name' % where)
        if sc['balance'] < 0: bad('%s: balance is 0 or more' % where)
        if not isinstance(sc['wait'], bool): bad('%s: wait is true or false (waiting on the Home\'s Converts in, which has the time)' % where)
        if not isinstance(sc['limit'], bool): bad('%s: limit is true or false' % where)
        if sc['limit'] and not sc['balance']: bad('%s: at the cap with nothing to cash out' % where)
        if sc['paid'] is not None and sc['paid'] <= 0: bad('%s: paid is null or the amount of the payout just made' % where)
    if tuple(f['sheets']) != CASHOUT_SHEETS: bad('sheets must be %s, in that order' % ', '.join(CASHOUT_SHEETS))
    for k, sh in f['sheets'].items():
        for field in ('eyebrow', 'amount', 'primary'):
            if not sh.get(field): bad('sheets.%s needs %s' % (k, field))
        if 'secondary' not in sh or sh['secondary'] == '': bad('sheets.%s: secondary is the second button\'s words, or null for none' % k)
        if sh['amount'] not in ('{amount}', '{wait}'): bad('sheets.%s: amount is {amount} or {wait}' % k)
    for i, e in enumerate(f['history']['entries']):
        if e['status'] not in f['history']['status']: bad('history entry %d: status "%s" is not one of %s' % (i, e['status'], ', '.join(f['history']['status'])))
        if e['amount'] <= 0: bad('history entry %d: amount must be above 0' % i)
    if 'pending' not in f['history']['status']: bad('history.status needs "pending": the payout just made is pending')
    keys = {}
    for x in f['states']:
        where = 'state %s' % x['id']
        at = x['at']
        if at.get('scenario') not in f['scenarios']: bad('%s: at.scenario "%s" is not a scenario' % (where, at.get('scenario')))
        if at.get('view') not in CASHOUT_VIEWS: bad('%s: at.view is one of %s' % (where, ', '.join(CASHOUT_VIEWS)))
        want = {'home': 'home', 'sheet': 'sheet', 'success': 'sheet', 'history': 'history'}[at['view']]
        if x['kind'] != want: bad('%s: a %s view is kind "%s"' % (where, at['view'], want))
        sc = f['scenarios'][at['scenario']]
        if at.get('cashing') and (at['view'] != 'sheet' or not sc['balance']): bad('%s: cashing out is on the sheet, with money to cash out' % where)
        if at['view'] == 'success' and not sc['paid']: bad('%s: the success sheet needs a scenario with a payout (paid)' % where)
        k = cashout_key(at, sc)
        if k in keys: bad('%s and %s are the same moment (%s): the app could not tell which one it is in' % (keys[k], x['id'], k))
        keys[k] = x['id']; x['key'] = k
    return f


def onboarding_flow():
    f = flow_load('onboarding')
    note = 'generated by tools/build.py from design-system/onboarding-flow.json: do not edit it, change the flow file and run `python3 tools/build.py`.'
    write(P('app', 'src', 'core', 'onboarding-flow.js'),
          '/* The onboarding flow: its copy and amounts, the cash onboarding and the first cash out, with their scenarios.\n   %s */\nexport const FLOW = %s;\n'
          % (note, json.dumps(f, indent=1, ensure_ascii=False)))


def cashout_flow():
    f = flow_load('cashout')
    note = 'generated by tools/build.py from design-system/cashout-flow.json: do not edit it, change the flow file and run `python3 tools/build.py`.'
    write(P('app', 'src', 'core', 'cashout-flow.js'),
          '/* The cash-out flow: its copy, amounts, history, timers, scenarios and states.\n   %s */\nexport const FLOW = %s;\n'
          % (note, json.dumps(f, indent=1, ensure_ascii=False)))


def artifact(flow):
    """dist/ as a Claude artifact: the site as --site writes it, opening on `flow` when the link has no #hash (the Claude app's
    pane drops it), and artifact-files.json at the root: every file of dist/ as publish_files takes it, its path in the artifact
    ("as") and on this computer ("path"). The artifact is the site itself, so it looks and plays like it."""
    out = P('dist')
    page = read(os.path.join(out, 'index.html'))
    if flow:
        flows = re.findall(r'<a href="#[\w-]+" data-sub="([\w-]+)"', page)
        if flow not in flows:
            sys.exit('No flow "%s" on the Flows tab. Its flows: %s' % (flow, ', '.join(flows)))
        first = 'var PROTO = document.querySelector("#protos .sublist a").getAttribute("data-sub");'
        if page.count(first) != 1:
            sys.exit('website/index.html has lost its `var PROTO = ...` line (the first flow): --artifact sets it.')
        page = page.replace(first, 'var PROTO = %s;   // the flow this artifact opens on (tools/build.py --artifact)' % json.dumps(flow))
        write(os.path.join(out, 'index.html'), page)
    files = sorted(os.path.relpath(os.path.join(d, n), out).replace(os.sep, '/')
                   for d, _, names in os.walk(out) for n in names if not n.startswith('.'))
    write(P('artifact-files.json'), json.dumps([{'as': f, 'path': os.path.join(out, *f.split('/'))} for f in files], indent=1) + '\n')
    print('artifact: %d files in artifact-files.json, opening on %s' % (len(files), flow or 'the first flow'))
    if len(files) > 256:
        print('publish_files takes 256 files a call: publish the first 256, then the rest to the same artifact (its slug and version).')


def build_all(with_site=False):
    onboarding_flow(); cashout_flow(); webapp_page(); film_page(); check_website_sections()
    if with_site: site()


if __name__ == '__main__':
    args = sys.argv[1:]
    build_all('--site' in args or '--artifact' in args)
    if '--artifact' in args:
        rest = args[args.index('--artifact') + 1:]
        artifact(rest[0] if rest and not rest[0].startswith('-') else None)
    if '--check' in args:
        r = subprocess.run(['git', 'status', '--porcelain', '--'] + GENERATED, cwd=ROOT, capture_output=True, text=True)
        if r.returncode:   # git could not say (no .git, "dubious ownership", ...): an empty answer would read as "up to date"
            sys.exit('--check needs a git checkout:\n' + r.stderr)
        if r.stdout.strip():
            sys.exit('Generated files are out of date. Run `python3 tools/build.py` and commit the result:\n' + r.stdout)
    print('built: the flows, the web-app page, the ticket film' + (', dist/' if '--site' in args or '--artifact' in args else ''))
