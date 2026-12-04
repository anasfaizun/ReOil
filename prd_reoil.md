# PRODUCT REQUIREMENTS DOCUMENT (PRD) — VERSI 3.0 FINAL
## ReOil — Sistem Pengelolaan Pengumpulan & Penyaluran Minyak Jelantah Rumah Tangga

> Arsitektur Tiga Peran (**Warga Rumah Tangga • Admin Aplikasi • Pabrik / Pengusaha**) dengan Penampungan Kolektif, Uji Kelayakan 4 Langkah, & Bagi Hasil Anti-Talang

---

| Atribut Dokumen | Spesifikasi |
| :--- | :--- |
| **Nama Produk** | ReOil (*Used Cooking Oil Collection & Supply System*) |
| **Versi & Status** | Versi 3.0 (Final — Siap Pengembangan) |
| **Tanggal** | 2 Desember 2026 |
| **Platform** | Aplikasi Web Responsif (*Mobile-First*) / *Mobile App* (1 Basis Kode & 1 Database Terpusat) |
| **Peran Pengguna** | 1. Warga Rumah Tangga (Penyetor) \| 2. Admin Aplikasi (Verifikator & Penampung) \| 3. Pabrik / Pengusaha (Pembeli) |
| **Cakupan Wilayah** | Dinamis & Multi-Lokasi (Dapat dikonfigurasi sesuai lingkungan RT dan mitra pabrik tujuan) |
| **Metrik Utama** | Total liter minyak jelantah layak terverifikasi yang terkumpul dan terjual lunas ke pabrik/pengusaha per bulan. |

---

## 1. Latar Belakang, Permasalahan, & Ruang Lingkup

### 1.1 Latar Belakang Sistem
Pembuangan minyak jelantah rumah tangga secara langsung ke saluran air menyebabkan penyumbatan drainase dan pencemaran lingkungan, padahal minyak jelantah bernilai ekonomi sebagai bahan baku industri *biofuel* dan oleokimia. Kendala utamanya, pabrik maupun pengusaha pengepul tidak dapat membeli langsung dari rumah tangga satu per satu karena volume per rumah terlalu kecil dan biaya logistik penjemputan tidak efisien.

**ReOil** menjembatani rantai pasok tingkat lingkungan RT melalui tiga peran terintegrasi: **Warga Rumah Tangga** sebagai penyetor, **Admin Aplikasi** sebagai pos uji kelayakan dan penampungan kolektif, serta **Pabrik / Pengusaha** sebagai penerima akhir. Sistem mendigitalkan pencatatan setoran, kontrol kualitas, pelaporan stok siap angkut, hingga perhitungan bagi hasil tanpa membebani Admin dengan talangan dana di awal.

### 1.2 Permasalahan yang Diselesaikan per Peran

| Peran Pengguna | Permasalahan yang Diselesaikan |
| :--- | :--- |
| **Warga Rumah Tangga** | Kesulitan menyalurkan minyak jelantah secara mandiri ke pabrik, pencatatan manual rawan hilang atau tidak transparan, serta tidak ada kepastian waktu pencairan hasil setoran. |
| **Admin Aplikasi** | Kesulitan merekap setoran manual, berisiko rugi jika menerima minyak tercampur air/kotoran, tidak memiliki modal untuk menalangi pembayaran warga sebelum pabrik membayar, serta kesulitan menghitung bagi hasil saat terjadi penyusutan volume di pabrik. |
| **Pabrik / Pengusaha** | Kesulitan memperoleh pasokan jelantah rumah tangga yang sudah terkumpul dalam volume layak angkut ($50 - 100\text{ liter}$) serta terjamin bebas dari campuran air, oli, maupun ampas makanan. |

### 1.3 Tujuan (Goals) dan Batasan Sistem (Non-Goals)
* **Siklus Bisnis Tuntas:** Menjalankan siklus transaksi tuntas (*end-to-end*) dari pendaftaran warga, pengajuan setoran minimal $5\text{ liter}$, uji kelayakan (QC) oleh Admin, penampungan sementara di drum, pelaporan stok ke Pabrik, pelunasan oleh Pabrik, hingga pencairan saldo warga.
* **Skema Anti-Talang:** Memisahkan status **Saldo Tertunda** (saat minyak diterima Admin) dan **Saldo Siap Cair** (setelah Pabrik melunasi pembayaran), sehingga Admin tidak mengeluarkan dana pribadi di muka.
* **Pemisahan Hak Akses 3 Peran:** Menyediakan 3 tampilan antarmuka berbeda sesuai tupoksi masing-masing peran (Warga, Admin Aplikasi, dan Pabrik/Pengusaha) dalam satu sistem dan satu basis data.
* **Konfigurasi Wilayah Dinamis:** Data wilayah RT, alamat pos penampungan Admin, harga acuan per liter, dan profil Pabrik mitra dikonfigurasi secara dinamis di dalam sistem.
* **Batasan Sistem (Non-Goals):** Lelang harga terbuka antar-banyak pabrik, integrasi *payment gateway* / transfer bank otomatis, sensor timbangan IoT, dan optimasi rute GPS otomatis.

