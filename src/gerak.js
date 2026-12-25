import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

// Tiap bagian memperagakan isinya. HTML-nya adalah keadaan akhir: tanpa skrip atau kalau gerak dikurangi, semuanya sudah tampil.
gsap.registerPlugin(ScrollTrigger, SplitText);
Object.assign(globalThis, { gsap, ScrollTrigger }); // dibaca uji.mjs
// Semua gulir sudah dihaluskan jepret(), jadi adegannya mengikuti langsung. Dihaluskan dua kali terasa berat di HP.
const SCRUB = true;
let lenis;
function gulir() {
  // Lenis yang menggerakkan halamannya, jepret() yang menentukan ke mana. Roda dan jari tidak diolah Lenis.
  lenis = new Lenis({ virtualScroll: () => false });
  lenis.on('scroll', ScrollTrigger.update);
  const putar = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(putar);
  gsap.ticker.lagSmoothing(0);
  return () => { gsap.ticker.remove(putar); gsap.ticker.lagSmoothing(500, 33); lenis.destroy(); };
}
const $ = (s, di = document) => di.querySelector(s), $$ = (s, di = document) => [...di.querySelectorAll(s)];
const adegan = (s) => ({ trigger: s, start: 'top top', end: 'bottom bottom', scrub: SCRUB, invalidateOnRefresh: true });

