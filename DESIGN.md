# DESIGN.md — Neo-Street Court 3D v2.1 ("Clean Street Edition")

Dokumen ini menjadi **sumber kebenaran desain (*single source of truth*)** untuk pembaruan visual, pencahayaan, arsitektur kontrol, dan target performa **Neo-Street Court 3D Versi 2.1 ("Clean Street Edition")**.

---

## 1. Filosofi Visual: Clean Urban Twilight

Versi 2.1 menggantikan gaya neon berpendar berat (*cyberpunk bloom*) dengan arah seni **Clean Urban Twilight** — sebuah lapangan basket *rooftop* perkotaan saat senja yang bersih, modern, bertekstur matte alami, dan nyaman dipandang dalam sesi bermain maupun presentasi layar lebar.

Prinsip utama:
- **Zero Glare & Zero Visual Noise:** Menghilangkan pantulan lantai basah yang menyilaukan, plang reklame neon warna-warni, serta lampu sorot dinamis yang berkedip di tengah pertandingan.
- **High Gameplay Readability:** Pemisahan zona skor **1 Poin (Paint Area)** dan **2 Poin (Three-Point Arc)** dibuat langsung terbaca melalui kontras warna matte yang tenang, bukan cahaya neon berlebih.

---

## 2. Palet Warna 60–30–10 (Clean Urban Twilight)

| Proporsi | Peran Visual | Elemen | Kode Warna | Karakter Material |
| :--- | :--- | :--- | :--- | :--- |
| **60% Dominan** | Latar & Bidang Utama | Lantai Beton / Aspal Lapangan | `#2E343E` | Matte (`roughness: 0.92`, `metalness: 0.05`, noise beton halus) |
| **60% Dominan** | Atmosfer & Cakrawala | Langit Senja & Fog (`FogExp2`) | `#1E2532` | `THREE.FogExp2(0x1E2532, 0.014)` |
| **60% Dominan** | Lingkungan Rooftop | Pagar kawat gelap & siluet gedung | `#151B26` – `#1F2937` | Matte gelap dengan jendela hangat redup |
| **30% Sekunder** | Zona Skor 1 Poin | Paint Area (*Muted Slate Blue*) | `#3B526B` | Matte solid (`roughness: 0.90`, tanpa emissive) |
| **30% Sekunder** | Garis Lapangan & 2 Poin | Garis Batas & *Three-Point Arc* | `#E5E7EB` | Putih gading solid matte (tanpa bloom) |
| **30% Sekunder** | Struktur Ring | Bingkai Papan Pantul & Jaring | `#94A3B8` / `#F3F4F6` | Bingkai abu-abu metalik, kaca transparan, jaring putih natural |
| **10% Aksen** | Fokus Ring & Cahaya | Ring Basket Matte | `#EA580C` | Oranye basket matte (`roughness: 0.58`, tanpa emissive) |
| **10% Aksen** | Pencahayaan Lapangan | 2 Lampu Tiang Floodlight Hangat | `#FFE4B5` | Statis, pencahayaan hangat ramah mata |
| **10% Aksen** | Indikator Zona 2 PT | Highlight Garis 2 PT Saat Aktif | `#FBBF24` | Opacity rendah & stabil (tanpa kedipan terang) |

---

## 3. Palet Matte 6 Karakter Bintang NBA

Seluruh karakter menggunakan material jersey matte bertekstur kain bersih (mengurangi *emissive* berlebihan) agar siluet pemain mudah dibedakan terhadap lantai `#2E343E` dan Paint `#3B526B`:

| Karakter NBA | Nomor & Arketipe | Warna Primer Matte | Warna Sekunder / Trim | Proporsi Kunci |
| :--- | :--- | :--- | :--- | :--- |
| **Stephen Curry** | `#30` — Perimeter Sniper | Matte Royal Blue (`#1D4ED8`) | Solar Gold (`#EAB308`) | `1.88m` • Agil & 2PT Arc tertinggi (`98`) |
| **LeBron James** | `#23` — All-Rounder Juggernaut | Matte Regal Purple (`#6D28D9`) | Crown Gold (`#EAB308`) | `2.06m` • Bahu bidang & Power tinggi (`96`) |
| **Victor Wembanyama** | `#1` — Rim Guardian Titan | Matte Obsidian Slate (`#334155`) | Muted Teal (`#14B8A6`) | `2.24m` • Wingspan `2.44m`, Block tertinggi (`99`) |
| **Anthony Edwards** | `#5` — Hyper-Slasher | Matte Arctic Blue (`#0284C7`) | Crisp Street Lime (`#84CC16`) | `1.93m` • Speed (`96`) & Dunk (`97`) |
| **Luka Dončić** | `#77` — Tactical Tempo Master | Matte Crimson (`#BE123C`) | Cool Chalk (`#E2E8F0`) | `2.01m` • 2PT Arc (`95`) & Guard (`93`) |
| **Giannis Antetokounmpo** | `#34` — Paint Crusher | Matte Forest Green (`#047857`) | Volt Gold (`#EAB308`) | `2.11m` • Paint/Dunk (`99`) & Power (`98`) |

