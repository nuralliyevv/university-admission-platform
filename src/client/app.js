const state = {
  token: localStorage.getItem("admission_token") || "",
  user: null,
  universities: [],
  roadmap: [],
  compareIds: new Set(),
  checklist: { universityId: "", items: [] }
};

const dom = {
  authPanel: document.getElementById("authPanel"),
  sessionStatus: document.getElementById("sessionStatus"),
  logoutButton: document.getElementById("logoutButton"),
  loginForm: document.getElementById("loginForm"),
  registerForm: document.getElementById("registerForm"),
  searchFilters: document.getElementById("searchFilters"),
  universityCards: document.getElementById("universityCards"),
  comparePanel: document.getElementById("comparePanel"),
  compareTableWrap: document.getElementById("compareTableWrap"),
  recommendationCards: document.getElementById("recommendationCards"),
  loadRecommendations: document.getElementById("loadRecommendations"),
  checklistUniversitySelect: document.getElementById("checklistUniversitySelect"),
  loadChecklistBtn: document.getElementById("loadChecklistBtn"),
  saveChecklistBtn: document.getElementById("saveChecklistBtn"),
  checklistItems: document.getElementById("checklistItems"),
  roadmapTimeline: document.getElementById("roadmapTimeline"),
  chatMessages: document.getElementById("chatMessages"),
  chatForm: document.getElementById("chatForm"),
  chatInput: document.getElementById("chatInput"),
  consultantForm: document.getElementById("consultantForm"),
  ticketList: document.getElementById("ticketList"),
  profileForm: document.getElementById("profileForm"),
  toast: document.getElementById("toast"),
  lockedFeatures: Array.from(document.querySelectorAll(".locked-feature"))
};

init().catch((error) => {
  showToast(error.message || "Unexpected error");
});

async function init() {
  bindEvents();
  await Promise.all([loadRoadmap(), loadUniversities()]);

  if (state.token) {
    await hydrateSession();
  }

  applyAuthUiState();
  renderUniversities();
  renderChecklistUniversityOptions();
}

function bindEvents() {
  dom.loginForm.addEventListener("submit", handleLogin);
  dom.registerForm.addEventListener("submit", handleRegister);
  dom.logoutButton.addEventListener("click", logout);

  dom.searchFilters.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(dom.searchFilters);
    const params = Object.fromEntries(formData.entries());
    await loadUniversities(params);
    renderUniversities();
  });

  dom.universityCards.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const card = event.target.closest(".uni-card");
    const universityId = card?.dataset.universityId;
    if (!universityId) return;

    const action = button.dataset.action;

    if (action === "compare") {
      toggleCompare(universityId);
      renderCompareTable();
      renderUniversities();
      return;
    }

    if (action === "checklist") {
      if (!requireAuth()) return;
      dom.checklistUniversitySelect.value = universityId;
      await loadChecklist(universityId);
      window.scrollTo({ top: document.getElementById("checklistSection").offsetTop - 20, behavior: "smooth" });
      return;
    }
  });

  dom.universityCards.addEventListener("submit", async (event) => {
    const form = event.target.closest("form[data-review-form]");
    if (!form) return;

    event.preventDefault();
    if (!requireAuth()) return;

    const universityId = form.dataset.universityId;
    const formData = new FormData(form);
    const rating = Number(formData.get("rating"));
    const text = String(formData.get("text") || "").trim();

    try {
      await api(`/api/universities/${universityId}/reviews`, {
        method: "POST",
        body: { rating, text }
      });
      showToast("Review submitted. It will appear as unverified until moderation.");
      form.reset();
      await loadUniversities(formToObject(new FormData(dom.searchFilters)));
      renderUniversities();
    } catch (error) {
      showToast(error.message);
    }
  });

  dom.loadRecommendations.addEventListener("click", loadRecommendations);

  dom.loadChecklistBtn.addEventListener("click", async () => {
    if (!requireAuth()) return;
    const universityId = dom.checklistUniversitySelect.value;
    if (!universityId) {
      showToast("Select a university first");
      return;
    }
    await loadChecklist(universityId);
  });

  dom.saveChecklistBtn.addEventListener("click", saveChecklistStatus);

  dom.chatForm.addEventListener("submit", sendChatMessage);
  dom.consultantForm.addEventListener("submit", submitConsultantRequest);

  dom.profileForm.addEventListener("submit", saveProfile);
}

