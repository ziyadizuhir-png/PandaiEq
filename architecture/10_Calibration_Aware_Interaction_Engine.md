# Interaction Engine

Bagi state s yang sama termasuk reference, z, Fs, constraints dan weights, Foff ialah fit D0+P selepas quantization tanpa C. Fon ialah fit D0+P+C selepas quantization. Ini dua alternatif lengkap, hanya satu dimainkan pada setiap laluan. Foff tidak ditambah secara fizikal. Jika C sifar guna hasil sama, tiada solve kedua.

Pada setiap i di support [L,H] setiap entry, definisi eC=Fon−Foff−Ctotal. cᵢ=1 jika dalam kesatuan support entry disahkan, 0 selainnya. Kira maksimum, RMS, lokasi minimum dan beza di T bagi setiap entry serta kesatuan. Pertindihan entry tidak mengira C dua kali. Jika Foff(T)=+3, Fon(T)=−1, C(T)=−4 maka eC=0. Jika Fon=0, eC=+1. Jangan banding −1 dengan −4 secara mutlak.

Mode murah menggandakan weight dalam support, satu solve. N1 simulasi [07](../research/07_Experimental_Results.md) multiplier 10 memberi error setempat 0.397→0.201 tetapi global 0.070→0.097. Mode paired membekukan Foff dan menambah λΣcᵢ(Fon−Foff−C)². Semasa solve gunakan Fon continuous untuk derivative, kemudian semak versi quantized. Kos hampir dua solve jika cache miss, tambahan O(N) setiap penilaian apabila Foff tetap. Untuk W=w+λc positif, target setara (wD+λc(Foff+C))/W melalui completing the square. Ini membezakan preservation daripada hanya membesarkan w.

Gunakan paired pada final apabila C aktif. Sweep λ=0,1,10 dalam benchmark, pilot λ=1. Jika tanda cut hilang, minimum luar bracket atau |eC| melebihi 0.5 dB sementara, minta review, cuba refit atau disable entry dengan izin. Jika Foff sendiri gagal jangan tuntut preservation. Uji ± satu langkah slider dan ukur Jacobian melalui beza response sebenar. Nilai korelasi centered sebagai amaran overlap sahaja. Perubahan fit membatalkan peta. Perubahan besar rasa selepas edit memerlukan recheck muzik.
