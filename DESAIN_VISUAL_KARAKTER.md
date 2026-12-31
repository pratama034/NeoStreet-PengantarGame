# Visualisasi & Desain Karakter 3D — Neo-Street Court 3D

Dokumen ini mendokumentasikan **bentuk anatomi 3D**, **hierarki tulang/sendi**, **material & tekstur**, **palet warna matte**, serta **sistem animasi biomekanik manusiawi** yang sudah tertanam di dalam `src/engine/CharacterRig.ts` dan `src/data/characters.ts` (versi **Clean Street v2.1+**).

---

## 1. Filosofi Visual ("Clean Street Matte")

Pada versi terbaru, karakter tidak lagi menggunakan aura neon menyilaukan atau geometri balok/tabung kaku. Desain karakter mengusung prinsip:

1. **Siluet Organik & Proporsi Nyata NBA:** Tinggi, lebar bahu, panjang lengan (*wingspan*), dan massa otot (*bulk*) setiap karakter mengikuti proporsi fisik aslinya (dari `1.88m` Stephen Curry hingga `2.24m` Victor Wembanyama).
2. **Material Kain Olahraga Matte:** Jersey, celana, dan trim menggunakan `MeshStandardMaterial` dengan `roughness: 0.85–0.86`, `metalness: 0.04–0.05`, bebas *emissive* berlebihan sehingga nyaman dilihat di bawah pencahayaan senja (`ACESFilmicToneMapping`).
3. **Cincin Lantai Minimalis:** Menggantikan aura neon tebal di sekeliling tubuh dengan **1 cincin lantai tipis** di bawah kaki (`opacity: 0.55`, warna aksen karakter). Cincin luar kedua hanya muncul saat **Overdrive / Lockdown** aktif (`opacity: 0.88`).

---

## 2. Arsitektur Bentuk Anatomi 3D Organik

Seluruh bagian tubuh dibangun secara prosedural di `src/engine/CharacterRig.ts`:

| Bagian Tubuh | Teknik Geometri 3D | Detail Visual |
| :--- | :--- | :--- |
| **Pelvis & Celana Basket** | `SphereGeometry` ter-skala + `CylinderGeometry` pinggang | Pinggul membulat organik dengan *waistband* elastis berwarna sekunder. |
| **Lumbar Spine (Perut)** | `CylinderGeometry` elips halus | Segmen tersendiri antara pinggul dan dada agar tubuh dapat menekuk & memuntir alami. |
| **Torso / Dada Atletis** | `BoxGeometry(8×10×6)` terdeformasi **Superellipse + V-Taper** | Menghilangkan sudut kotak: dada (*pectorals*) membusung halus, punggung melengkung, pinggang meruncing, bahu miring alami, plus **trapezius** & tali bahu jersey (`CapsuleGeometry`). |
| **Jersey & Nomor Punggung** | `CanvasTexture` (`512×640`, anisotropi `4`) | Pola *micro-mesh knit* bernapas, kerah V-neck, garis samping, teks **`NEO STREET`** di depan, **Nama Pemain** di belakang, serta nomor punggung tajam beroutline gelap. |
| **Kepala & Wajah** | `SphereGeometry(22×18)` terdeformasi rahang + fitur 3D | Rahang/dagu meruncing, hidung (`ConeGeometry`), telinga (`SphereGeometry`), bola mata & pupil, alis (`CapsuleGeometry`), dan gaya rambut melengkung (*fade dome* / keriting / janggut). |
| **Lengan & Tangan** | `LatheGeometry` berkontur otot + `SphereGeometry` bahu/siku | Bentuk *deltoid* → *biceps bulge* → siku ramping → *forearm* mengecil ke pergelangan. Telapak tangan bulat dengan **jempol** & **lengkungan jari** (*cup shape*) untuk memegang bola. |
| **Paha, Betis & Kaus Kaki** | `LatheGeometry` anatomis | Paha *quadriceps* tegas, celana basket melebar alami dengan *hem stripe*, pelindung lutut gelap, otot betis (*gastrocnemius*), serta kaus kaki basket putih `#E5E7EB` bergaris tim. |
| **Sepatu Basket Modern** | `CapsuleGeometry` memanjang + *ankle collar* | Siluet aerodinamis melengkung (bukan kotak bertumpuk), lengkap dengan *midsole/outsole* warna primer dan sayap aksen sekunder di sisi kiri-kanan. |

---

## 3. Hierarki Tulang & Sendi (Skeletal Rig)

Karakter menggunakan rantai *pivot* hierarkis lengkap yang meniru sendi tubuh manusia:

