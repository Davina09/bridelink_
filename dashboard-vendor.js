(() => {
  "use strict";

  const VENDOR_NAME = "Sylphina Wedding Organizer";
  const $ = (id) => document.getElementById(id);
  const money = (value) => new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0
  }).format(Number(value) || 0);
  const dateValue = (value) => {
    if (!value) return null;
    const [y, m, d] = String(value).split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const dateLabel = (value) => {
    const date = dateValue(value);
    return date ? new Intl.DateTimeFormat("id-ID", { day:"numeric", month:"short", year:"numeric" }).format(date) : "-";
  };
  const today = () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  };
  const totalOrderValue = (order) => {
    const base = Number(order.base) || 0;
    const addons = Array.isArray(order.addons) ? order.addons.reduce((sum, item) =>
      sum + (Number(item.qty) || 0) * (Number(item.price) || 0), 0) : 0;
    return base + addons;
  };
  // PELAMINAN dideklarasikan dengan const pada data-pelaminan.js.
  // Global const dapat diakses langsung, tetapi tidak menjadi window.PELAMINAN.
  const ownPelaminan = () => {
    const catalog = (typeof PELAMINAN !== "undefined")
      ? PELAMINAN
      : (Array.isArray(window.PELAMINAN) ? window.PELAMINAN : []);
    return catalog.filter(item => item.vendor === VENDOR_NAME);
  };
  const allOrders = () => {
    if (!window.BrideLinkOrders || typeof window.BrideLinkOrders.getAll !== "function") {
      throw new Error("BrideLinkOrders tidak ditemukan. Pastikan data-pesanan.js dimuat sebelum dashboard-vendor.js.");
    }
    return window.BrideLinkOrders.getAll();
  };
  const render = () => {
    let orders;
    try { orders = allOrders(); }
    catch (error) {
      console.error(error);
      $("ordersTable").innerHTML = `<tr><td colspan="5" class="empty">Sumber data pesanan tidak ditemukan. Periksa urutan script.</td></tr>`;
      return;
    }

    // Dashboard vendor hanya menghitung pesanan untuk katalog milik Sylphina.
    const products = ownPelaminan();
    const productNames = new Set(products.map(item => item.nama));
    const vendorOrders = orders.filter(order => productNames.has(order.pelaminan));
    const now = today();
    const upcoming = vendorOrders.filter(order => {
      const date = dateValue(order.eventDate);
      return date && date >= now && order.status !== "Selesai" && order.status !== "Dibatalkan";
    });
    const confirmedUpcoming = upcoming.filter(order => order.status === "Terkonfirmasi");
    const completed = vendorOrders.filter(order => order.status === "Selesai");
    const pending = vendorOrders.filter(order =>
  order.status === "Pengajuan Pembatalan"
);
    const paidRevenue = vendorOrders.filter(order => order.payment === "Lunas")
      .reduce((sum, order) => sum + totalOrderValue(order), 0);

    // Rating dan jumlah ulasan diambil dari field agregat katalog, bukan angka buatan.
    const reviewTotal = products.reduce((sum, item) => sum + (Number(item.ulasan) || 0), 0);
    const weightedRating = reviewTotal
      ? products.reduce((sum, item) => sum + (Number(item.rating) || 0) * (Number(item.ulasan) || 0), 0) / reviewTotal
      : null;

    $("totalOrders").textContent = vendorOrders.length;
    $("upcomingOrders").textContent = upcoming.length;
    $("upcomingHint").textContent = `${confirmedUpcoming.length} terkonfirmasi · ${upcoming.length - confirmedUpcoming.length} belum terkonfirmasi`;
    $("listedItems").textContent = products.length;
    $("averageRating").textContent = weightedRating === null ? "—" : weightedRating.toFixed(2);
    $("reviewCount").textContent = reviewTotal.toLocaleString("id-ID") + " ulasan pada katalog";
    $("completedOrders").textContent = completed.length;
    $("pendingOrders").textContent = pending.length;
    $("paidRevenue").textContent = money(paidRevenue);
    $("confirmedUpcoming").textContent = confirmedUpcoming.length;
    $("totalReviews").textContent = reviewTotal.toLocaleString("id-ID");

    const latest = [...vendorOrders].sort((a,b) =>
      (dateValue(b.created)?.getTime() || 0) - (dateValue(a.created)?.getTime() || 0)
    ).slice(0,5);
    $("ordersTable").innerHTML = latest.length ? latest.map(order => {
      const statusClass = order.status === "Selesai" ? "done" :
        order.status === "Terkonfirmasi" ? "ok" : "wait";
      const paymentClass = order.payment === "Lunas" ? "ok" : "wait";
      return `<tr>
        <td>${escapeHtml(order.customer || "-")}<br><small>${escapeHtml(order.id || "")}</small></td>
        <td>${escapeHtml(order.pelaminan || "-")}<br><small>${escapeHtml(order.package || "")}</small></td>
        <td>${dateLabel(order.eventDate)}</td>
        <td><span class="pill ${paymentClass}">${escapeHtml(order.payment || "-")}</span></td>
        <td><span class="pill ${statusClass}">${escapeHtml(order.status || "-")}</span></td>
      </tr>`;
    }).join("") : `<tr><td colspan="5" class="empty">Belum ada pesanan untuk katalog vendor ini.</td></tr>`;

    const nextEvents = [...confirmedUpcoming].sort((a,b) =>
      dateValue(a.eventDate) - dateValue(b.eventDate)
    ).slice(0,5);
    $("upcomingList").innerHTML = nextEvents.length ? nextEvents.map(order => {
      const d = dateValue(order.eventDate);
      const month = new Intl.DateTimeFormat("id-ID", {month:"short"}).format(d);
      return `<div class="event-item">
        <div class="date-box"><b>${d.getDate()}</b><small>${month}</small></div>
        <div class="event-info"><strong>${escapeHtml(order.customer || "Pelanggan")}</strong>
        <small>${escapeHtml(order.pelaminan || "-")} · ${escapeHtml(order.eventTime || "")}</small></div>
      </div>`;
    }).join("") : `<p class="empty">Belum ada jadwal terkonfirmasi mendatang.</p>`;
  };

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    })[char]);
  }

  $("todayLabel").textContent = new Intl.DateTimeFormat("id-ID", {
    weekday:"long", day:"numeric", month:"long", year:"numeric"
  }).format(new Date());

  $("menuBtn").addEventListener("click", () => {
    $("sidebar").classList.add("open");
    $("overlay").classList.add("show");
  });
  $("overlay").addEventListener("click", () => {
    $("sidebar").classList.remove("open");
    $("overlay").classList.remove("show");
  });

  render();
  window.addEventListener("bridelink-orders-updated", render);
  window.addEventListener("storage", (event) => {
    if (event.key === "pesananSylphinaBrideLink") render();
  });
})();