// ==========================================
// 1. SELECTING DOM ELEMENTS
// ==========================================
const title = document.getElementById("gameTitle"); // big bouncing title
const staticHeader = document.getElementById("staticHeader"); // fixed header shown in the menus
const canvas = document.getElementById("snakeBoard"); // game area
const scoreContainer = document.getElementById("scoreContainer");

// Names of the two modes (used everywhere, so they are written only once here)
const PLAY_MODE_NAME = "Play Mode";         // 10 levels, scales and chords
const PRACTICE_MODE_NAME = "Practice Mode"; // still to be defined (for now: free composition)

// Menu screens
const mainMenu = document.getElementById("mainMenu");
const modeMenu = document.getElementById("modeMenu");
const difficultyMenu = document.getElementById("difficultyMenu");
const levelMenu = document.getElementById("levelMenu");
const levelGrid = document.getElementById("levelGrid");
const levelMenuTitle = document.getElementById("levelMenuTitle");

// Main menu buttons
const btnStart = document.getElementById("btnStart");
const btnHighScore = document.getElementById("btnHighScore");

// Mode menu buttons and back button
const btnPlay = document.getElementById("btnPlay");
const btnPractice = document.getElementById("btnPractice");
const btnBack = document.getElementById("btnBack");

// Difficulty menu buttons
const btnAmateur = document.getElementById("btnAmateur");
const btnExpert = document.getElementById("btnExpert");
const btnDifficultyBack = document.getElementById("btnDifficultyBack");

// Level menu back button
const btnLevelBack = document.getElementById("btnLevelBack");

// screen with arrows
const controlsScreen = document.getElementById("controlsScreen");

// Play screen elements
const levelInfo = document.getElementById("levelInfo");
const levelVal = document.getElementById("levelVal");
const levelKey = document.getElementById("levelKey");
const scoreVal = document.getElementById("scoreVal");

// Level complete screen
const levelCompleteScreen = document.getElementById("levelCompleteScreen");
const levelCompleteReason = document.getElementById("levelCompleteReason");
const levelCompleteStats = document.getElementById("levelCompleteStats");
const btnNextLevel = document.getElementById("btnNextLevel");
const btnLevelCompleteLevels = document.getElementById("btnLevelCompleteLevels");

// Game over screen
const gameOverScreen = document.getElementById("gameOverScreen");
const gameOverReason = document.getElementById("gameOverReason");
const gameOverStats = document.getElementById("gameOverStats");
const btnPlayAgain = document.getElementById("btnPlayAgain");
const btnGameOverMenu = document.getElementById("btnGameOverMenu");
const btnGameOverLevels = document.getElementById("btnGameOverLevels");

// ==========================================
// 2. LOADING THE SNAKE IMAGES (resilient version)
// ==========================================

/* EMBEDDED_SPRITES is declared in sprite.js (loaded BEFORE this file in index.html).
   It must NOT be declared again here. If sprite.js is missing, we use empty strings
   and the game falls back to GitHub downloads and then to the built-in drawing. */
const SPRITES_SRC =
  typeof EMBEDDED_SPRITES !== "undefined"
    ? EMBEDDED_SPRITES
    : { head: "", body: "", tail: "" };

// Remote backups, tried in order if the embedded image is missing or broken
const SPRITE_BASE_URLS = [
  "https://cdn.jsdelivr.net/gh/23ET/Anacorda@main/snakee",
  "https://raw.githubusercontent.com/23ET/Anacorda/main/snakee",
  "https://github.com/23ET/Anacorda/raw/main/snakee"
];

const SPRITE_FILES = {
  head: "head_anachorda2.jpg",
  body: "body_anachorda2.jpg",
  tail: "tail_anachorda2.jpg"
};

/* The game engine assumes all sprites face RIGHT at 0 degrees.
   Set to true if the original artwork faces LEFT, false if it already faces right. */
const FLIP_SPRITES = true;

const REMOVE_BG = { head: true, body: true, tail: true };
const CROP_ONLY = { head: false, body: false, tail: false };
const SPRITE_SIZE = 40;
const LOAD_TIMEOUT = 8000; // ms to wait for each remote download

/* ---------- Procedural fallback sprites (always available, no files needed) ---------- */
function makeFallbackSprite(part) {
  const S = SPRITE_SIZE;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const g = c.getContext("2d");
  const RED = "#c8102e",
    DARK = "#111",
    BLUE = "#2a6fdb",
    LIGHT = "#bfe0ff";

  if (part === "body") {
    g.fillStyle = RED;
    g.fillRect(0, 0, S, S);
    g.fillStyle = BLUE;
    g.fillRect(0, 7, S, S - 14);
    g.fillStyle = LIGHT;
    for (let x = 3; x < S; x += 8) g.fillRect(x, 7, 3, S - 14);
    g.fillStyle = DARK;
    g.fillRect(0, 0, S, 2);
    g.fillRect(0, S - 2, S, 2);
  } else if (part === "head") {
    g.fillStyle = RED;
    g.strokeStyle = DARK;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 2);
    g.lineTo(S - 16, 2);
    g.arc(S - 16, S / 2, S / 2 - 2, -Math.PI / 2, Math.PI / 2);
    g.lineTo(0, S - 2);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#fff";
    [8, 16].forEach((x) => {
      g.fillRect(x, 8, 4, 6);
      g.fillRect(x, S - 14, 4, 6);
    });
    g.beginPath();
    g.arc(S - 14, 13, 4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = DARK;
    g.beginPath();
    g.arc(S - 13, 13, 2, 0, Math.PI * 2);
    g.fill();
  } else {
    g.fillStyle = RED;
    g.strokeStyle = DARK;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 3);
    g.lineTo(S - 10, 12);
    g.lineTo(S - 10, S - 12);
    g.lineTo(0, S - 3);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#888";
    g.fillRect(S - 10, 14, 10, S - 28);
  }
  return c;
}

/* Sprites start as procedural drawings, so the green square never appears.
   When a real image is ready, it replaces the drawing. */
const SNAKE_SPRITES = {
  head: makeFallbackSprite("head"),
  body: makeFallbackSprite("body"),
  narrow: null,
  tail: makeFallbackSprite("tail")
};
SNAKE_SPRITES.narrow = SNAKE_SPRITES.body;

/* ---------- Pixel processing ---------- */

// Makes the outer light/neutral background transparent (flood-fill from the 4 corners)
function removeBackground(img, maxColorDiff = 10, minBrightness = 130) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);

  const imageData = g.getImageData(0, 0, c.width, c.height);
  const px = imageData.data;
  const W = c.width;
  const H = c.height;

  const isBg = (i) => {
    if (px[i + 3] < 10) return true; // already transparent
    const r = px[i],
      gr = px[i + 1],
      b = px[i + 2];
    const max = Math.max(r, gr, b);
    const min = Math.min(r, gr, b);
    return max - min < maxColorDiff && min > minBrightness;
  };

  const visited = new Uint8Array(W * H);
  const stack = [0, W - 1, (H - 1) * W, H * W - 1];

  while (stack.length) {
    const p = stack.pop();
    if (visited[p]) continue;
    visited[p] = 1;
    const i = p * 4;
    if (!isBg(i)) continue;
    px[i + 3] = 0;
    const x = p % W;
    const y = (p / W) | 0;
    if (x > 0) stack.push(p - 1);
    if (x < W - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - W);
    if (y < H - 1) stack.push(p + W);
  }

  g.putImageData(imageData, 0, 0);
  return c;
}

