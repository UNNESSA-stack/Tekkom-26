// level.js
const TILE = 32;
const LEVEL_MAP = [
  [
    '..............................................',
    '..............................................',
    '..............................................',
    '..................=====.........C.C.C.........',
    '...........C.C...........................F....',
    '.........=====...........E.............###....',
    '...P..C...........^^......###.C........###....',
    '#################################....#########',
  ],
  [
    '..............................................',
    '...........................C.C.C..............',
    '......................E.........F.............',
    '.............=====...........######...........',
    '....P.C..H..............^^....######...........',
    '#########...........##########################',
    '#########...........##########################',
    '#########...........##########################',
  ],
  [
    '..............................................',
    '...................C.C.C.C.........F..........',
    '.........E.E.......=====.........###..........',
    '..P.S.........^^...........E......###..........',
    '#######.......####.........###....###..........',
    '#######.......####.........###....###..........',
    '#######.......####.........###....###..........',
    '#######.......####.........###....###..........',
  ],
];
class Level {
  constructor(index) {
    this.index = index % LEVEL_MAP.length;
    this.map = LEVEL_MAP[this.index];
    this.height = this.map.length;
    this.width = this.map[0].length;
    this.solids = []; this.hazards = []; this.coins = []; this.powerups = [];
    this.enemySpawns = []; this.flag = null;
    this.playerStart = { x: TILE, y: TILE };
    this.decorTiles = [];
    this.parse();
  }
  parse() {
    for (let r = 0; r < this.height; r++) for (let c = 0; c < this.width; c++) {
      const ch = this.map[r][c];
      const x = c * TILE, y = r * TILE;
      if (ch === '#') { this.solids.push({x,y,w:TILE,h:TILE}); this.decorTiles.push({x,y,type:'ground',variant:(c+r)%2}); }
      else if (ch === '=') { this.solids.push({x,y,w:TILE,h:TILE/2}); this.decorTiles.push({x,y,type:'platform'}); }
      else if (ch === '^') this.hazards.push({x:x+4,y:y+16,w:TILE-8,h:TILE-16});
      else if (ch === 'C') this.coins.push({x:x+4,y:y+4,w:24,h:24,taken:false});
      else if (ch === 'H') this.powerups.push({x:x+4,y:y+4,w:24,h:24,kind:'heal',taken:false});
      else if (ch === 'S') this.powerups.push({x:x+4,y:y+4,w:24,h:24,kind:'star',taken:false});
      else if (ch === 'E') this.enemySpawns.push({x,y});
      else if (ch === 'P') this.playerStart = {x, y:y-4};
      else if (ch === 'F') this.flag = {x,y,w:TILE,h:TILE*2};
    }
  }
  get pixelWidth() { return this.width * TILE; }
  get pixelHeight() { return this.height * TILE; }
}
