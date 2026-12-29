#!/usr/bin/env python3
"""Build a self-contained Full or Lite HTML from the production source."""
import base64
import json
import os
import re
from argparse import ArgumentParser
from html import escape
from pathlib import Path

standalone_targets = {
    'full': {'winter_media': True, 'winter_chartbook': True},
    'lite': {'winter_media': False, 'winter_chartbook': False},
}
parser = ArgumentParser(description=__doc__)
parser.add_argument('output', nargs='?', default='rhythm-forge.html')
parser.add_argument('--edition', choices=standalone_targets, default='full')
args = parser.parse_args()
target = standalone_targets[args.edition]
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
core=re.sub(r"^import [^\n]*\n",'',open('src/'+'core.js').read(),count=1,flags=re.M); app=open('src/'+'app.js').read(); css=open('src/styles.css').read()+open('src/osu.css').read()+open('src/rf-fix.css').read()+open('src/packs/manager.css').read()+open('src/lunar/lunar.css').read()+open('src/lunar/theme.css').read(); html=open('index.html').read()
edition_meta = '<meta name="rhythm-forge-edition" content="web" />'
assert html.count(edition_meta) == 1, 'Missing Web edition marker in index.html.'
html = html.replace(edition_meta, f'<meta name="rhythm-forge-edition" content="{args.edition}" />')
names=re.findall(r'^export (?:async )?(?:function|const|let|class) ([A-Za-z0-9_$]+)',core,re.M)
core=re.sub(r'^export (?=(?:async )?(?:function|const|let|class))','',core,flags=re.M)
core, disabled_workers = re.subn(r"worker\s*=\s*new Worker\(new URL\('./analysis-worker\.js',\s*import\.meta\.url\),\s*\{\s*type:\s*'module'\s*\}\);", "throw Error('worker disabled');", core)
assert disabled_workers == 1, 'Could not disable the analysis Worker for the standalone artifact.'
# Flattened module imports must be rebound from the core namespace. In particular,
# tempomap.js imports inferTempo even though app.js does not; omitting that binding
# produces a runtime ReferenceError only in the single-file build.
core_imports = []
for module_path in ['app.js','genclient.js','tempomap.js','compose.js','smartgen.js','rfgen-v2.js']:
    module_source = open('src/'+module_path).read()
    for match in re.finditer(r"import \{([^}]*)\} from './core\.js';", module_source):
        for item in match.group(1).split(','):
            item = item.strip()
            if not item: continue
            local_name = item.split(' as ')[-1].strip()
            if local_name not in core_imports: core_imports.append(local_name)
# Keep inferTempo last for the standalone smoke-test contract and make the
# generated dependency preamble easy to inspect.
if 'inferTempo' in core_imports:
    core_imports.remove('inferTempo')
    core_imports.append('inferTempo')
imp = ','.join(core_imports)
missing_core_exports = [name for name in core_imports if name not in names]
assert not missing_core_exports, f'Missing core exports in standalone bundle: {missing_core_exports}'
mods=''.join(re.sub(r"^export (?=(?:async )?(?:function|const|let|class))",'',re.sub(r"^import [^\n]*\n",'',open('src/'+f).read(),flags=re.M),flags=re.M)+'\n' for f in ['tempomap.js','beatgrid.js','patterns.js','difficulty.js','compose.js','sections.js','quality-extra.js','autofix.js','genclient.js','rfgen-v2.js']); tm=''
tm0=open('src/'+'tempomap.js').read(); tm=re.sub(r"^import [^\n]*\n","",tm,flags=re.M); tm=re.sub(r'^export (?=(?:async )?(?:function|const|let|class))','',tm,flags=re.M)
sg=open('src/'+'smartgen.js').read(); sg=re.sub(r"^import [^\n]*\n","",sg,flags=re.M); sg=re.sub(r'^export (?=(?:async )?(?:function|const|let|class))','',sg,flags=re.M)
score_source=open('src/'+'score-v2.js').read(); score_exports=re.findall(r'^export (?:async )?(?:function|const|let|class) ([A-Za-z0-9_$]+)',score_source,re.M)
score=re.sub(r'^export (?=(?:async )?(?:function|const|let|class))','',score_source,flags=re.M)
performance_source=open('src/'+'performance-analysis.js').read(); performance_exports=re.findall(r'^export (?:async )?(?:function|const|let|class) ([A-Za-z0-9_$]+)',performance_source,re.M)
performance=re.sub(r"^import \{[^}]*\} from './score-v2\.js';\n","",performance_source,count=1,flags=re.M)
performance=re.sub(r'^export (?=(?:async )?(?:function|const|let|class))','',performance,flags=re.M)
# Embed a real classic Worker for file://. Its private scope isolates the V3
# modules from the historical flattened application namespace.
def flatten_v3(path):
    source = open('src/'+'v3/'+path+'.js').read()
    source = re.sub(r"^import[ \t]+\{[^}]*\}[ \t]+from[ \t]+['\"][^'\"]+['\"];[ \t]*\n", '', source, flags=re.M)
    assert not re.search(r'^import\s', source, flags=re.M), f'Cannot flatten imports in v3/{path}.js.'
    return re.sub(r'^export ', '', source, flags=re.M)

