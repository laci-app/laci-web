// Jalankan `npm run build` dulu, lalu: node uji.mjs [cek|isi|berat|foto] <port> [folder]. Membuka dist/ di Edge tanpa layar, profil kosong.
//   cek    aturan gerak tiap adegan
//   isi    pembuka, roda tetikus, tautan, dan panduan
//   berat  frame lambat per adegan di prosesor 4x lebih lambat (jalankan sendirian); berat <port> . hp untuk ukuran HP
//   foto   gambar tiap adegan ke [folder]
import { spawn } from 'node:child_process'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { preview } from 'astro';
const [mode = 'cek', port = 9336, folder = tmpdir(), pilih] = process.argv.slice(2), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await preview({ root: import.meta.dirname, logLevel: 'error', server: { port: +port + 1000 } }), url = `http://localhost:${server.port}/`;
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--no-first-run', '--remote-debugging-port=' + port, '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'uji')), 'about:blank']);
// Edge tidak boleh tertinggal, juga kalau ujinya macet.
process.on('exit', () => edge.kill()); setTimeout(() => { console.log('KELAMAAN'); process.exit(2); }, 150000);
let tabs; for (let i = 0; i < 100 && !tabs; i++) { await wait(250); tabs = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).catch(() => null); }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0, galat = 0, gagal = 0; const open = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)(d.result ?? {}); open.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') { galat++; if (!diam) console.log('GALAT', d.params.exceptionDetails.exception?.description?.slice(0, 200)); } };
let diam = false;
const cdp = (method, params = {}) => new Promise((r) => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) { gagal++; console.log('GALAT UJI', r.exceptionDetails.exception?.description?.slice(0, 200), e.slice(0, 80)); } return r.result?.value; };
const layar = (w, h) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
const media = (tenang, gelap) => cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: tenang ? 'reduce' : 'no-preference' }, { name: 'prefers-color-scheme', value: gelap ? 'dark' : 'light' }] });
const buka = async (jalan = '') => { await cdp('Page.navigate', { url: url + jalan }); for (let i = 0; i < 30; i++) { await wait(150); if ((await run('document.readyState')) === 'complete') break; } await wait(700); };
// Gulir ke bagian f (0 sampai 1) dari sebuah adegan, di dalam layarnya yang diam.
const ke = (s, f = 0) => run(`(()=>{const e=document.querySelector('${s}'),r=e.getBoundingClientRect();scrollTo(0,r.top+scrollY+Math.max(0,r.height-innerHeight)*${f})})()`);
const cek = (n, ok, k = '') => { if (!ok) gagal++; console.log(ok ? 'LULUS' : 'GAGAL', n, k); };
for (const d of ['Page', 'Runtime', 'Network']) await cdp(d + '.enable'); await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });

  const TAMPAK = (s) => run(`JSON.stringify([...document.querySelectorAll(${JSON.stringify(s)})].filter(e=>{for(let x=e;x;x=x.parentElement){const c=getComputedStyle(x);if(c.opacity<.95||c.visibility=='hidden'||c.display=='none')return true}}).map(e=>e.textContent.slice(0,20)))`);