---

## 2. Arsitektur Pengguna, Pendaftaran, & Pembagian Tampilan

### 2.1 Mekanisme Pendaftaran Warga (Hybrid Berbasis Domisili)
* **Registrasi Individu Berbasis Alamat Rumah:** Warga mendaftar mandiri menggunakan Nama Lengkap, Nomor HP aktif (untuk login OTP/PIN), dan Alamat Rumah lengkap (Blok/Nomor Rumah/RT). Kolom *Nama Kepala Keluarga* bersifat opsional sebagai penanda identitas rumah tangga.
* **Validasi Domisili oleh Admin:** Akun warga yang baru mendaftar otomatis berstatus `Menunggu Persetujuan`. Admin Aplikasi memverifikasi kesesuaian nama dan alamat domisili RT sebelum mengaktifkan akun.
* **Akun Titipan Warga Tanpa HP:** Bagi warga lansia atau rumah tangga tanpa *smartphone*, Admin Aplikasi mendaftarkan profil warga secara manual dan mencatat setorannya melalui menu **Setoran Titipan (Warga Tanpa HP)**.

### 2.2 Pembagian Login & Tampilan Antarmuka 3 Peran (RBAC)
Registrasi publik pada halaman utama hanya terbuka untuk peran Warga. Akun Admin Aplikasi dan Pabrik/Pengusaha dibuat melalui pengaturan internal sistem. Setelah login berhasil, sistem otomatis mengarahkan pengguna ke antarmuka sesuai perannya:

| Peran & Kode Akses | Tupoksi & Fitur pada Antarmuka |
| :--- | :--- |
| **1. Warga Rumah Tangga** (`resident`) | • Mendaftar mandiri & memantau status aktivasi akun.<br>• Mengajukan setoran minyak jelantah (wajib minimal $5\text{ liter}$) dengan pilihan *Antar Sendiri* atau *Minta Dijemput*.<br>• Melihat riwayat setoran beserta hasil pemeriksaan kelayakan (Layak / Ditolak + alasan).<br>• Memantau **Saldo Tertunda** (perkiraan sementara) dan **Saldo Siap Cair**.<br>• Mengajukan pencairan saldo (transfer atau tunai). |
| **2. Admin Aplikasi** (`admin`) | • Memvalidasi pendaftaran warga baru sesuai domisili RT & membuatkan akun titipan untuk warga tanpa HP.<br>• Menerima minyak fisik, menjalankan Panduan Uji Kelayakan (QC) 4 Langkah, mengukur liter aktual, dan menuangkannya ke drum penampungan sementara.<br>• Mencatat setoran langsung / titipan warga tanpa HP.<br>• Mengunci paket stok siap angkut ($50 - 100\text{ liter}$) dan mengirim laporan ke Pabrik (notifikasi aplikasi + pintasan WhatsApp otomatis).<br>• Memproses pencairan saldo warga dan merekap margin operasional. |
| **3. Pabrik / Pengusaha** (`factory`) | • Menerima notifikasi paket stok siap angkut dari Admin beserta estimasi liter dan alamat titik kumpul.<br>• Menekan **Konfirmasi Terima / Jadwalkan Penjemputan** (atau membatalkan/menjadwal ulang jika armada terkendala).<br>• Melakukan konfirmasi 2 tahap: (1) Input **Takaran Bersih Diterima** saat serah terima, dan (2) Input **Harga Beli/Liter**, **Metode Bayar**, serta unggah bukti transfer/nota pelunasan. |

### 2.3 Prinsip Desain Pengalaman Pengguna (UX)
* **Bahasa Sehari-hari:** Antarmuka menggunakan istilah sehari-hari yang lugas (*Saldo Tertunda*, *Saldo Siap Cair*, *Takaran Diterima Pabrik*, *Selisih Susut*) tanpa istilah teknis akuntansi maupun pemrograman.
* **Keterbacaan & Navigasi Ringkas:** Ukuran huruf utama minimal $16\text{ sp}$ dengan kontras tinggi, tombol aksi utama berukuran besar, serta maksimal 4 menu utama pada bilah navigasi bawah.
* **Pencegahan Kesalahan Input:** Sistem memblokir pengiriman ganda (*double-submit*) akibat jaringan lambat dan menampilkan dialog konfirmasi sebelum pembatalan transaksi.

