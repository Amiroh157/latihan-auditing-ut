'use strict';
const app = document.getElementById('app');
const live = document.getElementById('status');
const storageKey = 'ruang-latihan-eacc4416-v1';
let data;
let state = null;
let view = 'quiz';
let essayId = 1;
let interval;
let storageAvailable = true;
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const questionById = id => data.questions.find(q => q.id === id);
const answeredCount = () => state.activeIds.filter(id => state.answers[id]).length;
const announce = text => { live.textContent = text; };
const storageNotice = () => storageAvailable ? '' : '<p class="storage-warning">Penyimpanan browser tidak tersedia. Jawaban tetap bisa dikerjakan, tetapi mungkin hilang saat halaman ditutup.</p>';

function save() {
  try {
    if (state) localStorage.setItem(storageKey, JSON.stringify(state));
    else localStorage.removeItem(storageKey);
  } catch {
    storageAvailable = false;
    announce('Penyimpanan browser tidak tersedia; sesi ini tidak dapat disimpan.');
  }
}
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) return;
    const valid = saved.version === 1
      && ['learn', 'exam'].includes(saved.mode)
      && Array.isArray(saved.activeIds) && saved.activeIds.length > 0 && saved.activeIds.length <= 50
      && new Set(saved.activeIds).size === saved.activeIds.length
      && saved.activeIds.every(id => Number.isInteger(id) && !!questionById(id))
      && Number.isInteger(saved.current) && saved.current >= 0 && saved.current < saved.activeIds.length
      && saved.answers && typeof saved.answers === 'object' && !Array.isArray(saved.answers)
      && Object.entries(saved.answers).every(([id, value]) => saved.activeIds.includes(+id) && ['A', 'B', 'C', 'D'].includes(value))
      && typeof saved.graded === 'boolean'
      && (saved.deadline === null || (Number.isFinite(saved.deadline) && saved.deadline > 0))
      && (saved.mode !== 'exam' || saved.graded || saved.deadline !== null);
    if (valid) state = saved;
    else localStorage.removeItem(storageKey);
  } catch {
    // Data lokal rusak tidak boleh menghalangi akses ke bank soal.
    state = null;
    try { localStorage.removeItem(storageKey); } catch { storageAvailable = false; }
  }
}
function validateData(value) {
  if (!value || !Array.isArray(value.questions) || value.questions.length !== 50
    || !Array.isArray(value.essays) || value.essays.length !== 20
    || !Array.isArray(value.topics) || value.topics.length !== 9 || typeof value.guide !== 'string') throw new Error('Bank soal tidak lengkap.');
  const ids = new Set();
  for (const q of value.questions) {
    if (!Number.isInteger(q.id) || q.id < 1 || q.id > 50 || ids.has(q.id)
      || typeof q.prompt !== 'string' || typeof q.html !== 'string'
      || !['A', 'B', 'C', 'D'].includes(q.answer)
      || !Array.isArray(q.options) || q.options.length !== 4
      || q.options.some((o, i) => o.label !== 'ABCD'[i] || typeof o.text !== 'string')
      || !value.topics.some(t => t.id === q.topic)) throw new Error('Format soal tidak sesuai.');
    ids.add(q.id);
  }
  for (const e of value.essays) {
    if (!Number.isInteger(e.id) || typeof e.title !== 'string' || typeof e.question !== 'string' || typeof e.answer !== 'string') throw new Error('Format uraian tidak sesuai.');
  }
  return value;
}
function tabs() {
  document.querySelectorAll('[data-view]').forEach(button => {
    if (button.dataset.view === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
}
function focusHeading() {
  const heading = document.getElementById('section-title');
  if (heading) { heading.focus({ preventScroll: true }); heading.scrollIntoView({ block: 'start', behavior: 'auto' }); }
}
function render() {
  tabs();
  if (view === 'quiz') state ? renderQuiz() : renderSetup();
  else if (view === 'essays') renderEssays();
  else if (view === 'guide') app.innerHTML = `<section class="card prose" aria-label="Panduan belajar"><h2 id="section-title" tabindex="-1">Panduan & kisi-kisi latihan</h2>${data.guide}</section>`;
  else renderResults();
  app.setAttribute('aria-busy', 'false');
  updateTimer();
}
function renderSetup() {
  app.innerHTML = `<section class="card setup">
    <div><p class="eyebrow">MULAI DARI SINI</p><h2 id="section-title" tabindex="-1">Satu langkah lebih siap.</h2>
    <p class="muted">Pilih cakupan materi dan ritme belajarmu. Kunci baru ditampilkan setelah kamu menyelesaikan sesi.</p>
    <ul class="features"><li>Pembahasan jawaban benar dan setiap pengecoh</li><li>Soal kasus, konsep, hitungan, dan keputusan auditor</li><li>Progres tersimpan otomatis di browser ini</li><li>Hasil per topik untuk menentukan apa yang perlu diulang</li></ul>
    <p class="small muted">Untuk hitungan MUS, gunakan faktor dalam soal dan bulatkan ukuran sampel ke atas. Kalkulator saat ujian asli hanya jika diizinkan UT.</p></div>
    <form id="start-form"><label class="field" for="topic">Cakupan latihan</label>
    <select id="topic" name="topic"><option value="all">Seluruh materi · 50 soal</option>${data.topics.map(t => `<option value="${t.id}">Modul ${t.id} · ${esc(t.title)} (${t.end - t.start + 1} soal)</option>`).join('')}</select>
    <fieldset class="mode-choices"><legend class="sr-only">Pilih mode latihan</legend>
    <label class="mode-choice"><input type="radio" name="mode" value="learn" checked><span><strong>Latihan mandiri</strong><small>Tanpa batas waktu. Fokus memahami alur kasus.</small></span></label>
    <label class="mode-choice"><input type="radio" name="mode" value="exam"><span><strong>Simulasi 90 menit</strong><small>Seluruh 50 soal, penilaian otomatis saat waktu habis.</small></span></label></fieldset>
    <button class="btn" type="submit">Mulai latihan <span aria-hidden="true">→</span></button>
    <p class="small muted">Tidak perlu akun. Simulasi ini bukan format resmi yang telah dikonfirmasi untuk EACC4416.</p>${storageNotice()}</form>
  </section>`;
}
function start(form) {
  const fields = new FormData(form);
  const mode = fields.get('mode') === 'exam' ? 'exam' : 'learn';
  const topic = fields.get('topic');
  const activeIds = data.questions.filter(q => mode === 'exam' || topic === 'all' || q.topic === +topic).map(q => q.id);
  state = { version: 1, mode, activeIds, answers: {}, current: 0, graded: false, deadline: mode === 'exam' ? Date.now() + 90 * 60 * 1000 : null };
  save(); beginClock(); render(); focusHeading();
  announce(`${mode === 'exam' ? 'Simulasi' : 'Latihan'} dimulai, ${activeIds.length} soal.`);
}
function sidebar() {
  const total = state.activeIds.length;
  const count = answeredCount();
  return `<h3>Peta soal</h3><div class="progress-label"><label for="answer-progress">Sudah dijawab</label><span id="answered-total">${count}/${total}</span></div>
    <progress id="answer-progress" max="${total}" value="${count}">${count} dari ${total}</progress>
    <div class="number-grid" aria-label="Pilih nomor soal">${state.activeIds.map((id, i) => {
      const chosen = state.answers[id];
      const correct = chosen === questionById(id).answer;
      const style = state.graded ? (correct ? 'correct' : 'wrong') : chosen ? 'answered' : '';
      const label = state.graded ? (correct ? 'benar' : chosen ? 'salah' : 'kosong') : chosen ? 'sudah dijawab' : 'belum dijawab';
      return `<button type="button" class="${style}" data-action="jump" data-index="${i}" ${i === state.current ? 'aria-current="step"' : ''} aria-label="Soal ${i + 1}, ${label}">${i + 1}</button>`;
    }).join('')}</div>
    ${state.graded ? '<button class="btn" data-action="results">Lihat hasil latihan</button>' : '<button class="btn" data-action="finish">Selesaikan & nilai</button>'}
    <button class="btn secondary" data-action="reset">Mulai sesi baru</button>
    <p class="small muted">${state.graded ? 'Hijau = benar. Merah = salah atau belum dijawab.' : 'Hijau = sudah dijawab. Garis kuning = soal aktif.'}</p>${storageNotice()}`;
}
function renderQuiz() {
  const q = questionById(state.activeIds[state.current]);
  const selected = state.answers[q.id];
  const topic = data.topics.find(t => t.id === q.topic);
  app.innerHTML = `<div class="quiz-layout"><section class="card" aria-label="Soal pilihan ganda">
    <div class="quiz-top"><span class="pill">Modul ${topic.id} · ${esc(topic.title)}</span><span class="timer" id="timer">${state.graded ? 'Sesi selesai' : 'Tanpa batas waktu'}</span></div>
    <h2 id="section-title" class="question-title" tabindex="-1">SOAL ${state.current + 1} DARI ${state.activeIds.length} · PG-${String(q.id).padStart(2, '0')}</h2>
    <fieldset><legend>${esc(q.prompt)}</legend>
    ${q.options.map(o => {
      const style = state.graded ? o.label === q.answer ? 'correct' : selected === o.label ? 'wrong' : '' : '';
      return `<label class="option ${style}"><input type="radio" name="answer" value="${o.label}" ${selected === o.label ? 'checked' : ''} ${state.graded ? 'disabled' : ''}><span class="letter">${o.label}.</span><span>${esc(o.text)}</span></label>`;
    }).join('')}</fieldset>
    <div class="quiz-bottom"><button class="btn secondary" data-action="prev" ${state.current === 0 ? 'disabled' : ''}>← Sebelumnya</button>
    ${state.current < state.activeIds.length - 1 ? '<button class="btn" data-action="next">Berikutnya →</button>' : `<button class="btn" data-action="${state.graded ? 'results' : 'finish'}">${state.graded ? 'Lihat hasil' : 'Selesaikan & nilai'} →</button>`}</div>
    ${state.graded ? `<section class="feedback"><div class="feedback-banner ${selected === q.answer ? '' : 'incorrect'}">${selected === q.answer ? 'Benar.' : selected ? `Jawabanmu ${selected}.` : 'Belum dijawab.'} Kunci: ${q.answer}.</div><div class="prose">${q.html}</div></section>` : '<p class="small muted">Kamu boleh melewati soal dan kembali lewat peta soal. Pembahasan dibuka setelah penilaian.</p>'}
    </section><aside class="sidebar" id="quiz-sidebar" aria-label="Navigasi dan progres">${sidebar()}</aside></div>`;
}
function finish(automatic = false) {
  if (!state || state.graded) return;
  const empty = state.activeIds.length - answeredCount();
  if (!automatic && !window.confirm(empty ? `Masih ada ${empty} soal belum dijawab. Selesaikan dan nilai sekarang?` : 'Selesaikan sesi dan tampilkan nilai?')) return;
  state.graded = true;
  state.deadline = null;
  clearInterval(interval);
  save(); view = 'results'; render(); focusHeading();
  announce(automatic ? 'Waktu habis. Sesi telah dinilai otomatis.' : 'Sesi selesai. Hasil dan pembahasan sudah tersedia.');
}
function renderResults() {
  if (!state?.graded) {
    app.innerHTML = `<section class="card empty"><p class="eyebrow">BELUM ADA HASIL</p><h2 id="section-title" tabindex="-1">Kerjakan dulu, baru lihat nilainya.</h2><p class="muted">Hasil dan pembahasan tersedia setelah kamu menyelesaikan sesi pilihan ganda.</p><button class="btn" data-action="quiz">Kembali ke latihan →</button></section>`;
    return;
  }
  const active = state.activeIds.map(questionById);
  const correct = active.filter(q => state.answers[q.id] === q.answer).length;
  const empty = active.filter(q => !state.answers[q.id]).length;
  const wrong = active.length - correct - empty;
  const score = Math.round(correct / active.length * 100);
  const rows = data.topics.map(t => {
    const qs = active.filter(q => q.topic === t.id);
    if (!qs.length) return '';
    const count = qs.filter(q => state.answers[q.id] === q.answer).length;
    return `<div class="result-item"><span>Modul ${t.id} · ${esc(t.title)}</span><strong>${count}/${qs.length} benar</strong></div>`;
  }).join('');
  app.innerHTML = `<section class="card"><div class="result-hero"><div><p class="eyebrow">SESI SELESAI · ${active.length} SOAL</p><h2 id="section-title" tabindex="-1">${score >= 85 ? 'Bagus. Pertahankan alasanmu.' : score >= 70 ? 'Sudah ada dasar. Mari pertajam.' : 'Sekarang kamu tahu apa yang perlu diulang.'}</h2><p class="muted">Nilai latihan ini bukan standar kelulusan atau prediksi nilai UT.</p></div><div class="score">${score}<small> /100</small></div></div>
    <div class="result-stats"><div><strong>${correct}</strong><span>benar</span></div><div><strong>${wrong}</strong><span>salah</span></div><div><strong>${empty}</strong><span>belum dijawab</span></div></div>
    <div class="actions"><button class="btn" data-action="review">Buka pembahasan →</button><button class="btn secondary" data-action="reset">Latihan lagi</button></div>
    <h3>Petakan materi yang perlu diulang</h3>${rows}
    <p class="small muted">Pelajari alasan jawaban, lalu ganti angka atau satu kondisi pada kasus. Jika kesimpulannya berubah, jelaskan mengapa.</p></section>`;
}
function renderEssays() {
  const e = data.essays.find(item => item.id === essayId) || data.essays[0];
  app.innerHTML = `<section class="card"><p class="eyebrow">20 KASUS · DINILAI MANDIRI</p><h2 id="section-title" tabindex="-1">Latih alur pikir auditormu.</h2>
    <p class="muted">Masalah → asersi/risiko → prosedur → bukti → evaluasi → kesimpulan bersyarat.</p>
    <div class="essay-packages"><span class="pill">Paket A · U01, U04, U09, U19</span><span class="pill">Paket B · U07, U10, U15, U20</span></div>
    <p class="small muted">Satu paket = empat kasus × 25 poin, target 90 menit. Ini susunan latihan, bukan jumlah kasus UAS resmi.</p>
    <div class="essay-toolbar"><div><label class="field" for="essay-select">Pilih kasus</label><select id="essay-select">${data.essays.map(item => `<option value="${item.id}" ${item.id === e.id ? 'selected' : ''}>U${String(item.id).padStart(2, '0')} · ${esc(item.title)}</option>`).join('')}</select></div>
    <div class="actions"><button class="btn secondary" data-action="essay-prev" ${e.id === 1 ? 'disabled' : ''}>← Sebelumnya</button><button class="btn secondary" data-action="essay-next" ${e.id === 20 ? 'disabled' : ''}>Berikutnya →</button></div></div>
    <article class="prose"><h3>U${String(e.id).padStart(2, '0')} — ${esc(e.title)}</h3>${e.question}</article>
    <p class="small muted">Tulis jawabanmu di catatan pribadi terlebih dahulu. Jawaban esai tidak dikirim atau dinilai otomatis oleh situs.</p>
    <details class="answer"><summary>Buka model jawaban & rubrik 25 poin</summary><div class="prose">${e.answer}</div></details></section>`;
}
function beginClock() {
  clearInterval(interval);
  if (state && !state.graded && state.deadline) interval = setInterval(updateTimer, 1000);
}
function updateTimer() {
  if (!state || state.graded || !state.deadline) return;
  const remaining = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
  const timer = document.getElementById('timer');
  if (timer) {
    timer.textContent = `⏱ ${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
    timer.classList.toggle('urgent', remaining <= 300);
    timer.setAttribute('aria-label', `Sisa waktu ${Math.floor(remaining / 60)} menit ${remaining % 60} detik`);
  }
  if (remaining === 0) finish(true);
}
document.querySelector('.tabs').addEventListener('click', event => {
  const button = event.target.closest('[data-view]');
  if (!button || !data) return;
  view = button.dataset.view; render(); focusHeading();
});
app.addEventListener('submit', event => {
  if (event.target.id !== 'start-form') return;
  event.preventDefault(); start(event.target);
});
app.addEventListener('change', event => {
  const target = event.target;
  if (target.name === 'answer' && state && !state.graded && ['A', 'B', 'C', 'D'].includes(target.value)) {
    state.answers[state.activeIds[state.current]] = target.value; save();
    const sidebarElement = document.getElementById('quiz-sidebar');
    if (sidebarElement) sidebarElement.innerHTML = sidebar();
    announce(`${answeredCount()} dari ${state.activeIds.length} soal telah dijawab.`);
  }
  if (target.name === 'mode') {
    const select = document.getElementById('topic');
    select.disabled = target.value === 'exam';
  }
  if (target.id === 'essay-select') { essayId = +target.value; renderEssays(); }
});
app.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === 'finish') { finish(); return; }
  if (action === 'reset') {
    if (!window.confirm('Mulai sesi baru? Jawaban dan hasil sesi ini di browser akan diganti.')) return;
    clearInterval(interval); state = null; save(); view = 'quiz'; render(); focusHeading(); return;
  }
  if (action === 'results') view = 'results';
  if (action === 'quiz') view = 'quiz';
  if (action === 'review') { view = 'quiz'; state.current = 0; save(); }
  if (['prev', 'next', 'jump'].includes(action) && state) {
    const next = action === 'jump' ? +button.dataset.index : state.current + (action === 'next' ? 1 : -1);
    state.current = Math.max(0, Math.min(state.activeIds.length - 1, next)); save();
  }
  if (action === 'essay-prev') essayId = Math.max(1, essayId - 1);
  if (action === 'essay-next') essayId = Math.min(20, essayId + 1);
  render(); focusHeading();
});
fetch('data.json', { cache: 'no-cache' }).then(response => {
  if (!response.ok) throw new Error(`Bank soal tidak dapat dimuat (${response.status}).`);
  return response.json();
}).then(value => {
  data = validateData(value); restore(); beginClock(); render();
}).catch(error => {
  app.setAttribute('aria-busy', 'false');
  app.innerHTML = `<section class="card empty"><h2>Bank soal belum dapat dimuat.</h2><p>${esc(error.message)}</p><p>Periksa koneksi, muat ulang halaman, atau baca <a href="https://github.com/Amiroh157/latihan-auditing-ut/tree/main/materi">materi langsung di GitHub</a>.</p></section>`;
});
