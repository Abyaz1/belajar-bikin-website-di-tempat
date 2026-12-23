# Astara

Astara membantu orang mengetahui kondisi fisik tempat publik sebelum berangkat:
apakah ada anak tangga, ramp, atau jalur pemandu, dan apa buktinya. Untuk saat ini
cakupannya koridor UNPAD Dipatiukur, Bandung.

## Masalah yang diselesaikan

Label "aksesibel" jarang menjawab pertanyaan yang sebenarnya. Tempat yang bisa
dimasuki pengguna alat bantu jalan belum tentu bisa dimasuki pengguna kursi roda
manual, dan label itu biasanya tidak menyebut siapa yang memeriksa dan kapan.

Karena itu Astara:

- **menyimpan fakta, bukan penilaian.** Yang dicatat adalah hal yang bisa diamati,
  misalnya jumlah anak tangga atau adanya ramp. Setiap kontribusi disertai foto,
  waktu, dan hasil pemeriksaan keaslian.
- **menilai menurut kebutuhan.** Penilaian dihitung saat halaman dibuka, dengan
  menerapkan profil kursi roda manual, alat bantu jalan, atau netra ke fakta itu.
- **tidak menebak.** Kalau buktinya belum cukup, hasilnya "belum dapat dipastikan".

## Cara kerja

1. Kontributor memotret pintu masuk, lift, atau toilet lewat kamera di aplikasi.
   Unggahan dari galeri ditolak.
2. Server memeriksa lokasi, waktu, asal berkas, dan foto berulang. Penolakan
   menampilkan alasan dan nilai terukurnya.
3. Sistem mengusulkan isi atribut dari foto, dan kontributor yang mengonfirmasi.
   Usulan sistem tidak pernah terbit sendiri.
4. Laporan tempat dinilai menurut profil pembaca, dan setiap atribut punya jejak
   audit.

## Tampilan

Desainnya memakai bahasa ubin pemandu: ubin garis berarti jalan terus, ubin titik
berarti berhenti atau hati-hati. Warnanya hitam, putih, dan kuning. Hurufnya
Atkinson Hyperlegible Next, yang dirancang untuk pembaca berpenglihatan rendah.
Penilaian selalu dibedakan dengan ikon dan teks, tidak hanya warna, dan semua
tombol serta tautan utama setinggi minimal 48px. Token desainnya ada di
`app/globals.css`.

## Mencoba aplikasi

