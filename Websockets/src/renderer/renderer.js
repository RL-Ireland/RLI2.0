const statusElements = {
  rlStatus: document.getElementById("rlStatus"),
  wsStatus: document.getElementById("wsStatus"),
  relayStatus: document.getElementById("relayStatus")
};
const clientCount = document.getElementById("clientCount");
const logs = document.getElementById("logs");
const statusDock = document.querySelector(".status-dock");

document.getElementById("open-overlay-pages-folder").addEventListener("click", async () => {
  try {
    await window.bridgeApi.openOverlayPagesFolder();
  } catch (error) {
    const entry = document.createElement("div");
    entry.className = "log-entry log-error";
    entry.textContent = `Unable to open overlay pages folder: ${error.message}`;
    logs.prepend(entry);
    console.error(entry.textContent);
  }
});

window.bridgeApi.onStatus((status) => {
  for (const [key, element] of Object.entries(statusElements)) {
    const value = status[key];
    element.textContent = value;
    element.dataset.status = value.toLowerCase();
  }
  clientCount.textContent = String(status.clientCount);

  logs.replaceChildren(
    ...status.logs.map((line) => {
      const item = document.createElement("div");
      item.className = "log-entry";
      item.textContent = line;
      return item;
    })
  );
});

function createUpcomingSeriesCard(index) {
  const slot = index === 1 ? "NEXT" : `QUEUE ${index - 1}`;
  const teamLogo = (team) => {
    const teamId = `other${index}${team}`;
    const inputId = `other-series-${index}-team-${team.toLowerCase()}-logo-input`;
    const imgId = `other-series-${index}-team-${team.toLowerCase()}-logo-img`;
    const labelId = `other-series-${index}-team-${team.toLowerCase()}-logo-label`;
    return `<div class="other-team-logo-area"><img id="${imgId}" class="other-team-logo-img" alt="Team ${team} logo" style="display:none"><label for="${inputId}" class="other-logo-label" id="${labelId}">+</label><input type="file" id="${inputId}" class="other-logo-file-input" accept="image/*"></div>`;
  };
  const teamInput = (team) => `<input type="text" id="other-series-${index}-team-${team.toLowerCase()}-input" class="team-name-textfield tbd-textfield other-team-input" value="${team === "B" && index === 3 ? "TBA" : "TBD"}" maxlength="20" aria-label="Queue ${index} team ${team}">`;

  return `<article class="other-series-card" id="other-series-card-${index}">
    <header class="other-series-card-header">
      <span class="queue-label">${slot}</span>
      <input type="text" id="other-series-${index}-name-input" class="series-name-textfield other-series-name" value="Group Stage" maxlength="25" aria-label="Queue ${index} series name">
      <span class="other-series-visibility-dot visibility-dot-hidden" id="other-series-${index}-vis-dot"></span>
      <input type="text" id="other-series-${index}-visibility-input" class="visibility-textfield visibility-hidden" value="Hidden" readonly aria-label="Queue ${index} visibility">
      <button type="button" class="visibility-toggle-btn other-vis-toggle" id="other-series-${index}-vis-toggle" title="Toggle visibility">⇄</button>
      <button type="button" id="reset-other-series-${index}-btn" class="reset-series-btn small-reset" title="Reset series">Reset</button>
    </header>
    <div class="other-series-matchup-row">
      ${teamLogo("A")}${teamInput("A")}<span class="other-series-vs">vs</span>${teamInput("B")}${teamLogo("B")}
    </div>
    <div class="other-series-details-row">
      <div class="other-series-score-group" aria-label="Queue ${index} series score">
        <input id="other-series-${index}-score-a-value" class="score-value upcoming-score-input" type="number" min="0" max="5" step="1" value="0" aria-label="Queue ${index} team A series score">
        <span class="other-score-sep" aria-hidden="true">—</span>
        <input id="other-series-${index}-score-b-value" class="score-value upcoming-score-input" type="number" min="0" max="5" step="1" value="0" aria-label="Queue ${index} team B series score">
      </div>
      <label class="select-field">Format
        <select id="other-series-${index}-format-select" class="format-select other-format-select">
          <option value="Show Match">Show Match</option><option value="Bo3">Bo3</option><option value="Bo5">Bo5</option><option value="Bo7" selected>Bo7</option><option value="Bo9">Bo9</option>
        </select>
      </label>
    </div>
  </article>`;
}

document.getElementById("other-series-cards-container").innerHTML =
  [1, 2, 3].map(createUpcomingSeriesCard).join("");

