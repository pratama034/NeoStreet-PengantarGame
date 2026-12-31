# **PRODUCT REQUIREMENTS DOCUMENT (PRD) & GAME DESIGN DOCUMENT (GDD)**

NEO-STREET COURT 3D: CYBER-STREETBALL BRAWLER

**Metadata Dokumen**

* **Judul Proyek:** Neo-Street Court 3D  
* **Versi Dokumen:** 2.0 (Evolusi 3D Web Edition — Full Sub-CPMK 1–4)  
* **Genre:** 3D Urban Action-Sports / Streetball Brawler  
* **Platform Target:** Web Browser (Desktop & Laptop berbasis WebGL2 — Tanpa Instalasi)  
* **Gaya Visual:** Stylized 3D Cyberpunk Streetball (Neon PBR \+ Unreal Bloom)  
* **Alur Inti Permainan:** Mulai Game \-\> Pilih Karakter Bintang NBA \-\> Pertandingan Skor Tertinggi (Paint Area \= 1 Poin, Three-Point Arc \= 2 Poin)  
* **Target Audiens:** Remaja hingga Dewasa Muda (13–25 Tahun)

# **RINGKASAN EKSEKUTIF**

Neo-Street Court 3D adalah game web 3D bergenre Urban Action-Sports / Streetball Brawler yang memadukan intensitas pertarungan jalanan (*brawler*) dengan aturan skor basket jalanan nyata (*streetball*). Berbeda dari game brawler konvensional di mana pemenang ditentukan oleh siapa yang bertahan hidup terakhir (KO), kemenangan di Neo-Street Court 3D ditentukan oleh siapa yang mencetak poin tertinggi hingga waktu pertandingan berakhir. Pemain menggunakan manuver fisik dan energi kinetik (*shoulder check*, *kinetic steal*, *dribble dash*, *jump block*) bukan untuk menghabisi nyawa lawan, melainkan untuk memecah pertahanan (*Guard Break*), merebut penguasaan bola (possession), menciptakan ruang tembak, dan memasukkan bola ke ring basket.

Setiap pemain dapat memilih karakter yang terinspirasi dari 6 bintang NBA nyata papan atas saat ini (Stephen Curry, LeBron James, Victor Wembanyama, Anthony Edwards, Luka Dončić, dan Giannis Antetokounmpo), di mana masing-masing karakter memiliki proporsi tubuh 3D realistis, statistik khusus, jurus Kinetic Overdrive unik, serta tema desain visual dan pencahayaan arena yang beradaptasi secara dinamis mengikuti identitas karakter tersebut.

# **BAB I: ANALISIS KONSEP, GENRE, DAN KEBUTUHAN PENGGUNA (Sub-CPMK 1\)**

## **1.1 Konsep dan Karakteristik Permainan Digital (Indikator 1.1)**

Permainan digital (*digital game*) adalah sistem hiburan interaktif berbasis perangkat lunak yang memproses masukan pemain secara real-time di dalam lingkungan virtual berdasarkan seperangkat aturan formal untuk mencapai tujuan tertentu dengan hasil yang terukur. Neo-Street Court 3D memenuhi seluruh karakteristik fundamental permainan digital:

* **Interaktivitas (Interactivity):** Pemain memiliki kendali langsung secara real-time atas pergerakan 3D karakter (*dribble*, *sprint*, lompat, tembak, *dunk*, *dash*, *block*, dan *brawler tackle*) dengan umpan balik visual, fisika bola 3D, dan audio instan.  
* **Aturan Formal (Rules):** Sistem mengikat permainan pada aturan bola basket jalanan kompetitif—pembagian zona skor (Paint Area \= 1 poin, di luar garis Three-Point Arc \= 2 poin), batas waktu pertandingan (2 menit \+ Sudden Death Overtime jika seri), perpindahan penguasaan bola, serta aturan Guard/Stamina.  
* **Tantangan (Challenges):** Pemain harus menyeimbangkan ketepatan timing tembakan (*Shot Timing Meter*), manajemen stamina, penempatan posisi 3D terhadap lawan AI yang adaptif, dan waktu eksekusi pertahanan/serangan fisik agar bola tidak direbut.  
* **Sistem Skor dan Penghargaan (Scoring & Rewards):** Pencapaian pemain diukur secara objektif melalui papan skor pertandingan (1 PT / 2 PT), pengisian Kinetic Overdrive Gauge, Hype Streak Bonus, statistik pasca-pertandingan (Box Score), serta pembukaan tema arena/tier turnamen.

## **1.2 Klasifikasi dan Pemilihan Genre (Indikator 1.2)**

Neo-Street Court 3D mengusung genre hibrida **3D Urban Action-Sports / Streetball Brawler**. Pemilihan genre ini didasarkan pada evaluasi komparatif terhadap genre permainan digital lainnya:

| Genre | Fokus Mekanika Utama | Kelebihan | Keterbatasan untuk Visi Proyek | Kesesuaian |
| :---- | :---- | :---- | :---- | :---- |
| **Sports Simulation Murni** (cth. NBA 2K) | Simulasi statistik & aturan liga resmi yang sangat kompleks | Realistis dan mendalam | Tempo terlalu lambat, kurva belajar tinggi, berat dijalankan di Web Browser | Kurang Sesuai |
| **Pure Brawler / Fighting** (cth. Streets of Rage) | Kombo pukulan hingga HP lawan habis (KO) | Aksi cepat dan memuaskan | Tidak memiliki objektif olahraga/skor basket yang taktis | Sebagian Sesuai |
| **Platformer / Puzzle** | Lompatan presisi atau pemecahan logika statis | Mudah dikembangkan di web | Minim elemen kompetisi adrenalin (Agon) dan fantasi olahraga urban | Tidak Sesuai |
| **3D Action-Sports / Streetball Brawler (Pilihan)** | Integrasi pertarungan fisik cepat \+ mekanika skor basket 3D (1 PT / 2 PT) | Tempo cepat, mudah dipahami (*pick-up-and-play*), taktis, visual spektakuler di web 3D | Memerlukan balancing ketat antara aksi brawler dan akurasi tembakan | **Sangat Sesuai** |

