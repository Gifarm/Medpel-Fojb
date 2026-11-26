# DESIGN.md — Media Pelajar Network

> Dokumen desain & rencana revisi teknis.
> Status: **Draft rencana** (belum ada perubahan kode).
> Tanggal: 26 November 2026
> Stack target: Next.js 16 · React 19 · Prisma 7 · **PostgreSQL** · pnpm

---

## 1. Ringkasan

**Media Pelajar Network (MedPel)** adalah portal media pelajar dengan empat peran pengguna:

| Peran | Fungsi utama |
|---|---|
| `MEMBER` | Membaca artikel, memberi komentar |
| `JURNALIS` | Menulis, menyimpan draft, mengajukan artikel untuk review |
| `KOL` | Mengambil task kampanye, upload bukti, mengelola dompet & pencairan |
| `ADMIN` | Moderasi artikel/komentar, kelola user, kategori, tag, task, pencairan, statistik |

Revisi utama yang direncanakan:

1. **Database pindah dari MySQL/MariaDB ke PostgreSQL.**
2. **Koneksi database bisa diinspeksi lewat DBeaver.**
3. **Package manager pindah dari npm ke pnpm.**
4. **Prisma tetap dipakai untuk sekarang.** Drizzle hanya rencana jangka panjang.
5. **Tampilan, color palette, alur fitur, dan struktur halaman tetap sama** (kecuali ada temuan yang perlu diperbaiki).

---

## 2. Hasil Audit Project Saat Ini

### 2.1 Stack & versi

| Komponen | Versi / keterangan |
|---|---|
| Next.js | `16.2.4` (App Router) |
| React | `19.2.4` |
| TypeScript | `^5`, strict mode |
| Prisma | `^7.9.0` + `@prisma/client` `^7.9.0` |
| Adapter DB saat ini | `@prisma/adapter-mariadb` |
| Database saat ini | MySQL/MariaDB (Aiven Cloud, via `DATABASE_URL`) |
| Styling | Tailwind CSS v4 (`@tailwindcss/postcss`) |
| Animasi | `framer-motion` |
| Ikon | `lucide-react` |
| Grafik | `recharts` |
| Toast | `react-hot-toast` |
| Validasi | `zod` |
| Auth | `next-auth` v5 terpasang, **tetapi alur aktif memakai cookie biasa** |
| Email | `nodemailer` (OTP & reset password) |
| Node.js terpasang | `v24.21.0` |
| pnpm terpasang | `12.8.1` |
| PostgreSQL lokal | `18.6`, service aktif di `localhost:5432` |
| `node_modules` | **belum ada** — perlu `pnpm install` |

> ⚠️ `AGENTS.md` mengingatkan: Next.js versi ini punya breaking changes. Sebelum menulis kode, baca dokumentasi di `node_modules/next/dist/docs/` setelah dependency terpasang.
> Salah satu contoh yang sudah terlihat: file `proxy.ts` di root (konvensi Next 16, menggantikan `middleware.ts`).

### 2.2 Struktur folder

```
medpel-fojb/
├── app/
│   ├── admin/                  # 9 halaman dashboard admin
│   ├── jurnalis/               # 5 halaman dashboard jurnalis
│   ├── kol/                    # 5 halaman dashboard KOL
│   ├── api/                    # REST API (admin, jurnalis, kol, auth, home, otp)
│   ├── login, register, otp, lupa-password
│   ├── tentang-kami, test
│   ├── layout.tsx, page.tsx, globals.css
├── components/
│   ├── admin/Sidebar.tsx
│   ├── jurnalis/Sidebar.tsx
│   ├── kol/SidebarKOL.tsx
│   └── ui/navbar.tsx, footer.jsx
├── lib/
│   ├── auth.ts                 # konfigurasi NextAuth
│   ├── mailer.ts               # OTP & reset password
│   └── prisma.ts               # Prisma Client + adapter MariaDB
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/             # 4 migrasi MySQL
├── public/                     # logo & gambar statis
├── types/next-auth.d.ts
├── proxy.ts                    # route guard berbasis cookie
├── prisma.config.ts
└── package.json
```

