// QMK/VIA v12 keycode catalog & human-readable labels.
(() => {
  const BASIC = [
    [0x0000, "KC_NO"], [0x0001, "▽ TRNS"],
    [0x0029, "Esc"], [0x002B, "Tab"], [0x002A, "Bksp"], [0x0028, "Enter"], [0x002C, "Space"],
    [0x004C, "Del"], [0x0049, "Ins"], [0x004A, "Home"], [0x004D, "End"], [0x004B, "PgUp"], [0x004E, "PgDn"],
    [0x0050, "←"], [0x004F, "→"], [0x0052, "↑"], [0x0051, "↓"],
    [0x0004, "A"], [0x0005, "B"], [0x0006, "C"], [0x0007, "D"], [0x0008, "E"], [0x0009, "F"],
    [0x000A, "G"], [0x000B, "H"], [0x000C, "I"], [0x000D, "J"], [0x000E, "K"], [0x000F, "L"],
    [0x0010, "M"], [0x0011, "N"], [0x0012, "O"], [0x0013, "P"], [0x0014, "Q"], [0x0015, "R"],
    [0x0016, "S"], [0x0017, "T"], [0x0018, "U"], [0x0019, "V"], [0x001A, "W"], [0x001B, "X"],
    [0x001C, "Y"], [0x001D, "Z"],
    [0x001E, "1"], [0x001F, "2"], [0x0020, "3"], [0x0021, "4"], [0x0022, "5"],
    [0x0023, "6"], [0x0024, "7"], [0x0025, "8"], [0x0026, "9"], [0x0027, "0"],
    [0x003A, "F1"], [0x003B, "F2"], [0x003C, "F3"], [0x003D, "F4"], [0x003E, "F5"], [0x003F, "F6"],
    [0x0040, "F7"], [0x0041, "F8"], [0x0042, "F9"], [0x0043, "F10"], [0x0044, "F11"], [0x0045, "F12"],
    [0x0068, "F13"], [0x0069, "F14"], [0x006A, "F15"], [0x006B, "F16"], [0x006C, "F17"], [0x006D, "F18"],
    [0x00E0, "LCtrl"], [0x00E1, "LShift"], [0x00E2, "LAlt"], [0x00E3, "LGui"],
    [0x00E4, "RCtrl"], [0x00E5, "RShift"], [0x00E6, "RAlt"], [0x00E7, "RGui"],
    [0x002D, "-"], [0x002E, "="], [0x002F, "["], [0x0030, "]"], [0x0031, "\\"],
    [0x0033, ";"], [0x0034, "'"], [0x0035, "`"], [0x0036, ","], [0x0037, "."], [0x0038, "/"],
  ];

  const NUMPAD = [
    [0x0053, "NumLk"], [0x0054, "KP /"], [0x0055, "KP *"], [0x0056, "KP -"],
    [0x0057, "KP +"], [0x0058, "KP Ent"], [0x0063, "KP ."],
    [0x0062, "KP 0"], [0x0059, "KP 1"], [0x005A, "KP 2"], [0x005B, "KP 3"],
    [0x005C, "KP 4"], [0x005D, "KP 5"], [0x005E, "KP 6"],
    [0x005F, "KP 7"], [0x0060, "KP 8"], [0x0061, "KP 9"],
  ];

  const MEDIA = [
    [0x00A8, "Mute"], [0x00A9, "Vol +"], [0x00AA, "Vol -"],
    [0x00AB, "Next"], [0x00AC, "Prev"], [0x00AD, "Stop"], [0x00AE, "Play"],
    [0x00BD, "Bri +"], [0x00BE, "Bri -"],
  ];

  const LAYERS = [
    [0x5200, "TO(0)"], [0x5201, "TO(1)"], [0x5202, "TO(2)"], [0x5203, "TO(3)"],
    [0x5220, "MO(0)"], [0x5221, "MO(1)"], [0x5222, "MO(2)"], [0x5223, "MO(3)"],
    [0x5260, "TG(0)"], [0x5261, "TG(1)"], [0x5262, "TG(2)"], [0x5263, "TG(3)"],
  ];

  const RGB = [
    [0x7820, "RM_TOGG"], [0x7821, "RM_NEXT"], [0x7822, "RM_PREV"],
    [0x7823, "RM_HUE+"], [0x7824, "RM_HUE-"],
    [0x7825, "RM_VAL+"], [0x7826, "RM_VAL-"],
    [0x7827, "RM_SPD+"], [0x7828, "RM_SPD-"],
    [0x7829, "RM_SAT+"], [0x782A, "RM_SAT-"],
  ];

  const MACROS = Array.from({ length: 16 }, (_, i) => [0x7700 + i, `M${i}`]);

  const SHORTCUTS = [
    [0x0806, "Cmd+C"], [0x0819, "Cmd+V"], [0x081B, "Cmd+X"],
    [0x081D, "Cmd+Z"], [0x0A1D, "Cmd+Shift+Z"], [0x0816, "Cmd+S"],
    [0x0106, "Ctrl+C"], [0x0119, "Ctrl+V"], [0x011B, "Ctrl+X"],
    [0x011D, "Ctrl+Z"], [0x0116, "Ctrl+S"],
    [0x082E, "Cmd+="], [0x082D, "Cmd+-"],
  ];

  const VENDOR_LABELS = {
    0x7E00: "BT 1",
    0x7E01: "BT 2",
    0x7E02: "BT 3",
    0x7E03: "2.4G",
    0x7E05: "Win/Mac",
    0x7E08: "Batt",
    0x7E09: "Reset",
    0x7E0B: "USB",
    0x7E0D: "FN Lock",
  };

  const CATEGORIES = {
    Numpad: NUMPAD,
    Basic: BASIC,
    Media: MEDIA,
    Shortcuts: SHORTCUTS,
    Layers: LAYERS,
    RGB,
    Macros: MACROS,
  };

  const LABEL_MAP = new Map();
  Object.values(CATEGORIES).forEach((list) => {
    list.forEach(([code, label]) => LABEL_MAP.set(code, label));
  });
  Object.entries(VENDOR_LABELS).forEach(([k, v]) => LABEL_MAP.set(Number(k), v));

  function formatKeycode(code) {
    if (LABEL_MAP.has(code)) return LABEL_MAP.get(code);
    if (code >= 0x7700 && code <= 0x770F) return `M${code - 0x7700}`;
    return `0x${code.toString(16).toUpperCase().padStart(4, "0")}`;
  }

  function hex(code) {
    return `0x${code.toString(16).toUpperCase().padStart(4, "0")}`;
  }

  // Standard QMK RGB Matrix effect labels (index matches RGB_MATRIX_EFFECT id).
  const RGB_EFFECTS = [
    "0 · All Off",
    "1 · Solid Color",
    "2 · Alphas Mods",
    "3 · Gradient Up Down",
    "4 · Gradient Left Right",
    "5 · Breathing",
    "6 · Band Sat",
    "7 · Band Val",
    "8 · Band Pinwheel Sat",
    "9 · Band Pinwheel Val",
    "10 · Band Spiral Sat",
    "11 · Band Spiral Val",
    "12 · Cycle All",
    "13 · Cycle Left Right",
    "14 · Cycle Up Down",
    "15 · Rainbow Moving Chevron",
    "16 · Cycle Out In",
    "17 · Cycle Out In Dual",
    "18 · Cycle Pinwheel",
    "19 · Cycle Spiral",
    "20 · Dual Beacon",
    "21 · Rainbow Beacon",
    "22 · Rainbow Pinwheels",
    "23 · Raindrops",
    "24 · Jellybean Raindrops",
    "25 · Hue Breathing",
    "26 · Hue Pendulum",
    "27 · Hue Wave",
    "28 · Pixel Fractal",
    "29 · Pixel Flow",
    "30 · Pixel Rain",
    "31 · Typing Heatmap",
    "32 · Digital Rain",
    "33 · Reactive Simple",
    "34 · Reactive",
    "35 · Reactive Wide",
    "36 · Reactive Multiwide",
    "37 · Reactive Cross",
    "38 · Reactive Multicross",
    "39 · Reactive Nexus",
    "40 · Reactive Multinexus",
    "41 · Splash",
    "42 · Multisplash",
    "43 · Solid Splash",
    "44 · Solid Multisplash",
  ];

  // Physical layout cells matching the EK21 6x4 matrix probe.
  const LAYOUT_CELLS = [
    { row: 0, col: 0, c: 1, r: 1, cs: 1, rs: 1, knob: true },
    { row: 0, col: 1, c: 2, r: 1, cs: 1, rs: 1 },
    { row: 0, col: 2, c: 3, r: 1, cs: 1, rs: 1 },
    { row: 0, col: 3, c: 4, r: 1, cs: 1, rs: 1 },

    { row: 1, col: 0, c: 1, r: 2, cs: 1, rs: 1 },
    { row: 1, col: 1, c: 2, r: 2, cs: 1, rs: 1 },
    { row: 1, col: 2, c: 3, r: 2, cs: 1, rs: 1 },
    { row: 1, col: 3, c: 4, r: 2, cs: 1, rs: 1 },

    { row: 2, col: 0, c: 1, r: 3, cs: 1, rs: 1 },
    { row: 2, col: 1, c: 2, r: 3, cs: 1, rs: 1 },
    { row: 2, col: 2, c: 3, r: 3, cs: 1, rs: 1 },
    { row: 2, col: 3, c: 4, r: 3, cs: 1, rs: 2 },

    { row: 3, col: 0, c: 1, r: 4, cs: 1, rs: 1 },
    { row: 3, col: 1, c: 2, r: 4, cs: 1, rs: 1 },
    { row: 3, col: 2, c: 3, r: 4, cs: 1, rs: 1 },

    { row: 4, col: 0, c: 1, r: 5, cs: 1, rs: 1 },
    { row: 4, col: 2, c: 2, r: 5, cs: 1, rs: 1 },
    { row: 4, col: 3, c: 3, r: 5, cs: 1, rs: 1 },

    { row: 5, col: 0, c: 1, r: 6, cs: 2, rs: 1 },
    { row: 5, col: 1, c: 3, r: 6, cs: 1, rs: 1 },
    { row: 5, col: 2, c: 4, r: 5, cs: 1, rs: 2 },
  ];

  window.EK21_DATA = {
    CATEGORIES,
    RGB_EFFECTS,
    LAYOUT_CELLS,
    LAYER_NAMES: ["L0 · Win", "L1 · Mac", "L2 · Win Fn", "L3 · Mac Fn"],
    formatKeycode,
    hex,
  };
})();
