/* Parser rule-based (ID & EN) untuk membuat task dari kalimat bebas + generator saran sub-task.
 * Berjalan 100% di sisi klien. Tidak bergantung pada modul lib selain tipe. */
import type { CatDef, Lang, TaskDraft, Urgency } from "../lib";

const MONTHS: Record<string, number> = {
  januari: 0, january: 0, jan: 0, februari: 1, february: 1, feb: 1, maret: 2, march: 2, mar: 2, april: 3, apr: 3, mei: 4, may: 4,
  juni: 5, june: 5, jun: 5, juli: 6, july: 6, jul: 6, agustus: 7, august: 7, agu: 7, agt: 7, aug: 7, september: 8, sept: 8, sep: 8,
  oktober: 9, october: 9, okt: 9, oct: 9, november: 10, nov: 10, desember: 11, december: 11, des: 11, dec: 11,
};
const MONTH_RE = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|");
const WEEKDAYS: Record<string, number> = {
  minggu: 0, ahad: 0, sunday: 0, senin: 1, monday: 1, selasa: 2, tuesday: 2, rabu: 3, wednesday: 3,
  kamis: 4, thursday: 4, jumat: 5, "jum'at": 5, friday: 5, sabtu: 6, saturday: 6,
};
const WEEKDAY_RE = Object.keys(WEEKDAYS).join("|");
const DAYPART_HOUR: Record<string, number> = { pagi: 8, morning: 8, siang: 12, afternoon: 14, sore: 16, evening: 18, malam: 20, night: 20, tonight: 20 };

/* ---------- Deadline ---------- */
// Konversi jam + keterangan waktu (pagi/siang/sore/malam/am/pm) ke format 24 jam.
function to24(h: number, period?: string): [number, number] {
  const p = (period ?? "").toLowerCase();
  if (p === "pm") return [h < 12 ? h + 12 : h, 0];
  if (p === "am") return [h === 12 ? 0 : h, 0];
  if (p === "siang") return [h >= 1 && h <= 4 ? h + 12 : h, 0];
  if (p === "sore") return [h < 12 ? h + 12 : h, 0];
  if (p === "malam") return h === 12 ? [23, 59] : [h >= 6 && h < 12 ? h + 12 : h, 0];
  return [h, 0];
}

