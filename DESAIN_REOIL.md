---
name: reoil-ui-ux-design
version: 1.0.0
description: Panduan desain UI/UX untuk aplikasi ReOil berdasarkan PRD ReOil v3.0 Final.
---

# Skill Desain UI/UX — ReOil

## 1. Tujuan Skill

Gunakan skill ini ketika merancang, membuat, atau memperbaiki antarmuka aplikasi **ReOil — Sistem Pengelolaan Pengumpulan & Penyaluran Minyak Jelantah Rumah Tangga**.

Tujuan desain adalah menghasilkan aplikasi yang:
- Sederhana, jelas, dan mudah digunakan oleh warga rumah tangga, admin aplikasi, serta pabrik/pengusaha.
- Mengutamakan penggunaan melalui smartphone (*mobile-first*) tetapi tetap nyaman pada tablet dan desktop.
- Mendukung alur transaksi dari pendaftaran warga, pengajuan setoran, pemeriksaan kualitas, penampungan kolektif, penjualan ke pabrik, pelunasan, hingga pencairan saldo.
- Menampilkan status dan perhitungan secara transparan agar setiap pihak memahami posisi setoran, stok, dan pembayaran.
- Menjaga pemisahan hak akses dan tampilan berdasarkan tiga peran pengguna.

**Sumber kebenaran produk:** PRD ReOil v3.0 Final. Jika instruksi desain atau asumsi visual bertentangan dengan aturan bisnis dalam PRD, ikuti PRD.

## 2. Konteks Produk

ReOil menghubungkan tiga pihak dalam pengumpulan minyak jelantah tingkat lingkungan:

1. **Warga Rumah Tangga (`resident`)** — menyetorkan minyak jelantah dan memantau saldo serta riwayat setoran.
2. **Admin Aplikasi (`admin`)** — memvalidasi warga, menerima dan memeriksa minyak, mencatat stok, membuat paket angkut, serta memproses pencairan saldo.
3. **Pabrik/Pengusaha (`factory`)** — menerima laporan stok, menjadwalkan pengambilan, mengonfirmasi takaran bersih, dan melunasi pembelian.

Satu aplikasi dan satu basis data digunakan bersama, tetapi pengalaman pengguna, menu, data yang dapat dilihat, dan tindakan yang tersedia harus mengikuti peran masing-masing.

## 3. Prinsip Desain Utama

### 3.1 Utamakan Kesederhanaan
- Gunakan bahasa Indonesia sehari-hari.
- Gunakan label yang konkret, seperti **Setor Minyak**, **Saldo Tertunda**, **Saldo Siap Cair**, **Stok Siap Angkut**, dan **Takaran Diterima Pabrik**.
- Hindari istilah teknis seperti *ledger*, *batch locking*, *RBAC*, atau *shrinkage* pada antarmuka pengguna.
- Tampilkan satu tindakan utama yang paling penting pada setiap halaman.
- Pecah proses panjang menjadi beberapa langkah yang mudah dipahami.

### 3.2 Bangun Kepercayaan dan Transparansi
- Selalu tampilkan status transaksi dengan label dan penjelasan singkat.
- Bedakan dengan jelas **Saldo Tertunda** dan **Saldo Siap Cair**.
- Jelaskan bahwa Saldo Tertunda adalah perkiraan sementara dan nilai akhir mengikuti pelunasan aktual dari pabrik.
- Tampilkan alasan penolakan setoran secara eksplisit.
- Tampilkan volume perkiraan, volume aktual admin, takaran bersih pabrik, selisih susut, dan bukti pembayaran pada konteks yang sesuai.
- Jangan menampilkan transaksi seolah-olah sudah lunas sebelum pembayaran pabrik dikonfirmasi.

