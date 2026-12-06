const rupiah = angka =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(Number(angka) || 0);

// Ambil data booking untuk menampilkan ringkasan.
const booking = JSON.parse(
    localStorage.getItem("bookingBrideLink") || "null"
);

if (!booking) {
    alert("Data pesanan tidak ditemukan. Silakan pilih pelaminan kembali.");
    window.location.href = "cari.html";
} else {
    document.getElementById("vendorName").textContent = booking.vendor || "-";
    document.getElementById("productName").textContent = booking.namaPelaminan || "-";
    document.getElementById("packageName").textContent = booking.paket || "-";

    document.getElementById("summaryDate").textContent =
        booking.tanggal
            ? new Date(booking.tanggal + "T00:00:00").toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric"
            })
            : "-";

    document.getElementById("basePrice").textContent = rupiah(booking.hargaPaket);

    const totalAddon = (booking.tambahan || []).reduce(
        (sum, item) => sum + Number(item.subtotal || 0),
        0
    );

    document.getElementById("addonPrice").textContent = rupiah(totalAddon);
    document.getElementById("totalPrice").textContent = rupiah(booking.total);

    if (booking.foto) {
        const photo = document.getElementById("vendorPhoto");
        photo.textContent = "";
        photo.style.backgroundImage = `url("${booking.foto}")`;
        photo.style.backgroundSize = "cover";
        photo.style.backgroundPosition = "center";
    }
}

// Informasi metode pembayaran.
const paymentInfo = document.getElementById("paymentInfo");

const paymentDescriptions = {
    "QRIS": "QRIS dipilih. Setelah pembayaran terintegrasi, kode QR akan ditampilkan untuk dipindai.",
    "Transfer Bank": "Transfer Bank dipilih. Setelah pembayaran terintegrasi, pelanggan akan mendapatkan informasi bank dan nomor rekening tujuan.",
    "E-Wallet": "E-Wallet dipilih. Setelah pembayaran terintegrasi, pelanggan akan diarahkan ke proses pembayaran e-wallet.",
    "Kartu Kredit": "Kartu Kredit dipilih. Setelah pembayaran terintegrasi, pelanggan akan diarahkan ke halaman pembayaran kartu yang aman."
};

document.querySelectorAll('input[name="paymentMethod"]').forEach(input => {
    input.addEventListener("change", () => {
        paymentInfo.hidden = false;
        paymentInfo.textContent = paymentDescriptions[input.value] || "";
    });
});

// Simpan pesanan pelanggan dan vendor, lalu arahkan ke Pesanan Saya.
document.getElementById("paymentForm").addEventListener("submit", function (event) {
    event.preventDefault();

    const form = this;

    // Validasi form wajib diisi.
    if (!form.reportValidity()) return;

    const selectedPayment = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (!selectedPayment) {
        alert("Silakan pilih metode pembayaran.");
        return;
    }

    const bookingData = JSON.parse(
        localStorage.getItem("bookingBrideLink") || "null"
    );

    if (!bookingData) {
        alert("Data pesanan tidak ditemukan. Silakan pilih pelaminan kembali.");
        window.location.href = "cari.html";
        return;
    }

    // Pastikan sumber data vendor sudah tersedia sebelum menyimpan.
    if (
        !window.BrideLinkOrders ||
        typeof window.BrideLinkOrders.add !== "function"
    ) {
        alert("Sumber data vendor belum dimuat. Periksa data-pesanan.js.");
        return;
    }

    const idPesanan = "BL-SYL-" + Date.now();

    const pesananBaru = {
        id: idPesanan,
        vendorId: bookingData.vendorId,
        vendor: bookingData.vendor,
        namaPelaminan: bookingData.namaPelaminan,
        foto: bookingData.foto,

        paket: bookingData.paket,
        hargaPaket: bookingData.hargaPaket,
        tambahan: bookingData.tambahan || [],
        total: bookingData.total,

        namaPembeli: document.getElementById("buyerName").value.trim(),
        namaPria: document.getElementById("groomName").value.trim(),
        namaWanita: document.getElementById("brideName").value.trim(),

        kota: document.getElementById("city").value.trim(),
        kecamatan: document.getElementById("district").value.trim(),
        namaTempat: document.getElementById("placeName").value.trim(),
        alamat: document.getElementById("fullAddress").value.trim(),
        maps: document.getElementById("mapsLink").value.trim(),

        tanggal: bookingData.tanggal,
        metodePembayaran: selectedPayment.value,
        status: "Diproses",
        payment: "Menunggu"
    };

    const tanggalDibuat = new Date();
    const tanggalLokal =
        tanggalDibuat.getFullYear() + "-" +
        String(tanggalDibuat.getMonth() + 1).padStart(2, "0") + "-" +
        String(tanggalDibuat.getDate()).padStart(2, "0");

    const pesananVendor = {
        id: idPesanan,
        customer: pesananBaru.namaPembeli,
        phone: "",
        email: "",
        pelaminan: bookingData.namaPelaminan,
        package: bookingData.paket,
        eventDate: bookingData.tanggal,
        eventTime: "-",
        location: [
            pesananBaru.namaTempat,
            pesananBaru.kecamatan,
            pesananBaru.kota,
            pesananBaru.alamat
        ].filter(Boolean).join(", "),
        guests: 0,
        base: Number(bookingData.hargaPaket) || 0,
        addons: (bookingData.tambahan || []).map(item => ({
            name: item.nama || item.name || "Tambahan",
            qty: Number(item.jumlah) || 1,
            unit: item.satuan || item.unit || "paket",
            price: Number(item.hargaSatuan) ||
                (Number(item.subtotal) / (Number(item.jumlah) || 1)) || 0
        })),
        payment: "Menunggu",
        paymentMethod: selectedPayment.value,
        status: "Menunggu Pembayaran",
        created: tanggalLokal,
        note: ""
    };

    try {
        // Simpan ke daftar pesanan pelanggan.
        const daftarPesanan = JSON.parse(
            localStorage.getItem("daftarPesananBrideLink") || "[]"
        );

        daftarPesanan.unshift(pesananBaru);

        localStorage.setItem(
            "daftarPesananBrideLink",
            JSON.stringify(daftarPesanan)
        );

        // Simpan ke sumber data yang dibaca dashboard vendor.
        window.BrideLinkOrders.add(pesananVendor);

        // Navigasi hanya dilakukan setelah kedua penyimpanan berhasil.
        window.location.href = "pesanan.html";
    } catch (error) {
        console.error("Gagal menyimpan pesanan BrideLink:", error);
        alert("Pesanan gagal disimpan. Periksa Console untuk detail kesalahan.");
    }
});