# Use the same core chart validator in the offline worker as the module worker.
# Scope the core privately so its helpers cannot collide with V3 modules.
worker_core = "const validateChart=(()=>{\n" + core + "\nreturn validateChart;})();\n"
worker_source = worker_core + '\n'.join(flatten_v3(m) for m in ['resample','timing','effort','groove','strike','intonation','attack-spectrum','pulse','recovery','sustain','timeline','composer','quality','arrangement','engine','worker'])
client_source = '\n'.join(flatten_v3(m) for m in ['mp3','playback','client'])
worker_factory = "return new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });"
assert worker_factory in client_source
client_source = client_source.replace(worker_factory, "const url = URL.createObjectURL(new Blob([" + json.dumps(worker_source) + "],{type:'text/javascript'})); try { return new Worker(url); } finally { URL.revokeObjectURL(url); }")
mods += '\nconst {runV3,prepareV3Playback}=(()=>{\n'+client_source+'\nreturn {runV3,prepareV3Playback};})();\n'
app=app.replace("import { runV3, prepareV3Playback } from './v3/client.js';","")
app=app.replace("import { V2_MODES as MODES } from './rfgen-v2.js';","").replace("import { generateAllRfV2Async, generateRfV2Async, generateV1Async } from './genclient.js';","")
app=re.sub(r"^import \{[^}]*\} from './core\.js';\n","",app,count=1,flags=re.M|re.S)
app=re.sub(r"^import \{[^}]*\} from './score-v2\.js';\n","",app,count=1,flags=re.M|re.S)
app=re.sub(r"^import \{[^}]*\} from './performance-analysis\.js';\n","",app,count=1,flags=re.M|re.S)
# Keep the demo out of the executable source. On WebKit the large literal
# cost more time to compile than the rest of the application combined.
app=app.replace("const AUDIO_DEMO = './public/audio/forge-demo.wav';", """const DEMO_BLOB=(()=>{
  const asset=document.getElementById('rf-demo-audio');
  const encoded=asset.dataset.bytes;
  asset.remove();
  if (Uint8Array.fromBase64) return new Blob([Uint8Array.fromBase64(encoded)],{type:'audio/wav'});
  const data=atob(encoded), bytes=new Uint8Array(data.length);
  for(let i=0;i<data.length;i++) bytes[i]=data.charCodeAt(i);
  return new Blob([bytes],{type:'audio/wav'});
})();
const AUDIO_DEMO=URL.createObjectURL(DEMO_BLOB);""")
assert 'DEMO_BLOB' in app
app=app.replace("await fetch(AUDIO_DEMO)","({ok:true,status:200,blob:async()=>DEMO_BLOB})")
b64=base64.b64encode(open('public/audio/forge-demo.wav','rb').read()).decode()
cache=re.sub(r"^export (?=(?:async )?(?:function|const|let|class))",'',open('src/'+'cache.js').read(),flags=re.M)
mods=mods.replace("new Worker(new URL('./gen-worker.js', import.meta.url), { type: 'module' })","(()=>{throw Error('worker disabled')})()")
assert 'import.meta' not in mods
autoplay = re.sub(r'^import [^\n]*\n', '', open('src/'+'autoplay.js').read(), flags=re.M)
autoplay = re.sub(r'^export ', '', autoplay, flags=re.M)
app = app.replace("import { planAutoplay, planReplay } from './autoplay.js';", '')
def flatten_feature(path, replacement=None):
    source = re.sub(r'^import [^\n]*\n', '', open('src/'+path).read(), flags=re.M)
    source = re.sub(r"^export \{[^}]*\} from '[^']+';\n", '', source, flags=re.M)
    symbols = re.findall(r'^export (?:async )?(?:function|const|let|class) ([A-Za-z0-9_$]+)', source, re.M)
    service = re.sub(r'^export ', '', source, flags=re.M)
    if replacement:
        factory, worker = replacement
        assert factory in service, f'{path} worker factory not found.'
        service = service.replace(factory, worker)
    names = ','.join(symbols)
    return f'const {{{names}}}=(()=>{{\n{service}\nreturn {{{names}}};\n}})();\n'

