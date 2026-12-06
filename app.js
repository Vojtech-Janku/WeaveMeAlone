// ═══════════════════════════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════════════════════════

let numTablets  = 10;
let numPicks    = 14;
let grid        = [];    // grid[row][col] = colorIndex (0 = empty)
let activeColor = 1;     // 1-indexed; 0 = eraser
let cellSize    = 22;    // px, adjustable via zoom
let isDrawing   = false;
let lastCell    = null;

// Colour palette (user-editable)
let palette = [
  { hex: '#18181a', name: 'Black'   },
  { hex: '#f0ece0', name: 'Natural' },
  { hex: '#ddcda8', name: 'Undyed Wool' },
  { hex: '#3c5a72', name: 'Woad Blue' },
  { hex: '#9c3b2c', name: 'Madder Red' },
  { hex: '#c8a233', name: 'Weld Yellow' },
  { hex: '#6b4a34', name: 'Walnut Brown' },
  { hex: '#26374d', name: 'Deep Indigo' },
  { hex: '#bb7a2e', name: 'Saffron Ochre' },
  { hex: '#2b2622', name: 'Iron-Gall Black' },
  { hex: '#566b3a', name: 'Woad-Weld Green' },
  { hex: '#6a4258', name: 'Orchil Purple' },
  { hex: '#514d47', name: 'Charcoal Grey' },
  { hex: '#b06a5a', name: 'Madder Rose' },
];

// ═══════════════════════════════════════════════════════════════════
//  GRID
// ═══════════════════════════════════════════════════════════════════

function initGrid(tablets, picks) {
  grid = Array.from({ length: picks }, () => Array(tablets).fill(0));
}

function resizeGrid() {
  const t = Math.max(1, Math.min(64,  parseInt(document.getElementById('inp-tablets').value) || numTablets));
  const p = Math.max(1, Math.min(128, parseInt(document.getElementById('inp-picks').value)   || numPicks));
  const newGrid = Array.from({ length: p }, (_, r) =>
    Array.from({ length: t }, (_, c) => (grid[r] && grid[r][c] !== undefined) ? grid[r][c] : 0)
  );
  numTablets = t; numPicks = p; grid = newGrid;
  drawGrid();
}

function clearGrid() {
  initGrid(numTablets, numPicks);
  drawGrid();
  document.getElementById('results').classList.add('hidden');
}

// ═══════════════════════════════════════════════════════════════════
//  CANVAS DRAWING
// ═══════════════════════════════════════════════════════════════════

const canvas = document.getElementById('grid-canvas');
const ctx    = canvas.getContext('2d');
const GAP    = 1;  // grid line width in px
const LX     = 22; // left margin reserved for tablet-number labels
const LY     = 14; // top margin reserved for pick-number labels

// grid[row][col] = grid[pick][tablet]; on screen picks run left→right (x), tablets run top→down (y)
function drawGrid() {
  const cs = cellSize;
  const W  = LX + numPicks   * (cs + GAP) + GAP;
  const H  = LY + numTablets * (cs + GAP) + GAP;
  canvas.width  = W;
  canvas.height = H;

  // Background acts as grid lines
  ctx.fillStyle = '#333340';
  ctx.fillRect(LX, LY, W - LX, H - LY);

  // Cells
  for (let p = 0; p < numPicks; p++) {
    for (let t = 0; t < numTablets; t++) {
      const ci = grid[p][t];
      ctx.fillStyle = (ci > 0 && palette[ci - 1]) ? palette[ci - 1].hex : (palette[1]?.hex ?? palette[0]?.hex);
      ctx.fillRect(LX + p * (cs + GAP) + GAP, LY + t * (cs + GAP) + GAP, cs, cs);
    }
  }

  // Pick numbers along the top, tablet numbers along the left (only when legible)
  if (cs >= 16) {
    ctx.fillStyle = '#555566';
    ctx.font = `${Math.min(cs * 0.45, 10)}px monospace`;
    ctx.textAlign = 'center';
    for (let p = 0; p < numPicks; p++) {
      ctx.fillText(p + 1, LX + p * (cs + GAP) + GAP + cs / 2, LY - 3);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let t = 0; t < numTablets; t++) {
      ctx.fillText(t + 1, LX - 4, LY + t * (cs + GAP) + GAP + cs / 2);
    }
    ctx.textBaseline = 'alphabetic';
  }
}

