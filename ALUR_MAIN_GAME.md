# Alur Main Game — Neo-Street Court 3D (v2.1 "Clean Street Edition")

Dokumen ini menjelaskan secara lengkap **alur permainan (gameplay flow)**, aturan skor, kontrol kontekstual, mekanika *brawler-basketball*, hingga alur akhir pertandingan yang **sudah tertanam** di dalam kode **Neo-Street Court 3D**.

---

## 1. Diagram Alur Utama Aplikasi

```mermaid
flowchart TD
    A["Title Screen\n(Latar 3D Arena Senja + Kamera Orbit)"] -->|Klik START GAME| B["Character Select\n(Panggung Studio 3D + 6 Bintang NBA)"]
    B -->|Pilih Karakter + Lawan AI + Kesulitan| C["Start Match\n(Inisialisasi 3D Rig & Tip-Off)"]
    C --> D["TIPOFF_READY\n(Persiapan Awal & Check-Ball)"]
    D --> E["LIVE MATCH (02:00)\nDuel 1v1 Offense vs Defense"]
    E -->|Skor Masuk +1 / +2 / Dunk| F["CELEBRATION (1,2 dtk)\nSelebrasi & Reset Check-Ball"]
    F -->|Timer > 0 atau Belum OT Menang| E
    E -->|Timer 00:30| G["CLUTCH TIME\n(BGM 105 → 122 BPM + Banner Merah)"]
    G --> E
    E -->|Timer 00:00| H{"Skor Seri?"}
    H -->|Tidak| I["FINISHED\nPemenang Skor Tertinggi"]
    H -->|Ya| J["SUDDEN DEATH OVERTIME\n(Poin Pertama Langsung Menang!)"]
    J -->|Poin Pertama Masuk| I
    I --> K["Box Score Modal\n(Peringkat S / A / B / C & Statistik)"]
    K -->|REMATCH| C
    K -->|GANTI KARAKTER| B
    K -->|MAIN MENU| A
```

---

## 2. Tahapan Layar & Navigasi

| Layar | Komponen | Fungsi Utama |
| :--- | :--- | :--- |
| **Title Screen** | `src/components/TitleScreen.tsx` | Menampilkan arena basket 3D senja (*Clean Urban Twilight*) berputar halus dengan kamera orbit sinematik, judul **NEO-STREET COURT 3D**, dan tombol **START GAME**. |
| **Character Select** | `src/components/CharacterSelect.tsx` | Layout 3 bagian: **Daftar 6 bintang NBA**, **Panggung turntable 3D interaktif** (bisa diputar drag mouse & preview pose seperti *Dribble*, *Jump Shot*, *Dunk*, *Guard*, *Closeout*), serta **Panel Detail** (5 stat bar + `STL / RCH / GRD`, Signature Overdrive, pilih Lawan AI / *Random*, tingkat kesulitan `Rookie / Pro / Neo-Legend`, dan tombol **START MATCH**). |
| **Match Live** | `src/components/MatchHUD.tsx` + `src/engine/GameEngine.ts` | Duel 1v1 di lapangan penuh 28m × 15m dengan HUD *clean sports broadcast*, badge mode aktif **`OFFENSE`** vs **`DEFENSE`**, indikator zona **`+1 PT PAINT`** vs **`+2 PT ARC`**, **Shot Timing Meter**, Guard Bar, Overdrive Gauge, dan panduan kontrol ringkas (toggle `H`). |
| **Pause Menu** | `src/components/PauseModal.tsx` | Tekan **`Esc`** saat pertandingan untuk menjeda game (Resume / Restart / Controls / Ganti Karakter). |
| **Box Score Modal** | `src/components/BoxScoreModal.tsx` | Menampilkan pemenang, skor akhir, peringkat performa (**S / A / B / C**), tabel statistik lengkap (*Total Points, 2PT Made/Att, 1PT Made/Att, Dunks, Rebounds, Steals, Blocks, Guard Breaks*), serta tombol **REMATCH**, **GANTI KARAKTER**, dan **MAIN MENU**. |

---

## 3. Aturan Skor & Durasi Pertandingan

Game mengadopsi aturan *streetball* 1v1 cepat yang membedakan zona tembakan secara visual di lantai 3D:

- **Arah Serangan:**
  - **Pemain** menyerang ring **Utara (`-Z`)**.
  - **AI** menyerang ring **Selatan (`+Z`)**.
