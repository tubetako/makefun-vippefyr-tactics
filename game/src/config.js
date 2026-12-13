// Vippefyr tactics data: maps, classes and terrain.
// Kvitsøy, Norway, 1700: a vippefyr is a tilting mast with a coal fire pan.
// Aurora ahead (north), moon behind (south) — two lights, opposite ways.
const COLS = 11, ROWS = 8, TILE = 72;
const BOARD_X = 268, BOARD_Y = 96;
const TERRAIN = {
  '.': { name: 'Snowfield', move: 1, cover: 0 },
  'p': { name: 'Pine cover', move: 2, cover: 20 },
  'r': { name: 'Granite', move: 2, cover: 15 },
  'w': { name: 'Fjord water', move: 99, cover: 0 },
  'b': { name: 'Plank bridge', move: 1, cover: 0 },
  'o': { name: 'Whale-oil slick', move: 1, cover: 0 },
  'B': { name: 'Vippefyr beacon', move: 99, cover: 0 },
};
const CLASSES = {
  keeper: { name: 'Lantern Keeper', glyph: 'K', hp: 22, move: 4, range: 1, dmg: 5, speed: 7,
    ability: 'Raise Lantern', blurb: 'Her lantern lights 2 tiles: lit shots hit +10, fog raiders lose hiding.' },
  archer: { name: 'Fjord Archer', glyph: 'A', hp: 16, move: 4, range: 3, minRange: 2, dmg: 7, speed: 9,
    ability: 'Fire Arrow', blurb: 'Range 2-3. Fire arrow ignites whale-oil: 6 damage to all on/near it.' },
  shield: { name: 'Shieldwife', glyph: 'S', hp: 30, move: 3, range: 1, dmg: 8, speed: 5,
    ability: 'Shield Shove', blurb: 'Shoves a foe 1 tile; into water or fire it hurts badly.' },
  fisher: { name: 'Net Fisher', glyph: 'N', hp: 19, move: 5, range: 2, dmg: 4, speed: 8,
    ability: 'Cast Net', blurb: 'Roots a foe for a round. Netted foes take +3 from arrows.' },
  skald: { name: 'War Skald', glyph: '♪', hp: 17, move: 4, range: 2, dmg: 5, speed: 6,
    ability: 'War Song', blurb: 'Allies who can hear (+2 damage) until next round.' },
  raider: { name: 'Fog Raider', glyph: 'r', hp: 15, move: 5, range: 1, dmg: 6, speed: 8,
    ability: 'Fog Hide', blurb: 'Hidden in darkness: cannot be targeted until lit.' },
  crossbow: { name: 'Smuggler Crossbow', glyph: 'x', hp: 14, move: 3, range: 3, minRange: 2, dmg: 6, speed: 6,
    ability: '—', blurb: 'Shoots over the fjord from the rocks.' },
  brute: { name: 'Oar Brute', glyph: 'B', hp: 28, move: 3, range: 1, dmg: 10, speed: 4,
    ability: '—', blurb: 'Slow, huge, heads for the beacon fire.' },
  wolf: { name: 'Shore Wolf', glyph: 'w', hp: 12, move: 6, range: 1, dmg: 5, speed: 10,
    ability: '—', blurb: 'Fast. Bites ankles, then runs.' },
};
const MAPS = [
  { name: 'Night 1 — Aurora Ahead, Moon Behind',
    story: 'Kvitsøy, 1700. Ingrid keeps the tilting coal fire. Aurora ahead, moon behind — and sails in the fog.',
    rows: [
      '....p....p.',
      '..p....r...',
      '.wwwbwww...',
      '....b..o.p.',
      '.p..b....r.',
      '....b..p...',
      '..r....o...',
      '....p.B....',
    ],
    heroes: [['keeper',5,6],['archer',3,6],['shield',5,5],['fisher',7,6],['skald',4,7]],
    foes: [['raider',2,1],['raider',8,1],['crossbow',9,3],['wolf',1,3],['brute',6,0],['raider',5,2]],
  },
  { name: 'Night 2 — Oil on the Ice',
    story: 'The smugglers spilled whale-oil on the ice. One fire arrow could light the whole shore.',
    rows: [
      '..p....p...',
      '....oo...r.',
      '.r..oo..p..',
      'wwwbwww....',
      '...b...oo..',
      '.p.b.p.....',
      '...b....r..',
      '..p..B..p..',
    ],
    heroes: [['keeper',5,6],['archer',2,6],['shield',4,5],['fisher',7,6],['skald',6,7]],
    foes: [['crossbow',1,1],['raider',9,1],['brute',5,1],['wolf',8,3],['raider',3,2],['crossbow',10,4],['wolf',0,4]],
  },
  { name: 'Night 3 — The Longest Night',
    story: 'Midwinter. The fire must burn till dawn or the herring fleet finds the rocks.',
    rows: [
      '.p..r....p.',
      '....p..r...',
      '..wwbww....',
      '.o..b...o..',
      '....b.p....',
      '.r..b....p.',
      '....b..r...',
      '..p.B...p..',
    ],
    heroes: [['keeper',4,6],['archer',6,6],['shield',4,5],['fisher',2,6],['skald',5,7]],
    foes: [['brute',5,0],['raider',1,1],['raider',9,1],['crossbow',10,2],['wolf',0,3],['wolf',10,5],['brute',7,1],['raider',5,3]],
  },
];
const beaconOf = (map) => {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
    if (map.rows[y][x] === 'B') return { x, y };
  return { x: 5, y: 7 };
};
