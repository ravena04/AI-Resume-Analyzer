const statusEl = document.getElementById("status");
const authSection = document.getElementById("authSection");
const dashboardSection = document.getElementById("dashboardSection");
const logoutBtn = document.getElementById("logoutBtn");

const analysisList = document.getElementById("analysisList");
const barsEl = document.getElementById("bars");
const scoreHeader = document.getElementById("scoreHeader");
const suggestionsEl = document.getElementById("suggestions");
const missingKeywordsEl = document.getElementById("missingKeywords");

const tokenKey = "resume_jwt";

const setStatus = (msg, isError = false) => {
  statusEl.textContent = msg || "";
  statusEl.style.color = isError ? "var(--danger)" : "var(--muted)";
};

const getToken = () => localStorage.getItem(tokenKey);
const setToken = (token) => localStorage.setItem(tokenKey, token);
const clearToken = () => localStorage.removeItem(tokenKey);

const api = async (path, { method = "GET", body } = {}) => {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed: ${res.status}`);
  }
  return data;
};

const renderBars = (breakdown = {}) => {
  const items = [
    { label: "Keyword Match", key: "keywordMatch" },
    { label: "Formatting", key: "formatting" },
    { label: "Impact Bullets", key: "impactBullets" },
    { label: "Skills Match", key: "skillsMatch" }
  ];

  barsEl.innerHTML = "";
  for (const item of items) {
    const percent = Number(breakdown[item.key] ?? 0);
    const row = document.createElement("div");
    row.className = "barRow";
    row.innerHTML = `
      <div class="muted">${item.label}</div>
      <div class="barTrack"><div class="barFill" style="width:${Math.max(0, Math.min(100, percent))}%"></div></div>
      <div class="percent">${Math.round(percent)}%</div>
    `;
    barsEl.appendChild(row);
  }
};

const renderPills = (ul, values) => {
  ul.innerHTML = "";
  const list = Array.isArray(values) ? values : [];
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "pill";
    li.textContent = "—";
    ul.appendChild(li);
    return;
  }
  for (const v of list) {
    const li = document.createElement("li");
    li.className = "pill";
    li.textContent = String(v);
    ul.appendChild(li);
  }
};

const renderAnalysisDetail = (item) => {
  const ats = Math.round(Number(item?.atsScore ?? 0));
  scoreHeader.innerHTML = `
    <div>
      <div class="muted">ATS Score</div>
      <div class="scoreBig">${ats}</div>
    </div>
    <div class="muted">${new Date(item?.createdAt || Date.now()).toLocaleString()}</div>
  `;

  renderBars(item?.breakdown || {});
  renderPills(suggestionsEl, item?.suggestions);
  renderPills(missingKeywordsEl, item?.missingKeywords);
};

const loadAnalyses = async () => {
  setStatus("Loading your analyses…");
  const data = await api("/api/dashboard/analyses");
  const items = data.items || [];

  analysisList.innerHTML = "";
  if (!items.length) {
    analysisList.innerHTML = `<div class="muted">No analyses yet. Upload a resume and analyze it first.</div>`;
    setStatus("");
    return;
  }

  for (const item of items) {
    const div = document.createElement("div");
    div.className = "listItem";
    div.innerHTML = `
      <div>
        <div><strong>ATS ${Math.round(Number(item.atsScore ?? 0))}</strong></div>
        <div class="muted" style="font-size:12px">${new Date(item.createdAt).toLocaleString()}</div>
      </div>
      <span class="pill">View</span>
    `;
    div.addEventListener("click", async () => {
      try {
        setStatus("Loading analysis…");
        const detail = await api(`/api/dashboard/analyses/${item._id}`);
        renderAnalysisDetail(detail.item);
        setStatus("");
      } catch (e) {
        setStatus(e.message, true);
      }
    });
    analysisList.appendChild(div);
  }

  renderAnalysisDetail(items[0]);
  setStatus("");
};

const setLoggedInUI = (loggedIn) => {
  authSection.style.display = loggedIn ? "none" : "grid";
  dashboardSection.style.display = loggedIn ? "block" : "none";
  logoutBtn.style.display = loggedIn ? "inline-flex" : "none";
};

document.getElementById("registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = Object.fromEntries(fd.entries());
  try {
    setStatus("Registering…");
    const data = await api("/api/auth/register", { method: "POST", body });
    setToken(data.token);
    setLoggedInUI(true);
    await loadAnalyses();
  } catch (err) {
    setStatus(err.message, true);
  }
});

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = Object.fromEntries(fd.entries());
  try {
    setStatus("Logging in…");
    const data = await api("/api/auth/login", { method: "POST", body });
    setToken(data.token);
    setLoggedInUI(true);
    await loadAnalyses();
  } catch (err) {
    setStatus(err.message, true);
  }
});

logoutBtn.addEventListener("click", () => {
  clearToken();
  setLoggedInUI(false);
  setStatus("Logged out.");
});

const init = async () => {
  const token = getToken();
  if (!token) {
    setLoggedInUI(false);
    return;
  }

  try {
    setStatus("Restoring session…");
    await api("/api/auth/me");
    setLoggedInUI(true);
    await loadAnalyses();
  } catch {
    clearToken();
    setLoggedInUI(false);
    setStatus("Session expired/invalid. Please login again.");
  }
};

init();