function cellAt(e) {
  const rect   = canvas.getBoundingClientRect();
  const scaleX = canvas.width  / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (e.clientX - rect.left) * scaleX - LX;
  const y = (e.clientY - rect.top)  * scaleY - LY;
  const cs    = cellSize + GAP;
  const pick   = Math.floor(x / cs);
  const tablet = Math.floor(y / cs);
  if (pick >= 0 && pick < numPicks && tablet >= 0 && tablet < numTablets) return { row: pick, col: tablet };
  return null;
}

function paint(cell, colorIdx) {
  if (!cell) return;
  if (grid[cell.row][cell.col] === colorIdx) return;
  grid[cell.row][cell.col] = colorIdx;
  const cs = cellSize;
  ctx.fillStyle = (colorIdx > 0 && palette[colorIdx - 1]) ? palette[colorIdx - 1].hex : (palette[1]?.hex ?? palette[0]?.hex);
  ctx.fillRect(LX + cell.row * (cs + GAP) + GAP, LY + cell.col * (cs + GAP) + GAP, cs, cs);
}

canvas.addEventListener('mousedown', e => {
  e.preventDefault(); isDrawing = true;
  const cell = cellAt(e);
  const ci = (e.button === 2) ? 0 : activeColor;
  paint(cell, ci); lastCell = cell;
});
canvas.addEventListener('mousemove', e => {
  if (!isDrawing) return;
  const cell = cellAt(e);
  if (cell && (cell.row !== lastCell?.row || cell.col !== lastCell?.col)) {
    paint(cell, e.buttons === 2 ? 0 : activeColor); lastCell = cell;
  }
});
window.addEventListener('mouseup', () => { isDrawing = false; lastCell = null; });
canvas.addEventListener('contextmenu', e => e.preventDefault());

// Touch support
canvas.addEventListener('touchstart', e => {
  e.preventDefault(); isDrawing = true;
  const t = e.touches[0];
  const cell = cellAt({ clientX: t.clientX, clientY: t.clientY });
  paint(cell, activeColor); lastCell = cell;
}, { passive: false });
canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (!isDrawing) return;
  const t = e.touches[0];
  const cell = cellAt({ clientX: t.clientX, clientY: t.clientY });
  if (cell && (cell.row !== lastCell?.row || cell.col !== lastCell?.col)) {
    paint(cell, activeColor); lastCell = cell;
  }
}, { passive: false });
canvas.addEventListener('touchend', () => { isDrawing = false; });

// Zoom with scroll wheel
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  cellSize = Math.max(10, Math.min(40, cellSize - Math.sign(e.deltaY) * 2));
  drawGrid();
}, { passive: false });

// ═══════════════════════════════════════════════════════════════════
//  PALETTE UI
// ═══════════════════════════════════════════════════════════════════