### 3.3 Kurangi Kesalahan Pengguna
- Beri validasi langsung pada formulir.
- Volume pengajuan setoran minimal **5 liter**. Tampilkan pesan yang membantu jika nilai kurang dari 5 liter.
- Tampilkan satuan liter dan rupiah dengan jelas.
- Minta konfirmasi sebelum tindakan penting seperti membatalkan pengajuan, menolak setoran, mengunci paket angkut, atau menyelesaikan pencairan.
- Cegah pengiriman formulir berulang dengan menonaktifkan tombol selama proses simpan dan menampilkan status proses.
- Jika koneksi gagal, tampilkan pesan dan tindakan **Coba Lagi** tanpa membuat transaksi ganda.

### 3.4 Desain Berbasis Peran
- Setelah login, arahkan pengguna ke dashboard sesuai perannya.
- Jangan menampilkan menu atau tindakan peran lain.
- Jangan hanya menyembunyikan tombol di tampilan; pembatasan akses tetap harus ditangani oleh autentikasi dan backend.
- Sediakan navigasi yang konsisten di dalam masing-masing peran.

### 3.5 Mobile-First dan Mudah Diakses
- Rancang layar smartphone terlebih dahulu, lalu adaptasikan ke tablet dan desktop.
- Gunakan ukuran teks utama sekurang-kurangnya **16 px** (PRD menyebut minimal 16 sp).
- Gunakan kontras teks dan latar yang kuat.
- Buat tombol aksi utama cukup besar dan mudah disentuh.
- Maksimalkan navigasi bawah menjadi **4 menu utama** untuk Warga dan Admin. Antarmuka Pabrik memiliki **3 menu utama**.
- Hindari tabel lebar pada smartphone; ubah menjadi kartu, daftar, atau tabel yang dapat digulir secara horizontal bila memang diperlukan.

## 4. Arah Visual dan Design System

PRD belum menetapkan identitas visual, logo, palet warna, atau font. Gunakan rekomendasi awal berikut secara konsisten dan perlakukan sebagai keputusan desain yang dapat disesuaikan, bukan aturan bisnis.

### 4.1 Karakter Visual
- Modern, bersih, ramah lingkungan, terpercaya, dan praktis.
- Hindari tampilan yang terlalu ramai, terlalu dekoratif, atau menyerupai aplikasi perbankan yang kompleks.
- Gunakan ruang kosong yang cukup, hierarki informasi yang jelas, dan komponen dengan bentuk konsisten.

### 4.2 Palet Warna Usulan

| Token | Warna usulan | Penggunaan |
|---|---|---|
| Primary | Hijau tua / emerald | Tombol utama, navigasi aktif, elemen identitas |
| Primary Light | Hijau sangat muda | Latar sorotan, kartu informasi ringan |
| Secondary | Teal | Informasi pendukung dan elemen data |
| Background | Putih gading atau abu-abu sangat muda | Latar halaman |
| Surface | Putih | Kartu, modal, panel |
| Text Primary | Abu-abu sangat gelap | Judul dan isi utama |
| Text Secondary | Abu-abu sedang | Keterangan dan metadata |
| Success | Hijau | Status berhasil, layak, lunas, aktif |
| Warning | Amber / kuning tua | Menunggu, tertunda, butuh tindakan |
| Danger | Merah | Ditolak, gagal, dibatalkan, kesalahan |
| Info | Biru | Informasi netral dan petunjuk |

Jangan mengandalkan warna saja untuk menyampaikan status. Sertakan teks dan, bila sesuai, ikon.

### 4.3 Tipografi
- Gunakan font sans-serif yang mudah dibaca, misalnya Inter atau font sistem yang setara.
- Gunakan hierarki yang konsisten: judul halaman, judul bagian, isi, label, dan teks bantuan.
- Hindari teks kecil untuk informasi penting, terutama angka saldo, volume, harga, dan status.
- Gunakan format rupiah Indonesia, misalnya **Rp25.000**.
- Gunakan satuan liter secara konsisten, misalnya **5 liter**, **4,5 liter**, dan **97 liter**.

### 4.4 Bentuk dan Spasi
- Gunakan radius kartu dan tombol secara konsisten.
- Terapkan jarak yang cukup antarbagian agar halaman tidak padat.
- Gunakan bayangan tipis hanya untuk membedakan lapisan, bukan sebagai dekorasi berlebihan.
- Pertahankan ukuran ikon dan tinggi komponen yang seragam.

