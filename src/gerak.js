import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

// Tiap bagian memperagakan isinya. HTML-nya adalah keadaan akhir: tanpa skrip atau kalau gerak dikurangi, semuanya sudah tampil.
gsap.registerPlugin(ScrollTrigger, SplitText);
Object.assign(globalThis, { gsap, ScrollTrigger }); // dibaca uji.mjs
// Roda tetikus sudah dihaluskan Lenis. Layar sentuh memakai gulir aslinya, jadi adegannya yang dihaluskan sedikit.
const SCRUB = matchMedia('(pointer: fine)').matches || 0.4;
let lenis;
function gulir() {
  lenis = new Lenis();
  lenis.on('scroll', ScrollTrigger.update);
  const putar = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(putar);
  return () => { gsap.ticker.remove(putar); lenis.destroy(); };
}
const $ = (s, di = document) => di.querySelector(s), $$ = (s, di = document) => [...di.querySelectorAll(s)];
// Layar birunya ternyata muka laci dari dekat: mengecil ke tempatnya, lalu isinya keluar. Judulnya terbaca sebelum satu detik.
function bukaan(lebar) {
  const tirai = $('.tirai');
  if (!tirai || getComputedStyle(tirai).display === 'none') return;
  try { sessionStorage.dibuka = 1; } catch {}
  // Dibuka di tengah halaman, atau skripnya telat sampai tirainya sudah hilang sendiri.
  if (scrollY > 40 || performance.now() > 2600) return tirai.remove();
  tirai.style.animation = 'none';
  const muka = $(lebar ? '.depan' : '.lambang .dpn').getBoundingClientRect(), s = muka.width / 48, senyum = $('svg', tirai), awal = senyum.getBoundingClientRect();
  // Muka laci mulai di (2, 23) sebesar 44x22 dari 48 satuan, senyumnya di (13, 29) selebar 22.
  const potong = `inset(${muka.top + 23 * s}px ${tirai.clientWidth - muka.left - 46 * s}px ${tirai.clientHeight - muka.top - 45 * s}px ${muka.left + 2 * s}px round ${4.5 * s}px)`;
  const judul = SplitText.create('.lemari h1', { type: 'lines', mask: 'lines' });
  gsap.set(judul.masks, { paddingBottom: '0.14em', marginBottom: '-0.14em' });
  const cepat = () => tl.timeScale(4), HENTI = ['wheel', 'touchstart', 'keydown'];
  const tl = gsap.timeline({ onComplete: () => { judul.revert(); HENTI.forEach((n) => removeEventListener(n, cepat)); } })
    .fromTo(senyum, { transformOrigin: '50% 0', scaleY: 0 }, { scaleY: 1, duration: 0.3, ease: 'power3.out' }, 0)
    .set(senyum, { transformOrigin: '0 0' }, 0.31)
    .fromTo(tirai, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: potong, duration: 0.6, ease: 'power3.inOut' }, 0.32)
    .to(senyum, { x: muka.left + 13 * s - awal.left, y: muka.top + 29 * s - awal.top, scale: (22 * s) / awal.width, duration: 0.6, ease: 'power3.inOut' }, 0.32)
    .set(tirai, { autoAlpha: 0 }, 0.93)
    .fromTo(judul.lines, { yPercent: 115 }, { yPercent: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08 }, 0.5)
    .fromTo('.lemari .pengantar, .lemari .deret > *', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06, clearProps: 'all' }, 0.65)
    .fromTo(lebar ? '.belakang path' : '.lambang .blk path', { y: 16 }, { y: 0, duration: 0.5, ease: 'power3.out', stagger: -0.08 }, 0.85);
  if (lebar) {
    const f = $$('.terbang > div').filter((b) => b.offsetParent), arah = (i) => { const r = f[i].parentNode.getBoundingClientRect(); return [muka.left + muka.width / 2 - r.left - r.width / 2, muka.top + 30 * s - r.top - r.height / 2]; };
    // Mendatar dan tegaknya beda laju, jadi jalurnya melengkung.
    tl.fromTo(f, { x: (i) => arah(i)[0], scale: 0.3, rotation: (i) => (i % 2 ? 40 : -40) }, { x: 0, scale: 1, rotation: 0, duration: 0.9, ease: 'power2.out', stagger: 0.03 }, 0.88)
      .fromTo(f, { y: (i) => arah(i)[1] }, { y: 0, duration: 0.9, ease: 'power4.out', stagger: 0.03 }, 0.88);
  }
  HENTI.forEach((n) => addEventListener(n, cepat, { passive: true, once: true }));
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
  const lemari = document.querySelector('.lemari'), layar = lemari.querySelector('.layar');
  lemari.classList.add('terbuka');
  const isi = lemari.querySelector('.lemari-isi'), T = () => Math.max(540, innerHeight);
  // Lacinya sebesar ruang yang tersisa di bawah tombol, dan senyumnya selalu terlihat.
  const lebar = () => gsap.utils.clamp(260, 680, (T() - isi.offsetTop - isi.offsetHeight - 24) / 0.92);
  const ukur = () => lemari.style.setProperty('--lebar', lebar() + 'px');
  ukur();
  ScrollTrigger.addEventListener('refreshInit', ukur);
  const atas = () => T() - lebar() * 0.92, muka = () => atas() + lebar() * 0.47; // tepi atas muka laci
  const kecil = () => (lebar() * 0.8) / layar.offsetWidth;
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: lemari, start: 'top top', end: '+=150%', pin: true, scrub: SCRUB, invalidateOnRefresh: true } })
    .set('.laci', { y: atas }, 0)
    .to('.terbang', { x: (i, b) => lemari.clientWidth / 2 - b.offsetLeft - b.offsetWidth / 2, y: (i, b) => muka() + lebar() * 0.14 - b.offsetTop - b.offsetHeight / 2, scale: 0.3, duration: 0.2, ease: 'power2.in', stagger: 0.008 }, 0)
    .set('.terbang', { autoAlpha: 0 }, 0.29)
    .to('.lemari-isi', { y: -80, autoAlpha: 0, duration: 0.25 }, 0.12)
    // Naik dari balik muka laci, baru lacinya menyingkir dan layarnya membesar.
    .fromTo(layar, { transformOrigin: '50% 0', scale: kecil, y: () => muka() + 12 }, { y: () => muka() - layar.offsetHeight * kecil() * 0.72, duration: 0.45, ease: 'power1.out' }, 0)
    .to('.belakang', { y: () => T() + 40, duration: 0.45, ease: 'power1.in' }, 0.1)
    .to('.depan', { y: () => T() + 40, scale: 1.25, duration: 0.45, ease: 'power2.in' }, 0.4)
    .to(layar, { scale: 1, y: 0, duration: 0.5, ease: 'power2.inOut' }, 0.45)
    .to({}, { duration: 0.1 });
  return () => {
    ScrollTrigger.removeEventListener('refreshInit', ukur);
    lemari.classList.remove('terbuka');
  };
}