save_worker_source = (
    worker_core + f"const {{{','.join(score_exports)}}}=(()=>{{\n{score}\nreturn {{{','.join(score_exports)}}};}})();\n"
    + ''.join(flatten_feature(path) for path in ['rf-accounts.js', 'rf-save.js', 'rf-points.js', 'rf-progression.js', 'packs/winter-data.js', 'rf-winter.js', 'lunar/story.js', 'lunar/release-assets.js', 'lunar/event.js', 'rf-save-data.js'])
    + re.sub(r'^import [^\n]*\n', '', open('src/'+'rf-save-worker.js').read(), flags=re.M)
)
save_worker_factory = "worker = new Worker(new URL('./rf-save-worker.js', import.meta.url), { type: 'module' });"
save_worker_blob = "const url=URL.createObjectURL(new Blob([" + json.dumps(save_worker_source) + "],{type:'text/javascript'})); try { worker=new Worker(url); } finally { URL.revokeObjectURL(url); }"
feature_paths = ['rf-edition.js', 'playback-session.js', 'generation-manager.js', 'rf-accounts.js',
                 'rf-save.js', 'rf-points.js', 'rf-progression.js', 'packs/winter-data.js', 'rf-winter.js', 'rf-account-ui.js',
                 'lunar/story.js', 'lunar/release-assets.js', 'lunar/event.js', 'lunar/boss.js', 'lunar/credits.js', 'lunar/portraits.js', 'lunar/interface.js', 'rf-save-data.js', 'rf-save-merge.js', 'rf-save-client.js', 'rf-winter-ui.js', 'winter-charts.js', 'rf-practice.js', 'packs/format.js', 'packs/save-content.js', 'rf-save-ui.js', 'packs/registry.js', 'packs/official.js', 'packs/manager-ui.js']
# Store media outside executable JavaScript. Once an asset is requested, its
# local object URL replaces the original encoded text.
winter_assets = []
winter_dir = Path('public/winter')
if target['winter_media']:
    recordings = json.loads((winter_dir / 'recordings.json').read_text())
    tracks = [entry['file'] for entry in recordings]
    scenes = ['expedition.jpg', 'frost-warden.jpg', *(f'stage-{Path(track).stem}.jpg' for track in tracks)]
    assets = {**dict.fromkeys(tracks, 'audio/mpeg'), **dict.fromkeys(scenes, 'image/jpeg')}
    for file, mime in sorted(assets.items()):
        encoded = base64.b64encode((winter_dir / file).read_bytes()).decode('ascii')
        winter_assets.append(f'<div hidden id="rf-asset-{escape(file)}" data-mime="{mime}" data-bytes="{encoded}"></div>')
winter_asset_source = "return new URL('./public/winter/' + file, document.baseURI).href;"
winter_asset_wrapper = "return loadWinterAsset(file);"
winter_loader = """const loadWinterAsset=(()=>{
  const urls=new Map();
  return file=>{
    if(urls.has(file))return urls.get(file);
    const asset=document.getElementById('rf-asset-'+file);
    if(!asset)return '';
    const encoded=asset.dataset.bytes;
    const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),char=>char.charCodeAt(0));
    const url=URL.createObjectURL(new Blob([bytes],{type:asset.dataset.mime}));
    urls.set(file,url);
    asset.remove();
    return url;
  };
})();
"""
feature_modules = winter_loader if target['winter_media'] else ''
for path in feature_paths:
    if path == 'rf-save-client.js':
        feature_modules += flatten_feature(path, (save_worker_factory, save_worker_blob))
    elif path == 'rf-winter.js':
        asset_lookup = winter_asset_wrapper if target['winter_media'] else "return '';"
        feature_modules += flatten_feature(path, (winter_asset_source, asset_lookup))
    elif path == 'winter-charts.js':
        if not target['winter_chartbook']:
            feature_modules += 'const WINTER_CHARTS = Object.freeze({});\n'
            continue
        # Avoid compiling a multi-megabyte object literal in WebKit. One
        # inert record per song bounds the parser's largest text node.
        source = Path('src/winter-charts.js').read_text()
        records = json.loads(source.split('export const WINTER_CHARTS = ', 1)[1].strip().removesuffix(';'))
        for key, charts in records.items():
            # Store each note's ordered field names once per shape. The
            # player still receives the original objects, including absent
            # optional keys and the original order used by saved charts.
            shapes = {}
            for chart in charts.values():
                chart['notes'] = [
                    [shapes.setdefault(tuple(note), len(shapes)), *note.values()]
                    for note in chart['notes']
                ]
            payload = json.dumps([key, charts, list(shapes)], separators=(',', ':')).replace('<', r'\u003c')
            winter_assets.append(f'<script type="application/json" class="rf-chart-data">{payload}</script>')
        feature_modules += """const WINTER_CHARTS = Object.fromEntries(
  Array.from(document.querySelectorAll('script.rf-chart-data'), element => {
    const [key, charts, shapes] = JSON.parse(element.textContent);
    element.remove();
    for (const chart of Object.values(charts)) {
      chart.notes = chart.notes.map(row => {
        const fields = shapes[row[0]], note = {};
        for (let i = 0; i < fields.length; i++) note[fields[i]] = row[i + 1];
        return note;
      });
    }
    return [key, charts];
  })
);
"""
    else:
        feature_modules += flatten_feature(path)