## 5. Arsitektur Informasi dan Navigasi

### 5.1 Warga Rumah Tangga

Gunakan navigasi bawah dengan empat menu:

1. **Beranda**
   - Saldo Siap Cair.
   - Saldo Tertunda dengan keterangan perkiraan sementara.
   - Status setoran yang sedang berjalan.
   - Tombol utama **Setor Minyak**.
   - Informasi singkat target minimal 5 liter.

2. **Riwayat Setor**
   - Daftar setoran berdasarkan tanggal.
   - Volume perkiraan dan volume aktual.
   - Status Layak atau Ditolak.
   - Alasan penolakan jika ada.
   - Detail transaksi dan informasi paket angkut bila tersedia.

3. **Tarik Saldo**
   - Saldo Siap Cair.
   - Form pengajuan pencairan.
   - Pilihan metode transfer atau tunai.
   - Riwayat dan status pencairan.

4. **Profil & Panduan**
   - Data profil dan alamat rumah.
   - Status aktivasi akun.
   - Alamat titik kumpul Admin.
   - Panduan wadah bening dan syarat minyak layak.
   - Keluar akun.

### 5.2 Admin Aplikasi

Gunakan navigasi bawah dengan empat menu:

1. **Ringkasan**
   - Total stok minyak layak di drum saat ini.
   - Progres menuju target angkut 50–100 liter (nilai target harus berasal dari konfigurasi).
   - Antrean pengajuan setoran.
   - Total margin operasional.
   - Pintasan ke antrean pemeriksaan dan paket stok.

2. **QC & Catat Setor**
   - Daftar pengajuan warga.
   - Detail data warga dan perkiraan volume.
   - Checklist QC 4 langkah.
   - Input volume aktual dengan satu angka desimal.
   - Tindakan Setujui/Layak atau Tolak dengan alasan wajib.
   - Fitur **Catat Setoran Titipan** untuk warga tanpa HP.

3. **Kirim ke Pabrik**
   - Total stok yang belum masuk paket.
   - Progres target angkut.
   - Ringkasan paket angkut.
   - Tombol **Laporkan Stok Siap Angkut**.
   - Status laporan, konfirmasi jadwal, dan pelunasan.
   - Pintasan WhatsApp dengan pesan berisi total liter dan alamat pos.

4. **Warga & Pencairan**
   - Persetujuan pendaftaran warga.
   - Daftar warga dan status akun.
   - Pengaturan harga acuan dan persentase bagi hasil.
   - Daftar pengajuan pencairan saldo.
   - Proses pencairan transfer atau tunai.
   - Bukti tanda tangan digital atau foto serah terima untuk pencairan tunai.

### 5.3 Pabrik / Pengusaha

Gunakan tiga menu utama:

1. **Pasokan Masuk**
   - Daftar paket stok dari Admin.
   - Estimasi volume dan alamat titik kumpul.
   - Detail paket dan waktu laporan.
   - Aksi **Konfirmasi Terima / Jadwalkan Jemput**.
   - Opsi pembatalan atau penjadwalan ulang.

2. **Serah Terima & Bayar**
   - Daftar paket yang menunggu serah terima atau pelunasan.
   - Tahap 1: input takaran bersih diterima.
   - Ringkasan selisih susut yang dihitung otomatis.
   - Tahap 2: input harga beli per liter, metode pembayaran, dan unggah bukti transfer/nota.
   - Status pelunasan yang mudah dibedakan.

3. **Riwayat Pembelian**
   - Riwayat paket yang telah dibeli dan dibayar lunas.
   - Total liter yang diterima.
   - Harga beli dan total pembayaran.
   - Arsip bukti pembayaran.

## 6. Panduan Desain Halaman dan Komponen

### 6.1 Autentikasi dan Pendaftaran

