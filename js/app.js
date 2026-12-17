import { createMockAdapter } from "./adapters/mock-adapter.js";
import { createAuthApi } from "./api/auth.js";
import { createContentApi } from "./api/content.js";
import { createAuthService } from "./services/auth-service.js";
import { createContentService } from "./services/content-service.js";
import { createRouter } from "./router.js";
import { API_BASE_URL } from "./config.js";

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
  const verificationResult = new URLSearchParams(window.location.search).get("email_verified");
  const initialRoute = verificationResult ? "account" : (window.location.hash.replace(/^#\/?/, "") || "home");
  setPage(initialRoute);
  if (verificationResult) {
    document.querySelector(".account-tabs").classList.add("hidden");
    $("loginForm").classList.add("hidden");
    $("registerForm").classList.add("hidden");
    $("confirmationPanel").classList.remove("hidden");
    $("confirmationText").textContent = verificationResult === "1"
      ? "Адрес электронной почты успешно подтверждён. Аккаунт не создавался, данные пользователя не сохранялись."
      : "Ссылка недействительна или срок её действия истёк. Запросите новое письмо.";
    history.replaceState(null, "", window.location.pathname + window.location.hash);
  }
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
  const submitButton = $("registerForm").querySelector('button[type="submit"]');
  if (!API_BASE_URL) {
    showToast("Сначала настройте адрес Cloudflare Worker в js/config.js.");
    return;
  }
  submitButton.disabled = true;
  submitButton.textContent = "Отправляем письмо…";
  try {
    const response = await fetch(`${API_BASE_URL.replace(/\\/$/, "")}/api/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Не удалось отправить письмо.");
    $("confirmationText").textContent = `Письмо отправлено на ${email}. Откройте ссылку из письма в течение 15 минут. Аккаунт не создаётся.`;
    document.querySelector(".account-tabs").classList.add("hidden");
    $("loginForm").classList.add("hidden");
    $("registerForm").classList.add("hidden");
    $("confirmationPanel").classList.remove("hidden");
  } catch (error) {
    showToast(error.message || "Не удалось отправить письмо.");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Отправить ссылку подтверждения";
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