// Titik henti: satu tempat untuk satu pesan. Angkanya bagian dari adegannya, dari 0 sampai 1.
const HENTI = [['.lemari', 0, 1], ['.telusur', 0.28, 1], ['.laju', 0.28, 0.55, 1], ['.teken', 0.25, 1], ['.lima', 0, 1], ['.lengkap'], ['.kirim', 0], ['.tema', 0], ['.akhir', 0.44, 1]];
function daftarHenti() {
  const T = innerHeight, atas = (e) => e.getBoundingClientRect().top + scrollY, y = [];
  for (const e of $$('main > section, .akhir')) {
    const a = atas(e), t = e.offsetHeight, bagian = HENTI.find(([s]) => e.matches(s))?.slice(1);
    if (e.matches('.lengkap')) {
      // Tiap map berhenti saat menempel di tumpukannya. offsetTop benda sticky ikut bergeser, jadi tempat aslinya dijumlah dari tingginya.
      let m = atas($('.map'));
      $$('.map article').forEach((k, i) => { const g = getComputedStyle(k); y.push(i ? m - parseFloat(g.top) : a); m += k.offsetHeight + parseFloat(g.marginBottom); });
    } else if (e.matches('.adegan')) y.push(...bagian.map((f) => a + f * (t - T)));
    // Lebih tinggi dari layarnya, misalnya karena hurufnya diperbesar: berhenti lagi sampai seluruhnya terbaca.
    else for (let q = 0, n = Math.ceil((t - T - 24) / (T * 0.8)); q <= Math.max(0, n); q++) y.push(a + (n > 0 ? (q * (t - T)) / n : 0));
  }
  const dasar = document.documentElement.scrollHeight - T;
  return y.map((v) => Math.round(Math.min(v, dasar))).sort((a, b) => a - b).filter((v, i, d) => !i || v - d[i - 1] > 8);
}
// Sekeras apa pun digulir, halamannya maju satu titik. Roda, jari, dan keyboard semuanya lewat maju().
function jepret() {
  let titik = [], di = -1, ukuran = '', sibuk = false, akhir = 0, arahLalu = 0, terpakai = false, roda = [], jari, tuju = 0, laju = () => 0, ikut = null, jam, singgah = 0, tetikus = false, umur = () => 1;
  const layar = () => innerWidth + 'x' + innerHeight, dekat = () => titik.findIndex((v) => Math.abs(v - scrollY) < 8);
  const hitung = () => {
    titik = daftarHenti();
    // Ukuran jendelanya berubah: tetap di pesan yang sama.
    if (ukuran && ukuran !== layar() && di >= 0) lenis.scrollTo(titik[Math.min(di, titik.length - 1)], { immediate: true, force: true });
    ukuran = layar();
  };
  // Langsung jalan, tidak pernah menyentak, lalu mendarat pelan. Dibelokkan di tengah jalan pun lanjut dari laju yang sedang berjalan.
  const ke = (y, lepas) => {
    const dari = scrollY, jarak = y - dari, jauh = Math.abs(jarak) / innerHeight;
    clearTimeout(jam);
    if (sibuk && y === tuju) return;
    if (Math.abs(jarak) < 2) { ikut = null; return tiba(); }
    // lepas = laju jarinya saat diangkat. Di HP geraknya sudah dimulai jari, jadi sisanya sedikit lebih singkat daripada roda.
    const sentuh = lepas !== undefined, lama = sentuh ? gsap.utils.clamp(0.8, 1.7, 0.7 + 0.5 * jauh) : gsap.utils.clamp(0.9, 2.6, 0.75 + 0.55 * jauh), awal = sentuh ? gsap.utils.clamp(0.6, 1.8, (lepas * lama) / jarak) : sibuk || ikut ? gsap.utils.clamp(-1.5, 3, (laju() * lama) / jarak) : 1.2;
    ikut = null;
    const lengkung = (t) => awal * t * (1 - t) ** 2 + t * t * (3 - 2 * t), mulai = performance.now();
    umur = () => Math.min(1, (performance.now() - mulai) / 1000 / lama);
    laju = () => { const t = umur(); return (jarak * (awal * (1 - t) * (1 - 3 * t) + 6 * t * (1 - t))) / lama; };
    sibuk = true; tuju = y;
    lenis.scrollTo(y, { lock: true, force: true, duration: lama, easing: lengkung, onComplete: () => { if (tuju === y) tiba(); } });
  };
  const tiba = () => { sibuk = false; di = dekat(); };
  const berikut = (arah, dari = scrollY) => (arah > 0 ? titik.find((v) => v > dari + 8) : titik.findLast((v) => v < dari - 8));
  // Roda: Lenis menghaluskannya seperti biasa, tetapi tidak lewat dari titik berikutnya. Begitu rodanya diam, sisanya ditarik ke sana.
  const tarik = (arah, besar, y) => {
    if (y === undefined) return;
    // Lanjut dari laju yang sedang berjalan, jadi roda di tengah tarikan tidak pernah terasa mati atau tersentak.
    if (!ikut || ikut.y !== y) ikut = { y, ke: scrollY + (sibuk || ikut ? laju() / 6 : 0) };
    sibuk = false; singgah = 0;
    const depan = innerHeight * 0.45, jepit = gsap.utils.clamp(Math.max(scrollY - depan, arah < 0 ? y : 0), Math.min(scrollY + depan, arah > 0 ? y : Infinity));
    ikut.ke = jepit(ikut.ke + arah * besar);
    laju = () => (ikut ? (ikut.ke - scrollY) * 6 : 0);
    lenis.scrollTo(ikut.ke, { force: true, lerp: 0.1 });
    clearTimeout(jam); jam = setTimeout(() => ikut && ke(y), 90);
  };
  const maju = (arah) => { const y = berikut(arah); if (y !== undefined) ke(y); };
  const rata = (n) => { const r = roda.slice(-n); return r.reduce((a, b) => a + b, 0) / r.length; };
  const diRoda = (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const kini = performance.now(), arah = Math.sign(e.deltaY);
    const besar = Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1), jeda = e.timeStamp - akhir;
    // Yang melemah setelah jeda pendek masih sisa laju yang sama: laptop yang sibuk mengirimnya terputus-putus.
    if (arah !== arahLalu || jeda > 600 || (jeda > 180 && besar >= Math.max(40, roda.at(-1)))) { roda = []; terpakai = false; }
    akhir = e.timeStamp; arahLalu = arah; // waktu kejadiannya, bukan waktu halamannya sempat memproses
    roda.push(besar);
    if (roda.length > 150) roda.shift();
    // Roda tetikus datang per takik, jadi mengikutinya terasa tersendat. Satu takik langsung satu luncuran, sama seperti tombol panah.
    // Yang terus diputar disambung ke titik berikutnya sebelum sempat berhenti.
    tetikus = (roda.length === 1 || tetikus) && (e.deltaMode > 0 || (besar >= 50 && e.wheelDeltaY % 120 === 0 && besar % roda[0] < 1)); // takik tetikus selalu sama besar, touchpad berubah-ubah
    if (tetikus) { if (!sibuk || arah * (tuju - scrollY) < 0) maju(arah); else if (umur() > 0.72) { const y = berikut(arah, tuju); if (y !== undefined) ke(y); } return; }
    const tujuan = sibuk ? tuju : (ikut?.y ?? scrollY), sisa = arah * (tujuan - scrollY);
    // Berbalik arah dituruti saat itu juga.
    if (sisa < -8) { terpakai = true; return tarik(arah, besar, berikut(arah)); }
    if (sisa > 40) { terpakai = true; return tarik(arah, besar, tujuan); }
    // Sudah sampai. Gulungan baru langsung lanjut. Yang masih gulungan tadi singgah sebentar, dan sisa laju touchpad
    // tidak ikut: makin lama makin kecil, sedangkan yang tetap atau membesar berarti orangnya masih menggulir.
    singgah ||= kini;
    if (terpakai ? kini - singgah > 220 && rata(10) >= 8 && rata(10) >= rata(70) * 0.999 : roda.reduce((a, b) => a + b, 0) >= 12) { terpakai = true; tarik(arah, besar, berikut(arah, tujuan)); }
  };
  const diTombol = (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('input, textarea, select') || (e.key === ' ' && e.target.closest('button'))) return;
    const arah = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key];
    if (arah) { e.preventDefault(); maju(arah); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); ke(e.key === 'Home' ? 0 : titik.at(-1)); }
  };
  // Halamannya ikut jari sejak awal, lalu mendarat di titik sebelahnya: satu usapan, satu titik. Usapan ke samping (geseran
  // tema) dan dua jari (memperbesar) tetap milik browser.
  const diSentuh = (e) => { const t = e.touches[0]; jari = e.touches.length > 1 || visualViewport.scale > 1.01 ? null : { x: t.clientX, y: t.clientY }; };
  const diGeser = (e) => {
    if (!jari || e.touches.length > 1) return;
    const t = e.touches[0], x = jari.x - t.clientX, y = jari.y - t.clientY;
    if (jari.tegak === undefined && Math.hypot(x, y) > 4) jari.tegak = Math.abs(y) > Math.abs(x);
    // Menarik ke bawah di paling atas: muat ulang bawaan browsernya tetap jalan.
    if (!jari.tegak || (y < 0 && scrollY < 2 && !jari.jejak)) return;
    if (e.cancelable) e.preventDefault();
    if (!jari.jejak) { const pangkal = sibuk ? tuju : scrollY; Object.assign(jari, { pangkal, dari: scrollY - y, bawah: berikut(-1, pangkal) ?? 0, atas: berikut(1, pangkal) ?? titik.at(-1), jejak: [] }); sibuk = false; ikut = null; clearTimeout(jam); }
    jari.geser = y; jari.jejak.push([e.timeStamp, y]); if (jari.jejak.length > 5) jari.jejak.shift();
    lenis.scrollTo(gsap.utils.clamp(jari.bawah, jari.atas, jari.dari + y), { immediate: true, force: true });
  };
  const diLepas = () => {
    if (!jari?.jejak) return;
    const [[t0, y0], [t1, y1]] = [jari.jejak[0], jari.jejak.at(-1)], cepat = t1 > t0 ? ((y1 - y0) / (t1 - t0)) * 1000 : 0, { geser, pangkal, bawah, atas } = jari;
    jari = null;
    ke(Math.abs(geser) > 28 || Math.abs(cepat) > 250 ? (geser > 0 ? atas : bawah) : pangkal, cepat);
  };
  const selesai = () => { if (!sibuk && ukuran === layar()) di = dekat(); };
  addEventListener('wheel', diRoda, { passive: false }); addEventListener('keydown', diTombol); addEventListener('touchstart', diSentuh, { passive: true }); addEventListener('touchmove', diGeser, { passive: false }); addEventListener('touchend', diLepas); addEventListener('touchcancel', diLepas); addEventListener('scrollend', selesai);
  ScrollTrigger.addEventListener('refresh', hitung);
  globalThis.HENTI = () => titik; // dibaca uji.mjs
  return () => {
    clearTimeout(jam); removeEventListener('wheel', diRoda); removeEventListener('keydown', diTombol); removeEventListener('touchstart', diSentuh); removeEventListener('touchmove', diGeser); removeEventListener('touchend', diLepas); removeEventListener('touchcancel', diLepas); removeEventListener('scrollend', selesai);
    ScrollTrigger.removeEventListener('refresh', hitung);
  };
}
// Layar birunya ternyata muka laci dari dekat: mengecil ke tempatnya, lalu isinya keluar. Judulnya terbaca sebelum satu detik.
function bukaan() {
  const tirai = $('.tirai');
  if (!tirai || getComputedStyle(tirai).display === 'none') return;
  try { sessionStorage.dibuka = 1; } catch {}
  // Dibuka di tengah halaman, atau skripnya telat sampai tirainya sudah hilang sendiri.
  if (scrollY > 40 || performance.now() > 2600) return tirai.remove();
  tirai.style.animation = 'none';
  const muka = $('.depan').getBoundingClientRect(), s = muka.width / 48, senyum = $('svg', tirai), awal = senyum.getBoundingClientRect();
  // Muka laci mulai di (2, 23) sebesar 44x22 dari 48 satuan, senyumnya di (13, 29) selebar 22.
  const potong = `inset(${muka.top + 23 * s}px ${tirai.clientWidth - muka.left - 46 * s}px ${tirai.clientHeight - muka.top - 45 * s}px ${muka.left + 2 * s}px round ${4.5 * s}px)`;
  const judul = SplitText.create('.lemari h1', { type: 'lines', mask: 'lines' });
  gsap.set(judul.masks, { paddingBottom: '0.14em', marginBottom: '-0.14em' });
  const cepat = () => tl.timeScale(4), SENTUHAN = ['wheel', 'touchstart', 'keydown'];
  const tl = gsap.timeline({ onComplete: () => { judul.revert(); SENTUHAN.forEach((n) => removeEventListener(n, cepat)); } })
    .fromTo(senyum, { transformOrigin: '50% 0', scaleY: 0 }, { scaleY: 1, duration: 0.3, ease: 'power3.out' }, 0)
    .set(senyum, { transformOrigin: '0 0' }, 0.31)
    .fromTo(tirai, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: potong, duration: 0.6, ease: 'power3.inOut' }, 0.32)
    .to(senyum, { x: muka.left + 13 * s - awal.left, y: muka.top + 29 * s - awal.top, scale: (22 * s) / awal.width, duration: 0.6, ease: 'power3.inOut' }, 0.32)
    .set(tirai, { autoAlpha: 0 }, 0.93)
    .fromTo(judul.lines, { yPercent: 115 }, { yPercent: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08 }, 0.5)
    .fromTo('.lemari .pengantar, .lemari .deret > *', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06, clearProps: 'all' }, 0.65)
    .fromTo('.belakang path', { y: 16 }, { y: 0, duration: 0.5, ease: 'power3.out', stagger: -0.08 }, 0.85);
  const f = $$('.terbang > div').filter((b) => b.offsetParent), arah = (i) => { const r = f[i].parentNode.getBoundingClientRect(); return [muka.left + muka.width / 2 - r.left - r.width / 2, muka.top + 30 * s - r.top - r.height / 2]; };
  // Mendatar dan tegaknya beda laju, jadi jalurnya melengkung.
  if (f.length) tl.fromTo(f, { x: (i) => arah(i)[0], scale: 0.3, rotation: (i) => (i % 2 ? 40 : -40) }, { x: 0, scale: 1, rotation: 0, duration: 0.9, ease: 'power2.out', stagger: 0.03 }, 0.88)
    .fromTo(f, { y: (i) => arah(i)[1] }, { y: 0, duration: 0.9, ease: 'power4.out', stagger: 0.03 }, 0.88);
  SENTUHAN.forEach((n) => addEventListener(n, cepat, { passive: true, once: true }));
}

