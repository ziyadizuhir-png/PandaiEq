# Apa yang boleh dipindahkan kepada IEM?

Rujuk [matriks](03_Evidence_Matrix.csv) untuk status dan [bibliografi](11_References.md) untuk tahap akses. Bukti paling dekat dengan aplikasi ialah ujian IE pada pemasangan tetap. Kesimpulan daripada audiometri, HATS, pembesar suara dan headphone terbuka memerlukan ujian perantara.

## WP01 · Persepsi dan aras

[ISO 226:2023](https://www.iso.org/standard/83117.html) membandingkan pure tone dalam medan bebas frontal. Equal loudness bertanya SPL apa yang menyamakan sensasi pada dua frekuensi. Neutrality memerlukan rujukan akustik dan konteks pembiakan. Jika kontur itu diterbalikkan terus, perbezaan sensitiviti normal dan transfer telinga boleh masuk dua kali. Ulang pilot pada dua aras selesa yang dikalibrasi dan modelkan interaksi aras × control.

[Moore, Peters & Glasberg](https://pubmed.ncbi.nlm.nih.gov/2380441/) menggunakan notched noise pada 100–800 Hz dengan dua aras masker. Ketaksimetrian filter berubah dengan aras. ERB merumus lebar filter pendengaran melalui luas setara. Q digital menentukan bentuk EQ. Critical band bergantung pada tugas masking. Tiada persamaan satu-ke-satu antara ketiganya. Boost sempit dalam masker padat mungkin kurang jelas daripada perubahan luas pada harmonik terdedah. Hipotesis ini perlu diuji dengan bandwidth, aras dan bahan yang dikawal. Ujian itu tidak menetapkan JND Air.

Timbre juga bergantung pada onset, envelope dan nisbah harmonik. Adaptasi boleh mengubah titik rujukan sepanjang sesi. Imbang urutan, ukur perubahan rating awal–akhir dan fatigue secara berasingan. Tiada asas untuk menyamakan langkah UI 0.5 dB dengan JND umum. Untuk slope, beza 0.1 dB/oct merentasi hampir sepuluh octave menghasilkan beza hujung sekitar 1 dB, namun pendengar mungkin tidak menerima kedua-dua hujung itu.

## WP02–03 · Bukti yang bercanggah dengan satu target universal

[Olive et al.](https://aes.org/publications/elibrary-page/?id=19275) melaporkan korelasi model 0.91 pada rating IE dengan ciri magnitud, sisihan piawai dan slope relatif kepada Harman. Abstrak merujuk 71 pendengar dan 30 model. Korelasi agregat tidak menentukan kesukaan seseorang, naturalness atau prestasi pada rig baharu. Ketidakpastian ramalan individu tidak diperoleh.

[Olive 2024, §3–4](https://aes.org/publications/elibrary-page/22696.pdf) membandingkan lima target dengan satu IE, semakan leakage MEMS, convolution minimum phase dan loudness matching. Tiga program, dua ulangan, 32 pekerja Harman umur 21–50, 27 terlatih, 25 lelaki. SoundGuys dan Har2019 teratas, DF asal terakhir. Dua kelompok eksploratori 72/28% berbeza dalam imbangan bass dan treble. Keahlian kelompok bergantung pada sampel dan calon target. Jangan tetapkan prior populasi daripada nisbah ini. Penulis dan sampel berkaitan Harman, replikasi bebas diperlukan. Kajian tidak membandingkan kedua-dua fail DF projek atau mengukur naturalness. Lihat [kajian rig](13_IEM_Reference_Comparative_Study.md).

## WP04–07 · Dari label ke eksperimen

|Control|Petunjuk audio yang dicadangkan|Punca kekeliruan|
|---|---|---|
|Tilt|imbangan keseluruhan pada petikan broadband|bass dan aras|
|Bass|fundamental kick dan bass berbanding overtone|seal dan kompresi|
|Warmth|badan suara rendah atau cello|proximity effect mikrofon|
|Vocals|kehadiran vokal berbanding iringan|gitar juga berkongsi band|
|Clarity|attack dan artikulasi|sibilance, hi-hat|
|Air|ekor cymbal dan ambience|bandwidth codec, fit dan pendengaran|

Jadual ini hipotesis operasi. [DFMod dalam kajian AES](https://aes.org/publications/elibrary-page/22696.pdf) menggunakan shelf 125 Hz dengan perubahan lain serentak. Ia tidak mengasingkan optimum 105 Hz. Asal pertama 105 Hz belum disahkan. Banding 80/105/125 Hz pada gain plateau sama, kemudian padankan loudness. Uji lima lawan enam control melalui tugas pemulihan timbre. Kekalkan pusat tetap untuk repeatability sehingga perubahan adaptif mengurangkan kesilapan pada lagu baharu. [Keputusan numerik](07_Experimental_Results.md) mengukur pertindihan sahaja.

[Lindgren](https://pubmed.ncbi.nlm.nih.gov/2336535/) melihat repeatability threshold ER-3A setanding TDH pada 13 peserta, lima ulangan setiap jenis sehingga 8 kHz. Ini menentang anggapan bahawa semua insert semestinya tidak stabil. [Dirks et al.](https://pubmed.ncbi.nlm.nih.gov/8290304/) membandingkan tiga teknik meletak probe. Kedudukan probe dan kedalaman nozzle ialah dua pemboleh ubah berlainan. [Dean & Martin](https://pubmed.ncbi.nlm.nih.gov/11200189/) menguji occlusion pada 20 orang dengan bone conduction. Hasilnya tidak menyokong arahan memasukkan IEM sedalam mungkin atau boost LF tetap.

## WP08–11 · Kaedah dan inferens

STFT memberi resolusi Hz tetap. CQT meluaskan tetingkap bass dengan kos lokalisasi masa. Mel dan ERB berguna untuk pooling tetapi boleh menyembunyikan notch sempit. Centroid dan rolloff ringkas untuk membezakan segmen terang. Flux menangkap perubahan, flatness membezakan spektrum tonal dan bising, spectral contrast mengukur beza puncak dan lembah. Kesemua ini boleh mengutamakan riff tanpa vokal. [HPSS](04_Open_Source_Audit.md) mengasingkan struktur masa/frekuensi, sementara [Demucs](https://arxiv.org/abs/1911.13254) ialah calon pemisahan sumber. Kos, kebocoran stem dan artifak perlu diuji. Dengarkan campuran asal sahaja.

[BS.1116](https://www.itu.int/rec/R-REC-BS.1116/) memberi konteks impairment kecil. [Levitt](https://pubmed.ncbi.nlm.nih.gov/5541744/) menyediakan rangka adaptive threshold. Pilihan pasangan memerlukan model berbeza daripada diskriminasi. Tiada bukti yang diteliti menetapkan bilangan IEM minimum untuk belajar taste. Rujuk [protokol](06_Experimental_Validation_Plan.md) dan [fungsi objektif](05_DSP_Technical_Specification.md).

## WP12–15 · Had operasi

[BS.1770](https://www.itu.int/rec/R-REC-BS.1770) dan [R128](https://tech.ebu.ch/publications/r128) berkenaan program audio. [WHO](https://iris.who.int/bitstream/handle/10665/280085/9789241515276-eng.pdf) mengaitkan pendedahan dengan masa dan aras. Tiada penukaran daripada LUFS kepada SPL telinga tanpa rantaian kalibrasi. [APG](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) memaklumkan reka bentuk input. Keberkesanan enam slider pada telefon, bias graf dan beban kognitif kekal soalan empirikal. Bukti perisian dan langkah keselamatan diperincikan dalam laporan 04, 08 dan 09.