---

## 3. Alur Bisnis End-to-End & Diagram Alur Sistem

1. **Tahap 1 — Pendaftaran & Login Terpisah:** Warga mendaftar menggunakan Nama, Nomor HP, dan Alamat RT lalu menunggu validasi Admin. Warga tanpa HP didaftarkan Admin sebagai akun titipan. Admin dan Pabrik login menggunakan akun internal menuju *dashboard* masing-masing.
2. **Tahap 2 — Pengajuan Setoran (Minimal 5 Liter):** Warga mengumpulkan minyak jelantah dalam jerigen atau botol plastik bening hingga mencapai minimal $5\text{ liter}$, lalu memilih metode *Antar Sendiri* ke pos Admin atau *Minta Dijemput*.
3. **Tahap 3 — Uji Kelayakan (QC) & Penampungan Sementara:** Admin memeriksa fisik minyak menggunakan 4 syarat kelayakan. Jika tidak layak, setoran ditolak beserta alasannya dan minyak dikembalikan. Jika layak, Admin mengukur liter aktual, menuangkannya ke drum penampungan sementara, mengembalikan jerigen kosong ke warga, dan sistem mencatat **Saldo Tertunda**.
4. **Tahap 4 — Penguncian Paket Stok & Konfirmasi Pabrik:** Setelah stok minyak layak di drum Admin mencapai target angkut ($50 - 100\text{ liter}$), Admin menekan tombol **Laporkan Stok Siap Angkut**. Sistem mengunci paket stok tersebut dan mengirim notifikasi ke *dashboard* Pabrik disertai pintasan WhatsApp otomatis.
5. **Tahap 5 — Serah Terima, Pelunasan, & Pencairan Saldo:** Pabrik mengonfirmasi jadwal terima/jemput, menginput takaran bersih diterima (sistem menghitung selisih susut otomatis), mengisi harga beli per liter, dan mengunggah bukti pelunasan. Sistem otomatis menghitung bagi hasil dan mengubah **Saldo Tertunda** warga menjadi **Saldo Siap Cair**.

