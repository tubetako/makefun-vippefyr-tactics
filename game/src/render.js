// Rendering: aurora/moon board, distinct unit silhouettes, range overlays,
// initiative queue, damage preview with reasons, log and end screens.

const px = (x) => BOARD_X + x * TILE, py = (y) => BOARD_Y + y * TILE;
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function text(c, s, x, y, size = 15, colour = '#e8f1ff', align = 'left', bold = false) {
  c.fillStyle = colour; c.font = `${bold ? '700 ' : ''}${size}px system-ui, sans-serif`;
  c.textAlign = align; c.fillText(s, x, y);
}
function wrap(c, s, x, y, width, size = 14, colour = '#c7d7f2', lh = 19) {
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + w).width > width && line) { text(c, line, x, yy, size, colour); line = ''; yy += lh; }
    line += w + ' ';
  }
  if (line) text(c, line.trim(), x, yy, size, colour);
  return yy + lh;
}
function draw(c, g, t) {
  const W = 1280, H = 720;
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#071633'); sky.addColorStop(0.55, '#0b2447'); sky.addColorStop(1, '#13294d');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  drawAurora(c, t); drawMoon(c); drawStars(c, t);
  text(c, 'VIPPEFYR', 24, 44, 34, '#ffe9b0', 'left', true);
  text(c, 'Aurora ahead, moon behind', 24, 68, 16, '#9fe8c0');
  text(c, g.map.name, BOARD_X, 40, 24, '#ffffff', 'left', true);
  text(c, `Round ${g.round}   Beacon fire ${Math.max(0, g.beaconHp)}/${g.beaconMax}   Foes left ${g.units.filter(u => u.side === 'foe' && u.hp > 0).length}`,
    BOARD_X, 68, 17, '#ffd166');
  drawBoard(c, g, t);
  drawPanel(c, g);
  drawFloats(c, g);
  if (g.phase !== 'play') drawEnd(c, g);
}
function drawAurora(c, t) {
  for (let band = 0; band < 3; band++) {
    c.beginPath();
    for (let x = 0; x <= 1280; x += 32) {
      const y = 18 + band * 22 + Math.sin(x / 180 + t / 900 + band) * 14;
      x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.strokeStyle = ['rgba(80,255,170,0.35)', 'rgba(80,220,255,0.25)', 'rgba(190,120,255,0.20)'][band];
    c.lineWidth = 16 - band * 4; c.stroke();
  }
  text(c, 'AURORA AHEAD ↑ lit rows', BOARD_X + 8, 92, 13, '#8affc1');
}
function drawMoon(c) {
  c.fillStyle = '#f4ecd2'; c.beginPath(); c.arc(1218, 650, 34, 0, 7); c.fill();
  c.fillStyle = '#13294d'; c.beginPath(); c.arc(1202, 638, 30, 0, 7); c.fill();
  text(c, 'MOON BEHIND ↓ lit rows', 1064, 712, 13, '#f4ecd2', 'right');
}
function drawStars(c, t) {
  c.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % 1280, y = (i * 97) % 300;
    if ((i + Math.floor(t / 500)) % 5) c.fillRect(x, y, 2, 2);
  }
}
function drawBoard(c, g, t) {
  const u = active(g);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const tile = tileAt(g, x, y), lit = isLit(g, x, y);
    c.fillStyle = tile === 'w' ? '#14486e' : tile === 'b' ? '#7a5a38' : tile === 'o' ? '#4d3a12'
      : tile === 'p' ? '#173d2c' : tile === 'r' ? '#3d4a63' : (x + y) % 2 ? '#dfe9f5' : '#cddcf0';
    c.fillRect(px(x), py(y), TILE, TILE);
    if (!lit) { c.fillStyle = 'rgba(4,10,30,0.45)'; c.fillRect(px(x), py(y), TILE, TILE); }
    if (y <= 1) { c.fillStyle = 'rgba(80,255,170,0.13)'; c.fillRect(px(x), py(y), TILE, TILE); }
    if (y >= ROWS - 2) { c.fillStyle = 'rgba(244,236,210,0.14)'; c.fillRect(px(x), py(y), TILE, TILE); }
    c.strokeStyle = 'rgba(20,40,80,0.35)'; c.strokeRect(px(x) + 0.5, py(y) + 0.5, TILE - 1, TILE - 1);
    drawTerrain(c, tile, px(x), py(y), t);
  }
  drawBeacon(c, g, t);
  if (u && u.side === 'hero' && g.phase === 'play') drawOverlays(c, g, u);
  for (const unit of g.units) if (unit.hp > 0) drawUnit(c, g, unit, t);
  // cursor
  c.strokeStyle = '#ffe45e'; c.lineWidth = 3;
  c.strokeRect(px(g.cursor.x) + 3, py(g.cursor.y) + 3, TILE - 6, TILE - 6); c.lineWidth = 1;
}
function drawTerrain(c, tile, x, y, t) {
  const cx = x + TILE / 2, cy = y + TILE / 2;
  if (tile === 'p') {
    c.fillStyle = '#0f5c38';
    for (const [dx, s] of [[-14, 26], [12, 32], [0, 40]]) {
      c.beginPath(); c.moveTo(cx + dx, cy - s); c.lineTo(cx + dx - 15, cy + 22); c.lineTo(cx + dx + 15, cy + 22); c.fill();
    }
    c.fillStyle = '#eaf6ff'; c.fillRect(cx - 4, cy - 42, 8, 6);
  } else if (tile === 'r') {
    c.fillStyle = '#8fa3c4'; c.beginPath();
    c.moveTo(x + 8, y + 58); c.lineTo(x + 26, y + 18); c.lineTo(x + 48, y + 28); c.lineTo(x + 64, y + 58); c.fill();
    c.fillStyle = '#eaf6ff'; c.beginPath(); c.moveTo(x + 26, y + 18); c.lineTo(x + 36, y + 30); c.lineTo(x + 20, y + 32); c.fill();
  } else if (tile === 'w') {
    c.strokeStyle = 'rgba(160,220,255,0.7)'; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      const yy = y + 18 + i * 18 + Math.sin(t / 400 + i) * 2;
      c.moveTo(x + 8, yy); c.quadraticCurveTo(cx, yy - 7, x + TILE - 8, yy); c.stroke();
    }
    c.lineWidth = 1;
  } else if (tile === 'b') {
    c.fillStyle = '#9a7448';
    for (let i = 0; i < 4; i++) c.fillRect(x + 4, y + 8 + i * 16, TILE - 8, 10);
  } else if (tile === 'o') {
    c.fillStyle = 'rgba(255,190,60,0.55)';
    c.beginPath(); c.ellipse(cx, cy, 27, 17, 0.4, 0, 7); c.fill();
    text(c, 'OIL', cx, cy + 5, 13, '#3a2703', 'center', true);
  }
}
function drawBeacon(c, g, t) {
  const x = px(g.beacon.x), y = py(g.beacon.y), cx = x + TILE / 2;
  c.strokeStyle = '#5a3d22'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(cx - 20, y + 66); c.lineTo(cx + 14, y + 10); c.stroke(); c.lineWidth = 1;
  const flick = Math.sin(t / 90) * 4;
  c.fillStyle = '#ff7b2e'; c.beginPath(); c.ellipse(cx + 16, y + 8 + flick / 3, 15, 20 + flick, 0, 0, 7); c.fill();
  c.fillStyle = '#ffd166'; c.beginPath(); c.ellipse(cx + 16, y + 12, 8, 12 + flick / 2, 0, 0, 7); c.fill();
  text(c, 'VIPPEFYR', cx, y + 70, 11, '#5a3d22', 'center', true);
}
function drawOverlays(c, g, u) {
  if (!u.moved && u.rooted === 0 && g.mode === 'move') {
    for (const key of moveRange(g, u).keys()) {
      const [x, y] = key.split(',').map(Number);
      c.fillStyle = 'rgba(70,170,255,0.38)'; c.fillRect(px(x) + 4, py(y) + 4, TILE - 8, TILE - 8);
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(px(x) + TILE / 2, py(y) + TILE / 2, 4, 0, 7); c.fill();
    }
  }
  const targets = g.mode === 'ability' ? abilityTargets(g, u) : targetsInRange(g, u);
  for (const v of targets) {
    c.strokeStyle = '#ff4757'; c.lineWidth = 4;
    c.strokeRect(px(v.x) + 5, py(v.y) + 5, TILE - 10, TILE - 10); c.lineWidth = 1;
    text(c, '⚔', px(v.x) + TILE - 12, py(v.y) + 20, 18, '#ff4757', 'center', true);
  }
  // attack-range ring preview around active hero
  c.strokeStyle = 'rgba(255,209,102,0.8)'; c.setLineDash([6, 5]); c.lineWidth = 2;
  c.strokeRect(px(u.x - u.range) + 2, py(u.y - u.range) + 2, TILE * (u.range * 2 + 1) - 4, TILE * (u.range * 2 + 1) - 4);
  c.setLineDash([]); c.lineWidth = 1;
}
const HERO_COLOURS = { keeper: '#ffb703', archer: '#2ec4b6', shield: '#4361ee', fisher: '#06d6a0', skald: '#b5179e' };
function drawUnit(c, g, u, t) {
  const x = px(u.x), y = py(u.y), cx = x + TILE / 2, hidden = isHidden(g, u);
  const isActive = u.id === g.activeId;
  if (isActive) {
    c.strokeStyle = '#ffe45e'; c.lineWidth = 4;
    c.beginPath(); c.arc(cx, y + 38, 30 + Math.sin(t / 200) * 2, 0, 7); c.stroke(); c.lineWidth = 1;
  }
  c.globalAlpha = hidden ? 0.45 : 1;
  const body = u.side === 'hero' ? HERO_COLOURS[u.cls] : '#5b2333';
  if (u.flash > 0) { c.fillStyle = 'rgba(255,80,80,0.6)'; c.fillRect(x + 4, y + 4, TILE - 8, TILE - 8); u.flash--; }
  // distinct silhouettes per class
  c.fillStyle = body; c.strokeStyle = '#0a1630'; c.lineWidth = 2;
  c.beginPath();
  if (u.cls === 'shield' || u.cls === 'brute') c.rect(cx - 20, y + 22, 40, 42);
  else if (u.cls === 'archer' || u.cls === 'crossbow') { c.moveTo(cx, y + 12); c.lineTo(cx + 20, y + 64); c.lineTo(cx - 20, y + 64); }
  else if (u.cls === 'wolf') c.ellipse(cx, y + 48, 26, 15, 0, 0, 7);
  else c.arc(cx, y + 42, 21, 0, 7);
  c.fill(); c.stroke(); c.lineWidth = 1;
  c.fillStyle = '#f2c9a0'; c.beginPath(); c.arc(cx, y + 24, 11, 0, 7); c.fill();
  text(c, u.glyph, cx, y + 58, 20, '#ffffff', 'center', true);
  if (u.cls === 'keeper') { c.fillStyle = '#ffe45e'; c.beginPath(); c.arc(cx + 22, y + 34, 7, 0, 7); c.fill(); }
  if (u.cls === 'archer') { c.strokeStyle = '#5a3d22'; c.lineWidth = 3; c.beginPath(); c.arc(cx + 18, y + 38, 16, -1.2, 1.2); c.stroke(); c.lineWidth = 1; }
  c.globalAlpha = 1;
  // hp bar + status
  c.fillStyle = '#0a1630'; c.fillRect(x + 7, y + TILE - 11, TILE - 14, 7);
  c.fillStyle = u.side === 'hero' ? '#51e07a' : '#ff5d6c';
  c.fillRect(x + 8, y + TILE - 10, (TILE - 16) * Math.max(0, u.hp / u.maxHp), 5);
  const status = [u.rooted > 0 ? 'NET' : '', u.song > 0 ? '♪+2' : '', hidden ? 'HIDDEN' : ''].filter(Boolean).join(' ');
  if (status) text(c, status, cx, y + 13, 11, '#ffe45e', 'center', true);
}
function drawPanel(c, g) {
  const u = active(g);
  c.fillStyle = 'rgba(6,18,42,0.88)'; rr(c, 16, 84, 236, 620, 14); c.fill();
  c.strokeStyle = 'rgba(140,190,255,0.5)'; c.stroke();
  let y = 112;
  text(c, 'TURN ORDER', 32, y, 15, '#8affc1', 'left', true); y += 8;
  for (const id of g.queue.slice(0, 8)) {
    const v = g.units.find(w => w.id === id); if (!v) continue;
    y += 21;
    if (v.id === g.activeId) { c.fillStyle = 'rgba(255,228,94,0.25)'; rr(c, 26, y - 16, 216, 20, 6); c.fill(); }
    text(c, `${v.side === 'hero' ? '●' : '○'} ${v.name}`, 32, y, 14, v.side === 'hero' ? '#b8ffd0' : '#ffb3ba');
    text(c, `${v.hp}hp`, 240, y, 13, '#c7d7f2', 'right');
  }
  y += 30;
  if (u) {
    const cls = CLASSES[u.cls];
    text(c, u.side === 'hero' ? 'YOUR MOVE' : 'ENEMY TURN', 32, y, 13, '#ffd166', 'left', true); y += 24;
    text(c, `${u.name}`, 32, y, 20, '#ffffff', 'left', true); y += 21;
    text(c, `${cls.name} · HP ${u.hp}/${u.maxHp}`, 32, y, 14, '#c7d7f2'); y += 19;
    text(c, `Move ${u.move} · Range ${u.minRange > 1 ? u.minRange + '-' : ''}${u.range} · Dmg ${u.dmg}`, 32, y, 14, '#c7d7f2'); y += 8;
    y = wrap(c, cls.blurb, 32, y + 14, 204, 13, '#9db4d0', 17);
    if (u.side === 'hero') {
      y += 6;
      text(c, `Q: ${cls.ability}${u.cooldown ? ` (cd ${u.cooldown})` : ''}`, 32, y, 14, u.cooldown ? '#7d8aa5' : '#8affc1', 'left', true); y += 20;
      text(c, 'Click blue tile: move', 32, y, 13, '#c7d7f2'); y += 18;
      text(c, 'Click red foe: attack', 32, y, 13, '#c7d7f2'); y += 18;
      text(c, 'E / End Turn button: done', 32, y, 13, '#c7d7f2'); y += 18;
    }
  }
  // hover preview
  const hov = g.hover && g.units.find(v => v.hp > 0 && v.x === g.hover.x && v.y === g.hover.y);
  if (u && u.side === 'hero' && hov && hov.side === 'foe' && targetsInRange(g, u).includes(hov)) {
    const p = preview(g, u, hov);
    y += 10; c.fillStyle = 'rgba(255,71,87,0.18)'; rr(c, 26, y - 16, 216, 74, 8); c.fill();
    text(c, `⚔ ${p.hit}% to hit · ${p.dmg} dmg`, 32, y + 4, 16, '#ffd166', 'left', true);
    wrap(c, p.reasons.join('; ') || 'clear shot, no modifiers', 32, y + 24, 204, 12, '#ffb3ba', 15);
    y += 66;
  }
  y = Math.max(y + 8, 500);
  if (y < 560) {
    text(c, 'LOG', 32, y, 13, '#8affc1', 'left', true); y += 6;
    for (const line of g.log.slice(0, 2)) { y = wrap(c, '· ' + line, 32, y + 15, 204, 12, '#aebfe0', 15); if (y > 640) break; }
  }
  // End turn button (click target read by input.js)
  c.fillStyle = '#ffb703'; rr(c, 32, 652, 204, 40, 10); c.fill();
  text(c, 'END TURN  (E)', 134, 678, 17, '#241a02', 'center', true);
}
function drawFloats(c, g) {
  for (const f of g.floats) {
    f.t++;
    text(c, f.text, px(f.x) + TILE / 2, py(f.y) + 16 - f.t * 0.7, 19, f.colour, 'center', true);
  }
  g.floats = g.floats.filter(f => f.t < 55);
}
function drawEnd(c, g) {
  c.fillStyle = 'rgba(4,10,28,0.78)'; c.fillRect(0, 0, 1280, 720);
  const title = g.phase === 'defeat' ? 'THE FIRE GOES OUT' : g.phase === 'campaign' ? 'DAWN — THE FLEET IS SAFE' : 'NIGHT HELD!';
  text(c, title, 640, 300, 52, g.phase === 'defeat' ? '#ff5d6c' : '#ffe9b0', 'center', true);
  const acc = g.shotsFired ? Math.round(100 * g.shotsHit / g.shotsFired) : 100;
  text(c, `Rounds ${g.round} · Foes felled ${g.kills} · Shots ${g.shotsHit}/${g.shotsFired} (${acc}%) · Beacon ${Math.max(0, g.beaconHp)}/${g.beaconMax}`,
    640, 348, 20, '#e8f1ff', 'center');
  text(c, g.phase === 'victory' ? 'Press Enter for the next night' : 'Press R to play again · Enter for next night',
    640, 392, 18, '#8affc1', 'center');
  text(c, 'Aurora ahead, moon behind — the vippefyr still burns.', 640, 432, 17, '#9db4d0', 'center');
}