### 2.3 Peta halaman

**Publik**

| Route | Isi |
|---|---|
| `/` | Homepage: sorotan utama, berita terbaru, kategori, tag populer |
| `/tentang-kami` | Profil/media tentang MedPel |
| `/login`, `/register`, `/otp`, `/lupa-password` | Alur autentikasi |
| `/test` | Halaman uji coba |

**Admin** — `/admin/dashboard`, `/admin/moderasi-artikel`, `/admin/moderasi-komentar`, `/admin/manajemen-user`, `/admin/manajemen-task-kol`, `/admin/pencairan-kol`, `/admin/kategori-tag`, `/admin/statistik`, `/admin/pengaturan`

**Jurnalis** — `/jurnalis/dashboard`, `/jurnalis/artikel-saya`, `/jurnalis/tulis-artikel`, `/jurnalis/notifikasi`, `/jurnalis/pengaturan`

**KOL** — `/kol/dashboard`, `/kol/daftar-task`, `/kol/task-saya`, `/kol/dompet`, `/kol/pengaturan`

**Catatan temuan UI:**

- Navbar menautkan `/kategori`, `/kategori/[slug]`, `/tags`, `/kontak`, tetapi halaman-halaman tersebut **belum ada** di folder `app/`.
- Belum ada halaman detail artikel publik (baru homepage + kartu artikel).
- `pageintipanjang.txt` (40 KB) adalah salinan/draft halaman lama yang tidak dipakai — bisa diarsipkan.

### 2.4 Peta API

| Grup | Endpoint |
|---|---|
| Auth | `POST /api/login`, `POST /api/register`, `POST /api/forgot-password`, `/api/auth/[...nextauth]` |
| OTP | `POST /api/otp/verify`, `POST /api/otp/resend` |
| Publik | `GET /api/home` |
| Admin | `/api/admin/articles`, `/api/admin/articles/[id]`, `/api/admin/categories`, `/api/admin/tags`, `/api/admin/comments`, `/api/admin/dashboard`, `/api/admin/statistics`, `/api/admin/traffic`, `/api/admin/users`, `/api/admin/tasks`, `/api/admin/submissions`, `/api/admin/payout-requests`, `/api/admin/profile` |
| Jurnalis | `/api/jurnalis/articles`, `/api/jurnalis/dashboard`, `/api/jurnalis/notifications`, `/api/jurnalis/profile` |
| KOL | `/api/kol/dashboard`, `/api/kol/tasks`, `/api/kol/submissions`, `/api/kol/wallet`, `/api/kol/profile` |

Pola arsitektur saat ini: **Client Component → `fetch()` ke API Route → Prisma → Database**. Tidak ada Server Action / server-side data fetching.

### 2.5 Model database saat ini (12 model + 6 enum)

**Enum:** `Role`, `ArticleStatus`, `CommentStatus`, `TaskStatus`, `SubmissionStatus`, `PayoutStatus`.

| Model | Relasi penting |
|---|---|
| `User` | 1–N Article, Comment, Notification, TaskSubmission, PayoutRequest; 1–1 KOLWallet; 1–N Otp |
| `Article` | N–1 User (author), N–1 Category; N–N Tag via `ArticleTag`; 1–N Comment, Notification |
| `Category` | 1–N Article |
| `Tag` | N–N Article via `ArticleTag` |
| `ArticleTag` | Composite PK `(articleId, tagId)` |
| `Comment` | N–1 User, N–1 Article |
| `Notification` | N–1 User, N–1 Article (opsional) |
| `Otp` | N–1 User |
| `DailyTraffic` | Statistik views harian, `date` unik |
| `KOLWallet` | 1–1 User, saldo & data DANA |
| `Task` | 1–N TaskSubmission |
| `TaskSubmission` | N–1 Task, N–1 User (KOL) |
| `PayoutRequest` | N–1 User (KOL) |

