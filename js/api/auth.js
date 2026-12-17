export function createAuthApi(adapter) {
  if (!adapter?.auth) throw new TypeError("Auth adapter is required.");
  return {
    signIn: (payload) => adapter.auth.signIn(payload),
    register: (payload) => adapter.auth.register(payload),
    getSession: () => adapter.auth.getSession(),
    getPendingRegistration: () => adapter.auth.getPendingRegistration(),
    signOut: () => adapter.auth.signOut()
  };
}
