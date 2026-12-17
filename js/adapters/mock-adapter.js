import { createDemoData } from "../data/demo-data.js";

const clone = (value) => typeof structuredClone === "function" ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const makeId = (prefix = "item") =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

export function createMockAdapter() {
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