**Tipe khusus MySQL yang perlu disesuaikan:**

- `Article.coverImage` memakai `@db.LongText`.
  Di PostgreSQL cukup `String` (otomatis `text`), atau eksplisit `@db.Text`.
- Tidak ada `@db.VarChar`, `@db.TinyInt`, unsigned, atau fitur MySQL lain.
- Sisanya kompatibel dengan PostgreSQL.

> Temuan: `coverImage` menyimpan **data URL base64** (upload gambar maksimal 2 MB langsung dari browser). PostgreSQL `text` sanggup menampungnya (TOAST), jadi migrasi aman. Namun jangka panjang sebaiknya gambar dipindah ke object storage / folder `public/`, bukan ke database.

### 2.6 Alur autentikasi saat ini

```
POST /api/login
  → cek user + bcrypt.compare
  → set cookie "auth_token" = user.id
  → set cookie "user_role"  = role
  → frontend simpan user di localStorage

proxy.ts
  → baca cookie auth_token & user_role
  → guard /admin, /jurnalis, /kol, /login

API Route
  → baca request.cookies.get("auth_token")
  → query Prisma berdasarkan user id
```

**Temuan penting (di luar scope revisi, tapi perlu dicatat):**

- `next-auth` + `@auth/prisma-adapter` terpasang dan punya route, tetapi **tidak dipakai** oleh alur login/API yang aktif.
- Cookie `auth_token` berisi user id mentah, `httpOnly: false`, tanpa signature. Artinya cookie bisa dipalsukan lewat devtools. Untuk production ini perlu diperbaiki (pakai session/JWT tertandatangan, `httpOnly: true`).
- `proxy.ts` hanya memeriksa keberadaan cookie, bukan validitas sesi.

Rekomendasi: **jangan diubah pada revisi database kali ini** kecuali diminta, agar scope tetap terkendali. Masukkan ke backlog keamanan.

### 2.7 Design system saat ini (dipertahankan)

**Warna (dari pemakaian nyata di `app/` & `components/`):**

| Token | Hex | Pemakaian |
|---|---|---|
| Navy Primary | `#233982` | Logo, heading, tombol utama, state aktif |
| Navy Hover | `#1E3A8A` | Hover tombol navy (via `blue-800`) |
| Yellow Accent | `#FCC200` | CTA, label kategori, highlight |
| Yellow Soft | `#FDCE33` | Gradient aksen, hover |
| Yellow Dark | `#B48A00` | Teks di atas latar kuning terang |
| Ink | `#1B1B1B` | Teks gelap, background toast |
| Slate Secondary | `#4F619B` | Blob background, aksen sekunder |
| Slate Light | `#7281AF` | Aksen sekunder terang |
| Page Background | `#F8FAF9` | Latar halaman |
| White Surface | `#FFFFFF` | Kartu, navbar |
| Border Soft | `#F0F0F0` / `#E1E2E2` | Border kartu, divider |
| Muted | `#C4C4C4` | Placeholder, disabled |
| Text Muted | `#6B7280` | Teks sekunder |
| Success | `#10B981` | Toast sukses |
| Danger | `#EF4444` | Error, aksi hapus |
| Cream | `#FFFEF5` | Highlight lembut (email reset password) |

**Tipografi:**

- `Geist` (sans) + `Geist Mono`, dimuat via `next/font/google`, diekspos sebagai `--font-geist-sans` / `--font-geist-mono`.
- Catatan inkonsistensi: `globals.css` masih men-set `body { font-family: Arial, Helvetica, sans-serif; }`, sehingga font Geist belum tentu terpakai. **Tidak diubah sekarang**, masuk daftar cek nanti.

**Bentuk & shadow:**

- Kartu: `rounded-2xl` s/d `rounded-[2rem]`, shadow lembut.
- Pil: `rounded-full` untuk badge, tombol auth, search.
- Aksen dekoratif: blob blur navy/kuning di background.
- Animasi masuk: `framer-motion` fade + translate Y.

