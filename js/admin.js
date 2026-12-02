/* Dashboard Admin Logic: membaca & menyimpan data/content.json via PHP API */
'use strict';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => root.querySelectorAll(s);

const CONFIG = {
  dataUrl: 'data/content.json',
  saveApi: 'api/save-content.php',
  uploadApi: 'api/upload.php'
};

const DEFAULT_STATE = {
  settings: { name: '', start: '', capsule: '', secret: '' },
  heroPhotos: [],
  quotes: [],
  story: [],
  petNames: [],
  gallery: [],
  letters: [],
  reasons: [],
  dreams: [],
  songs: []
};

let state = structuredClone(DEFAULT_STATE);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

function toast(msg, type = 'ok') {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.className = 'show ' + type;
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.className = ''; }, 3500);
}

function renderThumbContent(value) {
  const clean = String(value ?? '').trim();
  if (!clean) return 'Belum ada foto';
  return `<img src="${esc(clean)}" alt="Preview" onerror="this.remove();this.parentElement.textContent='Gambar belum ada'">`;
}

function photoFieldHTML(label, value, keyAttr) {
  return `
    <div class="full">
      <label><span>${esc(label)}</span></label>
      <div class="photo-field">
        <div class="thumb">${renderThumbContent(value)}</div>
        <div class="photo-inputs">
          <input type="text" class="photo-path-input" placeholder="images/nama-foto.jpg" value="${esc(value)}" ${keyAttr}>
          <div class="upload-row">
            <input type="file" accept="image/*" class="file-uploader">
            <span class="upload-status">Pilih file JPG/PNG/WebP untuk upload otomatis</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ---------- Upload Gambar ke PHP ----------
async function uploadImage(file, onSuccess, statusEl) {
  const fd = new FormData();
  fd.append('file', file);
  if (statusEl) statusEl.textContent = 'Mengunggah...';
  try {
    const res = await fetch(CONFIG.uploadApi, { method: 'POST', body: fd });
    const rawText = await res.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error('Respons server bukan JSON valid (cek api/upload.php)');
    }
    if (!res.ok || !data.ok) throw new Error(data.error || 'Upload gagal');
    if (statusEl) statusEl.textContent = 'Berhasil diunggah';
    onSuccess(data.path);
    toast('Foto berhasil diunggah!');
  } catch (err) {
    if (statusEl) statusEl.textContent = 'Gagal: ' + err.message;
    toast('Gagal unggah foto: ' + err.message, 'err');
  }
}

// ---------- Helper Daftar Dinamis ----------
function moveItem(arr, index, dir) {
  const target = index + dir;
  if (!Array.isArray(arr) || target < 0 || target >= arr.length) return;
  [arr[index], arr[target]] = [arr[target], arr[index]];
  renderAll();
}

function removeItem(arr, index) {
  if (!Array.isArray(arr) || !confirm('Hapus item ini?')) return;
  arr.splice(index, 1);
  renderAll();
}

function wrapCard(title, arrName, index, innerHTML) {
  return `
    <div class="item-card" data-arr="${arrName}" data-idx="${index}">
      <div class="item-header">
        <span class="item-badge">${esc(title)} #${index + 1}</span>
        <div class="item-controls">
          <button type="button" class="btn btn-sm btn-ghost" data-act="up" title="Geser naik">↑</button>
          <button type="button" class="btn btn-sm btn-ghost" data-act="down" title="Geser turun">↓</button>
          <button type="button" class="btn btn-sm btn-danger" data-act="del">Hapus</button>
        </div>
      </div>
      <div class="form-grid">${innerHTML}</div>
    </div>
  `;
}

// ---------- Render Semua Bagian ----------
function renderSettings() {
  const s = state.settings || {};
  if ($('#set-name')) $('#set-name').value = s.name || '';
  if ($('#set-start')) $('#set-start').value = s.start || '';
  if ($('#set-capsule')) $('#set-capsule').value = s.capsule || '';
  if ($('#set-secret')) $('#set-secret').value = s.secret || '';
}

function setListHTML(selector, html) {
  const el = $(selector);
  if (el) el.innerHTML = html;
}

function renderAll() {
  renderSettings();

  setListHTML('#list-heroPhotos', (state.heroPhotos || []).map((src, i) =>
    wrapCard('Foto Hero', 'heroPhotos', i, photoFieldHTML('Path / Upload Foto', src, 'data-field="_self"'))
  ).join(''));

  setListHTML('#list-quotes', (state.quotes || []).map((q, i) =>
    wrapCard('Kutipan', 'quotes', i, `
      <label class="full"><span>Teks Kutipan</span>
        <textarea rows="2" data-field="_self">${esc(q)}</textarea>
      </label>
    `)
  ).join(''));

  setListHTML('#list-story', (state.story || []).map((it, i) =>
    wrapCard('Momen', 'story', i, `
      <label><span>Tanggal / Waktu</span><input type="text" data-field="date" value="${esc(it.date)}" placeholder="12 Mei 2019"></label>
      <label><span>Judul Momen</span><input type="text" data-field="title" value="${esc(it.title)}"></label>
      <label class="full"><span>Cerita Singkat</span><textarea rows="3" data-field="text">${esc(it.text)}</textarea></label>
      ${photoFieldHTML('Foto Momen', it.photo, 'data-field="photo"')}
    `)
  ).join(''));

  setListHTML('#list-petNames', (state.petNames || []).map((it, i) =>
    wrapCard('Nama Kecil', 'petNames', i, `
      <label><span>Nama Panggilan</span><input type="text" data-field="name" value="${esc(it.name)}"></label>
      <label><span>Sejak (opsional)</span><input type="text" data-field="since" value="${esc(it.since)}" placeholder="2019"></label>
      <label class="full"><span>Makna / Cerita</span><textarea rows="2" data-field="meaning">${esc(it.meaning)}</textarea></label>
      ${photoFieldHTML('Foto Pendukung (opsional)', it.photo, 'data-field="photo"')}
    `)
  ).join(''));

  setListHTML('#list-gallery', (state.gallery || []).map((it, i) =>
    wrapCard('Foto Galeri', 'gallery', i, `
      <label class="full"><span>Caption Polaroid</span><input type="text" data-field="caption" value="${esc(it.caption)}"></label>
      ${photoFieldHTML('Foto Galeri', it.photo, 'data-field="photo"')}
    `)
  ).join(''));

  setListHTML('#list-letters', (state.letters || []).map((it, i) =>
    wrapCard('Surat', 'letters', i, `
      <label class="full"><span>Judul Amplop (opsional)</span><input type="text" data-field="title" value="${esc(it.title)}" placeholder="Buka saat rindu..."></label>
      <label class="full"><span>Isi Surat</span><textarea rows="4" data-field="text">${esc(it.text)}</textarea></label>
    `)
  ).join(''));

  setListHTML('#list-reasons', (state.reasons || []).map((r, i) =>
    wrapCard('Alasan', 'reasons', i, `
      <label class="full"><span>Teks Alasan</span>
        <textarea rows="2" data-field="_self">${esc(r)}</textarea>
      </label>
    `)
  ).join(''));

  setListHTML('#list-dreams', (state.dreams || []).map((it, i) =>
    wrapCard('Impian', 'dreams', i, `
      <label><span>Judul Impian</span><input type="text" data-field="title" value="${esc(it.title)}"></label>
      <label class="checkbox-row" style="align-self:end;padding-bottom:8px">
        <input type="checkbox" data-field="done" ${it.done ? 'checked' : ''}>
        <span>Sudah terwujud</span>
      </label>
      <label class="full"><span>Catatan</span><textarea rows="2" data-field="note">${esc(it.note)}</textarea></label>
      ${photoFieldHTML('Foto / Ilustrasi Impian', it.photo, 'data-field="photo"')}
    `)
  ).join(''));

  setListHTML('#list-songs', (state.songs || []).map((it, i) =>
    wrapCard('Lagu', 'songs', i, `
      <label><span>Judul Lagu</span><input type="text" data-field="title" value="${esc(it.title)}"></label>
      <label><span>Penyanyi / Artis (opsional)</span><input type="text" data-field="artist" value="${esc(it.artist)}"></label>
      <label class="full"><span>Link YouTube / Spotify</span><input type="url" data-field="url" value="${esc(it.url)}" placeholder="https://www.youtube.com/watch?v=..."></label>
      <label class="full"><span>Kenangan tentang lagu ini</span><textarea rows="2" data-field="description">${esc(it.description)}</textarea></label>
      ${photoFieldHTML('Cover Lagu', it.cover, 'data-field="cover"')}
    `)
  ).join(''));
}

// ---------- Inisialisasi Event & Data ----------
function initAdmin() {
  // Navigasi Tab
  $$('#nav-tabs .tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetPanel = $('#panel-' + btn.dataset.tab);
      if (!targetPanel) return;
      $$('#nav-tabs .tab').forEach((b) => b.classList.remove('active'));
      $$('.panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      targetPanel.classList.add('active');
    });
  });

  // Input teks & checkbox
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'set-name') state.settings.name = el.value;
    if (el.id === 'set-start') state.settings.start = el.value;
    if (el.id === 'set-capsule') state.settings.capsule = el.value;
    if (el.id === 'set-secret') state.settings.secret = el.value;

    const card = el.closest('.item-card');
    if (!card || !el.dataset.field) return;

    const arr = state[card.dataset.arr];
    const idx = Number(card.dataset.idx);
    const field = el.dataset.field;
    if (!arr || arr[idx] === undefined) return;

    if (field === '_self') {
      arr[idx] = el.value;
    } else if (el.type === 'checkbox') {
      arr[idx][field] = el.checked;
    } else {
      arr[idx][field] = el.value;
    }

    // Perbarui preview thumbnail secara langsung saat path diketik manual
    if (el.classList.contains('photo-path-input')) {
      const thumb = el.closest('.photo-field')?.querySelector('.thumb');
      if (thumb) thumb.innerHTML = renderThumbContent(el.value);
    }
  });

  // Upload gambar otomatis
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!el.classList.contains('file-uploader') || !el.files?.[0]) return;

    const file = el.files[0];
    const card = el.closest('.item-card');
    const box = el.closest('.photo-field');
    const textInput = box?.querySelector('.photo-path-input');
    const statusEl = box?.querySelector('.upload-status');
    const thumb = box?.querySelector('.thumb');

    uploadImage(file, (newPath) => {
      if (textInput) textInput.value = newPath;
      if (thumb) thumb.innerHTML = renderThumbContent(newPath);

      const arr = state[card?.dataset.arr];
      const idx = Number(card?.dataset.idx);
      const field = textInput?.dataset.field;
      if (arr && arr[idx] !== undefined && field) {
        if (field === '_self') arr[idx] = newPath;
        else arr[idx][field] = newPath;
      }
    }, statusEl).finally(() => {
      el.value = ''; // Reset input file agar file yang sama bisa dipilih ulang
    });
  });

  // Tambah, Urutkan, Hapus Item
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add]');
    if (addBtn) {
      const key = addBtn.dataset.add;
      const templates = {
        heroPhotos: () => '',
        quotes: () => '',
        story: () => ({ date: '', title: '', text: '', photo: '' }),
        petNames: () => ({ name: '', since: '', meaning: '', photo: '' }),
        gallery: () => ({ caption: '', photo: '' }),
        letters: () => ({ title: '', text: '' }),
        reasons: () => '',
        dreams: () => ({ title: '', done: false, photo: '', note: '' }),
        songs: () => ({ title: '', artist: '', description: '', cover: '', url: '' })
      };
      if (!templates[key]) return;
      state[key] = Array.isArray(state[key]) ? state[key] : [];
      state[key].push(templates[key]());
      renderAll();
      return;
    }

    const actBtn = e.target.closest('[data-act]');
    if (actBtn) {
      const card = actBtn.closest('.item-card');
      if (!card) return;
      const arr = state[card.dataset.arr];
      const idx = Number(card.dataset.idx);
      const act = actBtn.dataset.act;
      if (act === 'up') moveItem(arr, idx, -1);
      if (act === 'down') moveItem(arr, idx, 1);
      if (act === 'del') removeItem(arr, idx);
    }
  });

  // Simpan ke Server
  const btnSave = $('#btn-save');
  if (btnSave) {
    btnSave.addEventListener('click', async () => {
      btnSave.disabled = true;
      btnSave.textContent = 'Menyimpan...';
      try {
        const res = await fetch(CONFIG.saveApi, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(state)
        });
        const rawText = await res.text();
        let data;
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error('Respons server bukan JSON valid (cek api/save-content.php)');
        }
        if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal menyimpan');
        toast('Semua perubahan berhasil disimpan ke content.json!');
      } catch (err) {
        toast('Gagal menyimpan: ' + err.message, 'err');
      } finally {
        btnSave.disabled = false;
        btnSave.textContent = 'Simpan Perubahan';
      }
    });
  }

  // Export JSON Backup
  const btnExport = $('#btn-export');
  if (btnExport) {
    btnExport.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'content-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  bootAdmin();
}

async function bootAdmin() {
  try {
    const res = await fetch(CONFIG.dataUrl + '?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const loaded = await res.json();
    state = {
      ...structuredClone(DEFAULT_STATE),
      ...loaded,
      settings: {
        ...DEFAULT_STATE.settings,
        ...(loaded.settings || {})
      }
    };
    renderAll();
  } catch (err) {
    renderAll(); // Tetap render form kosong agar tidak macet jika file belum ada
    toast('Gagal memuat data/content.json: ' + err.message, 'err');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdmin);
} else {
  initAdmin();
}