// Input: mouse clicks and keyboard drive move / attack / ability / end turn.

function tileFromEvent(canvas, e) {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (canvas.width / r.width);
  const y = (e.clientY - r.top) * (canvas.height / r.height);
  return { px: x, py: y, tx: Math.floor((x - BOARD_X) / TILE), ty: Math.floor((y - BOARD_Y) / TILE) };
}
function clickTile(g, tx, ty) {
  const u = active(g);
  if (!u || u.side !== 'hero' || g.phase !== 'play') return;
  g.cursor = { x: tx, y: ty };
  const target = unitAt(g, tx, ty);
  if (g.mode === 'ability' && target && abilityTargets(g, u).includes(target)) {
    if (useAbility(g, u, target)) { g.mode = 'move'; maybeAutoEnd(g, u); }
    return;
  }
  if (target && targetsInRange(g, u).includes(target) && !u.acted) {
    attack(g, u, target); maybeAutoEnd(g, u); return;
  }
  if (!u.moved && u.rooted === 0 && moveRange(g, u).has(tx + ',' + ty)) {
    u.x = tx; u.y = ty; u.moved = true; sfx('move');
    if (!targetsInRange(g, u).length && u.acted) endTurn(g);
    return;
  }
  if (target && target.side === 'foe') log(g, `${target.name}: out of range or hidden in darkness. Light it first.`);
}
function maybeAutoEnd(g, u) { if (u.acted && (u.moved || u.rooted > 0)) endTurn(g); }
function pressAbility(g) {
  const u = active(g);
  if (!u || u.side !== 'hero' || g.phase !== 'play' || u.acted || u.cooldown > 0) return;
  if (abilityNeedsTarget(u)) { g.mode = g.mode === 'ability' ? 'move' : 'ability'; log(g, `Choose a target for ${u.name}'s ability (red outline).`); }
  else if (useAbility(g, u, null)) maybeAutoEnd(g, u);
}
function handleKey(g, key, restart, nextNight) {
  const k = key.toLowerCase();
  if (k === 'm') { log(g, toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (g.phase !== 'play') {
    if (k === 'r') restart();
    if (k === 'enter') nextNight();
    return;
  }
  const u = active(g);
  const moveCursor = (dx, dy) => {
    g.cursor.x = Math.max(0, Math.min(COLS - 1, g.cursor.x + dx));
    g.cursor.y = Math.max(0, Math.min(ROWS - 1, g.cursor.y + dy));
    g.hover = { ...g.cursor };
  };
  if (k === 'arrowleft' || k === 'a') moveCursor(-1, 0);
  else if (k === 'arrowright' || k === 'd') moveCursor(1, 0);
  else if (k === 'arrowup' || k === 'w') moveCursor(0, -1);
  else if (k === 'arrowdown' || k === 's') moveCursor(0, 1);
  else if (k === 'enter' || k === ' ') clickTile(g, g.cursor.x, g.cursor.y);
  else if (k === 'q') pressAbility(g);
  else if (k === 'e' && u && u.side === 'hero') endTurn(g);
  else if (k === 'r') restart();
}
const endTurnButtonHit = (px, py) => px >= 32 && px <= 236 && py >= 652 && py <= 692;