```mermaid
flowchart TD
    Root["root (Posisi & Arah Hadap Karakter)"] --> Ring["floorRingGroup (Cincin Lantai Minimalis)"]
    Root --> Pelvis["pelvisGroup (Posisi XYZ + Tilt/Twist/Bank)"]
    Pelvis --> Lumbar["spineLowerPivot (Tulang Belakang Bawah)"]
    Lumbar --> Chest["chestPivot (Dada / Counter-Rotation)"]
    Chest --> Neck["neckPivot (Leher)"]
    Neck --> Head["headPivot (Kepala + Look-At Tracking)"]

    Chest --> LClav["lClaviclePivot"] --> LSh["lShoulderPivot"] --> LEl["lElbowPivot"] --> LWr["lWristPivot"]
    Chest --> RClav["rClaviclePivot"] --> RSh["rShoulderPivot"] --> REl["rElbowPivot"] --> RWr["rWristPivot"] --> RHand["rHandAnchor (Titik Bola)"]

    Pelvis --> LHip["lHipPivot"] --> LKnee["lKneePivot"] --> LAnk["lAnklePivot"]
    Pelvis --> RHip["rHipPivot"] --> RKnee["rKneePivot"] --> RAnk["rAnklePivot"]
```

---

## 4. Sistem Animasi Biomekanik (12 State)

Animasi dihitung secara prosedural dengan **interpolasi eksponensial mulus** (`blendRate` 15–19), **kecepatan langkah sinkron dengan kecepatan lari asli (`setLocomotion`)**, dan **fisika sekunder**:

### A. Fitur Biomekanik Global
- **Hip-Chest Counter-Rotation:** Saat berlari, pinggul dan dada berputar berlawanan arah seperti manusia asli.
- **Velocity-Synced Gait Phase:** Siklus langkah kaki bertambah sesuai kecepatan horizontal nyata sehingga kaki tidak *skating* di lantai.
- **Turn Banking:** Dada dan pinggul sedikit miring ke dalam saat karakter berbelok tajam.
- **Landing Compression Spring:** Pegas teredam orde-2 (`springK = 140`, `springDamp = 16`) membuat lutut & pinggul menekuk otomatis meredam hentakan setelah mendarat dari *jump shot*, *dunk*, atau *block*.
- **Natural Head Look-At Tracking:** Leher dan kepala melirik alami ke arah bola atau ring dalam batas rotasi manusia (`±0.58 rad` yaw).

### B. Daftar 12 State Animasi

| State | Kategori | Ciri Gerakan Manusiawi |
| :--- | :--- | :--- |
| **`idle`** | Netral / Off-Ball | Napas dada naik-turun, perpindahan berat badan kiri-kanan (*weight shift*), lutut asimetris santai. Saat bergerak tanpa bola otomatis bertransisi ke *jogging/running gait*. |
| **`dribble`** | Offense | Membedakan pose diam (*triple-threat rhythm dribble* dengan lutut memompa) vs bergerak (langkah lari bawah + tangan kiri melindungi bola + **wrist flick** tangan kanan sinkron pantulan bola). |
| **`sprint`** | Transisi | *Forward lean*, ayunan lengan-kaki berlawanan fase, dorongan tumit-ke-ujung kaki (*heel-to-toe ankle*), dan pantulan vertikal ganda (*double-frequency bounce*). |
| **`jumpShot`** | Offense | *Gather dip* → lompatan vertikal → siku set-point tinggi → pelepasan lengan penuh dengan **gooseneck wrist snap** ke bawah dan kaki mengayun ringan di udara. |
| **`dunk`** | Offense | Lengkungan punggung ke belakang saat *cock-back* → lengan kanan *tomahawk* tinggi di atas kepala → *crunch* tubuh eksplosif ke bawah saat menghunjam ring + lutut ditekuk atletis di udara. |
| **`dash`** | Offense / Brawler | Posisi tubuh sangat rendah, bahu *weave*, langkah silang (*crossover burst*), dan kemiringan badan (*bank*). |
| **`strike`** | Offense / Defense | Tumpuan pinggul mendorong bahu kanan ke depan seperti *screen* / *shoulder check* dengan transfer berat badan ke kaki depan. |
| **`block`** | Defense | Lompatan vertikal tinggi kedua tangan terentang ke atas diikuti ayunan *swat* lengan kanan + putaran dada singkat. |
| **`stagger`** | Crowd Control | Keseimbangan tubuh goyah kiri-kanan, kepala terlempar ke belakang, kedua tangan terbuka lebar berusaha menyeimbangkan diri. |
| **`defensiveStance`** | Defense (v2.1) | Kuda-kuda rendah lebar, tangan kiri rendah mengintai dribble & tangan kanan tinggi mengganggu ruang tembak. Saat bergerak menyamping berubah menjadi **choppy lateral shuffle**. |
| **`closeoutSlide`** | Defense (v2.1) | Tangan kanan terangkat tinggi menutup pandangan penembak dengan langkah geser samping cepat. |
| **`whiffStumble`** | Defense (v2.1) | Tubuh condong jatuh ke depan saat tebakan *steal/block* meleset dengan ayunan tangan kehilangan keseimbangan. |

