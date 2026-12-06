/* BrideLink - sumber data pesanan bersama */
(function () {
  "use strict";
  const STORAGE_KEY = "pesananSylphinaBrideLink";
  const EVENT_NAME = "bridelink-orders-updated";

  const SEED_ORDERS = [
    {
      id: "BL-SYL-001",
      customer: "Anisa Rahmawati",
      phone: "0812-3456-7890",
      email: "anisa.rahmawati@email.com",
      pelaminan: "Sylphina's Wedding",
      package: "Gold Elegance",
      eventDate: "2026-12-12",
      eventTime: "08.00 - 16.00 WIB",
      location: "Plaju, Palembang",
      guests: 500,
      base: 20000000,
      addons: [
        { name: "Catering", qty: 500, unit: "porsi", price: 45000 },
        { name: "Photobooth", qty: 1, unit: "paket", price: 1500000 }
      ],
      payment: "Lunas",
      status: "Terkonfirmasi",
      created: "2026-11-28",
      note: "Mohon dekorasi dominan putih dan gold."
    },
    {
  id: "BL-SYL-003",
  customer: "Nadia Putri",
  phone: "0821-7788-9900",
  email: "nadia.putri@email.com",
  pelaminan: "Sylphina's Wedding",
  package: "Platinum Elegance",
  eventDate: "2027-01-10",
  eventTime: "07.00 - 18.00 WIB",
  location: "Sukarami, Palembang",
  guests: 700,
  base: 28000000,
  addons: [
    { name: "Catering", qty: 700, unit: "porsi", price: 45000 },
    { name: "Kursi Tamu", qty: 300, unit: "unit", price: 15000 }
  ],
  payment: "Lunas",
  status: "Pengajuan Pembatalan",
  created: "2026-12-04",
  note: "Pesanan sedang dalam proses pengajuan pembatalan."
},
    {
      id: "BL-SYL-004",
      customer: "Rizky Amelia",
      phone: "0852-1111-2233",
      email: "rizky.amelia@email.com",
      pelaminan: "Sylphina Ivory Dream",
      package: "Ivory Classic",
      eventDate: "2026-11-29",
      eventTime: "08.00 - 15.00 WIB",
      location: "Bukit Kecil, Palembang",
      guests: 250,
      base: 20000000,
      addons: [],
      payment: "Lunas",
      status: "Selesai",
      created: "2026-11-05",
      note: "Acara telah selesai."
    }
  ];

  const clone = value => JSON.parse(JSON.stringify(value));

  function readRaw() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch (error) {
      console.error("[BrideLink] Gagal membaca data pesanan:", error);
      return null;
    }
  }

  function write(orders, shouldNotify = true) {
    if (!Array.isArray(orders)) throw new TypeError("Data pesanan harus berupa array.");
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    if (shouldNotify) {
      window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { orders: clone(orders) } }));
    }
    return clone(orders);
  }

  function getAll() {
    const orders = readRaw();
    const currentOrders = orders || clone(SEED_ORDERS);

    // Samakan data vendor dengan status Diproses yang sudah tercatat pelanggan.
    try {
      const customerOrders = JSON.parse(localStorage.getItem("daftarPesananBrideLink") || "[]");
      if (Array.isArray(customerOrders)) {
        const customerById = new Map(customerOrders.map(item => [String(item.id), item]));
        let changed = false;

        currentOrders.forEach(order => {
          const customerOrder = customerById.get(String(order.id));
          if (customerOrder && customerOrder.status === "Diproses" &&
              (order.status !== "Diproses" || order.payment !== "Lunas")) {
            order.status = "Diproses";
            order.payment = "Lunas";
            changed = true;
          }
        });

        if (changed || !orders) write(currentOrders, false);
      } else if (!orders) {
        write(currentOrders, false);
      }
    } catch (error) {
      console.error("[BrideLink] Gagal menyinkronkan status pelanggan:", error);
      if (!orders) write(currentOrders, false);
    }

    return clone(currentOrders);
  }

  function getById(id) {
    return getAll().find(order => String(order.id) === String(id)) || null;
  }

  function add(order) {
    if (!order || typeof order !== "object") throw new TypeError("Data pesanan tidak valid.");
    const orders = getAll();
    const newOrder = clone(order);
    if (!newOrder.id) newOrder.id = createId();
    if (orders.some(item => String(item.id) === String(newOrder.id))) {
      throw new Error("ID pesanan sudah digunakan.");
    }
    orders.push(newOrder);
    write(orders);
    return clone(newOrder);
  }

  function update(id, changes) {
    const orders = getAll();
    const index = orders.findIndex(order => String(order.id) === String(id));
    if (index === -1) return null;
    orders[index] = { ...orders[index], ...clone(changes || {}), id: orders[index].id };
    write(orders);
    return clone(orders[index]);
  }

  function remove(id) {
    const orders = getAll();
    const nextOrders = orders.filter(order => String(order.id) !== String(id));
    if (nextOrders.length === orders.length) return false;
    write(nextOrders);
    return true;
  }

  function replaceAll(orders) {
    return write(clone(orders));
  }

  function createId() {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomPart = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `BL-SYL-${datePart}-${randomPart}`;
  }

  function getConfirmedDates(pelaminanName) {
    return getAll()
      .filter(order => order.status === "Terkonfirmasi" &&
        order.pelaminan === pelaminanName && order.eventDate)
      .map(order => order.eventDate);
  }

  window.BrideLinkOrders = {
    STORAGE_KEY, EVENT_NAME, getAll, getById, add, update, remove,
    replaceAll, getConfirmedDates
  };

  getAll();
})();

