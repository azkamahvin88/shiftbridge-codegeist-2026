# Atlassian Codegeist 2026 — NOTES (13 Des 2026, bosQu pilih "Coba semua" 20:55 WIB)

## Verifikasi aturan resmi (13 Des 2026 ~20:55 WIB)
- Sumber resmi: https://codegeist2026.devpost.com/ (dibaca langsung) + ringkasan
  official rules dari beberapa listing yang mengutip rules page Devpost.
- Tema: "Build with context. Ship with confidence." App Forge + minimal 1 produk/
  capability Atlassian (Jira, Confluence, JSM, Bitbucket, Teamwork Graph, Rovo).
- Kategori: Apps for Software Teams / Business Teams / Specialized Industries.
- Bonus (masing-masing 6 pemenang × $1.500 ≈ Rp27,4 juta): Best Agents
  (rovo:agent / rovo:agentConnector / rovo:skill+action reusable), Best app with
  Atlassian MCP (Forge app exposing MCP server), Best Teamwork Graph, Best
  Marketplace published app.
- Hadiah: per kategori juara 1 $15.000 (≈Rp273,9 jt) ×3, juara 2 $8.000 ×3,
  juara 3 $5.000 ×3, bonus 24 × $1.500. Total $120.000 ≈ **Rp2,19 miliar**
  (kurs Rp18.257/USD). Participation swag 300 pertama.
- **Deadline: 22 Des 2026 12:00 PT = Rabu 23 Des 2026 03:00 WIB** (terverifikasi
  konversi zona). Submission 27 Okt–22 Des 2026. Judging 5 Jan–3 Feb 2027.
- Gratis: "no purchase or payment necessary"; Devpost + Atlassian Cloud
  Developer License gratis. Forge LLM opsional & berbayar bila dipakai — kita
  TIDAK pakai (engine deterministik, nol biaya).
- Eligible: individu age of majority / tim / organisasi, solo boleh. Excluded:
  Brazil, Quebec, Russia, Belarus, Crimea, Cuba, Iran, North Korea, Syria,
  Sudan, Myanmar + OFAC. **Indonesia tidak excluded → bosQu boleh.**
- Wajib submit: (1) installation link Forge buat juri + instruksi, (2) video demo
  publik YouTube <5 menit, (3) kategori + bonus yang diikuti, (4) penjelasan
  pemenuhan syarat teknologi, (5) form Devpost lengkap sebelum deadline.
  Repo publik TIDAK diwajibkan rules, tapi kita buat publik buat kredibilitas.
- Juri 5×20%: Technological Implementation (bukan wrapper/hardcoded), Design,
  Potential Impact, Innovation, Presentation (video end-to-end).

## Studi lapangan (yang sudah kelihatan publik, dihindari ditiru)
- "Ship Brief" (panel + 2 MCP tool), "ReleaseGate" (release readiness/spec
  drift), "IT-SLA & Asset Triage Copilot", "RippleGuard", "Release Radar" —
  klaster ramai: release gate, triage, ship brief. Kita ambil celah beda:
  **momen handover shift** (pengalaman e-channel monitoring generik, tanpa
  menyebut tempat kerja) — belum kelihatan ada yang garap, impact-nya harian.

## Yang dibangun: ShiftBridge (Apps for Business Teams + 2 bonus)
- `jira:issuePanel` UI Kit: skor readiness 0–100, grade, watch-outs ber-evidence,
  checklist shift masuk, tombol Record handover comment.
- `rovo:agent` ShiftBridge + `rovo:skill` skills/shift-handover (bonus Agents).
- `rovo:mcp` ShiftBridge MCP: assess-handover, build-handover-brief,
  assess-shift-queue (bonus MCP; read-only, skill.md di root buat agen pihak-3).
- Action ke-4 record-handover (CREATE, confirm=true wajib) hanya di agent/panel.
- Engine murni `src/lib/handover.js`: owner, blocker terbuka, due, staleness,
  discussion trail, kualitas deskripsi, prioritas, subtask, metadata routing.
  `asUser()` semua — permission user yang berlaku. Scope minimal.
- Bukti lokal: `npm run check` = 5/5 unit test lolos + demo offline
  (Ready 96 / Not ready 2 / Caution 69 / queue audit). Versi paket @forge/*
  dicek registry 13 Des (api 8.6.0, bridge 7.5.0, react 12.6.1, resolver 2.0.2,
  cli 16.1.0).
- Manifest sudah pakai `app.rovo` (wajib mulai 5 Jan 2027) + batas tag/keywords/
  nama MCP/skill name dipatuhi.

## Blocker persis (butuh bosQu, TIDAK didaftarkan/dimintakan atas nama bosQu)
Rules tidak memberi izin agen mendaftar/submit atas nama peserta; akun Devpost,
akun Atlassian, installation link, dan video YouTube semuanya milik bosQu.
Urutan langkah bosQu (total ~45–60 menit, gratis):
1. Login/daftar Devpost (direct Gmail/Google dulu) → Join hackathon di
   codegeist2026.devpost.com.
2. Buat Atlassian Cloud Developer site gratis (Jira + aktifkan Rovo) bila belum.
3. Di repo: `npm i -g @forge/cli@latest && forge login && npm install &&
   forge register` (sekali; menulis app.id asli) → `forge deploy -e production`
   → `forge install -e production --product Jira --site <site>.atlassian.net`.
4. Buat project OPS + 3 issue contoh (satu unassigned/overdue/tanpa deskripsi),
   tes panel + agent Rovo, aktifkan sharing/installation link buat juri
   (Developer Console → app → sharing), catat linknya.
5. Rekam video <5 menit (skrip di SUBMISSION-DRAFT.md), upload YouTube publik.
6. Submit di Devpost pakai SUBMISSION-DRAFT.md sebelum **23 Des 03:00 WIB**
   (target aman: 22 Des malam WIB). Lampirkan installation link + URL video.
Catatan: langkah 3–4 juga yang memvalidasi deploy Forge end-to-end; sampai itu
jalan, status app = "kode lengkap + teruji lokal, belum ter-deploy".

## seen.json
Sudah ada entri `devpost-codegeist-2026` di seen_not_reported (sebelumnya
cadangan) — tidak diduplikasi; entri diperbarui statusnya jadi digarap.
- Validasi tambahan 13 Des ~21:02 WIB: manifest YAML parse + cross-ref
  action/function/agent/mcp/skill OK, batas app.rovo OK, node --check OK,
  npm test 5/5. `forge lint` (CLI 16.1.0) TIDAK bisa jalan tanpa login
  Atlassian ("Not logged in") — itu langkah bosQu di urutan deploy di atas,
  jadi lint/deploy belum terverifikasi end-to-end.
