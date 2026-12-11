"""Run an isolated production-origin smoke check in native Safari."""
import json
import queue
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

root = Path(__file__).resolve().parents[1] / 'dist'
completed = queue.Queue()
page = '''<!doctype html><meta charset="utf-8"><title>Rhythm Forge native Safari QA</title>
<p id="status">Checking the local build…</p><iframe src="/index.html" style="width:100%;height:85vh;border:0"></iframe>
<script>
window.addEventListener('load',async()=>{
 const result={ ua:navigator.userAgent };
 try{
  const d=document.querySelector('iframe').contentDocument;
  if(!d)throw Error('Safari could not open the test build.');
  const wait=async fn=>{
   for(let i=0;i<180;i++){const value=fn();if(value)return value;await new Promise(resolve=>setTimeout(resolve,100));}
   throw Error('The expected app state did not appear.');
  };
  await wait(()=>d.getElementById('rf-splash-hint')?.textContent==='Click the logo to start');
  result.started=true;
  d.getElementById('rf-splash-logo').click();
  (await wait(()=>d.querySelector('[data-action="dismiss-winter"]'))).click();
  const events=d.querySelector('header [data-screen="events"]');
  if(events){
   events.click();
   const winter=await wait(()=>d.querySelector('.rf-event-card[data-event-id="winter-forge-2026"] button[data-screen="winter"]'));
   winter.click();
  }else d.querySelector('header [data-screen="winter"]').click();
  const map=await wait(()=>d.querySelector('.winter-map'));
  const url=d.defaultView.getComputedStyle(map).backgroundImage.match(/url\\(["']?([^"')]+)/)?.[1];
  const image=new Image();image.src=url;await image.decode();
  result.eventArtwork=image.naturalWidth;
  const {accountUuid}=await import('/src/rf-accounts.js');
  const {encodeRfSave,decodeRfSave}=await import('/src/rf-save.js');
  const accountId=accountUuid(), now=Date.now();
  const saveDoc={manifest:{protocolVersion:'1.0',minimumReader:'1.0',gameVersion:'0.4.0-dev',accountId,
    saveId:accountUuid(),deviceId:accountUuid(),parents:[],revision:1,createdAt:now,updatedAt:now,
    saveType:'account',moduleVersions:{identity:1}},modules:{identity:{version:1,data:{id:accountId}}}};
  const password='native browser fixture';
  const blob=await encodeRfSave(saveDoc,{password});
  result.encryptedRoundTrip=(await decodeRfSave(blob,{password})).manifest.accountId===accountId;
  result.mp3=documentThisCanPlay();
  function documentThisCanPlay(){return !!d.createElement('audio').canPlayType('audio/mpeg');}
  if(!result.encryptedRoundTrip||!result.mp3)throw Error('Safari media or cryptography capability was missing.');
 }catch(error){result.failure=error.message;}
 document.getElementById('status').textContent=result.failure||'Native Safari smoke check passed.';
 await fetch('/qa-result',{method:'POST',body:JSON.stringify(result)});
});
</script>'''


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path != '/qa':
            return super().do_GET()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write(page.encode())

    def do_POST(self):
        if self.path != '/qa-result':
            self.send_error(404)
            return
        payload = json.loads(self.rfile.read(min(8192, int(self.headers['Content-Length']))))
        self.send_response(200)
        self.end_headers()
        completed.put(payload)


with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=root)) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    subprocess.run(['open', '-a', 'Safari', f'http://127.0.0.1:{server.server_port}/qa'], check=True, timeout=10)
    try:
        result = completed.get(timeout=40)
    except queue.Empty as error:
        raise SystemExit('Native Safari did not report ready within 40 seconds.') from error
    print(json.dumps(result), flush=True)
    if result.get('failure'):
        raise SystemExit(1)