**Halaman login**
- Sediakan identitas ReOil dan penjelasan singkat fungsi aplikasi.
- Sediakan metode login sesuai implementasi autentikasi yang dipilih (Nomor HP dengan PIN/OTP atau Email/Password).
- Jangan membuat pilihan peran publik yang memungkinkan pengguna mendaftar sebagai Admin atau Pabrik.
- Berikan pesan kesalahan yang jelas jika kredensial tidak valid.

**Registrasi warga**
- Field: Nama Lengkap, Nomor HP aktif, Alamat Rumah lengkap (Blok/Nomor Rumah/RT), dan Nama Kepala Keluarga opsional.
- Tampilkan informasi bahwa akun akan menunggu persetujuan Admin.
- Setelah berhasil, tampilkan layar status **Menunggu Persetujuan**.
- Akun yang belum aktif tidak boleh mengakses pengajuan setoran.

**Akun warga tanpa HP**
- Sediakan alur khusus di sisi Admin untuk membuat akun titipan.
- Beri penanda yang terlihat bahwa profil merupakan akun titipan.
- Jangan menampilkan kebutuhan login mandiri pada profil akun titipan.

### 6.2 Form Pengajuan Setoran Warga

Field dan elemen:
- Perkiraan volume minyak dalam liter.
- Pilihan metode: **Antar Sendiri** atau **Minta Dijemput**.
- Tanggal yang diinginkan bila diperlukan pada implementasi.
- Informasi minimal 5 liter.
- Ringkasan sebelum pengiriman.

Validasi:
- Tolak nilai kurang dari 5 liter.
- Tampilkan pesan seperti: **“Setoran minimal 5 liter. Silakan kumpulkan minyak hingga jumlahnya mencukupi.”**
- Jelaskan bahwa volume final ditentukan dari pengukuran aktual Admin.
- Sediakan konfirmasi pengiriman dan cegah pengiriman ganda.

### 6.3 Checklist QC Admin — 4 Langkah

Buat empat langkah pemeriksaan dalam satu formulir yang mudah dipindai. Setiap langkah memiliki label, instruksi singkat, pilihan memenuhi/tidak memenuhi, dan penjelasan hasil.

1. **Cek Lapisan Air** — amati apakah ada lapisan air/cairan yang mengendap di dasar wadah.
2. **Cek Bau Minyak** — pastikan tidak terindikasi bau oli mesin, bensin, minyak tanah, atau sabun.
3. **Cek Kebersihan Ampas** — pastikan minyak telah disaring dari ampas makanan.
4. **Cek Warna Fisik** — pastikan warna masih wajar untuk minyak bekas penggorengan dan bukan putih pekat seperti air cucian beras atau santan.

Aturan interaksi:
- Jika satu atau lebih syarat tidak terpenuhi, Admin harus dapat menolak setoran dan memilih/menulis alasan.
- Penolakan wajib memiliki alasan yang dapat dilihat warga.
- Jika semua syarat terpenuhi, Admin memasukkan volume aktual (satu angka desimal) dan menyetujui setoran.
- Berikan opsi lampiran foto kondisi minyak jika Admin perlu meminta konsultasi kepada Pabrik.
- Setelah setoran layak, tampilkan konfirmasi volume aktual dan informasi bahwa minyak akan masuk ke drum penampungan.

### 6.4 Paket Angkut dan Stok Kolektif

- Tampilkan stok drum yang belum dikunci sebagai angka volume dan progres menuju target.
- Gunakan indikator progres yang disertai angka, bukan warna saja.
- Tombol **Laporkan Stok Siap Angkut** harus memunculkan ringkasan paket dan konfirmasi sebelum dikunci.
- Setelah paket dilaporkan, tampilkan kode paket, total liter tercatat, tanggal laporan, status, dan pabrik tujuan.
- Jelaskan bahwa setoran baru akan masuk ke stok/paket berikutnya dan tidak tercampur dengan paket yang sudah terkunci.
- Sediakan pintasan WhatsApp sebagai bantuan komunikasi, bukan pengganti pencatatan status dalam aplikasi.

### 6.5 Serah Terima dan Pelunasan Pabrik

