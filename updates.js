// Only hosted copies (including home-screen installs) load this script.
(() => {
  if (!/^https?:$/.test(location.protocol)) {
    document.getElementById("menuOffline").hidden = true;
    return;
  }
  const current = document.getElementById("buildVersion").textContent.slice(1);
  const release = current.split("+")[0].split(".").map(Number);
  const status = document.createElement("small");
  status.id = "offlineStatus";
  status.setAttribute("role", "status");
  const versionLabel = document.getElementById("buildVersion");
  const info = document.createElement("div");
  versionLabel.replaceWith(info);
  info.append(versionLabel, status);
  const menuStatus = document.getElementById("menuOffline");
  function showOffline(label) {
    status.textContent = label;
    const offline = !navigator.onLine;
    const saved = label === "Offline ready";
    menuStatus.dataset.state = offline ? "offline" : saved ? "ready" : "waiting";
    menuStatus.textContent = offline ? "Playing offline" : label;
    if (saved && !offline) {
      const hint = document.createElement("span");
      hint.textContent = "No internet needed.";
      menuStatus.append(hint);
    }
  }
  let registration;
  async function setupOffline() {
    if (!navigator.serviceWorker || !window.caches) {
      showOffline("Online only");
      return;
    }
    const ready = async () => !!await caches.match("./index.html", {cacheName: "bfl-game-" + current});
    try {
      showOffline(await ready() ? "Offline ready" : "Preparing offline play…");
      const reg = await navigator.serviceWorker.register("./sw.js", {updateViaCache: "none"});
      async function report() {
        showOffline(await ready() ? "Offline ready" : "Offline unavailable");
      }
      function track() {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (["activated", "redundant"].includes(worker.state)) report();
        });
      }
      if (registration !== reg) {
        registration = reg;
        reg.addEventListener("updatefound", track);
      }
      track();
      if (!reg.installing) await report();
    } catch {
      if (status.textContent !== "Offline ready") showOffline("Offline unavailable");
    }
  }
  setupOffline();
  window.addEventListener("offline", () => showOffline(status.textContent));
  window.addEventListener("online", setupOffline);
  const safe = () => !document.hidden && atTitle && !g && !document.querySelector("dialog[open]");
  let pending = null, checking = false, retry = 0;

  function isUpdate(version) {
    if (typeof version !== "string" || !/^\d+\.\d+\.\d+\+[a-f0-9]{10}$/.test(version)) return false;
    const parts = version.split("+")[0].split(".").map(Number);
    for (let i = 0; i < release.length; i++) {
      if (parts[i] !== release[i]) return parts[i] > release[i];
    }
    return version !== current;
  }

  function apply() {
    if (!pending || !safe() || navigator.onLine === false) return;
    const url = new URL(location.href);
    // The version file may reach the CDN before the new HTML.
    const now = Date.now();
    const elapsed = now - Number(url.searchParams.get("bflRefresh"));
    if (elapsed >= 0 && elapsed < 60000) {
      clearTimeout(retry);
      retry = setTimeout(check, 60000 - elapsed);
      return;
    }
    url.searchParams.set("bflVersion", pending);
    url.searchParams.set("bflRefresh", now);
    location.replace(url.href);
  }

  async function check() {
    if (checking || document.hidden || navigator.onLine === false) return;
    checking = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch("./version.json?t=" + Date.now(), {
        cache: "no-store", signal: controller.signal,
      });
      if (!res.ok) return;
      const { version } = await res.json();
      pending = isUpdate(version) ? version : null;
      apply();
    } catch {
      // Stay playable offline and try again on reconnect.
    } finally {
      clearTimeout(timer);
      checking = false;
    }
  }

  function onMenu() {
    if (!safe() || checking) return;
    if (pending) apply();
    else check();
  }
  window.addEventListener("pageshow", check);
  window.addEventListener("focus", check);
  window.addEventListener("online", check);
  document.addEventListener("visibilitychange", check);
  document.addEventListener("resume", check);
  document.addEventListener("close", onMenu, true);
  new MutationObserver(onMenu).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  setInterval(check, 5 * 60 * 1000);
  check();
})();