// Filenya bergeser sedikit mengikuti tetikus. Yang besar terasa lebih dekat.
function melayang() {
  if (!matchMedia('(hover: hover)').matches) return () => {};
  const f = $$('.terbang span').map((b) => ({ jauh: parseFloat(b.closest('.terbang').style.getPropertyValue('--u')) / 3, x: gsap.quickTo(b, 'x', { duration: 0.8, ease: 'power3.out' }), y: gsap.quickTo(b, 'y', { duration: 0.8, ease: 'power3.out' }) }));
  const ikut = (e) => f.forEach((b) => { b.x((0.5 - e.clientX / innerWidth) * b.jauh); b.y((0.5 - e.clientY / innerHeight) * b.jauh); });
  $('.lemari').addEventListener('pointermove', ikut);
  return () => $('.lemari').removeEventListener('pointermove', ikut);
}

// Filenya masuk lagi, lacinya ditarik, aplikasinya keluar.
function pembuka() {
  const lemari = $('.lemari'), layar = $('.layar', lemari), isi = $('.lemari-isi'), ruang = $('.ruang', lemari), T = () => ruang.clientHeight;
  // Lacinya sebesar ruang yang tersisa di bawah tombol, dan senyumnya selalu terlihat.
  // Di HP filenya melayang di antara tombol dan laci, jadi di sana disisakan tempat.
  const lebar = () => { const hp = innerWidth < 1024, sela = !hp ? 24 : innerHeight > 700 ? 124 : 28; return gsap.utils.clamp(180, Math.min(680, lemari.clientWidth * (hp ? 0.84 : 1)), (T() - isi.offsetTop - isi.offsetHeight - sela) / 0.92); };
  const ukur = () => lemari.style.setProperty('--lebar', lebar() + 'px');
  ukur();
  ScrollTrigger.addEventListener('refreshInit', ukur);
  const atas = () => T() - lebar() * 0.92, muka = () => atas() + lebar() * 0.47; // tepi atas muka laci
  const kecil = () => (lebar() * 0.8) / layar.offsetWidth;
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: adegan(lemari) })
    .to('.terbang', { x: (i, b) => lemari.clientWidth / 2 - b.offsetLeft - b.offsetWidth / 2, y: (i, b) => muka() + lebar() * 0.14 - b.offsetTop - b.offsetHeight / 2, scale: 0.3, duration: 0.2, ease: 'power2.in', stagger: 0.008 }, 0)
    .set('.terbang', { autoAlpha: 0 }, 0.29)
    .to('.lemari-isi', { y: -80, autoAlpha: 0, duration: 0.25 }, 0.12)
    // Naik dari balik muka laci, baru lacinya menyingkir dan layarnya membesar.
    .fromTo(layar, { transformOrigin: '50% 0', scale: kecil, y: () => muka() + 36 - layar.offsetTop }, { y: () => muka() + 24 - layar.offsetTop - layar.offsetHeight * kecil() * 0.72, duration: 0.45, ease: 'power1.out' }, 0)
    .fromTo('.belakang', { y: atas }, { y: () => T() + 40, duration: 0.45, ease: 'power1.in' }, 0.1)
    .fromTo('.depan', { y: atas, scale: 1 }, { y: () => T() + 40, scale: 1.25, duration: 0.45, ease: 'power2.in' }, 0.4)
    .to(layar, { scale: 1, y: 0, duration: 0.5, ease: 'power2.inOut' }, 0.45)
    .to({}, { duration: 0.1 });
  return () => ScrollTrigger.removeEventListener('refreshInit', ukur);
}