async function handleLogin(event) {
  event.preventDefault();
  const payload = formToObject(new FormData(dom.loginForm));

  try {
    const { token, user } = await api("/api/auth/login", {
      method: "POST",
      auth: false,
      body: payload
    });

    setSession(token, user);
    dom.loginForm.reset();
    showToast("Welcome back");
  } catch (error) {
    showToast(error.message);
  }
}

async function handleRegister(event) {
  event.preventDefault();
  const payload = formToObject(new FormData(dom.registerForm));

  try {
    const { token, user } = await api("/api/auth/register", {
      method: "POST",
      auth: false,
      body: payload
    });

    setSession(token, user);
    dom.registerForm.reset();
    showToast("Account created");
  } catch (error) {
    showToast(error.message);
  }
}

async function hydrateSession() {
  try {
    const { user } = await api("/api/profile");
    state.user = user;
    fillProfileForm();
    await loadTickets();
  } catch {
    logout();
  }
}

function setSession(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem("admission_token", token);
  fillProfileForm();
  applyAuthUiState();
  loadTickets().catch(() => {});
}

function logout() {
  state.token = "";
  state.user = null;
  state.compareIds.clear();
  dom.recommendationCards.innerHTML = "";
  dom.checklistItems.innerHTML = "";
  dom.ticketList.innerHTML = "";
  localStorage.removeItem("admission_token");
  applyAuthUiState();
  renderCompareTable();
  renderUniversities();
  showToast("Session closed");
}

function applyAuthUiState() {
  const isAuth = Boolean(state.user && state.token);

  dom.sessionStatus.textContent = isAuth ? `${state.user.name} signed in` : "Guest mode";
  dom.logoutButton.hidden = !isAuth;
  dom.authPanel.hidden = isAuth;

  dom.lockedFeatures.forEach((section) => {
    section.classList.toggle("locked", !isAuth);
  });
}

async function loadUniversities(filters = {}) {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && String(value).trim()) {
      query.set(key, String(value).trim());
    }
  }

  const url = query.size ? `/api/universities?${query}` : "/api/universities";
  const { universities } = await api(url, { auth: false });
  state.universities = universities;
}

function renderUniversities() {
  if (!state.universities.length) {
    dom.universityCards.innerHTML = "<p>No universities match the selected filters.</p>";
    return;
  }

  dom.universityCards.innerHTML = state.universities
    .map((university) => {
      const selected = state.compareIds.has(university.id);
      const programs = university.programs
        .map((program) => `<li><strong>${escapeHtml(program.faculty)}:</strong> ${escapeHtml(program.description)}</li>`)
        .join("");
      const reviews = university.reviews
        .slice(0, 3)
        .map(
          (review) => `
            <li>
              <strong>${escapeHtml(review.author)}</strong> • ${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}
              <span class="badge ${review.verified ? "" : "warn"}">${review.verified ? "Verified" : "Pending"}</span>
              <div>${escapeHtml(review.text)}</div>
            </li>
          `
        )
        .join("");

      return `
        <article class="uni-card" data-university-id="${university.id}">
          <h4>${escapeHtml(university.name)}</h4>
          <div class="uni-meta">
            <span class="badge">${escapeHtml(university.city)}</span>
            <span class="badge">Min score: ${university.minScore}</span>
            <span class="badge">Tuition: ${university.tuitionUsdPerYear} USD</span>
            <span class="badge">Rating: ${university.averageRating || 0} (${university.reviewCount})</span>
          </div>
          <p class="uni-desc">${escapeHtml(university.admissionCriteria)}</p>
          <p class="uni-desc"><strong>Specializations:</strong> ${escapeHtml(university.specializations.join(", "))}</p>

          <div class="card-actions">
            <button type="button" class="mini-btn" data-action="compare">${
              selected ? "Remove from compare" : "Add to compare"
            }</button>
            <button type="button" class="mini-btn warn" data-action="checklist">Generate checklist</button>
          </div>

          <details>
            <summary>Programs and reviews</summary>
            <ul>${programs}</ul>
            <ul class="review-list">${reviews || "<li>No reviews yet</li>"}</ul>
            <form data-review-form data-university-id="${university.id}" class="stack">
              <label>Rating
                <select name="rating" required>
                  <option value="5">5</option>
                  <option value="4">4</option>
                  <option value="3">3</option>
                  <option value="2">2</option>
                  <option value="1">1</option>
                </select>
              </label>
              <label>Your review
                <input name="text" type="text" minlength="10" placeholder="Share your admission experience" required />
              </label>
              <button class="mini-btn" type="submit">Submit review</button>
            </form>
          </details>
        </article>
      `;
    })
    .join("");

  renderChecklistUniversityOptions();
}