// Dinding nama file. Setiap huruf menyisihkan yang tidak cocok; kalau tinggal sedikit, sisanya terbang ke tengah.
const ruang = $('.telusur .ruang'), kotak = $('.telusur input'), nama = $$('.dinding b');
function susun(lama = 0.6) {
  const kata = kotak.value.toLowerCase().split(/\s+/).filter(Boolean), tampak = nama.filter((b) => b.parentNode.offsetParent);
  const cocok = tampak.filter((b) => kata.every((k) => b.textContent.toLowerCase().includes(k)));
  const dekat = kata.length > 0 && cocok.length > 0 && cocok.length < 5, r = ruang.getBoundingClientRect(), t = $('.tempat').getBoundingClientRect();
  const besar = innerWidth < 640 ? 1.15 : 1.5, tinggi = innerWidth < 640 ? 34 : 42;
  for (const b of tampak) {
    const n = cocok.indexOf(b), a = b.parentNode;
    b.classList.toggle('ada', kata.length > 0 && n >= 0);
    gsap.to(b, n < 0
      ? { x: 0, y: dekat || !cocok.length ? 70 : 0, scale: 1, opacity: dekat || !cocok.length ? 0 : 0.16, duration: lama * 0.8, ease: 'power2.in', overwrite: true }
      : { x: dekat ? t.left - r.left - a.offsetLeft : 0, y: dekat ? t.top - r.top + n * tinggi - a.offsetTop : 0, scale: dekat ? besar : 1, opacity: 1, duration: lama, delay: dekat ? n * lama * 0.1 : 0, ease: 'power3.out', overwrite: true });
  }
  gsap.to('.ketemu', { opacity: dekat ? 1 : 0, duration: lama * 0.5, overwrite: true });
  $('.status').textContent = !kata.length ? '' : cocok.length ? cocok.length + ' file' : 'Tidak ada yang cocok. Coba "surat" atau "scan".';
}
kotak.oninput = () => susun(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.6);

