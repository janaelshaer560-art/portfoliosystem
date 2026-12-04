const BOOKINGS_STORAGE_KEY = "cataloge.bookings";
const monthSelect = document.getElementById("monthSelect");
const calendarGrid = document.getElementById("calendarGrid");
const dayDetails = document.getElementById("dayDetails");
const summaryTotal = document.getElementById("summaryTotal");
const addBookingBtn = document.getElementById("addBookingBtn");
const bookingOverlay = document.getElementById("bookingOverlay");
const bookingForm = document.getElementById("bookingForm");
const closeBookingBtn = document.getElementById("closeBookingBtn");
const bookingClientSelect = document.getElementById("bookingClientSelect");
const bookingDate = document.getElementById("bookingDate");
const bookingId = document.getElementById("bookingId");
const bookingRooms = document.getElementById("bookingRooms");
const bookingNotes = document.getElementById("bookingNotes");
const bookingModalTitle = document.getElementById("bookingModalTitle");
const deleteBookingBtn = document.getElementById("deleteBookingBtn");
const saveBookingBtn = document.getElementById("saveBookingBtn");

let bookings = [];
let clients = [];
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

function normalizeClient(row) {
  return {
    id: row.id,
    name: row.name || "",
  };
}

async function ensureDb() {
  await window.initSupabase();
  db = window.supabaseClient;
  useSupabase = Boolean(db);
}

async function loadClients() {
  if (useSupabase && db) {
    const { data, error } = await db.from("clients").select("id,name").order("created_at", { ascending: false });
    if (error) {
      console.error("تعذر قراءة العملاء للحجوزات", error);
      return [];
    }
    return (data || []).map(normalizeClient);
  }

  try {
    const raw = localStorage.getItem("clientTracker.clients");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(normalizeClient) : [];
  } catch (e) {
    console.error("تعذر تحميل العملاء المحليين للحجوزات", e);
    return [];
  }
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
    return raw ? JSON.parse(raw).map((row, index) => normalizeBooking({
      ...row,
      id: row.id || `legacy-${index}`,
    })) : [];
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

  return normalizeBooking({ ...payload, id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) });
}

async function updateBookingInDb(id, payload) {
  if (useSupabase && db) {
    const { data, error } = await db.from("bookings").update(payload).eq("id", id).select("*").single();
    if (error) {
      console.error("تعذر تحديث الحجز في Supabase", error);
      return null;
    }
    return normalizeBooking(data);
  }

  return normalizeBooking({ ...payload, id });
}

async function deleteBookingFromDb(id) {
  if (useSupabase && db) {
    const { error } = await db.from("bookings").delete().eq("id", id);
    if (error) {
      console.error("تعذر حذف الحجز من Supabase", error);
      return false;
    }
  }
  return true;
}

function populateClientOptions() {
  bookingClientSelect.innerHTML = '<option value="">اختاري العميل</option>';
  clients.forEach((client) => {
    const option = document.createElement("option");
    option.value = client.id;
    option.textContent = client.name;
    bookingClientSelect.appendChild(option);
  });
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
      summary.className = "day-content day-client-list";
      dayBookings.forEach((booking) => {
        const clientName = document.createElement("div");
        clientName.textContent = booking.clientName;
        summary.appendChild(clientName);
      });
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
  summaryTotal.textContent = monthBookings.length;
}

