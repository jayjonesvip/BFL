// Only the hosted build checks for updates. Never interrupt a game or dialog.
(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  const current = document.getElementById("buildVersion").textContent.slice(1);
  const safe = () => !document.hidden && atTitle && !g && !document.querySelector("dialog[open]");
  let checking = false;
  async function check() {
    if (checking || !safe()) return;
    checking = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch("./version.json?t=" + Date.now(), {
        cache: "no-store", signal: controller.signal,
      });
      if (!res.ok) return;
      const { version } = await res.json();
      if (typeof version !== "string" || !/^\d+\.\d+\.\d+\+[a-f0-9]{10}$/.test(version)
          || version === current || !safe()) return;
      const url = new URL(location.href);
      // A CDN can briefly serve new metadata alongside old HTML.
      const last = Number(url.searchParams.get("bflRefresh"));
      if (last > Date.now() - 60000 && last <= Date.now()) return;
      url.searchParams.set("bflVersion", version);
      url.searchParams.set("bflRefresh", Date.now());
      location.replace(url.href);
    } catch {
      // Offline or partially deployed. Keep the current game usable.
    } finally {
      clearTimeout(timer);
      checking = false;
    }
  }
  window.addEventListener("pageshow", check);
  window.addEventListener("online", check);
  document.addEventListener("visibilitychange", check);
  document.addEventListener("close", check, true);
  new MutationObserver(check).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  setInterval(check, 5 * 60 * 1000);
})();