function telusur() {
  const bagian = $('.telusur'), kata = 'laporan';
  let sendiri = false;
  bagian.classList.add('hidup');
  gsap.set('.ketemu', { opacity: 0 });
  const ambil = () => { sendiri = true; };
  kotak.addEventListener('pointerdown', ambil);
  kotak.addEventListener('keydown', ambil);
  // Namanya berjatuhan ke tempatnya sebelum layarnya berhenti.
  gsap.fromTo('.dinding span', { y: (i) => -160 - ((i * 73) % 420), opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', stagger: { each: 0.012, from: 'random' }, scrollTrigger: { trigger: bagian, start: 'top 75%', end: 'top -20%', scrub: SCRUB } });
  const ketik = { n: 0 };
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: bagian, start: 'top top', end: 'bottom bottom', scrub: SCRUB, invalidateOnRefresh: true } });
  const pecah = SplitText.create('.kalimat span', { type: 'words', tag: 'span', aria: 'none' });
  gsap.set(pecah.words, { opacity: 0.12 });
  tl.fromTo(pecah.words, { opacity: 0.12 }, { opacity: 1, duration: 0.05, stagger: 0.018 }, 0)
    .to('.kalimat span', { y: -60, opacity: 0, duration: 0.07, ease: 'power2.in' }, 0.29)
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
    bagian.classList.remove('hidup');
    kotak.value = '';
    gsap.killTweensOf([...nama, '.ketemu']);
    gsap.set([...nama, '.ketemu'], { clearProps: 'all' });
    nama.forEach((b) => b.classList.remove('ada'));
    $('.status').textContent = '';
  };
}