export function parseDeadline(src: string, now: number): { iso: string | null; rest: string } {
  let s = ` ${src} `;
  const base = new Date(now);
  let date: Date | null = null;
  let hh: number | null = null;
  let mm = 0;
  const day = (n: number) => { const d = new Date(base); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const take = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    const m = s.match(re);
    if (!m) return false;
    fn(m);
    s = s.replace(re, " ");
    return true;
  };

  // --- Jam ---
  const setTime = (h: number, m: number | undefined, period?: string) => {
    if (h > 24) return;
    const [H, M] = to24(h, period);
    hh = H; mm = m ?? M;
    if (period?.toLowerCase() === "malam" && h === 12) { hh = 23; mm = 59; }
  };
  take(/\b(?:jam|pukul|at|by|around)\s*(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm|pagi|siang|sore|malam)?(?![\d])/i, (m) => setTime(+m[1], m[2] ? +m[2] : undefined, m[3]))
    || take(/\b(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)\b/i, (m) => setTime(+m[1], m[2] ? +m[2] : undefined, m[3]))
    || take(/\b(\d{1,2}):(\d{2})\b/, (m) => { hh = +m[1]; mm = +m[2]; })
    || take(/\b(\d{1,2})(?:[.:](\d{2}))?\s*(pagi|siang|sore|malam)\b/i, (m) => setTime(+m[1], m[2] ? +m[2] : undefined, m[3]));

  // --- Tanggal relatif ---
  take(/\b(?:lusa|day after tomorrow)\b/i, () => (date = day(2)))
    || take(/\b(?:besok|tomorrow|tmrw)\b/i, () => (date = day(1)))
    || take(/\b(?:hari ini|today|tonight|(?:pagi|siang|sore|malam) ini)\b/i, () => (date = day(0)))
    || take(/\b(\d{1,3})\s*(?:hari|hr)\s*(?:lagi|ke depan|dari sekarang)\b/i, (m) => (date = day(+m[1])))
    || take(/\bin\s+(\d{1,3})\s*days?\b/i, (m) => (date = day(+m[1])))
    || take(/\b(\d{1,2})\s*(?:minggu|mgg)\s*lagi\b/i, (m) => (date = day(7 * +m[1])))
    || take(/\bin\s+(\d{1,2})\s*weeks?\b/i, (m) => (date = day(7 * +m[1])))
    || take(/\b(?:seminggu lagi|minggu depan|next week)\b/i, () => (date = day(7)))
    || take(new RegExp(`\\b(?:(?:hari|next|this)\\s+)?(${WEEKDAY_RE})\\b(?!\\s*(?:lagi))(?:\\s+(?:depan|ini))?`, "i"), (m) => {
      const delta = (WEEKDAYS[m[1].toLowerCase()] - base.getDay() + 7) % 7 || 7;
      date = day(delta);
    })
    // --- Tanggal eksplisit ---
    || take(new RegExp(`\\b(\\d{1,2})\\s*(${MONTH_RE})\\b(?:\\s*(\\d{4}))?`, "i"), (m) => (date = explicit(+m[1], MONTHS[m[2].toLowerCase()], m[3] ? +m[3] : undefined)))
    || take(new RegExp(`\\b(${MONTH_RE})\\s*(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s*(\\d{4}))?`, "i"), (m) => (date = explicit(+m[2], MONTHS[m[1].toLowerCase()], m[3] ? +m[3] : undefined)))
    || take(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/, (m) => (date = explicit(+m[1], +m[2] - 1, m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : undefined)))
    || take(/\btanggal\s*(\d{1,2})\b/i, (m) => {
      const d = new Date(base.getFullYear(), base.getMonth(), +m[1]);
      if (d.getTime() < day(0).getTime()) d.setMonth(d.getMonth() + 1);
      date = d;
    });

  function explicit(d: number, month: number, year?: number) {
    const x = new Date(year ?? base.getFullYear(), month, d);
    if (!year && x.getTime() < day(0).getTime()) x.setFullYear(x.getFullYear() + 1);
    return x;
  }

  // --- Keterangan waktu tanpa jam eksplisit ---
  if (hh === null) {
    const dp = s.match(/\b(pagi|siang|sore|malam|morning|afternoon|evening|tonight|night)\b/i);
    if (dp) {
      hh = DAYPART_HOUR[dp[1].toLowerCase()];
      mm = 0;
      if (/tonight/i.test(dp[1]) && !date) date = day(0);
      s = s.replace(dp[0], " ");
    }
  }

  if (date === null && hh === null) return { iso: null, rest: s };
  const when = new Date((date ?? day(0)) as Date);
  if (hh === null) { when.setHours(23, 59, 0, 0); }
  else {
    when.setHours(hh, mm, 0, 0);
    // hanya jam tanpa tanggal: pakai hari ini jika masih ke depan, selain itu besok
    if (date === null && when.getTime() <= now) when.setDate(when.getDate() + 1);
  }
  return { iso: when.toISOString(), rest: s };
}

/* ---------- Urgensi ---------- */
function parseUrgency(s: string): { urgency: Urgency | null; rest: string } {
  const rules: [RegExp, Urgency][] = [
    [/\b(?:urgensi|prioritas|priority|urgency)\s*[:\-]?\s*(?:tinggi|high)\b|\b(?:high|tinggi)\s+(?:priority|urgency|prioritas)\b|\b(?:urgent|mendesak|darurat|asap|segera|penting banget|critical|kritis)\b/i, "urgent"],
    [/\b(?:urgensi|prioritas|priority|urgency)\s*[:\-]?\s*(?:sedang|medium)\b|\b(?:medium|sedang)\s+(?:priority|urgency|prioritas)\b|\b(?:biasa aja|normal priority)\b/i, "sedang"],
    [/\b(?:urgensi|prioritas|priority|urgency)\s*[:\-]?\s*(?:rendah|low)\b|\b(?:low|rendah)\s+(?:priority|urgency|prioritas)\b|\b(?:santai|relaxed|no rush|whenever|tidak buru-buru|gak buru-buru|nggak buru-buru|ga buru-buru)\b/i, "santai"],
  ];
  for (const [re, u] of rules) if (re.test(s)) return { urgency: u, rest: s.replace(re, " ") };
  return { urgency: null, rest: s };
}

