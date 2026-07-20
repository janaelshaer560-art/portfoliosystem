const STORAGE_KEY = "clientTracker.clients";

const els = {
  grid: document.getElementById("cardsGrid"),
  emptyState: document.getElementById("emptyState"),
  search: document.getElementById("searchInput"),
  statTotal: document.getElementById("statTotal"),
  statDone: document.getElementById("statDone"),
  statProgress: document.getElementById("statProgress"),

  openAddBtn: document.getElementById("openAddBtn"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  overlay: document.getElementById("modalOverlay"),
  modalTitle: document.getElementById("modalTitle"),
  form: document.getElementById("clientForm"),

  clientId: document.getElementById("clientId"),
  nameInput: document.getElementById("nameInput"),
  phoneInput: document.getElementById("phoneInput"),
  portfolioDateInput: document.getElementById("portfolioDateInput"),
  finishDateInput: document.getElementById("finishDateInput"),
  portfolioGroupCheck: document.getElementById("portfolioGroupCheck"),
  denGroupCheck: document.getElementById("denGroupCheck"),
  noteInput: document.getElementById("noteInput"),
  deleteClientBtn: document.getElementById("deleteClientBtn"),
};

let clients = [];
let db = null;
let useSupabase = false;

function normalizeClient(row) {
  return {
    id: row.id || row._id || String(Date.now()),
    name: row.name || "",
    phone: row.phone || "",
    note: row.note || null,
    portfolioDate: row.portfolioDate || row.portfolio_date || null,
    finishDate: row.finishDate || row.finish_date || null,
    portfolioGroup: Boolean(row.portfolioGroup ?? row.portfolio_group),
    denGroup: Boolean(row.denGroup ?? row.den_group),
    createdAt: row.createdAt || row.created_at ? new Date(row.createdAt || row.created_at).getTime() : Date.now(),
  };
}

function toDbPayload(data) {
  return {
    name: data.name,
    phone: data.phone,
    note: data.note,
    portfolio_date: data.portfolioDate,
    finish_date: data.finishDate,
    portfolio_group: data.portfolioGroup,
    den_group: data.denGroup,
  };
}

async function ensureDb() {
  await window.initSupabase();
  db = window.supabaseClient;
  useSupabase = Boolean(db);
}

async function loadClients() {
  if (useSupabase && db) {
    const { data, error } = await db.from("clients").select("*").order("created_at", { ascending: false });
    if (error) {
      console.error("تعذر قراءة العملاء من Supabase", error);
      return [];
    }
    return (data || []).map(normalizeClient);
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(normalizeClient) : [];
  } catch (e) {
    console.error("تعذر قراءة البيانات المحفوظة:", e);
    return [];
  }
}

function saveClientsLocally() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
}

async function createClient(data) {
  if (useSupabase && db) {
    const { data: inserted, error } = await db.from("clients").insert([toDbPayload(data)]).select("*").single();
    if (error) {
      console.error("تعذر حفظ العميل في Supabase", error);
      return null;
    }
    return normalizeClient(inserted);
  }

  const newClient = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    createdAt: Date.now(),
    ...data,
  };
  return newClient;
}

async function updateClient(id, data) {
  if (useSupabase && db) {
    const { data: updated, error } = await db.from("clients").update(toDbPayload(data)).eq("id", id).select("*").single();
    if (error) {
      console.error("تعذر تحديث العميل في Supabase", error);
      return null;
    }
    return normalizeClient(updated);
  }

  const existing = clients.find((client) => client.id === id);
  if (existing) {
    Object.assign(existing, data);
    saveClientsLocally();
  }
  return existing || null;
}

async function deleteClientFromDb(id) {
  if (useSupabase && db) {
    const { error: bookingError } = await db.from("bookings").delete().eq("client_id", id);
    if (bookingError) console.error("تعذر حذف الحجوزات", bookingError);

    const { error: addonError } = await db.from("addons").delete().eq("client_id", id);
    if (addonError) console.error("تعذر حذف الإضافات", addonError);

    const { error } = await db.from("clients").delete().eq("id", id);
    if (error) {
      console.error("تعذر حذف العميل من Supabase", error);
      return false;
    }
    return true;
  }

  return true;
}

