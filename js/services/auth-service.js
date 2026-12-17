export function createAuthService(api) {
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
