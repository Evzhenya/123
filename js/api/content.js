export function createContentApi(adapter) {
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