function stageFlags(client) {
  return [
    Boolean(client.portfolioDate),
    Boolean(client.finishDate),
    Boolean(client.portfolioGroup),
    Boolean(client.denGroup),
  ];
}

function completedCount(client) {
  return stageFlags(client).filter(Boolean).length;
}

function isDone(client) {
  return completedCount(client) === 4;
}

function formatDate(value) {
  if (!value) return null;
  const d = new Date(value + "T00:00:00");
  if (isNaN(d)) return null;
  return d.toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" });
}

function render() {
  const query = els.search.value.trim().toLowerCase();

  const filtered = clients.filter((c) => {
    if (!query) return true;
    return (c.name || "").toLowerCase().includes(query) || (c.phone || "").toLowerCase().includes(query);
  });

  els.grid.innerHTML = "";

  els.emptyState.classList.toggle("hidden", clients.length > 0);
  els.emptyState.textContent = clients.length === 0 ? 'لسه معملتيش أي عميل. دوسي "+ عميل جديد" وابدأي.' : "مفيش نتائج مطابقة للبحث.";
  if (clients.length > 0 && filtered.length === 0) {
    els.emptyState.classList.remove("hidden");
  }

  filtered
    .slice()
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .forEach((client) => els.grid.appendChild(buildCard(client)));

  renderStats();
}

function renderStats() {
  const total = clients.length;
  const done = clients.filter(isDone).length;
  els.statTotal.textContent = total;
  els.statDone.textContent = done;
  els.statProgress.textContent = total - done;
}

function openAddonsPage(client) {
  const params = new URLSearchParams();
  params.set("clientId", client.id);
  params.set("clientName", client.name);
  window.location.href = `addons.html?${params.toString()}`;
}

function buildCard(client) {
  const flags = stageFlags(client);
  const done = flags.every(Boolean);

  const card = document.createElement("article");
  card.className = "client-card";
  card.addEventListener("click", () => openModal(client));

  const head = document.createElement("div");
  head.className = "client-card-head";
  head.innerHTML = `
    <div>
      <h3 class="client-name"></h3>
      <p class="client-phone"></p>
    </div>
    <div class="card-head-actions">
      <span class="status-pill ${done ? "done" : "progress"}">
        ${done ? "المسار اكتمل" : `${flags.filter(Boolean).length}/4 خطوات`}
      </span>
      <button type="button" class="btn-secondary card-addon-btn" aria-label="إضافة إضافة" title="إضافة إضافة">إضافة إضافة</button>
      <button type="button" class="card-delete-btn" aria-label="حذف العميل" title="حذف العميل">🗑</button>
    </div>
  `;
  head.querySelector(".client-name").textContent = client.name;
  head.querySelector(".client-phone").textContent = client.phone;
  head.querySelector(".card-addon-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    openAddonsPage(client);
  });
  head.querySelector(".card-delete-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    deleteClient(client.id);
  });
  card.appendChild(head);

  card.appendChild(buildTrail(flags, client));

  if (client.note) {
    const noteBox = document.createElement("div");
    noteBox.className = "client-note";
    noteBox.textContent = client.note;
    card.appendChild(noteBox);
  }

  const meta = document.createElement("div");
  meta.className = "client-meta";
  const parts = [];
  if (client.portfolioDate) parts.push(`معاد البورتفوليو: ${formatDate(client.portfolioDate)}`);
  if (client.finishDate) parts.push(`اتخلص معاه: ${formatDate(client.finishDate)}`);
  meta.textContent = parts.length ? parts.join(" · ") : "لسه مفيش تواريخ متسجلة";
  card.appendChild(meta);

  return card;
}