**Yang tidak berubah pada revisi ini:**

- Layout, warna, tipografi, ikon, animasi, radius, shadow.
- Struktur halaman & menu sidebar.
- Alur bisnis (register → OTP → login → dashboard per role).

---

## 3. Ruang Lingkup Revisi

| # | Item | Prioritas | Dampak |
|---|---|---|---|
| R1 | Pindah package manager ke **pnpm** | Tinggi | Tooling, lockfile, script |
| R2 | Pindah database ke **PostgreSQL** | Tinggi | Prisma schema, migration, adapter |
| R3 | Setup koneksi **DBeaver** | Tinggi | Operasional/dev |
| R4 | Migrasi data MySQL → PostgreSQL | Tinggi* | Data existing |
| R5 | Rapikan konfigurasi env & script DB | Sedang | Maintainability |
| R6 | Samakan perilaku query setelah pindah DB | Sedang | Bug case-sensitive search |
| R7 | Bersihkan dependency tak terpakai | Rendah | Bundle & install time |
| R8 | Drizzle (nanti) | Rendah | Future |

\* Bisa dilewati jika data lama dianggap dummy dan cukup di-seed ulang.

---

## 4. Rencana Teknis: PostgreSQL + Prisma

### 4.1 Ringkasan perubahan

| Sebelum | Sesudah |
|---|---|
| `datasource db { provider = "mysql" }` | `provider = "postgresql"` |
| `Article.coverImage String? @db.LongText` | `String?` / `@db.Text` |
| `@prisma/adapter-mariadb` + `mariadb` + `mysql2` | `@prisma/adapter-pg` + `pg` |
| Env `DATABASE_HOST/PORT/USER/PASSWORD/NAME` | Satu `DATABASE_URL` |
| Migrasi MySQL di `prisma/migrations` | Baseline migrasi PostgreSQL baru |
| `.env` Aiven MySQL | `.env` PostgreSQL lokal |

### 4.2 Perubahan `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js" // tetap, verifikasi di docs Prisma 7
}

datasource db {
  provider = "postgresql"
  // url diambil dari prisma.config.ts → DATABASE_URL
}
```

Perubahan model:

```diff
- coverImage  String?       @db.LongText
+ coverImage  String?       @db.Text
```

Sisanya **tidak berubah**: enum, relasi, index, `cuid()`, `DateTime`, `Int` semuanya kompatibel.

### 4.3 Perubahan `lib/prisma.ts`

Ganti adapter MariaDB menjadi adapter PostgreSQL:

```ts
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

> Verifikasi signature `PrismaPg` di dokumentasi Prisma 7 setelah `pnpm install` (beberapa versi menerima `pg.Pool`, beberapa menerima `{ connectionString }`).

### 4.4 Env baru

`.env` (jangan commit):

```env
# PostgreSQL lokal
DATABASE_URL="postgresql://medpel:password_rahasia@localhost:5432/medpel_db?schema=public"

NEXTAUTH_SECRET="..."
NEXTAUTH_URL="http://localhost:3000"

EMAIL_SERVER_HOST="smtp.gmail.com"
EMAIL_SERVER_PORT="587"
EMAIL_SERVER_USER="..."
EMAIL_SERVER_PASSWORD="..."
EMAIL_FROM="Media Pelajar <...>"
```

Buat juga `.env.example` (tanpa nilai rahasia) dan pastikan `.gitignore` tetap mengabaikan `.env*` (saat ini sudah).

**Bersihkan juga:**

- Baris `DATABASE_URL` MySQL lama.
- Variabel `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME` (sudah tidak dipakai setelah `lib/prisma.ts` baru).
- `RESEND_API_KEY` yang formatnya rusak (ada karakter `>` di akhir) dan tidak dipakai kode — hapus. Karena key pernah tersimpan di file, sebaiknya **rotate** key tersebut.