---

## 5. Katalog 6 Karakter Bintang NBA (Data Aktual Game)

### A. Proporsi Fisik & Tema Visual

| Karakter | No. | Tinggi (`heightScale`) | Wingspan (`armLength`) | Bahu / Bulk | Gaya Rambut & Aksesori Unik | Palet Matte (`Primary` / `Secondary` / `Shorts`) |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| **Stephen Curry** (*Quantum Chef*) | `#30` | `1.88m` (`0.94`) | `1.92m` (`0.95`) | `0.93` / `0.91` | `fade_curls` + **Shooting Sleeve** penuh lengan kanan berlist emas | `#1D4ED8` / `#EAB308` / `#172554` |
| **LeBron James** (*The Cyber King*) | `#23` | `2.06m` (`1.03`) | `2.14m` (`1.08`) | `1.15` / `1.16` | `short_beard` + **Gold Headband** beremblem ungu | `#6D28D9` / `#EAB308` / `#3B0764` |
| **Victor Wembanyama** (*Alien Zenith*) | `#1` | `2.24m` (`1.13`) | `2.44m` (`1.25`) | `0.96` / `0.89` | `tall_fade` + **Wrap-Around Sport Visor** melengkung | `#334155` / `#14B8A6` / `#0F172A` |
| **Anthony Edwards** (*Ant-Man Surge*) | `#5` | `1.93m` (`0.965`) | `2.06m` (`1.04`) | `1.05` / `1.05` | `braids_fade` + **Ankle Band** aksen *street lime* | `#0284C7` / `#84CC16` / `#082F49` |
| **Luka Dončić** (*Luka Magic*) | `#77` | `2.01m` (`1.005`) | `2.08m` (`1.03`) | `1.07` / `1.08` | `side_part` + **Athletic Armband** di lengan atas | `#BE123C` / `#E2E8F0` / `#4C0519` |
| **Giannis Antetokounmpo** (*Greek Titan*) | `#34` | `2.11m` (`1.055`) | `2.21m` (`1.15`) | `1.18` / `1.17` | `high_fade` + **Forearm Bracers** gelap beraksen emas | `#047857` / `#EAB308` / `#064E3B` |

### B. Ringkasan Statistik (Skala 1–100)

| Karakter | Arketipe | `2PT` | `Paint/Dunk` | `Speed` | `Dribble` | `Power` | `Guard` | `Defense` | `Reach` | `Steal` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Stephen Curry** | Perimeter Sniper | **98** | 75 | 93 | **97** | 64 | 68 | 76 | 72 | 84 |
| **LeBron James** | All-Rounder Juggernaut | 79 | 96 | 87 | 86 | 96 | 94 | 90 | 90 | 88 |
| **Victor Wembanyama** | Rim Guardian Titan | 83 | 93 | 75 | 82 | 84 | 79 | **99** | **99** | 86 |
| **Anthony Edwards** | Hyper-Slasher | 84 | 97 | **96** | 90 | 87 | 84 | 85 | 86 | **91** |
| **Luka Dončić** | Tactical Tempo Master | 95 | 85 | 78 | 95 | 86 | 93 | 80 | 82 | 80 |
| **Giannis Antetokounmpo** | Paint Crusher | 68 | **99** | 90 | 84 | **98** | **95** | 94 | 96 | 89 |

---

## 6. Pencahayaan Panggung Character Select

Di layar `CharacterSelect.tsx`, karakter ditampilkan di atas **pedestal beton gelap matte** (`#252B36`) dengan **penggaris kalibrasi tinggi (`1.80m – 2.30m`)** di sisi kiri belakang untuk memperlihatkan perbedaan tinggi asli tiap bintang NBA secara langsung:

- **1 Warm Overhead Studio Spotlight (`0xFFF3E0`)** sebagai sumber cahaya utama.
- **1 Cool-White Rim Light (`0xE2E8F0`)** di belakang kiri untuk menegaskan siluet bahu & otot.
- **1 Subtle Front Fill Light (`0xF8FAFC`)** agar detail nomor punggung dan ekspresi wajah tetap terbaca jelas tanpa menyilaukan mata.
- Perubahan karakter hanya mengubah aksen warna tipis pada **ring bezel pedestal**, bukan membanjiri seluruh ruangan dengan lampu neon.