function renderChecklistUniversityOptions() {
  const current = dom.checklistUniversitySelect.value;
  const options = [
    `<option value="">Select university</option>`,
    ...state.universities.map(
      (university) =>
        `<option value="${university.id}" ${current === university.id ? "selected" : ""}>${escapeHtml(
          university.name
        )}</option>`
    )
  ];

  dom.checklistUniversitySelect.innerHTML = options.join("");
}

function toggleCompare(universityId) {
  if (state.compareIds.has(universityId)) {
    state.compareIds.delete(universityId);
    return;
  }

  if (state.compareIds.size >= 3) {
    showToast("You can compare up to 3 universities");
    return;
  }

  state.compareIds.add(universityId);
}

function renderCompareTable() {
  const selected = state.universities.filter((u) => state.compareIds.has(u.id));

  if (!selected.length) {
    dom.comparePanel.hidden = true;
    dom.compareTableWrap.innerHTML = "";
    return;
  }

  dom.comparePanel.hidden = false;

  const rows = [
    ["City", ...selected.map((u) => u.city)],
    ["Min score", ...selected.map((u) => String(u.minScore))],
    ["Tuition USD/year", ...selected.map((u) => String(u.tuitionUsdPerYear))],
    ["Languages", ...selected.map((u) => u.languages.join(", "))],
    ["Top specializations", ...selected.map((u) => u.specializations.slice(0, 3).join(", "))],
    [
      "Document deadline",
      ...selected.map((u) => formatDate(u.deadlines?.documentDeadline || ""))
    ]
  ];

  const head = `<tr><th>Criteria</th>${selected.map((u) => `<th>${escapeHtml(u.name)}</th>`).join("")}</tr>`;
  const body = rows
    .map(
      (row) =>
        `<tr><th>${escapeHtml(row[0])}</th>${row
          .slice(1)
          .map((cell) => `<td>${escapeHtml(cell)}</td>`)
          .join("")}</tr>`
    )
    .join("");

  dom.compareTableWrap.innerHTML = `<table><thead>${head}</thead><tbody>${body}</tbody></table>`;
}

async function loadRecommendations() {
  if (!requireAuth()) return;

  try {
    const { recommendations } = await api("/api/recommendations");
    dom.recommendationCards.innerHTML = recommendations
      .map(
        (item) => `
          <article class="rec-card">
            <h4>${escapeHtml(item.universityName)}</h4>
            <p><strong>Match:</strong> ${item.matchScore}%</p>
            <p><strong>City:</strong> ${escapeHtml(item.city)} • <strong>Tuition:</strong> ${item.tuitionUsdPerYear} USD</p>
            <ul>
              ${(item.reasons.length ? item.reasons : ["General fit based on your profile"])
                .map((reason) => `<li>${escapeHtml(reason)}</li>`)
                .join("")}
            </ul>
          </article>
        `
      )
      .join("");
  } catch (error) {
    showToast(error.message);
  }
}

async function loadChecklist(universityId) {
  try {
    const payload = await api(`/api/universities/${universityId}/checklist`);
    state.checklist = { universityId: payload.universityId, items: payload.checklist };
    renderChecklistItems();
  } catch (error) {
    showToast(error.message);
  }
}

function renderChecklistItems() {
  const items = state.checklist.items || [];

  if (!items.length) {
    dom.checklistItems.innerHTML = "<p>Checklist is empty. Select university and load checklist.</p>";
    return;
  }

  dom.checklistItems.innerHTML = items
    .map(
      (item) => `
        <label class="checklist-item">
          <input type="checkbox" data-check-id="${item.id}" ${item.done ? "checked" : ""} />
          <span>${escapeHtml(item.title)}</span>
        </label>
      `
    )
    .join("");
}

async function saveChecklistStatus() {
  if (!requireAuth()) return;
  if (!state.checklist.universityId) {
    showToast("Load checklist first");
    return;
  }

  const statusMap = {};
  dom.checklistItems.querySelectorAll("input[data-check-id]").forEach((input) => {
    statusMap[input.dataset.checkId] = input.checked;
  });

  try {
    const payload = await api(`/api/universities/${state.checklist.universityId}/checklist`, {
      method: "PUT",
      body: { statusMap }
    });
    state.checklist.items = payload.checklist;
    renderChecklistItems();
    showToast("Checklist saved");
  } catch (error) {
    showToast(error.message);
  }
}