**Alasan Pemilihan Genre:** Menggabungkan kecepatan aksi brawler (NBA Street / Streetball Arcade) dengan objektif skor basket nyata menciptakan diferensiasi pasar yang kuat. Aksi memukul/menabrak menjadi alat taktis untuk merebut bola dan membuka peluang mencetak poin, bukan sekadar bertarung tanpa tujuan olahraga.

## **1.3 Analisis Target Pengguna dan Riset Pasar (Indikator 1.3)**

* **Demografi Utama:** Remaja hingga dewasa muda berusia **13–25 tahun** (Generasi Z dan dewasa muda awal), khususnya pelajar/mahasiswa yang mengikuti budaya pop basket/NBA, aktif di komunitas olahraga kampus, serta gemar bermain game kompetitif berkecepatan tinggi.  
* **Tingkat Kemampuan (Skill Level):** Dirancang inklusif bagi pemain kasual (kontrol intuitif WASD \+ tombol aksi sederhana) sekaligus memiliki langit-langit keahlian tinggi (*high skill ceiling*) bagi pemain kompetitif melalui fitur Perfect Green Shot Release, Ankle-Breaker Dash, dan Timing Block.  
* **Profil Taksonomi Pemain (Bartle's Player Types):**  
  * **Killers (Dominasi & Kompetisi / Agon):** Termotivasi mengungguli skor lawan, mematahkan pergelangan kaki lawan (*ankle breaker*), memblok tembakan, dan mendominasi papan skor.  
  * **Achievers (Pencapaian & Progresi):** Termotivasi mencetak persentase tembakan sempurna, memecahkan rekor skor tertinggi, menguasai seluruh 6 karakter NBA, dan menaklukkan seluruh tier arena.

**Justifikasi Riset Pasar & Referensi Ilmiah:**

1. **Penetrasi Pasar Masif:** Sekitar 87–88% kelompok usia 13–24 tahun bermain game secara rutin sebagai aktivitas hiburan utama.  
2. **Kesesuaian Genre Kompetitif & Aksi:** Riset [L\&G Core Personas Report (Liquid and Grit)](https://www.liquidandgrit.com/wp-content/uploads/2020/06/Liquid-and-Grit-Core-Personas-Report.pdf) membuktikan kelompok usia 18–25 tahun merupakan demografi terbesar (40%) pada genre aksi-progresi dengan apresiasi tinggi terhadap mekanika agresif dan manuver cepat.  
3. **Validasi Kompetensi & Harga Diri Gen Z:** Studi akademis [Filipino Generation Z on Mobile Legends (IJIET)](https://www.ijiet.org/vol11/1538-AT021.pdf) membuktikan bahwa dorongan kompetensi (keinginan menang) dan kebanggaan atas performa permainan secara signifikan mendorong keterlibatan Generasi Z.  
4. **Keseimbangan Dinamis & Zona Flow:** Penelitian [Need Satisfaction Supportive Game Features (Self-Determination Theory)](https://selfdeterminationtheory.org/wp-content/uploads/2014/06/2012_PengLinPfeifferWinn_MP3.pdf) mengonfirmasi bahwa pemain dewasa muda membutuhkan kurva tantangan dinamis yang selaras dengan peningkatan refleks motorik mereka agar terus berada dalam Zona Flow.  
5. **Daya Tarik Budaya NBA & Akses Web Instan:** Menggunakan bintang NBA ikonik secara langsung membangun keterikatan emosional, sementara distribusi berbasis Web 3D menghilangkan hambatan unduhan besar (*zero-friction access*).

## **1.4 Identifikasi Kebutuhan Pengguna (Indikator 1.4)**

* **Permasalahan Pengguna:**  
  1. Game simulasi basket modern berukuran puluhan gigabyte, membutuhkan perangkat mahal, dan memiliki kontrol yang terlalu rumit untuk sesi bermain cepat (5–10 menit).  
  2. Game web kasual bertema basket umumnya terlalu datar (hanya melempar bola 2D statis tanpa duel fisik, tanpa karakter ikonik, dan tanpa kedalaman taktik).  
  3. Game brawler murni sering kali repetitif karena hanya mengandalkan pengurangan HP lawan tanpa variasi objektif strategis.  
* **Kebutuhan Spesifik yang Diselesaikan:**  
  1. Akses bermain 3D langsung di browser dengan kualitas visual bergaya modern dan responsif.  
  2. Pengalaman *Meaningful Play* di mana setiap aksi fisik (tekel, dash, blok) berdampak langsung pada peluang mencetak 1 poin atau 2 poin.  
  3. Keseimbangan *Flow Channel* yang memacu adrenalin melalui tembakan *clutch* di detik-detik akhir pertandingan.

## **1.5 Perumusan Tujuan Pengembangan Game (Indikator 1.5)**

1. Merancang dan membangun game web 3D **Neo-Street Court 3D** yang menggabungkan mekanika basket jalanan berbasis poin tertinggi (1 PT Paint Area, 2 PT Three-Point Arc) dengan elemen brawler kinetik.  
2. Menghadirkan alur permainan yang ringkas dan memuaskan: **Mulai Game \-\> Pilih Karakter NBA Kustom \-\> Pertandingan 3D \-\> Evaluasi Skor**.  
3. Menyajikan identitas visual 3D unik yang beradaptasi secara dinamis sesuai 6 karakter bintang NBA terkenal.  
4. Menghasilkan purwarupa fungsional berbasis teknologi web modern (Three.js \+ React \+ TypeScript) yang siap diuji dan dipresentasikan pada evaluasi akhir mata kuliah.

## **1.6 Penyajian Analisis Secara Sistematis (Indikator 1.6)**

Sintesis arsitektur kebutuhan game dirangkum dalam matriks **WHO–WHAT–WHY–HOW**:

| Dimensi Arsitektur | Rumusan Sistematis untuk Neo-Street Court 3D |
| :---- | :---- |
| **WHO (Target Pengguna)** | Remaja & dewasa muda (13–25 tahun), penggemar basket/NBA dan game kompetitif; dominasi tipe Bartle *Killers* & *Achievers*. |
| **WHAT (Kebutuhan Pengguna)** | Estetika *Sensation* (aksi cepat 3D) & *Challenge* (duel skor taktis), pengalaman *Meaningful Play*, dan kondisi psikologis *Flow*. |
| **WHY (Tujuan Game)** | Hiburan kompetitif murni (*Entertainment Game / Agon*) yang mudah diakses di web namun mendalam secara mekanika dan gaya. |
| **HOW (Solusi Desain)** | Purwarupa 3D Web berbasis Three.js dengan sistem skor 1 PT/2 PT, duel brawler perebutan bola, 6 karakter NBA bertema visual khusus, dan Shot Timing Meter. |

# **BAB II: PERUMUSAN KONSEP PERMAINAN DIGITAL (Sub-CPMK 2\)**

## **2.1 Perumusan Ide dan Konsep Dasar Game (Indikator 2.1)**

**Neo-Street Court 3D** berkonsep sebagai arena basket jalanan futuristik 1-lawan-1 (siap dikembangkan ke 2v2) di mana atletisme bintang NBA nyata digabungkan dengan teknologi kinetic streetwear. Pemain tidak sekadar memukul lawan hingga tumbang, melainkan bertarung memperebutkan bola basket berenergi kinetik untuk mencetak poin sebanyak-banyaknya ke ring lawan sebelum bel akhir berbunyi. Strategi memilih antara menusuk ke area dalam (Paint Area \= 1 poin dengan peluang lebih aman / dunk) atau menembak dari luar garis lengkung (Three-Point Arc \= 2 poin berisiko tinggi tetapi berhadiah ganda) menjadi inti ketegangan permainan.

## **2.2 Penentuan Tujuan dan Tema Permainan (Indikator 2.2)**

* **Visi Utama:** Menghadirkan sensasi *arcade streetball* 3D bergaya futuristik di browser yang menonjolkan keunikan gaya main bintang NBA nyata dengan kualitas visual penuh gaya.  
* **Pesan & Nilai:** Menggabungkan semangat kompetitif sehat, kreativitas gaya jalanan (*street culture*), pengambilan keputusan cepat di bawah tekanan, dan sportivitas dalam duel skor.  
* **Batasan Tema & Catatan Akademis (Scope & IP Disclaimer):**  
  * Fokus pada duel *half-court / full-court* intensitas tinggi berdurasi 2 menit agar ideal untuk sesi bermain web dan demo kuliah.  
  * Tidak menampilkan kekerasan berdarah; efek benturan fisik divisualisasikan secara bergaya melalui percikan energi kinetik neon, *stagger/guard break*, dan dorongan (*knockback*).  
  * *Catatan Lisensi Akademis:* Penggunaan nama dan persona pemain NBA nyata pada purwarupa ini ditujukan khusus untuk keperluan pembelajaran, riset desain, dan tugas kuliah non-komersial. Untuk rilis komersial di masa depan, diperlukan lisensi resmi NBA/NBPA atau adaptasi identitas orisinal.

## **2.3 Perancangan Storyline dan Alur Permainan (Indikator 2.3)**

* **Latar Cerita (Storyline):** Pada tahun 2089 di kota metropolis distopia **Neo-Metro**, liga basket profesional telah bertransformasi menjadi turnamen malam bawah tanah bergengsi bernama **The Neo-Street Circuit**. Di bawah pendar lampu neon dan hujan tipis kota, para legenda dan bintang basket terhebat dunia turun langsung ke lapangan aspal bersensor kinetik menggunakan perlengkapan *cyber-streetwear*. Tidak ada pelanggaran ringan di sini—hanya skor, gaya, dan dominasi lapangan. Pemain memilih sang jagoan untuk menantang rivalnya dan merebut gelar **King of the Neo-Court**.  
* **Struktur Alur Permainan (Game Flow):**  
  1. **Title / Start Screen:** Tampilan sinematik lapangan 3D neon berputar dengan kamera dinamis, logo bercahaya, dan tombol **PLAY NOW** (serta pilihan Mode: Quick Match / Street Circuit & Panduan Kontrol).  
  2. **Character Select Screen (Pemilihan Karakter):** Pemain memilih 1 dari 6 bintang NBA dan menentukan lawan AI (atau acak). Saat karakter disorot, panggung 3D, warna pencahayaan neon, efek partikel latar, dan panel statistik berubah seketika mengikuti tema karakter tersebut.  
  3. **Pre-Match Tip-Off (Intro Singkat 2 Detik):** Kamera menyorot kedua karakter berhadapan di tengah lapangan, papan skor menyala, bola dijatuhkan, pertandingan dimulai.  
  4. **Core Match Gameplay (2 Menit \+ Overtime):** Duel 3D mencetak poin (Paint \= 1 PT, Arc \= 2 PT) dengan integrasi brawler steal, dash, block, dan Kinetic Overdrive.  
  5. **Post-Match Results & Box Score:** Menampilkan pemenang berdasarkan skor tertinggi, rincian statistik (2PT Made/Att, 1PT Made/Att, Dunks, Steals, Blocks, Guard Breaks), peringkat performa (S/A/B/C), serta tombol **REMATCH** atau **PILIH KARAKTER**.

## **2.4 Perancangan Karakter Permainan (Indikator 2.4)**

Permainan menghadirkan **6 Playable Characters** yang diadaptasi dari bintang NBA terkenal saat ini, masing-masing dengan proporsi tubuh 3D realistis, arketipe gameplay, dan tema desain visual kustom:

| Karakter (Bintang NBA) | Julukan & Arketipe | Desain Visual & Palet Tema Kustom | Statistik Kunci (1–100) | Skill Brawler & Signature Overdrive |
| :---- | :---- | :---- | :---- | :---- |
| **Stephen Curry** (\#30) | *Quantum Chef* — Perimeter Sniper | **Electric Royal Blue & Solar Gold**; jersey cyber biru-emas, *sleeve* lengan bercahaya, sepatu low-top aura plasma, jejak bola pelangi biru-emas | 2PT Arc: 98, Speed: 92, Dribble: 97, Power: 68, Defense: 78 | **Ankle-Breaker Blink Dash** (membuat lawan terpeleset) & Overdrive: **Logo Quantum Rain** (tembakan 2 PT jarak super jauh dengan zona *green meter* melebar 2x lipat) |
| **LeBron James** (\#23) | *The Cyber King* — All-Rounder Juggernaut | **Imperial Purple & Crown Gold**; bodi atletis kekar, *headband* LED emas, pelindung bahu kinetik ungu-emas, aura mahkota energi | 2PT Arc: 84, Paint/Dunk: 96, Speed: 88, Power: 96, Defense: 90 | **Freight Shoulder Check** (benturan bahu kuat dengan *knockback* jauh) & Overdrive: **Tomahawk Shockwave** (dunk dari jarak jauh yang memicu gelombang kejut AoE) |
| **Victor Wembanyama** (\#1) | *Alien Zenith* — Rim Guardian Titan | **Obsidian Chrome & Alien Emerald Cyan**; postur paling tinggi & rentang lengan terpanjang di 3D, visor neon tipis, sepatu high-tech perak-hijau | 2PT Arc: 85, Paint/Dunk: 94, Reach/Block: 99, Speed: 82, Power: 86 | **Zero-G Long-Arm Swat** (radius blok & steal terluas di game) & Overdrive: **Sky-Piercer Slam** (lompatan anti-gravitasi yang tidak dapat diblok lawan) |
| **Anthony Edwards** (\#5) | *Ant-Man Surge* — Hyper-Slasher | **Arctic Neon Blue & Cyber Lime**; gaya eksplosif agresif, jaket *sleeveless* taktis biru-hijau neon, kilatan petir di pergelangan kaki | 2PT Arc: 86, Paint/Dunk: 97, Speed: 96, Power: 89, Defense: 87 | **Blitz Tackle** (serbuan cepat untuk mencuri bola saat transisi) & Overdrive: **Posterizer Thunder** (dunk berkecepatan supersonik yang langsung menghancurkan Guard lawan) |
| **Luka Dončić** (\#77) | *Luka Magic* — Tactical Tempo Master | **Crimson Pulse & Cyber Ice White**; gaya santai namun mematikan, *armband* merah neon, sepatu futuristik putih-merah, efek distorsi ruang saat *step-back* | 2PT Arc: 95, Dribble: 95, Power: 87, Guard: 93, Speed: 80 | **Heavy Step-Back Push** (mendorong lawan sedikit ke belakang untuk menciptakan ruang tembak bersih) & Overdrive: **Magic Time-Warp** (memperlambat gerakan lawan selama 2,5 detik saat menembak) |
| **Giannis Antetokounmpo** (\#34) | *Greek Titan* — Paint Crusher | **Emerald Forest & Volt Gold**; bahu bidang & atletis, *cyber-bracer* hijau-emas berkilau, jejak petir zamrud saat berlari menerobos | 2PT Arc: 72, Paint/Dunk: 99, Power: 98, Speed: 91, Defense: 95 | **Euro-Step Ram** (menerobos benturan lawan tanpa kehilangan bola) & Overdrive: **Thunder Euro-Slam** (dunk menerjang area Paint yang menghempaskan lawan keluar garis) |

**Non-Player Characters (NPC):**

* **Cyber-Announcer (V-Mic):** Suara komentator bergaya *streetball* (teks kilat & efek audio) yang merespons momen dramatis ("FROM DOWNTOWN — \+2\!", "GUARD BROKEN\!", "CLUTCH TIME\!").  
* **Neo-Street Crowd:** Penonton bergaya siluet/low-poly cyberpunk di balik pagar kawat arena yang bersorak dan melompat secara otomatis ketika terjadi dunk atau tembakan 2 poin.

## **2.5 Perancangan Environment / Lingkungan Permainan (Indikator 2.5)**

Arena utama adalah **Neo-Metro Rooftop & Alley Court** dalam ruang 3D penuh:

* **Tata Letak Lapangan 3D:** Lapangan aspal basah dengan garis-garis LED tertanam di lantai. **Area Paint (Inside the Arc)** berpendar warna *warm amber/cyan* yang secara visual menandakan zona **1 Poin**, sedangkan area di belakang **Garis Three-Point Arc** berpendar garis neon tegas yang menandakan zona **2 Poin** (garis menyala lebih terang saat pemain penguasa bola menginjak zona 2 poin).  
* **Ring Basket 3D Interaktif:** Papan pantul (*backboard*) kaca akrilik berbingkai LED, ring besi dengan pegas lentur saat di-dunk, dan jaring 3D yang bergetar saat bola masuk (*swish*).  
* **Pencahayaan Adaptif Dinamis:** Lampu sorot arena, papan reklame holografik latar belakang (*NEON ARCADE*, *STREET CIRCUIT*), dan pantulan genangan air di sudut lapangan berubah aksen warnanya mengikuti warna tema karakter yang sedang memimpin skor atau mengaktifkan Overdrive.  
* **Interaksi Karakter & Lingkungan:** Setiap langkah *sprint* dan *dash* memercikkan partikel energi di aspal; benturan keras dan dunk mengguncang kamera dan menyorot lantai di bawah ring.

## **2.6 Integrasi Konsep Keseluruhan (Indikator 2.6)**

Seluruh elemen **Storyline** (Turnamen Neo-Street Circuit 2089), **Karakter** (6 bintang NBA dengan arketipe & tema warna kustom), dan **Environment** (Arena 3D dengan sensor lantai 1 PT / 2 PT yang bereaksi terhadap karakter) menyatu menjadi pengalaman yang konsisten. Tidak ada elemen visual yang sekadar dekorasi: garis lantai memandu keputusan skor, desain karakter mencerminkan gaya mainnya, dan pencahayaan arena memperkuat drama perebutan poin tertinggi.

# **BAB III: PERANCANGAN KOMPONEN PERMAINAN DIGITAL (Sub-CPMK 3\)**

## **3.1 Perumusan Gameplay dan Game Mechanics (Indikator 3.1)**

**Aturan Utama & Sistem Skor (Win Condition):**

* **Durasi Pertandingan:** 2 Menit (120 detik) per pertandingan. Jika skor imbang saat waktu 00:00, pertandingan otomatis berlanjut ke **Sudden Death Overtime** (siapa yang mencetak poin pertama langsung menang).  
* **Sistem Poin Streetball:**  
  * **Paint Area / Di Dalam Garis Arc \= \+1 Poin** (mencakup Layup, Close Shot, Mid-Range dalam arc, dan Slam Dunk).  
  * **Three-Point Arc / Di Luar Garis Arc \= \+2 Poin** (mencakup Jump Shot & Fadeaway dari belakang garis lengkung neon).  
* **Kondisi Kemenangan:** Pemain dengan **skor tertinggi** saat waktu habis dinyatakan sebagai pemenang.

**Mekanika Hibrida Basket \+ Brawler (Core Mechanics):**

1. **Movement & Dribble 3D:** Pergerakan 360 derajat berbasis kamera (WASD / Arrow Keys) dengan animasi pantulan bola sinkron di tangan karakter.  
2. **Skill-Based Shot Timing Meter (Tahan & Lepas Spasi / Klik Kiri):** Saat menembak, muncul bar lengkung neon di samping karakter. Melepas tombol di zona **Green Sweet Spot** menghasilkan *Perfect Release* (peluang masuk sangat tinggi \+ efek api/neon), terlalu cepat/lambat menurunkan akurasi tergantung atribut karakter dan jarak penjagaan lawan.  
3. **Kinetic Slam Dunk:** Jika pemain memegang bola di dekat area Paint sambil menekan Sprint \+ Shoot, karakter melompat tinggi dalam lintasan 3D menuju ring untuk melakukan Dunk (+1 Poin \+ tambahan \+25% Kinetic Overdrive \+ efek kejut).  
4. **Brawler Combat (Pertahanan & Perebutan Bola):**  
   * **Kinetic Strike / Shoulder Check (Tombol J / Klik Kanan):** Digunakan saat bertahan untuk menghantam penguasa bola (mengurangi Guard Bar lawan dan berpeluang memicu **Steal**), atau saat menyerang untuk mendorong bek lawan agar mundur menciptakan ruang tembak.  
   * **Guard Break (Stagger):** Setiap karakter memiliki **Guard Bar** (bukan HP kematian). Jika Guard habis terkena serangan brawler bertubi-tubi, karakter mengalami *Stagger* selama 1,2 detik dan otomatis menjatuhkan bola agar bisa direbut lawan. Setelah itu Guard langsung pulih 100%.  
   * **Dribble Dash / Ankle Breaker (Tombol Shift / K):** Manuver menghindar cepat (*invincibility frame* singkat) meninggalkan jejak neon karakter. Jika dieksekusi tepat saat lawan menerjang, memicu **Ankle Breaker** (lawan terpeleset 1 detik \+ bonus Overdrive).  
   * **Jump Block (Tombol L / E saat bertahan):** Lompatan vertikal untuk menepis bola tembakan atau menggagalkan Dunk lawan di udara.  
5. **Kinetic Overdrive (Tombol Q / R saat Gauge 100%):** Mengaktifkan aura penuh warna karakter dan memicu jurus tanda tangan (Signature Overdrive) selama satu penguasaan bola.

**Penerapan Kerangka MDA:**

* *Mechanics:* Fisika parabola bola 3D, deteksi zona radius 1 PT / 2 PT, Guard Break steal, Shot Meter, Overdrive Gauge.  
* *Dynamics:* Duel tarik-ulur *risk-reward* (memaksakan tembakan 2 PT yang berisiko diblok vs menerobos Paint untuk 1 PT yang aman), pertarungan psikologis *feint* dan *ankle breaker*, serta ketegangan *comeback* di 20 detik terakhir.  
* *Aesthetics:* *Sensation* (efek neon 3D, dunk keras, swish jaring), *Challenge* (akurasi tembakan & duel AI), dan *Fantasy* (menjadi bintang NBA cyber-streetball).

## **3.2 Perancangan Struktur Level dan Progression (Indikator 3.2)**

Untuk menjaga pemain selalu berada di **Zona Flow** (seimbang antara *Player Skill* dan *Game Challenge*), permainan menyediakan 2 mode dengan struktur tier bertahap:

1. **Quick Match (Bebas):** Pemain memilih karakter sendiri, memilih lawan AI, dan tingkat kesulitan (*Rookie*, *Pro*, *All-Star*).  
2. **Street Circuit (3 Tier Progresi Arena):**  
   * **Level 1 — Neon Alley (Tier Rookie):** AI bermain konservatif, jarang melakukan *block* dan *steal*, cocok bagi pemain baru untuk menguasai *Shot Timing Meter* dan kontrol 3D.  
   * **Level 2 — Uptown Foundry (Tier Pro):** Pencahayaan industrial oranye-ungu; AI mulai membaca pola tembakan 2 PT, melakukan *shoulder check* saat pemain terlalu lama men-dribble, dan aktif menembak dari luar garis.  
   * **Level 3 — Apex Skyline Rooftop (Tier Neo-Legend):** Puncak gedung pencakar langit dengan hujan neon; AI bermain agresif menggunakan *Ankle Breaker*, *Jump Block*, dan memanfaatkan *Signature Overdrive* secara strategis.

## **3.3 Penentuan Gaya Grafis dan Visual (Indikator 3.3)**

* **Art Style:** **Stylized 3D Cyberpunk Streetball** — memadukan bentuk karakter 3D bergaya semi-realistis/stylized yang proporsional (perbedaan tinggi badan nyata antar bintang NBA terlihat jelas, seperti Victor Wembanyama yang menjulang dibanding Stephen Curry yang lincah) dengan material PBR (*Physically Based Rendering*) dan aksen *emissive neon* menyala.  
* **Post-Processing:** Menggunakan `UnrealBloomPass` di Three.js untuk menghasilkan pendar neon autentik pada garis lapangan 1 PT/2 PT, bola kinetik, aura karakter, dan lampu kota latar belakang.  
* **Adaptive Character Visual Theme:** Setiap karakter memiliki konfigurasi tema warna primer, warna sekunder, gaya sepatu/aksesoris neon, dan warna partikel yang langsung diterapkan ke UI Character Select serta sorotan arena.  
* **Kebutuhan Aset 3D & VFX:**  
  * Model Arena 3D (lantai lapangan bertekstur aspal reflektif, 2 ring basket \+ jaring, pagar kawat, gedung skyline neon, papan skor LED).  
  * Articulated 3D Character Rig (kepala, torso, lengan atas/bawah, tungkai, jersey bernomor punggung, sepatu cyber, aksesoris unik tiap bintang NBA).  
  * Bola basket 3D dengan tekstur panel dan *trail* cahaya energi saat dilempar/di-dunk.  
  * Sistem Partikel 3D (percikan *swish*, ledakan gelombang kejut *dunk*, kilatan *ankle breaker*, dan jejak *dash*).

## **3.4 Perancangan Elemen Audio (Indikator 3.4)**

Audio dibangun secara hibrida/prosedural menggunakan **Web Audio API** (sehingga 100% langsung berfungsi di browser tanpa risiko aset audio gagal dimuat):

* **Musik Latar (Dynamic BGM):** Ketukan *Cyber-Hip-Hop / Synthwave Trap* berirama 105 BPM yang secara dinamis mempercepat tempo dan menambah lapisan *synth bass* pada 30 detik terakhir (*Clutch Time*).  
* **Efek Suara (SFX) Inti:**  
  * Pantulan bola (*dribble thump*) sinkron dengan animasi lantai.  
  * Suara jaring bersih (*crisp net swish*) saat tembakan masuk mulus, vs dentingan besi (*rim clank*) saat meleset.  
  * Ledakan bass dalam (*rim-shattering boom*) saat Slam Dunk.  
  * Efek benturan kinetik (*cyber impact punch*), desingan cepat (*dash whoosh*), dan suara peluit/bel akhir (*arcade buzzer*).  
* **Suara Ambien (Ambience):** Gumaman keramaian penonton jalanan yang volumenya melonjak (*crowd roar*) sesaat setelah pemain mencetak 2 poin atau melakukan blok spektakuler.

## **3.5 Perancangan User Interface / UI Game (Indikator 3.5)**

Antarmuka dirancang modern, bersih, berestetika *broadcast sports \+ cyberpunk* (menggunakan React \+ Tailwind CSS di atas kanvas 3D):

1. **Main Menu (Title Screen):** Latar kanvas 3D arena yang hidup di belakang layar; judul **NEO-STREET COURT 3D** dengan efek *glow*, tombol utama **START GAME**, pilihan Mode, dan tombol pengaturan Audio/Kontrol.  
2. **Character Select Screen:**  
   * Sisi Kiri: Daftar 6 kartu bintang NBA dengan potret/badge nomor punggung dan warna tema masing-masing.  
   * Tengah: **3D Interactive Character Showcase** (karakter terpilih berdiri di panggung neon 3D dan melakukan animasi *idle* berputar).  
   * Sisi Kanan: Nama, Julukan, Arketipe, Grafik Statistik (2PT Arc, Paint/Dunk, Speed, Power, Defense), deskripsi Signature Overdrive, pemilih Lawan AI, dan tombol besar **START MATCH**.  
3. **In-Game Broadcast HUD:**  
   * Atas Tengah: Papan Skor bergaya siaran TV NBA futuristik (Nama & Warna Karakter Pemain vs Lawan, Skor Besar, Timer Mundur 02:00, Indikator Penguasaan Bola).  
   * Bawah Kiri & Kanan: Panel karakter pemain & lawan (Guard/Stamina Bar, Kinetic Overdrive Gauge 0–100% dengan indikator tombol Q saat penuh).  
   * Dinamis di Arena: Lencana zona aktif (**\+1 PT PAINT** atau **\+2 PT ARC**), **Shot Timing Meter** melengkung saat tombol tembak ditahan, dan *floating callout* ("SWISH \+2\!", "DUNK \+1\!", "GUARD BREAK\!", "BLOCKED\!").  
   * Bawah Tengah (minimalis): Pengingat tombol kontrol (*Control Bar*) yang dapat disembunyikan.  
4. **Post-Match Box Score Screen:** Banner pemenang, skor akhir, tabel perbandingan statistik kedua pemain, tombol **PLAY AGAIN** dan **CHANGE CHARACTER**.

## **3.6 Penentuan Teknologi dan Game Engine (Indikator 3.6)**

Proyek ini menggunakan arsitektur **Modern 3D Web Stack** yang dirancang khusus agar sangat optimal dikembangkan di **Antigravity IDE** dan berjalan mulus di browser:

| Komponen Teknologi | Pilihan Utama | Justifikasi Teknis |
| :---- | :---- | :---- |
| **3D Rendering Engine** | **Three.js (WebGL2)** \+ `EffectComposer` & `UnrealBloomPass` | Standar industri web 3D, kontrol penuh atas kamera, pencahayaan PBR, animasi prosedural, dan efek Bloom neon dengan ukuran *bundle* ringan. |
| **UI & State Framework** | **React 18 \+ TypeScript \+ Tailwind CSS** | Memisahkan layar menu, Character Select, dan HUD bergaya modern dari *game loop* 3D 60 FPS secara bersih dan *type-safe*. |
| **Build Tool & Dev Server** | **Vite** | *Hot Module Replacement* (HMR) super cepat untuk iterasi desain & *testing* instan di Antigravity IDE. |
| **Physics & Gameplay Loop** | **Custom Arcade 3D Physics Engine (TypeScript)** | Fisika parabola tembakan basket, pantulan ring/backboard, dan hitbox brawler lebih presisi, deterministik, serta jauh lebih ringan dibanding memuat *physics engine* berat untuk game arkade. |
| **Audio Engine** | **Web Audio API (Procedural Synth & SFX)** | Nol ketergantungan file eksternal, latensi sangat rendah, dan dapat beradaptasi secara *real-time* mengikuti skor/waktu. |
| **Deployment Target** | **Web Browser (Chrome/Edge/Firefox) via Vercel / GitHub Pages** | Dosen penguji dan pemain dapat langsung membuka tautan game tanpa instalasi. |

## **3.7 Integrasi Komponen Game (Indikator 3.7)**

Seluruh komponen terhubung melalui arsitektur berbasis *event* yang terpisah rapi:

* **Core Game Engine (`GameEngine.ts`)** menjalankan *fixed-timestep loop* 60 FPS yang memperbarui Input \-\> Pergerakan & Fisika Bola 3D \-\> Sistem Brawler & Guard \-\> Deteksi Skor 1 PT/2 PT \-\> AI Opponent \-\> Animasi Rig 3D & VFX.  
* **State Bridge (Callback / Store)** mengirimkan snapshot ringan (skor, waktu, guard, overdrive, zona aktif, event callout) ke **React HUD** tanpa membebani proses rendering 3D.  
* **Audio Manager (`AudioManager.ts`)** mendengarkan event langsung dari *GameEngine* untuk memicu SFX dan menaikkan intensitas musik secara sinkron.

# **BAB IV: PENYUSUNAN GAME DESIGN DOCUMENT (GDD) & PRD PRODUKSI (Sub-CPMK 4\)**

## **4.1 Struktur GDD & PRD Standar Industri (Indikator 4.1)**

Dokumen ini disusun mengintegrasikan standar **Game Design Document (GDD)** (visi kreatif, mekanika, karakter, dunia, visual, audio) dan **Product Requirements Document (PRD)** (spesifikasi fungsional, alur pengguna, arsitektur teknis, kriteria penerimaan/QA) dalam satu cetak biru tunggal yang langsung dapat dieksekusi oleh tim pengembang maupun agen AI di Antigravity IDE.

## **4.2 – 4.5 Ringkasan Pendokumentasian Terpadu (Indikator 4.2 s.d. 4.5)**

Sebagai panduan cepat produksi, seluruh spesifikasi dari BAB I hingga BAB III diringkas dalam matriks implementasi MVP (*Minimum Viable Product*):

| Modul | Cakupan Wajib MVP (Siap Demo Evaluasi) | Kriteria Sukses |
| :---- | :---- | :---- |
| **Alur & UI** | Main Menu \-\> Character Select 3D \-\> Match 3D \-\> Post-Match Box Score | Navigasi tanpa *error*, tema warna UI berubah sesuai karakter terpilih |
| **Roster Karakter** | 6 Bintang NBA 3D (Curry, LeBron, Wemby, Ant-Man, Luka, Giannis) | Perbedaan postur, warna jersey/aura, statistik, dan Signature Overdrive terasa nyata |
| **Basket & Skor** | Dribble, Shot Timing Meter, Dunk, Zona Paint (+1 PT), Zona Arc (+2 PT), Timer 2:00 \+ Overtime | Skor bertambah akurat sesuai posisi kaki penembak saat bola dilepas |
| **Brawler Action** | Shoulder Check/Steal, Guard Bar & Stagger, Dribble Dash/Ankle Breaker, Jump Block, Overdrive | Aksi fisik berhasil merebut bola & membuka ruang tanpa membuat game terasa kacau |
| **AI Opponent** | Finite State Machine (Offense: Drive/Shoot/Dash; Defense: Guard/Steal/Block) | AI mampu mencetak poin 1 PT & 2 PT serta merespons aksi pemain |
| **Visual & Audio** | Three.js 3D Court \+ UnrealBloomPass \+ VFX \+ Web Audio API BGM/SFX | Berjalan stabil minimal 50–60 FPS di laptop standar dengan audio responsif |

## **4.6 Pendokumentasian Teknologi & Arsitektur Kode Produksi (Indikator 4.6)**

**Struktur Direktori Proyek (Antigravity Ready):**

* `src/data/characters.ts` — Definisi lengkap 6 karakter NBA (statistik, proporsi 3D, palet warna hex, nama & parameter Signature Overdrive).  
* `src/engine/GameEngine.ts` — Orkestrator scene Three.js, kamera dinamis, pencahayaan adaptif, `UnrealBloomPass`, dan *game loop*.  
* `src/engine/CourtBuilder.ts` — Generator lapangan 3D neon (lantai aspal reflektif, garis LED 3-Point Arc & Paint Area, 2 Ring Basket 3D \+ jaring, gedung skyline, penonton).  
* `src/engine/CharacterRig.ts` — Generator model 3D karakter artikulasi berbasis proporsi pemain NBA \+ sistem animasi prosedural (idle, dribble, sprint, jump shot, dunk, dash, shoulder check, block, stagger).  
* `src/engine/BallPhysics.ts` — Simulasi fisika 3D bola basket (dribble terikat tangan, lintasan parabola tembakan berbasis akurasi & *shot meter*, tumbukan papan pantul/ring, dan deteksi *swish/score*).  
* `src/engine/CombatSystem.ts` — Logika Guard Bar, Shoulder Check/Steal, Stagger, Dribble Dash (i-frames & Ankle Breaker), Jump Block, dan aktivasi Kinetic Overdrive.  
* `src/engine/AIOpponent.ts` — Finite State Machine AI dengan 3 tingkat kesulitan (Rookie, Pro, Neo-Legend).  
* `src/engine/VFXManager.ts` — Partikel neon 3D, jejak bola, gelombang kejut dunk, dan *camera shake / hitstop*.  
* `src/audio/AudioManager.ts` — Web Audio API synthesizer untuk BGM dinamis & seluruh efek suara.  
* `src/components/` — `TitleScreen.tsx`, `CharacterSelect.tsx`, `MatchHUD.tsx`, `BoxScoreModal.tsx`, `ControlsOverlay.tsx`.

**Logika Inti Deteksi Zona Skor:**

* Hitung jarak horizontal 2D `(x, z)` pemain terhadap pusat ring basket target saat bola dilepaskan (*release point*).  
* Jika `jarak >= RADIUS_THREE_POINT_ARC` (misal 6,75 unit skala lapangan), nilai tembakan dicatat sebagai **2 Poin** (`shotValue = 2`).  
* Jika `jarak < RADIUS_THREE_POINT_ARC` (termasuk di dalam kotak Paint Area dan seluruh jenis Dunk/Layup), nilai tembakan dicatat sebagai **1 Poin** (`shotValue = 1`).

## **4.7 Integrasi Akhir, Validasi Kualitas & Rencana Playtesting (Indikator 4.7)**

Sesuai metodologi purwarupa (*Ideasi \-\> Bangun \-\> Uji \-\> Iterasi*), pengujian dilakukan melalui:

1. **Functional & Edge-Case Testing:** Memastikan bola tidak pernah keluar arena permanen (auto-reset/check-ball), skor tidak terhitung ganda pada satu tembakan, timer berhenti tepat di 00:00, dan *Overtime* aktif jika skor seri.  
2. **Playtesting Pengguna (*Tissue Playtesters*):** Menguji game bersama 5–10 mahasiswa (usia 18–23 tahun, campuran pemain basket & gamer kasual) untuk mengevaluasi kejelasan *Shot Timing Meter*, keseimbangan antara mencetak 1 PT vs 2 PT, serta kepuasan *game feel* saat melakukan *steal* dan *dunk*.  
3. **Performance Check:** Memastikan konsumsi memori WebGL dibersihkan (`dispose()`) saat berganti layar dan FPS stabil di atas 50 FPS pada perangkat tanpa GPU diskrit.

## **4.8 Panduan Presentasi dan Evaluasi Final Project (Indikator 4.8)**

Struktur presentasi 10 menit di hadapan dosen penguji:

1. **Menit 0–2 (Konsep & Riset — BAB I):** Paparkan masalah game basket web saat ini, target audiens 13–25 tahun (Bartle Killers/Achievers), dan validasi 3 jurnal ilmiah.  
2. **Menit 2–4 (Desain & Inovasi — BAB II & III):** Jelaskan keunikan sistem hibrida *Brawler-to-Score* (Paint 1 PT, Arc 2 PT) dan bagaimana desain 3D arena beradaptasi mengikuti 6 bintang NBA.  
3. **Menit 4–8 (Live Demo Purwarupa Web 3D):** Tunjukkan alur lengkap langsung di browser: Main Menu \-\> ganti beberapa karakter di Character Select 3D untuk menunjukkan perubahan tema warna & postur \-\> mainkan 1 pertandingan penuh (demonstrasikan *dribble dash*, *shoulder check steal*, tembakan 2 PT, *dunk* 1 PT, dan *Signature Overdrive*) \-\> tampilkan layar Box Score.  
4. **Menit 8–10 (Arsitektur Teknis & Tanya Jawab — BAB IV):** Tunjukkan struktur kode modular Three.js \+ React \+ TypeScript, hasil *playtesting*, serta kesiapan rencana pengembangan lanjutan (mode multiplayer online 2v2).

