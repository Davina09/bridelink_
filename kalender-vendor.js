(() => {
  "use strict";

  const PELAMINAN_KEY = "daftarPelaminanBrideLink";
  const ORDERS_KEY = "pesananSylphinaBrideLink";
  const $ = (id) => document.getElementById(id);
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const weekdayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
  let selectedDate = "";
  let pelaminanList = [];
  let selectedPelaminanId = "";

  const readJSON = (key, fallback) => {
    try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
    catch (_) { return fallback; }
  };
  const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
  const parseDate = (value) => {
    if (!value) return null;
    const d = new Date(`${value}T00:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const formatDate = (value, options = {day:"numeric", month:"long", year:"numeric"}) => {
    const d = parseDate(value);
    return d ? new Intl.DateTimeFormat("id-ID", options).format(d) : "-";
  };
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const getStoredPelaminan = () => readJSON(PELAMINAN_KEY, []).filter(item => item && item.isActive !== false);
  const getStaticPelaminan = () => Array.isArray(window.PELAMINAN) ? window.PELAMINAN.filter(item => /sylphina/i.test(item.vendor || "")) : [];

  function loadPelaminan() {
    const stored = getStoredPelaminan();
    const statics = getStaticPelaminan();
    const merged = new Map();
    statics.forEach(item => merged.set(String(item.id), {
      id: String(item.id), name: item.nama || item.name || "Pelaminan", bookedDates: Array.isArray(item.bookedDates) ? item.bookedDates : [], booked: Array.isArray(item.booked) ? item.booked : []
    }));
    stored.forEach(item => merged.set(String(item.id), {
      ...merged.get(String(item.id)), ...item,
      id: String(item.id), name: item.name || item.nama || merged.get(String(item.id))?.name || "Pelaminan",
      bookedDates: Array.isArray(item.bookedDates) ? item.bookedDates : (merged.get(String(item.id))?.bookedDates || [])
    }));
    pelaminanList = [...merged.values()];
    if (!pelaminanList.length) {
      pelaminanList = [
        {id:"1",name:"Sylphina's Wedding",bookedDates:[],booked:["2026-12-12"]},
        {id:"9",name:"Sylphina Ivory Dream",bookedDates:[],booked:[]}
      ];
    }
    const select = $("pelaminanSelect");
    const previous = selectedPelaminanId || select.value;
    select.innerHTML = pelaminanList.map(item => `<option value="${escapeHTML(item.id)}">${escapeHTML(item.name)}</option>`).join("");
    selectedPelaminanId = pelaminanList.some(item => item.id === previous) ? previous : pelaminanList[0].id;
    select.value = selectedPelaminanId;
  }

  function currentPelaminan() { return pelaminanList.find(item => item.id === selectedPelaminanId) || pelaminanList[0]; }
  function getOrders() { return readJSON(ORDERS_KEY, []); }
  function isCancelled(order) {
    const status = String(order.status || "").toLowerCase();
    return status.includes("pembatalan") || status.includes("dibatalkan") || status.includes("ditolak") || status.includes("batal");
  }
  function ordersForCurrent() {
    const item = currentPelaminan();
    if (!item) return [];
    return getOrders().filter(order => order && order.eventDate && !isCancelled(order) &&
      (String(order.pelaminanId || "") === item.id || String(order.pelaminan || "").toLowerCase() === String(item.name || "").toLowerCase()));
  }
  function bookedSet() {
    const item = currentPelaminan();
    const dates = [...(item?.bookedDates || []), ...(item?.booked || [])];
    ordersForCurrent().forEach(order => dates.push(order.eventDate));
    return new Set(dates.map(String));
  }
  function blockedSet() { return new Set((currentPelaminan()?.bookedDates || []).map(String)); }

  function saveBlockedDates(nextDates) {
    const list = readJSON(PELAMINAN_KEY, []);
    const index = list.findIndex(item => String(item.id) === selectedPelaminanId);
    if (index >= 0) {
      list[index].bookedDates = nextDates;
    } else {
      const item = currentPelaminan();
      list.push({ id: item.id, name: item.name, category: item.category || "", price: item.price || 0, location: item.location || "", description: item.description || "", photo: item.photo || "", isActive: true, packages: item.packages || [], bookedDates: nextDates });
    }
    localStorage.setItem(PELAMINAN_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("bridelink-pelaminan-updated", {detail:{id:selectedPelaminanId}}));
  }

  function renderCalendar() {
    const grid = $("calendarGrid");
    grid.innerHTML = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"].map(day => `<div class="weekday">${day}</div>`).join("");
    const year = viewDate.getFullYear(), month = viewDate.getMonth();
    $("monthTitle").textContent = `${monthNames[month]} ${year}`;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const booked = bookedSet(), blocked = blockedSet();
    const cells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
    for (let i = 0; i < cells; i++) {
      const day = i - firstDay + 1;
      if (day < 1 || day > daysInMonth) { grid.insertAdjacentHTML("beforeend", `<div class="day-cell other-month" aria-hidden="true"></div>`); continue; }
      const date = new Date(year, month, day); date.setHours(0,0,0,0);
      const key = dateKey(date), isPast = date < today, isBooked = booked.has(key), isBlocked = blocked.has(key) && !isBooked;
      const state = isPast ? "Lewat" : isBooked ? "Dipesan" : isBlocked ? "Ditutup" : "Tersedia";
      const classes = ["day-cell", isPast ? "past" : isBooked ? "booked" : isBlocked ? "blocked" : "available", key === dateKey(today) ? "today" : "", key === selectedDate ? "selected" : ""].filter(Boolean).join(" ");
      const disabled = isPast || isBooked;
      grid.insertAdjacentHTML("beforeend", `<button type="button" class="${classes}" data-date="${key}" ${disabled ? "disabled" : ""} aria-label="${day} ${monthNames[month]}: ${state}"><span class="day-number">${day}</span><span class="day-state">${state}</span></button>`);
    }
    grid.querySelectorAll("button[data-date]").forEach(button => button.addEventListener("click", () => selectDate(button.dataset.date)));
    updateSummary();
  }

  function selectDate(key) {
    selectedDate = key;
    const d = parseDate(key), booked = bookedSet(), blocked = blockedSet();
    $("selectedDay").textContent = d.getDate();
    $("selectedMonth").textContent = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
    $("selectedWeekday").textContent = weekdayNames[d.getDay()];
    $("selectedDateLabel").textContent = formatDate(key);
    const isPast = d < today, isBooked = booked.has(key), isBlocked = blocked.has(key) && !isBooked;
    const status = $("selectedStatus");
    status.className = `status-pill ${isPast ? "past" : isBooked ? "booked" : isBlocked ? "blocked" : "available"}`;
    status.textContent = isPast ? "Sudah Lewat" : isBooked ? "Sudah Dipesan" : isBlocked ? "Ditutup Vendor" : "Tersedia";
    $("statusDescription").textContent = isPast ? "Tanggal yang sudah lewat tidak dapat diubah." : isBooked ? "Tanggal ini memiliki jadwal pesanan pelanggan dan dikunci otomatis." : isBlocked ? "Tanggal ini ditutup. Buka kembali agar pelanggan dapat melakukan pemesanan." : "Tanggal ini masih tersedia untuk pemesanan pelanggan.";
    const button = $("toggleStatus");
    button.disabled = isPast || isBooked;
    button.textContent = isBlocked ? "Buka Kembali Tanggal" : "Tutup Tanggal";
    renderCalendar();
  }

  function updateSummary() {
    const year = viewDate.getFullYear(), month = viewDate.getMonth();
    const prefix = `${year}-${String(month+1).padStart(2,"0")}-`;
    const booked = [...bookedSet()].filter(date => date.startsWith(prefix)).length;
    const blocked = [...blockedSet()].filter(date => date.startsWith(prefix) && !bookedSet().has(date)).length;
    const total = new Date(year, month+1, 0).getDate();
    const pastDays = year === today.getFullYear() && month === today.getMonth() ? today.getDate() : (new Date(year, month+1, 0) < today ? total : 0);
    $("bookedCount").textContent = booked;
    $("blockedCount").textContent = blocked;
    $("availableCount").textContent = Math.max(0, total - pastDays - booked - blocked);
  }

  function renderUpcoming() {
    const upcoming = ordersForCurrent().filter(order => parseDate(order.eventDate) >= today).sort((a,b) => a.eventDate.localeCompare(b.eventDate)).slice(0,5);
    $("upcomingList").innerHTML = upcoming.length ? upcoming.map(order => `<div class="upcoming-item"><div><strong>${escapeHTML(order.customer || "Pelanggan")}</strong><span>${escapeHTML(order.package || order.pelaminan || "Pesanan")} · ${escapeHTML(order.eventTime || "")}</span></div><b>${escapeHTML(formatDate(order.eventDate,{day:"numeric",month:"short"}))}</b></div>`).join("") : `<p class="empty-note">Belum ada jadwal pemesanan mendatang untuk pelaminan ini.</p>`;
  }

  function render() { renderCalendar(); renderUpcoming(); }

  $("prevMonth").addEventListener("click", () => { viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth()-1, 1); renderCalendar(); });
  $("nextMonth").addEventListener("click", () => { viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth()+1, 1); renderCalendar(); });
  $("todayButton").addEventListener("click", () => { viewDate = new Date(today.getFullYear(), today.getMonth(), 1); renderCalendar(); });
  $("pelaminanSelect").addEventListener("change", event => { selectedPelaminanId = event.target.value; selectedDate = ""; $("selectedDay").textContent = "—"; $("selectedMonth").textContent = "Belum dipilih"; $("selectedWeekday").textContent = "Klik salah satu tanggal"; $("selectedDateLabel").textContent = "Pilih tanggal pada kalender"; $("selectedStatus").className = "status-pill"; $("selectedStatus").textContent = "Belum dipilih"; $("statusDescription").textContent = "Pilih tanggal untuk melihat status dan mengubah ketersediaannya."; $("toggleStatus").disabled = true; $("toggleStatus").textContent = "Tutup Tanggal"; render(); });
  $("toggleStatus").addEventListener("click", () => {
    if (!selectedDate) return;
    const booked = bookedSet(); if (booked.has(selectedDate)) return;
    const next = new Set(blockedSet());
    if (next.has(selectedDate)) next.delete(selectedDate); else next.add(selectedDate);
    saveBlockedDates([...next].sort());
    selectDate(selectedDate);
  });

  const sidebar = $("sidebar"), overlay = $("sidebarOverlay");
  $("menuToggle").addEventListener("click", () => { sidebar.classList.add("open"); overlay.classList.add("show"); });
  overlay.addEventListener("click", () => { sidebar.classList.remove("open"); overlay.classList.remove("show"); });

  $("todayLabel") && ($("todayLabel").textContent = new Intl.DateTimeFormat("id-ID", {day:"numeric",month:"long",year:"numeric"}).format(today));
  loadPelaminan();
  render();
  window.addEventListener("storage", event => { if ([PELAMINAN_KEY, ORDERS_KEY].includes(event.key)) { loadPelaminan(); render(); } });
  window.addEventListener("bridelink-orders-updated", render);
  window.addEventListener("bridelink-pelaminan-updated", () => { loadPelaminan(); render(); });
})();
