
const reviews = [
    {
    nama: "Anisa Rahmawati",
    warna: "#d6336c",
    rating: 5,
    tanggal: "2 hari lalu",
    ulasan: "Pelayanannya ramah banget, dekorasinya persis seperti yang kami bayangkan.",
    foto: [
        "ratul-1.jpg",
        "ratul-2.jpg"
    ],
    gradien: ["#f9a8c9", "#fde2ec"]
},
    {
        nama: "Budi Santoso",
        warna: "#2f7de1",
        rating: 4,
        tanggal: "1 minggu lalu",
        ulasan: "Prosesnya mudah dan cepat. Hanya sedikit terlambat saat hari H, tapi hasil akhirnya bagus.",
        foto: [
        "ratul-3.jpg",
        "ratul-4.jpg"
    ],
    gradien: ["#f9a8c9", "#fde2ec"]
    },
    {
        nama: "Citra Dewi",
        warna: "#2f9e6e",
        rating: 5,
        tanggal: "2 minggu lalu",
        ulasan: "Vendor yang direkomendasikan semuanya profesional. Fotografernya luar biasa, hasilnya cantik sekali!",
      foto: [
        "ratul-5.jpg",
        "ratul-6.jpg"
    ],
    gradien: ["#f9a8c9", "#fde2ec"]
    },
    {
        nama: "Dimas Pratama",
        warna: "#e8890c",
        rating: 5,
        tanggal: "3 minggu lalu",
        ulasan: "Sangat membantu untuk menyiapkan pernikahan dari jauh. Semua terkoordinasi rapi dan harganya transparan.",
       foto: [
        "ratul-7.jpg",
        "ratul-8.jpg"
    ],
    gradien: ["#f9a8c9", "#fde2ec"]
    }
];

// =========================================
// IKON BINTANG
// =========================================

function bintang(penuh) {
    return `
        <svg width="15" height="15" viewBox="0 0 24 24"
            fill="${penuh ? "var(--star)" : "none"}"
            stroke="var(--star)" stroke-width="2"
            stroke-linejoin="round">
            <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>
        </svg>
    `;
}

// =========================================
// FOTO PLACEHOLDER
// =========================================

function fotoContoh(a, b, i) {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
            <defs>
                <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stop-color="${a}"/>
                    <stop offset="1" stop-color="${b}"/>
                </linearGradient>
            </defs>
            <rect width="120" height="120" fill="url(#g)"/>
            <circle cx="${40 + i * 15}" cy="48" r="22" fill="#fff" opacity=".55"/>
            <circle cx="${78 - i * 10}" cy="78" r="30" fill="#fff" opacity=".35"/>
        </svg>
    `;

    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

// =========================================
// INISIAL NAMA
// =========================================

function inisial(nama) {
    return nama.split(" ")
        .map(k => k[0])
        .slice(0, 2)
        .join("");
}

// =========================================
// TAMPILKAN ULASAN
// =========================================

function tampilkan() {
    const daftar = document.getElementById("list");

    daftar.innerHTML = reviews.map((v, index) => {

        const bintangHTML = [1, 2, 3, 4, 5]
            .map(n => bintang(n <= v.rating))
            .join("");

        const sumberFoto = v.foto && v.foto.length > 0
            ? v.foto
            : [
                fotoContoh(v.gradien[0], v.gradien[1], 0),
                fotoContoh(v.gradien[0], v.gradien[1], 1)
            ];

        const fotoHTML = sumberFoto.map(src => `
            <img
                alt="Foto ulasan dari ${v.nama}"
                src="${src}"
                loading="lazy"
            >
        `).join("");

        return `
            <article class="card">

                <div class="top">
                    <div class="av" style="background:${v.warna}">
                        ${inisial(v.nama)}
                    </div>

                    <div>
                        <div class="name">${v.nama}</div>

                        <div class="meta">
                            <div class="stars">
                                ${bintangHTML}
                            </div>

                            <span class="date">${v.tanggal}</span>
                        </div>
                    </div>
                </div>

                <p class="txt">${v.ulasan}</p>

                <div class="photos">
                    ${fotoHTML}
                </div>

            </article>
        `;
    }).join("");
}

// =========================================
// TOMBOL KEMBALI
// =========================================

document.getElementById("backButton").addEventListener("click", function () {

    const params = new URLSearchParams(window.location.search);
    const vendorId = params.get("id");

    if (vendorId) {
        window.location.href =
            `detail.html?id=${encodeURIComponent(vendorId)}`;
    } else {
        window.location.href = "dashboard-pelanggan.html";
    }

});

tampilkan();
