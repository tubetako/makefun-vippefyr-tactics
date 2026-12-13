// Combat: hit preview with reasons, attacks, abilities, oil fire.

function preview(g, atk, def) {
  const reasons = [];
  let hit = 85;
  const cover = TERRAIN[tileAt(g, def.x, def.y)]?.cover || 0;
  if (cover) { hit -= cover; reasons.push(`${TERRAIN[tileAt(g, def.x, def.y)].name} −${cover}`); }
  if (isLit(g, atk.x, atk.y)) { hit += 10; reasons.push('attacker in light +10'); }
  if (!isLit(g, def.x, def.y)) { hit -= 15; reasons.push('target in darkness −15'); }
  if (def.rooted > 0) { hit += 15; reasons.push('netted target +15'); }
  let dmg = atk.dmg + (atk.song > 0 ? 2 : 0);
  if (atk.cls === 'archer' && def.rooted > 0) { dmg += 3; reasons.push('arrow vs net +3 dmg'); }
  if (atk.song > 0) reasons.push('war song +2 dmg');
  return { hit: Math.max(5, Math.min(100, hit)), dmg, reasons };
}
function float(g, x, y, text, colour) { g.floats.push({ x, y, text, colour, t: 0 }); }
function hurt(g, u, amount, why) {
  u.hp -= amount; u.flash = 8;
  float(g, u.x, u.y, `-${amount}`, '#ffd166');
  if (u.hp <= 0) {
    log(g, `${u.name} falls${why ? ' (' + why + ')' : ''}.`);
    if (u.side === 'foe') g.kills++;
    g.queue = g.queue.filter(id => id !== u.id || id === g.activeId);
  }
  checkEnd(g);
}
function attack(g, atk, def) {
  const p = preview(g, atk, def);
  g.shotsFired++;
  const roll = Math.floor(rng(g) * 100) + 1;
  if (roll <= p.hit) {
    g.shotsHit++;
    log(g, `${atk.name} hits ${def.name} for ${p.dmg} (rolled ${roll} ≤ ${p.hit}%).`);
    sfx('hit'); hurt(g, def, p.dmg);
  } else {
    const why = p.reasons.length ? p.reasons.join(', ') : 'plain bad luck';
    log(g, `${atk.name} misses ${def.name} (rolled ${roll} > ${p.hit}%: ${why}).`);
    float(g, def.x, def.y, 'MISS', '#9db4d0'); sfx('miss');
  }
  atk.acted = true;
}
function attackBeacon(g, atk) {
  const dmg = atk.dmg;
  g.beaconHp -= dmg;
  log(g, `${atk.name} kicks coals from the vippefyr! Beacon ${Math.max(0, g.beaconHp)}/${g.beaconMax}.`);
  float(g, g.beacon.x, g.beacon.y, `-${dmg} fire`, '#ff9f5a'); sfx('hit');
  atk.acted = true; checkEnd(g);
}
// Abilities return true when used. Target may be null for self/area songs.
function useAbility(g, u, target) {
  if (u.cooldown > 0 || u.acted) return false;
  if (u.cls === 'keeper') {
    g.lanternBoost = 1;
    for (const a of g.units.filter(v => v.side === 'hero' && v.hp > 0 && dist(u, v) <= 2)) {
      a.hp = Math.min(a.maxHp, a.hp + 4); float(g, a.x, a.y, '+4', '#8affc1');
    }
    log(g, 'Ingrid raises the lantern: light widens, nearby allies mend +4. Fog raiders stand revealed.');
    sfx('song');
  } else if (u.cls === 'skald') {
    for (const a of g.units.filter(v => v.side === 'hero' && v.hp > 0 && dist(u, v) <= 3)) a.song = 2;
    log(g, 'Torvald sings the old rowing song: allies in earshot +2 damage.');
    sfx('song');
  } else if (u.cls === 'fisher' && target) {
    target.rooted = 2; log(g, `Einar's net tangles ${target.name}: rooted, easier to hit.`);
    float(g, target.x, target.y, 'NETTED', '#8affc1'); sfx('net');
  } else if (u.cls === 'shield' && target) {
    const dx = Math.sign(target.x - u.x), dy = Math.sign(target.y - u.y);
    const nx = target.x + dx, ny = target.y + dy;
    const t = tileAt(g, nx, ny);
    if (t === 'w') { log(g, `Ragnhild shoves ${target.name} into the fjord!`); hurt(g, target, 9, 'icy fjord'); }
    else if (!unitAt(g, nx, ny) && TERRAIN[t].move < 90) { target.x = nx; target.y = ny; hurt(g, target, 3, 'shoved'); log(g, `Ragnhild shoves ${target.name} back.`); }
    else hurt(g, target, 5, 'slammed');
    sfx('hit');
  } else if (u.cls === 'archer' && target) {
    // Fire arrow: ignites oil under/near target, else a burning shot.
    const oil = [];
    for (let y = target.y - 1; y <= target.y + 1; y++)
      for (let x = target.x - 1; x <= target.x + 1; x++)
        if (tileAt(g, x, y) === 'o') oil.push([x, y]);
    if (oil.length) {
      log(g, `Sigrun's fire arrow ignites the whale-oil! Flames leap tile to tile.`);
      for (const v of g.units.filter(v => v.hp > 0 && oil.some(([x, y]) => Math.abs(v.x - x) + Math.abs(v.y - y) <= 1)))
        hurt(g, v, 6, 'burning oil');
      sfx('fire');
    } else { log(g, 'Sigrun looses a fire arrow.'); hurt(g, target, u.dmg + 2, 'fire arrow'); sfx('fire'); }
  } else return false;
  u.acted = true; u.cooldown = 3;
  return true;
}
const abilityNeedsTarget = (u) => ['fisher', 'shield', 'archer'].includes(u.cls);
function abilityTargets(g, u) {
  const range = u.cls === 'shield' ? 1 : u.cls === 'fisher' ? 2 : 3;
  const min = u.cls === 'archer' ? 2 : 1;
  return g.units.filter(v => v.hp > 0 && v.side !== u.side && !isHidden(g, v)
    && dist(u, v) >= min && dist(u, v) <= range);
}
