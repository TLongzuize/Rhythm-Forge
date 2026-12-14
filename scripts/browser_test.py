#!/usr/bin/env python3
"""Browser-level smoke tests for the studio and isolated play screen."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, tempfile
URL = os.environ.get('RHYTHM_FORGE_URL', 'http://127.0.0.1:4173')
CHROMIUM = os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None)
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=CHROMIUM, args=['--no-sandbox','--no-proxy-server','--autoplay-policy=no-user-gesture-required'])
    page = browser.new_page(viewport={ 'width': 1440, 'height': 1000 })
    page.add_init_script("""
      // Read the browser's actual output delay for the timed input. Observe
      // the native context without substituting timings or a fake clock.
      if (window.AudioContext) window.AudioContext = new Proxy(window.AudioContext, {
        construct(target, args, newTarget) {
          const context = Reflect.construct(target, args, newTarget);
          if (args[0]?.latencyHint === 'interactive') window.__rfOutput = context;
          return context;
        }
      });
      window.__rfWorkerCreations = 0; window.__rfIndexedDbOpenAttempts = 0;
      if (window.Worker) window.Worker = new Proxy(window.Worker, { construct(target, args) { window.__rfWorkerCreations++; return Reflect.construct(target, args); } });
      if (window.IDBFactory) { const open = IDBFactory.prototype.open; IDBFactory.prototype.open = function(...args) { window.__rfIndexedDbOpenAttempts++; return open.apply(this, args); }; }
    """)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(f'console error: {msg.text}') if msg.type == 'error' else None)
    try:
        response = page.goto(URL, wait_until='domcontentloaded', timeout=20000)
    except Exception as exc:
        browser.close()
        raise SystemExit(f'Browser navigation failed before app assertions. Check RHYTHM_FORGE_URL and browser network policy. Target: {URL}. Cause: {exc}')
    assert response and response.status == 200, 'homepage did not return HTTP 200'
    page.get_by_role('button', name='Skip intro').click()
    page.locator('#rf-splash').wait_for(state='detached')
    page.locator('.osu-screen-home .lz-menu.open').wait_for(timeout=5000)

    def navigate(screen):
        page.locator(f'.lz-top [data-screen="{screen}"]:visible, .rf-mobile-menu [data-screen="{screen}"]:visible').first.click()

    def demo():
        navigate('library')
        if not page.locator('[data-action="demo"]:visible').count():
            page.locator('.lz-card').filter(has_text="NEON CIRCUIT").first.click()
        page.locator('[data-action="demo"]:visible').first.click()
        page.locator('[data-action="loader-start"]').click()
        page.locator('#game-canvas').wait_for(timeout=5000)

    demo()
    # Schedule the native press as soon as the canvas appears. The layout
    # checks require multiple round trips with software rendering. Keep all
    # of them in this same live session after the first judgement.
    # Hit the known first demo note (lane 4 at 1 second).
    page.evaluate("""() => {
      window.demoDelay = () => Math.min(.25,
        (window.__rfOutput?.outputLatency || 0) + (window.__rfOutput?.baseLatency || 0));
      window.demoInput = {armedAt: document.getElementById('global-audio').currentTime};
      document.addEventListener('keydown', event => {
        const mediaTime = document.getElementById('global-audio').currentTime;
        Object.assign(window.demoInput, {code: event.code, trusted: event.isTrusted,
          mediaTime, outputDelay: demoDelay(), fromTargetMs: (mediaTime - demoDelay() - 1) * 1000});
      }, {once: true, capture: true});
    }""")
    page.wait_for_function("""() => {
      const at = document.getElementById('global-audio').currentTime;
      if (at < 1 + demoDelay()) return false;
      window.demoInput.pollAt = at;
      return true;
    }""", polling=4, timeout=10000)
    page.keyboard.press('k')
    first_input = page.evaluate("window.demoInput")
    print('First demo input and scheduling', first_input, flush=True)
    assert first_input.get('trusted') and first_input.get('code') == 'KeyK', 'missing native K input'
    page.wait_for_function("document.querySelector('#last-judgement').textContent === 'MARVELOUS'", timeout=1000)
    assert page.locator('#last-judgement').inner_text().lower() == 'marvelous', 'input did not trigger expected hit judgement'
    assert page.locator('#rhythm-game').count() == 1, 'play session did not render in isolated full-screen shell'
    assert page.locator('.lz-top:visible, .rf-mobile-menu:visible, .app-footer, .game-song, #hud-combo, #judge-counts, [data-action="open-editor"]').count() == 0, 'studio chrome or unrelated HUD item leaked into gameplay'
    assert page.locator('#hud-score').count() == 1 and page.locator('#hud-accuracy').count() == 1 and page.locator('#last-judgement').count() == 1, 'score, accuracy, or live judgement missing'
    assert page.locator('.play-controls [data-action="toggle-mute"]').count() == 1
    assert page.locator('.play-controls [data-action="restart-game"]').count() == 1
    assert page.locator('.play-controls [data-action="pause-game"]').count() == 1
    assert page.locator('.play-controls [data-action="exit-game"]').count() == 1
    # The dedicated session should fill the viewport without changing its orientation.
    box = page.locator('#rhythm-game').bounding_box()
    assert box and abs(box['width'] - 1440) < 3 and abs(box['height'] - 1000) < 3, f'play shell did not fill the viewport: {box}'
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2 && document.documentElement.scrollHeight <= window.innerHeight + 2"), 'play screen scrolls beyond viewport'
    page.locator('[data-action="pause-game"]').click()
    assert page.get_by_role('heading', name='Paused').count() == 1, 'pause overlay failed'
    page.locator('.pause-overlay [data-action="resume-game"]').click()
    page.locator('#game-pause-overlay').wait_for(state='hidden')
    page.locator('.play-controls [data-action="exit-game"]').click()
    assert page.locator('.lz-top').is_visible() and not page.locator('#rhythm-game').count(), 'Exit did not return from the isolated play screen'
    # Editor remains a studio route; there is no editor link inside the play screen.
    navigate('editor')
    page.locator('#editor-canvas').wait_for(state='visible', timeout=5000)
    assert page.get_by_text('CHART EDITOR / NORMAL').count() == 1
    page.locator('#editor-canvas').click(position={'x': 70, 'y': 90})
    assert page.locator('.selected-note-panel').count() == 1, 'editor click did not select or add a note'
    page.locator('[data-action="undo"]').click()
    page.locator('[data-action="redo"]').click()
    with page.expect_download(timeout=5000) as download_info:
        page.locator('[data-action="export-chart"]').click()
    download = download_info.value
    assert download.suggested_filename.endswith('.json'), 'chart export did not create a JSON file'
    with tempfile.TemporaryDirectory() as temp_dir:
        exported_path = str(Path(temp_dir) / download.suggested_filename)
        download.save_as(exported_path)
        page.locator('[data-field="import-chart"]').set_input_files(exported_path)
        page.get_by_text(f"Imported {len(json.loads(Path(exported_path).read_text())['notes'])} notes.").wait_for(timeout=5000)
        assert page.get_by_text("CHART EDITOR / NORMAL").is_visible()
    # Generator is a real route; analysis and generation use the bundled original WAV.
    navigate('generator')
    page.locator('[data-action="choose-audio"] input').first.set_input_files(str(Path(__file__).resolve().parents[1] / 'public/audio/forge-demo.wav'))
    page.locator('.source-details').filter(has_text='forge-demo.wav').wait_for()
    assert page.locator('[data-engine="v2"]').get_attribute('aria-pressed') == 'true'
    page.locator('[data-action="analyze"]').click()
    page.locator('.gen-row').nth(3).wait_for(timeout=25000)
    assert page.locator('.gen-row b').all_text_contents() == ['easy', 'normal', 'hard', 'expert']
    assert all(int(row.split()[0]) > 0 for row in page.locator('.gen-row span').all_text_contents())
    assert page.locator('.gen-result [data-action="play-project"]').is_visible(), 'generated chart preview is missing'
    engine_runtime = page.evaluate("({ workers: window.__rfWorkerCreations, indexedDbOpenAttempts: window.__rfIndexedDbOpenAttempts })")
    assert engine_runtime['workers'] >= 2, f"expected analysis + generation Web Workers, got {engine_runtime}"
    assert engine_runtime['indexedDbOpenAttempts'] >= 1, f"IndexedDB was not exercised: {engine_runtime}"
    persisted_cache = page.evaluate("async () => { const dbs = await indexedDB.databases(); return dbs.map(x => x.name); }")
    assert 'rhythm-forge-analysis' in persisted_cache, f"analysis cache database missing: {persisted_cache}"
    assert 'rhythm-forge-feature-cache' in persisted_cache, f"feature chunk cache database missing: {persisted_cache}"
    cache_probe = page.evaluate("async () => { const mod = await import('/src/core.js'); const res = await fetch('/public/audio/forge-demo.wav'); const blob = await res.blob(); const file = new File([blob], 'forge-demo.wav', {type:'audio/wav'}); const before = window.__rfWorkerCreations; const a = await mod.analyzeAudioFile(file); return { bpm:a.bpm, before, after:window.__rfWorkerCreations, durationMs:a.durationMs }; }")
    assert cache_probe['after'] == cache_probe['before'], f"repeat analysis did not hit IndexedDB cache: {cache_probe}"
    assert cache_probe['durationMs'] > 1000, f"cached analysis invalid: {cache_probe}"
    # Scroll speed is a visible, persistent slider with a unit-correct value readout.
    navigate('settings')
    speed = page.locator('[data-setting="speed"][type="range"]')
    speed.fill('2.4')
    assert page.locator('#setting-speed-value').inner_text() == '2.40×', 'scroll speed readout did not update'
    page.locator('[data-setting="offset"]').fill('15')
    navigate('home')
    navigate('settings')
    assert page.locator('[data-setting="offset"]').input_value() == '15', 'timing offset did not persist'
    assert page.locator('[data-setting="speed"][type="range"]').input_value() == '2.4', 'scroll speed did not persist'
    # Test portrait and landscape viewports while in play: neither should rotate or overflow.
    page.set_viewport_size({'width':390,'height':844})
    demo()
    assert page.evaluate("window.innerWidth < window.innerHeight"), 'test viewport should remain portrait'
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2 && document.documentElement.scrollHeight <= window.innerHeight + 2"), 'portrait play screen overflowed the viewport'
    assert page.locator('.game-song, #hud-combo, #judge-counts').count() == 0
    page.locator('.play-controls [data-action="exit-game"]').click()
    page.set_viewport_size({'width':844,'height':390})
    demo()
    assert page.evaluate("window.innerWidth > window.innerHeight"), 'test viewport should remain landscape'
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2 && document.documentElement.scrollHeight <= window.innerHeight + 2"), 'landscape play screen overflowed the viewport'
    page.locator('.play-controls [data-action="exit-game"]').click()
    # End a separate run and verify that results still work.
    demo()
    # The audio element is shared across sessions. Wait for this run to
    # actually judge an input before seeking past most of the demo.
    page.locator('#rhythm-game[data-playback="playing"]').wait_for(timeout=10000)
    page.wait_for_function("document.querySelector('#global-audio').currentTime >= 0.98", timeout=10000)
    page.keyboard.press('k')
    page.wait_for_function("document.querySelector('#last-judgement').textContent !== 'READY'", timeout=1000)
    # A buffered WAV on a server without byte ranges can still have a
    # zero-length seekable interval. Chromium clamps a premature seek to 0.
    # Seek only inside a reported range, or play through to the final second.
    duration_ms = page.evaluate("""() => {
      const a = document.getElementById('global-audio');
      return Math.ceil(1000 * a.duration / a.playbackRate);
    }""")
    page.wait_for_function("""() => {
      const a = document.getElementById('global-audio');
      const target = a.duration - 1;
      if (a.ended || a.currentTime >= target) return true;
      for (let i = 0; i < a.seekable.length; i++) {
        if (a.seekable.start(i) <= target && target <= a.seekable.end(i)) {
          a.currentTime = target;
          return true;
        }
      }
      return false;
    }""", timeout=duration_ms)
    page.get_by_role('button', name='Watch replay', exact=True).wait_for(timeout=5000)
    assert page.locator('.osu-results').count() == 1, 'results screen did not render'
    if errors:
        raise AssertionError('Browser logged errors: ' + json.dumps(errors[:10], ensure_ascii=False))
    browser.close()
print('BROWSER TESTS PASSED: isolated gameplay HUD, no landscape lock, gameplay controls, live judgement, pause/resume/exit, editor, export/import, real analysis + generation Web Workers, IndexedDB analysis/feature caches and repeat-analysis cache hit, persistent speed slider, portrait and landscape viewports, results screen.')