Pisahkan proses menjadi dua tahap visual yang jelas.

**Tahap 1 — Serah Terima**
- Tampilkan volume catatan Admin.
- Input **Takaran Bersih Diterima**.
- Hitung otomatis **Selisih Susut** dari volume catatan Admin dikurangi volume yang diterima Pabrik.
- Tampilkan ringkasan sebelum konfirmasi.

**Tahap 2 — Pelunasan**
- Input harga beli per liter.
- Tampilkan pilihan metode pembayaran: **Lunas di Tempat** atau **Transfer Kantor**.
- Wajibkan unggahan foto bukti transfer atau nota.
- Tampilkan ringkasan nilai pembayaran dan status setelah disimpan.

Jangan menyatukan kedua tahap menjadi satu tombol penyelesaian yang membingungkan. Tahap serah terima dapat dilakukan petugas lapangan, sedangkan pelunasan dapat diselesaikan bagian keuangan.

### 6.6 Saldo dan Pencairan

- Bedakan dua jenis saldo menggunakan kartu atau bagian terpisah:
  - **Saldo Tertunda:** perkiraan sementara; belum dapat dicairkan.
  - **Saldo Siap Cair:** nilai yang telah dihitung setelah Pabrik melunasi pembayaran.
- Jangan memberi tampilan atau aksi penarikan pada Saldo Tertunda.
- Pada pencairan, tampilkan nominal yang diminta, metode, status, tanggal, dan bukti.
- Untuk pencairan tunai, sediakan area tanda tangan di layar atau unggahan foto bukti serah terima.
- Setelah pencairan selesai, tampilkan bukti/status transaksi dan perbarui riwayat.

## 7. Status dan Bahasa Antarmuka

Gunakan label status yang konsisten. Status berikut adalah panduan tampilan berdasarkan alur PRD; sesuaikan label akhir dengan nilai status yang benar-benar disimpan oleh aplikasi.

| Konteks | Status tampilan | Makna |
|---|---|---|
| Akun warga | Menunggu Persetujuan | Registrasi belum divalidasi Admin |
| Akun warga | Aktif | Warga dapat menggunakan fitur sesuai hak akses |
| Akun warga | Tidak Aktif / Ditolak | Akun tidak dapat melakukan aktivitas yang dibatasi |
| Pengajuan setoran | Menunggu Admin | Pengajuan menunggu pemeriksaan |
| Pengajuan setoran | Layak / Disetujui | Setoran diterima setelah QC |
| Pengajuan setoran | Ditolak | Setoran tidak memenuhi syarat, disertai alasan |
| Pengajuan setoran | Dibatalkan | Pengajuan dibatalkan sebelum diproses |
| Paket angkut | Dilaporkan | Paket terkunci dan sudah dilaporkan ke Pabrik |
| Paket angkut | Terjadwal | Pengambilan sudah dijadwalkan |
| Paket angkut | Diangkut | Serah terima/pengangkutan telah dikonfirmasi |
| Paket angkut | Lunas | Pelunasan Pabrik telah dicatat dengan bukti |
| Paket angkut | Dibatalkan | Jadwal/paket dibatalkan dan perlu penanganan ulang |
| Pencairan | Diajukan | Warga mengajukan pencairan |
| Pencairan | Selesai | Admin telah mencatat pencairan dan bukti |
| Pencairan | Ditolak | Pengajuan pencairan ditolak dengan penjelasan |

Aturan microcopy:
- Gunakan kalimat singkat, langsung, dan tidak menyalahkan pengguna.
- Setiap pesan kesalahan harus menjelaskan masalah dan cara memperbaikinya.
- Untuk tindakan berisiko, jelaskan dampak sebelum pengguna mengonfirmasi.
- Gunakan istilah yang sama di dashboard, detail, notifikasi, dan riwayat.

## 8. Dashboard dan Visualisasi Data

### Dashboard Warga
- Prioritaskan dua angka saldo dan status setoran aktif.
- Hindari grafik kompleks jika tidak membantu keputusan warga.
- Tampilkan satu tombol utama **Setor Minyak**.

