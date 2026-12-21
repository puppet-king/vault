<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  mode: {
    type: String,
    default: 'coords' // 'geometry' | 'coords' | 'line' | 'range' | 'ring' | 'pixel'
  }
});

const SQRT3 = Math.sqrt(3);

const CUBE_DIRS = [
  { q: 1, r: 0, s: -1 },
  { q: 1, r: -1, s: 0 },
  { q: 0, r: -1, s: 1 },
  { q: -1, r: 0, s: 1 },
  { q: -1, r: 1, s: 0 },
  { q: 0, r: 1, s: -1 }
];

const orientation = ref('pointy'); // 'pointy' | 'flat'

function hexKey(q, r) {
  return `${q},${r}`;
}

function cubeDist(a, b) {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  const ds = (a.s ?? -a.q - a.r) - (b.s ?? -b.q - b.r);
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(ds));
}

function hexToPixel(q, r, size, orient = orientation.value) {
  if (orient === 'pointy') {
    return {
      x: size * (SQRT3 * q + (SQRT3 / 2) * r),
      y: size * (1.5 * r)
    };
  }
  return {
    x: size * (1.5 * q),
    y: size * ((SQRT3 / 2) * q + SQRT3 * r)
  };
}

function pixelToFracCube(x, y, size, orient = orientation.value) {
  let q, r;
  if (orient === 'pointy') {
    q = ((SQRT3 / 3) * x - (1 / 3) * y) / size;
    r = ((2 / 3) * y) / size;
  } else {
    q = ((2 / 3) * x) / size;
    r = ((-1 / 3) * x + (SQRT3 / 3) * y) / size;
  }
  return { q, r, s: -q - r };
}

function cubeRound(fq, fr, fs) {
  let q = Math.round(fq);
  let r = Math.round(fr);
  let s = Math.round(fs);
  const qDiff = Math.abs(q - fq);
  const rDiff = Math.abs(r - fr);
  const sDiff = Math.abs(s - fs);
  let resetAxis = 's';
  if (qDiff > rDiff && qDiff > sDiff) {
    q = -r - s;
    resetAxis = 'q';
  } else if (rDiff > sDiff) {
    r = -q - s;
    resetAxis = 'r';
  } else {
    s = -q - r;
    resetAxis = 's';
  }
  // Avoid -0 display
  return {
    q: q === 0 ? 0 : q,
    r: r === 0 ? 0 : r,
    s: s === 0 ? 0 : s,
    qDiff,
    rDiff,
    sDiff,
    resetAxis
  };
}

function hexCorners(cx, cy, size, orient = orientation.value) {
  const pts = [];
  const startDeg = orient === 'pointy' ? -30 : 0;
  for (let i = 0; i < 6; i++) {
    const deg = 60 * i + startDeg;
    const rad = (Math.PI / 180) * deg;
    pts.push({
      i,
      deg,
      x: cx + size * Math.cos(rad),
      y: cy + size * Math.sin(rad)
    });
  }
  return pts;
}

function hexPointsStr(cx, cy, size, orient = orientation.value) {
  return hexCorners(cx, cy, size, orient)
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
}

function generateHexDisk(radius) {
  const list = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      list.push({ q, r, s: -q - r, key: hexKey(q, r) });
    }
  }
  return list;
}

function toOffset(q, r, type) {
  if (type === 'odd-r') return { col: q + ((r - (r & 1)) >> 1), row: r };
  if (type === 'even-r') return { col: q + ((r + (r & 1)) >> 1), row: r };
  if (type === 'odd-q') return { col: q, row: r + ((q - (q & 1)) >> 1) };
  return { col: q, row: r + ((q + (q & 1)) >> 1) };
}

function toDoubled(q, r, orient) {
  if (orient === 'pointy') return { col: 2 * q + r, row: r };
  return { col: q, row: 2 * r + q };
}

// =====================================================================
// Mode 1: Geometry
// =====================================================================
const geoHoverCorner = ref(0);
const geoSize = 74;
const geoCenter = { x: 260, y: 150 };

const geoMainCorners = computed(() =>
  hexCorners(geoCenter.x, geoCenter.y, geoSize, orientation.value)
);

const geoNeighbors = computed(() =>
  CUBE_DIRS.map((d) => {
    const p = hexToPixel(d.q, d.r, geoSize, orientation.value);
    return {
      key: hexKey(d.q, d.r),
      x: geoCenter.x + p.x,
      y: geoCenter.y + p.y,
      pts: hexPointsStr(geoCenter.x + p.x, geoCenter.y + p.y, geoSize, orientation.value)
    };
  })
);

const geoMetrics = computed(() => {
  if (orientation.value === 'pointy') {
    return {
      widthFormula: '√3 × size ≈ 1.732 × size',
      heightFormula: '2 × size',
      horizFormula: '√3 × size（100% 宽）',
      vertFormula: '3/2 × size（75% 高）',
      angles: '-30°, 30°, 90°, 150°, 210°, 270°'
    };
  }
  return {
    widthFormula: '2 × size',
    heightFormula: '√3 × size ≈ 1.732 × size',
    horizFormula: '3/2 × size（75% 宽）',
    vertFormula: '√3 × size（100% 高）',
    angles: '0°, 60°, 120°, 180°, 240°, 300°'
  };
});

// =====================================================================
// Mode 2: Coordinate Systems & Neighbors
// =====================================================================
const coordSystem = ref('cube'); // 'cube' | 'axial' | 'offset' | 'doubled'
const offsetParity = ref('odd'); // 'odd' | 'even'
const coordGrid = generateHexDisk(3);
const coordSelected = ref({ q: 0, r: 0, s: 0 });
const coordHovered = ref(null);
const coordSize = 27;

const activeCoord = computed(() => coordHovered.value || coordSelected.value);

const activeOffsetType = computed(() => {
  const suffix = orientation.value === 'pointy' ? 'r' : 'q';
  return `${offsetParity.value}-${suffix}`;
});

function formatCoordLabel(h) {
  if (coordSystem.value === 'cube') return `${h.q},${h.r},${h.s}`;
  if (coordSystem.value === 'axial') return `${h.q}, ${h.r}`;
  if (coordSystem.value === 'offset') {
    const o = toOffset(h.q, h.r, activeOffsetType.value);
    return `${o.col}, ${o.row}`;
  }
  const d = toDoubled(h.q, h.r, orientation.value);
  return `${d.col}, ${d.row}`;
}