function buildTrail(flags, client) {
  const labels = ["معاد البورتفوليو", "تاريخ الخلصة", "اتضاف على جروب البورتفوليو", "اتضاف على جروب الدن"];

  const wrap = document.createElement("div");
  wrap.className = "trail";

  flags.forEach((filled, i) => {
    const step = document.createElement("div");
    step.className = "trail-step";

    const dot = document.createElement("span");
    dot.className = "trail-dot" + (filled ? " filled" : "");
    if (filled) dot.classList.add("filled");
    dot.innerHTML = filled ? "✓" : i + 1;
    step.appendChild(dot);

    if (i < flags.length - 1) {
      const line = document.createElement("span");
      line.className = "trail-line" + (filled && flags[i + 1] ? " filled" : "");
      step.appendChild(line);
    }

    const label = document.createElement("div");
    label.className = "stage-label";
    label.textContent = labels[i];
    step.appendChild(label);

    const dateEl = document.createElement("div");
    dateEl.className = "stage-date";
    if (i === 0 && client.portfolioDate) dateEl.textContent = formatDate(client.portfolioDate);
    else if (i === 1 && client.finishDate) dateEl.textContent = formatDate(client.finishDate);
    else if (i === 2) dateEl.textContent = client.portfolioGroup ? "مُضاف" : "غير مضاف";
    else if (i === 3) dateEl.textContent = client.denGroup ? "مُضاف" : "غير مضاف";
    else dateEl.textContent = "-";
    step.appendChild(dateEl);

    wrap.appendChild(step);
  });

  return wrap;
}

function openModal(client) {
  els.form.reset();

  if (client) {
    els.modalTitle.textContent = "بيانات العميل";
    els.clientId.value = client.id;
    els.nameInput.value = client.name;
    els.phoneInput.value = client.phone;
    els.portfolioDateInput.value = client.portfolioDate || "";
    els.finishDateInput.value = client.finishDate || "";
    els.portfolioGroupCheck.checked = Boolean(client.portfolioGroup);
    els.denGroupCheck.checked = Boolean(client.denGroup);
    els.noteInput.value = client.note || "";
    els.deleteClientBtn.style.display = "inline-block";
  } else {
    els.modalTitle.textContent = "عميل جديد";
    els.clientId.value = "";
    els.noteInput.value = "";
    els.deleteClientBtn.style.display = "none";
  }

  els.overlay.classList.add("open");
  els.nameInput.focus();
}

function closeModal() {
  els.overlay.classList.remove("open");
}

els.openAddBtn.addEventListener("click", () => openModal(null));
els.closeModalBtn.addEventListener("click", closeModal);
els.overlay.addEventListener("click", (e) => {
  if (e.target === els.overlay) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

els.form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = els.clientId.value;
  const data = {
    name: els.nameInput.value.trim(),
    phone: els.phoneInput.value.trim(),
    portfolioDate: els.portfolioDateInput.value || null,
    finishDate: els.finishDateInput.value || null,
    portfolioGroup: els.portfolioGroupCheck.checked,
    denGroup: els.denGroupCheck.checked,
    note: els.noteInput.value.trim() || null,
  };

  if (!data.name || !data.phone) return;

  if (id) {
    const updated = await updateClient(id, data);
    if (updated) {
      clients = clients.map((client) => (client.id === id ? { ...client, ...updated } : client));
      saveClientsLocally();
      closeModal();
      render();
    } else {
      alert('حصل خطأ في تحديث بيانات العميل. حاولي مرة تانية.');
    }
  } else {
    const created = await createClient(data);
    if (created) {
      clients = [created, ...clients];
      saveClientsLocally();
      closeModal();
      render();
    } else {
      alert('حصل خطأ في حفظ بيانات العميل. حاولي مرة تانية. الرجاء التحقق من إعدادات Supabase.');
    }
  }
});

async function deleteClient(id) {
  if (!id) return;
  const target = clients.find((client) => client.id === id);
  const ok = confirm(`متأكدة إنك عايزة تمسحي بيانات "${target ? target.name : "العميل"}"؟`);
  if (!ok) return;

  const removed = await deleteClientFromDb(id);
  if (removed) {
    clients = clients.filter((client) => client.id !== id);
    saveClientsLocally();
    closeModal();
    render();
  }
}

els.deleteClientBtn.addEventListener("click", () => deleteClient(els.clientId.value));
els.search.addEventListener("input", render);

async function init() {
  await ensureDb();
  clients = await loadClients();
  render();
}

init();