function renderPalette() {
  const el = document.getElementById('palette');
  el.innerHTML = '';

  // Eraser
  const eraser = document.createElement('div');
  eraser.className = 'swatch eraser' + (activeColor === 0 ? ' active' : '');
  eraser.title = 'Eraser (right-click also erases)';
  eraser.textContent = '✕';
  eraser.addEventListener('click', () => { activeColor = 0; renderPalette(); });
  el.appendChild(eraser);

  // Colour swatches
  palette.forEach((col, i) => {
    const sw = document.createElement('div');
    sw.className = 'swatch' + (activeColor === i + 1 ? ' active' : '');
    sw.style.background = col.hex;
    sw.title = col.name + ' (double-click to change colour)';

    const inp = document.createElement('input');
    inp.type = 'color';
    inp.value = col.hex;
    inp.addEventListener('change', e => {
      palette[i].hex = e.target.value;
      renderPalette(); drawGrid();
    });

    // Single click = select; double-click = open colour picker
    let clickTimer = null;
    sw.addEventListener('click', () => {
      if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; inp.click(); }
      else {
        activeColor = i + 1; renderPalette();
        clickTimer = setTimeout(() => { clickTimer = null; }, 280);
      }
    });
    sw.appendChild(inp);
    el.appendChild(sw);
  });

  // Add colour button
  if (palette.length < 8) {
    const add = document.createElement('div');
    add.className = 'add-swatch';
    add.title = 'Add colour';
    add.textContent = '+';
    add.addEventListener('click', () => {
      palette.push({ hex: '#888888', name: `Color ${palette.length + 1}` });
      activeColor = palette.length;
      renderPalette();
    });
    el.appendChild(add);
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TABLET WEAVING ALGORITHM
// ═══════════════════════════════════════════════════════════════════
//
//  4-hole tablet model
//  ─────────────────────────────────────────────────────────────────
//  Holes A (top-left), B (top-right), C (bottom-right), D (bottom-left)
//  mapped to internal positions 0, 1, 2, 3.
//
//  Threading assignment:
//    Holes A, B (positions 0, 1) → color1 (the "face" color)
//    Holes C, D (positions 2, 3) → color2 (the "back" color)
//
//  Threading direction:
//    Z (⟍): Forward turn → position +1 mod 4  (A→B→C→D)
//    S (⟋): Forward turn → position -1 mod 4  (A→D→C→B)
//  Alternating S/Z on adjacent tablets balances warp twist.
//
//  At any position, the visible color on the face of the fabric:
//    pos 0 or 1 → color1 (hole A or B faces up)
//    pos 2 or 3 → color2 (hole C or D faces up)
//
//  Key property: from any position, exactly one of {F, B} achieves
//  each colour — so the algorithm always finds a valid turn sequence
//  for any 2-colour column pattern.
// ═══════════════════════════════════════════════════════════════════

function analyzeTablet(colColors, repeating) {
  // colColors: array of colorIndex per pick (0 = empty)
  // repeating: if true, the tablet must end back at its starting position

  // TODO: color = 0 artifact of 2 colors?
  const nonEmpty = colColors.filter(c => c !== 0);
  let threading = [ 0, 0, 0, 0 ];
  if (nonEmpty.length === 0) {
    return { colColors: colColors, threading: threading, turns: new Array(colColors.length).fill('F'), dir: 'Z', warning: null };
  }

  const unique = [...new Set(nonEmpty)];
  let warning = null;
  if (unique.length == 1) {
    return { colColors: colColors, threading: new Array(4).fill(colColors[0]),
             turns: new Array(colColors.length).fill('F'), dir: 'Z', warning: null };
  }
  if (unique.length > 4) {
    warning = `${unique.length} colors — a 4-hole tablet can't display more than 4"`;
  }
  // now we know we have 2-4 unique colors
  threading[0] = colColors[0];
  let turns = ['F'];

  // pos → face color
  const face = p => threading[p];

  // Turn effects based on threading direction
  const fwd = p => (p + 1) % 4;
  const bwd = p => (p + 3) % 4;

  function step(pos, turn) {
    const next = turn === 'F' ? fwd(pos) : bwd(pos);
    const lookupPos = turn === 'F' ? pos : fwd(pos);
    const reveal = threading[lookupPos];
    return {reveal, next};
  } 

  function tryTurn(label, idx, pos) {
    const newPos    = label === 'F' ? fwd(pos) : bwd(pos);
    const lookupPos = label === 'F' ? pos      : fwd(pos);
    const prevCol = threading[lookupPos];
    if (prevCol == 0) {
      threading[lookupPos] = colColors[idx];
    }
    if (threading[lookupPos] == colColors[idx]) {
      turns.push(label);
      if (solveThreading(idx + 1, newPos)) return true;
      threading[lookupPos] = prevCol;
      turns.pop();
    }
    return false;
  }

  function solveThreading(idx, pos) {
    if (idx == colColors.length && (!repeating || pos == 0)) return true;
    return tryTurn('F', idx, pos) || tryTurn('B', idx, pos);
  }

  const solved = solveThreading(1, 1)
  if(!solved) {
    warning = `no solution found for this tablet`;
  }
  
  return { colColors: colColors, threading: threading, turns: turns, dir: 'Z', warning: warning };
}

function flipTablet(result) {
  result.dir = result.dir === 'Z' ? 'S' : 'Z';
  result.threading.reverse();
  let flip = turn => turn==='F' ? 'B' : 'F';
  for (let index = 0; index < result.turns.length; index++) {
    result.turns[index] = flip(result.turns[index])
  }
}

function optimizeResults(results) {
  const numPicks = results[0].turns.length;
  for (let index = 1; index < results.length; index++) {
    let matchCount = 0;
    for (let j = 0; j < numPicks; j++) {
      matchCount += results[index].turns[j] === results[index-1].turns[j];
    }
    if( matchCount < numPicks/2 ) {
      flipTablet(results[index]);
    }
  }
  //TODO: //  also set directions based on overall torque - all of them can't be Z or S
}

// ═══════════════════════════════════════════════════════════════════
//  GENERATE & RENDER RESULTS
// ═══════════════════════════════════════════════════════════════════

function generate() {
  const warnings  = [];
  const results   = [];
  const bgColor   = palette.length >= 2 ? 2 : 1; // empty cells = Natural (color 2)
  const repeating = document.getElementById('chk-repeating').checked;

  for (let c = 0; c < numTablets; c++) {
    const colColors = grid.map(row => row[c] === 0 ? bgColor : row[c]);
    const r         = analyzeTablet(colColors, repeating);
    results.push(r);
    if (r.warning) warnings.push(`Tablet ${c + 1}: ${r.warning}`);
  }
  optimizeResults(results);

  renderResults(results, warnings);
}

function textColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 128
    ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.8)';
}