function getCoordCellRole(h) {
  const a = activeCoord.value;
  if (h.q === a.q && h.r === a.r) return 'selected';
  if (cubeDist(h, a) === 1) return 'neighbor';
  if (h.q === a.q) return 'axis-q';
  if (h.r === a.r) return 'axis-r';
  if (h.s === a.s) return 'axis-s';
  return 'normal';
}

const activeCoordReadout = computed(() => {
  const h = activeCoord.value;
  const off = toOffset(h.q, h.r, activeOffsetType.value);
  const dbl = toDoubled(h.q, h.r, orientation.value);
  return {
    cube: `(${h.q}, ${h.r}, ${h.s})`,
    axial: `(${h.q}, ${h.r})`,
    offset: `${activeOffsetType.value}: (${off.col}, ${off.row})`,
    doubled: `(${dbl.col}, ${dbl.row})`
  };
});

// =====================================================================
// Mode 3: Distance & Line Drawing
// =====================================================================
const lineGrid = generateHexDisk(4);
const lineStart = ref({ q: -2, r: 1, s: 1 });
const lineEnd = ref({ q: 2, r: -1, s: -1 });
const linePickMode = ref('end'); // 'start' | 'end'
const useEpsilon = ref(true);
const lineSize = 23;

function cubeLerp(a, b, t) {
  return {
    q: a.q + (b.q - a.q) * t,
    r: a.r + (b.r - a.r) * t,
    s: a.s + (b.s - a.s) * t
  };
}

const lineComputation = computed(() => {
  const a = lineStart.value;
  const b = lineEnd.value;
  const N = cubeDist(a, b);
  const eps = useEpsilon.value ? { q: 1e-6, r: 2e-6, s: -3e-6 } : { q: 0, r: 0, s: 0 };
  const aN = { q: a.q + eps.q, r: a.r + eps.r, s: a.s + eps.s };
  const bN = { q: b.q + eps.q, r: b.r + eps.r, s: b.s + eps.s };
  const hexSet = new Set();
  const hexes = [];
  const dots = [];
  if (N === 0) {
    hexSet.add(hexKey(a.q, a.r));
    hexes.push(a);
    const p = hexToPixel(a.q, a.r, lineSize, orientation.value);
    dots.push(p);
  } else {
    for (let i = 0; i <= N; i++) {
      const f = cubeLerp(aN, bN, i / N);
      const rounded = cubeRound(f.q, f.r, f.s);
      hexSet.add(hexKey(rounded.q, rounded.r));
      hexes.push(rounded);
      dots.push(hexToPixel(f.q, f.r, lineSize, orientation.value));
    }
  }
  const pA = hexToPixel(a.q, a.r, lineSize, orientation.value);
  const pB = hexToPixel(b.q, b.r, lineSize, orientation.value);
  return { N, hexSet, hexes, dots, pA, pB };
});

function onLineHexClick(h) {
  if (linePickMode.value === 'start') {
    lineStart.value = { q: h.q, r: h.r, s: h.s };
    linePickMode.value = 'end';
  } else {
    lineEnd.value = { q: h.q, r: h.r, s: h.s };
  }
}

// =====================================================================
// Mode 4: Movement Range / A* Pathfinding / FOV
// =====================================================================
const rangeSubMode = ref('bfs'); // 'bfs' | 'astar' | 'fov'
const rangeMaxSteps = ref(3);
const rangeGrid = generateHexDisk(4);
const rangeGridSet = new Set(rangeGrid.map((h) => h.key));
const rangeOrigin = ref({ q: -2, r: 1, s: 1 });
const rangeGoal = ref({ q: 2, r: -1, s: -1 });
const rangeHover = ref(null);
const rangeSize = 23;

const DEFAULT_WALLS = ['0,-2', '0,-1', '0,0', '-1,1', '-1,2', '1,-1'];
const walls = ref(new Set(DEFAULT_WALLS));

function toggleWall(h) {
  const k = h.key;
  if (k === hexKey(rangeOrigin.value.q, rangeOrigin.value.r)) return;
  if (rangeSubMode.value === 'astar' && k === hexKey(rangeGoal.value.q, rangeGoal.value.r)) return;
  const next = new Set(walls.value);
  if (next.has(k)) next.delete(k);
  else next.add(k);
  walls.value = next;
}

function resetWalls() {
  walls.value = new Set(DEFAULT_WALLS);
}

function clearWalls() {
  walls.value = new Set();
}

const bfsDistances = computed(() => {
  const dist = new Map();
  const start = rangeOrigin.value;
  const startKey = hexKey(start.q, start.r);
  dist.set(startKey, 0);
  let frontier = [start];
  for (let step = 1; step <= rangeMaxSteps.value; step++) {
    const next = [];
    for (const curr of frontier) {
      for (const d of CUBE_DIRS) {
        const nq = curr.q + d.q;
        const nr = curr.r + d.r;
        const nk = hexKey(nq, nr);
        if (!rangeGridSet.has(nk) || walls.value.has(nk) || dist.has(nk)) continue;
        dist.set(nk, step);
        next.push({ q: nq, r: nr, s: -nq - nr });
      }
    }
    frontier = next;
  }
  return dist;
});

const astarResult = computed(() => {
  const start = rangeOrigin.value;
  const goal = rangeGoal.value;
  const startKey = hexKey(start.q, start.r);
  const goalKey = hexKey(goal.q, goal.r);

  const open = [{ ...start, key: startKey, f: cubeDist(start, goal) }];
  const cameFrom = new Map();
  const gScore = new Map([[startKey, 0]]);
  const closed = new Set();

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const curr = open.shift();
    if (curr.key === goalKey) break;
    if (closed.has(curr.key)) continue;
    closed.add(curr.key);

    for (const d of CUBE_DIRS) {
      const nq = curr.q + d.q;
      const nr = curr.r + d.r;
      const nk = hexKey(nq, nr);
      if (!rangeGridSet.has(nk) || walls.value.has(nk)) continue;
      const tentativeG = (gScore.get(curr.key) ?? Infinity) + 1;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, curr.key);
        gScore.set(nk, tentativeG);
        open.push({
          q: nq,
          r: nr,
          s: -nq - nr,
          key: nk,
          f: tentativeG + cubeDist({ q: nq, r: nr, s: -nq - nr }, goal)
        });
      }
    }
  }

  const pathKeys = new Set();
  const pathList = [];
  if (cameFrom.has(goalKey) || startKey === goalKey) {
    let cur = goalKey;
    while (cur) {
      pathKeys.add(cur);
      const [q, r] = cur.split(',').map(Number);
      pathList.unshift({ q, r, s: -q - r });
      cur = cameFrom.get(cur);
    }
  }
  return { pathKeys, pathList, visited: closed };
});

