/* Cerita Kita: logika halaman.
   Semua konten ada di data/content.json (bukan di sini). */
'use strict';

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const render = (sel, html) => {
  const el = $(sel);
  if (el) el.innerHTML = html;
};

// ---------- Konfigurasi Supabase (gunakan key anon public, bukan service_role) ----------
const SUPABASE_URL = 'https://oliwjarqeqpxgxtlvtmn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9saXdqYXJxZXFweGd4dGx2dG1uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNjY1NjcsImV4cCI6MjExMTc0MjU2N30.1F4D7dVebeBh4aneLXxuytg2Z7E5IwElORSmgMUlw3c'; // pastikan key anon public utuh di antara tanda kutip
const sb = (window.supabase && SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.startsWith('TEMPEL_'))
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// ---------- Keamanan: semua teks dari data di-escape sebelum masuk innerHTML ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));
const safeImg = (u) => (u && !/^\s*(javascript|data|vbscript):/i.test(u) ? u : '');
const safeLink = (u) => (/^https?:\/\//i.test(u || '') ? u : '#');

// Foto: tampilkan gambar bila ada. Kalau gagal dimuat, listener 'error' di bawah
// mengganti dengan teks label (atau menghapus kotaknya bila diberi removeOnError).
const ph = (label, src, { removeOnError = false, style = '' } = {}) => {
  const s = safeImg(src);
  const st = style ? ` style="${esc(style)}"` : '';
  if (!s) return `<div class="ph"${st}>${esc(label)}</div>`;
  const attr = removeOnError ? 'data-remove' : `data-label="${esc(label)}"`;
  return `<div class="ph" ${attr}${st}><img src="${esc(s)}" alt="${esc(label)}"></div>`;
};
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement)) return;
  const box = img.closest('.ph');
  if (!box) return;
  if (box.hasAttribute('data-remove')) box.remove();
  else box.textContent = box.dataset.label || '';
}, true);

const motion = !matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- Slider generik: crossfade + titik + autoplay, jeda saat hover/sentuh ----------
function slider(n, show, dotsId, host, ms) {
  if (!n) return;
  let i = 0, t;
  const d = $(dotsId);
  d.innerHTML = Array.from({ length: n }, (_, k) => `<button aria-label="Slide ${k + 1}"></button>`).join('');
  const go = (k) => { i = (k + n) % n; show(i); [...d.children].forEach((b, j) => b.classList.toggle('on', j === i)); };
  const run = () => { if (motion) t = setInterval(() => go(i + 1), ms); };
  const stop = () => clearInterval(t);
  [...d.children].forEach((b, k) => (b.onclick = () => { stop(); go(k); run(); }));
  const el = $(host);
  ['mouseenter', 'touchstart'].forEach((e) => el.addEventListener(e, stop, { passive: true }));
  ['mouseleave', 'touchend'].forEach((e) => el.addEventListener(e, run));
  go(0); run();
}