// Crops transparent margins and leftover checkerboard residue
function trimTransparent(canvas) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const data = ctx.getImageData(0, 0, w, h).data;
  const rowCounts = new Uint16Array(h);
  const colCounts = new Uint16Array(w);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] <= 20) continue;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const isCheckerboardResidue = max - min < 25 && min >= 125;
      if (!isCheckerboardResidue) {
        rowCounts[y]++;
        colCounts[x]++;
      }
    }
  }

  const minPixels = 3;
  let minX = 0,
    maxX = w - 1,
    minY = 0,
    maxY = h - 1;
  while (minX < maxX && colCounts[minX] < minPixels) minX++;
  while (maxX > minX && colCounts[maxX] < minPixels) maxX--;
  while (minY < maxY && rowCounts[minY] < minPixels) minY++;
  while (maxY > minY && rowCounts[maxY] < minPixels) maxY--;

  const trimmed = document.createElement("canvas");
  trimmed.width = maxX - minX + 1;
  trimmed.height = maxY - minY + 1;
  trimmed
    .getContext("2d")
    .drawImage(
      canvas,
      minX,
      minY,
      trimmed.width,
      trimmed.height,
      0,
      0,
      trimmed.width,
      trimmed.height
    );
  return trimmed;
}

function imageToCanvas(img) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  c.getContext("2d").drawImage(img, 0, 0);
  return c;
}

// Draws any source (image or canvas) into the final 40x40 square, flipped if needed
function toFinalSprite(source) {
  const c = document.createElement("canvas");
  c.width = SPRITE_SIZE;
  c.height = SPRITE_SIZE;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  if (FLIP_SPRITES) {
    g.translate(SPRITE_SIZE, 0);
    g.scale(-1, 1);
  }
  g.drawImage(source, 0, 0, SPRITE_SIZE, SPRITE_SIZE);
  return c;
}

// Sanity check: at least 15% of the pixels must be visible
function looksValid(c) {
  try {
    const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let opaque = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 40) opaque++;
    return opaque / (d.length / 4) > 0.15;
  } catch (e) {
    return true;
  }
}

// Full processing: remove background + crop + resize
function buildSprite(img, removeBg, cropOnly) {
  let source = img;
  if (cropOnly) source = trimTransparent(imageToCanvas(img));
  else if (removeBg) source = trimTransparent(removeBackground(img));

  const result = toFinalSprite(source);
  if (!looksValid(result)) throw new Error("processed sprite is empty");
  return result;
}

/* ---------- Loading with fallbacks ----------
   Order: 1) embedded base64 (sprite.js)  2) remote with CORS  3) remote without CORS
   If everything fails, the procedural drawing stays in place. */
function loadSnakePart(part) {
  const sources = [];

  if (SPRITES_SRC[part]) {
    sources.push({ url: SPRITES_SRC[part], cors: false, process: true });
  }
  SPRITE_BASE_URLS.forEach((b) =>
    sources.push({ url: `${b}/${SPRITE_FILES[part]}`, cors: true, process: true })
  );
  SPRITE_BASE_URLS.forEach((b) =>
    sources.push({ url: `${b}/${SPRITE_FILES[part]}`, cors: false, process: false })
  );

  const apply = (c) => {
    SNAKE_SPRITES[part] = c;
    if (part === "body") SNAKE_SPRITES.narrow = c;
  };

  const tryNext = (i) => {
    if (i >= sources.length) {
      console.warn(`${part}: all sources failed, using the built-in drawing.`);
      return;
    }
    const s = sources[i];
    const img = new Image();
    let finished = false;

    const fail = (why) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      console.warn(`${part}: ${why} ->`, s.url.slice(0, 70));
      tryNext(i + 1);
    };

    const timer = setTimeout(() => fail("timeout"), LOAD_TIMEOUT);

    img.onload = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      try {
        if (img.naturalWidth === 0) throw new Error("empty image");
        const sprite = s.process
          ? buildSprite(img, REMOVE_BG[part], CROP_ONLY[part])
          : toFinalSprite(img);
        apply(sprite);
        console.log(`${part} OK from`, s.url.slice(0, 50), s.process ? "(processed)" : "(raw)");
      } catch (err) {
        console.warn(`${part}: processing failed, trying raw image.`, err);
        try {
          apply(toFinalSprite(img));
        } catch (err2) {
          tryNext(i + 1);
        }
      }
    };
    img.onerror = () => fail("load error");

    if (s.cors) img.crossOrigin = "anonymous";
    img.src = s.url;
  };

  tryNext(0);
}

loadSnakePart("head");
loadSnakePart("body");
loadSnakePart("tail");

// ==========================================
// 2B. LOADING THE NOTE PICTURES (THE FOOD)
// ==========================================

/* Remote locations where the note pictures can be downloaded from, tried in this order:
   1) jsDelivr (fast CDN cache of GitHub)
   2) raw.githubusercontent.com (direct from GitHub)
   The folder name is case-sensitive: notes_image */
const NOTE_BASE_URLS = [
  'https://cdn.jsdelivr.net/gh/23ET/Anacorda@main/notes_image',
  'https://raw.githubusercontent.com/23ET/Anacorda/main/notes_image'
];

/* The four notes. For each note:
   - file:  the file name inside the GitHub folder
   - beats: how long the note lasts, in beats (quarter note = 1 beat).
            The shorter the note, the bigger the speed boost when it is eaten.
   The keys (semicroma, croma, ...) must be the same as the keys of  EMBEDDED_NOTES in sprite.js. */
const NOTES = {
  semicroma:  { file: 'semicroma.png',  beats: 0.25 }, // sixteenth note
  croma:      { file: 'croma.png',      beats: 0.5  }, // eighth note
  semiminima: { file: 'semiminima.png', beats: 1    }, // quarter note
  minima:     { file: 'minima.png',     beats: 2    }  // half note
};

// Will hold the pictures that are ready to be drawn: NOTE_IMAGES.croma, NOTE_IMAGES.minima, ...
const NOTE_IMAGES = {};

/* Step 1: the base64 picture from sprite.js. It is available immediately and never fails
   because of the network, so every note can be drawn from the very first frame. */
function loadEmbeddedNote(name) {
  // typeof check: if sprite.js is missing or not loaded before this file, we do not crash
  if (typeof EMBEDDED_NOTES === 'undefined' || !EMBEDDED_NOTES[name]) {
    console.warn(`${name}: no base64 picture in sprite.js (EMBEDDED_NOTES.${name})`);
    return;
  }
  const img = new Image();
  img.onerror = () => console.error(`${name}: the base64 picture in sprite.js is broken or truncated`);
  img.src = EMBEDDED_NOTES[name];
  NOTE_IMAGES[name] = img;
}

/* Step 2: the picture from GitHub. If it loads, it REPLACES the embedded one.
   If every address fails, the embedded picture simply stays in place.
   - name: key of NOTES ('croma', 'minima', ...)
   - attempt: index of the address currently being tried */
function loadNoteImage(name, attempt = 0) {
  if (attempt >= NOTE_BASE_URLS.length) {
    console.warn(`${name}: GitHub not reachable, keeping the picture from sprite.js`);
    return;
  }

  const url = `${NOTE_BASE_URLS[attempt]}/${NOTES[name].file}`;
  const img = new Image();

  img.onload = () => {
    console.log(`${name} loaded from:`, url);
    NOTE_IMAGES[name] = img;           // success: replaces the embedded picture
  };

  img.onerror = () => {
    console.warn(`${name} NOT found at:`, url);
    loadNoteImage(name, attempt + 1);  // try the next address
  };

  img.src = url;                       // starts the download
}

// For every note: embedded picture first (instant), then try to upgrade it from GitHub
Object.keys(NOTES).forEach((name) => {
  loadEmbeddedNote(name);
  loadNoteImage(name);
});

// ==========================================
// 2C. MUSIC THEORY: SCALES AND CHORDS
// ==========================================

// The seven note letters and their pitch class (0 = C, 1 = C#/Db, ... 11 = B)
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];

/* Reads a root like "G", "F#" or "Bb" and returns:
   - letterIndex: position of the letter in LETTERS (G = 4)
   - pc: pitch class of the root (G = 7, Bb = 10) */