function hasLineOfSight(a, b) {
  const N = cubeDist(a, b);
  if (N === 0) return true;
  const epsA = { q: a.q + 1e-6, r: a.r + 2e-6, s: a.s - 3e-6 };
  const epsB = { q: b.q + 1e-6, r: b.r + 2e-6, s: b.s - 3e-6 };
  for (let i = 1; i < N; i++) {
    const f = cubeLerp(epsA, epsB, i / N);
    const r = cubeRound(f.q, f.r, f.s);
    if (walls.value.has(hexKey(r.q, r.r))) return false;
  }
  return true;
}

const fovVisibleSet = computed(() => {
  const vis = new Set();
  const o = rangeOrigin.value;
  for (const h of rangeGrid) {
    if (walls.value.has(h.key)) continue;
    if (hasLineOfSight(o, h)) vis.add(h.key);
  }
  return vis;
});

const astarPolyline = computed(() =>
  astarResult.value.pathList
    .map((h) => {
      const p = hexToPixel(h.q, h.r, rangeSize, orientation.value);
      return `${(260 + p.x).toFixed(1)},${(165 + p.y).toFixed(1)}`;
    })
    .join(' ')
);

// =====================================================================
// Mode 5: Rings, Spiral, Rotation & Reflection
// =====================================================================
const ringSubMode = ref('spiral'); // 'ring' | 'spiral' | 'rotate'
const ringRadius = ref(3);
const ringGrid = generateHexDisk(4);
const ringSize = 23;
const rotVec = ref({ q: 2, r: -3, s: 1 });
const rotTrail = ref([{ q: 2, r: -3, s: 1 }]);

function getCubeRing(radius) {
  if (radius === 0) return [{ q: 0, r: 0, s: 0 }];
  const results = [];
  let hex = {
    q: CUBE_DIRS[4].q * radius,
    r: CUBE_DIRS[4].r * radius,
    s: CUBE_DIRS[4].s * radius
  };
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < radius; j++) {
      results.push({ ...hex });
      hex = {
        q: hex.q + CUBE_DIRS[i].q,
        r: hex.r + CUBE_DIRS[i].r,
        s: hex.s + CUBE_DIRS[i].s
      };
    }
  }
  return results;
}

const ringOrSpiralList = computed(() => {
  if (ringSubMode.value === 'ring') {
    return getCubeRing(ringRadius.value);
  }
  const all = [{ q: 0, r: 0, s: 0 }];
  for (let k = 1; k <= ringRadius.value; k++) {
    all.push(...getCubeRing(k));
  }
  return all;
});

const ringIndexMap = computed(() => {
  const m = new Map();
  ringOrSpiralList.value.forEach((h, idx) => m.set(hexKey(h.q, h.r), idx));
  return m;
});

const ringPathPoints = computed(() =>
  ringOrSpiralList.value
    .map((h) => {
      const p = hexToPixel(h.q, h.r, ringSize, orientation.value);
      return `${(260 + p.x).toFixed(1)},${(165 + p.y).toFixed(1)}`;
    })
    .join(' ')
);

function rotateVec(cw) {
  const v = rotVec.value;
  const next = cw
    ? { q: -v.r, r: -v.s, s: -v.q }
    : { q: -v.s, r: -v.q, s: -v.r };
  rotVec.value = {
    q: next.q === 0 ? 0 : next.q,
    r: next.r === 0 ? 0 : next.r,
    s: next.s === 0 ? 0 : next.s
  };
  rotTrail.value = [...rotTrail.value.slice(-5), rotVec.value];
}

function reflectVec(axis) {
  const v = rotVec.value;
  let next;
  if (axis === 'q') next = { q: v.q, r: v.s, s: v.r };
  else if (axis === 'r') next = { q: v.s, r: v.r, s: v.q };
  else next = { q: v.r, r: v.q, s: v.s };
  rotVec.value = {
    q: next.q === 0 ? 0 : next.q,
    r: next.r === 0 ? 0 : next.r,
    s: next.s === 0 ? 0 : next.s
  };
  rotTrail.value = [rotVec.value];
}

function pickRotVec(h) {
  if (h.q === 0 && h.r === 0) return;
  rotVec.value = { q: h.q, r: h.r, s: h.s };
  rotTrail.value = [rotVec.value];
}

// =====================================================================
// Mode 6: Pixel <-> Hex & Rounding
// =====================================================================
const pixelGrid = generateHexDisk(3);
const pixelSize = 30;
const pixelSvgRef = ref(null);
const cursorLocal = ref({ x: 46, y: -22 });

function updateCursorFromEvent(evt) {
  const svg = pixelSvgRef.value;
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
  const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
  const svgX = ((clientX - rect.left) / rect.width) * 520;
  const svgY = ((clientY - rect.top) / rect.height) * 320;
  cursorLocal.value = {
    x: Math.max(-230, Math.min(230, svgX - 260)),
    y: Math.max(-140, Math.min(140, svgY - 160))
  };
}

const pixelReadout = computed(() => {
  const { x, y } = cursorLocal.value;
  const frac = pixelToFracCube(x, y, pixelSize, orientation.value);
  const rounded = cubeRound(frac.q, frac.r, frac.s);
  const centerPx = hexToPixel(rounded.q, rounded.r, pixelSize, orientation.value);
  return { x, y, frac, rounded, centerPx };
});