- **Sistem Poin Berdasarkan Posisi Lepas Bola (`evaluateShotZone`):**
  - **Di dalam garis Three-Point Arc / Paint Area (termasuk Layup & Dunk):** **`+1 POIN`** (lantai Paint berwarna *Muted Slate Blue* `#3B526B`).
  - **Di luar garis Three-Point Arc (radius `6.75m` dari pusat ring atau sudut luar `|x| ≥ 6.6m`):** **`+2 POIN`** (garis putih gading `#E5E7EB` menyala lembut kuning hangat `#FBBF24` saat aktif).
- **Durasi Pertandingan:**
  - **Reguler:** **2 Menit (`02:00`)**.
  - **Clutch Time:** Otomatis aktif pada **30 detik terakhir (`00:30`)** — timer berubah merah, banner peringatan muncul, dan tempo BGM prosedural meningkat.
  - **Sudden Death Overtime:** Jika skor imbang di `00:00`, pertandingan lanjut tanpa batas waktu hingga salah satu pihak mencetak **poin pertama**.
- **Jeda Selebrasi & Check-Ball:**
  - Setiap bola masuk memicu jeda selebrasi **1,2 detik** lalu perpindahan penguasaan bola (*check-ball*) kepada pihak yang kebobolan.

---

## 4. Loop Inti Gameplay (Offense, Defense, & Loose Ball)

### A. Fase `OFFENSE` (Saat Menguasai Bola)
1. **Gerak & Dribble:** Gerakkan karakter 360° dengan `WASD` / Arrow; tahan `Shift` untuk **Sprint** (mengkonsumsi stamina).
2. **Jump Shot (Skill-Based Shot Timing Meter):**
   - Tahan **`Spasi`** untuk melompat & mengisi meteran tembakan lengkung.
   - Lepas tepat di zona **GREEN PERFECT** untuk peluang masuk maksimal serta jejak bola (*comet trail*) menyala.
   - Peluang masuk memperhitungkan ketepatan meteran, atribut `2PT Arc` / `Paint`, dan jarak kontes lawan (`OPEN` / `CONTESTED` / `SMOTHERED`).
3. **Kinetic Slam Dunk:**
   - Jika berada dekat ring dalam jangkauan dunk (`≤ 4.55m` normal, lebih jauh saat Overdrive) lalu menekan **`Spasi`**, karakter otomatis melompat menghunjam bola ke ring (**+1 POIN**) lengkap dengan *hitstop*, *camera shake*, dan efek gelombang kejut.
4. **Offensive Push-Off (`J` / Klik Kanan):**
   - Mendorong bek lawan mundur agar terbuka ruang tembak bersih.
5. **Dribble Dash / Ankle Breaker (`K` / `C`):**
   - Gerakan *crossover* cepat meninggalkan jejak partikel dengan *invincibility frame* (**0.36 dtk**). Jika dilakukan tepat saat lawan menerjang (*Strike*), memicu **`ANKLE BREAKER`** (lawan terpeleset **1,0 dtk** dan bonus **+25% Overdrive**).

### B. Fase `DEFENSE` (Saat Tanpa Bola)
1. **Shadow Guarding & Defensive Shuffle:**
   - Bergerak tanpa `Shift` saat bertahan membuat karakter otomatis menghadap pembawa bola dengan langkah geser basket (*defensive lateral shuffle*).
2. **Kinetic Strike / Shoulder Check (`J` / Klik Kanan):**
   - Menerjang pembawa bola untuk menguras **Guard Bar (0–100)** berdasarkan selisih atribut `Power` penyerang vs `Guard` target.
   - Jika Guard menyentuh **0** → **`GUARD BREAK!`** (lawan *stagger* **1,2 dtk**, bola langsung terlepas untuk dicuri, lalu Guard lawan pulih kembali ke 100%).
   - Jika target sudah punya Guard rendah (`< 28`), ada peluang **Direct Steal**.
3. **Aerial Jump Block (`L` / `E`):**
   - Melompat tinggi untuk menepis tembakan atau dunk lawan. Radius blok dihitung dari **tinggi badan**, **wingspan (`armLength`)**, dan atribut **`defense`** (*Victor Wembanyama memiliki jangkauan blok terbesar*).

### C. Fase `LOOSE BALL` (Rebound & Steal)
- Jika tembakan meleset (*rim/backboard bounce*) atau bola terlepas akibat *Guard Break* / *Block*, bola masuk mode fisik bebas (`LOOSE`).
- Pemain maupun AI berlari memperebutkan bola (**Rebound** atau **Steal**). Sistem *out-of-bounds* otomatis mengembalikan bola ke lapangan jika terpantul keluar batas.

---