function dot(ci, size) {
  const sz = size ?? 14;
  if (!ci || !palette[ci - 1]) return `<span style="color:var(--dim)">—</span>`;
  return `<span class="dot" style="width:${sz}px;height:${sz}px;background:${palette[ci-1].hex}" title="${palette[ci-1].name}"></span>`;
}

function holeName(pos) { return 'ABCD'[pos] ?? 'A'; }

function renderResults(results, warnings) {
  const panel = document.getElementById('results');
  panel.classList.remove('hidden');

  let h = '<div class="results-head"><h2>Threading &amp; Turning Sequence</h2></div>';

  // Warnings
  if (warnings.length) {
    h += '<div class="warning-box"><strong>⚠ Warnings</strong><ul>';
    warnings.forEach(w => { h += `<li>${w}</li>`; });
    h += '</ul></div>';
  }

  // Legend
  h += '<div class="legend">';
  palette.forEach((c, i) => {
    h += `<div class="legend-item">${dot(i + 1, 14)} Color ${i + 1}: ${c.name}</div>`;
  });
  h += `<div class="legend-item" style="margin-left:auto">
    <span style="color:var(--green);font-weight:700">F</span>&nbsp;= Forward (away from you)
    &nbsp;·&nbsp;
    <span style="color:var(--red);font-weight:700">B</span>&nbsp;= Backward (toward you)
  </div>`;
  h += '</div>';

  h += '<div class="result-cols">';

  // ── Section 1: Warp Threading Setup ────────────────────────────
  h += '<div class="result-col">';
  h += '<h3>1 — Warp Threading Setup</h3>';
  h += '<div class="tbl-wrap"><table>';

  h += '<tr><th>Hole</th>';
  for (let c = 0; c < numTablets; c++) h += `<th>T${c + 1}</th>`;
  h += '</tr>';

  ['A', 'B', 'C', 'D'].forEach((hole, hi) => {
    h += `<tr><th class="row-head">${hole}</th>`;
    for (let c = 0; c < numTablets; c++) {
      const ci = results[c].threading[hi];
      h += `<td>${dot(ci, 16)}</td>`;
    }
    h += '</tr>';
  });

  h += '<tr><th style="color:var(--dim)">Dir</th>';
  for (let c = 0; c < numTablets; c++) {
    const d = results[c].dir;
    h += `<td class="dir-${d.toLowerCase()}" title="${d}-threading">${d === 'Z' ? '⟍' : '⟋'} ${d}</td>`;
  }
  h += '</tr>';

  h += '<tr><th style="color:var(--dim)">Start↑</th>';
  for (let c = 0; c < numTablets; c++) {
    h += `<td style="color:var(--dim);font-size:0.72rem">${holeName(results[c].initialPos)}</td>`;
  }
  h += '</tr>';

  h += '</table></div>';

  // Tablet visual diagrams (up to 16)
  const show = Math.min(numTablets, 16);
  h += '<div class="tablet-diagrams">';
  for (let c = 0; c < show; c++) {
    const r = results[c];
    const cols = r.threading.map(ci => (ci && palette[ci - 1]) ? palette[ci - 1].hex : '#333');
    const txt  = cols.map(textColor);
    h += `
    <div class="tablet-card">
      <div class="tnum">T${c + 1}</div>
      <div class="tablet-holes">
        <div class="hole" style="background:${cols[0]};color:${txt[0]}">A</div>
        <div class="hole" style="background:${cols[1]};color:${txt[1]}">B</div>
        <div class="hole" style="background:${cols[3]};color:${txt[3]}">D</div>
        <div class="hole" style="background:${cols[2]};color:${txt[2]}">C</div>
      </div>
      <div class="dir-tag">${r.dir === 'Z' ? '⟍' : '⟋'} ${r.dir}</div>
    </div>`;
  }
  if (numTablets > 16) {
    h += `<div style="color:var(--dim);font-size:0.75rem;align-self:center">+${numTablets - 16} more…</div>`;
  }
  h += '</div>';
  h += '</div>'; // result-col

  // ── Section 2: Turning Sequence ─────────────────────────────────
  h += '<div class="result-col">';
  h += '<h3>2 — Turning Sequence per Pick</h3>';
  h += '<div class="tbl-wrap"><table>';

  h += '<tr><th>Pick</th>';
  for (let c = 0; c < numTablets; c++) h += `<th>T${c + 1}</th>`;
  h += '</tr>';

  // Every pick has a real turn (including pick 1 — a color only becomes visible after turning).
  // Rows run pick N at top down to pick 1 at bottom, matching how the band grows upward as you weave.
  for (let r = numPicks - 1; r >= 0; r--) {
    h += `<tr><td class="pick-num">${r + 1}</td>`;
    for (let c = 0; c < numTablets; c++) {
      const turn = results[c].turns[r] ?? '—';
      const cls  = turn === 'F' ? 'turn-F' : (turn === 'B' ? 'turn-B' : '');
      h += `<td class="${cls}">${turn}</td>`;
    }
    h += '</tr>';
  }

  h += '</table></div>';

  h += `<div class="note-box">
    <strong>Before pick 1</strong>: Thread each tablet into its holes as shown in the Setup table above.<br>
    <strong>Every pick</strong>: Turn each tablet F or B as shown, then weave.<br>
    <strong>Twist note</strong>: Alternating ⟍Z / ⟋S threading on adjacent tablets keeps the band flat.
    Long runs of only F or only B build twist — reverse direction periodically to release it.
  </div>`;

  h += '</div>'; // result-col
  h += '</div>'; // result-cols

  panel.innerHTML = h;
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ═══════════════════════════════════════════════════════════════════
//  EXAMPLE PATTERN
// ═══════════════════════════════════════════════════════════════════

function loadExample() {
  numTablets = 10; numPicks = 14;
  document.getElementById('inp-tablets').value = numTablets;
  document.getElementById('inp-picks').value   = numPicks;

  // 2-colour diamond / zigzag motif  (1 = Black, 2 = Natural)
  grid = [
    [1,1,1,1,2,2,1,1,1,1],
    [1,1,1,2,2,2,2,1,1,1],
    [1,1,2,2,1,1,2,2,1,1],
    [1,2,2,1,1,1,1,2,2,1],
    [2,2,1,1,1,1,1,1,2,2],
    [1,2,2,1,1,1,1,2,2,1],
    [1,1,2,2,1,1,2,2,1,1],
    [1,1,1,2,2,2,2,1,1,1],
    [1,1,1,1,2,2,1,1,1,1],
    [1,1,1,2,2,2,2,1,1,1],
    [1,1,2,2,1,1,2,2,1,1],
    [1,2,2,1,1,1,1,2,2,1],
    [2,2,1,1,1,1,1,1,2,2],
    [1,2,2,1,1,1,1,2,2,1],
  ];

  if (palette.length < 2) palette.push({ hex: '#f0ece0', name: 'Natural' });
  activeColor = 1;
  renderPalette();
  drawGrid();
  generate();
}

// ═══════════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════════

document.getElementById('btn-generate').addEventListener('click', generate);
document.getElementById('btn-example').addEventListener('click', loadExample);
document.getElementById('btn-clear').addEventListener('click', clearGrid);
document.getElementById('btn-resize').addEventListener('click', resizeGrid);

initGrid(numTablets, numPicks);
renderPalette();
drawGrid();