Saat ini tidak ada alamat publik yang aktif. Jalankan secara lokal lewat
[How to build/run](#how-to-buildrun), atau deploy sendiri lewat
[How to deploy](#how-to-deploy).

1. Pilih profil kebutuhan di beranda.
2. Buka satu tempat dari daftar, lalu ganti profil dan perhatikan penilaiannya
   ikut berubah.
3. Buka jejak audit salah satu atribut untuk melihat bukti dan hasil setiap
   pemeriksaan keaslian.
4. Di laporan tempat, pilih **Perbarui data ini** untuk mencoba kontribusi. Langkah
   ini butuh kamera dan lokasi, jadi paling mudah di ponsel lewat HTTPS. Tidak
   perlu akun.
5. Buka `/uji-penolakan` untuk mencoba tiga serangan: unggah dari galeri, foto dari
   lokasi lain, dan kirim ulang foto lama.

Astara berawal dari Hackathon IFEST UNPAD 2026 (18–19 September 2026) dan sekarang
dilanjutkan sebagai proyek portofolio.

## Dokumen di repositori ini

| Berkas | Isi |
|---|---|
| `PERUBAHAN.md` | Setiap perbedaan antara Exsum (proposal penyisihan) dan implementasi, dalam format empat bagian |
| `.env.example` | Seluruh ambang dan konfigurasi beserta nilai bawaannya |
| `db/migrations/` | Skema basis data, termasuk penegakan append-only dan kolom yang wajib terisi |
| `tools/metrics/testset/README.md` | Himpunan uji precision dan cara mengukurnya |

Selama babak final, tim juga memakai dokumen kerja internal: PRD, TRD, dan
spesifikasi per peran. Dokumen-dokumen itu tidak di-commit. Aturan yang mengikat
ditegakkan langsung di skema basis data, konfigurasi, dan kode, sehingga bisa
diperiksa dari repositori ini. Setiap penyimpangan dari rancangan dicatat di
`PERUBAHAN.md` beserta alasannya.

## Prerequisite Project

### Perangkat lunak

| Kebutuhan | Versi | Dipakai untuk |
|---|---|---|
| Node.js | 24 LTS (minimal 20.9) | build dan run lokal |
| npm | 11 (bawaan Node.js 24) | instal dependency dari `package-lock.json` |
| Git | terbaru | clone repo |
| Docker | terbaru | build dan run image container secara lokal (opsional) |
| Google Cloud CLI (`gcloud`) | terbaru | deploy ke Cloud Run, dan kredensial lokal ke Google Cloud |

Stack: Next.js 16.5 (App Router), React 19.2, TypeScript 5.9, Tailwind CSS 4.3.
Data di PostgreSQL 18 (Cloud SQL), foto bukti di Cloud Storage, usulan atribut dari
Vertex AI. Tidak memakai component library; komponen UI ditulis sendiri di `lib/ui/`.

### Google Cloud

- Project dengan billing aktif, dan akun `gcloud` berperan Owner di project itu
  (dibutuhkan untuk memberi izin IAM).
- Layanan yang dipakai: Cloud Run, Cloud Build, Artifact Registry, Vertex AI,
  Cloud SQL, Cloud Storage, dan Secret Manager. Perintah untuk mengaktifkannya ada
  di [How to deploy](#how-to-deploy).
- Instance Cloud SQL beserta database dan user-nya, serta satu bucket Cloud Storage.

### Penyimpanan bukti

`@google-cloud/storage` ada di `dependencies` `package.json` dan ikut terpasang oleh
`npm ci`. Paket itu dimuat dinamis dan hanya dipakai ketika `STORAGE_DRIVER=gcs`.
Selama `STORAGE_DRIVER=local` (nilai bawaan untuk pengembangan), foto bukti
disimpan di folder `.storage/` dan tidak dibutuhkan kredensial Cloud Storage.

Di Cloud Run, `STORAGE_DRIVER=gcs` wajib, karena disk container hilang begitu
container berhenti. Kalau bucket tidak bisa ditulis, unggahan bukti membalas HTTP 500
sebelum baris `evidence` ditulis, jadi basis data tidak menyimpan bukti separuh jadi.

### Variabel lingkungan

Daftarnya ada di `.env.example`. Salin menjadi `.env.local`, lalu isi **tanpa tanda
kutip** supaya terbaca sama oleh Next.js, Docker, dan bash.

| Variabel | Isi |
|---|---|
| `GCP_PROJECT_ID` | ID project Google Cloud |
| `GCP_REGION` | region Cloud Run, misalnya `asia-southeast2` (Jakarta) |
| `VERTEX_LOCATION` | lokasi endpoint Vertex AI, misalnya `global` |
| `VERTEX_MODEL` | nama model Vertex AI; tidak di-hardcode di kode |
| `CLOUD_SQL_CONNECTION_NAME` | nama koneksi instance Cloud SQL, format `PROJECT:REGION:INSTANCE` |
| `DB_NAME` | nama database |
| `DB_USER` | user database aplikasi, yaitu `app_rw` |
| `DB_PASSWORD` | password user database; di Cloud Run diambil dari Secret Manager |
| `DB_USER_PEMILIK`, `DB_PASSWORD_PEMILIK` | pemilik tabel di Cloud SQL, hanya untuk migrasi dan penyemaian; tidak dikirim ke Cloud Run |
| `DATABASE_URL_PEMILIK` | sama dengan di atas untuk Postgres biasa |
| `APP_RW_PASSWORD` | password `app_rw`, dipakai sekali oleh `npm run db:migrate -- --siapkan-peran` |
| `GCS_BUCKET` | nama bucket Cloud Storage untuk foto bukti; wajib saat `STORAGE_DRIVER=gcs` |
| `GOOGLE_APPLICATION_CREDENTIALS` | path file kunci service account; kosongkan kalau memakai ADC atau berjalan di Cloud Run |
| `DATABASE_URL` | string koneksi Postgres untuk lingkungan lokal/skrip CLI. Jika kosong di Cloud Run, koneksi otomatis menggunakan Cloud SQL Connector (`CLOUD_SQL_CONNECTION_NAME` + `DB_*`) |
| `SESSION_SECRET` | kunci penandatangan cookie sesi anonim, **minimal 32 karakter** |
| `STORAGE_DRIVER` | `local` (bawaan) atau `gcs` |
| `STORAGE_LOCAL_ROOT` | direktori penyimpanan saat `STORAGE_DRIVER=local`; bawaan `.storage` |

`.env` dan semua turunannya diabaikan git. Hanya `.env.example` yang di-commit.

#### Dua variabel yang tidak punya nilai bawaan

Keduanya akan mematikan fitur, bukan menurunkan kualitasnya, jadi periksa dua kali
sebelum menjalankan aplikasi.

- **`SESSION_SECRET` wajib diisi, minimal 32 karakter.** Kalau kosong atau lebih
  pendek, `lib/trust/session.ts` melempar galat, endpoint sesi (E7) mati, dan
  seluruh alur kontribusi berkamera ikut mati karena tidak ada sesi yang bisa
  dipakai meminta token penangkapan. Bangkitkan dengan:

  ```bash
  openssl rand -base64 48
  ```

- **`DATABASE_URL` wajib diisi untuk pengembangan lokal/skrip.** Di Cloud Run, bila kosong koneksi beralih ke Cloud SQL Connector. Peran koneksinya harus **bukan superuser dan bukan pemilik tabel**:
  penegakan append-only pada `audit_event`, `provenance_check`, dan `observation`
  bersandar pada Row Level Security, dan RLS tidak berlaku untuk superuser maupun
  peran ber-`BYPASSRLS`, sedangkan pemilik tabel bisa mematikannya. Pakai `app_rw`.

## How to build/run

Semua perintah dijalankan dari root repo memakai bash (di Windows: Git Bash).

### Mode pengembangan

```bash
npm ci
npx next typegen             # tipe rute, lihat catatan di bawah
cp .env.example .env.local   # lalu isi nilainya
npm run db:migrate -- --siapkan-peran
npm run dev
```

Buka http://localhost:3000.

**`npx next typegen` dijalankan sekali setelah `npm ci`.** Next.js membangkitkan tipe rute
(`PageProps`, `LayoutProps`) ke `.next/types/`, dan `tsconfig.json` memasukkan
direktori itu. Di clone yang bersih direktori itu belum ada, sehingga
`npx tsc --noEmit` gagal dengan belasan galat `Cannot find name 'PageProps'`
yang terlihat seperti kode rusak padahal cuma tipe yang belum dibangkitkan.
`npm run dev` dan `npm run build` juga membangkitkannya.

Akses ke Vertex AI, Cloud Storage, dan Cloud SQL dari lokal memakai Application
Default Credentials (ADC), jadi tidak perlu file kunci JSON. Login sekali:

```bash
gcloud auth application-default login
```

### Database dan tes

Aplikasi terhubung ke Cloud SQL lewat library Cloud SQL Connector dengan ADC tadi,
jadi tidak perlu Cloud SQL Auth Proxy. Akun Google-mu butuh peran Cloud SQL Client
di project, dan `DB_PASSWORD` di `.env.local` harus terisi.

Skema database ditulis sebagai berkas SQL di `db/migrations/` dengan nama
`YYYYMMDDHHMM_deskripsi.sql`, supaya urutannya tidak bentrok antar-branch. Terapkan
migrasi yang belum dijalankan:

```bash
npm run db:migrate                      # hanya migrasi baru
npm run db:migrate -- --siapkan-peran   # pertama kali: beri app_rw login
```

Migrasi dan penyemaian tersambung sebagai **pemilik tabel**, aplikasi sebagai
`app_rw`. Keduanya sengaja tidak saling menggantikan: pemilik tabel bisa mematikan
RLS dan trigger yang membuat jejak audit append-only. Setelah migrasi, buktikan
dari sisi koneksi aplikasi:

```bash
npm run periksa:keutuhan
```

Tes unit memakai Vitest:

```bash
npm test
```

### Build produksi

```bash
npm run lint
npm run build
```

Build menghasilkan server mandiri (`output: "standalone"`) di `.next/standalone/`.
Untuk menjalankannya tanpa Docker, salin aset statis ke sana, lalu jalankan
`server.js`. Env dibaca dari shell.

```bash
cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/
set -a && . ./.env.local && set +a
PORT=3000 node .next/standalone/server.js
```

Buka http://localhost:3000.

### Docker

Image ini sama dengan yang dijalankan Cloud Run:

```bash
docker build -t astara .
docker run --rm -p 8080:8080 --env-file .env.local astara
```

Buka http://localhost:8080. Container membaca port dari env `PORT` (bawaan `8080`)
dan berjalan sebagai user non-root.

### Uji penolakan (pytest)

Himpunan uji penolakan menembak API lewat HTTP dari luar proses, jadi butuh
server yang hidup dan basis data yang sudah dimigrasi serta di-seed.

```bash
npm run db:migrate -- --siapkan-peran
npm run db:seed-demo -- --tulis

python3 -m venv .venv && . .venv/bin/activate
pip install -r tests/rejection/requirements.txt

TRUST_BASE_URL=http://localhost:3000 pytest tests/rejection -v
```

Seluruh uji menembak tempat latihan terpisah (`Gedung Latihan Uji Penolakan`),
supaya jejak audit empat tempat demo tidak kotor oleh percobaan yang gagal.

#### Arahkan ke `next dev` atau ke deployment HTTPS — jangan ke `next start` di http

`next start` memaksa `NODE_ENV=production`, dan pada mode itu cookie sesi
kontributor dikirim dengan flag `Secure`. Lewat `http://` cookie ber-flag `Secure`
disimpan klien tapi tidak pernah dikirim balik, sehingga endpoint sesi (E7)
berhasil tetapi setiap permintaan sesudahnya membalas `SESSION_REQUIRED` dan
**seluruh** uji gagal.

Itu perilaku cookie yang benar, bukan bug. Yang salah adalah menjalankan produksi
di atas http. Dua sasaran yang sah:

| Sasaran | Perintah | Kenapa jalan |
|---|---|---|
| `next dev` lokal | `npm run dev` lalu `TRUST_BASE_URL=http://localhost:3000` | `NODE_ENV=development`, cookie tanpa flag `Secure` |
| Deployment Cloud Run | `TRUST_BASE_URL=https://<url-cloud-run>` | HTTPS, jadi cookie `Secure` terkirim normal |

### Kalibrasi ambang pHash

Ambang duplikat **harus diputuskan dari hash yang dihitung server**, bukan dari
angka yang dihitung di peramban. Keduanya berbeda karena dua hal: basis median
(halaman uji kamera lama, yang sudah dihapus, menyertakan koefisien DC, sedangkan
`lib/trust/image.ts` membuangnya) dan cara mengecilkan gambar (canvas vs `sharp`). Selisihnya terukur
satu bit pada 200 dari 200 citra yang sama — cukup untuk membalik verdict di
batas 2 dan 6.

Skrip di bawah memanggil modul pHash yang persis sama dengan yang dijalankan C8:

```bash
npm run phash:kalibrasi -- --sama pintuA-orang1.jpg pintuA-orang2.jpg \
                          --beda pintuB.jpg pintuC.jpg
```

`--sama` adalah foto pintu yang sama oleh orang berbeda; semua pasangannya harus
masuk pita penguatan. `--beda` adalah foto pintu berbeda; tidak satu pun boleh
dianggap cocok. Keluarannya menyebut jarak terjauh pada kelompok pertama, jarak
terdekat pada kelompok kedua, dan rentang ambang yang memisahkan keduanya.

Kalau celahnya sempit, sebut apa adanya sebagai batasan. Memilih satu angka di
celah yang tidak memisahkan apa pun bukan kalibrasi.

Tanpa mengumpulkan berkas foto, jarak yang sama bisa dihitung dari hash yang sudah
disimpan server untuk kontribusi nyata (`evidence.phash`), setelah dua orang mengirim
foto pintu yang sama lewat alur kontribusi:

```bash
npm run phash:dari-bukti
```

#### Kalau batas laju menyala saat latihan demo

Satu sesi hanya boleh sepuluh kontribusi per jam, dan kontribusi yang ditolak
ikut dihitung — jadi batas itu bisa menyala di tengah latihan. Jalan keluarnya
satu, dan bukan membuka sesi anonim baru:

```bash
curl -X POST -b cookie.txt -H "x-demo-reset-token: $DEMO_RESET_TOKEN" \
  http://localhost:3000/api/contributions/reset-rate-limit
```

Rute ini **membalas 404 selama `DEMO_RESET_TOKEN` kosong**, termasuk di
deployment. Itu disengaja: endpoint reset yang terbuka membuat pembatas laju
kehilangan artinya. Isi env-nya hanya selama latihan, lalu kosongkan lagi.

Di Cloud Run, nyalakan untuk latihan lalu matikan lagi sesudahnya. Setiap
perubahan env membuat revisi baru, dan tokennya tercetak sekali di layar:

```bash
T=$(openssl rand -hex 24) && echo "$T"
gcloud run services update ifest --region "$GCP_REGION" --update-env-vars "DEMO_RESET_TOKEN=$T"
# selesai latihan:
gcloud run services update ifest --region "$GCP_REGION" --remove-env-vars DEMO_RESET_TOKEN
```

Resetnya tidak menghapus apa pun. Satu `audit_event` bertindakan
`rate_limit_reset` ditulis beserta jumlah kontribusi sebelum reset, dan
pemeriksaan C1 menghitung sejak reset terakhir itu. Jejak reset dicatat permanen pada tabel `audit_event` (`entity_type = 'contributor'`) untuk verifikasi dan audit sistem.

#### Batas sesi baru per jaringan

Satu jaringan hanya boleh membuat 20 sesi anonim baru per jam
(`NEW_SESSIONS_PER_HOUR`), supaya batas kontribusi per sesi tidak bisa diputar
dengan meminta sesi baru. Lewat batas, `/api/session` membalas 429. Sesi yang sudah
ada tidak terpengaruh, dan permintaan dari komputer sendiri (loopback) tidak dihitung.

Alamat jaringannya hanya disimpan sebagai HMAC di tabel `sesi_baru`, tidak masuk
jejak audit, dan dihapus setelah lewat satu jam saat ada sesi baru berikutnya.

Uji penolakan membuat satu sesi atau lebih per tes. Kalau diarahkan ke deployment,
naikkan `NEW_SESSIONS_PER_HOUR` selama pengujian lalu kembalikan, karena semuanya
datang dari satu alamat.

Jalankan `npm run db:migrate` sebelum men-deploy versi ini. Tanpa tabel `sesi_baru`,
pembuatan sesi gagal.

#### Mengulang satu jalan uji yang gagal

Tabel `evidence` bersifat append-only dan memang tidak boleh dibersihkan, jadi
foto dari jalan uji sebelumnya tetap tersimpan selamanya dan akan ditolak C8
sebagai duplikat kalau dikirim ulang. Karena itu citra ujinya dibangkitkan dengan
garam per jalan. Untuk mengulang satu jalan persis seperti sebelumnya, set
garamnya — nilainya dicetak di kepala keluaran pytest:

```bash
TRUST_RUN_SALT=1758170000000000000 pytest tests/rejection -v
```

### Ukur beban kontribusi

Metrik Exsum Lampiran 6 (Tabel L4): kontribusi selesai di bawah 60 detik per lokasi, lima percobaan.

Tidak perlu stopwatch. Basis data sudah menyimpan jam server di tiap tahap, dan
jam server tidak bisa salah tekan:

| stempel | artinya |
|---|---|
| `capture_session.issued_at` | layar titik pandang dibuka, E8 dipanggil |
| `evidence.server_received_at` | foto sampai di server, E4 selesai |
| `min(observation.observed_at)` | kontributor menekan konfirmasi, E5 selesai |

Jendela yang dihitung persis jendela yang dianggarkan untuk alur kontribusi: pemantauan GPS
dimulai saat layar titik pandang dibuka, jadi dari situlah waktu berjalan.
`client_captured_at` sengaja tidak dipakai membelah tahap — itu jam klien dan
bisa dinyatakan apa saja.

**Cara menjalankannya, lima percobaan:**

1. Catat jam sekarang, lalu jalankan dengan `--sejak` supaya kontribusi lama dan
   kiriman dari skrip tidak ikut terhitung. Ini penting: kiriman skrip
   menghasilkan tahap "siapkan+kirim" satu detik, dan itu akan memperbagus angka
   tanpa ada manusia yang mengalaminya.
2. Di HP, lakukan lima kontribusi utuh sampai layar ringkasan. **Isi atribut
   wajib saja** — `step_count` dan `ramp_wheelchair` untuk titik pandang pintu
   masuk. Metriknya mengukur beban minimum, bukan beban maksimum.
3. Jalankan:

```bash
npm run ukur:beban -- --sejak 2026-09-19T01:00:00+07:00
```

Keluarannya memecah tiap kontribusi jadi dua tahap dan menandai yang melewati 60
detik. Yang lewat **tetap dilaporkan**, tidak dibuang dari hitungan; membuang
percobaan yang lambat adalah cara paling mudah membuat angka terlihat bagus.

Hanya kontribusi yang selesai sampai E5 yang dihitung. Draf yang ditinggalkan
bukan kontribusi yang selesai.

## How to deploy

Aplikasi berjalan di Cloud Run sebagai layanan `ifest`. Cloud Build membangun image
dari `Dockerfile` dan menyimpannya di repository Artifact Registry `ifest`. Layanan
memakai service account Compute Engine bawaan project, jadi tidak ada file kunci
JSON. Semua perintah dijalankan dari root repo memakai bash.

**1. Muat konfigurasi**

```bash
set -a && . ./.env.local && set +a
gcloud auth login
gcloud config set project "$GCP_PROJECT_ID"
PROJECT_NUMBER=$(gcloud projects describe "$GCP_PROJECT_ID" --format='value(projectNumber)')
SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
IMAGE="${GCP_REGION}-docker.pkg.dev/${GCP_PROJECT_ID}/ifest/ifest"
```

**2. Simpan rahasia di Secret Manager** (sekali per project)

Dua rahasia wajib ada sebelum deploy pertama. Keduanya tidak lewat file dan tidak
tercetak di layar:

- `db-password`: password `DB_USER`. `DB_USER` harus peran aplikasi (`app_rw`),
  bukan superuser dan bukan pemilik tabel, karena penegakan append-only jejak
  audit bersandar pada RLS.
- `session-secret`: kunci penandatangan cookie sesi anonim, minimal 32 karakter.
  Tanpa ini E7 melempar galat di request pertama dan seluruh alur kontribusi mati.

```bash
read -rsp "DB password: " P && printf '%s' "$P" | gcloud secrets create db-password --data-file=- && unset P
openssl rand -base64 48 | tr -d '\n' | gcloud secrets create session-secret --data-file=-
for s in db-password session-secret; do
  gcloud secrets add-iam-policy-binding "$s" \
    --member "serviceAccount:$SA" --role roles/secretmanager.secretAccessor
done
```

**3. Build dan deploy** (ulangi setiap kali rilis)

```bash
gcloud builds submit --tag "$IMAGE"
gcloud run deploy ifest \
  --image "$IMAGE" \
  --region "$GCP_REGION" \
  --service-account "$SA" \
  --allow-unauthenticated \
  --set-env-vars "GCP_PROJECT_ID=$GCP_PROJECT_ID,GCP_REGION=$GCP_REGION,VERTEX_LOCATION=$VERTEX_LOCATION,VERTEX_MODEL=$VERTEX_MODEL,CLOUD_SQL_CONNECTION_NAME=$CLOUD_SQL_CONNECTION_NAME,DB_NAME=$DB_NAME,DB_USER=$DB_USER,STORAGE_DRIVER=gcs,GCS_BUCKET=$GCS_BUCKET,VERTEX_TIMEOUT_MS=8000" \
  --set-secrets "DB_PASSWORD=db-password:latest,SESSION_SECRET=session-secret:latest"
```

`STORAGE_DRIVER=gcs` wajib. Nilai bawaannya `local`, yang di Cloud Run menulis foto
bukti ke disk container dan hilang begitu container berhenti. `DATABASE_URL`
sengaja tidak dikirim: tanpa variabel itu seluruh aplikasi memakai satu pool lewat
Cloud SQL Connector.

Deploy pertama membuat layanan `ifest`. Setelah selesai, `gcloud` menampilkan URL
HTTPS layanan.

### Menyiapkan project baru

Di project tim, langkah ini sudah dikerjakan. Untuk project lain, jalankan setelah
langkah 1 dan sebelum langkah 2:

```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com aiplatform.googleapis.com \
  sqladmin.googleapis.com storage.googleapis.com secretmanager.googleapis.com

gcloud artifacts repositories create ifest \
  --repository-format=docker --location "$GCP_REGION"

# Akses service account bawaan ke Vertex AI, Cloud SQL, dan bucket
for role in roles/aiplatform.user roles/cloudsql.client; do
  gcloud projects add-iam-policy-binding "$GCP_PROJECT_ID" \
    --member "serviceAccount:$SA" --role "$role"
done
gcloud storage buckets add-iam-policy-binding "gs://$GCS_BUCKET" \
  --member "serviceAccount:$SA" --role roles/storage.objectAdmin
```

Kalau `gcloud builds submit` ditolak karena izin, beri service account yang sama
peran `roles/cloudbuild.builds.builder`.

Catatan:

- `PORT` diisi otomatis oleh Cloud Run. Jangan dimasukkan ke `--set-env-vars`.
- File `.env*` tidak ikut ter-upload ke Cloud Build dan tidak masuk image
  (`.gitignore` dan `.dockerignore`), jadi nilai env di Cloud Run hanya berasal dari
  flag di atas.
- Variabel `NEXT_PUBLIC_*`, kalau nanti ada, dibaca saat build, bukan saat runtime,
  sehingga harus tersedia di tahap build image.
