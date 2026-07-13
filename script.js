// ------------------------------------------------------------------
// مسار العميل — تخزين محلي بسيط في المتصفح (localStorage)
// ------------------------------------------------------------------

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

let clients = loadClients();

// ---------------------- Storage helpers ----------------------

function loadClients() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("تعذر قراءة البيانات المحفوظة:", e);
    return [];
  }
}

function saveClients() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
}

// ---------------------- Stage helpers ----------------------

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

// ---------------------- Rendering ----------------------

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
    return (
      c.name.toLowerCase().includes(query) ||
      c.phone.toLowerCase().includes(query)
    );
  });

  els.grid.innerHTML = "";

  els.emptyState.classList.toggle("hidden", clients.length > 0);
  els.emptyState.textContent =
    clients.length === 0
      ? 'لسه معملتيش أي عميل. دوسي "+ عميل جديد" وابدأي.'
      : "مفيش نتائج مطابقة للبحث.";
  if (clients.length > 0 && filtered.length === 0) {
    els.emptyState.classList.remove("hidden");
  }

  filtered
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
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
      <button type="button" class="card-delete-btn" aria-label="حذف العميل" title="حذف العميل">🗑</button>
    </div>
  `;
  head.querySelector(".client-name").textContent = client.name;
  head.querySelector(".client-phone").textContent = client.phone;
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
  const labels = [
    "معاد البورتفوليو",
    "تاريخ الخلصة",
    "اتضاف على جروب البورتفوليو",
    "اتضاف على جروب الدن",
  ];

  const wrap = document.createElement("div");
  wrap.className = "trail";

  flags.forEach((filled, i) => {
    const step = document.createElement("div");
    step.className = "trail-step";

    const dot = document.createElement("span");
    dot.className = "trail-dot" + (filled ? " filled" : "");

    if (filled) dot.classList.add("filled");

    // show a check or number inside the circle
    dot.innerHTML = filled ? "✓" : (i + 1);

    step.appendChild(dot);

    // connector to next step
    if (i < flags.length - 1) {
      const line = document.createElement("span");
      line.className = "trail-line" + (filled && flags[i + 1] ? " filled" : "");
      step.appendChild(line);
    }

    // label under circle
    const label = document.createElement("div");
    label.className = "stage-label";
    label.textContent = labels[i];
    step.appendChild(label);

    // date or state under label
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

// ---------------------- Modal ----------------------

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

// ---------------------- Form submit / delete ----------------------

els.form.addEventListener("submit", (e) => {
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
    const existing = clients.find((c) => c.id === id);
    if (existing) Object.assign(existing, data);
  } else {
    clients.push({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      createdAt: Date.now(),
      ...data,
    });
  }

  saveClients();
  closeModal();
  render();
});

function deleteClient(id) {
  if (!id) return;
  const target = clients.find((c) => c.id === id);
  const ok = confirm(`متأكدة إنك عايزة تمسحي بيانات "${target ? target.name : "العميل"}"؟`);
  if (!ok) return;
  clients = clients.filter((c) => c.id !== id);
  saveClients();
  closeModal();
  render();
}

els.deleteClientBtn.addEventListener("click", () => deleteClient(els.clientId.value));

els.search.addEventListener("input", render);

// ---------------------- Init ----------------------

render();