### Dashboard Admin
- Prioritaskan stok layak di drum, progres target paket angkut, antrean QC, dan pencairan yang perlu diproses.
- Gunakan kartu metrik dan daftar tugas terbaru.
- Jangan membuat grafik atau angka yang tidak memiliki sumber data dari sistem.

### Dashboard Pabrik
- Prioritaskan pasokan baru, volume estimasi, alamat titik kumpul, jadwal, dan transaksi yang belum lunas.
- Bedakan paket yang menunggu konfirmasi, menunggu serah terima, dan menunggu pelunasan.

Semua ringkasan harus berasal dari data transaksi. Gunakan data dummy hanya untuk prototipe dan beri penanda bahwa data tersebut adalah data simulasi.

## 9. Responsif, Aksesibilitas, dan Kondisi Sistem

### 9.1 Responsif
- Smartphone: satu kolom, navigasi bawah, tombol aksi mudah dijangkau, form berurutan.
- Tablet: gunakan dua kolom bila meningkatkan keterbacaan.
- Desktop: manfaatkan ruang untuk tabel, panel detail, filter, dan ringkasan tanpa mengubah alur bisnis.
- Hindari mengecilkan keseluruhan tampilan desktop agar muat di smartphone; susun ulang konten secara responsif.

### 9.2 Aksesibilitas
- Pastikan teks dan status memiliki kontras yang memadai.
- Setiap field memiliki label yang terlihat; jangan hanya mengandalkan placeholder.
- Berikan indikator fokus untuk navigasi keyboard.
- Ikon aksi penting harus disertai label atau tooltip yang jelas.
- Sediakan pesan validasi yang dapat dibaca dan dikaitkan dengan field terkait.

### 9.3 Kondisi yang Wajib Dirancang

Setiap halaman data harus memiliki keadaan berikut bila relevan:
- **Loading:** tampilkan indikator proses atau skeleton yang tidak mengganggu.
- **Empty state:** jelaskan bahwa belum ada data dan tindakan selanjutnya bila tersedia.
- **Error:** jelaskan kegagalan dan sediakan **Coba Lagi** jika aman.
- **Offline/koneksi terputus:** beri peringatan; jangan mengklaim transaksi tersimpan sebelum server mengonfirmasi.
- **Success:** konfirmasi hasil tindakan dan tampilkan status terbaru.
- **Permission denied:** tampilkan pesan akses tidak tersedia, bukan halaman rusak.
- **Duplicate submit prevention:** cegah aksi yang sama dikirim berkali-kali karena koneksi lambat.

## 10. Batasan Produk yang Tidak Boleh Ditambahkan Tanpa Persetujuan

Jangan menambahkan atau mengasumsikan fitur berikut sebagai bagian dari MVP karena PRD menetapkannya sebagai non-goals atau belum menetapkannya:
- Lelang harga terbuka antar banyak pabrik.
- Integrasi payment gateway atau transfer bank otomatis.
- Sensor timbangan IoT.
- Optimasi rute GPS otomatis.
- Integrasi langsung dengan sistem eksternal yang tidak disebutkan.
- Penetapan harga pasar otomatis atau mekanisme tawar-menawar.
- Fitur sosial, gamifikasi, atau marketplace yang tidak diperlukan untuk alur inti.

Jangan mengubah aturan inti berikut:
- Tiga peran pengguna: Warga, Admin, dan Pabrik/Pengusaha.
- Pendaftaran publik hanya untuk Warga.
- Admin dan Pabrik dibuat melalui pengaturan internal.
- Minimal pengajuan setoran adalah 5 liter, sementara volume aktual dapat sedikit di bawah 5 liter jika Admin tetap meloloskannya setelah pemeriksaan.
- QC terdiri dari empat langkah.
- Stok paket angkut mengikuti target yang dikonfigurasi (acuan PRD 50–100 liter).
- Paket yang telah dilaporkan dikunci agar tidak tercampur setoran baru.
- Konfirmasi Pabrik memiliki tahap serah terima dan tahap pelunasan.
- Saldo Tertunda baru menjadi Saldo Siap Cair setelah Pabrik melunasi pembayaran.
- Bagi hasil mengikuti dana riil yang dibayarkan Pabrik dan perhitungan proporsional selisih susut.
- Riwayat mutasi saldo dan perubahan penting harus dapat diaudit; jangan menyediakan aksi hapus permanen untuk catatan tersebut.

