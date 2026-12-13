// Boot, main loop, enemy pacing and screenshot staging (?shot=cover|preview|oil|dawn).

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let g = newGame(0, Number(params.get('seed') || 1700));
let enemyTimer = 0, announcedEnd = false;

function restart() { g = newGame(g.mapIndex, 1700 + g.round); announcedEnd = false; }
function nextNight() {
  g = newGame(Math.min(2, g.mapIndex + (g.phase === 'defeat' ? 0 : 1)), 1700);
  announcedEnd = false;
}
function stageShot(name) {
  if (name === 'preview') {
    // Sigrun steps into moonlight with a raider in bow range; hover shows preview.
    const archer = g.units.find(u => u.cls === 'archer');
    const raider = g.units.find(u => u.cls === 'raider');
    archer.x = 5; archer.y = 4; raider.x = 5; raider.y = 1;
    g.queue = [archer.id, ...g.queue.filter(id => id !== archer.id)];
    g.activeId = archer.id; g.cursor = { x: 5, y: 1 }; g.hover = { x: 5, y: 1 };
    log(g, 'Preview: moonlight behind Sigrun, pine cover ahead — every modifier named.');
  } else if (name === 'oil') {
    g = newGame(1, 1700);
    const archer = g.units.find(u => u.cls === 'archer');
    const brute = g.units.find(u => u.cls === 'brute');
    archer.x = 5; archer.y = 4; brute.x = 5; brute.y = 2; brute.hp = 17;
    g.queue = [archer.id, ...g.queue.filter(id => id !== archer.id)];
    g.activeId = archer.id; g.mode = 'ability'; g.cursor = { x: 5, y: 2 }; g.hover = { x: 5, y: 2 };
    log(g, 'Fire Arrow ready: whale-oil slick under the brute. Q, then click the red outline.');
  } else if (name === 'dawn') {
    g = newGame(2, 1700);
    for (const u of g.units) if (u.side === 'foe') u.hp = 0;
    g.kills = 8; g.shotsFired = 21; g.shotsHit = 17; g.round = 9; g.phase = 'campaign';
  } else {
    const wolf = g.units.find(u => u.cls === 'wolf');
    g.queue = [wolf.id, ...g.queue.filter(id => id !== wolf.id)]; // hero archer first actually:
    const archer = g.units.find(u => u.cls === 'archer');
    g.queue = [archer.id, ...g.queue.filter(id => id !== archer.id)];
    g.activeId = archer.id; g.hover = { x: 5, y: 2 }; g.cursor = { x: 3, y: 6 };
  }
}
if (params.get('shot')) stageShot(params.get('shot'));

canvas.addEventListener('mousemove', (e) => {
  const { tx, ty } = tileFromEvent(canvas, e);
  g.hover = { x: tx, y: ty };
});
canvas.addEventListener('click', (e) => {
  const { px, py, tx, ty } = tileFromEvent(canvas, e);
  if (endTurnButtonHit(px, py)) {
    const u = active(g);
    if (u && u.side === 'hero' && g.phase === 'play') endTurn(g);
    return;
  }
  clickTile(g, tx, ty);
});
window.addEventListener('keydown', (e) => {
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault();
  handleKey(g, e.key, restart, nextNight);
});
function frame(t) {
  const u = active(g);
  if (g.phase === 'play' && u && u.side === 'foe' && !params.get('shot')) {
    if (++enemyTimer > 42) { enemyTimer = 0; enemyTurn(g, u); endTurn(g); }
  } else enemyTimer = 0;
  if (g.phase !== 'play' && !announcedEnd) { announcedEnd = true; if (g.phase !== 'defeat') sfx('win'); }
  draw(ctx, g, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