```mermaid
flowchart TD
    Start(["MULAI"]) --> RegCheck{"Sudah Punya Akun?"}

    %% TAHAP 1: PENDAFTARAN & LOGIN
    RegCheck -- "Belum (Warga Mandiri)" --> RegWarga["1. Registrasi Warga\n(Nama, No. HP, Alamat)"]
    RegWarga --> WaitAcc["Status: Menunggu Persetujuan"]
    WaitAcc --> AdminVerifyUser{"2. Admin Validasi Domisili"}
    AdminVerifyUser -- "Tidak Valid" --> RejectUser(["Akun Ditolak"])
    AdminVerifyUser -- "Valid" --> ActiveUser["Akun Warga Aktif"]

    RegCheck -- "Warga Tanpa HP / Lansia" --> ProxyReg["Admin Input Akun Titipan (Non-HP)"]
    ProxyReg --> ActiveUser

    RegCheck -- "Sudah Punya Akun" --> Login["Login Sesuai Peran"]
    ActiveUser --> Login

    Login --> RoleSplit{"Cek Peran User"}
    RoleSplit -- "Warga" --> DashWarga["Dashboard Warga"]
    RoleSplit -- "Admin" --> DashAdmin["Dashboard Admin Aplikasi"]
    RoleSplit -- "Pabrik / Pengusaha" --> DashPabrik["Dashboard Pabrik"]

    %% TAHAP 2: PENGAJUAN SETORAN (MINIMAL 5 LITER)
    DashWarga --> SiapMinyak["3. Siapkan Minyak Jelantah\nWadah Jerigen/Botol Bening (Min. 5 Liter)"]
    SiapMinyak --> CekMin5L{"Jumlah >= 5 Liter?"}
    CekMin5L -- "Belum (< 5 L)" --> InfoKumpul["Sistem Tahan Pengajuan:\nKumpulkan Hingga Minimal 5 Liter"]
    InfoKumpul -.-> SiapMinyak

    CekMin5L -- "Ya (>= 5 L)" --> AjukanSetor["4. Ajukan Setor di Aplikasi\n(Antar Sendiri / Dijemput)"]
    ProxyReg -. "Bawa Min. 5 L" .-> InputTitipan["Admin Input Setoran Titipan (>= 5 L)"]

    %% TAHAP 3: QC & PENAMPUNGAN SEMENTARA
    AjukanSetor --> CekQC["5. Uji Kelayakan (QC 4 Langkah):\n• Bebas lapisan air • Bau wajar\n• Tersaring ampas • Warna wajar"]
    InputTitipan --> CekQC
    CekQC --> LayakCheck{"Hasil QC:\nMinyak Layak?"}

    LayakCheck -- "Tidak Layak" --> TolakMinyak["Setoran Ditolak + Alasan\nMinyak & Wadah Dikembalikan"]
    TolakMinyak --> EndTolak(["Selesai"])

    LayakCheck -- "Layak" --> UkurTuang["6. Ukur Liter Aktual & Tuang ke Drum\n(Jerigen Kosong Kembali ke Warga)"]
    UkurTuang --> SaldoTertunda["Warga Terima 'Saldo Tertunda'\n(Perkiraan Sementara)"]

    %% TAHAP 4: AKUMULASI & KONFIRMASI PABRIK
    SaldoTertunda --> CekStokDrum{"Stok di Drum Admin\nSiap Angkut? (50-100 L)"}
    CekStokDrum -- "Belum" --> TungguStok["Tampung Sementara di Drum Admin"]
    TungguStok -.-> DashWarga

    CekStokDrum -- "Ya (Cukup)" --> LaporPabrik["7. Kunci Paket Stok & Klik\n'Laporkan Stok Siap Angkut'\n(Notif Aplikasi + Pintasan WA)"]
    LaporPabrik --> DashPabrik
    DashPabrik --> PabrikConfirm["8. Pabrik Terima Notifikasi &\nKlik 'Konfirmasi Terima / Jadwalkan Jemput'"]

    %% TAHAP 5: SERAH TERIMA, PELUNASAN & PENCAIRAN
    PabrikConfirm --> InputTakaran["9. Tahap 1 — Serah Terima:\nInput Takaran Bersih Diterima\n(Otomatis Hitung Selisih Susut)"]
    InputTakaran --> InputLunas["10. Tahap 2 — Pelunasan:\nInput Harga/Liter, Metode Bayar,\n& Upload Bukti Transfer / Nota"]
    InputLunas --> BagiHasil["11. Kalkulasi Bagi Hasil Otomatis\n(Proporsional Dana Riil Pabrik:\nHak Warga & Margin Admin)"]
    BagiHasil --> SaldoCair["12. 'Saldo Tertunda' Berubah\nMenjadi 'Saldo Siap Cair'"]

    SaldoCair --> TarikSaldo["13. Pencairan Saldo ke Warga\n(Transfer / Tunai + Bukti TTD)"]
    TarikSaldo --> End(["TRANSAKSI TUNTAS & TERCATAT DI AUDIT TRAIL"])
```

---

## 4. Standar Operasional (SOP) & Aturan Bisnis

### 4.1 Aturan Minimal Setoran 5 Liter & Toleransi Pengukuran
* **Validasi Minimal 5 Liter:** Formulir pengajuan setoran di aplikasi Warga maupun menu Setoran Titipan di aplikasi Admin hanya menerima input perkiraan volume $\ge 5\text{ liter}$. Jika volume masih di bawah $5\text{ liter}$, sistem menahan pengajuan hingga target minimal tercapai.
* **Wadah Bening & Pengembalian Jerigen:** Warga menggunakan jerigen plastik bening (misalnya bekas kemasan minyak goreng $5\text{ liter}$) atau botol air mineral $1,5\text{ liter}$ transparan. Saat serah terima, minyak dituang ke drum penampungan Admin dan jerigen kosong langsung dikembalikan ke warga.
* **Toleransi Pengukuran Fisik:** Apabila warga mengajukan setoran $5\text{ liter}$ di aplikasi namun hasil takaran aktual Admin sedikit di bawah $5\text{ liter}$ (misalnya $4,5\text{ liter}$), Admin tetap dapat meloloskannya selama memenuhi 4 syarat kelayakan, dan sistem mencatat volume riil ($4,5\text{ L}$) sebagai dasar perhitungan saldo.

### 4.2 Checklist Uji Kelayakan (QC) 4 Langkah untuk Admin
Aplikasi menyediakan formulir *checklist* 4 langkah berbasis pengamatan visual dan aroma saat serah terima minyak:

