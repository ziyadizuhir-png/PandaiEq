# Kontrak filter RBJ-1

PEQFilter ialah discriminated union PK dengan Q>0 atau LS/HS dengan 0<S≤1. Tolak field tidak relevan, Fs tidak sepadan atau Fc bukan dalam (0,Fs/2). Disabled ialah identity, buang semasa export. [S12](https://www.w3.org/TR/webaudio-1.0/#BiquadFilterNode) dan [S13](https://www.w3.org/TR/audio-eq-cookbook/). [Implementasi bebas](reference_implementations/target.mjs).

A=10^(g/40), ω=2πFc/Fs, c=cosω. PK α=sinω/(2Q). b=(1+αA,−2c,1−αA), a=(1+α/A,−2c,1−α/A). Shelf α=sinω√((A+1/A)(1/S−1)+2)/2. d=2√A·α, u=A+1, v=A−1, s=+1 LS atau −1 HS.

- b=A(u−svc+d, 2s(v−suc), u−svc−d)
- a=(u+svc+d, −2s(v+suc), u+svc−d)

Bahagi a dan b dengan a₀. H(z)=∏(b₀+b₁z⁻¹+b₂z⁻²)/(1+a₁z⁻¹+a₂z⁻²), z=exp(i2πf/Fs). F=20log₁₀|H|, φ=unwrap(arg H), delay saat −dφ/d(2πf). Pole ialah akar z²+a₁z+a₂. Syarat Jury |a₂|<1, 1±a₁+a₂>0. Uji semula selepas rounding dan coefficient precision destinasi. Jika denominator hampir singular lapor margin 1−ρ dan tahan sehingga semakan precision.

Bagi adapter dengan α=sinω/(2Q), Q=[(A+1/A)(1/S−1)+2]^(−1/2). Native shelf S=1 tidak membaca Q. Jangan guna 0.707 sebagai universal. Respons F*, Fq dan Fplay direkod berasingan. Graf lalai Fq bersama preamp berlabel berasingan, Fplay hanya jika benar-benar diukur. Jangan interpolasi pekali antara dua filter stabil tanpa pengujian transien.