### 4.5 Riwayat migrasi

Migrasi lama (4 file) berisi SQL khas MySQL (`AUTO_INCREMENT`, `LONGTEXT`, `DATETIME(3)`, `ENUM`) dan **tidak bisa** dijalankan di PostgreSQL.

Rencana:

1. Arsipkan folder lama:
   ```bash
   mv prisma/migrations prisma/migrations-mysql
   ```
2. Buat baseline PostgreSQL baru:
   ```bash
   pnpm prisma migrate dev --name init_postgres
   ```
3. `prisma/migrations/migration_lock.toml` akan otomatis berisi `provider = "postgresql"`.
4. Untuk environment produksi nanti: `pnpm prisma migrate deploy`.

Alternatif yang lebih rapi: simpan `prisma/migrations-mysql/` di luar build (atau hapus setelah sukses), karena folder itu hanya referensi sejarah.

### 4.6 Migrasi data (MySQL → PostgreSQL)

**Keputusan yang harus diambil lebih dulu:**

- **Opsi A — Bawa data existing.** Cocok jika data Aiven sudah berisi artikel/user nyata.
- **Opsi B — Seed ulang.** Cocok jika data hanya dummy. Jalankan `pnpm prisma db seed`.

Jika memilih Opsi A, gunakan script satu kali (bukan bagian runtime aplikasi):

```
scripts/migrate-mysql-to-postgres.ts
```

Alur script:

1. Koneksi ke MySQL lama memakai env terpisah, misalnya:
   ```env
   MYSQL_SOURCE_HOST=...
   MYSQL_SOURCE_PORT=28695
   MYSQL_SOURCE_USER=...
   MYSQL_SOURCE_PASSWORD=...
   MYSQL_SOURCE_DATABASE=defaultdb
   MYSQL_SOURCE_SSL=true
   ```
2. Koneksi ke PostgreSQL memakai `DATABASE_URL`.
3. `TRUNCATE` semua tabel target dengan `CASCADE` (hanya di DB kosong/development).
4. Copy data **berurutan mengikuti foreign key**:
   1. `User`
   2. `Category`
   3. `Tag`
   4. `Article`
   5. `ArticleTag`
   6. `Comment`
   7. `Notification`
   8. `Otp`
   9. `KOLWallet`
   10. `Task`
   11. `TaskSubmission`
   12. `PayoutRequest`
   13. `DailyTraffic`
5. Pertahankan `id` (cuid), `createdAt`, `updatedAt`.
6. Konversi boolean MySQL (`0/1`) → `true/false`.
7. Gunakan `INSERT ... ON CONFLICT DO NOTHING` agar idempoten.
8. Bungkus per tabel dalam transaksi; log jumlah baris sumber vs target.
9. Setelah selesai: bandingkan `COUNT(*)` tiap tabel, lalu uji login & dashboard.

**Detail penting PostgreSQL:**

- Prisma membuat tabel dengan nama **CamelCase ber-quote**: `"User"`, `"Article"`, `"ArticleTag"`, dst. Raw SQL wajib memakai tanda kutip.
- Enum PostgreSQL dibuat sebagai tipe native (`"Role"`, `"ArticleStatus"`, dst). Insert parameterized aman karena tipe di-infer dari kolom.
- `DailyTraffic.date` unik — pastikan tidak ada duplikat saat copy.
- Waktu: pertahankan objek `Date` dari driver MySQL; Prisma memetakan ke `timestamp(3)`. Verifikasi beberapa timestamp setelah migrasi.

### 4.7 Perubahan perilaku query yang wajib diantisipasi

MySQL secara default **case-insensitive**; PostgreSQL **case-sensitive**. Query `contains` berikut akan berubah perilakunya:

| File | Query |
|---|---|
| `app/api/admin/users/route.ts` | `name.contains`, `email.contains` |
| `app/api/admin/articles/route.ts` | pencarian judul/penulis |
| `app/api/admin/comments/route.ts` | pencarian komentar |
| `app/api/jurnalis/articles/route.ts` | `title.contains` |

