# Ruang Latihan — Auditing II EACC4416

**Buka halaman latihan:** https://Amiroh157.github.io/latihan-auditing-ut/

Bank belajar mandiri untuk persiapan mahasiswa UT, termasuk semester 7:

- 50 PG dengan skor otomatis dan pembahasan semua opsi.
- Pilihan latihan tanpa waktu atau simulasi 90 menit.
- Latihan berdasarkan sembilan kelompok materi.
- 20 kasus uraian, model jawaban, dan rubrik.
- Kisi-kisi latihan, ringkasan, sumber, serta rencana belajar tujuh hari.

**Bukan naskah resmi UT, bukan bocoran, dan bukan jaminan soal yang akan keluar.** Format dan jumlah soal khusus EACC4416 belum terverifikasi. Panduan umum [UOLP UT Jakarta](https://jakarta.ut.ac.id/ujian/uolp/) menyebut PG atau uraian dengan waktu maksimal 90 menit. Jumlah 50/20 adalah rancangan latihan.

## Materi versi GitHub

1. [Panduan dan kisi-kisi](materi/00_PANDUAN_DAN_KISI_KISI.md)
2. [50 soal PG tanpa kunci](materi/01_SIMULASI_50_PG.md)
3. [Kunci dan pembahasan PG](materi/02_KUNCI_DAN_PEMBAHASAN_PG.md)
4. [20 soal uraian](materi/03_BANK_20_SOAL_URAIAN.md)
5. [Model jawaban dan rubrik uraian](materi/04_PEMBAHASAN_DAN_RUBRIK_URAIAN.md)

Soal disusun/adaptasi konseptual berdasarkan tugas, diskusi, dan PPT yang disediakan pengguna; bukan salinan naskah UAS historis terverifikasi. PDF tugas, PPT, dan lampiran asli **tidak diterbitkan**.

Struktur topik diperiksa terhadap daftar isi/tinjauan publik Auditing II EKSI4310 Edisi 4 pada Perpustakaan UT, bukan seluruh fulltext BMP EACC4416. Batas akses dan perbedaan penomoran sumber dijelaskan dalam panduan.

## Cara menggunakan

Pilih seluruh materi atau satu topik, lalu mulai latihan. Mode simulasi memakai batas 90 menit dan menilai otomatis ketika waktu habis. Jawaban disimpan di browser ini, sehingga refresh dapat melanjutkan sesi jika penyimpanan lokal tersedia.

Selesaikan latihan untuk membuka nilai dan pembahasan. Jawaban uraian dinilai mandiri menggunakan model dan rubrik; situs tidak mengirim atau menilai esai dengan AI.

**Privasi:** tanpa login, analytics, atau pengiriman jawaban ke server. GitHub tetap dapat mencatat permintaan halaman sesuai kebijakan layanannya. Kunci ada dalam berkas publik situs; ini alat belajar, bukan sistem ujian aman.

## Teknis

Situs statis HTML/CSS/JavaScript tanpa dependensi runtime. Sajikan folder melalui server HTTP statis; `data.json` dimuat dengan `fetch`, sehingga membuka `index.html` langsung sebagai `file://` mungkin diblokir browser.

GitHub Pages: deploy dari branch `main`, direktori root `/`.