for path in feature_paths:
    app = re.sub(r"^import \{[^}]*\} from './" + re.escape(path) + r"';\n", '', app, flags=re.M)
demo_asset = f'<div hidden id="rf-demo-audio" data-bytes="{b64}"></div>'
script=f"{cache}\nconst RF=(()=>{{\n{core}\nreturn {{{','.join(names)}}};\n}})();\nconst {{{imp}}}=RF;\n{mods}\n{sg}\nconst RFScore=(()=>{{\n{score}\nreturn {{{','.join(score_exports)}}};\n}})();\nconst {{{','.join(score_exports)}}}=RFScore;\nconst RFPerformance=(()=>{{\nconst {{SCORE_V2_JUDGEMENT_VALUES}}=RFScore;\n{performance}\nreturn {{{','.join(performance_exports)}}};\n}})();\nconst {{{','.join(performance_exports)}}}=RFPerformance;\n{autoplay}\n{feature_modules}\n{app}"
font_licenses = []
for filename, license_name in [('orbitron-latin.woff2', 'orbitron-OFL.txt'), ('nunito.woff2', 'nunito-OFL.txt')]:
    font_path = '../public/fonts/' + filename
    assert font_path in css, f'The standalone stylesheet must reference the bundled font {filename}.'
    with open('public/fonts/' + filename, 'rb') as font:
        encoded = base64.b64encode(font.read()).decode('ascii')
    css = css.replace(font_path, f'data:font/woff2;base64,{encoded}')
    with open('public/fonts/' + license_name, encoding='utf-8') as license_file:
        font_licenses.append(license_file.read())
credits = font_licenses
if target['winter_media']:
    credits.append((winter_dir / 'CREDITS.txt').read_text(encoding='utf-8'))
css = '/*\n' + '\n\n'.join(credits) + '\n*/\n' + css
html=html.replace('<link rel="stylesheet" href="./src/styles.css" />',f'<style>{css}</style>')
html=html.replace('<link rel="stylesheet" href="./src/osu.css" />','').replace('<link rel="stylesheet" href="./src/rf-fix.css" />','')
html=html.replace('<link rel="stylesheet" href="./src/packs/manager.css" />','')
html=html.replace('<link rel="stylesheet" href="./src/lunar/lunar.css" />','').replace('<link rel="stylesheet" href="./src/lunar/theme.css" />','')
html=re.sub(r'<link rel="preconnect"[^>]*>','',html)
html=re.sub(r'<link href="https://fonts\.googleapis\.com/[^>]*>','',html)
html=re.sub(r'<link rel="preconnect"[^>]*>','',html)
# All module imports/exports are flattened above, so a classic inline script is
# more compatible with direct file:// opening on desktop and mobile browsers.
assert not re.search(r'^\s*import\s+\{?.*?from\s+["\']', script, re.M), 'Unresolved module import in standalone script.'
assert not re.search(r'^\s*export\s+', script, re.M), 'Unresolved module export in standalone script.'
boot = '<div id=\"root\"><div class=\"rf-boot-fallback\"><b>Rhythm Forge</b><span>Starting your rhythm workspace…</span></div></div>'
html=html.replace('<div id=\"root\"></div>',boot)
html=html.replace('</head>','<style>.rf-boot-fallback{min-height:100vh;display:grid;align-content:center;justify-items:center;gap:12px;background:radial-gradient(ellipse at 50% 35%,#24163a,#090b11 70%);color:#f5f2ff;font:600 16px system-ui}.rf-boot-fallback b{font-size:clamp(28px,6vw,54px);letter-spacing:-.04em}.rf-boot-fallback span{font-size:13px;color:#a9a1bc}</style>\n</head>')
html = html.replace('<script type="module" src="./src/app.js"></script>',
    '\n'.join([*winter_assets, demo_asset]) + '\n<script>\n' + script.replace('</script', '<\\/script') + '\n</script>')
Path(args.output).write_text(html, encoding='utf-8')
