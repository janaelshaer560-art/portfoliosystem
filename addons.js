const ADDONS_STORAGE_KEY = "cataloge.addons";
const addonList = document.getElementById("addonList");
const addonForm = document.getElementById("addonForm");
const clientSelect = document.getElementById("clientSelect");

let addons = [];
let clients = [];
let db = null;
let useSupabase = false;

function normalizeAddon(row) {
  return {
    id: row.id,
    clientId: row.client_id || row.clientId || null,
    clientName: row.client_name || row.clientName || "",
    name: row.name || "",
    description: row.description || "",
    price: Number(row.price || 0),
    currency: row.currency || "ج.م",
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
      console.error("تعذر قراءة العملاء للإضافات", error);
      return [];
    }
    return (data || []).map(normalizeClient);
  }

  try {
    const raw = localStorage.getItem("clientTracker.clients");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((row) => normalizeClient({ id: row.id, name: row.name })) : [];
  } catch (e) {
    console.error("تعذر تحميل العملاء المحليين", e);
    return [];
  }
}

async function loadAddons() {
  if (useSupabase && db) {
    const { data, error } = await db.from("addons").select("*").order("created_at", { ascending: false });
    if (error) {
      console.error("تعذر تحميل الإضافات من Supabase", error);
      return [];
    }
    return (data || []).map(normalizeAddon);
  }

  try {
    const raw = localStorage.getItem(ADDONS_STORAGE_KEY);
    return raw ? JSON.parse(raw).map(normalizeAddon) : [];
  } catch (e) {
    console.error("تعذر تحميل الإضافات", e);
    return [];
  }
}

function saveAddonsLocally() {
  localStorage.setItem(ADDONS_STORAGE_KEY, JSON.stringify(addons));
}

async function saveAddon(payload) {
  if (useSupabase && db) {
    const { data, error } = await db.from("addons").insert([payload]).select("*").single();
    if (error) {
      console.error("تعذر حفظ الإضافة في Supabase", error);
      return null;
    }
    return normalizeAddon(data);
  }

  const created = normalizeAddon({ ...payload, id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) });
  addons.unshift(created);
  saveAddonsLocally();
  return created;
}

function populateClientOptions() {
  clientSelect.innerHTML = '<option value="">اختاري العميل</option>';
  clients.forEach((client) => {
    const option = document.createElement("option");
    option.value = client.id;
    option.textContent = client.name;
    clientSelect.appendChild(option);
  });

  const params = new URLSearchParams(window.location.search);
  const clientId = params.get("clientId");
  const clientName = params.get("clientName");
  if (clientId) {
    clientSelect.value = clientId;
  } else if (clientName) {
    const matched = Array.from(clientSelect.options).find((option) => option.textContent === clientName);
    if (matched) {
      clientSelect.value = matched.value;
    }
  }
}

function renderAddons() {
  addonList.innerHTML = "";
  if (!addons.length) {
    addonList.innerHTML = '<div class="addon-card"><strong>لا يوجد إضافات مسجلة بعد</strong><div class="meta">ابدئي بإضافة أول إضافة.</div></div>';
    return;
  }

  addons.forEach((addon) => {
    const card = document.createElement("div");
    card.className = "addon-card";
    card.innerHTML = `<strong>${addon.name}</strong><div class="meta">${addon.clientName || "بدون عميل"}</div><div class="meta">${addon.description || "لا يوجد وصف"}</div><div class="price">${Number(addon.price).toFixed(2)} ${addon.currency || "ج.م"}</div>`;
    addonList.appendChild(card);
  });
}

addonForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const selectedClient = clients.find((client) => client.id === clientSelect.value);
  const payload = {
    client_id: clientSelect.value || null,
    client_name: selectedClient?.name || clientSelect.options[clientSelect.selectedIndex]?.text || "",
    name: document.getElementById("addonName").value.trim(),
    description: document.getElementById("addonDesc").value.trim(),
    price: Number(document.getElementById("addonPrice").value || 0),
    currency: document.getElementById("addonCurrency").value.trim() || "ج.م",
  };

  if (!payload.name) return;
  const saved = await saveAddon(payload);
  if (saved) {
    addons = [saved, ...addons.filter((item) => item.id !== saved.id)];
    saveAddonsLocally();
    addonForm.reset();
    document.getElementById("addonCurrency").value = "ج.م";
    if (clientSelect.value) {
      clientSelect.value = clientSelect.value;
    }
    renderAddons();
  } else {
    alert('حصل خطأ في حفظ الإضافة. حاولي مرة تانية.');
  }
});

async function init() {
  await ensureDb();
  clients = await loadClients();
  addons = await loadAddons();
  populateClientOptions();
  renderAddons();
}

init();