function parseRoot(rootText) {
  const m = /^([A-Ga-g])(#{1,2}|b{1,2})?$/.exec(rootText.trim());
  if (!m) throw new Error(`Invalid root note: ${rootText}`);

  const letterIndex = LETTERS.indexOf(m[1].toUpperCase());
  let pc = NATURAL_PC[letterIndex];

  // Each "#" raises the note by one semitone, each "b" lowers it by one
  for (const ch of (m[2] || '')) pc += (ch === '#') ? 1 : -1;

  return { letterIndex, pc: ((pc % 12) + 12) % 12 };
}

/* Gives a note its correct NAME.
   - letterStep: how many letters above the root (a third = 2 letters up, a fifth = 4...)
   - semitones: how far above the root the note really is, in semitones
   Using the letter steps is what produces correct spelling: in G minor the third is
   "Bb" (letter B), never "A#". */
function spellNote(root, letterStep, semitones) {
  const letterIndex = (root.letterIndex + letterStep) % 7;
  const targetPc = (root.pc + semitones) % 12;

  // Distance between the wanted pitch and the natural note of that letter, folded into -5..+6
  let diff = (targetPc - NATURAL_PC[letterIndex] + 12) % 12;
  if (diff > 6) diff -= 12;

  const accidental = diff > 0 ? '#'.repeat(diff) : 'b'.repeat(-diff);
  return LETTERS[letterIndex] + accidental;
}

/* Scales: "semis" = distance in semitones of the 7 degrees from the root.
   "pick" (optional) = which degrees to keep, used for the 5-note pentatonic scales. */
const SCALES = {
  major:           { semis: [0, 2, 4, 5, 7, 9, 11] },
  minor:           { semis: [0, 2, 3, 5, 7, 8, 10] },   // natural minor
  harmonicMinor:   { semis: [0, 2, 3, 5, 7, 8, 11] },
  dorian:          { semis: [0, 2, 3, 5, 7, 9, 10] },
  mixolydian:      { semis: [0, 2, 4, 5, 7, 9, 10] },
  majorPentatonic: { semis: [0, 2, 4, 5, 7, 9, 11], pick: [0, 1, 2, 4, 5] },
  minorPentatonic: { semis: [0, 2, 3, 5, 7, 8, 10], pick: [0, 2, 3, 4, 6] }
};

/* Chords: each note is [letterStep, semitones] above the root.
   The key is the quality written after the root: "" = major, "m" = minor, "7", ... */
const CHORDS = {
  '':     [[0, 0], [2, 4], [4, 7]],                // major triad: 1 3 5
  'm':    [[0, 0], [2, 3], [4, 7]],                // minor triad: 1 b3 5
  'dim':  [[0, 0], [2, 3], [4, 6]],                // diminished
  'aug':  [[0, 0], [2, 4], [4, 8]],                // augmented
  'sus2': [[0, 0], [1, 2], [4, 7]],
  'sus4': [[0, 0], [3, 5], [4, 7]],
  '7':    [[0, 0], [2, 4], [4, 7], [6, 10]],       // dominant seventh
  'maj7': [[0, 0], [2, 4], [4, 7], [6, 11]],
  'm7':   [[0, 0], [2, 3], [4, 7], [6, 10]],
  'm7b5': [[0, 0], [2, 3], [4, 6], [6, 10]]
};

// generateScale('G', 'minor') -> ['G', 'A', 'Bb', 'C', 'D', 'Eb', 'F']
function generateScale(rootText, type) {
  const root = parseRoot(rootText);
  const def = SCALES[type];
  if (!def) throw new Error(`Unknown scale type: ${type}`);

  // Which of the 7 degrees to use (all of them, unless "pick" says otherwise)
  const degrees = def.pick || [0, 1, 2, 3, 4, 5, 6];
  return degrees.map((d) => spellNote(root, d, def.semis[d]));
}

// generateChord('Gm7') -> ['G', 'Bb', 'D', 'F']
function generateChord(symbol) {
  // Root = a letter + up to two accidentals, quality = everything that follows
  const m = /^([A-G][#b]{0,2})(.*)$/.exec(symbol.trim());
  if (!m) throw new Error(`Invalid chord symbol: ${symbol}`);

  const def = CHORDS[m[2]];
  if (!def) throw new Error(`Unknown chord quality: "${m[2]}" in ${symbol}`);

  const root = parseRoot(m[1]);
  return def.map(([letterStep, semis]) => spellNote(root, letterStep, semis));
}

// Pitch class of a note name ('Bb' -> 10): used to compare notes spelled differently (A# = Bb)
function nameToPc(name) {
  return parseRoot(name).pc;
}

// ==========================================
// 2D. THE 10 LEVELS OF PLAY MODE AND THE PROGRESS
// ==========================================

/* The 10 levels, from the easiest to the hardest.
   - label: text shown in the header ("LVL 1 : C major")
   - kind 'scale' needs root + type (see SCALES); kind 'chord' needs symbol (see CHORDS).
   To change a level, edit its line. To add one, add a line (the grid adapts). */
const LEVELS = [
  { label: 'C major',    kind: 'scale', root: 'C', type: 'major' },
  { label: 'A min pent', kind: 'scale', root: 'A', type: 'minorPentatonic' },
  { label: 'C',          kind: 'chord', symbol: 'C' },
  { label: 'G minor',    kind: 'scale', root: 'G', type: 'minor' },
  { label: 'Gm',         kind: 'chord', symbol: 'Gm' },
  { label: 'D dorian',   kind: 'scale', root: 'D', type: 'dorian' },
  { label: 'G7',         kind: 'chord', symbol: 'G7' },
  { label: 'F major',    kind: 'scale', root: 'F', type: 'major' },
  { label: 'Fmaj7',      kind: 'chord', symbol: 'Fmaj7' },
  { label: 'Dm7',        kind: 'chord', symbol: 'Dm7' }
];

/* true  -> a level opens only after you complete the previous one (Level 1 is always open)
   false -> every level is open from the start (handy while you are testing) */
const LOCK_LEVELS = true;

/* How many levels are open, one number for each difficulty. Amateur and Expert are separate.
   It is saved in the browser (localStorage), so it is still there when you reload the page. */
const unlockedLevels = { amateur: 1, expert: 1 };

function loadProgress() {
  try {
    Object.keys(unlockedLevels).forEach((d) => {
      const v = parseInt(localStorage.getItem(`anachorda_unlocked_${d}`), 10);
      if (v >= 1) unlockedLevels[d] = Math.min(v, LEVELS.length);
    });
  } catch (e) {
    /* localStorage not available (private mode, sandbox): the progress lasts until reload */
  }
}

function saveProgress() {
  try {
    Object.keys(unlockedLevels).forEach((d) =>
      localStorage.setItem(`anachorda_unlocked_${d}`, String(unlockedLevels[d]))
    );
  } catch (e) {
    /* ignore */
  }
}

loadProgress();

// ==========================================
// 3. STATE AND MOTION VARIABLES
// ==========================================
let posX = 0; // current horizontal position of the title
let posY = 0; // current vertical position of the title

let vx = 2.5; // horizontal speed (pixels per frame)
let vy = 1.8; // vertical speed (pixels per frame)

let bouncing = true; // true while the title is still bouncing

// ----- FOOD (a random note) -----

/* Current food: grid position plus WHICH note it is ('croma', 'minima', ...).
   Starts as null until the game places the first one. */
let food = null;

// Puts a random rhythm note on a free cell (never on the snake or on the pitch notes)
function placeFood() {
  const spot = randomFreeCell();                // free cell inside the playable rows
  spot.note = pickRandom(Object.keys(NOTES));   // croma, minima, semicroma or semiminima
  food = spot;
}

// Draws the current note in its grid cell
function drawFood(ctx) {
  if (!food) return;                          // no food placed yet

  const x = food.x * GRID_SIZE;
  const y = food.y * GRID_SIZE;
  const img = NOTE_IMAGES[food.note];

  // Fallback while the picture is still loading: a small yellow square
  if (!img || !img.complete || img.naturalWidth === 0) {
    ctx.fillStyle = 'yellow';
    ctx.fillRect(x + 5, y + 5, GRID_SIZE - 10, GRID_SIZE - 10);
    return;
  }

  ctx.save();
  ctx.imageSmoothingEnabled = true;       // smooth downscale: thin details (flags, stems) survive
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, x, y, GRID_SIZE, GRID_SIZE);   // one full cell
  ctx.restore();
}

// ==========================================
// 4. INITIAL CENTERING OF THE TITLE ON THE CANVAS
// ==========================================
function centerTitleOnCanvas() {
  const canvasWidth = canvas.offsetWidth;
  const canvasHeight = canvas.offsetHeight;
  const titleWidth = title.offsetWidth;
  const titleHeight = title.offsetHeight;

  posX = (canvasWidth - titleWidth) / 2;
  posY = (canvasHeight - titleHeight) / 2;

  title.style.left = `${posX}px`;
  title.style.top = `${posY}px`;
}

// ==========================================
// 5. ANIMATION: THE TITLE BOUNCES OFF THE CANVAS BORDERS
// ==========================================
function animateTitle() {
  if (!bouncing) return;

  const titleWidth = title.offsetWidth;
  const titleHeight = title.offsetHeight;
  const canvasWidth = canvas.offsetWidth;
  const canvasHeight = canvas.offsetHeight;

  const borderWidth = 4; // canvas border thickness (same as in the CSS)

  const minX = borderWidth;
  const maxX = canvasWidth - titleWidth - borderWidth;
  const minY = borderWidth;
  const maxY = canvasHeight - titleHeight - borderWidth;

  if (posX >= maxX) {
    posX = maxX;
    vx = -Math.abs(vx);
  } else if (posX <= minX) {
    posX = minX;
    vx = Math.abs(vx);
  }

  if (posY >= maxY) {
    posY = maxY;
    vy = -Math.abs(vy);
  } else if (posY <= minY) {
    posY = minY;
    vy = Math.abs(vy);
  }

  posX += vx;
  posY += vy;
  title.style.left = `${posX}px`;
  title.style.top = `${posY}px`;

  requestAnimationFrame(animateTitle);
}

// ==========================================
// 6. CLICK ANYWHERE ON THE PAGE
// ==========================================
function setupFirstClick() {
  document.addEventListener(
    "click",
    () => {
      bouncing = false;
      document.body.style.cursor = "default";

      title.classList.add("pixel-dissolve");

      title.addEventListener(
        "animationend",
        () => {
          title.classList.add("hidden");
          staticHeader.classList.remove("hidden");
          mainMenu.classList.remove("hidden");
        },
        { once: true }
      );
    },
    { once: true }
  );
}

// ==========================================
// 7. MENUS: MODE -> DIFFICULTY -> LEVELS
// ==========================================

/* The path of the player:
   1) main menu  ->  2) Play Mode / Practice Mode  ->  3) Amateur / Expert
   ->  4) (Play Mode only) the grid of the 10 levels  ->  5) the game */
let pendingMode = "";                // mode chosen, while the player picks the difficulty
let currentDifficulty = "amateur";   // "amateur" or "expert"
let selectedLevelIndex = 0;          // level being played (0 = Level 1)
let controlsSeen = false;            // the arrows screen is shown only the first time

btnStart.addEventListener("click", (e) => {
  e.stopPropagation();
  mainMenu.classList.add("hidden");
  modeMenu.classList.remove("hidden");
});

btnHighScore.addEventListener("click", (e) => {
  e.stopPropagation();
  alert("High Score section coming soon!");
});

btnBack.addEventListener("click", (e) => {
  e.stopPropagation();
  modeMenu.classList.add("hidden");
  mainMenu.classList.remove("hidden");
});

// Both modes ask for the difficulty first
function openDifficultyMenu(modeName) {
  pendingMode = modeName;
  modeMenu.classList.add("hidden");
  difficultyMenu.classList.remove("hidden");
}

btnPlay.addEventListener("click", (e) => {
  e.stopPropagation();
  openDifficultyMenu(PLAY_MODE_NAME);
});

btnPractice.addEventListener("click", (e) => {
  e.stopPropagation();
  openDifficultyMenu(PRACTICE_MODE_NAME);
});

// The difficulty is chosen: Play Mode goes to the levels, Practice Mode starts right away
function chooseDifficulty(difficulty) {
  currentDifficulty = difficulty;
  difficultyMenu.classList.add("hidden");

  if (pendingMode === PLAY_MODE_NAME) openLevelMenu();
  else startGame(PRACTICE_MODE_NAME, difficulty);
}

btnAmateur.addEventListener("click", (e) => {
  e.stopPropagation();
  chooseDifficulty("amateur");
});

btnExpert.addEventListener("click", (e) => {
  e.stopPropagation();
  chooseDifficulty("expert");
});

// "← Back": return to the mode menu
btnDifficultyBack.addEventListener("click", (e) => {
  e.stopPropagation();
  difficultyMenu.classList.add("hidden");
  modeMenu.classList.remove("hidden");
});

// ----- The grid of the levels -----

// Closed padlock picture (frame 0000 of the GOLD pack). If on GitHub the file is in another folder, change it here.
const LOCK_IMAGE_GITHUB =
  "https://raw.githubusercontent.com/23ET/Anacorda/main/GOLD/Sprites/Sturdy%20Padlock%20-%20GOLD%20-%200000.png";
// Use the base64 picture from sprite.js (EMBEDDED_PADLOCK) first; if it is missing or empty, use GitHub
const LOCK_IMAGE_SRC =
  (typeof EMBEDDED_PADLOCK !== "undefined" && EMBEDDED_PADLOCK.padlock_close) || LOCK_IMAGE_GITHUB;

// Is this level open? (index 0 = Level 1)
function isLevelOpen(index) {
  return !LOCK_LEVELS || index < unlockedLevels[currentDifficulty];
}

// Builds the buttons of the grid again (it is called every time the screen opens, so it is always up to date)
function openLevelMenu() {
  levelMenuTitle.textContent = `${PLAY_MODE_NAME.toUpperCase()} - ${currentDifficulty.toUpperCase()}`;
  levelGrid.innerHTML = "";

  LEVELS.forEach((lvl, i) => {
    const btn = document.createElement("button");
    const open = isLevelOpen(i);
    const done = LOCK_LEVELS && i < unlockedLevels[currentDifficulty] - 1;   // already completed

    btn.className = "level-btn" + (open ? "" : " locked") + (done ? " done" : "");
    if (open) {
      // Unlocked: only the text "LVL n" (no padlock)
      btn.textContent = `LVL ${i + 1}`;
    } else {
      // Locked: closed padlock picture with "LVL n" written under it
      const img = document.createElement("img");
      img.className = "level-lock-img";
      img.alt = "";
      img.src = LOCK_IMAGE_SRC;
      img.onerror = () => { img.replaceWith(document.createTextNode("🔒")); };
      const label = document.createElement("span");
      label.className = "level-lock-label";
      label.textContent = `LVL ${i + 1}`;
      btn.append(img, label);
    }
    btn.title = open ? `Level ${i + 1}: ${lvl.label}` : `Level ${i + 1}: locked`;
    btn.disabled = !open;

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!isLevelOpen(i)) return;
      startGame(PLAY_MODE_NAME, currentDifficulty, i);
    });

    levelGrid.appendChild(btn);
  });

  levelMenu.classList.remove("hidden");
}