// Dinding nama file. Setiap huruf menyisihkan yang tidak cocok; kalau tinggal sedikit, sisanya terbang ke tengah.
const kotak = $('.telusur input'), nama = $$('.dinding b');
function susun(lama = 0.6) {
  const kata = kotak.value.toLowerCase().split(/\s+/).filter(Boolean), tampak = nama.filter((b) => b.parentNode.offsetParent);
  const cocok = kata.length ? tampak.filter((b) => kata.every((k) => b.textContent.toLowerCase().includes(k))) : [], t = $('.tempat').getBoundingClientRect(), tinggi = tampak[0].offsetHeight * 1.32;
  // Paling banyak empat hasil, tepat di bawah kotaknya. Yang keadaannya tetap tidak disentuh, supaya ringan.
  for (const b of tampak) {
    const k = cocok.indexOf(b), n = k < 4 ? k : -1, a = b.parentNode.getBoundingClientRect(), baru = n < 0 ? (kata.length ? 'lain' : '') : n + ' ' + Math.round(t.left - a.left) + ' ' + Math.round(t.top - a.top);
    if ((b.dataset.di ?? '') === baru) continue;
    b.dataset.di = baru;
    b.classList.toggle('ada', n >= 0);
    gsap.to(b, n < 0
      ? { x: 0, y: 0, scale: 1, opacity: kata.length ? 0 : 1, duration: lama * 0.5, ease: 'power2.in', overwrite: true }
      : { x: t.left - a.left, y: t.top - a.top + n * tinggi, scale: 1.1, opacity: 1, duration: lama, delay: n * lama * 0.1, ease: 'power3.out', overwrite: true });
  }
  gsap.to('.ketemu', { opacity: cocok.length ? 1 : 0, duration: lama * 0.5, overwrite: true });
  $('.status').textContent = !kata.length ? '' : cocok.length ? cocok.length + ' file' : 'Tidak ada yang cocok. Coba "surat" atau "scan".';
}
kotak.oninput = () => susun(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.6);

