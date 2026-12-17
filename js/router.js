const allowedRoutes = new Set(["home", "archive", "director", "meetings", "students", "account"]);

export function createRouter(onChange) {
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