// "← Back": return to the difficulty menu
btnLevelBack.addEventListener("click", (e) => {
  e.stopPropagation();
  levelMenu.classList.add("hidden");
  difficultyMenu.classList.remove("hidden");
});

// ==========================================
// 8. COUNTDOWN AND STARTING THE GAME
// ==========================================
const COUNTDOWN_STEPS = ["3", "2", "1", "GO!"];
const STEP_DURATION = 1000; // milliseconds per step
const CONTROLS_DURATION = 4000; // how long the arrows remain visible

const MODE_COLORS = {
  [PLAY_MODE_NAME]: "#39FF14",
  [PRACTICE_MODE_NAME]: "#ffffff"
};

function startCountdown(modeName, onFinish, difficultyLabel = "")  {
  const ctx = canvas.getContext("2d");
  let stepIndex = 0;
  let stepStart = null;

  const modeColor = MODE_COLORS[modeName] || "#00ffcc";

  function drawStep(timestamp) {
    if (stepStart === null) stepStart = timestamp;

    const progress = Math.min((timestamp - stepStart) / STEP_DURATION, 1);

    ctx.save();

    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "yellow";
    ctx.font = "32px GamePaused, monospace";
    ctx.fillText("READY?", canvas.width / 2, 50);

    ctx.fillStyle = modeColor;
    ctx.font = "22px GamePaused, monospace";
    ctx.fillText(modeName.toUpperCase(), canvas.width / 2, 95);

    // Level and difficulty under the mode name, in the same color (Play Mode only)
    if (difficultyLabel) {
      ctx.font = "16px GamePaused, monospace";
      ctx.fillText(difficultyLabel, canvas.width / 2, 125);
    }

    const text = COUNTDOWN_STEPS[stepIndex];
    const fontSize = 120 - 40 * progress;
    ctx.globalAlpha = 1 - 0.7 * progress;
    ctx.fillStyle = "yellow";
    ctx.font = `${fontSize}px CSGoals, monospace`;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 30);

    ctx.restore();

    if (progress >= 1) {
      stepIndex++;
      stepStart = null;
      if (stepIndex >= COUNTDOWN_STEPS.length) {
        onFinish();
        return;
      }
    }

    requestAnimationFrame(drawStep);
  }

  requestAnimationFrame(drawStep);
}