| Tahap Pemeriksaan QC | Cara Pengamatan Admin | Tindakan Jika Tidak Memenuhi Syarat |
| :--- | :--- | :--- |
| **Langkah 1: Cek Lapisan Air** | Amati dasar wadah bening. Air mengendap di dasar wadah, sedangkan minyak mengapung di atas. | Ditolak dengan alasan: *"Tercampur lapisan air/cairan di dasar wadah"*. |
| **Langkah 2: Cek Bau Minyak** | Cium aroma minyak dari mulut wadah. Minyak layak berbau khas bekas penggorengan, bukan bau oli mesin, bensin, minyak tanah, atau sabun. | Ditolak dengan alasan: *"Bau tidak wajar / terindikasi tercampur oli atau bahan kimia"*. |
| **Langkah 3: Cek Kebersihan Ampas** | Pastikan minyak sudah disaring dari remahan tepung gorengan, sambal, tulang, atau kerak gosong. | Ditolak dengan alasan: *"Masih penuh ampas makanan / belum disaring"*. |
| **Langkah 4: Cek Warna Fisik** | Pastikan warna minyak berada pada rentang kuning keruh hingga cokelat tua/kehitaman bekas penggorengan, bukan putih pekat seperti air cucian beras atau santan. | Ditolak dengan alasan: *"Warna putih susu / tercampur cairan non-minyak"*. |

> **Konsultasi Foto ke Pabrik:** Jika Admin menemukan minyak dengan kondisi meragukan di luar 4 kriteria di atas, Admin dapat mengambil foto melalui aplikasi dan mengirimkannya ke pihak Pabrik untuk konfirmasi kelayakan sebelum menyetujui setoran.

### 4.3 Penampungan Sementara & Penguncian Paket Stok (Batch Locking)
Setoran warga yang lolos QC dituangkan ke drum penampungan sementara di pos Admin hingga mencapai target angkut pabrik ($50 - 100\text{ liter}$). Saat Admin menekan tombol **Laporkan Stok Siap Angkut**, sistem mengunci seluruh transaksi setoran pada paket tersebut (misalnya `Paket Angkut #01`) agar terpisah dari setoran warga baru yang masuk selama menunggu armada pabrik.

### 4.4 Skema Finansial Anti-Talang & Penanganan Selisih Susut
* **Saldo Tertunda $\rightarrow$ Saldo Siap Cair:** Setoran terverifikasi masuk ke pos **Saldo Tertunda** dengan keterangan: *"Perkiraan sementara — jumlah pasti mengikuti harga beli pabrik saat stok terjual"*. Status berubah menjadi **Saldo Siap Cair** setelah Pabrik melunasi pembayaran.
* **Konfigurasi Margin Admin:** Persentase pembagian hasil (misalnya $80\%$ untuk Warga dan $20\%$ untuk Margin Operasional Admin, atau selisih harga pabrik vs harga beli ke warga) dikonfigurasi oleh Admin sebelum paket penjualan dibuat.
* **Perhitungan Proporsional Selisih Susut:** Jika total catatan Admin sebesar $100\text{ liter}$ namun saat ditimbang ulang di pabrik menjadi $97\text{ liter}$ (selisih susut $3\text{ liter}$ akibat endapan lemak beku), sistem menghitung hak rupiah masing-masing warga secara proporsional berdasarkan total uang riil yang dibayarkan pabrik (`total_payout_idr`).

---

## 5. Kebutuhan Fungsional & Kriteria Penerimaan