function telusur() {
  const bagian = $('.telusur'), kata = 'laporan';
  let sendiri = false;
  gsap.set('.ketemu', { opacity: 0 });
  const ambil = () => { sendiri = true; };
  kotak.addEventListener('pointerdown', ambil);
  kotak.addEventListener('keydown', ambil);
  // Barisnya berjalan ke samping, selang-seling arah, dan berhenti sebelum ada yang diketik.
  $$('.dinding p').forEach((b, i) => gsap.fromTo(b, { x: () => (i % 2 ? 1 : -1) * innerWidth * (0.16 + (i % 3) * 0.05) }, { x: 0, ease: 'power1.out', scrollTrigger: { trigger: bagian, start: 'top bottom', end: () => '+=' + (innerHeight + (bagian.offsetHeight - innerHeight) * 0.42), scrub: SCRUB, invalidateOnRefresh: true } }));
  const ketik = { n: 0 };
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: adegan(bagian) });
  const pecah = SplitText.create('.kalimat span', { type: 'words', tag: 'span', aria: 'none' });
  gsap.set(pecah.words, { opacity: 0.12 });
  tl.fromTo(pecah.words, { opacity: 0.12 }, { opacity: 1, duration: 0.05, stagger: 0.018 }, 0)
    .to('.kalimat span', { y: -60, opacity: 0, duration: 0.07, ease: 'power2.in' }, 0.29)
    // Barisnya minggir ke atas dan ke bawah, jadi tidak ada yang menutupi kotak cari.
    .fromTo('.dinding > div', { yPercent: 0 }, { yPercent: (i) => (i ? 115 : -115), duration: 0.12, ease: 'power2.in' }, 0.28)
    .fromTo('.tanya', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.08, ease: 'power3.out' }, 0.36)
    .to(ketik, { n: kata.length, duration: 0.3, onUpdate: () => {
      const teks = kata.slice(0, Math.round(ketik.n));
      if (sendiri || teks === kotak.value) return;
      kotak.value = teks;
      susun();
    } }, 0.47)
    .to({}, { duration: 0.23 });
  // Ukuran layar berubah: hasilnya dihitung ulang dari tempat barunya.
  const ulang = () => susun(0);
  ScrollTrigger.addEventListener('refresh', ulang);
  return () => {
    ScrollTrigger.removeEventListener('refresh', ulang);
    kotak.removeEventListener('pointerdown', ambil);
    kotak.removeEventListener('keydown', ambil);
    pecah.revert();
    kotak.value = '';
    gsap.killTweensOf([...nama, '.ketemu']);
    gsap.set([...nama, '.ketemu'], { clearProps: 'all' });
    nama.forEach((b) => { b.classList.remove('ada'); delete b.dataset.di; });
    $('.status').textContent = '';
  };
}