Solusi: tambahkan `mode: "insensitive"` pada setiap filter `contains`, contoh:

```ts
where.title = {
  contains: search.trim(),
  mode: "insensitive",
};
```

Ini **hanya berlaku di PostgreSQL** dan memang tujuannya.

### 4.8 Dependency yang berubah

```diff
- "@prisma/adapter-mariadb"
- "mariadb"
- "mysql2"          // tetap sementara untuk script migrasi data
+ "@prisma/adapter-pg"
  "pg"              // sudah ada
```

Setelah data berhasil dipindah, `mysql2` + `mariadb` bisa dihapus.

---

## 5. Rencana Teknis: pnpm

### 5.1 Langkah

1. Hapus lockfile npm:
   ```bash
   rm package-lock.json
   ```
2. Tambahkan field `packageManager` di `package.json`:
   ```json
   {
     "packageManager": "pnpm@12.8.1"
   }
   ```
3. Install:
   ```bash
   pnpm install
   ```
4. Generate Prisma Client:
   ```bash
   pnpm prisma generate
   ```
5. Jalankan:
   ```bash
   pnpm dev
   ```

### 5.2 Script yang disarankan di `package.json`

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "postinstall": "prisma generate",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:seed": "prisma db seed",
    "db:studio": "prisma studio",
    "db:reset": "prisma migrate reset"
  }
}
```

### 5.3 Catatan pnpm

- pnpm 10+ memblokir build script dependency secara default. Jika Prisma/engine memerlukan postinstall, jalankan:
  ```bash
  pnpm approve-builds
  ```
  atau daftarkan di `pnpm-workspace.yaml`:
  ```yaml
  onlyBuiltDependencies:
    - "@prisma/client"
    - "@prisma/engines"
    - "prisma"
    - "bcrypt"
    - "esbuild"
  ```
  (Sesuaikan dengan paket yang benar-benar meminta izin saat install.)
- `postinstall` milik root package tetap dijalankan, jadi `prisma generate` otomatis.
- Jangan mencampur npm & pnpm. Setelah pindah, semua dokumentasi/CI memakai pnpm.

---

## 6. Rencana Teknis: DBeaver

### 6.1 Siapkan database & user PostgreSQL

PostgreSQL 18.6 sudah aktif di mesin ini. Buat database khusus:

```bash
sudo -u postgres psql
```

```sql
CREATE USER medpel WITH PASSWORD 'password_rahasia';
CREATE DATABASE medpel_db OWNER medpel;
\c medpel_db
GRANT ALL ON SCHEMA public TO medpel;
\q
```

### 6.2 Koneksi DBeaver

1. **Database → New Database Connection → PostgreSQL**.
2. Isi:
   - Host: `localhost`
   - Port: `5432`
   - Database: `medpel_db`
   - Username: `medpel`
   - Password: `password_rahasia`
3. Tab **SSL**: matikan (koneksi lokal).
4. **Test Connection** → Download driver bila diminta → **Finish**.
5. Setelah migrasi, refresh schema `public` untuk melihat tabel:
   `User`, `Article`, `Category`, `Tag`, `ArticleTag`, `Comment`, `Notification`, `Otp`, `DailyTraffic`, `KOLWallet`, `Task`, `TaskSubmission`, `PayoutRequest`.

### 6.3 Query verifikasi di DBeaver

```sql
SELECT 'User' AS tabel, COUNT(*) FROM "User"
UNION ALL SELECT 'Article', COUNT(*) FROM "Article"
UNION ALL SELECT 'Category', COUNT(*) FROM "Category"
UNION ALL SELECT 'Tag', COUNT(*) FROM "Tag"
UNION ALL SELECT 'Comment', COUNT(*) FROM "Comment"
UNION ALL SELECT 'Task', COUNT(*) FROM "Task"
UNION ALL SELECT 'TaskSubmission', COUNT(*) FROM "TaskSubmission"
UNION ALL SELECT 'PayoutRequest', COUNT(*) FROM "PayoutRequest";
```

Cek migrasi Prisma:

```bash
pnpm prisma migrate status
```

---

## 7. Arsitektur Target

```
┌─────────────────────────────────────────────────────────────┐
│                      Browser (React 19)                     │
│  App Router pages (client components) + framer-motion       │
└──────────────────────────┬──────────────────────────────────┘
                           │ fetch()