| Kode & Fitur | Deskripsi Fungsional | Kriteria Penerimaan (Acceptance Criteria) |
| :--- | :--- | :--- |
| **FR-01**<br>Autentikasi & RBAC 3 Peran | Login terpusat menggunakan Nomor HP (PIN/OTP) atau Email/Password yang mengarahkan pengguna ke *dashboard* Warga, Admin Aplikasi, atau Pabrik/Pengusaha. | • Registrasi publik hanya menghasilkan peran Warga.<br>• Pengguna tidak dapat mengakses menu atau rute milik peran lain. |
| **FR-02**<br>Pendaftaran & Validasi Warga | Pendaftaran mandiri warga (Nama, No. HP, Alamat RT, Nama KK opsional) dengan persetujuan Admin, serta pendaftaran manual akun titipan untuk warga tanpa HP. | • Warga berstatus `Menunggu Persetujuan` belum dapat mengajukan setoran.<br>• Admin dapat mengaktifkan atau menonaktifkan akun warga tanpa menghapus riwayat. |
| **FR-03**<br>Pengaturan Wilayah & Mitra | Admin mengatur nama wilayah RT, alamat pos penampungan, harga acuan sementara per liter, target minimal angkut pabrik, serta persentase bagi hasil. | • Perubahan harga acuan atau persentase margin hanya berlaku untuk transaksi baru dan tidak mengubah riwayat transaksi lama. |
| **FR-04**<br>Pengajuan Setoran (Min. 5 L) | Warga mengisi form *Setor Minyak* dengan memilih metode *Antar Sendiri* atau *Minta Dijemput* serta perkiraan liter ($\ge 5\text{ liter}$). | • Sistem menolak pengiriman form jika volume $< 5\text{ liter}$.<br>• Warga dapat membatalkan pengajuan selama status masih `Menunggu Admin`. |
| **FR-05**<br>Uji Kelayakan (QC) & Timbang | Admin mengisi *checklist* QC 4 langkah, menginput liter aktual (1 angka desimal), atau menolak setoran disertai alasan wajib. | • Setoran ditolak wajib mencantumkan alasan dan tidak menambah stok drum.<br>• Setoran layak langsung menambah Saldo Tertunda warga. |
| **FR-06**<br>Penguncian Stok & Lapor Pabrik | Admin menggabungkan setoran layak di drum menjadi satu Paket Angkut terkunci dan mengirim laporan ke Pabrik disertai pintasan WhatsApp. | • Stok yang sudah dikunci dalam Paket Angkut tidak tercampur setoran baru.<br>• Tombol WhatsApp otomatis menyusun pesan berisi total liter dan alamat pos. |
| **FR-07**<br>Konfirmasi & Jadwal Ulang Pabrik | Pabrik melihat detail stok siap angkut, menekan **Konfirmasi Terima / Jadwalkan Jemput**, atau membatalkan jadwal jika armada terkendala. | • Jika Pabrik membatalkan jadwal angkut, status Paket Angkut kembali terbuka untuk dijadwalkan ulang tanpa menghapus data setoran warga. |
| **FR-08**<br>Serah Terima & Bayar 2 Tahap | **Tahap 1:** Pabrik menginput Takaran Bersih Diterima (hitung selisih susut). **Tahap 2:** Pabrik mengisi Harga/Liter, Metode Bayar (*Lunas di Tempat* / *Transfer Kantor*), & unggah bukti bayar. | • Pemisahan 2 tahap mengakomodasi perbedaan antara petugas angkut lapangan dan bagian keuangan kantor.<br>• Pelunasan wajib melampirkan foto bukti transfer atau nota. |
| **FR-09**<br>Bagi Hasil & Pencairan Saldo | Sistem mendistribusikan dana riil pabrik ke Saldo Siap Cair warga. Warga mengajukan penarikan dan Admin mencatat pencairan (transfer/tunai). | • Pencairan tunai wajib melampirkan tanda tangan digital di layar HP Admin atau foto bukti serah terima uang. |
| **FR-10**<br>Dashboard, Laporan, & Audit Log | Ringkasan metrik *real-time* per peran, riwayat mutasi saldo *append-only* (tidak dapat dihapus), serta notifikasi status di dalam aplikasi. | • Setiap koreksi takaran atau perubahan status tercatat dalam `audit_logs` beserta waktu dan pelaku perubahan. |

---

## 6. Arsitektur Teknologi & Rancangan Basis Data

### 6.1 Stack Teknologi
Sistem dibangun menggunakan arsitektur Web Responsif (*Mobile-First*) / *Hybrid* dengan satu basis kode dan satu basis data terpusat:

| Lapisan Sistem | Teknologi | Fungsi Utama |
| :--- | :--- | :--- |
| **Frontend Antarmuka** | Next.js (React) + Tailwind CSS *(atau React Native + Expo)* | Satu basis kode responsif yang optimal di layar *smartphone* (Warga & Admin) maupun desktop/laptop (Pabrik). |
| **Backend & Autentikasi** | Supabase (Auth + REST API + RLS) | Manajemen autentikasi peran dan keamanan *Row Level Security* (RLS) untuk isolasi akses data antar-peran. |
| **Basis Data Relasional** | PostgreSQL (via Supabase) | Menjamin integritas transaksi keuangan, relasi paket stok, serta pencatatan buku besar (*ledger*) yang konsisten. |
| **Penyimpanan Media** | Supabase Storage | Menyimpan foto bukti kondisi minyak saat QC, foto nota/transfer pelunasan Pabrik, dan bukti tanda tangan pencairan tunai. |
| **Hosting & Deployment** | Vercel | *Deployment* berbasis Git dengan HTTPS otomatis untuk akses lintas perangkat. |

### 6.2 Skema Tabel Basis Data (PostgreSQL)

