(() => {
  const {
    CATEGORIES,
    RGB_EFFECTS,
    LAYOUT_CELLS,
    LAYER_NAMES,
    formatKeycode,
    formatKeyPosition,
    matchesSearch,
    describeKeycode,
    hex,
  } = window.EK21_DATA;
  const invoke = window.__TAURI__?.core?.invoke;

  const state = {
    connected: false,
    snapshot: null,
    activeLayer: 0,
    activeCategory: "Numpad",
    selected: null, // { type: "key", row, col } | { type: "enc", dir: "ccw" | "cw" }
    rgbTimer: null,
    lastError: "",
  };

  const el = (id) => document.getElementById(id);

  function setNotice(msg, kind = "") {
    const node = el("notice");
    node.textContent = msg;
    node.title = kind === "error" ? `${msg}\n(Click for full details)` : msg;
    node.className = "notice" + (kind ? ` ${kind}` : "");
    state.lastError = kind === "error" ? msg : "";
  }

  // Color helpers (QMK H/S in 0..255, V=255 -> #rrggbb)
  function hsvToHex(hByte, sByte) {
    const h = (hByte / 255) * 6;
    const s = sByte / 255;
    const i = Math.floor(h);
    const f = h - i;
    const p = 1 - s;
    const q = 1 - s * f;
    const t = 1 - s * (1 - f);
    const rgb = [
      [1, t, p], [q, 1, p], [p, 1, t],
      [p, q, 1], [t, p, 1], [1, p, q],
    ][i % 6];
    return "#" + rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
  }

  function hexToHs(hexStr) {
    const clean = hexStr.replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    const s = max === 0 ? 0 : d / max;
    return {
      hue: Math.round(h * 255) & 0xFF,
      sat: Math.round(s * 255) & 0xFF,
    };
  }

  function updateConnectedUi() {
    const dot = el("statusDot");
    const sub = el("deviceSubtitle");
    const btnConn = el("btnConnect");
    dot.classList.toggle("online", state.connected);
    el("btnRefresh").disabled = !state.connected;
    el("btnSaveRgb").disabled = !state.connected;
    el("btnSaveMacros").disabled = !state.connected;
    el("btnExport").disabled = !state.connected;
    el("btnApplyHex").disabled = !state.connected || !state.selected;
    el("importLabel").classList.toggle("disabled", !state.connected);

    if (state.connected && state.snapshot) {
      const i = state.snapshot.info;
      const vid = i.vendor_id.toString(16).toUpperCase().padStart(4, "0");
      const pid = i.product_id.toString(16).toUpperCase().padStart(4, "0");
      sub.textContent = `${i.product} · ${vid}:${pid} · VIA v${i.protocol_version}`;
      btnConn.textContent = "Disconnect";
      el("hwInfo").textContent =
        `${i.manufacturer} ${i.product}\n` +
        `VID/PID: 0x${vid}:0x${pid} · Serial: ${i.serial || "—"}\n` +
        `VIA v${i.protocol_version} · ${i.layer_count} layers · ${i.macro_count} macros (${i.macro_buffer_size} B)`;
    } else {
      sub.textContent = "Disconnected · Wired USB required";
      btnConn.textContent = "Connect EK21";
      el("hwInfo").textContent = "—";
    }
  }

  function renderLayerTabs() {
    const wrap = el("layerTabs");
    wrap.replaceChildren();
    const count = state.snapshot?.info?.layer_count ?? 4;
    for (let i = 0; i < count; i++) {
      const b = document.createElement("button");
      b.className = "layer-btn" + (state.activeLayer === i ? " active" : "");
      b.textContent = LAYER_NAMES[i] || `L${i}`;
      b.addEventListener("click", () => {
        state.activeLayer = i;
        renderLayerTabs();
        renderMatrix();
        renderSelection();
      });
      wrap.appendChild(b);
    }
  }

  function renderMatrix() {
    const wrap = el("keyMatrix");
    wrap.replaceChildren();
    const layerData = state.snapshot?.layers?.[state.activeLayer];

    LAYOUT_CELLS.forEach((cell) => {
      const btn = document.createElement("button");
      const isSelected =
        state.selected?.type === "key" &&
        state.selected.row === cell.row &&
        state.selected.col === cell.col;

      btn.className = "keycap" + (cell.knob ? " knob-press" : "") + (isSelected ? " selected" : "");
      btn.style.gridColumn = `${cell.c} / span ${cell.cs}`;
      btn.style.gridRow = `${cell.r} / span ${cell.rs}`;

      const pos = document.createElement("span");
      pos.className = "kc-pos";
      pos.textContent = `${cell.row},${cell.col}`;

      const label = document.createElement("span");
      label.className = "kc-label";
      const code = layerData ? layerData.keys[cell.row][cell.col] : 0;
      label.textContent = layerData ? (cell.knob ? `⏣\n${formatKeycode(code)}` : formatKeycode(code)) : "—";
      btn.title = layerData ? `${formatKeycode(code)} · ${hex(code)} — ${describeKeycode(code)}` : "";

      btn.appendChild(pos);
      btn.appendChild(label);
      btn.addEventListener("click", () => {
        state.selected = { type: "key", row: cell.row, col: cell.col };
        renderMatrix();
        renderSelection();
      });
      wrap.appendChild(btn);
    });

    const ccwCode = layerData?.encoder?.ccw;
    const cwCode = layerData?.encoder?.cw;
    el("encCcwLabel").textContent = layerData ? formatKeycode(ccwCode) : "—";
    el("encCwLabel").textContent = layerData ? formatKeycode(cwCode) : "—";
    el("encCcw").classList.toggle("selected", state.selected?.type === "enc" && state.selected.dir === "ccw");
    el("encCw").classList.toggle("selected", state.selected?.type === "enc" && state.selected.dir === "cw");
  }

  function currentSelectionDesc() {
    if (!state.selected) return "Pick a key or knob direction to inspect its function.";
    const layerData = state.snapshot?.layers?.[state.activeLayer];
    if (!layerData) {
      return state.selected.type === "key"
        ? "Connect EK21 to read this key."
        : "Connect EK21 to read this binding.";
    }
    const code =
      state.selected.type === "key"
        ? layerData.keys[state.selected.row][state.selected.col]
        : layerData.encoder[state.selected.dir];
    return describeKeycode(code);
  }

  function renderSelection() {
    const title = el("selectionTitle");
    const desc = el("selectionDesc");
    const cur = el("selectionCurrent");
    const layerData = state.snapshot?.layers?.[state.activeLayer];

    el("btnApplyHex").disabled = !state.connected || !state.selected;
    desc.textContent = currentSelectionDesc();

    if (!state.selected) {
      title.textContent = "None selected";
      cur.textContent = "—";
      return;
    }

    if (state.selected.type === "key") {
      const { row, col } = state.selected;
      const code = layerData ? layerData.keys[row][col] : 0;
      const layerName = LAYER_NAMES[state.activeLayer] || `Layer ${state.activeLayer + 1}`;
      title.textContent = `${layerName} · ${formatKeyPosition(row, col)}`;
      cur.textContent = layerData ? `${formatKeycode(code)} · ${hex(code)}` : "—";
      el("customHex").value = layerData ? hex(code) : "";
    } else {
      const dir = state.selected.dir;
      const code = layerData ? layerData.encoder[dir] : 0;
      const layerName = LAYER_NAMES[state.activeLayer] || `Layer ${state.activeLayer + 1}`;
      title.textContent = `${layerName} · Knob ${dir === "cw" ? "Turn Right" : "Turn Left"}`;
      cur.textContent = layerData ? `${formatKeycode(code)} · ${hex(code)}` : "—";
      el("customHex").value = layerData ? hex(code) : "";
    }
  }

  function renderCategoryTabs() {
    const wrap = el("catTabs");
    wrap.replaceChildren();
    Object.keys(CATEGORIES).forEach((cat) => {
      const b = document.createElement("button");
      b.className = "cat-btn" + (state.activeCategory === cat ? " active" : "");
      b.textContent = cat;
      b.addEventListener("click", () => {
        state.activeCategory = cat;
        renderCategoryTabs();
        renderKeycodeList();
      });
      wrap.appendChild(b);
    });
  }

  function renderKeycodeList() {
    const wrap = el("keycodeList");
    wrap.replaceChildren();
    const query = el("keySearch").value.trim().toLowerCase();

    let items;
    if (query) {
      items = Object.values(CATEGORIES)
        .flat()
        .filter(([code, label]) => matchesSearch(code, label, query));
    } else {
      items = CATEGORIES[state.activeCategory] || [];
    }

    items.forEach(([code, label]) => {
      const info = describeKeycode(code);
      const b = document.createElement("button");
      b.className = "kc-option";
      b.textContent = label;
      b.title = `${label} · ${hex(code)} — ${info}`;
      b.addEventListener("mouseenter", () => {
        el("selectionDesc").textContent = `${label}: ${info}`;
      });
      b.addEventListener("mouseleave", () => {
        el("selectionDesc").textContent = currentSelectionDesc();
      });
      b.addEventListener("click", () => assignKeycode(code));
      wrap.appendChild(b);
    });
  }

  async function assignKeycode(code) {
    if (!state.connected || !state.selected) {
      setNotice("Connect EK21 and select a target key first.", "error");
      return;
    }
    try {
      if (state.selected.type === "key") {
        const { row, col } = state.selected;
        await invoke("set_keycode", { layer: state.activeLayer, row, col, keycode: code });
        state.snapshot.layers[state.activeLayer].keys[row][col] = code;
        setNotice(`L${state.activeLayer} (${row},${col}) → ${formatKeycode(code)}`, "ok");
      } else {
        const clockwise = state.selected.dir === "cw";
        await invoke("set_encoder", { layer: state.activeLayer, clockwise, keycode: code });
        state.snapshot.layers[state.activeLayer].encoder[state.selected.dir] = code;
        setNotice(`L${state.activeLayer} Knob ${state.selected.dir.toUpperCase()} → ${formatKeycode(code)}`, "ok");
      }
      renderMatrix();
      renderSelection();
    } catch (e) {
      setNotice(String(e), "error");
    }
  }

  function initRgbEffects() {
    const sel = el("rgbEffect");
    sel.replaceChildren();
    RGB_EFFECTS.forEach((name, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = name;
      sel.appendChild(opt);
    });
  }

  function renderRgb() {
    const rgb = state.snapshot?.rgb;
    if (!rgb) return;
    el("rgbEffect").value = String(rgb.effect);
    el("rgbHue").value = String(rgb.hue);
    el("rgbSat").value = String(rgb.sat);
    el("rgbBri").value = String(rgb.brightness);
    el("rgbSpd").value = String(rgb.speed);
    el("rgbHueVal").textContent = String(rgb.hue);
    el("rgbSatVal").textContent = String(rgb.sat);
    el("rgbBriVal").textContent = String(rgb.brightness);
    el("rgbSpdVal").textContent = String(rgb.speed);
    const hexColor = hsvToHex(rgb.hue, rgb.sat);
    el("rgbColorPicker").value = hexColor;
    el("rgbHexLabel").textContent = hexColor.toUpperCase();
    el("colorSwatch").style.background = hexColor;
  }

  function scheduleRgbPush() {
    if (!state.connected || !state.snapshot) return;
    clearTimeout(state.rgbTimer);
    state.rgbTimer = setTimeout(async () => {
      try {
        await invoke("set_rgb", { rgb: state.snapshot.rgb, save: false });
      } catch (e) {
        setNotice(String(e), "error");
      }
    }, 40);
  }

  function updateMacroMeter() {
    const max = state.snapshot?.info?.macro_buffer_size ?? 802;
    const macros = state.snapshot?.macros ?? [];
    const used = macros.reduce((acc, s) => acc + new TextEncoder().encode(s).length + 1, 0);
    el("macroBytes").textContent = `${used} / ${max} B`;
    el("macroMeterFill").style.width = `${Math.min(100, (used / max) * 100)}%`;
  }

  function renderMacros() {
    const wrap = el("macroList");
    wrap.replaceChildren();
    const count = state.snapshot?.info?.macro_count ?? 16;
    const macros = state.snapshot?.macros ?? Array(count).fill("");

    for (let i = 0; i < count; i++) {
      const row = document.createElement("div");
      row.className = "macro-row";

      const slot = document.createElement("span");
      slot.className = "macro-slot";
      slot.textContent = `Macro ${i + 1}`;

      const input = document.createElement("input");
      input.type = "text";
      input.className = "field mono";
      input.placeholder = "Empty";
      input.value = macros[i] || "";

      const len = document.createElement("span");
      len.className = "macro-len";
      len.textContent = `${new TextEncoder().encode(input.value).length} B`;

      input.addEventListener("input", () => {
        if (!state.snapshot) return;
        state.snapshot.macros[i] = input.value;
        len.textContent = `${new TextEncoder().encode(input.value).length} B`;
        updateMacroMeter();
      });

      row.appendChild(slot);
      row.appendChild(input);
      row.appendChild(len);
      wrap.appendChild(row);
    }
    updateMacroMeter();
  }

  function applySnapshot(snap) {
    state.snapshot = snap;
    state.connected = true;
    if (!state.selected) {
      state.selected = { type: "key", row: 0, col: 0 };
    }
    updateConnectedUi();
    renderLayerTabs();
    renderMatrix();
    renderSelection();
    renderRgb();
    renderMacros();
  }

  async function toggleConnect() {
    if (!invoke) {
      setNotice("Tauri bridge unavailable.", "error");
      return;
    }
    try {
      if (state.connected) {
        await invoke("disconnect_device");
        state.connected = false;
        state.snapshot = null;
        updateConnectedUi();
        renderMatrix();
        renderSelection();
        setNotice("Disconnected.");
      } else {
        setNotice("Reading EK21…");
        const snap = await invoke("connect_device");
        applySnapshot(snap);
        setNotice("Connected to EK21.", "ok");
      }
    } catch (e) {
      setNotice(String(e), "error");
    }
  }

  function wireEvents() {
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        document.querySelectorAll(".tab").forEach((t) => {
          const on = t === btn;
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", String(on));
        });
        document.querySelectorAll(".panel").forEach((p) => {
          p.classList.toggle("active", p.id === `panel-${target}`);
        });
      });
    });

    el("btnConnect").addEventListener("click", toggleConnect);
    el("notice").addEventListener("click", () => {
      if (state.lastError) window.EK21_GUIDE?.openErrorPopup(state.lastError);
    });
    el("btnRefresh").addEventListener("click", async () => {
      try {
        setNotice("Refreshing…");
        applySnapshot(await invoke("refresh_snapshot"));
        setNotice("Synced from pad.", "ok");
      } catch (e) {
        setNotice(String(e), "error");
      }
    });

    el("encCcw").addEventListener("click", () => {
      state.selected = { type: "enc", dir: "ccw" };
      renderMatrix();
      renderSelection();
    });
    el("encCw").addEventListener("click", () => {
      state.selected = { type: "enc", dir: "cw" };
      renderMatrix();
      renderSelection();
    });

    el("keySearch").addEventListener("input", renderKeycodeList);
    el("btnApplyHex").addEventListener("click", () => {
      const raw = el("customHex").value.trim();
      if (!/^(?:0x)?[0-9a-f]{1,4}$/i.test(raw)) {
        setNotice("Invalid hex keycode (0x0000–0xFFFF).", "error");
        return;
      }
      assignKeycode(parseInt(raw, 16));
    });

    // RGB controls
    el("rgbEffect").addEventListener("change", (ev) => {
      if (!state.snapshot) return;
      state.snapshot.rgb.effect = Number(ev.target.value);
      scheduleRgbPush();
    });
    el("rgbColorPicker").addEventListener("input", (ev) => {
      if (!state.snapshot) return;
      const { hue, sat } = hexToHs(ev.target.value);
      state.snapshot.rgb.hue = hue;
      state.snapshot.rgb.sat = sat;
      renderRgb();
      scheduleRgbPush();
    });
    [
      ["rgbHue", "hue"],
      ["rgbSat", "sat"],
      ["rgbBri", "brightness"],
      ["rgbSpd", "speed"],
    ].forEach(([id, key]) => {
      el(id).addEventListener("input", (ev) => {
        if (!state.snapshot) return;
        state.snapshot.rgb[key] = Number(ev.target.value);
        renderRgb();
        scheduleRgbPush();
      });
    });
    el("btnSaveRgb").addEventListener("click", async () => {
      try {
        await invoke("set_rgb", { rgb: state.snapshot.rgb, save: true });
        setNotice("RGB settings saved to EEPROM.", "ok");
      } catch (e) {
        setNotice(String(e), "error");
      }
    });

    // Macros
    el("btnSaveMacros").addEventListener("click", async () => {
      try {
        const used = await invoke("set_macros", { macros: state.snapshot.macros });
        state.snapshot.macro_bytes_used = used;
        updateMacroMeter();
        setNotice(`Macros saved (${used} B).`, "ok");
      } catch (e) {
        setNotice(String(e), "error");
      }
    });

    // Profiles
    el("btnExport").addEventListener("click", () => {
      if (!state.snapshot) return;
      const payload = {
        format: "ek21-studio-profile",
        version: 1,
        vendor_id: state.snapshot.info.vendor_id,
        product_id: state.snapshot.info.product_id,
        layers: state.snapshot.layers,
        rgb: state.snapshot.rgb,
        macros: state.snapshot.macros,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ek21-profile.json";
      a.click();
      URL.revokeObjectURL(url);
      setNotice("Exported ek21-profile.json.", "ok");
    });

    el("importFile").addEventListener("change", async (ev) => {
      const file = ev.target.files?.[0];
      ev.target.value = "";
      if (!file) return;
      try {
        const profile = JSON.parse(await file.text());
        setNotice("Applying profile…");
        applySnapshot(await invoke("apply_profile", { profile }));
        setNotice("Profile applied to EK21.", "ok");
      } catch (e) {
        setNotice(`Import failed: ${e}`, "error");
      }
    });
  }

  const THEME_KEY = "ek21_studio_theme";

  function applyTheme(theme) {
    const mode = theme === "dark" ? "dark" : "light";
    if (mode === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    const btn = el("btnTheme");
    if (btn) btn.textContent = mode === "dark" ? "Light" : "Dark";
  }

  function initTheme() {
    let saved = "light";
    try {
      if (localStorage.getItem(THEME_KEY) === "dark") saved = "dark";
    } catch (_) {}
    applyTheme(saved);
    el("btnTheme")?.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
    });
  }

  initTheme();
  initRgbEffects();
  renderLayerTabs();
  renderMatrix();
  renderCategoryTabs();
  renderKeycodeList();
  renderMacros();
  updateConnectedUi();
  wireEvents();
  window.EK21_GUIDE?.init();

  // Auto-connect if running inside Tauri and pad is already attached.
  if (invoke) {
    invoke("connect_device")
      .then((snap) => {
        applySnapshot(snap);
        setNotice("Connected to EK21.", "ok");
      })
      .catch(() => {
        setNotice("Ready. Plug in EK21 wired and click Connect.");
      });
  }
})();