function openDayDetails(dateKey) {
  selectedDate = dateKey;
  const dayBookings = getDayBookings(dateKey);
  dayDetails.innerHTML = "";
  if (!dayBookings.length) {
    const empty = document.createElement("div");
    empty.className = "booking-item";
    empty.innerHTML = '<strong>لا يوجد حجز في هذا اليوم</strong><div>يمكنك إضافة حجز جديد.</div><button class="btn-secondary" id="addBookingDayBtn" style="width:100%; margin-top:8px;">+ إضافة حجز</button>';
    dayDetails.appendChild(empty);
    document.getElementById("addBookingDayBtn").addEventListener("click", () => openBookingModal(dateKey));
    return;
  }
  dayBookings.forEach((booking) => {
    const item = document.createElement("div");
    item.className = "booking-item";
    const name = document.createElement("strong");
    name.textContent = booking.clientName;
    const rooms = document.createElement("div");
    rooms.textContent = `الغرف: ${booking.rooms}`;
    const notes = document.createElement("div");
    notes.textContent = booking.notes || "لا يوجد ملاحظات";
    const actions = document.createElement("div");
    actions.className = "booking-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "btn-secondary";
    editButton.textContent = "تعديل";
    editButton.addEventListener("click", () => openBookingModal(dateKey, booking));
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "btn-danger";
    removeButton.textContent = "حذف";
    removeButton.addEventListener("click", () => deleteBooking(booking));
    actions.append(editButton, removeButton);
    item.append(name, rooms, notes, actions);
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

function openBookingModal(dateKey, booking) {
  selectedDate = dateKey;
  bookingForm.reset();
  bookingId.value = booking ? booking.id : "";
  bookingDate.value = booking ? booking.date : dateKey;
  bookingRooms.value = booking ? String(booking.rooms) : "1";
  bookingNotes.value = booking ? booking.notes : "";
  bookingClientSelect.value = booking?.clientId || "";
  if (booking && !bookingClientSelect.value && booking.clientName) {
    const option = document.createElement("option");
    option.value = `legacy:${booking.id}`;
    option.textContent = `${booking.clientName} (غير مسجل)`;
    bookingClientSelect.appendChild(option);
    option.selected = true;
  }
  const isEditing = Boolean(booking);
  bookingModalTitle.textContent = isEditing ? "تعديل الحجز" : `إضافة حجز جديد في ${dateKey}`;
  saveBookingBtn.textContent = isEditing ? "حفظ التعديلات" : "إضافة الحجز";
  deleteBookingBtn.style.display = isEditing ? "inline-block" : "none";
  bookingOverlay.classList.add("open");
  bookingClientSelect.focus();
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

  if (!selectedDate || !bookingDate.value) return;
  const selectedClient = clients.find((client) => client.id === bookingClientSelect.value);
  const existingBooking = bookings.find((booking) => booking.id === bookingId.value);
  if (!selectedClient && !existingBooking) {
    alert("اختاري عميلًا مسجلًا لإضافة الحجز.");
    return;
  }

  const payload = {
    booking_date: bookingDate.value,
    client_id: selectedClient?.id || null,
    client_name: selectedClient?.name || existingBooking?.clientName || "",
    rooms: Number(bookingRooms.value),
    notes: bookingNotes.value.trim(),
  };

  const existingId = bookingId.value;
  const saved = existingId
    ? await updateBookingInDb(existingId, payload)
    : await saveBookingToDb(payload);

  if (saved) {
    if (existingId) {
      bookings = bookings.map((booking) => booking.id === existingId ? saved : booking);
    } else {
      bookings.push(saved);
    }
    saveBookingsLocally();
    closeBookingModal();
    selectedDate = saved.date;
    setCalendarMonth(saved.date);
    buildCalendar();
  } else {
    alert(existingId ? "حصل خطأ في تحديث الحجز. حاولي مرة تانية." : "حصل خطأ في حفظ الحجز. حاولي مرة تانية.");
  }
});

async function deleteBooking(booking) {
  if (!booking?.id || !confirm(`متأكدة إنك عايزة تمسحي حجز "${booking.clientName}"؟`)) return;
  const deleted = await deleteBookingFromDb(booking.id);
  if (!deleted) {
    alert("حصل خطأ في حذف الحجز. حاولي مرة تانية.");
    return;
  }
  bookings = bookings.filter((item) => item.id !== booking.id);
  saveBookingsLocally();
  buildCalendar();
}

function setCalendarMonth(dateKey) {
  const monthKey = dateKey.slice(0, 7);
  if (!Array.from(monthSelect.options).some((option) => option.value === monthKey)) {
    const [year, month] = monthKey.split("-").map(Number);
    const option = document.createElement("option");
    option.value = monthKey;
    option.textContent = new Date(year, month - 1, 1).toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
    monthSelect.appendChild(option);
  }
  monthSelect.value = monthKey;
}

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
deleteBookingBtn.addEventListener("click", () => {
  const booking = bookings.find((item) => item.id === bookingId.value);
  if (booking) deleteBooking(booking);
});

async function init() {
  await ensureDb();
  clients = await loadClients();
  populateClientOptions();
  bookings = await loadBookings();
  initMonthSelect();
  buildCalendar();
}

init();
