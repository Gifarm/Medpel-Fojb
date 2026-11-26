/* eslint-disable @typescript-eslint/no-explicit-any */
import "dotenv/config";
import { prisma } from "../lib/prisma";
import bcrypt from "bcryptjs";

/**
 * Seed idempoten untuk Media Pelajar.
 *
 * Semua record memakai ID tetap dan di-upsert, jadi aman dijalankan berulang
 * tanpa membuat data ganda. Password default semua akun: "password123".
 */

const DEFAULT_PASSWORD = "password123";

// ==========================================
// Helper ID tetap
// ==========================================
const USER = {
  admin: "usr_admin",
  budi: "usr_jurnalis_budi",
  siska: "usr_jurnalis_siska",
  dewi: "usr_jurnalis_dewi",
  fauzi: "usr_kol_fauzi",
  maya: "usr_kol_maya",
  rina: "usr_member_rina",
  dimas: "usr_member_dimas",
} as const;

const CATEGORY = {
  pendidikan: "cat_pendidikan",
  teknologi: "cat_teknologi",
  kegiatan: "cat_kegiatan_sekolah",
  prestasi: "cat_prestasi",
} as const;

const TAG = {
  osn: "tag_osn",
  beasiswa: "tag_beasiswa",
  lomba: "tag_lomba",
  coding: "tag_coding",
} as const;

const ARTICLE = {
  ai: "art_dampak_ai",
  osn: "art_tips_osn",
  festival: "art_festival_seni",
  pemanasan: "art_pemanasan_global",
  film: "art_review_film",
  beasiswa: "art_panduan_beasiswa",
  robotik: "art_kompetisi_robotik",
} as const;

function daysAgo(days: number, hour = 9): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

function dayStart(daysAgoCount: number): Date {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - daysAgoCount);
  return date;
}