// Current level and score
let level = 1;
let score = 0;

function setLevel(newLevel, key) {
  level = newLevel;
  levelVal.textContent = level;
  levelKey.textContent = key;
}

function setScore(newScore) {
  score = newScore;
  scoreVal.textContent = score;
}

// Text under the mode name in the countdown: "LEVEL 3 - AMATEUR" (empty in Practice Mode)
function difficultyLabelFor(modeName, difficulty, levelIndex = selectedLevelIndex) {
  if (modeName === PRACTICE_MODE_NAME) return "";
  return `LEVEL ${levelIndex + 1} - ${difficulty.toUpperCase()}`;
}

/* Starts a game: (optional) arrows screen, then countdown, then initGame().
   - modeName: PLAY_MODE_NAME or PRACTICE_MODE_NAME
   - difficulty: "amateur" or "expert"
   - levelIndex: which level to play (0 = Level 1), used by Play Mode */
function startGame(modeName, difficulty = "amateur", levelIndex = 0) {
  currentDifficulty = difficulty;
  selectedLevelIndex = levelIndex;

  modeMenu.classList.add("hidden");
  difficultyMenu.classList.add("hidden");
  levelMenu.classList.add("hidden");
  staticHeader.classList.add("hidden");

  const begin = () =>
    startCountdown(
      modeName,
      () => initGame(modeName),
      difficultyLabelFor(modeName, difficulty, levelIndex)
    );

  // The arrows screen is shown only the first time, it would be boring at every level
  if (controlsSeen) {
    begin();
    return;
  }
  controlsSeen = true;
  controlsScreen.classList.remove("hidden");

  setTimeout(() => {
    controlsScreen.classList.add("hidden");
    begin();
  }, CONTROLS_DURATION);
}

// ==========================================
// 9. SNAKE GAME ENGINE & SPRITE RENDERING
// ==========================================
const GRID_SIZE = 20;   // each grid cell is 20x20px

// Grid size is calculated from the canvas size in the HTML
const COLS = Math.floor(canvas.width / GRID_SIZE);    // number of columns (600 / 20 = 30)
const ROWS = Math.floor(canvas.height / GRID_SIZE);   // number of rows    (580 / 20 = 29)

// Space taken by the HTML elements that sit on top of the canvas
const TOP_RESERVED = 140;      // px used by the header and the level line
const BOTTOM_RESERVED = 60;    // px used by the score box

// First and last rows where the snake is allowed to move
const MIN_ROW = Math.ceil(TOP_RESERVED / GRID_SIZE);                  // 7
const MAX_ROW = ROWS - 1 - Math.ceil(BOTTOM_RESERVED / GRID_SIZE);    // 25 with a 580px canvas

let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let gameLoopId = null;

// Header line under "LVL x" (element added in index.html)
const noteProgress = document.getElementById('noteProgress');

// ----- GAME OVER AND LEVEL COMPLETE -----

const MAX_WRONG_STREAK = 3;   // wrong notes in a row that end the game (Play Mode only)
let wrongStreak = 0;          // wrong notes eaten in a row right now
let isGameOver = false;       // true from the moment a game ends until a new game starts
let levelJustCompleted = false; // set when the last note of the level is eaten
let currentModeName = "";     // the mode being played, needed by PLAY AGAIN

// Stops the snake
function stopGameLoop() {
   clearSequencerLight();   // >>> switch off the lit column when the game stops
  if (gameLoopId) {
    clearInterval(gameLoopId);
    gameLoopId = null;
  }
}