/* ---------- Kategori ---------- */
const EN_NAME: Record<string, string> = { Kuliah: "Study", Organisasi: "Organization" };
const KEYWORDS: Record<string, RegExp> = {
  Dev: /\b(api|bug|fix|deploy|refactor|coding|code|fitur|feature|endpoint|database|db|login|auth|frontend|backend|unit test|pull request|pr|commit|repo|github|server|query|sql|react|docker)\b/g,
  Kuliah: /\b(kuliah|kampus|dosen|laporan|makalah|skripsi|tesis|praktikum|ujian|uas|uts|kuis|quiz|kelas|matkul|mata kuliah|assignment|lecture|class|exam|thesis|essay|homework|seminar|presentasi|ppt|paper|jurnal)\b/g,
  Organisasi: /\b(rapat|himpunan|organisasi|bem|panitia|acara|event|meeting|committee|proposal|sponsor|notulen|ukm|komunitas|community)\b/g,
  Project: /\b(proyek|project|sprint|klien|client|milestone|prototype|prototipe|mvp|roadmap|kickoff|demo)\b/g,
  Personal: /\b(belanja|olahraga|dokter|keluarga|pribadi|personal|gym|bayar|liburan|baca|read|doctor|family|shopping|workout|bills?|trip)\b/g,
};
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function parseCategory(s: string, cats: CatDef[]): { category: string | null; guessed: boolean; rest: string } {
  const find = (word: string) => cats.find((c) => [c.name, EN_NAME[c.name]].some((n) => n && n.toLowerCase() === word.toLowerCase()));
  const explicit = s.match(/\b(?:kategori|category|tag)\s*[:\-]?\s*#?([\w-]+)/i) ?? s.match(/#([\w-]+)/);
  if (explicit) {
    const c = find(explicit[1]);
    if (c) return { category: c.name, guessed: false, rest: s.replace(explicit[0], " ") };
  }
  // nama kategori (bawaan/kustom) disebut langsung di kalimat
  for (const c of cats) {
    for (const n of [c.name, EN_NAME[c.name]].filter(Boolean) as string[]) {
      if (n.length >= 3 && c.custom && new RegExp(`\\b${esc(n)}\\b`, "i").test(s)) return { category: c.name, guessed: false, rest: s };
    }
  }
  const low = s.toLowerCase();
  let best: string | null = null;
  let bestN = 0;
  for (const c of cats) {
    const re = KEYWORDS[c.name];
    if (!re || c.custom) continue;
    const n = (low.match(re) ?? []).length;
    if (n > bestN) { best = c.name; bestN = n; }
  }
  return { category: best, guessed: !!best, rest: s };
}

/* ---------- Judul ---------- */
const LEADS: RegExp[] = [
  /^\s*(?:tolong|please|pls|hey|hai|halo|hi)[,\s]+/i,
  /^\s*(?:aku|saya|gue|gw|i)\s+(?:punya|ada|harus|perlu|mau|ingin|need to|have to|must|got|have|gotta|want to)\s+(?:(?:a|an|the|new|satu|sebuah)\s+)?(?:(?:tugas|task|assignment|todo|to-do)\s*)?(?:baru\s*)?/i,
  /^\s*(?:ada|punya)\s+(?:tugas|task)\s*(?:baru\s*)?/i,
  /^\s*(?:tambah(?:kan|in)?|catat(?:kan)?|masukk?an|masukin|input|bikin(?:in)?\s+task|buat(?:kan|in)?\s+task|add|create|new|remind me to)\s+(?:(?:a|an|new|baru|satu)\s+)*(?:(?:task|tugas|todo|to-do)\s*(?:baru\s*)?(?:ke daftar\s*)?)?(?:untuk\s+|to\s+)?[:-]?\s*/i,
];

function cleanTitle(s: string) {
  let t = s.replace(/\b(?:deadline(?:nya)?|tenggat(?:nya)?|batas waktu)\b/gi, " ").replace(/\s+/g, " ");
  t = t.replace(/\s*[,;]\s*/g, ", ");
  for (let i = 0; i < 3; i++) t = t.replace(/(?:^|[\s,])(?:by|due|before|until|sebelum|sampai|dikumpul(?:kan)?|kumpul|submit|untuk|for|on|pada|di|jam|at|tanggal|tgl|date)\s*[,.]?\s*$/i, "").trim();
  t = t.replace(/^[\s,.:;\-–]+|[\s,.:;\-–]+$/g, "");
  return t ? t[0].toUpperCase() + t.slice(1) : "";
}

/* ---------- Deteksi niat menambah task ---------- */
const ADD_ID = /\b(tambah(?:kan|in)?|catat(?:kan)?|masukk?an|masukin|bikin(?:in)?|buat(?:kan|in)?)\b.*\b(task|tugas)\b|\b(?:ada|punya)\s+(?:tugas|task)\b|\b(?:aku|saya|gue|gw)\s+(?:harus|perlu)\b/i;
const ADD_EN = /\b(add|create|new)\b.*\b(task|todo|to-do|assignment)\b|\bi\s+(?:have to|have|got|need to|must|gotta)\b|\bremind me to\b|^\s*add\b/i;
const STRONG_ADD = /\b(tambah(?:kan|in)?|catat(?:kan)?|masukk?an|masukin|add|create|remind me to)\b/i;

export function isAddIntent(input: string): boolean {
  const q = input.trim();
  if (q.length < 6) return false;
  const asks = /\?\s*$/.test(q);
  if (asks && !STRONG_ADD.test(q)) return false;
  if (STRONG_ADD.test(q) && /\b(task|tugas|todo|to-do|assignment)\b/i.test(q)) return true;
  if (STRONG_ADD.test(q) && !asks && !/sub-?task/i.test(q)) return true;
  if ((ADD_ID.test(q) || ADD_EN.test(q)) && !asks) return true;
  // kalimat yang menyebut deadline tanpa pertanyaan, mis. "laporan CB deadline besok"
  return !asks && /\b(deadline|tenggat|due)\b/i.test(q);
}

/* ---------- Saran sub-task (3–4 langkah terukur) ---------- */
type SubRule = { re: RegExp; id: string[]; en: string[] };
const SUB_RULES: SubRule[] = [
  { re: /\b(bug|fix|error|crash|perbaiki|memperbaiki)\b/, id: ["Reproduksi bug & catat langkahnya", "Cari akar masalah di kode", "Perbaiki & tambah test regresi", "Review & deploy perbaikan"], en: ["Reproduce the bug & note the steps", "Find the root cause in the code", "Fix it & add a regression test", "Review & deploy the fix"] },
  { re: /\b(pull request|code review|pr)\b/, id: ["Baca perubahan & konteks PR", "Jalankan & uji secara lokal", "Tulis komentar & saran", "Approve atau minta perubahan"], en: ["Read the changes & PR context", "Run & test locally", "Write comments & suggestions", "Approve or request changes"] },
  { re: /\b(refactor|rapikan|cleanup|clean up)\b/, id: ["Petakan bagian kode yang dirapikan", "Refactor bertahap per modul", "Jalankan test agar perilaku tetap sama", "Review & merge"], en: ["Map the code to be cleaned up", "Refactor module by module", "Run tests to confirm same behavior", "Review & merge"] },
  { re: /\b(deploy|rilis|release)\b/, id: ["Cek checklist rilis", "Deploy ke staging & uji", "Deploy ke produksi", "Pantau error 30 menit"], en: ["Check the release checklist", "Deploy to staging & test", "Deploy to production", "Monitor errors for 30 minutes"] },
  { re: /\b(api|endpoint|login|auth|backend|database|query|sql)\b/, id: ["Rancang endpoint & format request/response", "Implementasi logic utama", "Tulis unit test (kasus sukses & gagal)", "Dokumentasi & review"], en: ["Design the endpoint & request/response format", "Implement the core logic", "Write unit tests (success & failure cases)", "Document & review"] },
  { re: /\b(fitur|feature|ui|halaman|page|komponen|component|frontend)\b/, id: ["Rancang tampilan & alur", "Bangun komponen utama", "Hubungkan ke data & uji edge case", "Review & rapikan"], en: ["Design the layout & flow", "Build the main components", "Connect to data & test edge cases", "Review & polish"] },
  { re: /\b(presentasi|ppt|slide|presentation|pitch)\b/, id: ["Susun outline & pesan utama", "Buat slide inti", "Latihan presentasi sekali penuh", "Finalisasi & cek file"], en: ["Outline the key message", "Build the core slides", "Rehearse once fully", "Finalize & check the file"] },
  { re: /\b(ujian|uts|uas|kuis|quiz|exam|midterm|final)\b/, id: ["Kumpulkan materi & catatan", "Buat ringkasan per topik", "Kerjakan latihan soal", "Ulang bagian yang masih lemah"], en: ["Gather notes & materials", "Summarize each topic", "Do practice questions", "Revisit weak spots"] },
  { re: /\b(praktikum|lab|modul)\b/, id: ["Pelajari modul praktikum", "Kerjakan percobaan / kode", "Catat hasil & analisis", "Susun laporan praktikum"], en: ["Study the lab module", "Do the experiment / code", "Record results & analysis", "Write the lab report"] },
  { re: /\b(baca|read|belajar|study)\b/, id: ["Tentukan bagian yang dibaca", "Baca & tandai poin penting", "Tulis ringkasan 5 kalimat"], en: ["Pick the sections to read", "Read & highlight key points", "Write a 5-sentence summary"] },
  { re: /\b(laporan|makalah|skripsi|tesis|paper|essay|jurnal|report|thesis)\b/, id: ["Kumpulkan referensi & susun outline", "Tulis draf bagian utama", "Revisi isi & cek sitasi", "Format & kumpulkan sebelum deadline"], en: ["Gather references & outline", "Write the main draft", "Revise content & check citations", "Format & submit before the deadline"] },
  { re: /\b(rapat|meeting|notulen)\b/, id: ["Siapkan agenda & bahan", "Kirim undangan / pengingat", "Catat poin & keputusan", "Bagikan notulen & tindak lanjut"], en: ["Prepare the agenda & materials", "Send invites / reminders", "Note key points & decisions", "Share minutes & follow-ups"] },
  { re: /\b(proposal|acara|event|panitia)\b/, id: ["Tentukan tujuan & anggaran", "Susun draf proposal / rundown", "Koordinasi dengan tim", "Finalisasi & kirim"], en: ["Define goals & budget", "Draft the proposal / rundown", "Coordinate with the team", "Finalize & send"] },
];
const CAT_FALLBACK: Record<Lang, Record<string, string[]>> = {
  id: {
    Kuliah: ["Riset & kumpulkan referensi", "Buat draf pertama", "Revisi & cek ulang", "Format & kumpulkan"],
    Dev: ["Pahami requirement & reproduksi", "Implementasi", "Tulis & jalankan test", "Review & merge"],
    Project: ["Pahami requirement & reproduksi", "Implementasi", "Tulis & jalankan test", "Review & merge"],
    Organisasi: ["Koordinasi dengan tim", "Siapkan materi", "Eksekusi / kirim", "Dokumentasi"],
    Personal: ["Tentukan target kecil", "Kerjakan sesi pertama", "Evaluasi & lanjutkan"],
  },
  en: {
    Kuliah: ["Research & gather references", "Write first draft", "Revise & double-check", "Format & submit"],
    Dev: ["Understand requirements & reproduce", "Implement", "Write & run tests", "Review & merge"],
    Project: ["Understand requirements & reproduce", "Implement", "Write & run tests", "Review & merge"],
    Organisasi: ["Coordinate with the team", "Prepare materials", "Execute / send", "Document"],
    Personal: ["Set a small goal", "Do the first session", "Evaluate & continue"],
  },
};

export function suggestSubtasks(title: string, category: string | null, lang: Lang): string[] {
  const low = title.toLowerCase();
  const rule = SUB_RULES.find((r) => r.re.test(low));
  if (rule) return (lang === "en" ? rule.en : rule.id).slice(0, 4);
  const byCat = category ? CAT_FALLBACK[lang][category] : undefined;
  if (byCat) return byCat.slice(0, 4);
  return lang === "en"
    ? ["Set the first small target", "Do the main part", "Double-check the result", "Finish & submit"]
    : ["Tentukan target kecil pertama", "Kerjakan bagian utama", "Cek ulang hasilnya", "Selesaikan & kumpulkan"];
}

/* ---------- Titik masuk parser ---------- */
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function parseTaskInput(input: string, cats: CatDef[], now: number, lang: Lang): TaskDraft | null {
  let s = input.trim();
  for (let pass = 0; pass < 2; pass++) for (const re of LEADS) s = s.replace(re, "");
  const dl = parseDeadline(s, now);
  const u = parseUrgency(dl.rest);
  const c = parseCategory(u.rest, cats);
  const title = cleanTitle(c.rest);
  if (!title || title.length < 2) return null;

  const deadline = dl.iso;
  const ms = deadline ? new Date(deadline).getTime() - now : null;
  // Jika urgensi tidak disebut, tebak dari jarak deadline (< 24 jam = urgent, < 5 hari = sedang, selebihnya santai).
  const guessedUrgency = u.urgency === null;
  const urgency: Urgency = u.urgency ?? (ms === null ? "sedang" : ms < 24 * 3600000 ? "urgent" : ms < 5 * 86400000 ? "sedang" : "santai");
  const subtasks = suggestSubtasks(title, c.category, lang).map((t) => ({ id: uid(), title: t, checked: true }));
  return { title, deadline, urgency, category: c.category, subtasks, guessed: { urgency: guessedUrgency, category: c.guessed } };
}