async function main() {
  console.log("🌱 Mulai mengisi data dummy Media Pelajar...");

  const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  // ==========================================
  // 1. USER
  // ==========================================
  console.log("\n👥 1. Membuat data user...");

  const users = [
    {
      id: USER.admin,
      name: "Administrator",
      email: "admin@mediapelajar.id",
      role: "ADMIN",
      isVerified: true,
    },
    {
      id: USER.budi,
      name: "Budi Santoso",
      email: "budi@mediapelajar.id",
      role: "JURNALIS",
      isVerified: true,
    },
    {
      id: USER.siska,
      name: "Siska Putri",
      email: "siska@mediapelajar.id",
      role: "JURNALIS",
      isVerified: true,
    },
    {
      id: USER.dewi,
      name: "Dewi Lestari",
      email: "dewi@mediapelajar.id",
      role: "JURNALIS",
      isVerified: false,
    },
    {
      id: USER.fauzi,
      name: "Dr. Ahmad Fauzi",
      email: "fauzi@mediapelajar.id",
      role: "KOL",
      isVerified: true,
      instagramUsername: "@ahmadfauzi",
      tiktokUsername: "@ahmadfauzi",
    },
    {
      id: USER.maya,
      name: "Maya Anggraini",
      email: "maya@mediapelajar.id",
      role: "KOL",
      isVerified: true,
      instagramUsername: "@mayanggraini",
      tiktokUsername: "@mayanggraini",
    },
    {
      id: USER.rina,
      name: "Rina Kartika",
      email: "rina@mediapelajar.id",
      role: "MEMBER",
      isVerified: true,
    },
    {
      id: USER.dimas,
      name: "Dimas Prasetyo",
      email: "dimas@mediapelajar.id",
      role: "MEMBER",
      isVerified: true,
    },
  ] as const;

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        password: hashedPassword,
        role: user.role as any,
        isVerified: user.isVerified,
        isSuspended: false,
        instagramUsername: (user as any).instagramUsername ?? null,
        tiktokUsername: (user as any).tiktokUsername ?? null,
      },
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        password: hashedPassword,
        role: user.role as any,
        isVerified: user.isVerified,
        isSuspended: false,
        instagramUsername: (user as any).instagramUsername ?? null,
        tiktokUsername: (user as any).tiktokUsername ?? null,
      },
    });
  }
  console.log(`✅ ${users.length} user siap.`);

  // ==========================================
  // 2. KATEGORI & TAG
  // ==========================================
  console.log("\n📂 2. Membuat data Kategori & Tag...");

  const categories = [
    {
      id: CATEGORY.pendidikan,
      name: "Pendidikan",
      slug: "pendidikan",
      description: "Berita seputar dunia pendidikan pelajar",
    },
    {
      id: CATEGORY.teknologi,
      name: "Teknologi",
      slug: "teknologi",
      description: "Inovasi dan teknologi untuk pelajar",
    },
    {
      id: CATEGORY.kegiatan,
      name: "Kegiatan Sekolah",
      slug: "kegiatan-sekolah",
      description: "Event dan aktivitas di sekolah",
    },
    {
      id: CATEGORY.prestasi,
      name: "Prestasi",
      slug: "prestasi",
      description: "Pencapaian dan lomba pelajar",
    },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
      },
      create: category,
    });
  }

  const tags = [
    { id: TAG.osn, name: "OSN", slug: "osn" },
    { id: TAG.beasiswa, name: "Beasiswa", slug: "beasiswa" },
    { id: TAG.lomba, name: "Lomba", slug: "lomba" },
    { id: TAG.coding, name: "Coding", slug: "coding" },
  ];

  for (const tag of tags) {
    await prisma.tag.upsert({
      where: { slug: tag.slug },
      update: { name: tag.name },
      create: tag,
    });
  }
  console.log("✅ Data kategori dan tag siap.");

  // ==========================================
  // 3. ARTIKEL + TAG
  // ==========================================
  console.log("\n📝 3. Membuat data Artikel dummy...");

  const articles = [
    {
      id: ARTICLE.ai,
      slug: "dampak-ai-dalam-pendidikan-modern",
      title: "Dampak AI dalam Pendidikan Modern di Indonesia",
      excerpt:
        "Kecerdasan buatan mulai merambah dunia pendidikan. Apakah ini ancaman atau peluang bagi pelajar?",
      content:
        "<p>Kecerdasan buatan (AI) kini menjadi bagian dari kehidupan sehari-hari, termasuk dunia pendidikan. Mulai dari asisten belajar, pemeriksa tugas otomatis, hingga platform pembelajaran adaptif.</p><p>Bagi pelajar, AI bisa menjadi alat bantu yang powerful jika digunakan dengan bijak. Namun, ketergantungan berlebihan tanpa memahami konsep dasar justru berisiko.</p><p>Kunci utamanya ada pada literasi digital: tahu kapan memakai AI, kapan harus berpikir mandiri, dan bagaimana memverifikasi informasi.</p>",
      status: "PUBLISHED",
      views: 1250,
      categoryId: CATEGORY.pendidikan,
      authorId: USER.budi,
      coverImage: "/kegiatan1.jpeg",
      tagSlugs: ["coding"],
    },
    {
      id: ARTICLE.osn,
      slug: "tips-sukses-menghadapi-osn",
      title: "Tips Sukses Menghadapi Olimpiade Sains Nasional",
      excerpt:
        "Persiapan matang adalah kunci. Berikut panduan lengkap dari para juara OSN.",
      content:
        "<p>Olimpiade Sains Nasional (OSN) bukan sekadar lomba, tetapi ajang mengasah kemampuan berpikir kritis. Ada tiga hal yang paling berpengaruh: pemahaman konsep, latihan soal, dan manajemen waktu.</p><p>Mulailah dari silabus resmi, lalu kerjakan soal-soal tahun sebelumnya. Jangan lupa istirahat cukup agar fokus tetap terjaga.</p>",
      status: "PUBLISHED",
      views: 3800,
      categoryId: CATEGORY.prestasi,
      authorId: USER.budi,
      coverImage: "/kegiatan.JPG",
      tagSlugs: ["osn", "lomba"],
    },
    {
      id: ARTICLE.festival,
      slug: "eksplorasi-budaya-festival-seni-pelajar",
      title: "Eksplorasi Budaya: Festival Seni Pelajar Jawa Barat",
      excerpt:
        "Festival seni tahunan kembali digelar dengan antusiasme tinggi dari berbagai sekolah.",
      content:
        "<p>Festival Seni Pelajar Jawa Barat menampilkan beragam pertunjukan, mulai dari tari tradisional, musik, hingga pameran karya visual.</p><p>Acara ini menjadi ruang ekspresi bagi pelajar untuk menunjukkan bakat dan melestarikan budaya lokal.</p>",
      status: "PENDING_REVIEW",
      views: 0,
      categoryId: CATEGORY.kegiatan,
      authorId: USER.siska,
      coverImage: "/kegiatan1.jpeg",
      tagSlugs: ["lomba"],
    },
    {
      id: ARTICLE.pemanasan,
      slug: "pemanasan-global-fakta-vs-mitos",
      title: "Pemanasan Global: Fakta vs Mitos di Kalangan Pelajar",
      excerpt:
        "Banyak informasi menyesatkan tentang perubahan iklim. Mari bedah fakta ilmiahnya.",
      content:
        "<p>Informasi tentang pemanasan global sering bercampur antara fakta dan mitos. Salah satu mitos yang beredar adalah bahwa perubahan iklim hanya terjadi di negara maju.</p><p>Padahal, dampaknya terasa di seluruh dunia, termasuk Indonesia. Pelajar bisa berperan dengan mengurangi sampah plastik dan menghemat energi.</p>",
      status: "PENDING_REVIEW",
      views: 0,
      categoryId: CATEGORY.teknologi,
      authorId: USER.siska,
      coverImage: "/kegiatan.JPG",
      tagSlugs: ["beasiswa"],
    },
    {
      id: ARTICLE.film,
      slug: "review-film-perjuangan-pelajar",
      title: "Review Film: Perjuangan Pelajar di Daerah Terpencil",
      excerpt:
        "Film ini mengangkat kisah nyata yang menginspirasi tentang semangat belajar.",
      content:
        "<p>Film ini menceritakan perjuangan pelajar di daerah terpencil untuk tetap mendapatkan pendidikan layak.</p><p>Penggambaran latar dan akting para pemain membuat cerita terasa dekat dan menyentuh.</p>",
      status: "DRAFT",
      views: 0,
      categoryId: CATEGORY.pendidikan,
      authorId: USER.budi,
      coverImage: "/kegiatan1.jpeg",
      tagSlugs: ["osn"],
    },
    {
      id: ARTICLE.beasiswa,
      slug: "panduan-lengkap-beasiswa-unggulan-2026",
      title: "Panduan Lengkap Beasiswa Unggulan 2026",
      excerpt:
        "Persyaratan, jadwal, dan tips lolos seleksi beasiswa unggulan tahun ini.",
      content:
        "<p>Beasiswa unggulan 2026 membuka pendaftaran untuk pelajar berprestasi. Siapkan dokumen seperti rapor, sertifikat prestasi, dan esai motivasi.</p><p>Tips penting: tulis esai yang jujur, spesifik, dan menunjukkan dampak yang ingin kamu buat.</p>",
      status: "PUBLISHED",
      views: 2140,
      categoryId: CATEGORY.pendidikan,
      authorId: USER.siska,
      coverImage: "/kegiatan.JPG",
      tagSlugs: ["beasiswa"],
    },
    {
      id: ARTICLE.robotik,
      slug: "kompetisi-robotik-pelajar-tingkat-nasional",
      title: "Kompetisi Robotik Pelajar Tingkat Nasional",
      excerpt:
        "Tim-tim terbaik dari berbagai daerah bersiap unjuk kemampuan di ajang robotik nasional.",
      content:
        "<p>Kompetisi robotik pelajar tingkat nasional tahun ini diikuti oleh ratusan tim. Kategori yang dilombakan meliputi line follower, sumo robot, dan inovasi IoT.</p><p>Selain kompetisi, peserta juga mendapat workshop dari praktisi industri teknologi.</p>",
      status: "PUBLISHED",
      views: 980,
      categoryId: CATEGORY.teknologi,
      authorId: USER.budi,
      coverImage: "/kegiatan1.jpeg",
      tagSlugs: ["lomba", "coding"],
    },
  ];

  for (const article of articles) {
    const data = {
      title: article.title,
      slug: article.slug,
      excerpt: article.excerpt,
      content: article.content,
      coverImage: article.coverImage,
      status: article.status as any,
      views: article.views,
      authorId: article.authorId,
      categoryId: article.categoryId,
      articleTags: {
        deleteMany: {},
        create: article.tagSlugs.map((slug) => ({
          tag: { connect: { slug } },
        })),
      },
    };

    await prisma.article.upsert({
      where: { slug: article.slug },
      update: data,
      create: { id: article.id, ...data },
    });
  }
  console.log(`✅ ${articles.length} artikel siap beserta tag.`);

  // ==========================================
  // 4. KOMENTAR
  // ==========================================
  console.log("\n💬 4. Membuat data Komentar dummy...");

  const comments = [
    {
      id: "cmt_001",
      content:
        "Artikelnya sangat inspiratif! Saya jadi termotivasi untuk mengikuti lomba OSN tahun ini. Terima kasih kak!",
      status: "APPROVED",
      userId: USER.rina,
      articleId: ARTICLE.osn,
      createdAt: daysAgo(5, 10),
    },
    {
      id: "cmt_002",
      content:
        "Konten tidak berkualitas, penulisnya pasti tidak riset dulu. Sampah!",
      status: "REJECTED",
      userId: USER.dimas,
      articleId: ARTICLE.pemanasan,
      createdAt: daysAgo(4, 13),
    },
    {
      id: "cmt_003",
      content:
        "Terima kasih atas masukannya, akan saya pertimbangkan untuk artikel selanjutnya.",
      status: "APPROVED",
      userId: USER.budi,
      articleId: ARTICLE.ai,
      createdAt: daysAgo(3, 9),
    },
    {
      id: "cmt_004",
      content:
        "Kunjungi website kami untuk mendapatkan hadiah jutaan rupiah!!! Klik di sini -> [link]",
      status: "HIDDEN",
      userId: USER.rina,
      articleId: ARTICLE.osn,
      createdAt: daysAgo(3, 15),
    },
    {
      id: "cmt_005",
      content:
        "Min, kapan artikel tentang festival seni akan dipublikasikan? Sudah submit dari kemarin.",
      status: "PENDING",
      userId: USER.dimas,
      articleId: ARTICLE.ai,
      createdAt: daysAgo(2, 11),
    },
    {
      id: "cmt_006",
      content:
        "Penjelasannya sangat mudah dipahami, terutama bagian dampak AI untuk pelajar SMP.",
      status: "PENDING",
      userId: USER.rina,
      articleId: ARTICLE.ai,
      createdAt: daysAgo(1, 16),
    },
  ];

  for (const comment of comments) {
    await prisma.comment.upsert({
      where: { id: comment.id },
      update: {
        content: comment.content,
        status: comment.status as any,
        userId: comment.userId,
        articleId: comment.articleId,
      },
      create: {
        id: comment.id,
        content: comment.content,
        status: comment.status as any,
        userId: comment.userId,
        articleId: comment.articleId,
        createdAt: comment.createdAt,
      },
    });
  }
  console.log(`✅ ${comments.length} komentar siap.`);

  // ==========================================
  // 5. OTP UNTUK USER BELUM VERIFIKASI
  // ==========================================
  console.log("\n🔑 5. Membuat data OTP dummy...");

  const unverifiedUsers = await prisma.user.findMany({
    where: { isVerified: false },
  });

  for (const user of unverifiedUsers) {
    await prisma.otp.upsert({
      where: { id: `otp_${user.id}` },
      update: {
        email: user.email,
        code: "1234",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
      create: {
        id: `otp_${user.id}`,
        email: user.email,
        code: "1234",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        userId: user.id,
      },
    });
  }
  console.log(
    `✅ ${unverifiedUsers.length} OTP dummy dibuat (kode: 1234, berlaku 1 jam).`,
  );

  // ==========================================
  // 6. DOMPET KOL
  // ==========================================
  console.log("\n💰 6. Membuat data dompet KOL...");

  await prisma.kOLWallet.upsert({
    where: { userId: USER.fauzi },
    update: {
      accountName: "Ahmad Fauzi",
      phoneNumber: "081234567890",
      balance: 150000,
    },
    create: {
      id: "wallet_fauzi",
      userId: USER.fauzi,
      accountName: "Ahmad Fauzi",
      phoneNumber: "081234567890",
      balance: 150000,
    },
  });

  await prisma.kOLWallet.upsert({
    where: { userId: USER.maya },
    update: {
      accountName: "Maya Anggraini",
      phoneNumber: "089876543210",
      balance: 150000,
    },
    create: {
      id: "wallet_maya",
      userId: USER.maya,
      accountName: "Maya Anggraini",
      phoneNumber: "089876543210",
      balance: 150000,
    },
  });
  console.log("✅ Dompet 2 KOL siap.");

  // ==========================================
  // 7. TASK KOL
  // ==========================================
  console.log("\n🎯 7. Membuat data Task KOL...");

  const tasks = [
    {
      id: "task_001",
      title: "Review Produk Belajar Online",
      description:
        "Buat ulasan jujur tentang platform belajar online, unggah di Instagram atau TikTok.",
      reward: 150000,
      quota: 50,
      claimed: 12,
      status: "ACTIVE",
    },
    {
      id: "task_002",
      title: "Buat Video Tips Belajar",
      description:
        "Buat video pendek berisi tips belajar efektif untuk pelajar SMA.",
      reward: 250000,
      quota: 20,
      claimed: 8,
      status: "ACTIVE",
    },
    {
      id: "task_003",
      title: "Tulis Ulasan Buku Pelajaran",
      description:
        "Tulis ulasan singkat buku pelajaran favoritmu di blog atau media sosial.",
      reward: 100000,
      quota: 100,
      claimed: 45,
      status: "ACTIVE",
    },
    {
      id: "task_004",
      title: "Kampanye Media Sosial Sekolah",
      description:
        "Bantu kampanye kegiatan sekolah melalui konten media sosial yang kreatif.",
      reward: 200000,
      quota: 10,
      claimed: 10,
      status: "COMPLETED",
    },
    {
      id: "task_005",
      title: "Webinar Pendidikan",
      description:
        "Promosikan webinar pendidikan dan ajak teman-teman pelajar untuk ikut.",
      reward: 300000,
      quota: 30,
      claimed: 5,
      status: "ACTIVE",
    },
    {
      id: "task_006",
      title: "Konten Motivasi Pelajar",
      description:
        "Buat konten motivasi untuk pelajar yang sedang mempersiapkan ujian.",
      reward: 175000,
      quota: 25,
      claimed: 0,
      status: "CANCELLED",
    },
  ];

  for (const task of tasks) {
    await prisma.task.upsert({
      where: { id: task.id },
      update: {
        title: task.title,
        description: task.description,
        reward: task.reward,
        quota: task.quota,
        claimed: task.claimed,
        status: task.status as any,
      },
      create: {
        ...task,
        status: task.status as any,
        createdAt: daysAgo(10, 8),
      },
    });
  }
  console.log(`✅ ${tasks.length} task siap.`);

  // ==========================================
  // 8. SUBMISSION KOL
  // ==========================================
  console.log("\n📤 8. Membuat data Submission KOL...");

  const submissions = [
    {
      id: "sub_001",
      taskId: "task_001",
      kolId: USER.fauzi,
      proofLink: "https://instagram.com/p/contoh-review-produk",
      status: "APPROVED",
      feedback: "Konten bagus dan sesuai brief. Terima kasih!",
      createdAt: daysAgo(6, 10),
    },
    {
      id: "sub_002",
      taskId: "task_002",
      kolId: USER.fauzi,
      proofLink: "https://tiktok.com/@ahmadfauzi/video/contoh",
      status: "PENDING",
      feedback: null,
      createdAt: daysAgo(2, 14),
    },
    {
      id: "sub_003",
      taskId: "task_005",
      kolId: USER.fauzi,
      proofLink: "",
      status: "CLAIMED",
      feedback: null,
      createdAt: daysAgo(1, 9),
    },
    {
      id: "sub_004",
      taskId: "task_003",
      kolId: USER.fauzi,
      proofLink: "https://blog.contoh.com/ulasan-buku",
      status: "REJECTED",
      feedback: "Link bukti tidak bisa diakses. Mohon unggah ulang.",
      createdAt: daysAgo(7, 11),
    },
    {
      id: "sub_005",
      taskId: "task_003",
      kolId: USER.maya,
      proofLink: "https://instagram.com/p/contoh-ulasan-buku",
      status: "APPROVED",
      feedback: "Ulasan menarik dan mudah dipahami.",
      createdAt: daysAgo(5, 13),
    },
    {
      id: "sub_006",
      taskId: "task_002",
      kolId: USER.maya,
      proofLink: "https://tiktok.com/@mayanggraini/video/contoh",
      status: "APPROVED",
      feedback: "Video rapi dan informatif.",
      createdAt: daysAgo(4, 15),
    },
    {
      id: "sub_007",
      taskId: "task_001",
      kolId: USER.maya,
      proofLink: "https://instagram.com/p/contoh-review",
      status: "PENDING",
      feedback: null,
      createdAt: daysAgo(1, 12),
    },
  ];

  for (const submission of submissions) {
    await prisma.taskSubmission.upsert({
      where: { id: submission.id },
      update: {
        taskId: submission.taskId,
        kolId: submission.kolId,
        proofLink: submission.proofLink,
        status: submission.status as any,
        feedback: submission.feedback,
      },
      create: {
        id: submission.id,
        taskId: submission.taskId,
        kolId: submission.kolId,
        proofLink: submission.proofLink,
        status: submission.status as any,
        feedback: submission.feedback,
        createdAt: submission.createdAt,
      },
    });
  }
  console.log(`✅ ${submissions.length} submission siap.`);

  // ==========================================
  // 9. PENCAIRAN KOL
  // ==========================================
  console.log("\n🏦 9. Membuat data Pencairan KOL...");

  const payouts = [
    {
      id: "payout_001",
      kolId: USER.fauzi,
      amount: 100000,
      status: "PENDING",
      requestedAt: daysAgo(2, 10),
      processedAt: null,
    },
    {
      id: "payout_002",
      kolId: USER.maya,
      amount: 200000,
      status: "PAID",
      requestedAt: daysAgo(8, 9),
      processedAt: daysAgo(6, 14),
    },
    {
      id: "payout_003",
      kolId: USER.fauzi,
      amount: 50000,
      status: "PAID",
      requestedAt: daysAgo(12, 9),
      processedAt: daysAgo(10, 15),
    },
  ];

  for (const payout of payouts) {
    await prisma.payoutRequest.upsert({
      where: { id: payout.id },
      update: {
        kolId: payout.kolId,
        amount: payout.amount,
        status: payout.status as any,
        requestedAt: payout.requestedAt,
        processedAt: payout.processedAt,
      },
      create: {
        id: payout.id,
        kolId: payout.kolId,
        amount: payout.amount,
        status: payout.status as any,
        requestedAt: payout.requestedAt,
        processedAt: payout.processedAt,
      },
    });
  }
  console.log(`✅ ${payouts.length} permintaan pencairan siap.`);

  // ==========================================
  // 10. NOTIFIKASI JURNALIS
  // ==========================================
  console.log("\n🔔 10. Membuat data Notifikasi...");

  const notifications = [
    {
      id: "notif_001",
      userId: USER.budi,
      articleId: ARTICLE.film,
      type: "revision",
      title: "Artikel perlu revisi",
      message:
        "Artikel 'Review Film: Perjuangan Pelajar di Daerah Terpencil' perlu diperbaiki pada bagian kesimpulan.",
      isRead: false,
      createdAt: daysAgo(1, 8),
    },
    {
      id: "notif_002",
      userId: USER.budi,
      articleId: ARTICLE.osn,
      type: "approval",
      title: "Artikel disetujui",
      message:
        "Artikel 'Tips Sukses Menghadapi Olimpiade Sains Nasional' telah dipublikasikan.",
      isRead: true,
      createdAt: daysAgo(6, 10),
    },
    {
      id: "notif_003",
      userId: USER.budi,
      articleId: ARTICLE.ai,
      type: "comment",
      title: "Komentar baru",
      message: "Rina Kartika mengomentari artikel 'Dampak AI dalam Pendidikan Modern'.",
      isRead: false,
      createdAt: daysAgo(0, 10),
    },
    {
      id: "notif_004",
      userId: USER.siska,
      articleId: ARTICLE.festival,
      type: "revision",
      title: "Artikel menunggu review",
      message:
        "Artikel 'Eksplorasi Budaya: Festival Seni Pelajar Jawa Barat' sedang ditinjau editor.",
      isRead: false,
      createdAt: daysAgo(2, 9),
    },
    {
      id: "notif_005",
      userId: USER.budi,
      articleId: null,
      type: "system",
      title: "Selamat datang di Media Pelajar",
      message:
        "Akun jurnalis kamu sudah aktif. Mulai tulis artikel pertamamu sekarang!",
      isRead: true,
      createdAt: daysAgo(20, 8),
    },
  ];

  for (const notification of notifications) {
    await prisma.notification.upsert({
      where: { id: notification.id },
      update: {
        userId: notification.userId,
        articleId: notification.articleId,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        isRead: notification.isRead,
      },
      create: {
        id: notification.id,
        userId: notification.userId,
        articleId: notification.articleId,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        isRead: notification.isRead,
        createdAt: notification.createdAt,
      },
    });
  }
  console.log(`✅ ${notifications.length} notifikasi siap.`);

  // ==========================================
  // 11. TRAFFIC HARIAN (30 HARI)
  // ==========================================
  console.log("\n📈 11. Membuat data DailyTraffic 30 hari...");

  for (let i = 29; i >= 0; i--) {
    const date = dayStart(i);
    const dayOfWeek = date.getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const base = isWeekend ? 8200 : 5400;
    const variance = ((i * 731) % 1800) - 900;
    const views = Math.max(1200, base + variance);

    await prisma.dailyTraffic.upsert({
      where: { date },
      update: { views },
      create: { date, views },
    });
  }
  console.log("✅ Data traffic 30 hari siap.");

  // ==========================================
  // 12. RINGKASAN
  // ==========================================
  console.log("\n📊 12. Ringkasan Data di Database:");
  const [
    userCount,
    categoryCount,
    tagCount,
    articleCount,
    commentCount,
    taskCount,
    submissionCount,
    payoutCount,
    notificationCount,
    trafficCount,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.category.count(),
    prisma.tag.count(),
    prisma.article.count(),
    prisma.comment.count(),
    prisma.task.count(),
    prisma.taskSubmission.count(),
    prisma.payoutRequest.count(),
    prisma.notification.count(),
    prisma.dailyTraffic.count(),
  ]);

  console.log(`   ├─ User            : ${userCount}`);
  console.log(`   ├─ Kategori        : ${categoryCount}`);
  console.log(`   ├─ Tag             : ${tagCount}`);
  console.log(`   ├─ Artikel         : ${articleCount}`);
  console.log(`   ├─ Komentar        : ${commentCount}`);
  console.log(`   ├─ Task            : ${taskCount}`);
  console.log(`   ├─ Submission      : ${submissionCount}`);
  console.log(`   ├─ Pencairan       : ${payoutCount}`);
  console.log(`   ├─ Notifikasi      : ${notificationCount}`);
  console.log(`   └─ DailyTraffic    : ${trafficCount}`);

  console.log("\n🔑 Akun dummy (password semua: 'password123'):");
  console.log("   ├─ Admin     : admin@mediapelajar.id");
  console.log("   ├─ Jurnalis  : budi@mediapelajar.id / siska@mediapelajar.id");
  console.log("   ├─ KOL       : fauzi@mediapelajar.id / maya@mediapelajar.id");
  console.log("   └─ Member    : rina@mediapelajar.id / dimas@mediapelajar.id");
  console.log("   OTP user belum verifikasi (dewi): 1234");

  console.log("\n✅ Seeding selesai!");
}

main()
  .catch((e) => {
    console.error("❌ Error saat seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