// 10.000 titik, satu untuk tiap file di folder uji, menyusun diri jadi angkanya.
function laju() {
  const bagian = $('.laju'), kanvas = $('canvas', bagian), c = kanvas.getContext('2d', { willReadFrequently: innerWidth < 640 }), N = 10000, p = { n: 0 };
  const acak = Float32Array.from({ length: N * 3 }, Math.random), KUNCI = [[0, 0], [0.2, 1], [0.36, 1], [0.48, 2], [0.62, 2], [0.8, 3], [1, 3]];
  let L, T, bentuk, sisi, tinta, lalu, piksel;
  const raster = (teks, contoh) => {
    const o = document.createElement('canvas').getContext('2d'), huruf = (u) => `600 ${u}px "Hanken Grotesk"`;
    o.canvas.width = L; o.canvas.height = T;
    o.font = huruf(100);
    const u = Math.min((L * 0.88 * 100) / o.measureText(contoh).width, T * 0.5);
    o.font = huruf(u); o.textAlign = 'center'; o.textBaseline = 'middle';
    o.fillText(teks, L / 2, T * 0.52);
    const d = o.getImageData(0, 0, L, T).data, isi = [];
    // Kolom demi kolom, jadi titik yang sama tetap di huruf yang sama: dari 0,2 ke 0,3 hanya angka terakhirnya yang berubah.
    for (let x = 0; x < L; x++) for (let y = 0; y < T; y++) if (d[(y * L + x) * 4 + 3] > 127) isi.push(x, y);
    const n = isi.length / 2, hasil = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const k = Math.min(n - 1, Math.floor(((i + acak[i]) / N) * n)) * 2; hasil[i * 2] = isi[k]; hasil[i * 2 + 1] = isi[k + 1]; }
    return [hasil, Math.max(1, Math.sqrt(n / N) * 0.9)];
  };
  const gambar = () => {
    if (!bentuk) return;
    let k = 0; while (k < KUNCI.length - 2 && p.n > KUNCI[k + 1][0]) k++;
    const [a, dari] = KUNCI[k], [b, ke] = KUNCI[k + 1], q = Math.min(1, (p.n - a) / (b - a)), A = bentuk[dari], B = bentuk[ke];
    const s = sisi[dari] + (sisi[ke] - sisi[dari]) * q, kini = dari === ke ? 'diam' + dari : k + ':' + q;
    if (kini === lalu) return;
    lalu = kini;
    if (piksel) { piksel.warna.fill(0); } else { c.clearRect(0, 0, L, T); c.fillStyle = tinta; }
    // Hanya pita tempat angkanya yang digambar ulang.
    const { d, W, H, atas, warna, tinta: hitam } = piksel ?? {}, S = Math.max(1, Math.round(s * d));
    for (let i = 0; i < N; i++) {
      let e = q * 1.5 - acak[N + i] * 0.5; e = e < 0 ? 0 : e > 1 ? 1 : e; e = e * e * (3 - 2 * e);
      const x = A[i * 2] + (B[i * 2] - A[i * 2]) * e, y = A[i * 2 + 1] + (B[i * 2 + 1] - A[i * 2 + 1]) * e;
      if (!piksel) { c.fillRect(x, y, s, s); continue; }
      const X = (x * d) | 0, Y = ((y * d) | 0) - atas;
      if (X >= 0 && Y >= 0 && X + S <= W && Y + S <= H) for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) warna[(Y + v) * W + X + u] = hitam;
    }
    if (piksel) c.putImageData(piksel.gambar, 0, atas);
  };
  const warnaPiksel = () => { const [r, h, b] = tinta.match(/\d+/g); return ((255 << 24) | (b << 16) | (h << 8) | r) >>> 0; };
  const siapkan = () => {
    tinta = getComputedStyle(kanvas).color; lalu = '';
    const kecil = innerWidth < 640, d = kecil ? 1.5 : Math.min(2, devicePixelRatio);
    // HP: titiknya ditulis langsung ke piksel. Sepuluh ribu fillRect setiap frame terlalu berat di sana.
    if (piksel) piksel.tinta = warnaPiksel();
    if (L === kanvas.clientWidth && T === kanvas.clientHeight && bentuk) return gambar();
    L = kanvas.clientWidth; T = kanvas.clientHeight;
    kanvas.width = L * d; kanvas.height = T * d; c.setTransform(d, 0, 0, d, 0, 0);
    if (kecil) { const W = kanvas.width, H = Math.round(T * d * 0.62), gambarnya = c.createImageData(W, H); piksel = { d, W, H, atas: Math.round(T * d * 0.24), gambar: gambarnya, warna: new Uint32Array(gambarnya.data.buffer), tinta: warnaPiksel() }; } else piksel = null;
    const sebar = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { sebar[i * 2] = acak[i] * L; sebar[i * 2 + 1] = (0.27 + acak[N * 2 + i] * 0.55) * T; }
    const jadi = [['0,2 detik', '0,2 detik'], ['0,3 detik', '0,2 detik'], ['77 MB', '77 MB']].map((t) => raster(...t));
    bentuk = [sebar, ...jadi.map((j) => j[0])]; sisi = [2, ...jadi.map((j) => j[1])];
    gambar();
  };
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: adegan(bagian) }).to(p, { n: 1, duration: 1, onUpdate: gambar }, 0);
  gsap.set('.laju .angka > div', { opacity: 0 });
  $$('.laju .angka > div').forEach((d, i) => {
    tl.fromTo(d, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.06, ease: 'power3.out' }, [0.1, 0.4, 0.68][i]);
    if (i < 2) tl.to(d, { opacity: 0, y: -24, duration: 0.05, ease: 'power2.in' }, [0.35, 0.62][i]);
  });
  let ada = true;
  document.fonts.load('600 100px "Hanken Grotesk"').then(() => { if (ada) siapkan(); });
  const segar = () => { if (bentuk) siapkan(); }, warna = new MutationObserver(segar);
  ScrollTrigger.addEventListener('refresh', segar);
  warna.observe(document.documentElement, { attributeFilter: ['class'] });
  return () => { ada = false; warna.disconnect(); ScrollTrigger.removeEventListener('refresh', segar); };
}

