const bagian = [...document.querySelectorAll('.isi section')], kanan = document.querySelector('.kanan'), kotak = document.querySelector('#cari-docs'), hasil = kotak.nextElementSibling;
// Bagian yang sedang dibaca ditandai di kiri, dan subjudulnya tampil di kanan.
let kini;
const tandai = () => {
  const s = bagian.findLast((b) => b.getBoundingClientRect().top < innerHeight * 0.35) ?? bagian[0];
  if (s === kini) return;
  kini = s;
  for (const a of document.querySelectorAll('.kiri a')) a.hash === '#' + s.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  const sub = [...s.querySelectorAll('h3')];
  kanan.replaceChildren(...(sub.length ? [Object.assign(document.createElement('h2'), { textContent: 'Di bagian ini' })] : []), ...sub.map((h, i) => {
    h.id ||= s.id + '-' + (i + 1);
    return Object.assign(document.createElement('a'), { href: '#' + h.id, textContent: h.textContent });
  }));
};
addEventListener('scroll', tandai, { passive: true });
tandai();
// "wifi" harus menemukan "Wi-Fi".
const rata = (t) => t.toLowerCase().replace(/(?<=\w)-(?=\w)/g, '');
kotak.oninput = () => {
  const kata = rata(kotak.value).split(/\s+/).filter(Boolean);
  hasil.hidden = !kata.length;
  const cocok = bagian.filter((s) => kata.every((k) => rata(s.innerText).includes(k)));
  hasil.replaceChildren(...cocok.map((s) => {
    const li = document.createElement('li'), a = document.createElement('a'), kecil = document.createElement('small');
    const teks = s.innerText.replace(/\s+/g, ' '), di = Math.max(0, rata(teks).indexOf(kata[0]) - 30);
    a.href = '#' + s.id; a.textContent = s.querySelector('h2').textContent; kecil.textContent = (di ? '…' : '') + teks.slice(di, di + 90) + '…';
    a.append(kecil); li.append(a); return li;
  }));
  if (!cocok.length) hasil.append(Object.assign(document.createElement('li'), { className: 'tidak', textContent: 'Tidak ada yang cocok dengan "' + kotak.value.trim() + '".' }));
};
hasil.onclick = () => { hasil.hidden = true; kotak.value = ''; };
addEventListener('keydown', (e) => {
  if (e.key === '/' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); kotak.focus(); }
  if (e.key === 'Escape') { hasil.hidden = true; kotak.blur(); }
});
