// Compact Help mini-menu, guide popups, and error detail sheet.
(() => {
  const WELCOME_KEY = "ek21_studio_seen_welcome_v1";
  const RELEASES_PAGE = "https://github.com/cjs675/ek21-studio/releases";

  const TOPICS = [
    {
      id: "quickstart",
      title: "Quick Start",
      summary: "Connect, remap, and save in under a minute.",
      steps: [
        ["01", "Switch to wired USB", "Set the EK21 physical mode switch to Wired and plug directly into your Mac. Wireless modes (2.4GHz / BT) cannot carry VIA updates."],
        ["02", "Keep only one app connected", "macOS locks raw HID exclusively. Close other EK21 Studio windows, VIA, or Epomaker Hub tabs before connecting."],
        ["03", "Pick a tab and edit", "Keymap changes save immediately to onboard memory. On Lighting, click Save to Pad when you want colors persisted across unplugs."],
      ],
      note: "Target hardware: EPOMAKER EK21 (RDMCTMZT, VID 0x36B0 / PID 0x3066, VIA v12).",
    },
    {
      id: "keymap",
      title: "Layers & Rotary Knob",
      summary: "Understand the 4 onboard layers and encoder bindings.",
      steps: [
        ["01", "Four layers", "L0 is Windows base, L1 is Mac base, L2 is Windows Fn (held via MO(2)), and L3 is Mac Fn (held via MO(3))."],
        ["02", "Remapping any key", "Click a keycap on the pad, search or browse categories on the right, and click a keycode. It writes straight to the pad."],
        ["03", "Encoder 0 (rotary knob)", "Turn left/right live above the grid (CCW ↺ / CW ↻). Click the round key at (0, 0) to remap the knob press."],
        ["04", "Raw hex codes", "Need a QMK keycode not in the list? Enter 0x0000–0xFFFF in Raw QMK Keycode and press Apply."],
      ],
      note: "Switch between L0 (Win) and L1 (Mac) using TO(0) / TO(1) or the pad's onboard shortcut.",
    },
    {
      id: "lighting",
      title: "Lighting & EEPROM",
      summary: "Control whole-board RGB Matrix safely.",
      steps: [
        ["01", "Live preview", "Moving the Effect, Color, Brightness, or Speed controls streams live over VIA channel 0x03 without wearing flash memory."],
        ["02", "Save to Pad", "Click Save to Pad once you like the look. That sends CUSTOM_SAVE so the pad remembers it after unplugging."],
        ["03", "Hue drift fix", "If the LED shade looks slightly off from the color swatch, fine-tune with the Hue (0–255) and Sat (0–255) sliders directly."],
      ],
      note: "Stock VIA channel 0x03 controls whole-board RGB Matrix only. Arbitrary per-key colors require custom QMK/OpenRGB firmware.",
    },
    {
      id: "macros",
      title: "Macros",
      summary: "Store up to 16 text macros in the 802-byte buffer.",
      steps: [
        ["01", "Write your slots", "Type plain text into M0–M15. Watch the meter at the top—each slot uses its UTF-8 byte length plus 1 terminator byte."],
        ["02", "Write Macros", "Click Write Macros to send the whole buffer to the EK21 in 28-byte VIA packets."],
        ["03", "Bind a macro to a key", "Open Keymap → select a key → pick the Macros category → assign M0–M15."],
      ],
      note: "Keep backup copies via Profiles → Export JSON before big macro rewrites.",
    },
    {
      id: "profiles",
      title: "Profiles & Backup",
      summary: "Save and restore the entire EK21 configuration.",
      steps: [
        ["01", "Export JSON", "Saves all 4 layers, knob CW/CCW bindings, RGB state, and all 16 macros to ek21-profile.json."],
        ["02", "Import JSON", "Loads a saved JSON file and writes every layer, encoder, RGB value (saved to EEPROM), and macro buffer straight to the pad."],
        ["03", "Refresh", "Use Refresh in the top bar anytime to re-read ground truth from the hardware."],
      ],
      note: "Profiles are plain readable JSON with zero cloud sync.",
    },
    {
      id: "troubleshooting",
      title: "Troubleshooting",
      summary: "Fix the most common connection errors fast.",
      steps: [
        ["01", "Already in use / exclusive access", "Only one process can open EK21 raw HID at once on macOS. Quit duplicate EK21 Studio windows (dev or /Applications), VIA desktop, or Chromium tabs using usevia.app / hub.epomaker.com."],
        ["02", "Not found / disconnected", "Confirm the physical switch is set to Wired mode (not BT or 2.4G) and plug directly into a USB port or reliable adapter."],
        ["03", "Permission blocked (0xE00002E2)", "Open System Settings → Privacy & Security → Input Monitoring, allow EK21 Studio, then reopen the app."],
        ["04", "Click any red status message", "Long error messages never stay hidden—click the red message in the tab bar to open the full error detail popup."],
      ],
      note: "Run `make check` in the repo to verify backend tests anytime.",
    },
  ];

  function el(id) {
    return document.getElementById(id);
  }

  function make(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  let currentTopicIdx = 0;

  function closeMenu() {
    const menu = el("helpMenu");
    const btn = el("btnHelp");
    if (!menu || !btn) return;
    menu.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  }

  function toggleMenu() {
    const menu = el("helpMenu");
    const btn = el("btnHelp");
    if (!menu || !btn) return;
    const willOpen = menu.hidden;
    menu.hidden = !willOpen;
    btn.setAttribute("aria-expanded", String(willOpen));
  }

  function openModal(buildBodyFn) {
    closeMenu();
    const backdrop = el("modalBackdrop");
    const box = el("modalContent");
    if (!backdrop || !box) return;
    box.replaceChildren();
    buildBodyFn(box);
    backdrop.hidden = false;
    const closeBtn = box.querySelector("[data-focus-close]");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    const backdrop = el("modalBackdrop");
    if (backdrop) backdrop.hidden = true;
  }

  function openTopic(topicId) {
    const idx = TOPICS.findIndex((t) => t.id === topicId);
    currentTopicIdx = idx >= 0 ? idx : 0;
    const topic = TOPICS[currentTopicIdx];

    openModal((box) => {
      const head = make("div", "modal-head");
      const titleWrap = make("div");
      titleWrap.appendChild(make("span", "micro-label", `Guide ${String(currentTopicIdx + 1).padStart(2, "0")} / ${String(TOPICS.length).padStart(2, "0")}`));
      titleWrap.appendChild(make("h2", "modal-title", topic.title));
      titleWrap.appendChild(make("p", "modal-sub", topic.summary));

      const closeX = make("button", "s-btn s-btn-secondary s-btn-sm", "Close");
      closeX.setAttribute("data-focus-close", "true");
      closeX.addEventListener("click", closeModal);
      head.append(titleWrap, closeX);

      const list = make("div", "guide-steps");
      topic.steps.forEach(([num, heading, body]) => {
        const row = make("div", "guide-step");
        row.appendChild(make("span", "step-num mono", num));
        const text = make("div");
        text.appendChild(make("div", "step-heading", heading));
        text.appendChild(make("p", "step-body", body));
        row.appendChild(text);
        list.appendChild(row);
      });

      const foot = make("div", "modal-foot");
      const prevBtn = make("button", "s-btn s-btn-secondary s-btn-sm", "← Prev");
      prevBtn.disabled = currentTopicIdx === 0;
      prevBtn.addEventListener("click", () => openTopic(TOPICS[currentTopicIdx - 1].id));

      const nextBtn = make("button", "s-btn s-btn-braun s-btn-sm", currentTopicIdx === TOPICS.length - 1 ? "Done" : "Next →");
      nextBtn.addEventListener("click", () => {
        if (currentTopicIdx === TOPICS.length - 1) closeModal();
        else openTopic(TOPICS[currentTopicIdx + 1].id);
      });

      const nav = make("div", "modal-nav");
      nav.append(prevBtn, nextBtn);

      foot.append(make("span", "modal-note", topic.note), nav);
      box.append(head, list, foot);
    });
  }

  function openWelcome() {
    openModal((box) => {
      const head = make("div", "modal-head");
      const titleWrap = make("div");
      titleWrap.appendChild(make("span", "micro-label", "Welcome"));
      titleWrap.appendChild(make("h2", "modal-title", "Getting around EK21 Studio"));
      titleWrap.appendChild(make("p", "modal-sub", "Three quick tips before you start remapping."));
      head.appendChild(titleWrap);

      const list = make("div", "guide-steps");
      [
        ["01", "Wired USB only", "Flip the pad to wired mode and keep only one EK21 configurator open at a time."],
        ["02", "Keymap writes live · Lighting saves manually", "Key & knob changes write instantly. On Lighting, press Save to Pad to commit to EEPROM."],
        ["03", "Help is always one click away", "Use the ? Help menu in the top bar—or the tiny ? buttons beside each section—for quick popups."],
      ].forEach(([num, heading, body]) => {
        const row = make("div", "guide-step");
        row.appendChild(make("span", "step-num mono", num));
        const text = make("div");
        text.appendChild(make("div", "step-heading", heading));
        text.appendChild(make("p", "step-body", body));
        row.appendChild(text);
        list.appendChild(row);
      });

      const foot = make("div", "modal-foot");
      const openGuide = make("button", "s-btn s-btn-secondary s-btn-sm", "Open Full Guide");
      openGuide.addEventListener("click", () => openTopic("quickstart"));

      const gotIt = make("button", "s-btn s-btn-braun s-btn-sm", "Got it");
      gotIt.setAttribute("data-focus-close", "true");
      gotIt.addEventListener("click", () => {
        try { localStorage.setItem(WELCOME_KEY, "1"); } catch (_) {}
        closeModal();
      });

      const nav = make("div", "modal-nav");
      nav.append(openGuide, gotIt);
      foot.append(make("span", "modal-note", "You can reopen this anytime under Help → Welcome Tips."), nav);
      box.append(head, list, foot);
    });
  }

  function openErrorPopup(message) {
    openModal((box) => {
      const head = make("div", "modal-head");
      const titleWrap = make("div");
      titleWrap.appendChild(make("span", "micro-label", "Connection / Action Error"));
      titleWrap.appendChild(make("h2", "modal-title", "Details & Fix"));
      const closeX = make("button", "s-btn s-btn-secondary s-btn-sm", "Close");
      closeX.setAttribute("data-focus-close", "true");
      closeX.addEventListener("click", closeModal);
      head.append(titleWrap, closeX);

      const errBox = make("pre", "error-detail mono", message || "Unknown error.");

      const tips = make("div", "guide-steps");
      [
        ["01", "Check duplicate windows", "Close any other EK21 Studio window (dev or /Applications), VIA desktop, or browser tab using the pad."],
        ["02", "Verify wired mode", "Set the EK21 physical switch to Wired USB and try clicking Connect EK21 again."],
      ].forEach(([num, heading, body]) => {
        const row = make("div", "guide-step");
        row.appendChild(make("span", "step-num mono", num));
        const text = make("div");
        text.appendChild(make("div", "step-heading", heading));
        text.appendChild(make("p", "step-body", body));
        row.appendChild(text);
        tips.appendChild(row);
      });

      const foot = make("div", "modal-foot");
      const openTroubleshoot = make("button", "s-btn s-btn-secondary s-btn-sm", "Troubleshooting");
      openTroubleshoot.addEventListener("click", () => openTopic("troubleshooting"));
      const okBtn = make("button", "s-btn s-btn-primary s-btn-sm", "Close");
      okBtn.addEventListener("click", closeModal);
      const nav = make("div", "modal-nav");
      nav.append(openTroubleshoot, okBtn);
      foot.append(make("span", "modal-note", "Click any red status message to reopen this dialog."), nav);
      box.append(head, errBox, tips, foot);
    });
  }

  function parseVersion(tag) {
    return String(tag || "")
      .trim()
      .replace(/^v/i, "")
      .split(".")
      .map((n) => parseInt(n, 10) || 0);
  }

  function compareVersions(a, b) {
    const pa = parseVersion(a);
    const pb = parseVersion(b);
    const len = Math.max(pa.length, pb.length, 3);
    for (let i = 0; i < len; i++) {
      const da = pa[i] || 0;
      const db = pb[i] || 0;
      if (da !== db) return da > db ? 1 : -1;
    }
    return 0;
  }

  function pickPlatformAssets(assets, os) {
    const list = Array.isArray(assets) ? assets : [];
    if (os === "macos") {
      return list.filter((a) => /\.dmg$/i.test(a.name));
    }
    if (os === "linux") {
      return list.filter((a) => /\.(AppImage|deb)$/i.test(a.name));
    }
    return list;
  }

  async function openExternal(url) {
    const invoke = window.__TAURI__?.core?.invoke;
    if (!invoke) return;
    await invoke("open_release_url", { url });
  }

  async function getAppInfo() {
    const invoke = window.__TAURI__?.core?.invoke;
    if (invoke) {
      try { return await invoke("get_app_info"); } catch (_) {}
    }
    return { version: "0.1.0", os: "macos", arch: "aarch64" };
  }

  async function checkForUpdates() {
    const invoke = window.__TAURI__?.core?.invoke;
    const info = await getAppInfo();
    openModal((box) => {
      const head = make("div", "modal-head");
      const titleWrap = make("div");
      titleWrap.appendChild(make("span", "micro-label", "Updates"));
      titleWrap.appendChild(make("h2", "modal-title", "Checking for updates…"));
      titleWrap.appendChild(make("p", "modal-sub", `Current version: v${info.version}`));
      const closeX = make("button", "s-btn s-btn-secondary s-btn-sm", "Close");
      closeX.setAttribute("data-focus-close", "true");
      closeX.addEventListener("click", closeModal);
      head.append(titleWrap, closeX);
      box.append(head, make("p", "step-body update-loading", "Checking signed GitHub release manifest…"));
    });

    try {
      if (!invoke) throw new Error("Tauri updater unavailable outside the desktop app.");
      const result = await invoke("check_app_update");
      const isNewer = Boolean(result.available);
      const latestTag = result.version ? `v${String(result.version).replace(/^v/i, "")}` : `v${info.version}`;

      openModal((box) => {
        const head = make("div", "modal-head");
        const titleWrap = make("div");
        titleWrap.appendChild(make("span", "micro-label", isNewer ? "Update Available" : "Up to Date"));
        titleWrap.appendChild(
          make("h2", "modal-title", isNewer ? `EK21 Studio ${latestTag}` : `You're on the latest (v${info.version})`),
        );
        titleWrap.appendChild(make("p", "modal-sub", `Installed: v${info.version} · Platform: ${info.os}/${info.arch}`));
        const closeX = make("button", "s-btn s-btn-secondary s-btn-sm", "Close");
        closeX.setAttribute("data-focus-close", "true");
        closeX.addEventListener("click", closeModal);
        head.append(titleWrap, closeX);

        box.appendChild(head);

        if (isNewer && result.notes) {
          box.appendChild(make("pre", "update-notes mono", result.notes.trim()));
        }

        const foot = make("div", "modal-foot");
        const nav = make("div", "modal-nav update-assets");

        if (isNewer) {
          const installBtn = make("button", "s-btn s-btn-braun s-btn-sm", "Install & Relaunch");
          installBtn.addEventListener("click", async () => {
            installBtn.disabled = true;
            installBtn.textContent = "Downloading…";
            closeX.disabled = true;
            try {
              await invoke("install_app_update");
            } catch (err) {
              openModal((errBoxWrap) => {
                const eh = make("div", "modal-head");
                const ew = make("div");
                ew.appendChild(make("span", "micro-label", "Install Failed"));
                ew.appendChild(make("h2", "modal-title", "Could not apply update"));
                const ec = make("button", "s-btn s-btn-secondary s-btn-sm", "Close");
                ec.setAttribute("data-focus-close", "true");
                ec.addEventListener("click", closeModal);
                eh.append(ew, ec);
                const pre = make("pre", "error-detail mono", String(err));
                const ef = make("div", "modal-foot");
                const openPage = make("button", "s-btn s-btn-secondary s-btn-sm", "Open Releases");
                openPage.addEventListener("click", () => {
                  openExternal(RELEASES_PAGE).catch(() => {});
                });
                const en = make("div", "modal-nav");
                en.appendChild(openPage);
                ef.append(make("span", "modal-note", "Linux .deb installs require manual dpkg update."), en);
                errBoxWrap.append(eh, pre, ef);
              });
            }
          });
          nav.appendChild(installBtn);
        }

        const viewBtn = make("button", "s-btn s-btn-secondary s-btn-sm", "Open Releases");
        viewBtn.addEventListener("click", () => {
          openExternal(RELEASES_PAGE).catch(() => {});
        });
        nav.appendChild(viewBtn);

        foot.append(
          make("span", "modal-note", isNewer ? "Signed update verified automatically before relaunch." : "No newer signed release published on GitHub."),
          nav,
        );
        box.appendChild(foot);
      });
    } catch (err) {
      openModal((box) => {
        const head = make("div", "modal-head");
        const titleWrap = make("div");
        titleWrap.appendChild(make("span", "micro-label", "Update Check Failed"));
        titleWrap.appendChild(make("h2", "modal-title", "Could not reach GitHub"));
        const closeX = make("button", "s-btn s-btn-secondary s-btn-sm", "Close");
        closeX.setAttribute("data-focus-close", "true");
        closeX.addEventListener("click", closeModal);
        head.append(titleWrap, closeX);

        const errBox = make("pre", "error-detail mono", String(err));
        const foot = make("div", "modal-foot");
        const openPage = make("button", "s-btn s-btn-secondary s-btn-sm", "Open Releases");
        openPage.addEventListener("click", () => {
          openExternal(RELEASES_PAGE).catch(() => {});
        });
        const nav = make("div", "modal-nav");
        nav.appendChild(openPage);
        foot.append(make("span", "modal-note", "Releases published before v0.1.2 don't have latest.json yet."), nav);
        box.append(head, errBox, foot);
      });
    }
  }

  function populateMenu() {
    const menu = el("helpMenu");
    if (!menu) return;
    menu.replaceChildren();
    TOPICS.forEach((topic) => {
      const item = make("button", "menu-item");
      item.type = "button";
      item.appendChild(make("span", "menu-item-title", topic.title));
      item.appendChild(make("span", "menu-item-sub", topic.summary));
      item.addEventListener("click", () => openTopic(topic.id));
      menu.appendChild(item);
    });
    const divider = make("div", "menu-divider");
    const welcome = make("button", "menu-item menu-item-compact");
    welcome.type = "button";
    welcome.appendChild(make("span", "menu-item-title", "Show Welcome Tips"));
    welcome.addEventListener("click", openWelcome);
    const updates = make("button", "menu-item menu-item-compact");
    updates.type = "button";
    updates.appendChild(make("span", "menu-item-title", "Check for Updates…"));
    updates.addEventListener("click", checkForUpdates);
    menu.append(divider, welcome, updates);
  }

  function init() {
    populateMenu();

    el("btnHelp")?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      toggleMenu();
    });

    document.querySelectorAll("[data-help-topic]").forEach((btn) => {
      btn.addEventListener("click", () => openTopic(btn.dataset.helpTopic));
    });

    el("btnCheckUpdates")?.addEventListener("click", checkForUpdates);
    getAppInfo().then((info) => {
      const node = el("appVersion");
      if (node) node.textContent = `v${info.version}`;
    });

    document.addEventListener("click", (ev) => {
      const wrap = el("helpWrap");
      if (wrap && !wrap.contains(ev.target)) closeMenu();
    });

    el("modalBackdrop")?.addEventListener("click", (ev) => {
      if (ev.target === el("modalBackdrop")) closeModal();
    });

    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        closeMenu();
        closeModal();
      }
    });

    // Show compact welcome popup once on first launch.
    let seen = false;
    try { seen = localStorage.getItem(WELCOME_KEY) === "1"; } catch (_) {}
    if (!seen) {
      setTimeout(openWelcome, 250);
    }
  }

  window.EK21_GUIDE = {
    init,
    openTopic,
    openWelcome,
    openErrorPopup,
    checkForUpdates,
    closeModal,
    compareVersions,
    pickPlatformAssets,
  };
})();