// Helper for BFS fill shading
function getBfsFill(step) {
  const palette = [
    'var(--hex-accent)',
    'rgba(37, 99, 235, 0.34)',
    'rgba(37, 99, 235, 0.24)',
    'rgba(37, 99, 235, 0.16)',
    'rgba(37, 99, 235, 0.10)',
    'rgba(37, 99, 235, 0.06)'
  ];
  return palette[Math.min(step, palette.length - 1)];
}
</script>

<template>
  <!-- ================================================================= -->
  <!-- MODE 1: GEOMETRY                                                  -->
  <!-- ================================================================= -->
  <div v-if="props.mode === 'geometry'" class="hgd-card">
    <div class="hgd-header">
      <div>
        <div class="hgd-title">交互图示：尖顶 vs 平顶的几何尺寸与顶点角度</div>
        <div class="hgd-subtitle">切换朝向或把鼠标移到 6 个顶点上，实时查看角度与相邻间距关系。</div>
      </div>
      <div class="hgd-controls">
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': orientation === 'pointy' }"
          @click="orientation = 'pointy'"
        >尖顶 Pointy</button>
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': orientation === 'flat' }"
          @click="orientation = 'flat'"
        >平顶 Flat</button>
      </div>
    </div>

    <div class="hgd-body-split">
      <svg viewBox="0 0 520 300" class="hgd-svg">
        <!-- 6 faint neighbor hexes -->
        <polygon
          v-for="nb in geoNeighbors"
          :key="nb.key"
          :points="nb.pts"
          class="hgd-hex-ghost"
        />
        <!-- Center hex -->
        <polygon
          :points="hexPointsStr(geoCenter.x, geoCenter.y, geoSize, orientation)"
          class="hgd-hex-hero"
        />
        <!-- Center dot & radius line to hovered corner -->
        <line
          :x1="geoCenter.x"
          :y1="geoCenter.y"
          :x2="geoMainCorners[geoHoverCorner].x"
          :y2="geoMainCorners[geoHoverCorner].y"
          stroke="#2563eb"
          stroke-width="2"
          stroke-dasharray="4,3"
        />
        <!-- Horizontal & Vertical center-to-center spacing indicator -->
        <line
          :x1="geoCenter.x"
          :y1="geoCenter.y"
          :x2="geoNeighbors[0].x"
          :y2="geoNeighbors[0].y"
          stroke="#059669"
          stroke-width="1.8"
          stroke-dasharray="3,3"
        />
        <circle :cx="geoNeighbors[0].x" :cy="geoNeighbors[0].y" r="3.5" fill="#059669" />
        <circle :cx="geoCenter.x" :cy="geoCenter.y" r="4" fill="#2563eb" />
        <text
          :x="(geoCenter.x + geoMainCorners[geoHoverCorner].x) / 2"
          :y="(geoCenter.y + geoMainCorners[geoHoverCorner].y) / 2 - 7"
          class="hgd-svg-badge"
          fill="#2563eb"
        >size</text>
        <!-- Vertices -->
        <g
          v-for="c in geoMainCorners"
          :key="c.i"
          style="cursor: pointer"
          @mouseenter="geoHoverCorner = c.i"
          @click="geoHoverCorner = c.i"
        >
          <circle
            :cx="c.x"
            :cy="c.y"
            :r="geoHoverCorner === c.i ? 7 : 5"
            :fill="geoHoverCorner === c.i ? '#2563eb' : 'var(--vp-c-bg)'"
            stroke="#2563eb"
            stroke-width="2"
          />
          <text
            :x="c.x + (c.x - geoCenter.x) * 0.24"
            :y="c.y + (c.y - geoCenter.y) * 0.24 + 4"
            class="hgd-svg-label"
          >{{ c.i }} ({{ c.deg }}°)</text>
        </g>
      </svg>

      <div class="hgd-info-panel">
        <div class="hgd-kv"><span>当前朝向</span><strong>{{ orientation === 'pointy' ? '尖顶（Pointy-top）' : '平顶（Flat-top）' }}</strong></div>
        <div class="hgd-kv"><span>宽度 width</span><code>{{ geoMetrics.widthFormula }}</code></div>
        <div class="hgd-kv"><span>高度 height</span><code>{{ geoMetrics.heightFormula }}</code></div>
        <div class="hgd-kv"><span>水平中心距 horiz</span><code>{{ geoMetrics.horizFormula }}</code></div>
        <div class="hgd-kv"><span>垂直中心距 vert</span><code>{{ geoMetrics.vertFormula }}</code></div>
        <div class="hgd-kv"><span>当前选中顶点</span><code>#{{ geoHoverCorner }} · {{ geoMainCorners[geoHoverCorner].deg }}°</code></div>
        <div class="hgd-kv"><span>内角 / 邻接边</span><span>每个内角 120°，共享 6 条边</span></div>
      </div>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 2: COORDINATE SYSTEMS & NEIGHBORS                            -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'coords'" class="hgd-card">
    <div class="hgd-header">
      <div>
        <div class="hgd-title">交互图示：四种坐标系统与三条坐标轴（悬停或点击任意格子）</div>
        <div class="hgd-subtitle">高亮显示经过当前格子的 q / r / s 轴线，以及相邻的 6 个直接邻居。</div>
      </div>
      <div class="hgd-controls">
        <button
          v-for="sys in [
            { id: 'cube', label: '立方体 q,r,s' },
            { id: 'axial', label: '轴坐标 q,r' },
            { id: 'offset', label: '偏移 col,row' },
            { id: 'doubled', label: '双倍坐标' }
          ]"
          :key="sys.id"
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': coordSystem === sys.id }"
          @click="coordSystem = sys.id"
        >{{ sys.label }}</button>
        <button
          v-if="coordSystem === 'offset'"
          type="button"
          class="hgd-tab"
          @click="offsetParity = offsetParity === 'odd' ? 'even' : 'odd'"
        >{{ activeOffsetType }}</button>
        <button
          type="button"
          class="hgd-tab"
          @click="orientation = orientation === 'pointy' ? 'flat' : 'pointy'"
        >{{ orientation === 'pointy' ? '尖顶' : '平顶' }}</button>
      </div>
    </div>

    <svg viewBox="0 0 520 330" class="hgd-svg" @mouseleave="coordHovered = null">
      <g
        v-for="h in coordGrid"
        :key="h.key"
        style="cursor: pointer"
        @mouseenter="coordHovered = h"
        @click="coordSelected = h"
      >
        <polygon
          :points="hexPointsStr(260 + hexToPixel(h.q, h.r, coordSize, orientation).x, 165 + hexToPixel(h.q, h.r, coordSize, orientation).y, coordSize - 1, orientation)"
          :class="['hgd-hex', `role-${getCoordCellRole(h)}`]"
        />
        <text
          :x="260 + hexToPixel(h.q, h.r, coordSize, orientation).x"
          :y="165 + hexToPixel(h.q, h.r, coordSize, orientation).y + 4"
          :class="['hgd-cell-text', { 'is-selected': getCoordCellRole(h) === 'selected' }]"
        >{{ formatCoordLabel(h) }}</text>
      </g>
    </svg>

    <div class="hgd-readout-bar">
      <span class="hgd-pill pill-q">q = {{ activeCoord.q }}</span>
      <span class="hgd-pill pill-r">r = {{ activeCoord.r }}</span>
      <span class="hgd-pill pill-s">s = {{ activeCoord.s }}</span>
      <span class="hgd-readout-item">轴坐标 <code>{{ activeCoordReadout.axial }}</code></span>
      <span class="hgd-readout-item">偏移 <code>{{ activeCoordReadout.offset }}</code></span>
      <span class="hgd-readout-item">双倍 <code>{{ activeCoordReadout.doubled }}</code></span>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 3: DISTANCE & LINE DRAWING                                   -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'line'" class="hgd-card">
    <div class="hgd-header">
      <div>
        <div class="hgd-title">交互图示：六边形距离与线性插值直线绘制（cube_linedraw）</div>
        <div class="hgd-subtitle">点击格子移动起点或终点，观察等分采样点（蓝色圆点）如何经 cube_round 落入对应格子。</div>
      </div>
      <div class="hgd-controls">
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': linePickMode === 'start' }"
          @click="linePickMode = 'start'"
        >设起点 A</button>
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': linePickMode === 'end' }"
          @click="linePickMode = 'end'"
        >设终点 B</button>
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': useEpsilon }"
          @click="useEpsilon = !useEpsilon"
        >{{ useEpsilon ? 'ε 微偏置: 开' : 'ε 微偏置: 关' }}</button>
        <button
          type="button"
          class="hgd-tab"
          @click="orientation = orientation === 'pointy' ? 'flat' : 'pointy'"
        >{{ orientation === 'pointy' ? '尖顶' : '平顶' }}</button>
      </div>
    </div>

    <svg viewBox="0 0 520 330" class="hgd-svg">
      <g
        v-for="h in lineGrid"
        :key="h.key"
        style="cursor: pointer"
        @click="onLineHexClick(h)"
      >
        <polygon
          :points="hexPointsStr(260 + hexToPixel(h.q, h.r, lineSize, orientation).x, 165 + hexToPixel(h.q, h.r, lineSize, orientation).y, lineSize - 1, orientation)"
          :class="[
            'hgd-hex',
            h.key === hexKey(lineStart.q, lineStart.r)
              ? 'role-start'
              : h.key === hexKey(lineEnd.q, lineEnd.r)
                ? 'role-goal'
                : lineComputation.hexSet.has(h.key)
                  ? 'role-path'
                  : 'role-normal'
          ]"
        />
        <text
          :x="260 + hexToPixel(h.q, h.r, lineSize, orientation).x"
          :y="165 + hexToPixel(h.q, h.r, lineSize, orientation).y + 4"
          class="hgd-cell-text"
        >{{ cubeDist(lineStart, h) }}</text>
      </g>

      <!-- Geometric straight line & sample dots -->
      <line
        :x1="260 + lineComputation.pA.x"
        :y1="165 + lineComputation.pA.y"
        :x2="260 + lineComputation.pB.x"
        :y2="165 + lineComputation.pB.y"
        stroke="#2563eb"
        stroke-width="2"
        stroke-dasharray="4,3"
        pointer-events="none"
      />
      <circle
        v-for="(d, idx) in lineComputation.dots"
        :key="idx"
        :cx="260 + d.x"
        :cy="165 + d.y"
        r="3.8"
        fill="#2563eb"
        stroke="#fff"
        stroke-width="1.2"
        pointer-events="none"
      />
    </svg>

    <div class="hgd-readout-bar">
      <span class="hgd-readout-item">起点 A <code>({{ lineStart.q }}, {{ lineStart.r }}, {{ lineStart.s }})</code></span>
      <span class="hgd-readout-item">终点 B <code>({{ lineEnd.q }}, {{ lineEnd.r }}, {{ lineEnd.s }})</code></span>
      <span class="hgd-readout-item"><strong>距离 N = {{ lineComputation.N }}</strong>（经过 {{ lineComputation.hexes.length }} 格，格子内数字为到 A 的步数）</span>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 4: MOVEMENT RANGE (BFS) / A* PATHFINDING / FIELD OF VIEW     -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'range'" class="hgd-card">
    <div class="hgd-header">
      <div>
        <div class="hgd-title">交互图示：障碍物绕行范围（BFS）、A* 寻路与视野遮挡（点击任意格子切换障碍墙）</div>
        <div class="hgd-subtitle">直接点击格子添加或清除深色障碍物，观察移动范围、最短路径与视线如何实时重算。</div>
      </div>
      <div class="hgd-controls">
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': rangeSubMode === 'bfs' }"
          @click="rangeSubMode = 'bfs'"
        >BFS 移动范围</button>
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': rangeSubMode === 'astar' }"
          @click="rangeSubMode = 'astar'"
        >A* 寻路</button>
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': rangeSubMode === 'fov' }"
          @click="rangeSubMode = 'fov'"
        >视野 FOV</button>
        <button type="button" class="hgd-tab" @click="resetWalls">重置墙</button>
        <button type="button" class="hgd-tab" @click="clearWalls">清空墙</button>
      </div>
    </div>

    <div v-if="rangeSubMode === 'bfs'" class="hgd-slider-row">
      <label>最大移动步数 N = <strong>{{ rangeMaxSteps }}</strong></label>
      <input v-model.number="rangeMaxSteps" type="range" min="1" max="5" step="1" class="hgd-slider" />
      <span class="hgd-hint">可达格子数：{{ bfsDistances.size }} 格</span>
    </div>

    <svg viewBox="0 0 520 330" class="hgd-svg" @mouseleave="rangeHover = null">
      <g
        v-for="h in rangeGrid"
        :key="h.key"
        style="cursor: pointer"
        @click="toggleWall(h)"
        @mouseenter="rangeHover = h"
      >
        <polygon
          :points="hexPointsStr(260 + hexToPixel(h.q, h.r, rangeSize, orientation).x, 165 + hexToPixel(h.q, h.r, rangeSize, orientation).y, rangeSize - 1, orientation)"
          :class="[
            'hgd-hex',
            walls.has(h.key)
              ? 'role-wall'
              : h.key === hexKey(rangeOrigin.q, rangeOrigin.r)
                ? 'role-start'
                : rangeSubMode === 'astar' && h.key === hexKey(rangeGoal.q, rangeGoal.r)
                  ? 'role-goal'
                  : rangeSubMode === 'astar' && astarResult.pathKeys.has(h.key)
                    ? 'role-path'
                    : rangeSubMode === 'fov' && fovVisibleSet.has(h.key)
                      ? 'role-fov'
                      : 'role-normal'
          ]"
          :style="
            rangeSubMode === 'bfs' && !walls.has(h.key) && bfsDistances.has(h.key) && bfsDistances.get(h.key) > 0
              ? { fill: getBfsFill(bfsDistances.get(h.key)) }
              : undefined
          "
        />
        <text
          :x="260 + hexToPixel(h.q, h.r, rangeSize, orientation).x"
          :y="165 + hexToPixel(h.q, h.r, rangeSize, orientation).y + 4"
          class="hgd-cell-text"
        >
          <template v-if="h.key === hexKey(rangeOrigin.q, rangeOrigin.r)">起</template>
          <template v-else-if="rangeSubMode === 'astar' && h.key === hexKey(rangeGoal.q, rangeGoal.r)">终</template>
          <template v-else-if="walls.has(h.key)">墙</template>
          <template v-else-if="rangeSubMode === 'bfs' && bfsDistances.has(h.key)">{{ bfsDistances.get(h.key) }}</template>
        </text>
      </g>

      <!-- A* path polyline -->
      <polyline
        v-if="rangeSubMode === 'astar' && astarResult.pathList.length > 1"
        :points="astarPolyline"
        fill="none"
        stroke="#2563eb"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
        pointer-events="none"
      />

      <!-- FOV sight ray to hovered hex -->
      <line
        v-if="rangeSubMode === 'fov' && rangeHover"
        :x1="260 + hexToPixel(rangeOrigin.q, rangeOrigin.r, rangeSize, orientation).x"
        :y1="165 + hexToPixel(rangeOrigin.q, rangeOrigin.r, rangeSize, orientation).y"
        :x2="260 + hexToPixel(rangeHover.q, rangeHover.r, rangeSize, orientation).x"
        :y2="165 + hexToPixel(rangeHover.q, rangeHover.r, rangeSize, orientation).y"
        :stroke="fovVisibleSet.has(rangeHover.key) ? '#059669' : '#dc2626'"
        stroke-width="2"
        stroke-dasharray="4,3"
        pointer-events="none"
      />
    </svg>

    <div class="hgd-readout-bar">
      <template v-if="rangeSubMode === 'bfs'">
        <span class="hgd-readout-item">泛洪搜索（BFS）：数字表示绕过障碍到达该格的最少步数，空白格超出 {{ rangeMaxSteps }} 步或被完全封锁。</span>
      </template>
      <template v-else-if="rangeSubMode === 'astar'">
        <span class="hgd-readout-item">
          A* 启发式寻路（h = cube_distance）：
          <strong v-if="astarResult.pathList.length > 0">找到最短路径，共 {{ astarResult.pathList.length - 1 }} 步</strong>
          <strong v-else style="color: #dc2626">路径已被障碍物完全封死</strong>
        </span>
      </template>
      <template v-else>
        <span class="hgd-readout-item">视线检测（Line of Sight）：浅绿格可见（共 {{ fovVisibleSet.size }} 格），灰色格落在障碍物阴影区。移动鼠标可发射检测射线。</span>
      </template>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 5: RINGS, SPIRAL & ROTATION / REFLECTION                     -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'ring'" class="hgd-card">
    <div class="hgd-header">
      <div>
        <div class="hgd-title">交互图示：单环遍历、螺旋遍历与 60° 旋转 / 镜像</div>
        <div class="hgd-subtitle">观察单环如何按 6 条边顺次绕行，或尝试旋转/镜像坐标向量 (q, r, s)。</div>
      </div>
      <div class="hgd-controls">
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': ringSubMode === 'spiral' }"
          @click="ringSubMode = 'spiral'"
        >螺旋 Spiral</button>
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': ringSubMode === 'ring' }"
          @click="ringSubMode = 'ring'"
        >单环 Ring</button>
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': ringSubMode === 'rotate' }"
          @click="ringSubMode = 'rotate'"
        >旋转与镜像</button>
      </div>
    </div>

    <div v-if="ringSubMode !== 'rotate'" class="hgd-slider-row">
      <label>半径 R = <strong>{{ ringRadius }}</strong></label>
      <input v-model.number="ringRadius" type="range" min="1" max="4" step="1" class="hgd-slider" />
      <span class="hgd-hint">
        {{ ringSubMode === 'ring' ? `单环格子数 = 6 × ${ringRadius} = ${ringOrSpiralList.length}` : `螺旋总格子数 = 1 + 3R(R+1) = ${ringOrSpiralList.length}` }}
      </span>
    </div>
    <div v-else class="hgd-slider-row">
      <button type="button" class="hgd-tab" @click="rotateVec(true)">↻ 顺时针 +60°</button>
      <button type="button" class="hgd-tab" @click="rotateVec(false)">↺ 逆时针 -60°</button>
      <button type="button" class="hgd-tab" @click="reflectVec('q')">沿 q 轴镜像</button>
      <button type="button" class="hgd-tab" @click="reflectVec('r')">沿 r 轴镜像</button>
      <button type="button" class="hgd-tab" @click="reflectVec('s')">沿 s 轴镜像</button>
    </div>

    <svg viewBox="0 0 520 330" class="hgd-svg">
      <g
        v-for="h in ringGrid"
        :key="h.key"
        :style="ringSubMode === 'rotate' ? 'cursor: pointer' : undefined"
        @click="ringSubMode === 'rotate' && pickRotVec(h)"
      >
        <polygon
          :points="hexPointsStr(260 + hexToPixel(h.q, h.r, ringSize, orientation).x, 165 + hexToPixel(h.q, h.r, ringSize, orientation).y, ringSize - 1, orientation)"
          :class="[
            'hgd-hex',
            ringSubMode !== 'rotate'
              ? (h.q === 0 && h.r === 0 ? 'role-start' : ringIndexMap.has(h.key) ? 'role-path' : 'role-normal')
              : (h.q === 0 && h.r === 0
                  ? 'role-start'
                  : h.q === rotVec.q && h.r === rotVec.r
                    ? 'role-goal'
                    : rotTrail.some((t) => t.q === h.q && t.r === h.r)
                      ? 'role-path'
                      : 'role-normal')
          ]"
        />
        <text
          :x="260 + hexToPixel(h.q, h.r, ringSize, orientation).x"
          :y="165 + hexToPixel(h.q, h.r, ringSize, orientation).y + 4"
          class="hgd-cell-text"
        >
          <template v-if="ringSubMode !== 'rotate' && ringIndexMap.has(h.key)">{{ ringIndexMap.get(h.key) }}</template>
          <template v-else-if="ringSubMode === 'rotate' && h.q === 0 && h.r === 0">原点</template>
          <template v-else-if="ringSubMode === 'rotate' && h.q === rotVec.q && h.r === rotVec.r">P</template>
        </text>
      </g>

      <polyline
        v-if="ringSubMode !== 'rotate'"
        :points="ringPathPoints"
        fill="none"
        stroke="#2563eb"
        stroke-width="2"
        stroke-opacity="0.65"
        pointer-events="none"
      />
      <line
        v-if="ringSubMode === 'rotate'"
        x1="260"
        y1="165"
        :x2="260 + hexToPixel(rotVec.q, rotVec.r, ringSize, orientation).x"
        :y2="165 + hexToPixel(rotVec.q, rotVec.r, ringSize, orientation).y"
        stroke="#d97706"
        stroke-width="2.4"
        pointer-events="none"
      />
    </svg>

    <div class="hgd-readout-bar">
      <template v-if="ringSubMode !== 'rotate'">
        <span class="hgd-readout-item">数字代表遍历顺序（从 <code>0</code> 开始）：沿 6 个方向各走 <code>R</code> 步即可闭合一整圈。</span>
      </template>
      <template v-else>
        <span class="hgd-readout-item">点击任意格子重设向量 P · 当前坐标 <code>(q={{ rotVec.q }}, r={{ rotVec.r }}, s={{ rotVec.s }})</code> · 顺时针 60° = <code>(-r, -s, -q)</code></span>
      </template>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 6: PIXEL <-> HEX & FLOATING-POINT ROUNDING                   -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'pixel'" class="hgd-card">
    <div class="hgd-header">
      <div>
        <div class="hgd-title">交互图示：鼠标像素转六边形与浮点取整（pixel_to_hex + cube_round）</div>
        <div class="hgd-subtitle">在画布内滑动鼠标（移动端轻触），实时查看像素坐标如何转为浮点立方体坐标再修正取整。</div>
      </div>
      <div class="hgd-controls">
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': orientation === 'pointy' }"
          @click="orientation = 'pointy'"
        >尖顶 Pointy</button>
        <button
          type="button"
          class="hgd-tab"
          :class="{ 'is-active': orientation === 'flat' }"
          @click="orientation = 'flat'"
        >平顶 Flat</button>
      </div>
    </div>

    <svg
      ref="pixelSvgRef"
      viewBox="0 0 520 320"
      class="hgd-svg"
      style="cursor: crosshair; touch-action: none"
      @mousemove="updateCursorFromEvent"
      @click="updateCursorFromEvent"
      @touchmove.prevent="updateCursorFromEvent"
    >
      <g v-for="h in pixelGrid" :key="h.key">
        <polygon
          :points="hexPointsStr(260 + hexToPixel(h.q, h.r, pixelSize, orientation).x, 160 + hexToPixel(h.q, h.r, pixelSize, orientation).y, pixelSize - 1, orientation)"
          :class="[
            'hgd-hex',
            h.q === pixelReadout.rounded.q && h.r === pixelReadout.rounded.r ? 'role-selected' : 'role-normal'
          ]"
        />
        <text
          :x="260 + hexToPixel(h.q, h.r, pixelSize, orientation).x"
          :y="160 + hexToPixel(h.q, h.r, pixelSize, orientation).y + 4"
          :class="['hgd-cell-text', { 'is-selected': h.q === pixelReadout.rounded.q && h.r === pixelReadout.rounded.r }]"
        >{{ h.q }},{{ h.r }}</text>
      </g>

      <!-- Origin crosshair -->
      <line x1="252" y1="160" x2="268" y2="160" stroke="var(--vp-c-text-3)" stroke-width="1" pointer-events="none" />
      <line x1="260" y1="152" x2="260" y2="168" stroke="var(--vp-c-text-3)" stroke-width="1" pointer-events="none" />

      <!-- Line from snapped hex center to cursor -->
      <line
        :x1="260 + pixelReadout.centerPx.x"
        :y1="160 + pixelReadout.centerPx.y"
        :x2="260 + pixelReadout.x"
        :y2="160 + pixelReadout.y"
        stroke="#d97706"
        stroke-width="1.8"
        stroke-dasharray="3,2"
        pointer-events="none"
      />
      <circle
        :cx="260 + pixelReadout.x"
        :cy="160 + pixelReadout.y"
        r="5"
        fill="#d97706"
        stroke="#fff"
        stroke-width="1.5"
        pointer-events="none"
      />
    </svg>

    <div class="hgd-readout-bar">
      <span class="hgd-readout-item">像素 <code>({{ pixelReadout.x.toFixed(0) }}, {{ pixelReadout.y.toFixed(0) }})</code></span>
      <span class="hgd-readout-item">浮点 <code>({{ pixelReadout.frac.q.toFixed(2) }}, {{ pixelReadout.frac.r.toFixed(2) }}, {{ pixelReadout.frac.s.toFixed(2) }})</code></span>
      <span class="hgd-readout-item">取整 <strong><code>({{ pixelReadout.rounded.q }}, {{ pixelReadout.rounded.r }}, {{ pixelReadout.rounded.s }})</code></strong>（重算误差最大的 <code>{{ pixelReadout.rounded.resetAxis }}</code> 分量）</span>
    </div>
  </div>