┌──────────────────────────▼──────────────────────────────────┐
│                    Next.js 16 (App Router)                  │
│  app/api/**/route.ts  ──  proxy.ts (role guard via cookie)  │
└──────────────────────────┬──────────────────────────────────┘
                           │ Prisma Client + PrismaPg adapter
┌──────────────────────────▼──────────────────────────────────┐
│                  PostgreSQL 18 (medpel_db)                  │
│  User · Article · Category · Tag · ArticleTag · Comment     │
│  Notification · Otp · DailyTraffic · KOLWallet · Task       │
│  TaskSubmission · PayoutRequest                             │
└──────────────────────────▲──────────────────────────────────┘
                           │
                    ┌──────┴──────┐
                    │   DBeaver   │  inspeksi & query manual
                    └─────────────┘
```

---

## 8. Checklist Eksekusi

### Tahap 0 — Persiapan

- [ ] Konfirmasi: data MySQL lama dibawa atau cukup seed ulang?
- [ ] Konfirmasi nama database/user/password PostgreSQL lokal.
- [ ] Backup data MySQL lama (jika dibawa).

### Tahap 1 — pnpm

- [ ] Hapus `package-lock.json`.
- [ ] Tambahkan `packageManager` di `package.json`.
- [ ] `pnpm install`.
- [ ] `pnpm prisma generate` berhasil.
- [ ] Baca dokumentasi Next 16 di `node_modules/next/dist/docs/`.

### Tahap 2 — PostgreSQL + Prisma

- [ ] Buat database & user PostgreSQL.
- [ ] Ubah `schema.prisma` ke `postgresql`, sesuaikan `coverImage`.
- [ ] Ubah `lib/prisma.ts` ke `PrismaPg` + `DATABASE_URL`.
- [ ] Perbarui `.env` dan buat `.env.example`.
- [ ] Arsipkan migrasi MySQL.
- [ ] `pnpm prisma migrate dev --name init_postgres`.
- [ ] Cek tabel di DBeaver.

### Tahap 3 — Data

- [ ] (Opsi A) Jalankan script migrasi data.
- [ ] (Opsi B) `pnpm prisma db seed`.
- [ ] Bandingkan jumlah baris tiap tabel.
- [ ] Verifikasi timestamp & relasi.

### Tahap 4 — Penyesuaian kode

- [ ] Tambahkan `mode: "insensitive"` pada 4 file API yang memakai `contains`.
- [ ] Hapus dependency MariaDB setelah migrasi sukses.
- [ ] Update README (perintah pnpm + PostgreSQL + DBeaver).
- [ ] `pnpm lint` dan `pnpm build`.

### Tahap 5 — Smoke test

- [ ] Homepage menampilkan artikel & kategori.
- [ ] Register → OTP → login.
- [ ] Login `ADMIN` → semua menu admin.
- [ ] Login `JURNALIS` → tulis artikel, draft, submit review.
- [ ] Login `KOL` → ambil task, upload bukti, dompet.
- [ ] Moderasi artikel & komentar.
- [ ] Pencairan KOL.
- [ ] Logout & proteksi route via `proxy.ts`.

---

## 9. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Migrasi SQL lama tidak kompatibel | `migrate` gagal | Arsipkan migrasi MySQL, buat baseline baru |
| Data Aiven tidak bisa diakses | Data hilang | Backup dulu; fallback seed ulang |
| Case-sensitive search | Pencarian tidak menemukan hasil | Tambah `mode: "insensitive"` |
| Base64 cover image besar | Migrasi lambat / memori | Batasi 2 MB (sudah ada), copy per batch |
| Cookie auth bisa dipalsukan | Keamanan | Backlog hardening; jangan ubah di revisi ini |
| pnpm memblokir build script | Prisma generate gagal | `pnpm approve-builds` / `onlyBuiltDependencies` |
| Next 16 breaking changes | Error build | Baca `node_modules/next/dist/docs/` sebelum coding |
| Timezone DateTime | Tanggal bergeser | Verifikasi sampel timestamp setelah migrasi |
| `.env` lama tercampur | Koneksi salah | Bersihkan & gunakan satu `DATABASE_URL` |

---

## 10. Keputusan yang Perlu Dikonfirmasi

1. **Data existing**: pindahkan semua data dari Aiven MySQL, atau cukup seed ulang?
2. **PostgreSQL**: lokal (`localhost:5432`) saja, atau perlu juga disiapkan untuk production (Neon/Supabase/Railway)?
3. **DBeaver**: di mesin yang sama dengan PostgreSQL, atau dari komputer lain (perlu buka `listen_addresses` / `pg_hba.conf`)?
4. **Nama database**: usulan `medpel_db`, user `medpel` — setuju?
5. **Scope tambahan**: apakah sekalian perbaiki auth cookie, halaman kategori/tag/kontak yang belum ada, atau detail artikel? (Saat ini dianggap **di luar scope**.)

---

## 11. Backlog (Setelah Revisi Inti)

- [ ] Hardening auth: session/JWT tertandatangan, `httpOnly`, validasi di `proxy.ts` dan API.
- [ ] Hapus `next-auth` + `@auth/prisma-adapter` jika dipastikan tidak dipakai, atau migrasikan seluruh auth ke NextAuth.
- [ ] Bersihkan dependency tak terpakai: `@radix-ui/themes`, `@base-ui/react`, `sonner`, `class-variance-authority`, `clsx`, `tailwind-merge`, `resend`, `ogl`.
- [ ] Satukan toast: pilih `react-hot-toast` **atau** `sonner`.
- [ ] Pindahkan cover image dari base64 ke object storage / `public/uploads`.
- [ ] Tambah halaman `/kategori`, `/kategori/[slug]`, `/tags`, `/kontak`, dan detail artikel.
- [ ] Tambah `publishedAt` di `Article`, `updatedAt` di `Task`, dukungan reply di `Comment`.
- [ ] Tambah rate limit untuk OTP, login, dan komentar.
- [ ] Tambah `@@index([createdAt])` pada `Article` untuk listing.
- [ ] (Nanti) Evaluasi **Drizzle ORM**: setelah skema PostgreSQL stabil, generate skema Drizzle dari database (`drizzle-kit pull`), lalu migrasikan query secara bertahap. Prisma tetap source of truth sampai proses itu disetujui.

---

## 12. Ringkasan Satu Halaman

| Aspek | Sekarang | Setelah Revisi |
|---|---|---|
| Package manager | npm (`package-lock.json`) | **pnpm** (`pnpm-lock.yaml`) |
| Database | MySQL/MariaDB (Aiven) | **PostgreSQL lokal** |
| Prisma provider | `mysql` | **`postgresql`** |
| Prisma adapter | `@prisma/adapter-mariadb` | **`@prisma/adapter-pg`** |
| Env DB | 5 variabel `DATABASE_*` | **1 `DATABASE_URL`** |
| Migrasi | 4 migrasi MySQL | **baseline PostgreSQL baru** |
| Koneksi GUI | — | **DBeaver → localhost:5432** |
| UI & warna | Navy `#233982` + kuning `#FCC200` | **tetap sama** |
| Fitur & route | 4 role, 26 halaman | **tetap sama** |
| ORM | Prisma | **Prisma** (Drizzle nanti) |