// 10.000 titik, satu untuk tiap file di folder uji, menyusun diri jadi angkanya.
function laju() {
  const bagian = $('.laju'), kanvas = $('canvas', bagian), c = kanvas.getContext('2d'), N = 10000, p = { n: 0 };
  const acak = Float32Array.from({ length: N * 3 }, Math.random), KUNCI = [[0, 0], [0.2, 1], [0.36, 1], [0.48, 2], [0.62, 2], [0.8, 3], [1, 3]];
  let L, T, bentuk, sisi, tinta, lalu;
  bagian.classList.add('hidup');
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
    c.clearRect(0, 0, L, T);
    c.fillStyle = tinta;
    for (let i = 0; i < N; i++) {
      let e = q * 1.5 - acak[N + i] * 0.5; e = e < 0 ? 0 : e > 1 ? 1 : e; e = e * e * (3 - 2 * e);
      const x = A[i * 2] + (B[i * 2] - A[i * 2]) * e, y = A[i * 2 + 1] + (B[i * 2 + 1] - A[i * 2 + 1]) * e;
      c.fillRect(x, y, s, s);
    }
  };
  const siapkan = () => {
    tinta = getComputedStyle(kanvas).color; lalu = '';
    const d = Math.min(2, devicePixelRatio);
    if (L === kanvas.clientWidth && T === kanvas.clientHeight && bentuk) return gambar();
    L = kanvas.clientWidth; T = kanvas.clientHeight;
    kanvas.width = L * d; kanvas.height = T * d; c.setTransform(d, 0, 0, d, 0, 0);
    const sebar = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { sebar[i * 2] = acak[i] * L; sebar[i * 2 + 1] = (0.27 + acak[N * 2 + i] * 0.55) * T; }
    const jadi = [['0,2 detik', '0,2 detik'], ['0,3 detik', '0,2 detik'], ['77 MB', '77 MB']].map((t) => raster(...t));
    bentuk = [sebar, ...jadi.map((j) => j[0])]; sisi = [2, ...jadi.map((j) => j[1])];
    gambar();
  };
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: bagian, start: 'top top', end: 'bottom bottom', scrub: SCRUB } }).to(p, { n: 1, duration: 1, onUpdate: gambar }, 0);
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
  return () => { ada = false; warna.disconnect(); ScrollTrigger.removeEventListener('refresh', segar); bagian.classList.remove('hidup'); };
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
function teken(lebar) {
  const surat = $('.surat'), ttd = $('.ttd');
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: lebar ? '.teken' : surat, start: lebar ? 'top top' : 'top 40%', end: lebar ? '+=100%' : 'bottom 65%', pin: lebar, scrub: SCRUB, invalidateOnRefresh: true } })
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
  const bagian = $('.lima'), arena = $('.arena'), tab = $$('.situs'), tr = $$('.lima tbody tr');
  bagian.classList.add('main');
  const pusat = (i) => {
    const a = arena.getBoundingClientRect(), t = tr[i].querySelector('svg').getBoundingClientRect(), b = tab[i];
    return { x: t.left - a.left + t.width / 2 - b.offsetLeft - b.offsetWidth / 2, y: t.top - a.top + t.height / 2 - b.offsetTop - b.offsetHeight / 2 };
  };
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: bagian, start: 'top top', end: '+=100%', pin: true, scrub: SCRUB, invalidateOnRefresh: true } })
    .fromTo('.arena .jendela', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.05);
  tab.forEach((b, i) => {
    const t = 0.12 + i * 0.1;
    tl.to(b, { x: () => pusat(i).x, y: () => pusat(i).y, rotation: 0, scale: 0.07, duration: 0.34, ease: 'power3.inOut' }, t)
      .to(b, { autoAlpha: 0, duration: 0.05 }, t + 0.3)
      .fromTo(tr[i].querySelectorAll('.nama'), { opacity: 0 }, { opacity: 1, duration: 0.08 }, t + 0.28)
      .fromTo(tr[i].querySelector('.aksi'), { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: 0.1, ease: 'power3.out' }, t + 0.32);
  });
  tl.to({}, { duration: 0.12 });
  return () => bagian.classList.remove('main');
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
  const sapu = gsap.fromTo(p, { n: 100 }, { n: 12, ease: 'none', onUpdate: taruh, scrollTrigger: { trigger: kotak, start: () => (innerWidth < 1024 ? 'top 70%' : 'top 55%'), end: () => (innerWidth < 1024 ? 'top 25%' : 'bottom 95%'), scrub: SCRUB } });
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
function akhir() {
  const semua = $('.akhir'), kandang = $('.kandang'), ujung = $('.ujung'), senyum = $('.senyum'), titik = $('.titik');
  semua.classList.add('main');
  // Ukuran logo 48 satuan. Muka laci mulai di (2, 23) sebesar 44x22, senyumnya di (13, 29) selebar 22.
  const s = () => kandang.offsetWidth / 48, x0 = () => kandang.offsetLeft, y0 = () => kandang.offsetTop;
  const potong = () => `inset(${y0() + 23 * s()}px ${semua.clientWidth - x0() - 46 * s()}px ${semua.clientHeight - y0() - 45 * s()}px ${x0() + 2 * s()}px round ${4.5 * s()}px)`;
  const asal = () => { const t = titik.getBoundingClientRect(), u = ujung.getBoundingClientRect(); return { x: t.left - u.left + senyum.offsetLeft, y: t.top - u.top + senyum.offsetTop }; };
  const tl = jatuh(gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: semua, start: 'top top', end: '+=190%', pin: true, scrub: SCRUB, invalidateOnRefresh: true } }))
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
  return () => { ujung.removeEventListener('focusin', buka); semua.classList.remove('main'); };
}
function akhirHp() {
  jatuh(gsap.timeline({ scrollTrigger: { trigger: '.kandang', start: 'top 85%', end: 'bottom 60%', scrub: SCRUB } }));
  gsap.timeline({ scrollTrigger: { trigger: '.besar', start: 'clamp(top 92%)', once: true } })
    .fromTo('.huruf b', { yPercent: 105 }, { yPercent: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0)
    .fromTo('.senyum', { y: -90, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, 0.5);
  return () => {};
}

const siap = document.fonts.ready.then(() => { ScrollTrigger.sort(); ScrollTrigger.refresh(); });
gsap.matchMedia().add({ lebar: '(min-width: 64rem)', gerak: '(prefers-reduced-motion: no-preference)' }, (konteks) => {
  const { lebar, gerak } = konteks.conditions, bersih = [];
  if (!gerak) return;
  let hidup = true;
  bersih.push(gulir(), () => { hidup = false; $('.tirai')?.remove(); });
  if (lebar) bersih.push(pembuka(), melayang());
  bersih.push(telusur(), laju());
  teken(lebar);
  if (lebar) bersih.push(lima());
  map();
  kirim();
  tema();
  judul();
  bersih.push(lebar ? akhir() : akhirHp());
  ScrollTrigger.sort();
  siap.then(() => { if (hidup) konteks.add(() => bukaan(lebar)); });
  return () => bersih.forEach((f) => f());
});
