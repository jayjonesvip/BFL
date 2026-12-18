function confirmAction(title, message, label, action) {
  const dialog = $("#confirmAction");
  dialog.classList.toggle("gameExit", !!g && mode === "call" && !overlay);
  dialog.querySelector("[value=cancel]").textContent = dialog.classList.contains("gameExit") ? "Keep playing" : "Cancel";
  $("#confirmTitle").textContent = title;
  $("#confirmText").textContent = message;
  $("#confirmYes").textContent = label;
  dialog.returnValue = "";
  dialog.onclose = () => {
    if (dialog.returnValue === "yes") action();
  };
  dialog.showModal();
}

// IndexedDB preserves shared object references between actors and the ball.
// Keep the small list entries separate so opening the reel loads no frames.
async function reelStore(operation, id, metadata, frames) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("bfl.highlights", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("clips", { keyPath: "id" });
      request.result.createObjectStore("frames");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const write = operation === "save" || operation === "delete";
      const tx = db.transaction(["clips", "frames"], write ? "readwrite" : "readonly");
      const clips = tx.objectStore("clips"), data = tx.objectStore("frames");
      let result;
      tx.oncomplete = () => resolve(result?.result);
      tx.onabort = () => reject(tx.error);
      try {
        if (operation === "save") {
          data.add(frames, id);
          clips.add(metadata);
        } else if (operation === "delete") {
          data.delete(id);
          clips.delete(id);
        } else result = operation === "list" ? clips.getAll() : data.get(id);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

const highlightSaves = new WeakMap();
function prepareHighlight(frames, result) {
  const button = $("#saveHighlight");
  const show = () => {
    const status = highlightSaves.get(frames);
    button.disabled = status === "Saving…" || status === "Saved";
    button.textContent = status || "Save highlight";
  };
  show();
  button.onclick = async function save() {
    const id = Date.now() + "-" + crypto.getRandomValues(new Uint32Array(1))[0];
    const first = frames[0].state;
    const metadata = {
      id, at: Date.now(), result: result || "Replay",
      teams: selected.map(i => teams[i].abbr), swapped: reverseKits,
      width: viewWidth(), quarter: first.q, seconds: (frames.length - 1) / 60,
    };
    highlightSaves.set(frames, "Saving…");
    show();
    try {
      await reelStore("save", id, metadata, frames);
      highlightSaves.set(frames, "Saved");
    } catch (error) {
      highlightSaves.set(frames, error.name === "QuotaExceededError" ? "Storage full · Retry" : "Save failed · Retry");
    }
    if (button.onclick === save) show();
  };
}

function installHighlights(play) {
  const dialog = $("#reel"), list = $("#reelList"), status = $("#reelStatus");
  function item(clip) {
    const row = document.createElement("div"), watch = document.createElement("button"),
      remove = document.createElement("button"), detail = document.createElement("small");
    clip = { ...clip, teams: clip.teams.map(cityCode) };
    const matchup = clip.teams.join(" vs ");
    detail.textContent = [matchup, clip.quarter === 5 ? "OT" : "Q" + clip.quarter,
      clip.seconds.toFixed(1) + " s", new Date(clip.at).toLocaleString([], {
        month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
      })].join("  ·  ");
    watch.append(clip.result, detail);
    watch.onclick = async () => {
      watch.disabled = true;
      try {
        const frames = await reelStore("load", clip.id);
        if (!frames?.length || clip.teams.some(team => roadIndex(team) < 0)) throw Error();
        if (dialog.open && row.isConnected) play({ ...clip, frames });
      } catch {
        status.textContent = "This replay could not be opened.";
      } finally { watch.disabled = false; }
    };
    remove.textContent = "Delete";
    remove.setAttribute("aria-label", "Delete " + clip.result + " · " + matchup);
    remove.onclick = () => confirmAction("Delete highlight?",
      matchup + " · " + clip.result + " will be removed from this browser.", "Delete",
      async () => {
        try {
          await reelStore("delete", clip.id);
          await refresh();
        } catch { status.textContent = "Could not delete this highlight."; }
      });
    row.append(watch, remove);
    return row;
  }
  async function refresh() {
    list.replaceChildren();
    $("#reelEmpty").hidden = true;
    status.textContent = "Loading…";
    try {
      const clips = await reelStore("list");
      status.textContent = clips.length ? "Saved in this browser" : "No highlights yet";
      $("#reelEmpty").hidden = clips.length > 0;
      list.replaceChildren(...clips.sort((a,b) => b.at - a.at).map(item));
    } catch {
      status.textContent = "Highlight Reel needs local browser storage. Check your site settings.";
    }
  }
  $("#reelBtn").onclick = () => {
    dialog.showModal();
    refresh();
  };
  $("#reelDone").onclick = () => dialog.close();
  dialog.onclose = () => render();
}