window.isIntegratedControlApp = true;

function appendScript(source) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = source;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Unable to load ${source}`));
    document.body.append(script);
  });
}

function recordStartupError(error) {
  const entry = document.createElement("div");
  entry.className = "log-entry log-error";
  entry.textContent = `Control startup error: ${error.message}`;
  logs.prepend(entry);
  statusDock.dataset.startupError = "true";
}

const defaultBroadcastSettings = {
  replayTransitionMs: 2000,
  scoreboardTransitionMs: 2000,
  talkingTransitionMs: 10000,
  goalScoreboardTransitionMs: 1100,
  seriesRotationMs: 11900,
  sponsorRotationMs: 10000,
  blueAccent: "#86cff4",
  orangeAccent: "#ffc274",
  blueMarker: "#2ed8ff",
  orangeMarker: "#ffcd2e",
  inactiveMarker: "#617282",
  blueScoreboard: "#10243a",
  orangeScoreboard: "#302012",
  overlayBlueBase: "#003576",
  overlayOrangeBase: "#ae5600",
  overlayInactiveMarker: "#000000"
};
const broadcastSettings = { ...defaultBroadcastSettings };
const sponsorLogos = [];
let nextSponsorLogoId = 1;
window.broadcastSettings = broadcastSettings;

function isManagedLogoPath(logoPath) {
  if (typeof logoPath !== "string") return false;
  if (/^Images\/teams\/[a-zA-Z0-9_-]+\.(png|jpe?g|gif|webp)$/i.test(logoPath)) return true;

  try {
    const url = new URL(logoPath);
    return url.protocol === "file:" &&
      /^[a-zA-Z0-9_-]+\.(png|jpe?g|gif|webp)$/i.test(url.pathname.split("/").pop() || "");
  } catch {
    return false;
  }
}

function recordSettingsError(message) {
  const entry = document.createElement("div");
  entry.className = "log-entry log-error";
  entry.textContent = `Settings error: ${message}`;
  logs.prepend(entry);
  statusDock.dataset.settingsError = "true";
  console.error(message);
}

function loadBroadcastSettings() {
  try {
    const stored = localStorage.getItem("broadcastSettings");
    if (stored === null) return;

    const parsed = JSON.parse(stored);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Saved broadcast settings must be an object.");
    }

    for (const [key, defaultValue] of Object.entries(defaultBroadcastSettings)) {
      const value = parsed[key];
      if (value === undefined) continue;

      const validNumber = typeof defaultValue === "number" &&
        typeof value === "number" && Number.isInteger(value) &&
        value >= (key === "sponsorRotationMs" ? 1000 : 0) && value <= 60000;
      const validColor = typeof defaultValue === "string" &&
        typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
      if (validNumber || validColor) {
        broadcastSettings[key] = value;
      } else {
        recordSettingsError(`Ignored invalid saved value for "${key}".`);
      }
    }

    if (Array.isArray(parsed.sponsorLogos)) {
      parsed.sponsorLogos.forEach((logo) => {
        if (logo && typeof logo.id === "string" &&
            /^[a-zA-Z0-9_-]{1,80}$/.test(logo.id) &&
            isManagedLogoPath(logo.path) &&
            !sponsorLogos.some((existing) => existing.id === logo.id)) {
          sponsorLogos.push({ id: logo.id, path: logo.path });
          const suffix = Number(logo.id.match(/-(\d+)$/)?.[1]);
          if (Number.isInteger(suffix)) nextSponsorLogoId = Math.max(nextSponsorLogoId, suffix + 1);
        } else {
          recordSettingsError("Ignored an invalid saved sponsor logo.");
        }
      });
    } else if (parsed.sponsorLogos !== undefined) {
      recordSettingsError("Ignored invalid saved sponsor logo list.");
    }
  } catch (error) {
    recordSettingsError(`Unable to load saved preferences: ${error.message}`);
  }
}

function applyBroadcastSettings() {
  const root = document.documentElement;
  root.style.setProperty("--team-blue-accent", broadcastSettings.blueAccent);
  root.style.setProperty("--team-orange-accent", broadcastSettings.orangeAccent);
  root.style.setProperty("--marker-inactive", broadcastSettings.inactiveMarker);
  root.style.setProperty("--scoreboard-blue-side", broadcastSettings.blueScoreboard);
  root.style.setProperty("--scoreboard-orange-side", broadcastSettings.orangeScoreboard);
  window.applyControllerSettings?.();
}

function syncBroadcastSettingsInputs() {
  document.querySelectorAll("[data-setting]").forEach((input) => {
    const key = input.dataset.setting;
    if (Object.hasOwn(broadcastSettings, key)) {
      input.value = String(broadcastSettings[key]);
    }
  });
}

function saveBroadcastSettings() {
  try {
    localStorage.setItem("broadcastSettings", JSON.stringify({
      ...broadcastSettings,
      sponsorLogos
    }));
  } catch (error) {
    recordSettingsError(`Unable to save preferences: ${error.message}`);
  }
  window.publishOverlayColors?.();
}

function renderSponsorLogoList() {
  const list = document.getElementById("sponsor-logo-list");
  const status = document.getElementById("sponsor-manager-status");
  list.replaceChildren();

  sponsorLogos.forEach((logo) => {
    const item = document.createElement("article");
    item.className = "sponsor-logo-item";

    const preview = document.createElement("img");
    preview.className = "sponsor-logo-preview";
    preview.alt = "Sponsor logo preview";
    preview.src = logo.previewUrl || "";
    if (!logo.previewUrl && logo.path) {
      window.bridgeApi.getLegacyAssetUrl(logo.path).then((imageUrl) => {
        if (item.isConnected) preview.src = imageUrl;
      }).catch((error) => recordSettingsError(`Unable to load sponsor logo: ${error.message}`));
    }

    const uploadLabel = document.createElement("label");
    uploadLabel.className = "sponsor-logo-upload";
    uploadLabel.append(document.createTextNode(logo.name || "Sponsor logo"));

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/png,image/jpeg,image/gif,image/webp";
    fileInput.setAttribute("aria-label", "Replace sponsor logo");
    const state = document.createElement("small");
    state.className = "sponsor-logo-state";
    state.textContent = logo.path ? "Ready" : "Choose an image to upload";
    uploadLabel.append(fileInput, state);

    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      if (!["image/png", "image/jpeg", "image/gif", "image/webp"].includes(file.type)) {
        recordSettingsError("Sponsor logos must be PNG, JPEG, GIF, or WebP images.");
        return;
      }

      const relay = typeof WsSubscribers2 === "undefined" ? undefined : WsSubscribers2;
      if (!relay?.webSocketConnected) {
        recordSettingsError("Cannot upload sponsor logo: overlay relay is not connected.");
        return;
      }

      const previewUrl = URL.createObjectURL(file);
      if (logo.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(logo.previewUrl);
      logo.previewUrl = previewUrl;
      logo.name = file.name;
      state.textContent = "Uploading…";
      preview.src = previewUrl;

      try {
        const extensionByMime = {
          "image/png": "png",
          "image/jpeg": "jpg",
          "image/gif": "gif",
          "image/webp": "webp"
        };
        const fileData = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1]);
          reader.onerror = () => reject(reader.error || new Error("Unable to read sponsor image."));
          reader.readAsDataURL(file);
        });
        relay.send("logo", "save", {
          teamId: logo.id,
          fileName: `${logo.id}.${extensionByMime[file.type]}`,
          fileData
        });
      } catch (error) {
        state.textContent = "Upload failed";
        recordSettingsError(`Unable to upload sponsor logo: ${error.message}`);
      }
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "sponsor-logo-remove";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => {
      const index = sponsorLogos.findIndex((entry) => entry.id === logo.id);
      if (index >= 0) sponsorLogos.splice(index, 1);
      if (logo.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(logo.previewUrl);
      saveBroadcastSettings();
      renderSponsorLogoList();
    });

    item.append(preview, uploadLabel, removeButton);
    list.append(item);
  });

  status.textContent = sponsorLogos.length
    ? `${sponsorLogos.filter((logo) => logo.path).length} of ${sponsorLogos.length} sponsor logos ready.`
    : "No sponsor logos added; overlays use the static fallback.";
}

document.getElementById("add-sponsor-logo").addEventListener("click", () => {
  sponsorLogos.push({
    id: `sponsor-${Date.now()}-${nextSponsorLogoId++}`,
    path: ""
  });
  renderSponsorLogoList();
});

loadBroadcastSettings();
applyBroadcastSettings();
syncBroadcastSettingsInputs();
renderSponsorLogoList();

document.querySelectorAll("[data-setting]").forEach((input) => {
  input.addEventListener("input", () => {
    const key = input.dataset.setting;
    const defaultValue = defaultBroadcastSettings[key];
    if (typeof defaultValue === "number" && input.value.trim() === "") {
      return;
    }
    const value = typeof defaultValue === "number" ? Number(input.value) : input.value;
    const minValue = key === "sponsorRotationMs" ? 1000 : 0;
    if (typeof defaultValue === "number" &&
        (!Number.isInteger(value) || value < minValue || value > 60000)) {
      return;
    }
    if (typeof defaultValue === "string" && !/^#[\da-f]{6}$/i.test(value)) {
      return;
    }

    broadcastSettings[key] = value;
    applyBroadcastSettings();
    saveBroadcastSettings();
  });
  input.addEventListener("change", () => {
    const key = input.dataset.setting;
    const defaultValue = defaultBroadcastSettings[key];
    if (typeof defaultValue === "number" &&
        (!Number.isInteger(Number(input.value)) ||
         Number(input.value) < (key === "sponsorRotationMs" ? 1000 : 0) ||
         Number(input.value) > 60000)) {
      input.value = String(broadcastSettings[input.dataset.setting]);
    }
  });
});

document.getElementById("reset-settings").addEventListener("click", () => {
  Object.assign(broadcastSettings, {
    ...defaultBroadcastSettings
  });
  applyBroadcastSettings();
  syncBroadcastSettingsInputs();
  saveBroadcastSettings();
});

const viewTabs = [
  { button: document.getElementById("control-room-tab"), view: document.getElementById("control-room-view") },
  { button: document.getElementById("settings-tab"), view: document.getElementById("settings-view") }
];
viewTabs.forEach(({ button }) => {
  button.addEventListener("click", () => {
    viewTabs.forEach(({ button: tabButton, view }) => {
      const selected = tabButton === button;
      tabButton.classList.toggle("active", selected);
      tabButton.setAttribute("aria-selected", String(selected));
      view.hidden = !selected;
    });
  });
});

async function loadControlLogic() {
  const assetUrl = (asset) => window.bridgeApi.getLegacyAssetUrl(asset);
  const [textfillUrl, gameSocketUrl, relaySocketUrl, obsUrl, controllerUrl, setupUrl, logoUrl] =
    await Promise.all([
      assetUrl("JS/jquery.textfill.js"),
      assetUrl("JS/rl-websocket.js"),
      assetUrl("JS/tempWS.js"),
      assetUrl("JS/OBS.js"),
      assetUrl("JS/controller.js"),
      assetUrl("JS/series_setup.js"),
      assetUrl("Images/rli_logo.png")
    ]);

  await appendScript("https://ajax.googleapis.com/ajax/libs/jquery/3.2.1/jquery.min.js");
  await appendScript(textfillUrl);
  await appendScript(gameSocketUrl);
  await appendScript(relaySocketUrl);
  await appendScript("https://cdn.jsdelivr.net/npm/obs-websocket-js");
  await appendScript(obsUrl);
  await appendScript(controllerUrl);
  await appendScript(setupUrl);

  window.publishOverlayColors = () => {
    const relay = typeof WsSubscribers2 === "undefined" ? undefined : WsSubscribers2;
    if (!relay?.webSocketConnected) return;
    relay.send("Settings", "OverlayColors", {
      blueBase: broadcastSettings.overlayBlueBase,
      orangeBase: broadcastSettings.overlayOrangeBase,
      blueMarker: broadcastSettings.blueMarker,
      orangeMarker: broadcastSettings.orangeMarker,
      inactiveMarker: broadcastSettings.overlayInactiveMarker
    });
    relay.send("Settings", "SponsorLogos", {
      logos: sponsorLogos.filter((logo) => logo.path).map(({ id, path: logoPath }) => ({ id, path: logoPath })),
      rotationMs: broadcastSettings.sponsorRotationMs
    });
  };
  WsSubscribers2.subscribe("Settings", "RequestOverlayColors", window.publishOverlayColors);
  WsSubscribers2.subscribe("Settings", "RequestSponsorLogos", window.publishOverlayColors);
  WsSubscribers2.subscribe("ws", "open", window.publishOverlayColors);
  WsSubscribers2.subscribe("logo", "saved", (data) => {
    const logo = sponsorLogos.find((entry) => entry.id === data?.teamId);
    if (!logo || !isManagedLogoPath(data.savedPath)) {
      return;
    }
    logo.path = data.savedPath;
    saveBroadcastSettings();
    renderSponsorLogoList();
  });
  window.publishOverlayColors();

  document.getElementById("blueImg").src = logoUrl;
  document.getElementById("orangeImg").src = logoUrl;
}

loadControlLogic().catch(recordStartupError);