</template>

<style scoped>
.hgd-card {
  --hex-accent: #2563eb;
  margin: 1.5rem 0;
  padding: 1rem 1.2rem;
  border-radius: 14px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
}

.hgd-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.7rem;
  margin-bottom: 0.85rem;
  padding-bottom: 0.65rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

.hgd-title {
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.hgd-subtitle {
  font-size: 0.77rem;
  color: var(--vp-c-text-2);
  margin-top: 0.18rem;
}

.hgd-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.38rem;
}

.hgd-tab {
  height: 28px;
  padding: 0 0.65rem;
  border-radius: 7px;
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  border: 1px solid var(--vp-c-divider);
  cursor: pointer;
  transition: all 0.15s ease;
}

.hgd-tab:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-text-1);
}

.hgd-tab.is-active {
  background: var(--vp-c-brand-1);
  color: #fff;
  border-color: var(--vp-c-brand-1);
}

.hgd-body-split {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(200px, 1fr);
  gap: 0.9rem;
  align-items: center;
}

.hgd-svg {
  width: 100%;
  max-height: 340px;
  display: block;
  background: var(--vp-c-bg);
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  user-select: none;
}

.hgd-hex-ghost {
  fill: var(--vp-c-bg-soft);
  stroke: var(--vp-c-divider);
  stroke-width: 1.1;
  stroke-dasharray: 4,3;
}

