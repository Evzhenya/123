export function createContentService(api) {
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