async function loadRoadmap() {
  const { roadmap } = await api("/api/roadmap", { auth: false });
  state.roadmap = roadmap;
  dom.roadmapTimeline.innerHTML = roadmap
    .map(
      (item) => `
        <article class="roadmap-item">
          <h4>${escapeHtml(item.step)}</h4>
          <p>${escapeHtml(item.details)}</p>
          <span class="deadline">Deadline: ${formatDate(item.deadline)}</span>
        </article>
      `
    )
    .join("");
}

async function sendChatMessage(event) {
  event.preventDefault();
  if (!requireAuth()) return;

  const message = dom.chatInput.value.trim();
  if (!message) return;

  addMessage("user", message);
  dom.chatInput.value = "";

  try {
    const { reply } = await api("/api/assistant/chat", {
      method: "POST",
      body: { message }
    });
    addMessage("assistant", reply);
  } catch (error) {
    addMessage("assistant", "Не удалось получить ответ. Попробуйте еще раз.");
    showToast(error.message);
  }
}

function addMessage(role, content) {
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.textContent = content;
  dom.chatMessages.appendChild(div);
  dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
}

async function submitConsultantRequest(event) {
  event.preventDefault();
  if (!requireAuth()) return;

  const payload = formToObject(new FormData(dom.consultantForm));

  try {
    const { ticket } = await api("/api/consultant/request", {
      method: "POST",
      body: payload
    });

    dom.consultantForm.reset();
    showToast(`Request ${ticket.id} created`);
    await loadTickets();
  } catch (error) {
    showToast(error.message);
  }
}

async function loadTickets() {
  if (!state.user) return;
  const { tickets } = await api("/api/consultant/requests");

  if (!tickets.length) {
    dom.ticketList.innerHTML = "<p>No consultant requests yet.</p>";
    return;
  }

  dom.ticketList.innerHTML = tickets
    .map(
      (ticket) => `
        <article class="ticket">
          <strong>${escapeHtml(ticket.id)}</strong> • ${escapeHtml(ticket.status)} • ${formatDate(ticket.createdAt)}
          <div>${escapeHtml(ticket.topic)}</div>
          ${ticket.contact ? `<div>Contact: ${escapeHtml(ticket.contact)}</div>` : ""}
        </article>
      `
    )
    .join("");
}

function fillProfileForm() {
  if (!state.user?.profile) return;

  const profile = state.user.profile;
  dom.profileForm.fullName.value = profile.fullName || "";
  dom.profileForm.city.value = profile.city || "";
  dom.profileForm.examScore.value = profile.examScore || 0;
  dom.profileForm.preferredSpecialization.value = profile.preferredSpecialization || "";
  dom.profileForm.budgetUsdPerYear.value = profile.budgetUsdPerYear || 0;
  dom.profileForm.preferredLanguage.value = profile.preferredLanguage || "";
  dom.profileForm.targetDegree.value = profile.targetDegree || "Bachelor";
  dom.profileForm.needsDormitory.checked = Boolean(profile.needsDormitory);
}

async function saveProfile(event) {
  event.preventDefault();
  if (!requireAuth()) return;

  const form = dom.profileForm;
  const payload = {
    fullName: form.fullName.value.trim(),
    city: form.city.value.trim(),
    examScore: Number(form.examScore.value || 0),
    preferredSpecialization: form.preferredSpecialization.value.trim(),
    budgetUsdPerYear: Number(form.budgetUsdPerYear.value || 0),
    preferredLanguage: form.preferredLanguage.value,
    targetDegree: form.targetDegree.value,
    needsDormitory: form.needsDormitory.checked
  };

  try {
    const { user } = await api("/api/profile", {
      method: "PUT",
      body: payload
    });

    state.user = user;
    applyAuthUiState();
    showToast("Profile updated");
  } catch (error) {
    showToast(error.message);
  }
}

function requireAuth() {
  if (state.user && state.token) {
    return true;
  }

  showToast("Please sign in to use this feature");
  window.scrollTo({ top: 0, behavior: "smooth" });
  return false;
}

async function api(url, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth && state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Request failed with status ${response.status}`);
  }

  return payload;
}

function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => dom.toast.classList.remove("show"), 2500);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function formToObject(formData) {
  const result = {};
  for (const [key, value] of formData.entries()) {
    result[key] = value;
  }
  return result;
}