.hgd-hex-hero {
  fill: rgba(37, 99, 235, 0.12);
  stroke: #2563eb;
  stroke-width: 2.2;
}

.hgd-hex {
  fill: var(--vp-c-bg-soft);
  stroke: var(--vp-c-divider);
  stroke-width: 1.2;
  transition: fill 0.12s ease;
}

.hgd-hex.role-normal:hover {
  fill: rgba(37, 99, 235, 0.08);
}

.hgd-hex.role-selected {
  fill: #2563eb;
  stroke: #1d4ed8;
}

.hgd-hex.role-neighbor {
  fill: rgba(37, 99, 235, 0.24);
  stroke: #2563eb;
}

.hgd-hex.role-axis-q {
  fill: rgba(13, 148, 136, 0.16);
  stroke: rgba(13, 148, 136, 0.45);
}

.hgd-hex.role-axis-r {
  fill: rgba(217, 119, 6, 0.16);
  stroke: rgba(217, 119, 6, 0.45);
}

.hgd-hex.role-axis-s {
  fill: rgba(225, 29, 72, 0.14);
  stroke: rgba(225, 29, 72, 0.4);
}

.hgd-hex.role-start {
  fill: #059669;
  stroke: #047857;
}

.hgd-hex.role-goal {
  fill: #d97706;
  stroke: #b45309;
}

