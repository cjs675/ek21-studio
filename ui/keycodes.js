// QMK/VIA v12 keycode catalog & human-readable labels.
(() => {
  const BASIC = [
    [0x0000, "Nothing"], [0x0001, "Same as Base"],
    [0x0029, "Esc"], [0x002B, "Tab"], [0x002A, "Delete ⌫"], [0x0028, "Return"], [0x002C, "Space"],
    [0x004C, "Fwd Del"], [0x0049, "Insert"], [0x004A, "Home"], [0x004D, "End"], [0x004B, "Pg Up"], [0x004E, "Pg Dn"],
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
    [0x00E0, "Left Ctrl"], [0x00E1, "Left Shift"], [0x00E2, "Left Opt"], [0x00E3, "Left Cmd"],
    [0x00E4, "Right Ctrl"], [0x00E5, "Right Shift"], [0x00E6, "Right Opt"], [0x00E7, "Right Cmd"],
    [0x002D, "-"], [0x002E, "="], [0x002F, "["], [0x0030, "]"], [0x0031, "\\"],
    [0x0033, ";"], [0x0034, "'"], [0x0035, "`"], [0x0036, ","], [0x0037, "."], [0x0038, "/"],
  ];

  const NUMPAD = [
    [0x0053, "Clear"], [0x0054, "÷"], [0x0055, "×"], [0x0056, "−"],
    [0x0057, "+"], [0x0058, "Enter"], [0x0063, "."],
    [0x0062, "0"], [0x0059, "1"], [0x005A, "2"], [0x005B, "3"],
    [0x005C, "4"], [0x005D, "5"], [0x005E, "6"],
    [0x005F, "7"], [0x0060, "8"], [0x0061, "9"],
  ];

  const MEDIA = [
    [0x00A8, "Mute"], [0x00A9, "Vol +"], [0x00AA, "Vol −"],
    [0x00AB, "Next Track"], [0x00AC, "Prev Track"], [0x00AD, "Stop"], [0x00AE, "Play / Pause"],
    [0x00BD, "Screen +"], [0x00BE, "Screen −"],
  ];

  const LAYERS = [
    [0x5200, "Go Win"], [0x5201, "Go Mac"], [0x5202, "Go Win Fn"], [0x5203, "Go Mac Fn"],
    [0x5220, "Hold Win"], [0x5221, "Hold Mac"], [0x5222, "Hold Win Fn"], [0x5223, "Hold Mac Fn"],
    [0x5260, "Toggle Win"], [0x5261, "Toggle Mac"], [0x5262, "Toggle Win Fn"], [0x5263, "Toggle Mac Fn"],
  ];

  const RGB = [
    [0x7820, "RGB On/Off"], [0x7821, "Next Effect"], [0x7822, "Prev Effect"],
    [0x7823, "Color +"], [0x7824, "Color −"],
    [0x7825, "Bright +"], [0x7826, "Bright −"],
    [0x7827, "Speed +"], [0x7828, "Speed −"],
    [0x7829, "Vivid +"], [0x782A, "Vivid −"],
  ];

  const MACROS = Array.from({ length: 16 }, (_, i) => [0x7700 + i, `Macro ${i + 1}`]);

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
    0x7E05: "Win / Mac",
    0x7E08: "Battery",
    0x7E09: "Reset",
    0x7E0B: "Wired USB",
    0x7E0D: "Fn Lock",
  };

  // Power-user search aliases so old QMK names (KP, MO(3), RM_NEXT, M0) still match.
  const SEARCH_ALIASES = {
    0x0053: "numlk num lock clear",
    0x0054: "kp / divide slash",
    0x0055: "kp * multiply star",
    0x0056: "kp - minus subtract",
    0x0057: "kp + plus add",
    0x0058: "kp ent enter return",
    0x0063: "kp . dot decimal",
    0x0000: "kc_no empty disabled",
    0x0001: "trns transparent",
    0x002A: "bksp backspace delete",
    0x00E0: "lctrl control",
    0x00E1: "lshift shift",
    0x00E2: "lalt option alt",
    0x00E3: "lgui command cmd win",
    0x7820: "rm_togg rgb toggle",
    0x7821: "rm_next rgb mode",
    0x7822: "rm_prev rgb mode",
    0x7823: "rm_hue+ hue color",
    0x7824: "rm_hue- hue color",
    0x7825: "rm_val+ brightness",
    0x7826: "rm_val- brightness",
    0x7827: "rm_spd+ speed",
    0x7828: "rm_spd- speed",
    0x7829: "rm_sat+ saturation vivid",
    0x782A: "rm_sat- saturation vivid",
  };

  const KEY_POSITIONS = {
    "0,0": "Knob Press",
    "0,1": "Top Row · Fn Key",
    "0,2": "Top Row · Key 3",
    "0,3": "Top Row · Key 4",
    "1,0": "Row 2 · Key 1",
    "1,1": "Row 2 · Key 2",
    "1,2": "Row 2 · Key 3",
    "1,3": "Row 2 · Key 4",
    "2,0": "Row 3 · Key 1",
    "2,1": "Row 3 · Key 2",
    "2,2": "Row 3 · Key 3",
    "2,3": "Tall + Key",
    "3,0": "Row 4 · Key 1",
    "3,1": "Row 4 · Key 2",
    "3,2": "Row 4 · Key 3",
    "4,0": "Row 5 · Key 1",
    "4,2": "Row 5 · Key 2",
    "4,3": "Row 5 · Key 3",
    "5,0": "Wide 0 Key",
    "5,1": "Bottom Row · Dot Key",
    "5,2": "Tall Enter Key",
  };

  const LAYER_NAMES = ["Win", "Mac", "Win Fn", "Mac Fn"];

  function formatKeycode(code) {
    if (LABEL_MAP.has(code)) return LABEL_MAP.get(code);
    if (code >= 0x7700 && code <= 0x770F) return `Macro ${code - 0x7700 + 1}`;
    return `0x${code.toString(16).toUpperCase().padStart(4, "0")}`;
  }

  function formatKeyPosition(row, col) {
    return KEY_POSITIONS[`${row},${col}`] || `Key (${row}, ${col})`;
  }

  function matchesSearch(code, label, query) {
    if (!query) return true;
    const q = query.toLowerCase();
    if (label.toLowerCase().includes(q) || hex(code).toLowerCase().includes(q)) return true;
    if (SEARCH_ALIASES[code]?.includes(q)) return true;
    if (code >= 0x5200 && code <= 0x5203 && `to(${code - 0x5200})`.includes(q)) return true;
    if (code >= 0x5220 && code <= 0x5223 && `mo(${code - 0x5220})`.includes(q)) return true;
    if (code >= 0x5260 && code <= 0x5263 && `tg(${code - 0x5260})`.includes(q)) return true;
    if (code >= 0x7700 && code <= 0x770F && `m${code - 0x7700}`.includes(q)) return true;
    if (code >= 0x0059 && code <= 0x0062 && "kp numpad".includes(q)) return true;
    return false;
  }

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

  const DESCRIPTIONS = {
    0x0000: "No action (empty / disabled key)",
    0x0001: "Transparent — falls through to the layer underneath",
    0x0028: "Return / Enter",
    0x0029: "Escape",
    0x002A: "Backspace (Delete ⌫ on macOS)",
    0x002B: "Tab — next field or indent",
    0x002C: "Space bar",
    0x0049: "Insert (Help on older Mac keyboards)",
    0x004A: "Home — jump to start of line or document",
    0x004B: "Page Up",
    0x004C: "Forward Delete (fn+Delete on macOS)",
    0x004D: "End — jump to end of line or document",
    0x004E: "Page Down",
    0x004F: "Right Arrow",
    0x0050: "Left Arrow",
    0x0051: "Down Arrow",
    0x0052: "Up Arrow",
    0x0053: "Keypad Clear on macOS · Num Lock toggle on Windows",
    0x0054: "Keypad divide (/) — separate USB code from main /",
    0x0055: "Keypad multiply (*)",
    0x0056: "Keypad minus (-)",
    0x0057: "Keypad plus (+)",
    0x0058: "Keypad Enter — confirms input in Calculator, DAWs, and spreadsheets",
    0x0063: "Keypad decimal point (.) — follows macOS locale",
    0x00A8: "Toggle system mute",
    0x00A9: "System volume up",
    0x00AA: "System volume down",
    0x00AB: "Media next track",
    0x00AC: "Media previous track",
    0x00AD: "Media stop",
    0x00AE: "Media play / pause",
    0x00BD: "Screen brightness up",
    0x00BE: "Screen brightness down",
    0x0806: "Copy (Cmd+C on macOS)",
    0x0819: "Paste (Cmd+V on macOS)",
    0x081B: "Cut (Cmd+X on macOS)",
    0x081D: "Undo (Cmd+Z on macOS)",
    0x0A1D: "Redo (Cmd+Shift+Z on macOS)",
    0x0816: "Save (Cmd+S on macOS)",
    0x082E: "Zoom in (Cmd+= on macOS)",
    0x082D: "Zoom out (Cmd+- on macOS)",
    0x0106: "Copy (Ctrl+C on Windows / Linux)",
    0x0119: "Paste (Ctrl+V on Windows / Linux)",
    0x011B: "Cut (Ctrl+X on Windows / Linux)",
    0x011D: "Undo (Ctrl+Z on Windows / Linux)",
    0x0116: "Save (Ctrl+S on Windows / Linux)",
    0x7820: "Toggle RGB backlight on / off",
    0x7821: "Next RGB Matrix effect",
    0x7822: "Previous RGB Matrix effect",
    0x7823: "RGB hue up (shift color forward)",
    0x7824: "RGB hue down (shift color backward)",
    0x7825: "RGB brightness up",
    0x7826: "RGB brightness down",
    0x7827: "RGB animation speed up",
    0x7828: "RGB animation speed down",
    0x7829: "RGB saturation up (more vivid)",
    0x782A: "RGB saturation down (closer to white)",
    0x7E00: "Switch to Bluetooth slot 1",
    0x7E01: "Switch to Bluetooth slot 2",
    0x7E02: "Switch to Bluetooth slot 3",
    0x7E03: "Switch to 2.4GHz wireless dongle",
    0x7E05: "Toggle between Windows (L0) and Mac (L1) mode",
    0x7E08: "Show battery level on LEDs",
    0x7E09: "Hardware reset / bootloader combo",
    0x7E0B: "Switch to wired USB mode",
    0x7E0D: "Toggle Fn lock",
  };

  function describeKeycode(code) {
    if (DESCRIPTIONS[code]) return DESCRIPTIONS[code];
    if (code === 0x0062) return "Keypad 0 — always types 0 on macOS (separate from number row)";
    if (code >= 0x0059 && code <= 0x0061) {
      const digit = code === 0x0061 ? 9 : code - 0x0058;
      return `Keypad ${digit} — always types ${digit} on macOS (separate from number row)`;
    }
    if (code >= 0x5200 && code <= 0x5203) {
      const n = code - 0x5200;
      return `Switch directly to ${LAYER_NAMES[n] || `Layer ${n}`}`;
    }
    if (code >= 0x5220 && code <= 0x5223) {
      const n = code - 0x5220;
      return `Hold to activate ${LAYER_NAMES[n] || `Layer ${n}`} (release to return)`;
    }
    if (code >= 0x5260 && code <= 0x5263) {
      const n = code - 0x5260;
      return `Toggle ${LAYER_NAMES[n] || `Layer ${n}`} on or off`;
    }
    if (code >= 0x7700 && code <= 0x770F) {
      return `Play text saved in Macro ${code - 0x7700 + 1} (Macros tab)`;
    }
    if (code >= 0x0004 && code <= 0x001D) return `Letter ${formatKeycode(code)}`;
    if (code >= 0x001E && code <= 0x0027) return `Number row ${formatKeycode(code)}`;
    if (code >= 0x003A && code <= 0x0045) return `Function key ${formatKeycode(code)}`;
    if (code >= 0x0068 && code <= 0x006D) return `Extra trigger key ${formatKeycode(code)} (great for app shortcuts)`;
    if (code >= 0x00E0 && code <= 0x00E7) return `Modifier key (${formatKeycode(code)})`;
    return `Custom QMK keycode (${hex(code)})`;
  }

  window.EK21_DATA = {
    CATEGORIES,
    RGB_EFFECTS,
    LAYOUT_CELLS,
    LAYER_NAMES,
    formatKeycode,
    formatKeyPosition,
    matchesSearch,
    describeKeycode,
    hex,
  };
})();