## 11. Panduan Implementasi untuk AI Coding Agent

Ketika diminta membangun antarmuka berdasarkan skill ini:

1. Baca PRD ReOil v3.0 Final dan skill ini sebelum membuat atau mengubah halaman.
2. Identifikasi peran pengguna dan alur yang sedang dikerjakan.
3. Buat struktur navigasi dan halaman sesuai peran; jangan membuat satu dashboard generik untuk semua pengguna.
4. Bangun komponen yang dapat digunakan ulang, seperti `StatusBadge`, `MetricCard`, `DepositForm`, `QcChecklist`, `VolumeInput`, `BalanceCard`, `ShipmentBatchCard`, `PaymentProofUpload`, `EmptyState`, `ErrorState`, dan `ConfirmDialog`.
5. Pisahkan komponen presentasi, logika transaksi, autentikasi, dan akses data.
6. Gunakan data simulasi hanya jika backend belum tersedia; struktur data dan perilaku UI harus tetap mengikuti PRD.
7. Jangan membuat angka, status, atau bukti transaksi palsu seolah-olah data produksi.
8. Implementasikan validasi pada antarmuka dan pastikan aturan penting juga divalidasi di backend.
9. Pastikan tampilan setiap peran diuji pada ukuran smartphone dan desktop.
10. Setelah implementasi, periksa seluruh alur: registrasi warga → persetujuan Admin → pengajuan setoran → QC → stok drum → paket angkut → konfirmasi Pabrik → serah terima → pelunasan → saldo siap cair → pencairan.

Jika ada detail teknis atau keputusan bisnis yang tidak dijelaskan PRD, jangan mengarang aturan baru. Catat sebagai pertanyaan terbuka dan gunakan placeholder yang aman sampai keputusan ditetapkan.

## 12. Checklist Evaluasi Hasil Desain

Sebelum menyatakan desain selesai, pastikan:

- [ ] Tiga peran memiliki dashboard dan navigasi yang berbeda.
- [ ] Antarmuka menggunakan Bahasa Indonesia yang sederhana dan konsisten.
- [ ] Tampilan mobile menjadi prioritas dan tetap berfungsi pada desktop.
- [ ] Warga dapat memahami status aktivasi, pengajuan, hasil QC, saldo, dan pencairan.
- [ ] Validasi minimal 5 liter terlihat dan berfungsi.
- [ ] Admin dapat memeriksa empat kriteria QC, mencatat volume aktual, serta menolak dengan alasan.
- [ ] Setoran layak masuk ke stok penampungan dan Saldo Tertunda.
- [ ] Paket angkut yang sudah dilaporkan tampil terkunci dan terpisah dari stok baru.
- [ ] Pabrik memiliki proses serah terima dan pelunasan yang terpisah.
- [ ] Selisih susut ditampilkan dengan jelas.
- [ ] Saldo Tertunda dan Saldo Siap Cair tidak tertukar.
- [ ] Pencairan menampilkan metode, status, dan bukti yang diperlukan.
- [ ] Loading, empty, error, success, offline, dan konfirmasi tindakan penting dirancang.
- [ ] Tidak ada fitur di luar ruang lingkup PRD yang ditambahkan tanpa persetujuan.
- [ ] Tindakan penting dan perubahan data memiliki jejak audit.

---

**Prinsip akhir:** ReOil harus terasa seperti alat kerja yang sederhana dan dapat dipercaya. Setiap layar harus membantu pengguna mengetahui tiga hal: **apa status saat ini, apa yang perlu dilakukan berikutnya, dan bagaimana hasil tindakannya dicatat.**