.hgd-hex.role-path {
  fill: rgba(37, 99, 235, 0.22);
  stroke: #2563eb;
}

.hgd-hex.role-wall {
  fill: #475569;
  stroke: #334155;
}

.hgd-hex.role-fov {
  fill: rgba(16, 185, 129, 0.22);
  stroke: rgba(5, 150, 105, 0.5);
}

.hgd-cell-text {
  font-size: 10px;
  font-family: var(--vp-font-family-mono);
  fill: var(--vp-c-text-1);
  text-anchor: middle;
  pointer-events: none;
  font-weight: 600;
}

.hgd-cell-text.is-selected {
  fill: #fff;
}

.hgd-hex.role-start + .hgd-cell-text,
.hgd-hex.role-goal + .hgd-cell-text,
.hgd-hex.role-wall + .hgd-cell-text {
  fill: #fff;
}

.hgd-svg-label {
  font-size: 11px;
  font-family: var(--vp-font-family-mono);
  fill: var(--vp-c-text-1);
  text-anchor: middle;
  font-weight: 600;
}

.hgd-svg-badge {
  font-size: 11px;
  font-family: var(--vp-font-family-mono);
  font-weight: 700;
  text-anchor: middle;
}

.hgd-info-panel {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 0.75rem 0.85rem;
  border-radius: 10px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  font-size: 0.78rem;
}