// ---------- Memuat data lalu menjalankan halaman ----------
async function boot() {
  let content;
  try {
    const res = await fetch('data/content.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    content = await res.json();
  } catch (err) {
    console.error('Gagal memuat data/content.json', err);
    document.body.insertAdjacentHTML('afterbegin',
      '<p role="alert" style="margin:0;padding:16px 5vw;background:#8C3B4A;color:#fff;font:600 15px Nunito,sans-serif">Konten belum bisa dimuat. Pastikan data/content.json ada, dan buka halaman lewat server (misalnya Live Server di VS Code), bukan dengan klik dua kali file-nya.</p>');
    return;
  }
  init(content);
}

function init(C) {
  const S = C.settings;
  const NAME = S.name;
  const quotes = C.quotes || [];
  const pets = C.petNames || [];
  $$('[data-n]').forEach((e) => (e.textContent = NAME));

  // hero
  render('#slides', quotes.map((_, k) => `<div class="slide">${ph('Foto ' + (k + 1) + ': ganti dengan fotomu', (C.heroPhotos || [])[k])}</div>`).join(''));
  const sl = [...$$('.slide')];
  slider(quotes.length, (i) => {
    sl.forEach((s, k) => s.classList.toggle('on', k === i));
    const q = $('#hq'); q.style.opacity = 0;
    setTimeout(() => { q.textContent = '“' + quotes[i] + '”'; q.style.opacity = 1; }, 300);
  }, '#hd', '#hero', 5500);

  // kelopak, hati melayang, dan bintang kelap-kelip di hero
  if (motion) {
    const scatter = (n, cls, css, text) => {
      for (let k = 0; k < n; k++) {
        const el = document.createElement('i');
        el.className = cls;
        if (text) el.textContent = text;
        el.style.cssText = css();
        $('#hero').appendChild(el);
      }
    };
    const r = Math.random;
    scatter(10, 'petal', () => `left:${r() * 100}%;animation-duration:${9 + r() * 9}s;animation-delay:${-r() * 12}s`);
    scatter(8, 'heart-float', () => `left:${r() * 100}%;animation-duration:${7 + r() * 6}s;animation-delay:${-r() * 10}s;font-size:${12 + r() * 10}px`, '♥');
    scatter(15, 'sparkle', () => `left:${r() * 100}%;top:${r() * 80}%;animation-duration:${2 + r() * 3}s;animation-delay:${-r() * 3}s;width:${4 + r() * 4}px;height:${4 + r() * 4}px`);
  }

  // efek klik tombol: ledakan hati kecil
  $('#hero-btn').onclick = (e) => {
    for (let i = 0; i < 6; i++) {
      const burst = document.createElement('span');
      burst.textContent = '♥';
      burst.style.cssText = `position:absolute;left:${e.clientX + (Math.random() * 60 - 30)}px;top:${e.clientY + (Math.random() * 60 - 30)}px;color:var(--wine);font-size:18px;pointer-events:none;z-index:99;transition:all 0.8s ease-out;opacity:1;transform:scale(1)`;
      document.body.appendChild(burst);
      setTimeout(() => { burst.style.transform = 'translateY(-50px) scale(1.5)'; burst.style.opacity = '0'; }, 20);
      setTimeout(() => burst.remove(), 800);
    }
  };

  // penghitung waktu bersama
  function tick() {
    const n = new Date();
    const totalDays = Math.floor((n - new Date(S.start)) / 864e5);
    render('#cnt', [[totalDays, 'Hari'], [n.getHours(), 'Jam'], [n.getMinutes(), 'Menit']]
      .map((a) => `<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join(''));
    const left = Math.ceil((new Date(S.capsule) - n) / 864e5);
    $('#capd').textContent = left > 0 ? left + ' hari' : 'sekarang';
  }
  tick(); setInterval(tick, 30000);

  // perjalanan
  render('#tl', (C.story || []).map((s) => `<div class="it reveal"><span class="tape"></span>${ph('Foto', s.photo)}<div><small>${esc(s.date)}</small><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div></div>`).join(''));

  // galeri (dua set agar loop mulus)
  const pols = (C.gallery || []).map((c) => `<div class="pol"><span class="tape"></span>${ph('Foto', c.photo)}<p>${esc(c.caption)}</p></div>`).join('');
  render('#track', pols + pols);

  // surat
  const letters = C.letters || [];
  render('#envs', letters.map((l, k) => `<button class="env reveal" data-k="${k}"><i>♥</i><span>${esc(l.title)}</span></button>`).join(''));
  $$('.env').forEach((b) => (b.onclick = () => { $('#lt').textContent = letters[b.dataset.k].text; $('#md').classList.add('on'); }));
  $('#mc').onclick = () => $('#md').classList.remove('on');
  $('#md').onclick = (e) => { if (e.target.id === 'md') e.target.classList.remove('on'); };

  // kartu alasan (flip)
  render('#fls', (C.reasons || []).map((r, k) => `<button class="fl reveal"><div><span><em>Alasan</em><b>#${k + 1}</b><em>♥</em></span><span>${esc(r)}</span></div></button>`).join(''));
  $$('.fl').forEach((b) => (b.onclick = () => b.classList.toggle('on')));

  // impian
  const DREAM_NOTE = 'Satu kalimat tentang mengapa ini penting untuk kita.';
  render('#drs', (C.dreams || []).map((d) => `<div class="dr reveal"><span class="tape"></span>${ph('Foto / ilustrasi', d.photo)}<h3>${esc(d.title)}</h3><p>${esc(d.note || DREAM_NOTE)}</p><label><input type="checkbox" ${d.done ? 'checked' : ''}> Sudah terwujud</label></div>`).join(''));

  // kutipan
  slider(quotes.length, (i) => {
    const q = $('#qt'); q.style.opacity = 0;
    setTimeout(() => { q.textContent = '“' + quotes[(i + 1) % quotes.length] + '”'; q.style.opacity = 1; }, 300);
  }, '#qd', '#quo', 5000);

  // lagu (tautan Spotify/YouTube)
  render('#sgs', (C.songs || []).map((s) => `
    <div class="sg reveal">
      <span class="tape"></span>
      ${ph('Cover', s.cover)}
      <div><h3>${esc(s.title)}</h3><small>${esc(s.artist)}</small><p>${esc(s.description)}</p></div>
      <a class="play" href="${esc(safeLink(s.url))}" target="_blank" rel="noopener noreferrer" aria-label="Putar ${esc(s.title)}">▶</a>
    </div>`).join(''));

  // balasan: tersimpan ke Supabase & render banyak riwayat bila ada #reply-list
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 3500); };

  async function renderReplies() {
    if (!sb || !$('#reply-list')) return;
    const { data, error } = await sb
      .from('replies')
      .select('title, message, created_at')
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) {
      console.error('Gagal memuat daftar balasan:', error);
      return;
    }
    const items = (data || []).map((r) => `
      <div class="cap" style="text-align:left;padding:18px 22px">
        <b>${esc(r.title || 'Tanpa judul')}</b>
        <p style="margin:8px 0 0;white-space:pre-line">${esc(r.message)}</p>
      </div>
    `).join('');
    render('#reply-list', items || '<p style="opacity:.7">Belum ada balasan tersimpan.</p>');
  }

  async function loadLatestReply() {
    if (sb) {
      await renderReplies();
      const { data, error } = await sb
        .from('replies')
        .select('title, message')
        .order('created_at', { ascending: false })
        .limit(1);
      if (!error && data && data[0]) {
        $('#rt').value = data[0].title || '';
        $('#rm').value = data[0].message || '';
        return;
      }
    }
    try { $('#rt').value = localStorage.getItem('rt') || ''; $('#rm').value = localStorage.getItem('rm') || ''; } catch (e) { /* penyimpanan tidak tersedia */ }
  }
  loadLatestReply();

  $('#rf').onsubmit = async (e) => {
    e.preventDefault();
    const title = $('#rt').value.trim();
    const message = $('#rm').value.trim();
    if (!message) {
      toast('Isi pesannya dulu ya ♥');
      return;
    }

    try { localStorage.setItem('rt', title); localStorage.setItem('rm', message); } catch (x) { /* abaikan */ }

    if (!sb) {
      toast('Suratmu tersimpan di browser ini ♥');
      return;
    }

    const { error } = await sb.from('replies').insert([{ title, message }]);
    if (error) {
      console.error('Supabase insert error:', error);
      toast('Gagal: ' + (error.message || error.code || 'cek console'));
      return;
    }
    toast('Suratmu tersimpan di database ♥');
    await renderReplies();
  };

  $('#egg').onclick = () => toast(S.secret);

  // nama-nama kecil
  $('#np').textContent = pets.length + ' nama, dan masih bertambah';
  render('#tags', pets.map((p, k) =>
    `<button class="tag" data-k="${k}" style="--r:${[-2, 1.5, -1, 2.5][k % 4]}deg"><span class="tape"></span><span class="hd"></span><span class="nm">${esc(p.name)}</span><small>${p.since ? 'sejak ' + esc(p.since) : '&nbsp;'}</small></button>`
  ).join('') + '<div class="tag next">ruang untuk<br>namamu yang berikutnya ♥</div>');

  const showName = (k) => {
    const p = pets[k];
    if (!p) return;
    $('#lt').innerHTML = `
      <div style="text-align: center;">
        <span style="font-size: 32px;">💌</span>
        ${p.photo ? ph('', p.photo, { removeOnError: true, style: 'height:180px;margin:14px 0;border-radius:12px' }) : ''}
        <div style="font:700 42px/1.1 'Playfair Display',serif;color:#8C3B4A;margin-top:10px;">${esc(p.name)}</div>
        ${p.since ? `<div style="font:700 18px Caveat,cursive;color:#8A7466;margin-top:4px">Mulai disematkan sejak ${esc(p.since)}</div>` : ''}
        <p style="margin:20px 0 0;font:600 20px/1.5 Nunito,sans-serif;color:#4A3A3A">“${esc(p.meaning)}”</p>
      </div>`;
    $('#md').classList.add('on');
  };
  $$('.tag[data-k]').forEach((b) => (b.onclick = () => showName(b.dataset.k)));
  $('#nday').onclick = () => showName(Math.floor(Math.random() * pets.length));

  // nama di sapaan hero dan tanda tangan kutipan berganti mengikuti pergantian kutipan
  const NAMES = [NAME, ...pets.map((p) => p.name)];
  const bindName = (quoteSel, spanSel) => {
    const sp = $(spanSel);
    if (!sp) return;
    sp.style.transition = 'opacity .3s';
    let n = 0;
    new MutationObserver(() => {
      sp.style.opacity = 0;
      setTimeout(() => { sp.textContent = NAMES[n++ % NAMES.length]; sp.style.opacity = 1; }, 300);
    }).observe($(quoteSel), { childList: true });
  };
  bindName('#hq', '.hc h1 [data-n]');
  bindName('#qt', '#quo .hand [data-n]');

  // muncul bertahap saat di-scroll
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  $$('.reveal').forEach((e) => io.observe(e));
}

boot();