| Nama Tabel | Kolom & Relasi |
| :--- | :--- |
| **1. `users`** | `id` (UUID, PK), `full_name`, `phone_number` (unique, nullable), `password_hash`, `role` (`resident`, `admin`, `factory`), `account_status` (`pending`, `active`, `inactive`), `created_at` |
| **2. `operational_areas`** | `id` (UUID, PK), `area_name`, `collection_address`, `reference_price_idr`, `resident_share_pct`, `admin_margin_pct`, `min_deposit_liter` (default: `5.0`), `target_batch_liter`, `updated_at` |
| **3. `resident_profiles`** | `id` (UUID, PK), `user_id` (FK $\rightarrow$ `users`), `area_id` (FK $\rightarrow$ `operational_areas`), `house_address`, `head_of_family_name` (nullable), `is_proxy_account` (boolean), `created_at` |
| **4. `deposit_requests`** | `id` (UUID, PK), `resident_id` (FK $\rightarrow$ `users`), `area_id` (FK $\rightarrow$ `operational_areas`), `method` (`dropoff`, `pickup`), `estimated_liter` ($\ge 5.0$), `preferred_date`, `status` (`submitted`, `approved`, `rejected`, `cancelled`), `created_at` |
| **5. `deposits`** | `id` (UUID, PK), `request_id` (FK $\rightarrow$ `deposit_requests`, nullable), `resident_id` (FK $\rightarrow$ `users`), `verified_by` (FK $\rightarrow$ `users`), `batch_id` (FK $\rightarrow$ `shipment_batches`, nullable), `actual_liter`, `qc_passed` (boolean), `qc_notes`, `rejection_reason`, `photo_url` (nullable), `created_at` |
| **6. `shipment_batches`** | `id` (UUID, PK), `batch_code`, `area_id` (FK $\rightarrow$ `operational_areas`), `admin_id` (FK $\rightarrow$ `users`), `factory_id` (FK $\rightarrow$ `users`), `recorded_total_liter`, `factory_accepted_liter` (nullable), `shrinkage_liter` (nullable), `price_per_liter` (nullable), `total_payout_idr` (nullable), `payment_method` (`cash_on_site`, `bank_transfer`), `payment_proof_url` (nullable), `status` (`reported`, `scheduled`, `picked_up`, `paid`, `cancelled`), `scheduled_date`, `paid_at` |
| **7. `ledger_entries`** *(Append-Only)* | `id` (UUID, PK), `user_id` (FK $\rightarrow$ `users`, nullable), `deposit_id` (FK, nullable), `batch_id` (FK, nullable), `entry_type` (`pending_credit`, `available_credit`, `admin_margin`, `withdrawal`), `amount_idr`, `description`, `created_at` |
| **8. `withdrawals`** | `id` (UUID, PK), `resident_id` (FK $\rightarrow$ `users`), `amount_idr`, `method` (`cash`, `transfer`), `status` (`requested`, `completed`, `rejected`), `proof_signature_or_photo_url`, `processed_by` (FK $\rightarrow$ `users`), `created_at` |
| **9. `audit_logs`** | `id` (UUID, PK), `actor_id` (FK $\rightarrow$ `users`), `entity_name`, `entity_id`, `action`, `old_value` (JSONB), `new_value` (JSONB), `reason`, `created_at` |

---

## 7. Penanganan Kasus Khusus (Edge Cases) & Navigasi

### 7.1 Mitigasi Skenario Lapangan & Teknis

| Skenario | Penanganan Sistem |
| :--- | :--- |
| **Sopir angkut berbeda dengan bagian keuangan Pabrik** | Alur Pabrik dipisah menjadi 2 tahap: petugas angkut lapangan mengonfirmasi *Minyak Diangkut & Takaran Diterima*, sedangkan bagian keuangan mengunggah *Bukti Transfer Pelunasan* setelahnya. |
| **Setoran baru masuk saat paket stok menunggu jemput Pabrik** | Paket yang telah dilaporkan ke Pabrik terkunci otomatis (status `reported`/`scheduled`). Setoran warga baru masuk ke stok drum periode berikutnya. |
| **Armada Pabrik batal menjemput** | Pabrik atau Admin menekan **Batalkan / Jadwal Ulang Angkut**. Status paket kembali terbuka untuk dijadwalkan ulang tanpa menghapus catatan setoran warga. |
| **Volume diterima Pabrik menyusut dari catatan Admin** | Sistem menghitung selisih susut secara otomatis dan membagi uang secara proporsional berdasarkan dana riil yang dibayarkan Pabrik. |
| **Perubahan harga beli Pabrik selama masa penampungan** | Angka pada Saldo Tertunda diberi label *Perkiraan Sementara*. Saldo final dihitung menggunakan harga beli aktual saat pelunasan Pabrik. |
| **Pencairan tunai untuk warga tanpa HP** | Admin mengambil tanda tangan digital di layar HP atau foto bukti serah terima uang tunai pada menu Pencairan Saldo. |
| **Koneksi internet terputus saat pencatatan setoran** | Aplikasi menahan proses simpan, menampilkan peringatan gangguan koneksi, dan menyediakan tombol **Coba Lagi** tanpa membuat transaksi ganda. |

