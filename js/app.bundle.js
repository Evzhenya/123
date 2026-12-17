/* Portable local-file bundle. Generated from js/ modules; no ES module or fetch loading. */
(function () {
  "use strict";
  const factories = {
  "js/app.js": function(require, module, exports) {
const { createMockAdapter } = require("js/adapters/mock-adapter.js");
const { createAuthApi } = require("js/api/auth.js");
const { createContentApi } = require("js/api/content.js");
const { createAuthService } = require("js/services/auth-service.js");
const { createContentService } = require("js/services/content-service.js");
const { createRouter } = require("js/router.js");
const adapter = createMockAdapter();
const authService = createAuthService(createAuthApi(adapter));
const contentService = createContentService(createContentApi(adapter));

const $ = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
})[char]);
const safeExternalUrl = (value) => {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
};
const makeLocalId = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);

let state = null;
let activePeriodId = null;
let editorEnabled = false;
let editorContext = null;
let toastTimer = null;
let hadDemoSession = false;

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

function setPage(route) {
  document.querySelectorAll("[data-page]").forEach((page) => {
    page.classList.toggle("active", page.dataset.page === route);
  });
  document.querySelectorAll(".nav-link").forEach((button) => {
    button.classList.toggle("active", button.dataset.route === route);
  });
  $("menuToggle").setAttribute("aria-expanded", "false");
  document.querySelector(".main-nav").classList.remove("open");
  renderAll();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

createRouter(setPage);

function renderAll() {
  if (!state) return;
  renderPeriods();
  renderContent();
  renderDirector();
  renderMeetings();
  renderStudents();
  renderAccount();
  renderEditorState();
}

function renderPeriods() {
  const grid = $("periodGrid");
  $("periodCount").textContent = state.periods.length + " периодов";
  const cards = state.periods.map((period, index) => {
    const group = state.content[period.id] ?? { exhibits: [], veterans: [] };
    const total = (group.exhibits?.length ?? 0) + (group.veterans?.length ?? 0);
    return `
      <article class="period-card">
        <span class="period-index">${String(index + 1).padStart(2, "0")} / ЭПОХА</span>
        <h2 class="period-title">${escapeHtml(period.title)}</h2>
        <span class="period-description">${total ? total + " материалов в демо-коллекции" : "Материалы скоро появятся"}</span>
        <button class="period-arrow" type="button" data-open-period="${escapeHtml(period.id)}" aria-label="Открыть период ${escapeHtml(period.title)}">↗</button>
        ${editorEnabled ? `
          <div class="card-actions">
            <button class="text-action" type="button" data-edit-period="${escapeHtml(period.id)}">Изменить</button>
            <button class="text-action danger" type="button" data-delete-period="${escapeHtml(period.id)}">Удалить</button>
          </div>` : ""}
      </article>`;
  }).join("");

  grid.innerHTML = cards + (editorEnabled ? `
    <article class="period-card period-add-card">
      <span class="period-index">РЕДАКТОР</span>
      <h2 class="period-title">Новый период</h2>
      <span class="period-description">Добавить раздел коллекции</span>
      <button class="period-arrow" type="button" data-new-period aria-label="Добавить период">＋</button>
    </article>` : "");
  $("periodsView").classList.toggle("hidden", Boolean(activePeriodId));
  $("periodDetail").classList.toggle("hidden", !activePeriodId);
}

function renderMaterialCard(item, kind) {
  return `
    <article class="material-card">
      <h4>${escapeHtml(item.title)}</h4>
      <p>${escapeHtml(item.description)}</p>
      ${editorEnabled ? `
        <div class="card-actions">
          <button class="text-action" type="button" data-edit-material="${escapeHtml(item.id)}" data-kind="${kind}">Изменить</button>
          <button class="text-action danger" type="button" data-delete-material="${escapeHtml(item.id)}" data-kind="${kind}">Удалить</button>
        </div>` : ""}
    </article>`;
}

function renderContent() {
  const container = $("contentGrid");
  if (!activePeriodId) {
    container.innerHTML = "";
    $("periodsView").classList.remove("hidden");
    $("periodDetail").classList.add("hidden");
    return;
  }
  const period = state.periods.find((item) => item.id === activePeriodId);
  if (!period) {
    activePeriodId = null;
    renderPeriods();
    return;
  }
  $("periodTitle").textContent = period.title;
  const group = state.content[activePeriodId] ?? { exhibits: [], veterans: [] };
  const sections = [
    { key: "exhibits", title: "Экспонаты" },
    { key: "veterans", title: "Ветераны" }
  ];
  container.innerHTML = sections.map(({ key, title }) => {
    const items = group[key] ?? [];
    return `
      <section class="content-group">
        <div class="content-group-title">
          <h3>${title}</h3>
          <span class="count-chip">${items.length} ${items.length === 1 ? "запись" : "записей"}</span>
        </div>
        ${items.length ? items.map((item) => renderMaterialCard(item, key)).join("") : '<div class="empty-state">В этом разделе пока нет материалов.</div>'}
        ${editorEnabled ? `<button class="text-action" type="button" data-new-material data-kind="${key}">＋ Добавить ${key === "exhibits" ? "экспонат" : "ветерана"}</button>` : ""}
      </section>`;
  }).join("");
}

function renderDirector() {
  const director = state.director ?? {};
  $("directorContent").innerHTML = `
    <article class="director-card">
      <div class="director-art" aria-hidden="true"><span class="director-monogram">М</span></div>
      <div class="director-copy">
        <div class="eyebrow eyebrow-dark">Хранители истории</div>
        <h2>${escapeHtml(director.title || "Заведующий музеем")}</h2>
        <p>${escapeHtml(director.bio)}</p>
        <div class="director-caption">МУЗЕЙ ПАМЯТИ · ДЕМОНСТРАЦИОННЫЙ МАТЕРИАЛ</div>
        ${editorEnabled ? '<div class="card-actions"><button class="text-action" type="button" data-edit-director>Изменить биографию</button></div>' : ""}
      </div>
    </article>`;
}

function renderMeetings() {
  const query = $("searchMeetings").value.trim().toLowerCase();
  const items = state.meetings.filter((item) =>
    (item.title + " " + item.description + " " + item.date).toLowerCase().includes(query)
  );
  $("meetingsList").innerHTML = items.length ? items.map((item) => `
    <article class="meeting-card">
      <div class="meeting-date"><strong>${escapeHtml(item.date.split(" ")[0])}</strong><span>${escapeHtml(item.date.split(" ").slice(1).join(" "))}</span></div>
      <div class="meeting-content">
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.description)}</p>
        <div class="meeting-meta"><span>${escapeHtml(item.type || "Встреча")}</span><span>ДЕМО-ЗАПИСЬ</span></div>
        ${editorEnabled ? `
          <div class="card-actions">
            <button class="text-action" type="button" data-edit-meeting="${escapeHtml(item.id)}">Изменить</button>
            <button class="text-action danger" type="button" data-delete-meeting="${escapeHtml(item.id)}">Удалить</button>
          </div>` : ""}
      </div>
    </article>`).join("") : '<div class="empty-state">По вашему запросу ничего не найдено.</div>';
}

function renderStudents() {
  const query = $("searchStudents").value.trim().toLowerCase();
  const items = state.students.filter((item) =>
    (item.title + " " + item.description).toLowerCase().includes(query)
  );
  $("studentsList").innerHTML = items.length ? items.map((item) => {
    const link = safeExternalUrl(item.link);
    return `
      <article class="student-card">
        <span class="student-label">ИССЛЕДОВАТЕЛЬСКИЙ ПРОЕКТ</span>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.description)}</p>
        ${link ? `<a class="student-link" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">Открыть работу ↗</a>` : ""}
        ${editorEnabled ? `
          <div class="card-actions">
            <button class="text-action" type="button" data-edit-student="${escapeHtml(item.id)}">Изменить</button>
            <button class="text-action danger" type="button" data-delete-student="${escapeHtml(item.id)}">Удалить</button>
          </div>` : ""}
      </article>`;
  }).join("") : '<div class="empty-state">По вашему запросу ничего не найдено.</div>';

  if (editorEnabled && !$("newStudentButton")) {
    $("studentsList").insertAdjacentHTML("beforebegin", '<button class="text-action" id="newStudentButton" type="button">＋ Добавить работу</button>');
  } else if (!editorEnabled) {
    $("newStudentButton")?.remove();
  }
}

function renderAccount() {
  const session = authService.getSession();
  $("accountAuth").classList.toggle("hidden", Boolean(session));
  $("accountSession").classList.toggle("hidden", !session);
  $("accountButtonLabel").textContent = session ? "Демо-профиль" : "Личный кабинет";

  if (session) {
    hadDemoSession = true;
    $("profileName").textContent = session.name || "Участник";
    $("profileEmail").textContent = session.email;
  } else if (hadDemoSession) {
    document.querySelector(".account-tabs").classList.remove("hidden");
    document.querySelectorAll("[data-account-tab]").forEach((button, index) => {
      const active = index === 0;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    $("loginForm").classList.remove("hidden");
    $("registerForm").classList.add("hidden");
    $("confirmationPanel").classList.add("hidden");
    hadDemoSession = false;
  }
}
function renderEditorState() {
  $("editorDock").classList.toggle("enabled", editorEnabled);
  $("editorStatus").textContent = editorEnabled
    ? "Демо-редактор активен · изменения временные"
    : "Редактор выключен";
  $("editorToggle").textContent = editorEnabled
    ? "Выключить демо-редактор"
    : "Включить демо-редактор";
}

function openPeriod(id) {
  activePeriodId = id;
  renderPeriods();
  renderContent();
}

function openEditor(context) {
  if (!editorEnabled) return;
  editorContext = context;
  const form = $("contentForm");
  let title = "";
  let fields = "";

  if (context.type === "period") {
    const item = context.id ? state.periods.find((entry) => entry.id === context.id) : null;
    title = item ? "Изменить период" : "Новый период";
    fields = `<label for="fieldTitle">Название периода</label><input id="fieldTitle" name="title" value="${escapeHtml(item?.title ?? "")}" required maxlength="100">`;
  } else if (context.type === "material") {
    const item = context.id ? (state.content[context.periodId]?.[context.kind] ?? []).find((entry) => entry.id === context.id) : null;
    title = item ? "Изменить материал" : (context.kind === "exhibits" ? "Новый экспонат" : "Новая запись о ветеране");
    fields = `
      <label for="fieldTitle">Название</label><input id="fieldTitle" name="title" value="${escapeHtml(item?.title ?? "")}" required maxlength="140">
      <label for="fieldDescription">Описание</label><textarea id="fieldDescription" name="description" maxlength="2000">${escapeHtml(item?.description ?? "")}</textarea>`;
  } else if (context.type === "director") {
    title = "Биография заведующего";
    fields = `
      <label for="fieldTitle">Заголовок</label><input id="fieldTitle" name="title" value="${escapeHtml(state.director.title ?? "")}" required>
      <label for="fieldDescription">Текст биографии</label><textarea id="fieldDescription" name="description" maxlength="4000">${escapeHtml(state.director.bio ?? "")}</textarea>`;
  } else if (context.type === "meeting") {
    const item = context.id ? state.meetings.find((entry) => entry.id === context.id) : null;
    title = item ? "Изменить встречу" : "Новая встреча";
    fields = `
      <label for="fieldDate">Дата</label><input id="fieldDate" name="date" value="${escapeHtml(item?.date ?? "")}" placeholder="12 мая 2025">
      <label for="fieldTitle">Название</label><input id="fieldTitle" name="title" value="${escapeHtml(item?.title ?? "")}" required maxlength="140">
      <label for="fieldDescription">Описание</label><textarea id="fieldDescription" name="description" maxlength="2000">${escapeHtml(item?.description ?? "")}</textarea>
      <label for="fieldType">Тип встречи</label><input id="fieldType" name="type" value="${escapeHtml(item?.type ?? "Встреча")}">`;
  } else if (context.type === "student") {
    const item = context.id ? state.students.find((entry) => entry.id === context.id) : null;
    title = item ? "Изменить работу" : "Новая работа студента";
    fields = `
      <label for="fieldTitle">Название</label><input id="fieldTitle" name="title" value="${escapeHtml(item?.title ?? "")}" required maxlength="140">
      <label for="fieldDescription">Описание</label><textarea id="fieldDescription" name="description" maxlength="2000">${escapeHtml(item?.description ?? "")}</textarea>
      <label for="fieldLink">Ссылка (необязательно)</label><input id="fieldLink" name="link" type="url" value="${escapeHtml(item?.link ?? "")}" placeholder="https://example.com">`;
  }

  $("dialogTitle").textContent = title;
  form.innerHTML = fields + `
    <div class="demo-callout">Изменения существуют только до обновления страницы. Это локальный макет редактора.</div>
    <div class="dialog-actions">
      <button class="button button-outline-dark" type="button" id="cancelEdit">Отмена</button>
      <button class="button button-primary" type="submit">Сохранить в демо</button>
    </div>`;
  $("contentDialog").showModal();
}

function closeEditor() {
  $("contentDialog").close();
  editorContext = null;
}

async function saveEditor(event) {
  event.preventDefault();
  if (!editorContext) return;
  const values = Object.fromEntries(new FormData($("contentForm")).entries());
  const context = editorContext;
  try {
    if (context.type === "period") {
      if (context.id) await contentService.updatePeriod(context.id, values);
      else await contentService.createPeriod(values);
    } else if (context.type === "material") {
      if (context.id) await contentService.updateMaterial(context.kind, context.periodId, context.id, values);
      else await contentService.createMaterial(context.kind, context.periodId, values);
    } else if (context.type === "director") {
      await contentService.updateDirector({ title: values.title, bio: values.description });
    } else if (context.type === "meeting") {
      if (context.id) await contentService.updateMeeting(context.id, values);
      else await contentService.createMeeting(values);
    } else if (context.type === "student") {
      const safeLink = values.link ? safeExternalUrl(values.link) : "";
      if (values.link && !safeLink) throw new Error("Ссылка должна начинаться с http:// или https://.");
      const item = { title: values.title, description: values.description, link: safeLink };
      if (context.id) await contentService.updateStudent(context.id, item);
      else await contentService.createStudent(item);
    }
    state = await contentService.getSnapshot();
    closeEditor();
    renderAll();
    showToast("Демо-изменение применено до обновления страницы.");
  } catch (error) {
    showToast(error.message || "Не удалось сохранить изменение.");
  }
}

async function handleAction(event) {
  const target = event.target.closest("button");
  if (!target) return;

  if (target.matches("[data-open-period]")) {
    openPeriod(target.dataset.openPeriod);
  } else if (target.matches("#backPeriods")) {
    activePeriodId = null;
    renderPeriods();
    renderContent();
  } else if (target.matches("#editorToggle")) {
    editorEnabled = !editorEnabled;
    renderAll();
    showToast(editorEnabled ? "Демо-редактор включён." : "Демо-редактор выключен.");
  } else if (target.matches("[data-new-period]")) {
    openEditor({ type: "period" });
  } else if (target.matches("[data-edit-period]")) {
    openEditor({ type: "period", id: target.dataset.editPeriod });
  } else if (target.matches("[data-delete-period]")) {
    const id = target.dataset.deletePeriod;
    if (window.confirm("Удалить демонстрационный период и все его материалы?")) {
      await contentService.deletePeriod(id);
      if (activePeriodId === id) activePeriodId = null;
      state = await contentService.getSnapshot();
      renderAll();
      showToast("Демо-период удалён.");
    }
  } else if (target.matches("[data-new-material]")) {
    openEditor({ type: "material", kind: target.dataset.kind, periodId: activePeriodId });
  } else if (target.matches("[data-edit-material]")) {
    openEditor({ type: "material", kind: target.dataset.kind, periodId: activePeriodId, id: target.dataset.editMaterial });
  } else if (target.matches("[data-delete-material]")) {
    if (window.confirm("Удалить эту демонстрационную запись?")) {
      await contentService.deleteMaterial(target.dataset.kind, activePeriodId, target.dataset.deleteMaterial);
      state = await contentService.getSnapshot();
      renderAll();
      showToast("Демо-запись удалена.");
    }
  } else if (target.matches("[data-edit-director]")) {
    openEditor({ type: "director" });
  } else if (target.matches("[data-edit-meeting]")) {
    openEditor({ type: "meeting", id: target.dataset.editMeeting });
  } else if (target.matches("[data-delete-meeting]")) {
    if (window.confirm("Удалить демонстрационную встречу?")) {
      await contentService.deleteMeeting(target.dataset.deleteMeeting);
      state = await contentService.getSnapshot();
      renderMeetings();
      showToast("Демо-встреча удалена.");
    }
  } else if (target.matches("#newStudentButton")) {
    openEditor({ type: "student" });
  } else if (target.matches("[data-edit-student]")) {
    openEditor({ type: "student", id: target.dataset.editStudent });
  } else if (target.matches("[data-delete-student]")) {
    if (window.confirm("Удалить демонстрационную работу?")) {
      await contentService.deleteStudent(target.dataset.deleteStudent);
      state = await contentService.getSnapshot();
      renderStudents();
      showToast("Демо-работа удалена.");
    }
  } else if (target.matches("[data-account-tab]")) {
    const tab = target.dataset.accountTab;
    document.querySelectorAll("[data-account-tab]").forEach((button) => {
      const active = button.dataset.accountTab === tab;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    $("loginForm").classList.toggle("hidden", tab !== "login");
    $("registerForm").classList.toggle("hidden", tab !== "register");
    $("confirmationPanel").classList.add("hidden");
  } else if (target.matches("#continueDemo")) {
    const pending = await authService.getPendingRegistration();
    if (!pending) return showToast("Сначала заполните форму регистрации.");
    const session = await authService.signIn({ email: pending.email, name: pending.name });
    renderAccount();
    showToast("Открыт временный демо-профиль.");
  } else if (target.matches("#backToAccount")) {
    document.querySelector(".account-tabs").classList.remove("hidden");
    document.querySelectorAll("[data-account-tab]").forEach((button, index) => {
      const active = index === 0;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    $("loginForm").classList.remove("hidden");
    $("registerForm").classList.add("hidden");
    $("confirmationPanel").classList.add("hidden");
  } else if (target.matches("#logoutButton")) {
    await authService.signOut();
    renderAccount();
    showToast("Демо-сеанс завершён.");
  } else if (target.matches("#closeNotice")) {
    $("demoNotice").classList.add("hidden");
  } else if (target.matches("#dialogClose") || target.matches("#cancelEdit")) {
    closeEditor();
  }
}

async function initialize() {
  await authService.initialize();
  state = await contentService.getSnapshot();
  renderAll();
  const initialRoute = window.location.hash.replace(/^#\/?/, "") || "home";
  setPage(initialRoute);
}

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = $("loginEmail").value.trim();
  try {
    await authService.signIn({ email });
    renderAccount();
    showToast("Открыт временный демо-профиль.");
  } catch (error) {
    showToast(error.message || "Не удалось открыть демо-профиль.");
  }
});

$("registerForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("registerName").value.trim();
  const email = $("registerEmail").value.trim();
  try {
    const result = await authService.register({ name, email });
    $("confirmationText").textContent = `В рабочей версии письмо с подтверждением будет отправлено на ${result.email}.`;
    document.querySelector(".account-tabs").classList.add("hidden");
    $("loginForm").classList.add("hidden");
    $("registerForm").classList.add("hidden");
    $("confirmationPanel").classList.remove("hidden");
  } catch (error) {
    showToast(error.message || "Не удалось продолжить регистрацию.");
  }
});

$("contentForm").addEventListener("submit", saveEditor);
$("searchMeetings").addEventListener("input", renderMeetings);
$("searchStudents").addEventListener("input", renderStudents);
$("menuToggle").addEventListener("click", () => {
  const nav = document.querySelector(".main-nav");
  const open = nav.classList.toggle("open");
  $("menuToggle").setAttribute("aria-expanded", String(open));
});
$("dialogClose").addEventListener("click", closeEditor);
$("contentDialog").addEventListener("click", (event) => {
  if (event.target === $("contentDialog")) closeEditor();
});
document.addEventListener("click", handleAction);

initialize().catch((error) => {
  console.error("[museum-demo] initialization failed", error);
  $("periodGrid").innerHTML = '<div class="empty-state">Не удалось загрузить демонстрационные данные. Обновите страницу.</div>';
  showToast("Ошибка запуска интерфейса.");
});

  },
  "js/router.js": function(require, module, exports) {
const allowedRoutes = new Set(["home", "archive", "director", "meetings", "students", "account"]);

exports.createRouter = function createRouter(onChange) {
  function resolve() {
    const route = window.location.hash.replace(/^#\/?/, "") || "home";
    const safeRoute = allowedRoutes.has(route) ? route : "home";
    onChange(safeRoute);
  }

  function navigate(route) {
    const safeRoute = allowedRoutes.has(route) ? route : "home";
    window.location.hash = "/" + safeRoute;
  }

  window.addEventListener("hashchange", resolve);
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-route]");
    if (!trigger) return;
    event.preventDefault();
    navigate(trigger.dataset.route);
  });

  resolve();
  return { navigate };
}

  },
  "js/api/auth.js": function(require, module, exports) {
exports.createAuthApi = function createAuthApi(adapter) {
  if (!adapter?.auth) throw new TypeError("Auth adapter is required.");
  return {
    signIn: (payload) => adapter.auth.signIn(payload),
    register: (payload) => adapter.auth.register(payload),
    getSession: () => adapter.auth.getSession(),
    getPendingRegistration: () => adapter.auth.getPendingRegistration(),
    signOut: () => adapter.auth.signOut()
  };
}

  },
  "js/api/content.js": function(require, module, exports) {
exports.createContentApi = function createContentApi(adapter) {
  if (!adapter?.content) throw new TypeError("Content adapter is required.");
  return {
    getSnapshot: () => adapter.content.getSnapshot(),
    createPeriod: (values) => adapter.content.createPeriod(values),
    updatePeriod: (id, values) => adapter.content.updatePeriod(id, values),
    deletePeriod: (id) => adapter.content.deletePeriod(id),
    createMaterial: (kind, periodId, values) => adapter.content.createMaterial(kind, periodId, values),
    updateMaterial: (kind, periodId, id, values) => adapter.content.updateMaterial(kind, periodId, id, values),
    deleteMaterial: (kind, periodId, id) => adapter.content.deleteMaterial(kind, periodId, id),
    updateDirector: (values) => adapter.content.updateDirector(values),
    createMeeting: (values) => adapter.content.createMeeting(values),
    updateMeeting: (id, values) => adapter.content.updateMeeting(id, values),
    deleteMeeting: (id) => adapter.content.deleteMeeting(id),
    createStudent: (values) => adapter.content.createStudent(values),
    updateStudent: (id, values) => adapter.content.updateStudent(id, values),
    deleteStudent: (id) => adapter.content.deleteStudent(id)
  };
}

  },
  "js/services/auth-service.js": function(require, module, exports) {
exports.createAuthService = function createAuthService(api) {
  let currentSession = null;
  return {
    async initialize() {
      currentSession = await api.getSession();
      return currentSession;
    },
    async signIn(payload) {
      currentSession = await api.signIn(payload);
      return currentSession;
    },
    async register(payload) {
      return api.register(payload);
    },
    async getPendingRegistration() {
      return api.getPendingRegistration();
    },
    getSession() {
      return currentSession;
    },
    async signOut() {
      await api.signOut();
      currentSession = null;
    }
  };
}

  },
  "js/services/content-service.js": function(require, module, exports) {
exports.createContentService = function createContentService(api) {
  return {
    getSnapshot: () => api.getSnapshot(),
    createPeriod: (values) => api.createPeriod(values),
    updatePeriod: (id, values) => api.updatePeriod(id, values),
    deletePeriod: (id) => api.deletePeriod(id),
    createMaterial: (kind, periodId, values) => api.createMaterial(kind, periodId, values),
    updateMaterial: (kind, periodId, id, values) => api.updateMaterial(kind, periodId, id, values),
    deleteMaterial: (kind, periodId, id) => api.deleteMaterial(kind, periodId, id),
    updateDirector: (values) => api.updateDirector(values),
    createMeeting: (values) => api.createMeeting(values),
    updateMeeting: (id, values) => api.updateMeeting(id, values),
    deleteMeeting: (id) => api.deleteMeeting(id),
    createStudent: (values) => api.createStudent(values),
    updateStudent: (id, values) => api.updateStudent(id, values),
    deleteStudent: (id) => api.deleteStudent(id)
  };
}

  },
  "js/adapters/mock-adapter.js": function(require, module, exports) {
const { createDemoData } = require("js/data/demo-data.js");
const clone = (value) => typeof structuredClone === "function" ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const makeId = (prefix = "item") =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

exports.createMockAdapter = function createMockAdapter() {
  const data = createDemoData();
  let session = null;
  let pendingRegistration = null;

  function ensureGroup(periodId) {
    data.content[periodId] ??= { exhibits: [], veterans: [] };
    return data.content[periodId];
  }

  return {
    mode: "mock",
    auth: {
      async signIn({ email, name = "" }) {
        const cleanEmail = String(email ?? "").trim().toLowerCase();
        if (!cleanEmail || !cleanEmail.includes("@")) {
          throw new Error("Введите корректный email.");
        }
        session = {
          id: "demo-" + makeId("user"),
          email: cleanEmail,
          name: String(name || cleanEmail.split("@")[0]),
          mode: "demo",
          emailConfirmed: false
        };
        return clone(session);
      },
      async register({ email, name }) {
        const cleanEmail = String(email ?? "").trim().toLowerCase();
        if (!cleanEmail || !cleanEmail.includes("@")) {
          throw new Error("Введите корректный email.");
        }
        pendingRegistration = {
          email: cleanEmail,
          name: String(name ?? "").trim()
        };
        return { email: cleanEmail, confirmationRequired: true, sent: false };
      },
      async getSession() {
        return session ? clone(session) : null;
      },
      async signOut() {
        session = null;
        return true;
      },
      async getPendingRegistration() {
        return pendingRegistration ? clone(pendingRegistration) : null;
      }
    },
    content: {
      async getSnapshot() {
        return clone(data);
      },
      async createPeriod(values) {
        const item = { id: makeId("period"), title: String(values.title ?? "").trim() };
        data.periods.push(item);
        ensureGroup(item.id);
        return clone(item);
      },
      async updatePeriod(id, values) {
        const item = data.periods.find((entry) => entry.id === id);
        if (!item) throw new Error("Период не найден.");
        item.title = String(values.title ?? "").trim();
        return clone(item);
      },
      async deletePeriod(id) {
        data.periods = data.periods.filter((entry) => entry.id !== id);
        delete data.content[id];
        return true;
      },
      async createMaterial(kind, periodId, values) {
        if (!["exhibits", "veterans"].includes(kind)) throw new Error("Неизвестный раздел.");
        const item = { id: makeId(kind), title: String(values.title ?? "").trim(), description: String(values.description ?? "").trim() };
        ensureGroup(periodId)[kind].push(item);
        return clone(item);
      },
      async updateMaterial(kind, periodId, id, values) {
        const item = (ensureGroup(periodId)[kind] ?? []).find((entry) => entry.id === id);
        if (!item) throw new Error("Материал не найден.");
        item.title = String(values.title ?? "").trim();
        item.description = String(values.description ?? "").trim();
        return clone(item);
      },
      async deleteMaterial(kind, periodId, id) {
        const group = ensureGroup(periodId);
        group[kind] = (group[kind] ?? []).filter((entry) => entry.id !== id);
        return true;
      },
      async updateDirector(values) {
        data.director = { ...data.director, ...values };
        return clone(data.director);
      },
      async createMeeting(values) {
        const item = { id: makeId("meeting"), date: values.date ?? "", title: values.title ?? "", description: values.description ?? "", type: values.type ?? "Встреча" };
        data.meetings.unshift(item);
        return clone(item);
      },
      async updateMeeting(id, values) {
        const item = data.meetings.find((entry) => entry.id === id);
        if (!item) throw new Error("Встреча не найдена.");
        Object.assign(item, values);
        return clone(item);
      },
      async deleteMeeting(id) {
        data.meetings = data.meetings.filter((entry) => entry.id !== id);
        return true;
      },
      async createStudent(values) {
        const item = { id: makeId("student"), title: values.title ?? "", description: values.description ?? "", link: values.link ?? "" };
        data.students.unshift(item);
        return clone(item);
      },
      async updateStudent(id, values) {
        const item = data.students.find((entry) => entry.id === id);
        if (!item) throw new Error("Работа не найдена.");
        Object.assign(item, values);
        return clone(item);
      },
      async deleteStudent(id) {
        data.students = data.students.filter((entry) => entry.id !== id);
        return true;
      }
    }
  };
}

  },
  "js/data/demo-data.js": function(require, module, exports) {
exports.createDemoData = function createDemoData() {
  return {
    periods: [
      { id: "period-1", title: "1800–1850" },
      { id: "period-2", title: "1850–1900" },
      { id: "period-3", title: "1900–1914" },
      { id: "period-4", title: "1914–1918" },
      { id: "period-5", title: "1918–1941" },
      { id: "period-6", title: "1941–1945" },
      { id: "period-7", title: "1945–1991" },
      { id: "period-8", title: "1991–2000" },
      { id: "period-9", title: "2000 — наше время" }
    ],
    content: {
      "period-1": {
        exhibits: [
          { id: "e-101", title: "Предметы повседневной жизни", description: "Демонстрационная запись о вещах, которые помогают представить быт людей первой половины XIX века." }
        ],
        veterans: []
      },
      "period-2": {
        exhibits: [
          { id: "e-201", title: "Город и ремесло", description: "Пример карточки экспоната: инструменты, документы и предметы, связанные с развитием ремесла и городской жизни." }
        ],
        veterans: []
      },
      "period-3": { exhibits: [], veterans: [] },
      "period-4": {
        exhibits: [
          { id: "e-401", title: "Письма и документы эпохи", description: "Макет описания архивных материалов. Здесь позднее можно будет разместить реальные документы и их историю." }
        ],
        veterans: [
          { id: "v-401", title: "Семейные воспоминания", description: "Демонстрационная карточка для рассказа о человеке и его судьбе." }
        ]
      },
      "period-5": { exhibits: [], veterans: [] },
      "period-6": {
        exhibits: [
          { id: "e-601", title: "Память о Великой Отечественной войне", description: "Раздел для фотографий, писем, наград и других свидетельств военного времени." },
          { id: "e-602", title: "Фронтовые письма", description: "Пример описания писем и личных архивов. Текст можно заменить материалами музея." }
        ],
        veterans: [
          { id: "v-601", title: "Истории ветеранов", description: "Место для биографий, воспоминаний и фотографий ветеранов." },
          { id: "v-602", title: "Труженики тыла", description: "Демонстрационная запись для рассказов о людях, которые поддерживали страну в тылу." }
        ]
      },
      "period-7": {
        exhibits: [
          { id: "e-701", title: "Музейная летопись", description: "Фотографии и документы, отражающие жизнь учреждения и местного сообщества во второй половине XX века." }
        ],
        veterans: []
      },
      "period-8": { exhibits: [], veterans: [] },
      "period-9": {
        exhibits: [
          { id: "e-901", title: "Современная история музея", description: "Раздел для новых поступлений, цифровых копий и историй, которые создаются сегодня." }
        ],
        veterans: []
      }
    },
    director: {
      title: "Заведующий музеем",
      bio: "Музей сохраняет свидетельства времени и собирает истории людей, которые формируют память места. Здесь будет размещена биография заведующего, рассказ о музейной работе, экспедициях, встречах и развитии коллекции. Этот текст — демонстрационный пример, его можно заменить реальной информацией."
    },
    meetings: [
      { id: "meeting-1", date: "12 мая 2025", title: "Встреча поколений", description: "Демонстрационное описание встречи: беседа со старшими поколениями, семейные истории и разговор о том, как бережно передавать память.", type: "Встреча" },
      { id: "meeting-2", date: "03 октября 2025", title: "История в семейном архиве", description: "Пример музейного события, посвящённого фотографиям, письмам и документам из семейных архивов.", type: "Лекция" }
    ],
    students: [
      { id: "student-1", title: "История одной фотографии", description: "Учебный исследовательский проект о том, как по деталям снимка можно восстановить историю семьи и места.", link: "" },
      { id: "student-2", title: "Устная история: интервью", description: "Пример работы с воспоминаниями очевидцев: подготовка вопросов, запись беседы и бережная работа с источниками.", link: "" },
      { id: "student-3", title: "Музей рядом с нами", description: "Творческий проект о предметах, зданиях и людях, которые хранят историю родного края.", link: "" }
    ]
  };
}

  }
  };
  const cache = Object.create(null);
  function normalize(from, request) {
    // Generated module IDs are rooted at the project folder (for example,
    // "js/adapters/mock-adapter.js"), not relative to the importing file.
    if (request.startsWith("js/")) return request;
    const base = from.split("/").slice(0, -1);
    for (const part of request.split("/")) {
      if (!part || part === ".") continue;
      if (part === "..") base.pop(); else base.push(part);
    }
    return base.join("/");
  }
  function load(id) {
    if (cache[id]) return cache[id].exports;
    const factory = factories[id];
    if (!factory) throw new Error("Module not found: " + id);
    const module = { exports: {} };
    cache[id] = module;
    factory((request) => load(normalize(id, request)), module, module.exports);
    return module.exports;
  }
  load("js/app.js");
})();
