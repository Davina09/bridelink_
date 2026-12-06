document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const $ = id => document.getElementById(id);
  const money = n => new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0
  }).format(Number(n) || 0);

  // Parse tanggal lokal agar tidak bergeser karena zona waktu.
  const parseDate = value => {
    if (!value) return null;
    const [year, month, day] = String(value).split("-").map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day);
  };
  const today = () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  };
  const dateText = value => {
    const d = parseDate(value);
    return d ? new Intl.DateTimeFormat("id-ID", {
      day: "numeric", month: "long", year: "numeric"
    }).format(d) : "-";
  };
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  }[c]));

  const total = order => (Number(order.base) || 0) +
    (Array.isArray(order.addons) ? order.addons.reduce((sum, addon) =>
      sum + (Number(addon.price) || 0) * (Number(addon.qty) || 0), 0) : 0);

  const statusClass = status =>
    status === "Terkonfirmasi" || status === "Diproses" ? "confirmed" :
    status === "Pengajuan Pembatalan" ? "pending" :
    status === "Selesai" ? "done" :
    status === "Dibatalkan" ? "cancelled" : "pending";

  function getOrders() {
    if (!window.BrideLinkOrders || typeof window.BrideLinkOrders.getAll !== "function") {
      throw new Error("BrideLinkOrders tidak ditemukan. Pastikan data-pesanan.js dimuat sebelum pesanan-vendor.js.");
    }
    // Tidak membuat seed atau localStorage baru di halaman ini.
    return window.BrideLinkOrders.getAll();
  }

  let orders = [];
  let activeOrders = [];

  function render() {
    try {
      orders = getOrders();
    } catch (error) {
      console.error(error);
      $("ordersTable").innerHTML = `<tr><td colspan="7" class="empty-cell">Data pesanan gagal dimuat. Periksa urutan file JavaScript.</td></tr>`;
      $("emptyState").classList.remove("show");
      $("dataSourceLabel").textContent = "Sumber data tidak tersedia";
      return;
    }

    const now = today();
    const query = $("searchInput").value.trim().toLowerCase();
    const status = $("statusFilter").value;
    const dateMode = $("dateFilter").value;

    $("totalCount").textContent = orders.length;
    $("confirmedCount").textContent = orders.filter(o =>
      o.status === "Terkonfirmasi" || o.status === "Diproses"
    ).length;
    $("pendingCount").textContent = orders.filter(o =>
  o.status === "Pengajuan Pembatalan"
).length;
    $("upcomingCount").textContent = orders.filter(o => {
      const eventDate = parseDate(o.eventDate);
      return eventDate && eventDate >= now &&
        o.status !== "Dibatalkan" && o.status !== "Selesai";
    }).length;
   

    activeOrders = orders.filter(o => {
      const matchesText = [o.id, o.customer, o.phone, o.pelaminan, o.package]
        .join(" ").toLowerCase().includes(query);
      const matchesStatus = !status || o.status === status;
      const eventDate = parseDate(o.eventDate);
      const matchesDate = !dateMode ||
        (dateMode === "upcoming" ? eventDate && eventDate >= now : eventDate && eventDate < now);
      return matchesText && matchesStatus && matchesDate;
    });

    activeOrders.sort((a, b) =>
      (parseDate(b.created)?.getTime() || 0) - (parseDate(a.created)?.getTime() || 0)
    );

    $("showingCount").textContent = `Menampilkan ${activeOrders.length} dari ${orders.length} pesanan`;
    $("dataSourceLabel").textContent = "Sumber: data-pesanan.js · tersinkron otomatis";

    $("ordersTable").innerHTML = activeOrders.map(o => `
      <tr>
        <td><span class="order-code">${escapeHTML(o.id)}</span><span class="sub-text">Dibuat ${dateText(o.created)}</span></td>
        <td><span class="customer-name">${escapeHTML(o.customer)}</span><span class="sub-text">${escapeHTML(o.phone)}</span></td>
        <td><span class="package-name">${escapeHTML(o.pelaminan)}</span><span class="sub-text">${escapeHTML(o.package)}</span></td>
        <td><span class="date-main">${dateText(o.eventDate)}</span><span class="sub-text">${escapeHTML(o.eventTime)}</span></td>
        <td><span class="amount">${money(total(o))}</span><span class="sub-text">${escapeHTML(o.payment)}</span></td>
        <td><span class="status ${statusClass(o.status)}">${escapeHTML(o.status)}</span></td>
        <td><button class="detail-btn" data-detail="${escapeHTML(o.id)}">Lihat Detail</button></td>
      </tr>`).join("");

    $("emptyState").classList.toggle("show", activeOrders.length === 0);
  }

  function openDetail(id) {
    const order = orders.find(item => String(item.id) === String(id));
    if (!order) return;

    $("detailTitle").textContent = order.customer || "Detail Pesanan";
    $("detailCode").textContent = order.id;

    const addonHTML = Array.isArray(order.addons) && order.addons.length
      ? `<ul>${order.addons.map(a => `<li>${escapeHTML(a.name)} — ${Number(a.qty) || 0} ${escapeHTML(a.unit || "")} × ${money(a.price)} = <b>${money((Number(a.qty) || 0) * (Number(a.price) || 0))}</b></li>`).join("")}</ul>`
      : "<p>Tidak ada add-on.</p>";

    const isCancellationRequest = order.status === "Pengajuan Pembatalan";
    const cancellationHTML = order.alasanPembatalan
      ? `<div class="detail-box full cancellation-reason">
          <label>Alasan Pengajuan Pembatalan</label>
          <p>${escapeHTML(order.alasanPembatalan)}</p>
          ${order.keputusanPembatalan ? `<small>Keputusan vendor: ${escapeHTML(order.keputusanPembatalan)}</small>` : ""}
        </div>`
      : (isCancellationRequest
          ? `<div class="detail-box full cancellation-reason"><label>Alasan Pengajuan Pembatalan</label><p>Pelanggan tidak menyertakan alasan pembatalan.</p></div>`
          : "");

    const cancellationActions = isCancellationRequest
      ? `<div class="cancellation-actions">
          <p>Pelanggan mengajukan pembatalan pesanan ini. Pilih tindakan untuk memproses pengajuan.</p>
          <div class="cancellation-buttons">
            <button type="button" class="btn-reject" data-cancellation-action="reject" data-order-id="${escapeHTML(order.id)}">Tolak Pembatalan</button>
            <button type="button" class="btn-approve" data-cancellation-action="approve" data-order-id="${escapeHTML(order.id)}">Setujui Pembatalan</button>
          </div>
        </div>`
      : "";

    $("detailContent").innerHTML = `
      <div class="detail-grid">
        <div class="detail-box"><label>Nama Pelanggan</label><strong>${escapeHTML(order.customer)}</strong><p>${escapeHTML(order.phone)}<br>${escapeHTML(order.email)}</p></div>
        <div class="detail-box"><label>Status Pesanan</label><strong><span class="status ${statusClass(order.status)}">${escapeHTML(order.status)}</span></strong><p>Status pembayaran: ${escapeHTML(order.payment)}</p></div>
        <div class="detail-box"><label>Pelaminan dan Paket</label><strong>${escapeHTML(order.pelaminan)}</strong><p>${escapeHTML(order.package)}<br>Harga paket: ${money(order.base)}</p></div>
        <div class="detail-box"><label>Jadwal Acara</label><strong>${dateText(order.eventDate)}</strong><p>${escapeHTML(order.eventTime)}<br>${escapeHTML(order.location)}</p></div>
        <div class="detail-box"><label>Perkiraan Tamu</label><strong>${(Number(order.guests) || 0).toLocaleString("id-ID")} orang</strong></div>
        <div class="detail-box"><label>Total Pembayaran</label><strong>${money(total(order))}</strong><p>Termasuk seluruh add-on yang dipilih.</p></div>
        <div class="detail-box full"><label>Add-on</label>${addonHTML}</div>
        <div class="detail-box full"><label>Catatan Pelanggan</label><p>${escapeHTML(order.note || "Tidak ada catatan.")}</p></div>
        ${cancellationHTML}
      </div>
      ${cancellationActions}`;
    $("detailModal").classList.add("show");
  }

  $("ordersTable").addEventListener("click", event => {
    const button = event.target.closest("[data-detail]");
    if (button) openDetail(button.dataset.detail);
  });

  // Vendor memproses pengajuan pembatalan dari dalam detail pesanan.
  $("detailContent").addEventListener("click", event => {
    const button = event.target.closest("[data-cancellation-action]");
    if (!button) return;

    const id = button.dataset.orderId;
    const action = button.dataset.cancellationAction;
    const order = orders.find(item => String(item.id) === String(id));
    if (!order || order.status !== "Pengajuan Pembatalan") return;

    const approved = action === "approve";
    const confirmation = approved
      ? "Setujui pembatalan ini? Status pesanan akan menjadi Dibatalkan."
      : "Tolak pengajuan pembatalan? Pesanan akan kembali berstatus Terkonfirmasi.";

    if (!window.confirm(confirmation)) return;

    if (!window.BrideLinkOrders || typeof window.BrideLinkOrders.update !== "function") {
      alert("Fitur pembaruan data pesanan tidak tersedia. Periksa data-pesanan.js.");
      return;
    }

    const updated = window.BrideLinkOrders.update(id, {
      status: approved ? "Dibatalkan" : "Terkonfirmasi",
      keputusanPembatalan: approved ? "Disetujui" : "Ditolak",
      tanggalKeputusanPembatalan: new Date().toISOString()
    });

    if (updated === false) {
      alert("Pesanan gagal diperbarui. Silakan coba lagi.");
      return;
    }

    render();
    openDetail(id);
    alert(approved
      ? "Pembatalan berhasil disetujui. Status pesanan menjadi Dibatalkan."
      : "Pengajuan pembatalan ditolak. Status pesanan kembali Terkonfirmasi.");
  });

  ["searchInput", "statusFilter", "dateFilter"].forEach(id => {
    $(id).addEventListener(id === "searchInput" ? "input" : "change", render);
  });

  const closeModal = () => $("detailModal").classList.remove("show");
  $("closeModal").addEventListener("click", closeModal);
  $("closeDetail").addEventListener("click", closeModal);
  $("detailModal").addEventListener("click", event => {
    if (event.target === $("detailModal")) closeModal();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
  });

    $("exportButton").addEventListener("click", () => {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert("Library PDF belum termuat. Periksa koneksi internet lalu muat ulang halaman.");
      return;
    }
    if (!activeOrders.length) {
      alert("Tidak ada data pesanan untuk diexport.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();

    const MAROON = [128, 2, 39];
    const GOLD = [213, 174, 112];
    const DARK = [66, 26, 37];
    const MUTED = [139, 123, 127];

    const rp = n => money(n).replace(/\u00a0/g, " ");

    // ===== Header =====
    doc.setFillColor(...MAROON);
    doc.rect(0, 0, W, 28, "F");
    doc.setFillColor(...GOLD);
    doc.rect(0, 28, W, 1.5, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("times", "bold");
    doc.setFontSize(21);
    doc.text("BrideLink", 14, 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("VENDOR CENTER", 14, 19);

    doc.setFont("times", "bold");
    doc.setFontSize(16);
    doc.text("Laporan Pesanan", W - 14, 12, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Sylphina Wedding Organizer", W - 14, 18, { align: "right" });
    const tglCetak = new Intl.DateTimeFormat("id-ID", {
      day: "numeric", month: "long", year: "numeric"
    }).format(new Date());
    doc.text("Dicetak: " + tglCetak, W - 14, 23, { align: "right" });

    // ===== Kartu ringkasan =====
    const aktif = activeOrders.filter(o => o.status !== "Dibatalkan");
    const cards = [
      { label: "Total Pesanan", value: String(activeOrders.length) },
      { label: "Terkonfirmasi", value: String(activeOrders.filter(o => o.status === "Terkonfirmasi" || o.status === "Diproses").length) },
      { label: "Pengajuan Pembatalan", value: String(activeOrders.filter(o => o.status === "Pengajuan Pembatalan").length) },
      { label: "Total Nilai (di luar batal)", value: rp(aktif.reduce((s, o) => s + total(o), 0)) }
    ];
    const gap = 5;
    const cardW = (W - 28 - gap * 3) / 4;
    cards.forEach((c, i) => {
      const x = 14 + i * (cardW + gap);
      doc.setFillColor(255, 249, 242);
      doc.setDrawColor(238, 229, 226);
      doc.roundedRect(x, 36, cardW, 18, 2, 2, "FD");
      doc.setFillColor(...MAROON);
      doc.rect(x, 36, 1.5, 18, "F");
      doc.setTextColor(...MUTED);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(c.label, x + 5, 43);
      doc.setTextColor(...MAROON);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text(c.value, x + 5, 50);
    });

    // ===== Tabel =====
    const statusColor = {
      "Terkonfirmasi": { bg: [232, 245, 234], fg: [57, 133, 75] },
      "Diproses": { bg: [232, 245, 234], fg: [57, 133, 75] },
      "Pengajuan Pembatalan": { bg: [255, 245, 223], fg: [168, 117, 32] },
      "Selesai": { bg: [234, 243, 250], fg: [52, 116, 165] },
      "Dibatalkan": { bg: [252, 232, 232], fg: [165, 44, 54] }
    };

    doc.autoTable({
      startY: 60,
      margin: { left: 14, right: 14, bottom: 16 },
      head: [["No", "Kode Pesanan", "Pelanggan", "Pelaminan / Paket", "Tanggal Acara", "Total Pembayaran", "Status"]],
      body: activeOrders.map((o, i) => [
        i + 1,
        o.id + "\nDibuat " + dateText(o.created),
        (o.customer || "-") + "\n" + (o.phone || "-"),
        (o.pelaminan || "-") + "\n" + (o.package || "-"),
        dateText(o.eventDate) + "\n" + (o.eventTime || "-"),
        rp(total(o)) + "\n" + (o.payment || "-"),
        o.status || "-"
      ]),
      theme: "plain",
      styles: {
        font: "helvetica", fontSize: 8.5, textColor: DARK,
        cellPadding: { top: 3.5, bottom: 3.5, left: 3, right: 3 },
        valign: "middle", lineColor: [241, 234, 232], lineWidth: { bottom: 0.2 }
      },
      headStyles: {
        fillColor: MAROON, textColor: 255, fontStyle: "bold",
        fontSize: 8, halign: "left"
      },
      alternateRowStyles: { fillColor: [253, 250, 249] },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 42 },
        2: { cellWidth: 45 },
        3: { cellWidth: 50 },
        4: { cellWidth: 42 },
        5: { cellWidth: 42, halign: "right" },
        6: { cellWidth: "auto", halign: "center", fontStyle: "bold" }
      },
      didParseCell(data) {
        if (data.section !== "body") return;
        // Baris pertama sel tebal sebagai judul, baris kedua abu-abu kecil (lihat didDrawCell)
        if (data.column.index === 6) {
          const c = statusColor[data.cell.raw];
          if (c) { data.cell.styles.fillColor = c.bg; data.cell.styles.textColor = c.fg; }
        }
        if ([1, 2, 3, 4, 5].includes(data.column.index)) {
          data.cell.styles.fontStyle = "bold";
        }
      },
      didDrawPage() {
        doc.setDrawColor(...GOLD);
        doc.setLineWidth(0.4);
        doc.line(14, H - 11, W - 14, H - 11);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(...MUTED);
        doc.text("© 2026 BrideLink. All Rights Reserved.", 14, H - 6);
      }
    });

    // Nomor halaman "1 / 3"
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(...MUTED);
      doc.text(`Halaman ${i} / ${pages}`, W - 14, H - 6, { align: "right" });
    }

    const stamp = new Date().toISOString().slice(0, 10);
    doc.save(`laporan-pesanan-sylphina-${stamp}.pdf`);
  });

  const hamburger = $("hamburger");
  const sidebar = $("sidebar");
  const overlay = $("sidebarOverlay");
  const closeSidebar = () => {
    sidebar.classList.remove("open");
    overlay.classList.remove("show");
  };
  hamburger.addEventListener("click", () => {
    sidebar.classList.toggle("open");
    overlay.classList.toggle("show");
  });
  overlay.addEventListener("click", closeSidebar);

  const todayLabel = $("todayLabel");
  if (todayLabel) todayLabel.textContent = new Intl.DateTimeFormat("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).format(new Date());

  render();
  window.addEventListener("bridelink-orders-updated", render);
  window.addEventListener("storage", event => {
    if (event.key === "pesananSylphinaBrideLink") render();
  });
});