// Judul dan angka naik dari balik barisnya, sekali.
function judul() {
  for (const el of $$('main .bagian h2')) SplitText.create(el, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: ({ lines, masks }) => {
    gsap.set(masks, { paddingBottom: '0.14em', marginBottom: '-0.14em' });
    return gsap.fromTo(lines, { yPercent: 120 }, { yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  } });
}

// Map bertumpuk memakai position: sticky. Di sini hanya nama menunya yang menyusul.
function map() {
  for (const a of $$('.map article')) gsap.fromTo($$('li', a), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', stagger: 0.05, scrollTrigger: { trigger: a, start: 'top 72%', once: true } });
}

// Coretan di kertas, kertasnya hilang, lalu mendarat di surat.
function teken() {
  const surat = $('.surat'), ttd = $('.ttd');
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: adegan('.teken') })
    .fromTo(ttd, {
      x: () => surat.clientWidth / 2 - ttd.offsetLeft - ttd.offsetWidth / 2,
      y: () => surat.clientHeight / 2 - ttd.offsetTop - ttd.offsetHeight / 2,
      scale: () => Math.min(3, surat.clientWidth / 190), rotation: -5,
    }, { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.4, ease: 'power3.inOut' }, 0.42)
    .fromTo('.ttd path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.24 }, 0)
    .fromTo('.halaman', { opacity: 0.35 }, { opacity: 1, duration: 0.2 }, 0.3)
    .fromTo('.foto', { opacity: 1 }, { opacity: 0, duration: 0.12 }, 0.27)
    .fromTo('.pilih', { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.36)
    .to('.pilih', { opacity: 0, duration: 0.05 }, 0.84)
    .fromTo('.hasil', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.08, ease: 'power3.out' }, 0.88);
}

// Lima situs mengecil ke lima baris.
function lima() {
  const arena = $('.arena'), tab = $$('.situs'), tr = $$('.lima tbody tr');
  const pusat = (i) => {
    const a = arena.getBoundingClientRect(), t = tr[i].querySelector('svg').getBoundingClientRect(), b = tab[i];
    return { x: t.left - a.left + t.width / 2 - b.offsetLeft - b.offsetWidth / 2, y: t.top - a.top + t.height / 2 - b.offsetTop - b.offsetHeight / 2 };
  };
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: adegan('.lima') })
    .fromTo('.arena .jendela', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.05);
  tab.forEach((b, i) => {
    const t = 0.12 + i * 0.1;
    tl.to(b, { x: () => pusat(i).x, y: () => pusat(i).y, rotation: 0, scale: 0.07, duration: 0.34, ease: 'power3.inOut' }, t)
      .to(b, { autoAlpha: 0, duration: 0.05 }, t + 0.3)
      .fromTo(tr[i].querySelectorAll('.nama'), { opacity: 0 }, { opacity: 1, duration: 0.08 }, t + 0.28)
      .fromTo(tr[i].querySelector('.aksi'), { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.1, ease: 'power3.out' }, t + 0.32);
  });
  tl.to({}, { duration: 0.12 });
}

// Kode terisi, lalu filenya berangkat dari HP. Dimainkan sekali.
function kirim() {
  const kotak = $('.sambung'), dari = $$('.hp li'), ke = $$('.masuk li'), kurir = $$('.kurir');
  const titik = (el, b) => { const k = kotak.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - k.left - b.offsetLeft + 4, y: r.top - k.top - b.offsetTop }; };
  const tl = gsap.timeline({ scrollTrigger: { trigger: kotak, start: 'top 62%', once: true } })
    .fromTo('.kode b', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power3.out', stagger: 0.09 }, 0)
    .fromTo('.hp small', { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.22 }, 1.25);
  kurir.forEach((b, i) => {
    const t = 0.7 + i * 0.22;
    tl.fromTo(b, { x: () => titik(dari[i], b).x }, { x: () => titik(ke[i], b).x, duration: 0.6, ease: 'power2.inOut' }, t)
      .fromTo(b, { y: () => titik(dari[i], b).y }, { y: () => titik(ke[i], b).y, duration: 0.6, ease: 'power3.in' }, t)
      .fromTo(b, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.08 }, t)
      .to(b, { autoAlpha: 0, duration: 0.1 }, t + 0.54)
      .fromTo(ke[i], { opacity: 0 }, { opacity: 1, duration: 0.2 }, t + 0.52);
  });
}

// Gelap menyapu gambarnya. Sesudah disentuh, orangnya yang pegang.
function tema() {
  const kotak = $('.banding'), geser = $('input', kotak), p = { n: 100 };
  const taruh = () => { geser.value = p.n; kotak.style.setProperty('--p', p.n + '%'); };
  const sapu = gsap.fromTo(p, { n: 100 }, { n: 42, ease: 'none', onUpdate: taruh, scrollTrigger: { trigger: '.tema', start: 'top 45%', end: 'top top', scrub: SCRUB } });
  taruh();
  geser.addEventListener('pointerdown', () => { sapu.scrollTrigger?.kill(); sapu.kill(); }, { once: true });
  geser.addEventListener('keydown', () => { sapu.scrollTrigger?.kill(); sapu.kill(); }, { once: true });
}

