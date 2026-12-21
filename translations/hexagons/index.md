---
title: 六边形网格完全指南（Hexagonal Grids）
date: 2026-12-21
category: 译文
tags:
  - AmitPatel
  - RedBlobGames
  - 译文
  - 游戏开发
  - 六边形网格
  - 算法
description: Amit Patel（Red Blob Games）最经典的六边形网格数学与算法参考手册。涵盖几何尺寸、立方体与轴坐标、坐标互转、邻居、距离、直线、移动范围、旋转镜像、单环螺旋、视野、像素互转、地图存储与寻路，并内置多组可交互演示画布。
---

# 六边形网格完全指南（Hexagonal Grids）

> 原文：[Hexagonal Grids](https://www.redblobgames.com/grids/hexagons/) · 作者：Amit Patel（Red Blob Games，2013 年 3 月创建，持续更新至 2026 年 4 月）

![六边形网格完全指南插画](/images/hexagons/cover.webp)

这份指南整理了我在开发六边形网格游戏过程中积累的数学公式、数据结构与常用算法，从最基础的几何尺寸一直讲到地图存储、环形回绕与寻路。

很多游戏开发者在用六边形做地图时，会发现自己反复踩进同一批坑里：为什么奇数行和偶数行的邻居公式不一样？为什么鼠标点击位置老是判歪？为什么直线老是在两个格子的夹缝里抖动？这些问题其实都可以用一套非常干净的坐标体系一次性解决。

本文只聚焦于**数学逻辑与算法本身**，不绑定任何特定的图形 API 或游戏引擎。文中嵌入了多组可交互演示组件，你可以直接切换朝向、拖拽滑块、点击格子或摆放障碍墙，边看代码边验证直觉。如果你需要现成的多语言代码实现，还可以参考原作者的配套文章 [Implementation of Hex Grids](https://www.redblobgames.com/grids/hexagons/implementation.html)。

---

## 一、几何基础（Geometry）

正六边形有 6 条等长的边、6 个顶点，相邻两条边的夹角是 $120^\circ$，每条边都与某个相邻六边形共享。

把正六边形铺满平面时，只有两种标准朝向：

- **尖顶（Pointy-top）**：上下各有一个尖角，左右两侧是竖直的边。水平排列成行，行与行之间横向错开。
- **平顶（Flat-top）**：上下两侧是水平的边，左右各有一个尖角。竖直排列成列，列与列之间纵向错开。

### 1. 顶点角度

正六边形的 6 个顶点均匀分布在半径为 $\text{size}$ 的外接圆上，相邻顶点相隔 $60^\circ$：

- **平顶（Flat-top）**：顶点角度为 $0^\circ, 60^\circ, 120^\circ, 180^\circ, 240^\circ, 300^\circ$。
- **尖顶（Pointy-top）**：整体旋转 $30^\circ$，顶点角度为 $-30^\circ, 30^\circ, 90^\circ, 150^\circ, 210^\circ, 270^\circ$（也可写成 $30^\circ, 90^\circ, 150^\circ, 210^\circ, 270^\circ, 330^\circ$）。

> 说明：屏幕坐标系中 $y$ 轴向下增长，因此角度增加代表顺时针方向。如果你使用的是 $y$ 轴向上的数学坐标系或 3D 引擎，角度方向正好相反。

```python
def flat_hex_corner(center, size, i):
    angle_deg = 60 * i
    angle_rad = pi / 180 * angle_deg
    return Point(
        center.x + size * cos(angle_rad),
        center.y + size * sin(angle_rad),
    )

def pointy_hex_corner(center, size, i):
    angle_deg = 60 * i - 30
    angle_rad = pi / 180 * angle_deg
    return Point(
        center.x + size * cos(angle_rad),
        center.y + size * sin(angle_rad),
    )
```

### 2. 尺寸与网格间距

设六边形中心到任意顶点的距离（外接圆半径，恰好也等于单条边长）为 $\text{size}$。由于正六边形可以拆成 6 个等边三角形，中心到任意一条边的垂直距离（内切圆半径）就是 $\frac{\sqrt{3}}{2} \times \text{size}$。

由此可以直接算出两种朝向的包围盒宽高，以及相邻两个六边形中心之间的间距：

| 朝向 | 宽 $\text{width}$ | 高 $\text{height}$ | 水平中心距 $\text{horiz}$ | 垂直中心距 $\text{vert}$ |
| --- | --- | --- | --- | --- |
| 尖顶（Pointy） | $\sqrt{3} \times \text{size}$ | $2 \times \text{size}$ | $\text{width} = \sqrt{3} \times \text{size}$ | $\frac{3}{4} \times \text{height} = \frac{3}{2} \times \text{size}$ |
| 平顶（Flat） | $2 \times \text{size}$ | $\sqrt{3} \times \text{size}$ | $\frac{3}{4} \times \text{width} = \frac{3}{2} \times \text{size}$ | $\text{height} = \sqrt{3} \times \text{size}$ |

一个很好记的规律：在紧贴排布时，尖顶六边形相邻两行的垂直间距正好是高度的 $3/4$；平顶六边形相邻两列的水平间距正好是宽度的 $3/4$。

<HexGridDemo mode="geometry" />

---

## 二、坐标系统（Coordinate Systems）

在正方形网格里，用 `(x, y)` 两个整数就能把一切算清楚。换到六边形网格后，大家最容易产生分歧的地方就是坐标体系的选择。常见方案有四种：**偏移坐标、立方体坐标、轴坐标、双倍坐标**。

### 1. 偏移坐标（Offset Coordinates）

最直觉的做法是借用二维数组的行号 `row` 和列号 `col`，然后把奇数行或偶数行错开半格。根据朝向和偏移奇偶的不同，偏移坐标一共有 4 种变体：

- **odd-r**（尖顶）：奇数行向右错开半格。
- **even-r**（尖顶）：偶数行向右错开半格。
- **odd-q**（平顶）：奇数列向下错开半格。
- **even-q**（平顶）：偶数列向下错开半格。

偏移坐标用来存一张矩形大地图非常顺手，但它有一个讨厌的副作用：格子处在奇数行还是偶数行，会导致找邻居、算距离、画直线时出现大量 `if (row % 2 == 0)` 分支。

### 2. 立方体坐标（Cube Coordinates）

想把六边形网格的算法变简单，有一个非常漂亮的几何视角：**把平面六边形网格看作三维正方体网格沿着对角平面 $q + r + s = 0$ 切出来的截面。**

想象一个由无数小正方体堆成的三维空间，每个格子有三个整数坐标 $(q, r, s)$。当我们只取满足以下约束的那一层斜面时：

$$q + r + s = 0$$

从等轴测视角（正对 $(1, 1, 1)$ 方向）看过去，这层正方体严丝合缝地拼成了一张平面六边形网格。

这套坐标带来三个惊人的好处：

1. **三轴对称**：六边形的三个主方向正好对应 $q$、$r$、$s$ 三条坐标轴。
2. **移动即抵消**：因为总和必须恒等于 $0$，每往相邻格迈出一步，必然是一个坐标 $+1$、另一个坐标 $-1$、第三个坐标不变。一共 $3 \times 2 = 6$ 种组合，不多不少正好对应 6 个邻居。
3. **算法高度统一**：距离、直线插值、旋转、镜像、取整都可以直接套用三维向量的线性运算，完全不需要区分奇偶行。

### 3. 轴坐标（Axial Coordinates）

立方体坐标唯一的缺点是每个格子要存 3 个数，但因为 $q + r + s = 0$ 始终成立，第三个分量 $s$ 其实完全冗余：

$$s = -q - r$$

**轴坐标（也称梯形坐标）就是只存储 $(q, r)$ 两个分量，需要用到 $s$ 时临时算一下 `-q - r`。**

这几乎是工程实践里的黄金方案：存储开销和二维数组坐标一样小，写算法时又能无缝享受立方体坐标的全部便利。在整篇指南中，你看到的几乎所有核心算法都是基于立方体坐标与轴坐标写成的。

### 4. 双倍坐标（Doubled Coordinates）

如果你希望继续使用接近矩形的 `(col, row)` 坐标，又不想在找邻居时判断奇偶行，可以把错开方向的步长翻倍：

- **双倍宽（Double-width，尖顶）**：同一行相邻两格的 `col` 相差 2，相邻两行的 `row` 相差 1（满足 `col + row` 恒为偶数）。
- **双倍高（Double-height，平顶）**：同一列相邻两格的 `row` 相差 2，相邻两列的 `col` 相差 1（同样满足 `col + row` 恒为偶数）。

双倍坐标免除了奇偶判断，找邻居和算距离都比偏移坐标简单，只是存成二维数组时有一半格子是空的（可以用 `col // 2` 压缩，或者直接换算成偏移坐标再存储）。

### 5. 选型建议

- **大多数游戏（强烈推荐）**：内部数据结构统一用**轴坐标 `(q, r)`**，算法函数需要第三轴时按 `s = -q - r` 转成立方体坐标。
- **地图本身是规整矩形，且算法逻辑很少**：可以用**偏移坐标**，遇到距离、直线、视野等复杂计算时临时转成轴坐标算完再转回去。
- **已有代码重度依赖 `(col, row)` 但想干掉奇偶判断**：可以考虑**双倍坐标**。

<HexGridDemo mode="coords" />

---

## 三、坐标互转（Coordinate Conversion）

实际项目里经常混用两种坐标：地图编辑器或存档文件用偏移坐标，运行时核心算法用轴坐标或立方体坐标。下面列出所有常用转换公式。

### 1. 立方体坐标 ↔ 轴坐标

```python
def cube_to_axial(cube):
    q = cube.q
    r = cube.r
    return Hex(q, r)

def axial_to_cube(hex):
    q = hex.q
    r = hex.r
    s = -q - r
    return Cube(q, r, s)
```

### 2. 轴坐标 ↔ 偏移坐标

注意下面代码里用位运算 `r & 1` 而不是取模 `r % 2`，并且用整数除法（向零或向下取整要一致；对于奇数减 1 后一定是偶数，因此 `(r - (r & 1)) / 2` 对正负数都精确无误）。在 C、Java、JavaScript 里，负数取 `% 2` 会得到 `-1`，直接用位运算 `& 1` 能避开这个经典坑。

```python
# odd-r（尖顶，奇数行右移）
def axial_to_oddr(hex):
    col = hex.q + (hex.r - (hex.r & 1)) // 2
    row = hex.r
    return OffsetCoord(col, row)

def oddr_to_axial(hex):
    q = hex.col - (hex.row - (hex.row & 1)) // 2
    r = hex.row
    return Hex(q, r)

# even-r（尖顶，偶数行右移）
def axial_to_evenr(hex):
    col = hex.q + (hex.r + (hex.r & 1)) // 2
    row = hex.r
    return OffsetCoord(col, row)

def evenr_to_axial(hex):
    q = hex.col - (hex.row + (hex.row & 1)) // 2
    r = hex.row
    return Hex(q, r)

# odd-q（平顶，奇数列下移）
def axial_to_oddq(hex):
    col = hex.q
    row = hex.r + (hex.q - (hex.q & 1)) // 2
    return OffsetCoord(col, row)

def oddq_to_axial(hex):
    q = hex.col
    r = hex.row - (hex.col - (hex.col & 1)) // 2
    return Hex(q, r)

# even-q（平顶，偶数列下移）
def axial_to_evenq(hex):
    col = hex.q
    row = hex.r + (hex.q + (hex.q & 1)) // 2
    return OffsetCoord(col, row)

def evenq_to_axial(hex):
    q = hex.col
    r = hex.row - (hex.col + (hex.col & 1)) // 2
    return Hex(q, r)
```

### 3. 轴坐标 ↔ 双倍坐标

```python
# double-width（尖顶）
def doublewidth_to_axial(hex):
    q = (hex.col - hex.row) // 2
    r = hex.row
    return Hex(q, r)

def axial_to_doublewidth(hex):
    col = 2 * hex.q + hex.r
    row = hex.r
    return DoubledCoord(col, row)

# double-height（平顶）
def doubleheight_to_axial(hex):
    q = hex.col
    r = (hex.row - hex.col) // 2
    return Hex(q, r)

def axial_to_doubleheight(hex):
    col = hex.q
    row = 2 * hex.r + hex.q
    return DoubledCoord(col, row)
```

---

## 四、邻居与对角邻居（Neighbors）

给定一个六边形，找它四周紧贴的 6 个邻居是最基础的操作。

### 1. 立方体坐标与轴坐标

在立方体坐标下，6 个方向向量完全固定，不依赖当前位置。只要做一次向量加法即可：

```python
cube_direction_vectors = [
    Cube(+1, 0, -1), Cube(+1, -1, 0), Cube(0, -1, +1),
    Cube(-1, 0, +1), Cube(-1, +1, 0), Cube(0, +1, -1),
]

def cube_direction(direction):
    return cube_direction_vectors[direction]

def cube_add(hex, vec):
    return Cube(hex.q + vec.q, hex.r + vec.r, hex.s + vec.s)

def cube_neighbor(cube, direction):
    return cube_add(cube, cube_direction(direction))
```

轴坐标直接省掉第三分量 `s`，写法完全一样：

```python
axial_direction_vectors = [
    Hex(+1, 0), Hex(+1, -1), Hex(0, -1),
    Hex(-1, 0), Hex(-1, +1), Hex(0, +1),
]

def axial_neighbor(hex, direction):
    vec = axial_direction_vectors[direction]
    return Hex(hex.q + vec.q, hex.r + vec.r)
```

### 2. 偏移坐标

偏移坐标必须准备两张方向表，按当前行或列的奇偶性分别查表（以 `odd-r` 为例）：

```python
oddr_direction_differences = [
    # 偶数行 (row & 1 == 0)
    [[+1,  0], [ 0, -1], [-1, -1],
     [-1,  0], [-1, +1], [ 0, +1]],
    # 奇数行 (row & 1 == 1)
    [[+1,  0], [+1, -1], [ 0, -1],
     [-1,  0], [ 0, +1], [+1, +1]],
]

def oddr_offset_neighbor(hex, direction):
    parity = hex.row & 1
    diff = oddr_direction_differences[parity][direction]
    return OffsetCoord(hex.col + diff[0], hex.row + diff[1])
```

### 3. 双倍坐标

双倍坐标不需要奇偶表，6 个方向也是常数：

```python
doublewidth_direction_vectors = [
    DoubledCoord(+2,  0), DoubledCoord(+1, -1), DoubledCoord(-1, -1),
    DoubledCoord(-2,  0), DoubledCoord(-1, +1), DoubledCoord(+1, +1),
]

doubleheight_direction_vectors = [
    DoubledCoord(+1, +1), DoubledCoord(+1, -1), DoubledCoord( 0, -2),
    DoubledCoord(-1, -1), DoubledCoord(-1, +1), DoubledCoord( 0, +2),
]
```

### 4. 对角邻居（Diagonals）

有些战棋或跳棋规则允许单位跳过顶点、沿着对角方向移动两格。在立方体坐标中，这 6 个对角方向满足“一个分量变化 $\pm 2$，另外两个分量各变化 $\mp 1$”：

```python
cube_diagonal_vectors = [
    Cube(+2, -1, -1), Cube(+1, -2, +1), Cube(-1, -1, +2),
    Cube(-2, +1, +1), Cube(-1, +2, -1), Cube(+1, +1, -2),
]

def cube_diagonal_neighbor(cube, direction):
    return cube_add(cube, cube_diagonal_vectors[direction])
```

---

## 五、距离计算（Distances）

### 1. 立方体坐标

在三维立方体网格中，从 $A$ 走到 $B$ 的曼哈顿距离是 $|a.q - b.q| + |a.r - b.r| + |a.s - b.s|$。而在六边形截面 $q + r + s = 0$ 上，每移动 1 步会使一个坐标 $+1$、另一个坐标 $-1$，总曼哈顿距离恰好变化 $2$。因此，两个六边形之间的步数距离就是三维曼哈顿距离的一半，等价于三个分量差值的绝对值最大值：

$$\text{distance}(a, b) = \frac{|a.q - b.q| + |a.r - b.r| + |a.s - b.s|}{2} = \max(|a.q - b.q|, |a.r - b.r|, |a.s - b.s|)$$

```python
def cube_subtract(a, b):
    return Cube(a.q - b.q, a.r - b.r, a.s - b.s)

def cube_distance(a, b):
    vec = cube_subtract(a, b)
    return (abs(vec.q) + abs(vec.r) + abs(vec.s)) // 2
    # 或者：return max(abs(vec.q), abs(vec.r), abs(vec.s))
```

### 2. 轴坐标

把 $s = -q - r$ 直接代入上式，不需要构造临时对象：

```python
def axial_distance(a, b):
    return (
        abs(a.q - b.q)
        + abs(a.q + a.r - b.q - b.r)
        + abs(a.r - b.r)
    ) // 2
```

也可以先算差值 `vec = axial_subtract(a, b)`，再求 `(abs(vec.q) + abs(vec.q + vec.r) + abs(vec.r)) // 2`。

### 3. 偏移坐标与双倍坐标

偏移坐标最省事的做法是先转成轴坐标再算距离：

```python
def offset_distance(a, b):
    ac = oddr_to_axial(a)
    bc = oddr_to_axial(b)
    return axial_distance(ac, bc)
```

双倍坐标则有直接的闭式公式：

```python
def doublewidth_distance(a, b):
    dcol = abs(a.col - b.col)
    drow = abs(a.row - b.row)
    return drow + max(0, (dcol - drow) // 2)

def doubleheight_distance(a, b):
    dcol = abs(a.col - b.col)
    drow = abs(a.row - b.row)
    return dcol + max(0, (drow - dcol) // 2)
```

如果你需要的是屏幕上的直线欧氏距离（比如计算炮弹飞行时间或物理衰减），不要用六边形步数，直接把两个格子转成像素坐标再算 $\sqrt{\Delta x^2 + \Delta y^2}$ 即可。

---

## 六、直线绘制（Line Drawing）

怎么找出从六边形 $A$ 到六边形 $B$ 之间连线经过的所有格子？

不需要移植复杂的 Bresenham 算法。在立方体坐标下，做法简单到只有三步：

1. 计算两格之间的距离 $N = \text{cube\_distance}(A, B)$。
2. 用线性插值（`lerp`）在 $A$ 到 $B$ 之间均匀采样 $N + 1$ 个浮点坐标点。
3. 把每个浮点采样点交给 `cube_round` 取整，落到最近的整数六边形上。

```python
def lerp(a, b, t):
    return a + (b - a) * t

def cube_lerp(a, b, t):
    return Cube(
        lerp(a.q, b.q, t),
        lerp(a.r, b.r, t),
        lerp(a.s, b.s, t),
    )

def cube_linedraw(a, b):
    N = cube_distance(a, b)
    results = []
    for i in range(0, N + 1):
        results.append(cube_round(cube_lerp(a, b, 1.0 / N * i)))
    return results
```

### 处理边界重合的“微偏置技巧”

仔细看某些对角方向的连线：采样点有时会不偏不倚地正好落在两个六边形共享的边上。这时候浮点误差会导致直线一会儿偏左、一会儿偏右，甚至同一条线正着画和反着画经过的格子不一样。

解决办法非常巧妙：在插值之前，给起点和终点同时加上一个极小的非对称偏移量 $\varepsilon$（确保三个分量之和依然为 0），强行把所有压线点往同一侧轻轻推开一点点：

```python
a_nudge = Cube(a.q + 1e-6, a.r + 2e-6, a.s - 3e-6)
b_nudge = Cube(b.q + 1e-6, b.r + 2e-6, b.s - 3e-6)
```

加上微偏置后，所有压线情况都会稳定地倒向同一侧，直线变得非常平整；如果你在做对称视线检测，还可以把 `+ε` 和 `-ε` 两条线各算一遍来消除方向偏差。

<HexGridDemo mode="line" />

---

## 七、移动范围（Movement Range）

### 1. 无障碍的坐标范围

在没有障碍物时，想列出距离中心 $(0, 0, 0)$ 不超过 $N$ 步的所有六边形，只要满足三个不等式：

$$-N \le q \le +N,\quad -N \le r \le +N,\quad -N \le s \le +N,\quad q + r + s = 0$$

把 $s = -q - r$ 代入 $-N \le s \le +N$，立刻就能得到 $r$ 的紧致范围，避免任何无效枚举：

```python
results = []
for q in range(-N, N + 1):
    for r in range(max(-N, -q - N), min(N, -q + N) + 1):
        s = -q - r
        results.append(cube_add(center, Cube(q, r, s)))
```

半径为 $N$ 的六边形区域一共包含 $1 + 3N(N + 1)$ 个格子。

### 2. 两个范围的交集

假设你想找出同时落在“距离 $A$ 不超过 $N_A$”和“距离 $B$ 不超过 $N_B$”两个圆盘交集内的所有格子。不需要先算出两个列表再求集合交集，直接把三个坐标轴的上下界分别取交集即可：

```python
q_min = max(a.q - N_a, b.q - N_b)
q_max = min(a.q + N_a, b.q + N_b)
r_min = max(a.r - N_a, b.r - N_b)
r_max = min(a.r + N_a, b.r + N_b)
s_min = max(a.s - N_a, b.s - N_b)
s_max = min(a.s + N_a, b.s + N_b)

results = []
for q in range(q_min, q_max + 1):
    for r in range(max(r_min, -q - s_max), min(r_max, -q - s_min) + 1):
        results.append(Hex(q, r))
```

这段代码的循环次数严格等于交集里的实际格子数，即使交集为空也会立刻结束。

### 3. 带障碍物的移动范围（泛洪搜索 BFS）

一旦地图上有墙壁、河流或不可通行区域，纯几何范围就不再准确，必须用广度优先搜索（BFS，也称泛洪填充）一层一层向外扩展，最多扩展 `movement` 步：

```python
def cube_reachable(start, movement):
    visited = set()
    visited.add(start)
    fringes = []
    fringes.append([start])

    for k in range(1, movement + 1):
        fringes.append([])
        for hex in fringes[k - 1]:
            for dir in range(6):
                neighbor = cube_neighbor(hex, dir)
                if neighbor not in visited and not is_blocked(neighbor):
                    visited.add(neighbor)
                    fringes[k].append(neighbor)

    return visited
```

如果不同地形的移动消耗不同（例如平地 1 点、森林 2 点、山地 3 点），把上面的 BFS 换成带优先队列的 Dijkstra 算法即可。

<HexGridDemo mode="range" />

---

## 八、旋转与镜像（Rotation & Reflection）

### 1. 旋转 $60^\circ$

想把格子 $A$ 绕着中心点 $C$ 旋转 $60^\circ$，先做相对平移得到向量 $\vec{v} = A - C$，在立方体坐标下旋转它，再加回 $C$。

立方体坐标的神奇之处再次显现：**绕原点旋转 $60^\circ$，只需要把三个坐标分量循环移位一次，然后全部取反。**

- **顺时针旋转 $60^\circ$**（屏幕 $y$ 轴向下）：$(q, r, s) \rightarrow (-r, -s, -q)$
- **逆时针旋转 $60^\circ$**：$(q, r, s) \rightarrow (-s, -q, -r)$

你可以验证一下：连续执行 6 次顺时针旋转，坐标依次经过 $(q, r, s) \to (-r, -s, -q) \to (s, q, r) \to (-q, -r, -s) \to (r, s, q) \to (-s, -q, -r) \to (q, r, s)$，正好转满 $360^\circ$ 回到起点，而且每一步都满足三数之和为 $0$。不需要任何三角函数，也没有任何浮点精度损失。

### 2. 沿坐标轴镜像

想把向量 $(q, r, s)$ 沿着三条主轴之一做轴对称翻转，只需要**固定那条轴的坐标，把另外两个坐标互换**：

- **沿 $q$ 轴镜像**（保持 $q$ 不变）：$(q, r, s) \rightarrow (q, s, r)$
- **沿 $r$ 轴镜像**（保持 $r$ 不变）：$(q, r, s) \rightarrow (s, r, q)$
- **沿 $s$ 轴镜像**（保持 $s$ 不变）：$(q, r, s) \rightarrow (r, q, s)$

---

## 九、单环与螺旋遍历（Rings & Spiral）

很多策略游戏里需要按“由近及远”的顺序扫描周围地块，比如寻找离主城最近的空地或资源点。

### 1. 单环遍历（Single Ring）

找出距离中心恰好等于 `radius` 的那一圈六边形（一共有 $6 \times \text{radius}$ 个格子）：

1. 先从中心沿第 4 个方向走 `radius` 步，到达圆环的起始角。
2. 依次沿着方向 $0, 1, 2, 3, 4, 5$，每条边走 `radius` 步并记录沿途格子。

```python
def cube_scale(hex, factor):
    return Cube(hex.q * factor, hex.r * factor, hex.s * factor)

def cube_ring(center, radius):
    if radius == 0:
        return [center]
    results = []
    hex = cube_add(center, cube_scale(cube_direction(4), radius))
    for i in range(6):
        for j in range(radius):
            results.append(hex)
            hex = cube_neighbor(hex, i)
    return results
```

> 注意：`radius == 0` 必须单独处理，否则外层循环不会把中心格加入结果。

### 2. 螺旋遍历（Spiral）

有了单环函数，从内到外做螺旋遍历只需要把半径 $k = 1 \dots \text{radius}$ 的单环依次拼起来：

```python
def cube_spiral(center, radius):
    results = [center]
    for k in range(1, radius + 1):
        results.extend(cube_ring(center, k))
    return results
```

如果把螺旋遍历的索引编号反向映射回坐标，还可以把二维的六边形坐标编码成一个一维整数，适合用来生成螺旋状递增的关卡编号。

<HexGridDemo mode="ring" />

---

## 十、视野与视线（Field of View）

在战棋与 Roguelike 游戏中，经常需要判断玩家能看到哪些格子（视野 FOV，Field of View），或者两个单位之间是否互相可见（视线 Line of Sight）。

最容易上手的做法是直接复用前面写的 `cube_linedraw`：从观察者出发向视野半径内的每个目标格画一条直线，只要路径中间有任何一个格是不透明障碍物，目标格就不可见。你可以回到上方「移动范围 / A* / 视野」交互组件中切换到 **视野 FOV** 标签亲自测试这种视线遮挡效果。

不过，纯中心连线法在实战中有几个值得注意的边界细节：

1. **对称性问题**：有时 $A$ 能看到 $B$，反过来 $B$ 却看不到 $A$，原因是直线擦过了某个障碍物的边缘。可以在做微偏置时同时检测 `+ε` 和 `-ε` 两条线（任意一条没被挡就算可见，或者两条都没挡才算可见）。
2. **擦角与宽容视野**：中心连线法有时会显得过于严苛，玩家贴着墙角站立时觉得自己“明明应该看得到墙后一格”。更精细的做法包括**六边形阴影投射（Shadowcasting）**、**从源格 6 个顶点向目标格 6 个顶点发射多条射线**，或者直接在几何空间计算 2D 多边形可见区域。

---

## 十一、六边形坐标转像素（Hex to Pixel）

要真正把六边形画到屏幕上，就需要把网格坐标 $(q, r)$ 转成屏幕像素中心 $(x, y)$。

### 1. 轴坐标转像素

回想一下，轴坐标 $(q, r)$ 其实就是二维平面上的两个基向量线性组合：沿着 $q$ 轴走 1 格对应一个像素偏移向量，沿着 $r$ 轴走 1 格对应另一个像素偏移向量。写成矩阵乘法一目了然：

**尖顶（Pointy-top）**：

$$\begin{bmatrix} x \\ y \end{bmatrix} = \text{size} \times \begin{bmatrix} \sqrt{3} & \frac{\sqrt{3}}{2} \\ 0 & \frac{3}{2} \end{bmatrix} \begin{bmatrix} q \\ r \end{bmatrix}$$

```python
def pointy_hex_to_pixel(hex):
    x = size * (sqrt(3) * hex.q + sqrt(3) / 2 * hex.r)
    y = size * (3.0 / 2 * hex.r)
    return Point(x, y)
```

**平顶（Flat-top）**：

$$\begin{bmatrix} x \\ y \end{bmatrix} = \text{size} \times \begin{bmatrix} \frac{3}{2} & 0 \\ \frac{\sqrt{3}}{2} & \sqrt{3} \end{bmatrix} \begin{bmatrix} q \\ r \end{bmatrix}$$

```python
def flat_hex_to_pixel(hex):
    x = size * (3.0 / 2 * hex.q)
    y = size * (sqrt(3) / 2 * hex.q + sqrt(3) * hex.r)
    return Point(x, y)
```

如果地图原点不在画布的 `(0, 0)`，最后给 `x` 和 `y` 加上原点偏移 `(origin.x, origin.y)` 即可。如果你想做透视压扁效果（类似 2.5D 等轴测视角），把统一的 `size` 拆成 `size_x` 和 `size_y` 两个缩放系数就能直接支持非正六边形。

### 2. 偏移坐标转像素

```python
# odd-r（尖顶）
def oddr_offset_to_pixel(hex):
    x = size * sqrt(3) * (hex.col + 0.5 * (hex.row & 1))
    y = size * 3.0 / 2 * hex.row
    return Point(x, y)

# even-r（尖顶）
def evenr_offset_to_pixel(hex):
    x = size * sqrt(3) * (hex.col - 0.5 * (hex.row & 1))
    y = size * 3.0 / 2 * hex.row
    return Point(x, y)

# odd-q（平顶）
def oddq_offset_to_pixel(hex):
    x = size * 3.0 / 2 * hex.col
    y = size * sqrt(3) * (hex.row + 0.5 * (hex.col & 1))
    return Point(x, y)

# even-q（平顶）
def evenq_offset_to_pixel(hex):
    x = size * 3.0 / 2 * hex.col
    y = size * sqrt(3) * (hex.row - 0.5 * (hex.col & 1))
    return Point(x, y)
```

### 3. 双倍坐标转像素

```python
# double-width（尖顶）
def doublewidth_to_pixel(hex):
    x = size * sqrt(3) / 2 * hex.col
    y = size * 3.0 / 2 * hex.row
    return Point(x, y)

# double-height（平顶）
def doubleheight_to_pixel(hex):
    x = size * 3.0 / 2 * hex.col
    y = size * sqrt(3) / 2 * hex.row
    return Point(x, y)
```

---

## 十二、像素转六边形（Pixel to Hex）

当玩家用鼠标点击或手指触摸屏幕上的点 $(x, y)$ 时，如何瞬间算出点中了哪个六边形？

传统教程里常见的做法有两种：要么先算出大概的矩形区域再拿三角斜率分类讨论，要么画一张离线颜色索引图（Hit-test Texture）查像素颜色。这些做法在缩放、旋转或非整数尺寸下都很麻烦。

用线性代数，这件事优雅得多：**把上一节的 2×2 变换矩阵直接求逆，得到精确的浮点轴坐标 $(q, r)$，然后调用 `axial_round`（内部走 `cube_round`）吸附到最近的整数六边形即可。**

**尖顶（Pointy-top）**：

$$\begin{bmatrix} q \\ r \end{bmatrix} = \frac{1}{\text{size}} \begin{bmatrix} \frac{\sqrt{3}}{3} & -\frac{1}{3} \\ 0 & \frac{2}{3} \end{bmatrix} \begin{bmatrix} x \\ y \end{bmatrix}$$

```python
def pixel_to_pointy_hex(point):
    q = (sqrt(3) / 3 * point.x - 1.0 / 3 * point.y) / size
    r = (2.0 / 3 * point.y) / size
    return axial_round(Hex(q, r))
```

**平顶（Flat-top）**：

$$\begin{bmatrix} q \\ r \end{bmatrix} = \frac{1}{\text{size}} \begin{bmatrix} \frac{2}{3} & 0 \\ -\frac{1}{3} & \frac{\sqrt{3}}{3} \end{bmatrix} \begin{bmatrix} x \\ y \end{bmatrix}$$

```python
def pixel_to_flat_hex(point):
    q = (2.0 / 3 * point.x) / size
    r = (-1.0 / 3 * point.x + sqrt(3) / 3 * point.y) / size
    return axial_round(Hex(q, r))
```

如果地图做了平移、缩放或整体旋转，只要在代入上述公式之前，先把鼠标像素坐标减去网格原点并乘以对应的逆变换即可。

<HexGridDemo mode="pixel" />

---

## 十三、浮点取整（Rounding to Nearest Hex）

在直线绘制（`cube_linedraw`）和像素拾取（`pixel_to_hex`）里，我们都依赖一个核心小函数：`cube_round`。它负责把一个满足 $q_{\text{frac}} + r_{\text{frac}} + s_{\text{frac}} = 0$ 的浮点立方体坐标，精确归约到离它最近的整数六边形坐标。

为什么不能简单地对三个分量分别 `round()`？

举个例子：假设浮点坐标是 $(0.4, 0.4, -0.8)$，三者之和正好为 $0$。如果各自四舍五入，会得到 $(0, 0, -1)$，总和变成了 $-1$，已经脱离了 $q + r + s = 0$ 的六边形平面！

修正方法非常干脆：**分别算出三个分量四舍五入后的误差绝对值，找出误差最大的那一个，丢弃它的四舍五入结果，改用另外两个分量反推出来。**

```python
def cube_round(frac):
    q = round(frac.q)
    r = round(frac.r)
    s = round(frac.s)

    q_diff = abs(q - frac.q)
    r_diff = abs(r - frac.r)
    s_diff = abs(s - frac.s)

    if q_diff > r_diff and q_diff > s_diff:
        q = -r - s
    elif r_diff > s_diff:
        r = -q - s
    else:
        s = -q - r

    return Cube(q, r, s)

def axial_round(hex):
    return cube_to_axial(cube_round(axial_to_cube(hex)))
```

这背后有严密的几何证明：误差最大的那个分量正是因为最接近“半整数”边界才最容易舍入出错，用另外两个更可靠的分量反推它，数学上等价于在 $q + r + s = 0$ 平面上寻找欧氏距离最近的网格点（即六边形泰森多边形 / Voronoi 区域划分）。

---

## 十四、地图存储（Map Storage）

很多开发者迟迟不敢用轴坐标，主要顾虑是：“矩形二维数组怎么存斜着的轴坐标？”其实只需要做一次简单的索引平移，就能把各种常见地图形状紧凑地塞进二维数组。

### 1. 哈希表（最通用）

在原型阶段，或者当地图是不规则形状（例如浮空岛、地牢房间、带大量空洞的星图）时，直接用哈希表（Python 的 `dict`、JavaScript 的 `Map`、C++ 的 `unordered_map`）以 `(q, r)` 为键存储地块数据是最省心的选择，读写时间复杂度都是 $O(1)$。

### 2. 紧凑二维数组（按地图形状分类）

如果对内存连续性和遍历速度有极高要求，可以按地图外轮廓选择对应的数组映射：

- **平行四边形地图**（$q \in [q_1, q_2], r \in [r_1, r_2]$）：直接平移原点即可，零浪费：
  `array[r - r1][q - q1]`
- **正三角形地图**（$0 \le q \le N, 0 \le r \le N - q$）：用不规则二维数组（锯齿数组），第 `r` 行长度为 `N + 1 - r`，零浪费。
- **正六边形地图**（半径为 $N$，中心在 $(0, 0)$）：
  - 简单写法：开一个 $(2N + 1) \times (2N + 1)$ 的方阵，访问 `array[r + N][q + N]`。大约浪费四个角落的 25% 空间，但索引极其简单。
  - 零浪费写法：把每一行左对齐压缩，第 `r` 行的列索引改为 `q + N + min(0, r)`。
- **矩形地图**（例如经典的策略游戏大地图）：
  - 尖顶矩形地图中，第 `r` 行的 `q` 范围会随着 `r` 增大向左偏移，只要存 `array[r][q + floor(r / 2)]` 即可把所有有效格子拉成严丝合缝的矩形二维数组。仔细一看，这正是前面讲过的偏移坐标转换公式！

换句话说：**运行时照样全面使用轴坐标写算法，只在读写二维数组存储槽位时加上一行偏移映射。** 这样既享有最干净的算法代码，又保有零浪费的连续内存。

---

## 十五、环形回绕地图（Wraparound Maps）

像《文明》（Civilization）这样的星球战略游戏，玩家一路往东走最终会回到地球另一端。在六边形地图上实现无缝回绕，取决于地图的整体形状：

### 1. 矩形地图回绕

- **仅东西方向回绕（圆柱体，最常见）**：使用偏移坐标（例如尖顶 `odd-r`），只要地图高度 `height` 为任意值、宽度 `width` 固定，左右边界就可以无缝拼接（`col = col % width`）。注意如果改为南北回绕（平顶左右或尖顶上下），为了保证奇偶行交错对齐，回绕方向上的格子数必须是**偶数**。
- **东西与南北同时回绕（甜甜圈 / 环面）**：要求长宽两个方向在错位维度上均为偶数。

### 2. 六边形大地图回绕

如果你的整张地图本身是一个半径为 $N$ 的大六边形，同样可以实现无缝拼接！大六边形可以像普通小六边形一样紧密铺满整个平面，围绕在中心大六边形周围的 6 个镜像副本中心坐标分别是：

- $(2N + 1,\; -N,\; -N - 1)$
- 以及将这个向量连续顺时针旋转 $60^\circ$ 得到的其余 5 个中心点。

每当一个单位走出中心大六边形的范围（到原点距离 $> N$），只要判断它落进了 6 个镜像副本中的哪一个，减去对应的镜像中心坐标，它就会瞬间无痕“传送”回中心大地图的另一侧。

---

## 十六、寻路（Pathfinding）

对于广度优先搜索（BFS）、Dijkstra 以及 A* 寻路算法而言，网格究竟是正方形、六边形还是任意拓扑图，**算法主干代码完全不需要改动**。

把六边形网格接入标准 A* 寻路，只需要替换两个极小的接口：

1. **邻居生成函数**：把上下左右 4 邻居换成六边形的 `cube_neighbor(hex, 0..5)` 6 邻居。
2. **启发式估价函数 $h(a, \text{goal})$**：直接用 `cube_distance(a, goal)` 乘以最小单步地形代价。因为 `cube_distance` 永远不会高估真实最短步数，它是一个严格可采纳（Admissible）的启发函数，能保证 A* 找到全局最优路径。

### 路径美观度小技巧（打破平局）

在开阔平地上，从 $A$ 到 $B$ 往往存在很多条步数完全相同的最短路径，朴素 A* 走出来的折线有时会先横走一大段再斜拐，看起来不够自然。可以在计算优先级 `f = g + h` 时给 `h` 加上一个极小的平局打破权重（例如目标连线的向量叉积绝对值 $\times 0.001$），让算法在多条等长路径中优先选择最贴近几何直线的那一条。

如果你想深入理解寻路与启发式搜索本身，可以继续阅读原作者的另一篇经典教程 [Introduction to A*](https://www.redblobgames.com/pathfinding/a-star/introduction.html)。

---

## 十七、延伸阅读与经典文献

这篇指南汇总了过去数十年里计算机图形学、信号处理与游戏开发社区关于六边形网格的精华成果。如果你想进一步查阅代码实现或原始论文，可以从以下几个入口深入：

- **配套实现指南**：Amit Patel 编写的 [Implementation of Hex Grids](https://www.redblobgames.com/grids/hexagons/implementation.html) 给出了完整的单元测试结构，并自动生成了 C++、C#、Java、JavaScript、Python、Haxe、Lua 等多种语言的参考代码库。
- **轴坐标的最早学术文献**：Luczak, E. & Rosenfeld, A. (1976), *Distance on a Hexagonal Grid*, IEEE Transactions on Computers（文中把轴坐标称为斜坐标系 *oblique coordinates*，把偏移坐标称为伪六边形网格 *pseudohexagonal grids*）。
- **立方体坐标与几何变换**：Her, Innchyn (1995), *Geometric Transformations on the Hexagonal Grid*, IEEE Transactions on Image Processing，系统推导了立方体坐标下的取整、镜像、缩放、错切与旋转。
- **六边形信号处理与图像采样**：Mersereau (1979), *The processing of hexagonally sampled two-dimensional signals*；Snyder, Qi & Sander, *Coordinate system for hexagonal pixels*；以及专著 *Hexagonal Image Processing*（Springer）。
- **网格纸打印**：手推算法时可以在 [Incompetech Hexagonal Graph Paper](https://incompetech.com/graphpaper/hexagonal/) 导出自定义尺寸的六边形坐标纸 PDF。