## 5. Sistem Kinetic Overdrive (`Q` saat Gauge 100%)

Setiap aksi efektif (score, rebound, steal, block, ankle breaker, guard break) mengisi **Kinetic Overdrive Gauge (0–100%)**. Saat penuh, tekan **`Q`** (atau **`R`**) untuk mengaktifkan kekuatan unik masing-masing bintang NBA selama penguasaan bola tersebut (maks. 11 detik):

| Karakter NBA | Nama Overdrive | Efek Gameplay |
| :--- | :--- | :--- |
| **Stephen Curry (#30)** | *Logo Quantum Rain* | Jarak tembak 2 PT efektif super jauh & zona Green Meter melebar **2× lipat**. |
| **LeBron James (#23)** | *Tomahawk Shockwave* | Jangkauan dunk meningkat jauh (**6.45m**) & gelombang kejut AoE mendorong lawan. |
| **Victor Wembanyama (#1)** | *Sky-Piercer Slam* | Dunk melompat super tinggi **tak dapat diblok**, plus radius block & steal raksasa (**×1.42**). |
| **Anthony Edwards (#5)** | *Posterizer Thunder* | Kecepatan sprint **+30%**, stamina tak berkurang, & dunk langsung menghancurkan Guard lawan. |
| **Luka Dončić (#77)** | *Magic Time-Warp* | Memperlambat kecepatan gerak lawan **50%** selama **2,5 detik**. |
| **Giannis Antetokounmpo (#34)** | *Thunder Euro-Slam* | **Hyper-armor** (kebal *stagger/strike*) saat menerobos di dalam area Paint. |

---

## 6. Kecerdasan Buatan (AI Opponent)

File `src/engine/AIOpponent.ts` menjalankan *Finite State Machine* yang menyesuaikan arketipe karakter lawan dan tingkat kesulitan:

- **Offense:**
  - *Perimeter Sniper* (Curry, Luka) aktif mencari ruang di luar garis **2 PT** sebelum menembak.
  - *Slasher / Paint Crusher* (Giannis, LeBron, Anthony Edwards) agresif menerobos area **Paint** untuk dunk/1 PT dan memakai *Dribble Dash* saat didekati.
- **Defense:**
  - Mengejar pembawa bola, menjaga jarak tembak, mencoba *Kinetic Strike* dari jarak dekat, dan melompat *Jump Block* saat pemain menembak/dunk.
- **Tingkat Kesulitan:** `Rookie`, `Pro`, dan `Neo-Legend` mengatur kecepatan reaksi, akurasi *shot timing*, dan agresivitas *brawler*.

---

## 7. Ringkasan Kontrol Kontekstual

| Tombol | Saat **Offense** | Saat **Defense** |
| :--- | :--- | :--- |
| **`W A S D` / Arrow** | Gerak 360° & Dribble | Gerak 360° & Defensive Shuffle |
| **`Shift`** | Sprint (pakai stamina) | Sprint / Closeout |
| **`Spasi` (Tahan & Lepas)** | Shot Timing Meter / Dunk di dekat ring | — |
| **`J` / Klik Kanan** | Offensive Push-Off | Kinetic Strike (Guard Break / Steal) |
| **`K` / `C`** | Dribble Dash (Counter Ankle Breaker) | Quick Lateral Step |
| **`L` / `E`** | — | Aerial Jump Block |
| **`Q` / `R`** | Aktifkan Signature Overdrive (`100%`) | Aktifkan Defensive Overdrive (`100%`) |
| **`Esc` / `H`** | Pause Menu / Toggle Panduan Kontrol | Pause Menu / Toggle Panduan Kontrol |

---

## 8. File Kode Terkait

- `src/engine/GameEngine.ts` — Loop utama, kamera broadcast, aturan skor, timer, integrasi input & fisika.
- `src/engine/BallPhysics.ts` — Dribble sinkron tangan, lintasan parabola 3D, *swish*, pantulan ring, & *out-of-bounds*.
- `src/engine/CombatSystem.ts` — Guard Bar, Guard Break, Kinetic Strike, Ankle Breaker, Jump Block, & 6 Overdrive.
- `src/engine/AIOpponent.ts` — FSM lawan AI sesuai arketipe karakter dan tingkat kesulitan.
- `src/data/arenaConfig.ts` — Dimensi lapangan, palet *Clean Urban Twilight*, dan fungsi zona skor `evaluateShotZone`.
- `src/audio/AudioManager.ts` — BGM *Cyber-Hip-Hop* prosedural (105 → 122 BPM di Clutch Time) & SFX Web Audio API.
