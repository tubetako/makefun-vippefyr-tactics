// Game state: units, initiative queue, light, movement ranges.

let nextId = 1;
function makeUnit(cls, side, x, y, name) {
  const c = CLASSES[cls];
  return { id: nextId++, cls, side, x, y, name, hp: c.hp, maxHp: c.hp,
    move: c.move, range: c.range, minRange: c.minRange || 1, dmg: c.dmg, speed: c.speed,
    glyph: c.glyph, moved: false, acted: false, rooted: 0, song: 0, cooldown: 0, flash: 0 };
}
const HERO_NAMES = { keeper: 'Ingrid', archer: 'Sigrun', shield: 'Ragnhild', fisher: 'Einar', skald: 'Torvald' };

function newGame(mapIndex = 0, seed = 1700) {
  const map = MAPS[mapIndex];
  const units = [];
  for (const [cls, x, y] of map.heroes) units.push(makeUnit(cls, 'hero', x, y, HERO_NAMES[cls]));
  let n = 0;
  for (const [cls, x, y] of map.foes) units.push(makeUnit(cls, 'foe', x, y, CLASSES[cls].name + ' ' + (++n)));
  const beacon = beaconOf(map);
  const g = { mapIndex, map, units, beacon, beaconHp: 24, beaconMax: 24,
    round: 1, queue: [], activeId: null, phase: 'play', log: [], floats: [],
    cursor: { x: 5, y: 5 }, hover: null, mode: 'move', rngState: seed >>> 0,
    lanternBoost: 0, kills: 0, shotsFired: 0, shotsHit: 0 };
  startRound(g);
  log(g, map.story);
  log(g, 'Aurora lights the north rows, moonlight the south. Darkness hides fog raiders.');
  return g;
}
function rng(g) { // deterministic mulberry32
  g.rngState = (g.rngState + 0x6D2B79F5) >>> 0;
  let t = g.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const tileAt = (g, x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS) ? 'w' : g.map.rows[y][x];
const unitAt = (g, x, y) => g.units.find(u => u.hp > 0 && u.x === x && u.y === y);
const active = (g) => g.units.find(u => u.id === g.activeId);
function log(g, text) { g.log.unshift(text); g.log = g.log.slice(0, 7); }

function startRound(g) {
  for (const u of g.units) { u.moved = false; u.acted = false; if (u.cooldown > 0) u.cooldown--; }
  g.queue = g.units.filter(u => u.hp > 0)
    .sort((a, b) => b.speed - a.speed || a.id - b.id).map(u => u.id);
  advance(g);
}
function advance(g) {
  while (g.queue.length && !g.units.find(u => u.id === g.queue[0] && u.hp > 0)) g.queue.shift();
  g.activeId = g.queue[0] ?? null;
  const u = active(g);
  if (u) { g.cursor = { x: u.x, y: u.y }; g.mode = 'move'; }
  checkEnd(g);
}
function endTurn(g) {
  const u = active(g);
  if (u) { if (u.rooted > 0) u.rooted--; if (u.song > 0) u.song--; }
  g.queue.shift();
  if (!g.queue.length) { g.round++; log(g, `— Round ${g.round}: the coal fire crackles —`); startRound(g); }
  else advance(g);
}
function checkEnd(g) {
  if (g.phase !== 'play') return;
  if (!g.units.some(u => u.side === 'foe' && u.hp > 0)) g.phase = g.mapIndex >= MAPS.length - 1 ? 'campaign' : 'victory';
  else if (!g.units.some(u => u.side === 'hero' && u.hp > 0) || g.beaconHp <= 0) g.phase = 'defeat';
}
// Light: aurora rows 0-1, moon rows 6-7, beacon radius 2, keeper lantern radius 2 (+boost).
function isLit(g, x, y) {
  if (y <= 1 || y >= ROWS - 2) return true;
  if (Math.abs(x - g.beacon.x) + Math.abs(y - g.beacon.y) <= 2) return true;
  const k = g.units.find(u => u.cls === 'keeper' && u.hp > 0);
  if (k && Math.abs(x - k.x) + Math.abs(y - k.y) <= 2 + g.lanternBoost) return true;
  return false;
}
const isHidden = (g, u) => u.cls === 'raider' && u.hp > 0 && !isLit(g, u.x, u.y);
// Dijkstra movement range honouring terrain cost and bodies.
function moveRange(g, u) {
  const best = new Map([[u.x + ',' + u.y, 0]]);
  const open = [[u.x, u.y, 0]];
  while (open.length) {
    open.sort((a, b) => a[2] - b[2]);
    const [x, y, cost] = open.shift();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const t = TERRAIN[tileAt(g, nx, ny)];
      if (!t || t.move > 90) continue;
      const occ = unitAt(g, nx, ny);
      if (occ && occ.side !== u.side) continue;
      const nc = cost + t.move;
      if (nc > u.move) continue;
      const key = nx + ',' + ny;
      if (best.has(key) && best.get(key) <= nc) continue;
      best.set(key, nc); open.push([nx, ny, nc]);
    }
  }
  best.delete(u.x + ',' + u.y);
  for (const key of [...best.keys()]) {
    const [x, y] = key.split(',').map(Number);
    if (unitAt(g, x, y)) best.delete(key);
  }
  return best;
}
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
function targetsInRange(g, u) {
  return g.units.filter(v => v.hp > 0 && v.side !== u.side && !isHidden(g, v)
    && dist(u, v) >= u.minRange && dist(u, v) <= u.range);
}
