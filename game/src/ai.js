// Enemy AI: hunt heroes, brutes hunt the beacon, use cover and darkness.

function enemyTurn(g, u) {
  if (u.hp <= 0 || g.phase !== 'play') return;
  const heroes = g.units.filter(v => v.side === 'hero' && v.hp > 0);
  const wantsBeacon = u.cls === 'brute' || (g.beaconHp <= 10 && dist(u, g.beacon) <= 4);
  const goal = wantsBeacon ? g.beacon
    : heroes.sort((a, b) => dist(u, a) - dist(u, b) || a.hp - b.hp)[0];
  if (!goal) return;
  let targets = targetsInRange(g, u);
  const nearBeacon = dist(u, g.beacon) <= 1;
  if (!targets.length && !(wantsBeacon && nearBeacon) && u.rooted === 0) {
    const range = moveRange(g, u);
    let best = null, bestScore = 1e9;
    for (const key of range.keys()) {
      const [x, y] = key.split(',').map(Number);
      const d = Math.abs(x - goal.x) + Math.abs(y - goal.y);
      const cover = TERRAIN[tileAt(g, x, y)]?.cover || 0;
      const darkBonus = u.cls === 'raider' && !isLit(g, x, y) ? -2 : 0;
      const score = d * 10 - cover / 10 + darkBonus;
      if (score < bestScore) { bestScore = score; best = { x, y }; }
    }
    if (best) { u.x = best.x; u.y = best.y; u.moved = true; }
    targets = targetsInRange(g, u);
  }
  if (wantsBeacon && dist(u, g.beacon) <= 1) { attackBeacon(g, u); return; }
  if (targets.length) {
    targets.sort((a, b) => a.hp - b.hp);
    attack(g, u, targets[0]);
  } else {
    log(g, `${u.name} prowls closer through the ${isLit(g, u.x, u.y) ? 'light' : 'dark'}.`);
    u.acted = true;
  }
}
