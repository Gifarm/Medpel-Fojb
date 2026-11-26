# Media Pelajar — FOJB

Website media pelajar (berita, artikel, KOL/task, dashboard jurnalis) berbasis
Next.js 16 App Router + Prisma 7 + PostgreSQL.

- Design & catatan revisi: [`DESIGN.md`](./DESIGN.md)
- Panduan Next.js versi ini: `node_modules/next/dist/docs/`

## Stack

| Bagian    | Teknologi                          |
| --------- | ---------------------------------- |
| Framework | Next.js 16.2.4 (Turbopack)         |
| UI        | React 19, Tailwind CSS 4           |
| Database  | PostgreSQL (driver adapter `pg`)   |
| ORM       | Prisma 7.10.1                      |
| Package   | pnpm 12                            |

## Prasyarat

- Node.js 24+
- pnpm (`npm i -g pnpm`)
- PostgreSQL 18 berjalan di `localhost:5432`
- Database `medpel_db` sudah dibuat

## Setup

```bash
pnpm install
cp .env.example .env      # lalu isi DATABASE_URL yang asli
pnpm db:migrate           # prisma migrate dev
pnpm db:seed              # isi data dummy
pnpm dev
```

Buka <http://localhost:3000>.

### Environment

Variabel wajib ada di `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/medpel_db?schema=public"
NEXTAUTH_SECRET="..."
NEXTAUTH_URL="http://localhost:3000"
EMAIL_SERVER_HOST=...
EMAIL_SERVER_PORT=...
EMAIL_SERVER_USER=...
EMAIL_SERVER_PASSWORD=...
EMAIL_FROM=...
```

`.env` tidak ikut di-commit (lihat `.gitignore`). Template tersedia di `.env.example`.

### Script database

| Perintah            | Fungsi                                 |
| ------------------- | -------------------------------------- |
| `pnpm db:generate`  | Generate Prisma Client                 |
| `pnpm db:migrate`   | Buat/terapkan migrasi (dev)            |
| `pnpm db:deploy`    | Terapkan migrasi (production/CI)       |
| `pnpm db:seed`      | Isi data dummy                         |
| `pnpm db:studio`    | Buka Prisma Studio                     |
| `pnpm db:reset`     | Drop, migrasi ulang, lalu seed         |

Seed bersifat idempoten (pakai `upsert` + ID tetap), jadi aman dijalankan berulang.

### Akun dummy hasil seed

Semua password: `password123`

| Role     | Email                     |
| -------- | ------------------------- |
| Admin    | `admin@mediapelajar.id`   |
| Jurnalis | `budi@mediapelajar.id`    |
| Jurnalis | `siska@mediapelajar.id`   |
| Jurnalis | `dewi@mediapelajar.id`    |
| KOL      | `fauzi@kol.id`            |
| KOL      | `maya@kol.id`             |
| Member   | `rina@mail.com`           |
| Member   | `dimas@mail.com`          |

Kode OTP dummy untuk akun yang belum terverifikasi: `1234`.

## Catatan pnpm + Turbopack

Project ini berada di drive NTFS, dan Turbopack tidak bisa me-resolve symlink
`node_modules` gaya pnpm. Karena itu linker diset **hoisted**:

- `.npmrc` → `node-linker=hoisted`
- `pnpm-workspace.yaml` → `nodeLinker: hoisted` + `allowBuilds`

Jangan kembalikan ke linker `isolated` selama project masih di drive NTFS.
Jika `node_modules` lama masih bersymlink, hapus dulu lalu `pnpm install` ulang.

## DBeaver

1. **New Database Connection** → PostgreSQL.
2. Host `localhost`, Port `5432`, Database `medpel_db`.
3. Isi username & password PostgreSQL lokal.
4. Test Connection → Finish.

Nama tabel dan kolom memakai CamelCase, jadi perlu di-quote saat query manual:

```sql
SELECT * FROM "User";
SELECT * FROM "Article" WHERE status = 'PUBLISHED';
```

## Migrasi dari MySQL

Migrasi lama (MySQL/MariaDB, Aiven) disimpan di `prisma/migrations-mysql/` hanya
sebagai referensi; yang dipakai Prisma sekarang adalah `prisma/migrations/`
(PostgreSQL).