// File jatuh, laci menutup, muka lacinya membesar jadi footer, senyumnya mendarat sebagai titik huruf i.
function jatuh(tl) {
  tl.fromTo(['.dpn', '.blk'], { y: 26 }, { y: 0, duration: 0.07, ease: 'power3.out' }, 0.36);
  $$('.jatuh').forEach((b, i) => {
    const x = b.style.getPropertyValue('--x') * 1;
    tl.fromTo(b, { x, y: -200 + (i % 2) * 34, rotation: b.dataset.r, autoAlpha: 1 }, { x: x * 0.3, y: 0, rotation: 0, duration: 0.18, ease: 'power2.in' }, i * 0.045).set(b, { autoAlpha: 0 }, 0.37);
  });
  return tl;
}
// Perpindahan antarbagian: yang lama mundur sambil memudar, yang baru naik masuk. Hanya y dan opacity, supaya ukuran di dalamnya tetap.
function sambung() {
  const isi = $$('main > section, .akhir').map((e) => [e, $(':scope > .ruang, :scope > .wadah', e)]);
  isi.slice(1).forEach(([bagian, baru], i) => {
    const [asal, lama] = isi[i], tl = gsap.timeline({ defaults: { ease: 'none', immediateRender: false }, scrollTrigger: { trigger: bagian, start: 'top bottom', end: 'top top', scrub: SCRUB, invalidateOnRefresh: true } });
    // Map terakhir masih dibaca saat bagian berikutnya mulai terlihat.
    tl.fromTo(lama, { opacity: 1 }, { opacity: 0, duration: 0.55 }, asal.matches('.lengkap') ? 0.44 : 0)
      .fromTo(baru, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: (t) => Math.max(0, (t - 0.35) / 0.65) }, 0)
      .set(lama, { opacity: 1 }, 1);
    // Tumpukan map menghitung tempatnya sendiri, jadi hanya memudar.
    if (!bagian.matches('.lengkap')) tl.fromTo(baru, { y: 90 }, { y: 0, duration: 1, ease: 'power2.inOut' }, 0);
    if (!asal.matches('.lengkap')) tl.fromTo(lama, { y: 0 }, { y: () => innerHeight * 0.3, duration: 1 }, 0).set(lama, { y: 0 }, 1);
  });
}
function akhir() {
  const semua = $('.akhir'), ruang = $('.ruang', semua), kandang = $('.kandang'), ujung = $('.ujung'), senyum = $('.senyum'), titik = $('.titik');
  // Ukuran logo 48 satuan. Muka laci mulai di (2, 23) sebesar 44x22, senyumnya di (13, 29) selebar 22.
  const s = () => kandang.offsetWidth / 48, x0 = () => kandang.offsetLeft, y0 = () => kandang.offsetTop;
  const potong = () => `inset(${y0() + 23 * s()}px ${ruang.clientWidth - x0() - 46 * s()}px ${ruang.clientHeight - y0() - 45 * s()}px ${x0() + 2 * s()}px round ${4.5 * s()}px)`;
  const asal = () => { const t = titik.getBoundingClientRect(), u = ujung.getBoundingClientRect(); return { x: t.left - u.left + senyum.offsetLeft, y: t.top - u.top + senyum.offsetTop }; };
  const tl = jatuh(gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: adegan(semua) }))
    .fromTo(ujung, { opacity: 0 }, { opacity: 1, duration: 0.001 }, 0.46)
    .fromTo(ujung, { clipPath: potong }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: 0.26, ease: 'power3.inOut' }, 0.47)
    .fromTo(senyum, { transformOrigin: '0 0', x: () => x0() + 13 * s() - asal().x, y: () => y0() + 29 * s() - asal().y, scale: () => (22 * s()) / senyum.offsetWidth }, { x: 0, y: 0, scale: 1, duration: 0.34, ease: 'power3.inOut' }, 0.52)
    .fromTo('.huruf b', { yPercent: 105 }, { yPercent: 0, duration: 0.2, ease: 'power3.out', stagger: 0.035 }, 0.64)
    .fromTo('.ajak > *', { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.12, ease: 'power3.out', stagger: 0.03 }, 0.7)
    .fromTo('.tautan > *', { opacity: 0 }, { opacity: 1, duration: 0.08, stagger: 0.012 }, 0.8)
    .to({}, { duration: 0.06 });
  // Tab masuk ke tautan yang belum terbuka: langsung ke ujung.
  const buka = () => { if (tl.scrollTrigger.progress < 0.98) lenis.scrollTo(tl.scrollTrigger.end, { immediate: true, force: true }); };
  ujung.addEventListener('focusin', buka);
  return () => ujung.removeEventListener('focusin', buka);
}
const siap = document.fonts.ready.then(() => { ScrollTrigger.sort(); ScrollTrigger.refresh(); });
// Layar yang pendek, misalnya HP yang direbahkan, tidak muat satu pesan penuh: di sana halamannya mengalir biasa.
gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (min-height: 520px)', (konteks) => {
  const akar = document.documentElement;
  let hidup = true;
  akar.classList.add('gerak');
  const bersih = [() => { hidup = false; $('.tirai')?.remove(); akar.classList.remove('gerak'); }, gulir(), pembuka(), melayang(), telusur(), laju()];
  teken();
  lima();
  map();
  kirim();
  tema();
  judul();
  bersih.push(akhir(), jepret());
  sambung();
  ScrollTrigger.sort();
  siap.then(() => { if (hidup) konteks.add(bukaan); });
  return () => bersih.forEach((f) => f());
});