.hgd-kv {
  display: flex;
  flex-direction: column;
  gap: 0.12rem;
  padding-bottom: 0.38rem;
  border-bottom: 1px dashed var(--vp-c-divider);
}

.hgd-kv:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.hgd-kv span:first-child {
  font-size: 0.72rem;
  color: var(--vp-c-text-2);
}

.hgd-kv code {
  font-size: 0.76rem;
  color: var(--vp-c-brand-1);
  background: transparent;
  padding: 0;
}

.hgd-slider-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.65rem;
  font-size: 0.8rem;
  color: var(--vp-c-text-1);
}

.hgd-slider {
  width: 150px;
  accent-color: var(--vp-c-brand-1);
}

.hgd-hint {
  font-size: 0.76rem;
  color: var(--vp-c-text-2);
}

.hgd-readout-bar {
  margin-top: 0.65rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem 0.9rem;
  font-size: 0.78rem;
  color: var(--vp-c-text-2);
}

.hgd-readout-item code {
  font-size: 0.76rem;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
}

.hgd-pill {
  padding: 0.12rem 0.5rem;
  border-radius: 999px;
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-weight: 700;
}

.pill-q {
  background: rgba(13, 148, 136, 0.16);
  color: #0f766e;
}

.pill-r {
  background: rgba(217, 119, 6, 0.16);
  color: #b45309;
}

.pill-s {
  background: rgba(225, 29, 72, 0.15);
  color: #be123c;
}

.dark .pill-q {
  color: #5eead4;
}

.dark .pill-r {
  color: #fcd34d;
}

.dark .pill-s {
  color: #fda4af;
}

@media (max-width: 720px) {
  .hgd-body-split {
    grid-template-columns: 1fr;
  }
}
</style>
