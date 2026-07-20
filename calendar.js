const BOOKINGS_STORAGE_KEY = "cataloge.bookings";
const monthSelect = document.getElementById("monthSelect");
const calendarGrid = document.getElementById("calendarGrid");
const dayDetails = document.getElementById("dayDetails");
const summaryTotal = document.getElementById("summaryTotal");
const summaryBusy = document.getElementById("summaryBusy");
const summaryFree = document.getElementById("summaryFree");
const addBookingBtn = document.getElementById("addBookingBtn");
const bookingOverlay = document.getElementById("bookingOverlay");
const bookingForm = document.getElementById("bookingForm");
const closeBookingBtn = document.getElementById("closeBookingBtn");
const bookingClientName = document.getElementById("bookingClientName");
const bookingRooms = document.getElementById("bookingRooms");
const bookingNotes = document.getElementById("bookingNotes");
const bookingModalTitle = document.getElementById("bookingModalTitle");

let bookings = [];
let selectedDate = null;
let db = null;
let useSupabase = false;

function normalizeBooking(row) {
  return {
    id: row.id,
    date: row.booking_date || row.date,
    clientName: row.client_name || row.clientName || "",
    clientId: row.client_id || row.clientId || null,
    rooms: row.rooms || 1,
    notes: row.notes || "",
  };
}

async function ensureDb() {
  await window.initSupabase();
  db = window.supabaseClient;
  useSupabase = Boolean(db);
}

async function loadBookings() {
  if (useSupabase && db) {
    const { data, error } = await db.from("bookings").select("*").order("booking_date", { ascending: true });
    if (error) {
      console.error("تعذر قراءة الحجوزات من Supabase", error);
      return [];
    }
    return (data || []).map(normalizeBooking);
  }

  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    return raw ? JSON.parse(raw).map(normalizeBooking) : [];
  } catch (e) {
    console.error("تعذر تحميل الحجوزات", e);
    return [];
  }
}

function saveBookingsLocally() {
  localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
}

async function saveBookingToDb(payload) {
  if (useSupabase && db) {
    const { data, error } = await db.from("bookings").insert([payload]).select("*").single();
    if (error) {
      console.error("تعذر حفظ الحجز في Supabase", error);
      return null;
    }
    return normalizeBooking(data);
  }

  return normalizeBooking(payload);
}

function getMonthOptions() {
  const now = new Date();
  const opts = [];
  const baseYear = now.getFullYear();
  for (let i = 0; i < 24; i += 1) {
    const date = new Date(baseYear, now.getMonth() + i, 1);
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const label = date.toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
    opts.push({ value, label });
  }
  return opts;
}

function getSelectedMonth() {
  const value = monthSelect.value || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const [year, month] = value.split("-").map(Number);
  return { year, month };
}

function formatDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getDayBookings(dateKey) {
  return bookings.filter((item) => item.date === dateKey);
}

function buildCalendar() {
  const { year, month } = getSelectedMonth();
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const daysInMonth = lastDay.getDate();
  const startWeekDay = firstDay.getDay();
  const totalCells = Math.ceil((startWeekDay + daysInMonth) / 7) * 7;
  const weekdayLabels = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  calendarGrid.innerHTML = "";

  weekdayLabels.forEach((label) => {
    const dayLabel = document.createElement("div");
    dayLabel.className = "weekday";
    dayLabel.textContent = label;
    calendarGrid.appendChild(dayLabel);
  });

  for (let i = 0; i < totalCells; i += 1) {
    const date = new Date(year, month - 1, i - startWeekDay + 1);
    const isCurrentMonth = date.getMonth() === month - 1;
    const dateKey = formatDateKey(date);
    const dayBookings = getDayBookings(dateKey);
    const cell = document.createElement("div");
    cell.className = `day-cell${isCurrentMonth ? "" : " empty"}${dayBookings.length ? " booked" : ""}`;

    if (!isCurrentMonth) {
      calendarGrid.appendChild(cell);
      continue;
    }

    const number = document.createElement("div");
    number.className = "day-number";
    number.textContent = date.getDate();
    cell.appendChild(number);

    if (dayBookings.length) {
      const badge = document.createElement("span");
      badge.className = "day-tag";
      badge.textContent = `${dayBookings.length} حجز`;
      cell.appendChild(badge);
      const summary = document.createElement("div");
      summary.className = "day-content";
      summary.textContent = dayBookings[0].clientName;
      cell.appendChild(summary);
    } else {
      const emptyText = document.createElement("div");
      emptyText.className = "day-content muted";
      emptyText.textContent = "فاضي";
      cell.appendChild(emptyText);
    }

    cell.addEventListener("click", () => openDayDetails(dateKey));
    calendarGrid.appendChild(cell);
  }

  updateSummary();
  if (selectedDate) {
    openDayDetails(selectedDate);
  } else {
    const firstBooked = bookings.find((item) => item.date.startsWith(`${year}-${String(month).padStart(2, "0")}`));
    if (firstBooked) {
      openDayDetails(firstBooked.date);
    } else {
      dayDetails.innerHTML = '<div class="booking-item"><strong>لا يوجد حجوزات في هذا الشهر</strong><div>كل الأيام متاحة الآن.</div></div>';
    }
  }
}