// Dims the last frame, so it stays visible behind the menu
function dimBoard() {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// Paints the board black
function clearBoard() {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// Hides everything that belongs to the play screen
function hideGameUi() {
  gameOverScreen.classList.add("hidden");
  levelCompleteScreen.classList.add("hidden");
  scoreContainer.classList.add("hidden");
  levelInfo.classList.add("hidden");
  if (noteProgress) noteProgress.classList.add("hidden");
  
  const seqBox = document.getElementById("sequencer");
  if (seqBox) seqBox.classList.add("hidden");
}

// Ends the game: stops the snake, dims the board and shows the game over screen
function endGame(reason) {
  isGameOver = true;
  stopGameLoop();
  dimBoard();

  gameOverReason.textContent = reason;
  gameOverStats.textContent = `${freeMode ? "NOTES" : "SCORE"}: ${score}`;
  btnGameOverLevels.classList.toggle("hidden", freeMode);   // Practice Mode has no level page
  gameOverScreen.classList.remove("hidden");
}

// All the notes of the level are collected: unlock the next level and show the screen
function completeLevel() {
  isGameOver = true;
  stopGameLoop();
  dimBoard();

  const isLast = selectedLevelIndex >= LEVELS.length - 1;

  // Completing level i opens level i + 1 (the saved number is "how many levels are open")
  const opened = Math.min(selectedLevelIndex + 2, LEVELS.length);
  if (opened > unlockedLevels[currentDifficulty]) {
    unlockedLevels[currentDifficulty] = opened;
    saveProgress();
  }

  levelCompleteReason.textContent = isLast
    ? `YOU FINISHED ALL ${LEVELS.length} LEVELS`
    : `${LEVELS[selectedLevelIndex].label.toUpperCase()} COMPLETED`;
  levelCompleteStats.textContent = `SCORE: ${score}`;
  btnNextLevel.classList.toggle("hidden", isLast);   // no "next" after the last level
  levelCompleteScreen.classList.remove("hidden");
}

// PLAY AGAIN: same mode and same level, starts again from the countdown
btnPlayAgain.addEventListener("click", (e) => {
  e.stopPropagation();
  hideGameUi();
  staticHeader.classList.add("hidden");        // hidden during the countdown, like in a normal start
  startCountdown(
    currentModeName,
    () => initGame(currentModeName),
    difficultyLabelFor(currentModeName, currentDifficulty, selectedLevelIndex)
  );
});

// LEVELS: back to the page with the levels
btnGameOverLevels.addEventListener("click", (e) => {
  e.stopPropagation();
  hideGameUi();
  clearBoard();
  staticHeader.classList.remove("hidden");
  openLevelMenu();
});

// MENU: back to the main menu
btnGameOverMenu.addEventListener("click", (e) => {
  e.stopPropagation();
  hideGameUi();
  clearBoard();
  staticHeader.classList.remove("hidden");     // the header is shown together with the menus
  mainMenu.classList.remove("hidden");
});

// NEXT LEVEL: plays the following level of Play Mode
btnNextLevel.addEventListener("click", (e) => {
  e.stopPropagation();
  hideGameUi();
  startGame(PLAY_MODE_NAME, currentDifficulty, selectedLevelIndex + 1);
});

// LEVELS: back to the grid (the new level is now open)
btnLevelCompleteLevels.addEventListener("click", (e) => {
  e.stopPropagation();
  hideGameUi();
  clearBoard();
  staticHeader.classList.remove("hidden");
  openLevelMenu();
});

// ----- SPEED (set by the last note eaten) -----

/* The snake makes one move every (note duration in beats) x BEAT_INTERVAL milliseconds,
   so the speeds have exactly the same ratios as the note values:
     semicroma  (0.25 beats) ->  50 ms per move  (4x faster than a quarter note)
     croma      (0.5 beats)  -> 100 ms per move  (2x)
     semiminima (1 beat)     -> 200 ms per move  (reference speed)
     minima     (2 beats)    -> 400 ms per move  (half speed)
   Smaller BEAT_INTERVAL = everything faster, the ratios stay the same. */
const BEAT_INTERVAL = 200;

// Before eating any note the snake moves at the quarter-note speed
const START_INTERVAL = BEAT_INTERVAL;

let currentInterval = START_INTERVAL;   // time between two moves, in milliseconds

// Starts (or restarts) the game loop with the current interval
function startGameLoop() {
  if (gameLoopId) clearInterval(gameLoopId);
  gameLoopId = setInterval(updateAndDraw, currentInterval);
}

// Sets the speed according to the note that was just eaten
function setSpeedForNote(noteName) {
  const newInterval = NOTES[noteName].beats * BEAT_INTERVAL;
  if (newInterval === currentInterval) return;   // same speed as before: nothing to do

  currentInterval = newInterval;
  console.log(`${noteName}: one move every ${newInterval} ms`);   // handy for testing
  startGameLoop();                                // apply the new speed immediately
}

// ----- SETTINGS -----

// Settings of Play Mode
const PITCH_OPTIONS = 3;       // notes on the board at the same time (1 right + the others wrong)
const PITCH_POINTS = 5;        // points for a correct note
const WRONG_PENALTY = 2;       // points lost for a wrong note
const MIN_SNAKE_LENGTH = 3;    // a wrong note shortens the snake, but never below this

// Settings of Practice Mode (for now the free composition, it will change)
const FREE_NOTES_ON_BOARD = 5;     // how many notes are on the board at the same time
const COMPOSITION_VISIBLE = 6;     // how many of the last composed notes the header shows

// Durations written as fractions of a whole note (font-safe, no music symbols needed)
const RHYTHM_LABELS = {
  minima: '1/2',
  semiminima: '1/4',
  croma: '1/8',
  semicroma: '1/16'
};

// Names of the 12 notes used by Practice Mode and for the WRONG notes of Play Mode
const FLAT_NAMES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FREE_NOTE_NAMES = SHARP_NAMES;   // use FLAT_NAMES here if you prefer Bb, Eb...

// ----- State -----
let freeMode = false;       // true while playing Practice Mode
let levelTargets = [];      // Play Mode: note names the level asks for, e.g. ['G','Bb','D']
let levelCollected = [];    // Play Mode: names already eaten in this level
let pitchFoods = [];        // notes currently on the board: { x, y, label, correct }

/* Practice Mode: the song composed so far, one entry per eaten note:
   { name: 'G', rhythm: 'croma', beats: 0.5 } */
let composition = [];

/* Practice Mode: duration given to the next note you eat.
   It changes every time the snake eats a rhythm note (croma, minima, ...). */
let currentRhythm = 'semiminima';

// ----- Helpers for placing things on the board -----

// Is this cell free of the snake, the rhythm note and the other pitch notes?
function isCellFree(x, y) {
  if (snake.some((s) => s.x === x && s.y === y)) return false;
  if (food && food.x === x && food.y === y) return false;
  if (pitchFoods.some((p) => p.x === x && p.y === y)) return false;
  return true;
}

// Picks a random free cell inside the playable rows
function randomFreeCell() {
  let x, y, tries = 0;
  do {
    x = Math.floor(Math.random() * COLS);   // COLS = number of grid columns (30 with a 600px canvas)
    y = MIN_ROW + Math.floor(Math.random() * (MAX_ROW - MIN_ROW + 1));
    tries++;
  } while (!isCellFree(x, y) && tries < 500);   // 500 = safety limit, never loops forever
  return { x, y };
}

// Returns a random element of an array
function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// ----- Starting a mode -----

// Called by initGame(): prepares the notes of the chosen mode
function startMode(modeName) {
  freeMode = (modeName === PRACTICE_MODE_NAME);

  if (freeMode) startFreeMode();
  else startLevel(selectedLevelIndex);
}

// ----- PRACTICE MODE (temporary: free composition) -----

// Starts a free composition: empty song and FREE_NOTES_ON_BOARD notes to choose from
function startFreeMode() {
  composition = [];
  currentRhythm = 'semiminima';   // quarter note until a rhythm note is eaten
  levelTargets = [];
  levelCollected = [];
  pitchFoods = [];

  setLevel(1, 'Practice');        // header: "LVL 1 : Practice"
  setScore(0);

  for (let i = 0; i < FREE_NOTES_ON_BOARD; i++) addFreeNote();
  updateNoteProgress();
}

// Adds ONE note to the board, with a name that is not already on the board
function addFreeNote() {
  const namesOnBoard = pitchFoods.map((p) => p.label);
  const pool = FREE_NOTE_NAMES.filter((n) => !namesOnBoard.includes(n));
  const cell = randomFreeCell();

  // In Practice Mode every note is "correct": the player decides what to play
  pitchFoods.push({ x: cell.x, y: cell.y, label: pickRandom(pool), correct: true });
}

// ----- PLAY MODE -----

// Starts a level: builds the list of notes and puts the first choices on the board
function startLevel(index) {
  selectedLevelIndex = index;
  const lvl = LEVELS[index];

  levelTargets = (lvl.kind === 'scale')
    ? generateScale(lvl.root, lvl.type)
    : generateChord(lvl.symbol);
  levelCollected = [];
  pitchFoods = [];

  setLevel(index + 1, lvl.label);   // updates "LVL x : name" in the header
  spawnPitchFoods();
  updateNoteProgress();
}

/* Puts PITCH_OPTIONS notes on the board: exactly ONE correct (a note still to collect)
   and the others wrong (notes that are NOT in the scale/chord). */
function spawnPitchFoods() {
  pitchFoods = [];

  const targetPcs = levelTargets.map(nameToPc);
  const remaining = levelTargets.filter((n) => !levelCollected.includes(n));

  // Choices as {label, correct}. The correct one is a random note still missing
  const options = [{ label: pickRandom(remaining), correct: true }];

  // Wrong notes: chromatic notes whose pitch is NOT in the level (spelled like the level)
  const useFlats = levelTargets.some((n) => n.includes('b'));
  const wrongPool = (useFlats ? FLAT_NAMES : SHARP_NAMES)
    .filter((n) => !targetPcs.includes(nameToPc(n)));

  while (options.length < PITCH_OPTIONS && wrongPool.length) {
    const i = Math.floor(Math.random() * wrongPool.length);
    options.push({ label: wrongPool.splice(i, 1)[0], correct: false });   // no repeats
  }

  // Each choice goes on its own random free cell
  options.forEach((opt) => {
    const cell = randomFreeCell();
    pitchFoods.push({ x: cell.x, y: cell.y, label: opt.label, correct: opt.correct });
  });
}

// ----- Drawing -----

// Draws every pitch note as a small tile with its name (the correct one looks like the others)
function drawPitchFoods(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${Math.floor(GRID_SIZE * 0.6)}px PressStart2P, monospace`;

  pitchFoods.forEach((p) => {
    const x = p.x * GRID_SIZE;
    const y = p.y * GRID_SIZE;

    ctx.fillStyle = '#111';                       // dark tile
    ctx.fillRect(x + 1, y + 1, GRID_SIZE - 2, GRID_SIZE - 2);
    ctx.strokeStyle = '#00ffcc';                  // turquoise border
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1.5, y + 1.5, GRID_SIZE - 3, GRID_SIZE - 3);
    ctx.fillStyle = '#00ffcc';                    // note name
    ctx.fillText(p.label, x + GRID_SIZE / 2, y + GRID_SIZE / 2 + 1);
  });

  ctx.restore();
}

// ----- Eating a pitch note -----

/* Called when the head lands on the pitch note number `index`.
   Returns 'correct' or 'wrong' so updateAndDraw() knows whether the snake grows or shrinks. */
function eatPitchFood(index) {
  const eaten = pitchFoods[index];

  // PRACTICE MODE: the note is added to the song with the current rhythm. Always grows, never penalized.
  if (freeMode) {
    composition.push({
      name: eaten.label,
      rhythm: currentRhythm,
      beats: NOTES[currentRhythm].beats
    });
    setScore(composition.length);   // score = number of notes in the song

    pitchFoods.splice(index, 1);    // remove the eaten note...
    addFreeNote();                  // ...and put ONE new note on the board; the others stay still
    updateNoteProgress();
    return 'correct';
  }

  // PLAY MODE
  let result;

  if (eaten.correct) {
    levelCollected.push(eaten.label);
    setScore(score + PITCH_POINTS);
    wrongStreak = 0;                                 // a correct note cancels the mistakes
    result = 'correct';
  } else {
    setScore(Math.max(0, score - WRONG_PENALTY));    // the score never goes below 0
    wrongStreak++;                                   // one more mistake in a row
    result = 'wrong';
  }

  if (levelCollected.length >= levelTargets.length) {
    levelJustCompleted = true;   // updateAndDraw() shows the "LEVEL COMPLETE" screen after drawing
    pitchFoods = [];             // nothing left to eat
  } else {
    spawnPitchFoods();           // new set of choices
  }

  updateNoteProgress();
  return result;
}

// ----- Header line -----

/* Play Mode: the notes of the level (collected = green, missing = grey).
   Practice Mode: the last notes of the song with their duration, then the current rhythm in [ ]. */
function updateNoteProgress() {
  if (!noteProgress) return;

  if (freeMode) {
    const lastNotes = composition.slice(-COMPOSITION_VISIBLE);
    const olderCount = composition.length - lastNotes.length;

    const dots = olderCount > 0 ? '<span class="note-todo">…</span> ' : '';   // "…" = older notes not shown
    const song = lastNotes
      .map((n) => `<span class="note-done">${n.name}<small>${RHYTHM_LABELS[n.rhythm]}</small></span>`)
      .join(' ');
    const rhythm = `<span class="note-todo">[${RHYTHM_LABELS[currentRhythm]}]</span>`;   // next note's duration

    noteProgress.innerHTML = dots + song + ' ' + rhythm;
    return;
  }

  // Amateur: every note is shown.  Expert: the missing notes are hidden behind "?"
  const expert = currentDifficulty === "expert";

  const notesHtml = levelTargets
    .map((n) => levelCollected.includes(n)
      ? `<span class="note-done">${n}</span>`                      // already eaten: always visible
      : `<span class="note-todo">${expert ? "?" : n}</span>`)      // still missing: hidden in Expert
    .join(" ");

  // "MISS 1/3": mistakes in a row so far
  noteProgress.innerHTML = notesHtml +
    `<span class="note-miss">MISS ${wrongStreak}/${MAX_WRONG_STREAK}</span>`;
}

// Extra pixels each sprite is stretched along the movement direction (hides gaps).
// Gaps still visible -> increase (8, 10). Pieces look squashed -> decrease (3, 4).
const SPRITE_OVERLAP = 6;

// Draws a sprite (Image or canvas) centered on the grid cell, rotated in the movement direction
function drawRotatedSprite(ctx, img, gridX, gridY, angleDeg) {
  const x = gridX * GRID_SIZE;
  const y = gridY * GRID_SIZE;

  const ready =
    img &&
    (img instanceof HTMLCanvasElement ||
      (img.complete && img.naturalWidth > 0));

  if (!ready) {
    ctx.fillStyle = "#39FF14";
    ctx.fillRect(x, y, GRID_SIZE, GRID_SIZE);
    return;
  }

  const w = GRID_SIZE + SPRITE_OVERLAP;
  const h = GRID_SIZE;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x + GRID_SIZE / 2, y + GRID_SIZE / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function getAngleFromVector(dx, dy) {
  if (dx === 1) return 0; // Right
  if (dy === 1) return 90; // Down
  if (dx === -1) return 180; // Left
  if (dy === -1) return -90; // Up
  return 0;
}

// Initializes the play screen, resets the snake and starts the game loop
function initGame(modeName = PLAY_MODE_NAME) {
  staticHeader.classList.remove("hidden");
  levelInfo.classList.remove("hidden");
  scoreContainer.classList.remove("hidden");

  const seqBox = document.getElementById("sequencer");
  if (seqBox) seqBox.classList.remove("hidden");

  setScore(0);

  // Reset the end-of-game state for the new game
  isGameOver = false;
  levelJustCompleted = false;
  wrongStreak = 0;
  currentModeName = modeName;     // PLAY AGAIN uses it to restart in the same mode

  snake = [
    { x: 10, y: 10 }, // Head
    { x: 9, y: 10 },  // Body
    { x: 8, y: 10 }   // Tail
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };

  // Every new game starts at the quarter-note speed (otherwise it would keep the old speed)
  currentInterval = START_INTERVAL;
  resetSequencerPlayhead();   // the sequencer starts again from the first step
  
  pitchFoods = [];
  food = null;
  placeFood();            // the rhythm note (changes the speed and the duration of the next notes)

  startMode(modeName);    // Practice Mode: empty song.  Play Mode: the selected level
  if (noteProgress) noteProgress.classList.remove("hidden");   // show the notes line
  startGameLoop();
}

// Main game loop: updates snake coordinates and redraws the canvas
function updateAndDraw() {
  if (isGameOver) return;   // safety: a late timer tick after the game ended does nothing
  advanceSequencer();       // the sequencer moves one step on the SAME tick as the snake
  
  const ctx = canvas.getContext("2d");
  direction = nextDirection;

  const head = {
    x: (snake[0].x + direction.x + COLS) % COLS,
    y: snake[0].y + direction.y
  };

  if (head.y < MIN_ROW) head.y = MAX_ROW;
  if (head.y > MAX_ROW) head.y = MIN_ROW;

  // Did the head land on the rhythm note?
  const ateFood = food !== null && head.x === food.x && head.y === food.y;

  // Did the head land on one of the pitch notes? (-1 = none)
  const pitchIndex = pitchFoods.findIndex((p) => p.x === head.x && p.y === head.y);

  // Will the snake get longer on this move? (rhythm note or correct pitch note)
  const willGrow = ateFood || (pitchIndex !== -1 && pitchFoods[pitchIndex].correct);

  /* Did the head hit the snake's own body?
     If the snake is NOT growing, the last cell (the tail) moves away on this same move,
     so moving into the tail's cell is allowed: it is left out of the check. */
  const bodyToCheck = willGrow ? snake : snake.slice(0, -1);
  const hitSelf = bodyToCheck.some((s) => s.x === head.x && s.y === head.y);

  // Add the new head in front
  snake.unshift(head);

  let grow = false;      // true -> the tail is NOT removed, so the snake gets longer
  let shrink = false;    // true -> a wrong note was eaten, the snake gets shorter

  if (ateFood) {
    if (!freeMode) setScore(score + 1);   // in Practice Mode the score is the length of the song
    setSpeedForNote(food.note);           // speed = duration of the note just eaten
    currentRhythm = food.note;            // the next notes you eat get this duration (Practice Mode)
    updateNoteProgress();                 // refresh the "[1/8]" in the header
    placeFood();
    grow = true;
  }

  if (pitchIndex !== -1) {
    const result = eatPitchFood(pitchIndex);
    if (result === 'correct') grow = true;
    else shrink = true;
  }

  if (!grow) snake.pop();                                       // normal move: length unchanged
  if (shrink && snake.length > MIN_SNAKE_LENGTH) snake.pop();   // wrong note: one cell shorter

  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(0, 255, 204, 0.15)";
  ctx.strokeRect(
    0,
    MIN_ROW * GRID_SIZE,
    canvas.width,
    (MAX_ROW - MIN_ROW + 1) * GRID_SIZE
  );

  drawFood(ctx);         // the rhythm note
  drawPitchFoods(ctx);   // the notes to choose from, drawn under the snake

  // Draw from tail to head so the head always overlaps the body cleanly
  for (let i = snake.length - 1; i >= 0; i--) {
    const segment = snake[i];
    let sprite = SNAKE_SPRITES.body;
    let angle = 0;

    if (i === 0) {
      sprite = SNAKE_SPRITES.head;
      angle = getAngleFromVector(direction.x, direction.y);
    } else if (i === snake.length - 1) {
      sprite = SNAKE_SPRITES.tail;
      const prev = snake[i - 1];
      angle = getAngleFromVector(prev.x - segment.x, prev.y - segment.y);
    } else if (i === snake.length - 2 && snake.length > 3) {
      sprite = SNAKE_SPRITES.narrow;
      const prev = snake[i - 1];
      angle = getAngleFromVector(prev.x - segment.x, prev.y - segment.y);
    } else {
      sprite = SNAKE_SPRITES.body;
      const prev = snake[i - 1];
      angle = getAngleFromVector(prev.x - segment.x, prev.y - segment.y);
    }

    drawRotatedSprite(ctx, sprite, segment.x, segment.y, angle);
  }

  /* The checks for the end of the game come AFTER drawing, so the player sees
     the final frame (the head over the body, or the last note) before the next screen. */
  if (hitSelf) {
    endGame("YOU ATE YOURSELF");
  } else if (!freeMode && wrongStreak >= MAX_WRONG_STREAK) {
    endGame(`${MAX_WRONG_STREAK} WRONG NOTES IN A ROW`);
  } else if (!freeMode && levelJustCompleted) {
    completeLevel();
  }
}

// Arrow keys change the snake's direction (no 180-degree turns)
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" && direction.y !== 1) nextDirection = { x: 0, y: -1 };
  if (e.key === "ArrowDown" && direction.y !== -1) nextDirection = { x: 0, y: 1 };
  if (e.key === "ArrowLeft" && direction.x !== 1) nextDirection = { x: -1, y: 0 };
  if (e.key === "ArrowRight" && direction.x !== -1) nextDirection = { x: 1, y: 0 };
});

// ==========================================
// 10. SAFE LOADING OF THE FONTS
// ==========================================
Promise.all([
  document.fonts.load("32px CSGoals"),
  document.fonts.load("22px GamePaused")
]).finally(() => {
  centerTitleOnCanvas();
  animateTitle();
  setupFirstClick();
});

// ==========================================
// 11. DRUM SEQUENCER (draft, no sound yet)
// One row for each percussion instrument, 16 steps per row.
// Dash = empty step, X = a hit is placed there (click to switch).
// ==========================================
const DRUM_STEPS = 16;

const DRUM_TRACKS = [
  { id: "kick",      label: "KICK" },
  { id: "snare",     label: "SNARE" },
  { id: "closedHat", label: "CL HAT" },
  { id: "openHat",   label: "OP HAT" },
  { id: "tom1",      label: "TOM 1" },
  { id: "tom2",      label: "TOM 2" },
  { id: "woods",     label: "WOODS" },
  { id: "clap",      label: "CLAP" },
  { id: "rimshot",   label: "RIMSHOT" },
  { id: "ride",      label: "RIDE" }
];

// The pattern: drumPattern.kick[0] is true if the kick plays on the first step, and so on.
// LATER: the sounds will read this object (one beat of the clock = one step).
const drumPattern = {};
DRUM_TRACKS.forEach((t) => { drumPattern[t.id] = new Array(DRUM_STEPS).fill(false); });

// Example like in the sketch: an X every 4 steps on the kick (delete this line to start empty)
[3, 7, 11, 15].forEach((i) => { drumPattern.kick[i] = true; });

// Builds the rows with their 16 buttons
function buildSequencer() {
  const box = document.getElementById("sequencer");
  if (!box) return;
  box.innerHTML = "";

  // A click inside the sequencer must not count as "the first click" that starts the game
  box.addEventListener("click", (e) => e.stopPropagation());

  DRUM_TRACKS.forEach((track) => {
    const row = document.createElement("div");
    row.className = "seq-row";

    const label = document.createElement("span");
    label.className = "seq-label";
    label.textContent = track.label;
    row.appendChild(label);

    for (let i = 0; i < DRUM_STEPS; i++) {
      const step = document.createElement("button");
      step.className = "seq-step" + (i % 4 === 0 && i > 0 ? " seq-group" : "") +
                       (drumPattern[track.id][i] ? " on" : "");
      step.dataset.step = i;   // >>> ADDED (sync): the column number, used to light the playing column
      step.title = `${track.label} - step ${i + 1}`;
      step.addEventListener("click", () => {
        drumPattern[track.id][i] = !drumPattern[track.id][i];
        step.classList.toggle("on", drumPattern[track.id][i]);
      });
      row.appendChild(step);
    }
    box.appendChild(row);
  });
}

buildSequencer();

// ----- SYNC WITH THE SNAKE -----
// The sequencer has NO timer of its own: it moves one step every time the snake moves
// (advanceSequencer is called at the start of updateAndDraw). So:
//   - snake and sequencer are always exactly in time with each other
//   - when a rhythm note changes the snake speed (setSpeedForNote), the lights change speed too
//   - later the song will set BEAT_INTERVAL (60000 / BPM), and everything follows the song
let sequencerStep = -1;     // column that is lit now (-1 = none)

// Lights column "step" and switches off the previous one
function lightSequencerColumn(step) {
  document.querySelectorAll("#sequencer .seq-step.playing")
    .forEach((el) => el.classList.remove("playing"));
  if (step < 0) return;
  document.querySelectorAll(`#sequencer .seq-step[data-step="${step}"]`)
    .forEach((el) => el.classList.add("playing"));
}

// One step forward (16 steps, then it starts again from the first)
function advanceSequencer() {
  sequencerStep = (sequencerStep + 1) % DRUM_STEPS;
  lightSequencerColumn(sequencerStep);

  // LATER (sounds): here play every instrument that has an X in this column, for example
  //   DRUM_TRACKS.forEach((t) => { if (drumPattern[t.id][sequencerStep]) playDrumSound(t.id); });
}

// New game: next step will be the first one
function resetSequencerPlayhead() {
  sequencerStep = -1;
  lightSequencerColumn(-1);
}

// Game stopped (game over / level complete): no column stays lit
function clearSequencerLight() {
  lightSequencerColumn(-1);
}