---

## 4. Aturan Pencahayaan & Pipeline Rendering

1. **Tone Mapping:** `THREE.ACESFilmicToneMapping` dengan `renderer.toneMappingExposure = 1.05` dan `outputColorSpace = THREE.SRGBColorSpace`.
2. **Tanpa `UnrealBloomPass` Berat:** Rendering dilakukan langsung melalui `THREE.WebGLRenderer({ antialias: true })` tanpa `EffectComposer` / `UnrealBloomPass`, menghasilkan tepi garis lapangan yang sangat tajam, kontras nyaman di mata, serta beban GPU jauh lebih ringan.
3. **Resolusi & Shadow Terukur:**
   - `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))`
   - Shadow map `DirectionalLight` sebesar **`1024x1024`** menggunakan `THREE.PCFSoftShadowMap`.
4. **Setup Lampu Alami Statis:**
   - `HemisphereLight(0xCBD5E1, 0x1E293B, 0.85)` — langit senja sejuk dengan pantulan lantai slate.
   - `DirectionalLight(0xFFF3E0, 1.35)` — cahaya senja utama penghasil bayangan lembut karakter & ring.
   - **2 Lampu Tiang Lapangan Hangat (`PointLight(0xFFE4B5)`) Statis** di sisi lapangan — **tidak ada** `PointLight` warna-warni yang berubah-ubah warna selama pertandingan.

---

## 5. Skema Kontrol Kontekstual Two-Way (Offense & Defense)

Kontrol dirancang kontekstual agar jumlah tombol minimal namun taktis saat menyerang maupun bertahan:

| Input | Saat **Offense** (Menguasai Bola) | Saat **Defense** (Tanpa Bola / Merebut) |
| :--- | :--- | :--- |
| **`W A S D` / Arrow** | Gerak 3D 360° & Dribble | Gerak 3D 360° & Shadow Guarding |
| **`Shift`** | Sprint (akselerasi *drive* / transisi) | Sprint (kejar & *closeout* penembak) |
| **`Spasi` (Tahan & Lepas)** | **Shot Timing Meter** (lepas di zona hijau) / Maju di Paint = **Kinetic Slam Dunk** | — *(fokus gerak / blok)* |
| **`J` / Klik Kanan** | **Offensive Push-Off** (buka ruang tembak) | **Kinetic Strike / Shoulder Check** (kurangi Guard → *Guard Break* & *Steal*) |
| **`K` / `C`** | **Dribble Dash** (*i-frame* & *Ankle Breaker* counter) | **Quick Lateral Step** (tutup jalur *drive*) |
| **`L` / `E`** | — | **Aerial Jump Block** (tepis tembakan / dunk di udara) |
| **`Q`** | **Signature Kinetic Overdrive** (saat Gauge `100%`) | **Defensive Overdrive** (saat Gauge `100%`, mis. Wembanyama / Luka) |
| **`Esc` / `H`** | Pause Menu (`Esc`) / Toggle Bar Panduan Kontrol (`H`) | Pause Menu (`Esc`) / Toggle Bar Panduan Kontrol (`H`) |

---

## 6. Target Performa & Simulasi

- **Fixed-Timestep Physics:** `60 Hz` (`1 / 60s`), dengan pengaman batas *delta* `Math.min(delta, 0.05)` dan *reset* pada `visibilitychange` agar fisika bola & karakter deterministik.
- **Framerate Cap:** Target stabil **Max 60 FPS** (berjalan mulus pada GPU terintegrasi laptop 1366×768 hingga 1920×1080 tanpa *thermal throttling*).
- **Zero-GC Runtime:** *Object pooling* untuk partikel VFX & pembersihan penuh `dispose()` untuk seluruh sumber daya WebGL saat berpindah layar.