function updateSummary() {
  const { year, month } = getSelectedMonth();
  const monthKey = `${year}-${String(month).padStart(2, "0")}`;
  const monthBookings = bookings.filter((item) => item.date.startsWith(monthKey));
  const totalDays = new Date(year, month, 0).getDate();
  const busyDays = new Set(monthBookings.map((item) => item.date)).size;
  summaryTotal.textContent = monthBookings.length;
  summaryBusy.textContent = busyDays;
  summaryFree.textContent = totalDays - busyDays;
}

function openDayDetails(dateKey) {
  selectedDate = dateKey;
  const dayBookings = getDayBookings(dateKey);
  dayDetails.innerHTML = "";
  if (!dayBookings.length) {
    const empty = document.createElement("div");
    empty.className = "booking-item";
    empty.innerHTML = `<strong>لا يوجد حجز في هذا اليوم</strong><div>يمكنك إضافة حجز جديد.</div><button class="btn-secondary" id="addBookingDayBtn" style="width:100%; margin-top:8px;">+ إضافة حجز</button>`;
    dayDetails.appendChild(empty);
    document.getElementById("addBookingDayBtn").addEventListener("click", () => openBookingModal(dateKey));
    return;
  }
  dayBookings.forEach((booking) => {
    const item = document.createElement("div");
    item.className = "booking-item";
    item.innerHTML = `<strong>${booking.clientName}</strong><div>الغرف: ${booking.rooms}</div><div>${booking.notes || "لا يوجد ملاحظات"}</div>`;
    dayDetails.appendChild(item);
  });
  const addBtn = document.createElement("button");
  addBtn.className = "btn-secondary";
  addBtn.textContent = "+ إضافة حجز آخر";
  addBtn.style.width = "100%";
  addBtn.style.marginTop = "8px";
  addBtn.addEventListener("click", () => openBookingModal(dateKey));
  dayDetails.appendChild(addBtn);
}

function openBookingModal(dateKey) {
  selectedDate = dateKey;
  bookingForm.reset();
  bookingRooms.value = "1";
  bookingModalTitle.textContent = `إضافة حجز جديد في ${dateKey}`;
  bookingOverlay.classList.add("open");
  bookingClientName.focus();
}

function closeBookingModal() {
  bookingOverlay.classList.remove("open");
}

closeBookingBtn.addEventListener("click", closeBookingModal);
bookingOverlay.addEventListener("click", (e) => {
  if (e.target === bookingOverlay) closeBookingModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeBookingModal();
});

bookingForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!selectedDate) return;

  const payload = {
    booking_date: selectedDate,
    client_name: bookingClientName.value.trim(),
    rooms: Number(bookingRooms.value),
    notes: bookingNotes.value.trim(),
  };

  if (!payload.client_name) return;

  const saved = await saveBookingToDb(payload);
  if (saved) {
    bookings.push(saved);
    saveBookingsLocally();
    closeBookingModal();
    openDayDetails(selectedDate);
    buildCalendar();
  } else {
    alert('حصل خطأ في حفظ الحجز. حاولي مرة تانية.');
  }
});

function initMonthSelect() {
  const options = getMonthOptions();
  monthSelect.innerHTML = options.map((option) => `<option value="${option.value}">${option.label}</option>`).join("");
  monthSelect.value = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
}

async function addBooking() {
  if (!selectedDate) {
    const date = prompt("أدخلي تاريخ الحجز yyyy-mm-dd:", "");
    if (!date) return;
    selectedDate = date;
  }
  openBookingModal(selectedDate);
}

addBookingBtn.addEventListener("click", addBooking);
monthSelect.addEventListener("change", buildCalendar);

async function init() {
  await ensureDb();
  bookings = await loadBookings();
  initMonthSelect();
  buildCalendar();
}

init();