if (mode === 'foto') {
  const RENCANA = { laptop: [1396, 625, 0, [['.telusur', 0.02], ['.telusur', 0.2], ['.telusur', 0.45], ['.telusur', 0.55], ['.telusur', 0.68], ['.telusur', 0.95], ['.laju', 0], ['.laju', 0.12], ['.laju', 0.3], ['.laju', 0.42], ['.laju', 0.55], ['.laju', 0.95]]], gelap: [1920, 1000, 1, [['.telusur', 0.2], ['.telusur', 0.95], ['.laju', 0.05], ['.laju', 0.55]]], hp: [390, 844, 0, [['.telusur', 0.2], ['.telusur', 0.58], ['.telusur', 0.95], ['.laju', 0.05], ['.laju', 0.3], ['.laju', 0.95]]] };
  const [w, h, g, titik] = RENCANA[pilih ?? 'laptop']; await layar(w, h); await media(0, g); await buka();
  for (const [i, [s, f]] of titik.entries()) { await ke(s, f); await wait(1300); const p = await cdp('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(folder, `${pilih ?? 'laptop'}-${i}.png`), Buffer.from(p.data, 'base64')); }
} else if (mode === 'berat') {
  // `hp` sebagai kata terakhir: layar HP yang rapat, prosesor 6x lebih lambat.
  const hp = pilih === 'hp'; await cdp('Emulation.setDeviceMetricsOverride', hp ? { width: 390, height: 844, deviceScaleFactor: 2.75, mobile: true } : { width: 1396, height: 625, deviceScaleFactor: 1, mobile: false }); if (hp) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true }); await media(0);
  for (const kali of [1, 2]) {
    await buka(); await cdp('Emulation.setCPUThrottlingRate', { rate: hp ? 6 : 4 });
    const H = JSON.parse(await run(`new Promise(ok=>{const B=['.lemari','.telusur','.laju','.teken','.lima','.lengkap','.kirim','.tema','.akhir'].map(q=>{const e=document.querySelector(q),r=e.getBoundingClientRect();return[q,r.top+scrollY-innerHeight/2]}),H={};let l=performance.now(),y=0;const m=document.documentElement.scrollHeight-innerHeight;(function t(n){const d=n-l;l=n;const h=H[B.findLast(b=>y>=b[1])?.[0]??'.lemari']??=[0,0,0];h[0]++;h[1]+=d>50;h[2]=Math.max(h[2],Math.round(d));y+=26;scrollTo(0,y);y<m?requestAnimationFrame(t):ok(JSON.stringify(H))})(l)})`));
    await cdp('Emulation.setCPUThrottlingRate', { rate: 1 });
    const n = Object.values(H), f = n.reduce((a, b) => a + b[0], 0), l = n.reduce((a, b) => a + b[1], 0);
    cek(`putaran ${kali}: frame > 50ms maksimal 5%`, l / f <= 0.05, `${l}/${f}  ` + Object.entries(H).map(([k, v]) => `${k} ${v[1]}/${v[0]} maks ${v[2]}`).join('  '));
  }
} else if (mode === 'isi') {
  await media(0); await layar(1396, 625); await buka(); let k;
  for (const [w, h] of [[1396, 625], [390, 844]]) {
    await layar(w, h); await run('sessionStorage.clear()'); await buka(); await wait(2600);
    k = await run(`(()=>{const b=[...document.querySelectorAll('.terbang')].filter(e=>e.offsetParent),t=[...document.querySelectorAll('.lemari h1,.lemari .pengantar,.lemari .tombol')].map(e=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect()});return JSON.stringify([getComputedStyle(document.querySelector('.tirai')).visibility,b.length,b.filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||t.some(q=>q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top)}).map(e=>e.textContent),document.querySelectorAll('.lemari h1 *').length])})()`);
    cek(`pembuka ${w}: tirai hilang, file tidak menutupi tulisan`, k === JSON.stringify(['hidden', w > 1000 ? 10 : 4, [], 0]) && (await TAMPAK('.lemari-isi,.lemari h1,.lemari .pengantar,.lemari .tombol')) === '[]', k);
  }
  await layar(1396, 625); await buka(); cek('pembuka hanya sekali per kunjungan', (await run(`getComputedStyle(document.querySelector('.tirai')).display`)) === 'none');
  // Titik henti: roda sekeras apa pun maju tepat satu, dan semuanya kebagian.
  const roda = (dy) => cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 700, y: 300, deltaX: 0, deltaY: dy }), titik = JSON.parse(await run('JSON.stringify(HENTI())')), Y = () => run('Math.round(scrollY)');
  const diam = async () => { let a = -1, b = await Y(); for (let i = 0; i < 40 && a !== b; i++) { a = b; await wait(110); b = await Y(); } return b; }, tombol = async (key, code = key) => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: { ArrowDown: 40, ArrowUp: 38, PageDown: 34, Home: 36, End: 35, ' ': 32 }[key] }); };
  const jejak = [await Y()];
  for (let n = 1; n < 6; n++) { for (let i = 0; i < 12; i++) await roda(480); jejak.push(await diam()); await wait(330); }
  cek('roda digulir keras: maju satu titik setiap kali', jejak.every((y, i) => Math.abs(y - titik[i]) < 3), jejak.join(' ') + ' dari ' + titik.slice(0, 6).join(' '));
  // Touchpad: sentakan kuat dengan sisa laju yang mengecil selama hampir dua detik.
  for (let v = 220; v > 1; v *= 0.955) { await roda(Math.round(v)); await wait(12); } cek('sisa laju touchpad tidak melompati titik', Math.abs((await diam()) - titik[6]) < 3, await Y()); await wait(330);
  await roda(-480); cek('gulir balik: mundur satu titik', Math.abs((await diam()) - titik[5]) < 3); await wait(330);
  const lewat = []; for (let n = 6; n < titik.length; n++) { await tombol(n % 2 ? 'ArrowDown' : n % 4 ? 'PageDown' : ' '); lewat.push(await diam()); await wait(60); }
  cek(`keyboard: semua ${titik.length} titik sampai footer`, lewat.every((y, i) => Math.abs(y - titik[i + 6]) < 3), lewat.join(' ')); await tombol('Home'); cek('Home ke atas', (await diam()) === 0); await tombol('End'); cek('End ke footer', Math.abs((await diam()) - titik.at(-1)) < 3);
  await buka(); cek('geseran terang dan gelap bekerja', (await run(`(()=>{const g=document.querySelector('.banding input');g.dispatchEvent(new Event('pointerdown'));g.value=30;g.dispatchEvent(new Event('input'));return g.parentNode.style.getPropertyValue('--p')})()`)) === '30%');
  const mati = []; for (const jalan of ['', 'docs', 'masukan']) { await buka(jalan); mati.push(...JSON.parse(await run(`(async()=>{const m=[];for(const e of document.querySelectorAll('[href],[src]')){const a=e.getAttribute('href')??e.getAttribute('src');if(a.startsWith('#')){if(!document.getElementById(a.slice(1)))m.push(a)}else if(a.startsWith('/')&&!(await fetch(a)).ok)m.push(a)}return JSON.stringify(m)})()`))); } cek('tautan dan berkas di situs ini semuanya ada', !mati.length, mati.join(' '));
  const temu = (t) => run(`(()=>{const i=document.querySelector('#cari-docs');i.value='${t}';i.dispatchEvent(new Event('input'));return document.querySelectorAll('.cari-docs li a').length})()`);
  await buka('docs'); cek('panduan: "wifi" dan "Wi-Fi" sama-sama ketemu', (await temu('wifi')) > 0 && (await temu('wifi')) === (await temu('Wi-Fi')), await temu('wifi'));
  cek('panduan: kotak cari berukuran wajar', await run(`(()=>{const i=document.querySelector('.cari-docs svg').getBoundingClientRect(),k=document.querySelector('#cari-docs').getBoundingClientRect();return i.width<=24&&k.height>=36&&i.top>k.top&&i.bottom<k.bottom&&k.bottom<=60})()`));
  for (const w of [1396, 390, 360]) for (const jalan of ['', 'docs', 'masukan']) { await layar(w, 800); await buka(jalan); cek(`/${jalan} lebar ${w}: tanpa gulir ke samping`, await run('document.documentElement.scrollWidth<=innerWidth')); }
  // Jari: sentakan cepat berhenti di titik berikutnya, dan setiap pesan muat di layarnya.
  await layar(390, 844); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true }); await buka(); const T = JSON.parse(await run('JSON.stringify(HENTI())')), jari = [];
  const usap = async (dy) => { const t = (type, y) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 200, y }] }); await t('touchStart', 420); for (let i = 1; i < 7; i++) await t('touchMove', 420 - (dy * i) / 6); await t('touchEnd'); await wait(120); return diam(); };
  for (const dy of [380, 60, 380, 120]) jari.push(await usap(dy));
  cek('usap balik: mundur satu titik', Math.abs((await usap(-300)) - T[3]) < 3);
  cek('usapan jari, pendek atau panjang: maju satu titik setiap kali', jari.every((y, i) => Math.abs(y - T[i + 1]) < 3), jari.join(' ') + ' dari ' + T.slice(1, 5).join(' '));
  cek('tanpa galat', !galat); console.log(gagal ? 'ADA YANG GAGAL: ' + gagal : 'SEMUA LULUS');
} else {
  await layar(1396, 625);
  const ISI = '.lima .nama,.aksi,.hasil,.halaman,.kode b,.masuk li,.hp small,.map li,.ajak>*,.tautan>*,.huruf b,.ujung', DIAM = ISI + ',.lemari-isi,.panggung .layar,.kalimat span,.dinding b,.tanya,.laju dt,.laju dd';
  await media(1); await buka(); let k = await TAMPAK(DIAM); cek('gerak dikurangi: semua tampil', k === '[]', k); cek('gerak dikurangi: tanpa ScrollTrigger', (await run('ScrollTrigger.getAll().length')) === 0);
  await media(0); diam = true; await cdp('Network.setBlockedURLs', { urls: ['*/_astro/*.js'] }); await buka(); await wait(2800); k = await TAMPAK(DIAM); cek('skrip gagal dimuat: semua tampil', k === '[]', k); diam = false; galat = 0; await cdp('Network.setBlockedURLs', { urls: [] });
  await buka(); const banyak = await run('ScrollTrigger.getAll().length');
  await run('scrollTo(0,1e7)'); await wait(3000); k = await TAMPAK(ISI); cek('loncat ke dasar: semua tampil', k === '[]', k);
  await run('scrollTo(0,0)'); await wait(900); cek('kembali ke atas: pembuka utuh', (await TAMPAK('.lemari-isi')) === '[]');
  for (const w of [800, 1396, 390, 1396]) { await layar(w, 625); await wait(450); } { const n = await run('ScrollTrigger.getAll().length'); cek('ubah ukuran: pemicu tidak menumpuk', n <= banyak, n + ' dari ' + banyak); }
  for (const s of ['.telusur', '.laju']) for (const f of [0.05, 0.5, 0.95]) { await ke(s, f); await wait(250); const t = await run(`Math.round(document.querySelector('${s} .ruang').getBoundingClientRect().top)`); cek(`${s} diam di layar pada ${f * 100}%`, Math.abs(t) <= 1, t); }
  const DI = `[...document.querySelectorAll('.dinding .ada')].filter(b=>{const t=document.querySelector('.tempat').getBoundingClientRect(),r=b.getBoundingClientRect();return Math.abs(r.left-t.left)<4&&r.top>=t.top-4&&r.bottom<=t.bottom+8&&r.top>0&&r.bottom<innerHeight&&getComputedStyle(b).opacity==1}).length`;
  const NILAI = `document.querySelector('.telusur input').value`, STATUS = `document.querySelector('.status').textContent`;
  await ke('.telusur', 0.95); await wait(1500); cek('gulir mengetik "laporan", 3 file mendarat di tengah', (await run(`${NILAI}+'|'+${DI}+'|'+${STATUS}`)) === 'laporan|3|3 file');
  await ke('.telusur', 0.1); await wait(1500); cek('digulir balik: semua nama kembali', await run(`${NILAI}===''&&[...document.querySelectorAll('.dinding b')].every(b=>getComputedStyle(b).opacity==1&&gsap.getProperty(b,'x')===0&&gsap.getProperty(b,'y')===0)`));
  cek('nama file tidak menimpa kalimatnya', await run(`(()=>{const k=document.querySelector('.kalimat > span').getBoundingClientRect();return [...document.querySelectorAll('.dinding b')].every(b=>{const r=b.getBoundingClientRect();return r.bottom<=k.top||r.top>=k.bottom})})()`));
  await ke('.telusur', 0.95); await wait(1200);
  const ketik = (t) => run(`(()=>{const i=document.querySelector('.telusur input');i.dispatchEvent(new Event('pointerdown'));i.value=${JSON.stringify(t)};i.dispatchEvent(new Event('input'))})()`);
  await ketik('surat'); await wait(900); await run('scrollBy(0,-120)'); await wait(700); cek('ketikan orangnya tidak ditimpa gulir', (await run(NILAI)) === 'surat', await run(STATUS));
  for (const t of ['x', '', 'l', 'lap', 'scan', 'zzz', 'budi']) await ketik(t); await wait(1000); cek('ketik cepat berakhir benar', (await run(`${DI}+'|'+document.querySelector('.dinding .ada').textContent`)) === '1|punya Budi.docx');
  // Titiknya memang membentuk angka: dibandingkan dengan huruf yang digambar biasa.
  for (const [f, t] of [[0.28, '0,2 detik'], [0.55, '0,3 detik'], [0.95, '77 MB']]) { await ke('.laju', f); await wait(900); const p = await run(`(()=>{const v=document.querySelector('.laju canvas'),d=v.getContext('2d').getImageData(0,0,v.width,v.height).data,o=document.createElement('canvas').getContext('2d');o.canvas.width=v.width;o.canvas.height=v.height;o.font='600 100px "Hanken Grotesk"';o.font='600 '+Math.min(v.width*88/o.measureText('${t}'.replace('3','2')).width,v.height*.5)+'px "Hanken Grotesk"';o.textAlign='center';o.textBaseline='middle';o.fillText('${t}',v.width/2,v.height*.52);const e=o.getImageData(0,0,v.width,v.height).data;let a=0,b=0;for(let i=3;i<d.length;i+=4)if(d[i]>60){a++;if(e[i]>20)b++}return Math.round(b/a*100)})()`); cek('titik membentuk ' + t, p >= 80, p + '% di dalam huruf'); }
  cek('tanpa header, panduan ada di footer', await run(`!document.querySelector('header')&&!!document.querySelector('footer a[href="/docs"]')`));
  await run('scrollTo(0,0)'); await wait(500); await run(`document.querySelector('.ajak .tombol:last-child').focus({preventScroll:true})`); await run('scrollTo(0,0)'); await wait(900); for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await wait(1500); cek('Tab ke tautan footer membuka lacinya', (await TAMPAK('.tautan a')) === '[]' && (await run(`getComputedStyle(document.querySelector('.ujung')).clipPath.startsWith('inset(0px')`)), await run('document.activeElement.textContent')); await run('document.activeElement.blur()'); await ke('.akhir', 0.468); await wait(1000); k = await run(`(()=>{const a=document.querySelector('.senyum').getBoundingClientRect(),k=document.querySelector('.kandang').getBoundingClientRect(),s=k.width/48;return Math.round(Math.max(Math.abs(a.left-k.left-13*s),Math.abs(a.top-k.top-29*s)))})()`); cek('senyum berangkat dari lacinya, selisih px', k <= 3, k);
cek('tanpa galat', !galat); console.log(gagal ? 'ADA YANG GAGAL: ' + gagal : 'SEMUA LULUS');
}
await cdp('Browser.close'); edge.kill(); await server.stop(); process.exit(gagal ? 1 : 0);