### 7.2 Struktur Menu Navigasi per Peran

| Antarmuka Peran | Menu & Konten Utama |
| :--- | :--- |
| **Tampilan Warga**<br>*(4 Menu Bawah)* | 1. **Beranda:** Ringkasan Saldo Siap Cair & Saldo Tertunda (perkiraan sementara), status setoran aktif, dan tombol **Setor Minyak (Min. 5 Liter)**.<br>2. **Riwayat Setor:** Daftar transaksi setoran, hasil uji kelayakan (Layak / Ditolak + alasan), dan takaran aktual.<br>3. **Tarik Saldo:** Form pengajuan pencairan saldo dan riwayat penarikan.<br>4. **Profil & Panduan:** Info titik kumpul Admin, panduan wadah bening & syarat minyak layak, serta keluar. |
| **Tampilan Admin Aplikasi**<br>*(4 Menu Bawah)* | 1. **Ringkasan:** Total stok minyak layak di drum saat ini (liter & progres target angkut), antrean setor masuk, dan total margin operasional.<br>2. **QC & Catat Setor:** Daftar pengajuan warga + tombol **Catat Setoran Titipan (Warga Tanpa HP)** dengan *checklist* QC 4 langkah.<br>3. **Kirim ke Pabrik:** Kunci paket stok siap angkut, kirim laporan ke Pabrik + pintasan WhatsApp, dan pantau status pelunasan.<br>4. **Warga & Pencairan:** Validasi pendaftaran warga baru RT, pengaturan harga/margin, dan pencairan saldo warga. |
| **Tampilan Pabrik / Pengusaha**<br>*(3 Menu Utama)* | 1. **Pasokan Masuk:** Daftar laporan stok siap angkut dari Admin, tombol **Konfirmasi Terima / Jadwalkan Jemput**, dan opsi jadwal ulang.<br>2. **Serah Terima & Bayar:** Form 2 tahap untuk input Takaran Bersih Diterima (hitung selisih susut) dan unggah Bukti Transfer / Nota Pelunasan.<br>3. **Riwayat Pembelian:** Rekap total liter pasokan yang telah dibeli lunas beserta arsip bukti pembayaran. |

---

## 8. Metrik Keberhasilan & Skenario Pengujian (UAT)

### 8.1 Indikator Keberhasilan
* **North Star Metric:** Total liter minyak jelantah layak terverifikasi yang terkumpul dan dibayar lunas oleh Pabrik/Pengusaha per bulan.
* **Kepatuhan Kualitas & Volume:** $100\%$ transaksi setoran pada stok siap jual telah melalui *checklist* QC 4 langkah dan memenuhi batas minimal $5\text{ liter}$.
* **Akurasi Finansial (Zero Variance):** Selisih pencatatan saldo pada buku besar (`ledger_entries`) bernilai $\text{Rp } 0$ antara dana riil pelunasan Pabrik dengan total hak warga ditambah margin Admin.

### 8.2 Skenario Pengujian Fungsional (UAT)

| Kode Uji | Skenario Pengujian | Hasil yang Diharapkan (Expected Result) |
| :--- | :--- | :--- |
| **UAT-01** | Validasi Pendaftaran & RBAC | Warga mendaftar $\rightarrow$ status `pending` $\rightarrow$ Admin menyetujui $\rightarrow$ Warga login melihat *dashboard* Warga, sedangkan Admin dan Pabrik melihat *dashboard* masing-masing. |
| **UAT-02** | Penolakan Setoran $< 5\text{ Liter}$ | Warga mengirim form setor dengan volume $3\text{ liter}$ $\rightarrow$ sistem menahan pengajuan dan menampilkan syarat minimal $5\text{ liter}$. |
| **UAT-03** | Uji Kelayakan (QC) Gagal vs Lolos | Admin menolak setoran $5\text{ liter}$ karena tercampur air (alasan tampil di akun Warga) dan meloloskan setoran $5\text{ liter}$ bersih ke drum penampungan. |
| **UAT-04** | Penguncian Paket Stok & Lapor Pabrik | Admin mengunci stok terkumpul menjadi `Paket Angkut #01` dan mengirim laporan ke Pabrik; setoran baru setelahnya tidak tercampur ke `Paket Angkut #01`. |
| **UAT-05** | Pelunasan Pabrik & Pencairan Saldo | Pabrik menginput takaran diterima (selisih susut $2\text{ liter}$) dan bukti transfer lunas $\rightarrow$ Saldo Tertunda warga otomatis berubah menjadi Saldo Siap Cair sesuai proporsi dana riil. |