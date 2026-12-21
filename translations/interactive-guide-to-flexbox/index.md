---
title: CSS Flexbox 交互式指南
date: 2026-12-21
category: 译文
tags:
  - JoshWComeau
  - CSS
  - Flexbox
  - 译文
  - 前端开发
description: Josh W. Comeau 最受好评的 CSS Flexbox 心智模型教程。用“烤肉串与牙签香肠”拆解主轴与交叉轴，讲透理想尺寸、flex-grow / flex-shrink / flex-basis、最小尺寸陷阱、auto margin 与 flex-wrap，并内置 8 组可拖拽交互演示。
---

# CSS Flexbox 交互式指南

> 原文：[An Interactive Guide to Flexbox in CSS](https://www.joshwcomeau.com/css/interactive-guide-to-flexbox/) · 作者：Josh W. Comeau

![CSS Flexbox 交互式指南插画](/images/interactive-guide-to-flexbox/cover.webp)

Flexbox 是一种威力惊人的布局模式。只要**真正理解**它的运转机制，我们就能搭建出自动响应容器变化的动态布局，让元素自己重新排兵布阵。

先来看个例子，拖动下面滑块试试看：

<FlexboxDemo mode="four-layouts" />

这个演示受 Adam Argyle 经典的 [「一份代码换四种布局（4 layouts for the price of 1）」](https://codepen.io/argyleink/pen/LYEegOO) 启发。**它没有写任何一行媒体查询（Media Query）或容器查询（Container Query）。** 它没有硬编码死板的断点，而是纯粹依靠流式弹性原则，让布局自然地流动重组。

核心 CSS 只有短短十几行：

```css
form {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 16px;
}
.name {
  flex-grow: 1;
  flex-basis: 160px;
}
.email {
  flex-grow: 3;
  flex-basis: 200px;
}
button {
  flex-grow: 1;
  flex-basis: 80px;
}
```

我记得以前撞见这类演示时，整个人都看呆了。我明明学过 Flexbox 的基础，可这几行代码简直像变魔术一样！

**在这篇文章里，我想帮你重塑对 Flexbox 的心智模型。** 我们会逐一拆解这些属性，一步步建立起对 Flexbox 布局算法的直觉。不管你是 CSS 新手，还是已经写了多年 Flexbox 的老手，我打赌你都会收获不少新启发。

我们开始吧！

---

## 一、初识 Flexbox

CSS 由许多套彼此独立的布局算法组成，官方称它们为「布局模式（Layout Modes）」。每一种布局模式都像 CSS 内部的一门独立小语言。默认开启的是**流式布局（Flow Layout）**，只要把父容器的 `display` 改成 `flex`，就能切换到 Flexbox 模式。

**每一种布局算法都是为了解决特定问题而设计的。** 默认的「流式布局」是为电子文档量身打造的，说白了就是一套 **Microsoft Word 排版算法**：标题和段落像积木一样竖着堆叠成块，文字、链接、图片则老老实实地嵌在这些段落里。

**那 Flexbox 是用来解决什么问题的？** Flexbox 专为「把一组元素排成一行或一列」而生，并赋予我们对这组元素的**分布与对齐**极高的掌控力。正如名字里的 Flex（弹性）所暗示的，它的灵魂在于**灵活**：我们可以精细控制元素何时放大、何时收缩、多余的空间如何分摊。

当你给父容器写下 `display: flex`，就创建了一个「弹性格式化上下文（Flex Formatting Context）」，默认情况下，它的所有直接子元素都会立刻交由 Flexbox 算法来排布。

---

## 二、主轴方向（flex-direction）

前面说过，Flexbox 负责把元素排成一行或一列。默认状态下，子元素会横向并排站成一行，但只要改一下 `flex-direction`，就能一键翻成竖向一列：

<FlexboxDemo mode="direction" />

当 `flex-direction: row` 时，**主轴（Primary Axis）**从左往右水平延伸；一旦切换成 `flex-direction: column`，主轴就变成从上往下竖直延伸。

**在 Flexbox 的世界里，一切规则都挂钩在主轴上。** 算法根本不在乎「上下还是左右」，也不在乎「行还是列」，它所有的计算都只认两根轴：**主轴**，以及和主轴垂直的**交叉轴（Cross Axis）**。

这个设计非常巧妙。只要吃透了这套规则，我们在横向布局和纵向布局之间切换时，所有属性都会自动跟着旋转适配。

在默认情况下，子元素遵循两条铁律：

1. **主轴方向**：所有子元素挤在容器的**起始端（start）**。
2. **交叉轴方向**：所有子元素**拉伸（stretch）**铺满整个容器的交叉轴尺寸。

这两条默认规则画出来就是下面这样：

![横向主轴 row 与纵向主轴 column 的默认规则](/images/interactive-guide-to-flexbox/flex-row.svg)

![纵向主轴 column 的默认规则](/images/interactive-guide-to-flexbox/flex-column.svg)

---

## 三、对齐方式（Alignment）

想调整子元素在**主轴**上的排布，用的是 `justify-content` 属性。沿着主轴思考时，我们通常不会去想「怎么单独对齐某一个子元素」，而是思考**「如何分配这一整组元素的位置」**：你可以把它们打包靠在一起（`flex-start`、`center`、`flex-end`），也可以把它们拉开间距铺开（`space-between`、`space-around`、`space-evenly`）。

**到了交叉轴，画风就不太一样了。** 我们用的是 `align-items` 属性。有意思的是，`align-items` 虽然也支持 `flex-start`、`center`、`flex-end`，却没有 `space-between` 这一类选项，反而多了 `stretch` 和 `baseline`。

为什么两个方向的选项不完全一样？揭开这个谜底前，还得先请出另一个对齐属性：**`align-self`**。

与写在父容器上的 `justify-content` 和 `align-items` 不同，`align-self` 写在**单个子元素**上，用来单独修改某个元素在交叉轴上的对齐方式。事实上，`align-items` 和 `align-self` 干的是完完全全同一件事，`align-items` 只是个语法糖，相当于帮所有子元素批量设了一遍 `align-self`。

你可以在下面亲手试一试这三个属性的配合：

<FlexboxDemo mode="align" />

但你可能马上就注意到一个奇怪的缺口：**CSS 里有 `align-self`，为什么没有 `justify-self`？**

### Content 与 Items 的真正区别

学到这里，Flexbox 的命名看起来似乎挺随意的：为什么是 `justify-content` 和 `align-items`，而不是 `justify-items` 或 `align-content`？为什么偏偏少了个 `justify-self`？

**这些问题直指 Flexbox 最核心、也最容易被误解的设计逻辑。** 让我打个比方来解释。

在 Flexbox 里，所有子元素沿着主轴排成一排，我可以拿一根签子水平地把**所有子元素串在一起**，就像一串烤肉串（Kebab / Souvlaki）：

![烤肉串比喻：主轴像一根签子把所有元素串在同一条线上](/images/interactive-guide-to-flexbox/souvlaki-labeled.webp)

而交叉轴完全不同。沿着交叉轴画一条垂直线，它每次只会穿过**单独一个**子元素。这不像一整串烤肉，更像一盘各自插着独立牙签的小香肠：

![牙签香肠比喻：交叉轴上每个元素各自拥有独立的移动轨道](/images/interactive-guide-to-flexbox/bunched-wieners-fixed-outline.webp)

这两者的差别非常大：

- 沿着交叉轴（各自插着牙签的小香肠），**每个元素都可以沿着自己的签子上下滑动，完全不会撞到旁边的兄弟**。
- 可沿着主轴（串在同一根长签子上的烤肉），**中间那块肉根本没法单独往左滑到头，因为旁边已经挡着另一块肉了！**

这就是主轴和交叉轴最根本的差异：在交叉轴上，每个元素各自为政；在主轴上，你只能把它们当成**一整组**来统筹分配。

**这也正是为什么没有 `justify-self`！** 如果让中间那块肉写一句 `justify-self: flex-start`，它该去哪儿？最左边那块肉已经在那儿占着坑了啊！

带着这个画面，再回头看那四个让人头晕的英文词，瞬间就全通透了：

- **`justify`**：沿着**主轴**定位。
- **`align`**：沿着**交叉轴**定位。
- **`content`**：一整组可以被整体分配间距的「内容群」。
- **`items`**：可以各自独立移动位置的「单个元素」。

所以：沿着主轴统筹分配整组元素，叫 **`justify-content`**；沿着交叉轴逐个对齐单个元素，叫 **`align-items`**（以及单项覆盖的 **`align-self`**）。

至于 **`align-content`**，它在 Flexbox 里其实是存在的！我们等会儿讲到 `flex-wrap` 多行折行时，就会明白它为什么需要出场。

---

## 四、理想尺寸（Hypothetical Size）

接下来聊一个让我对 Flexbox 豁然开朗的瞬间。

假设我写了这么一段 CSS：

```css
.flex-wrapper {
  display: flex;
}
.item {
  width: 2000px;
}
```

如果把一个 `.item` 放在普通文档流里，再把另一个一模一样的 `.item` 放进 `.flex-wrapper` 里，两个元素写了完全相同的 `width: 2000px`，结果会一样宽吗？

**不会！**

差别就在于**布局模式**。在默认的流式布局（Flow Layout）里，`width: 2000px` 是一道**硬性死命令**，哪怕撑爆屏幕边界、逼出横向滚动条，它也要老老实实画出 2000 像素宽。

但在 Flexbox 行容器里，`width` 的性质变了，它更像是一个**「温和的建议」**，而不是死命令。

CSS 规范给这个概念起了个很贴切的名字：**理想尺寸（Hypothetical Size）**。意思是「在一个海阔天空、没有任何空间限制的乌托邦世界里，这个元素**本来希望**拥有的尺寸」。

可惜现实世界总有限制。既然父容器根本塞不下 2000px 宽的子元素，Flexbox 就会自动把子元素压缩到刚好能塞进去的大小。这就是 Flexbox 的哲学：弹性流动，顺应容器的现实约束。

---

## 五、伸展与收缩（Growing & Shrinking）

想要真正驾驭 Flexbox 的弹性，必须吃透三个核心属性：**`flex-basis`、`flex-grow`、`flex-shrink`**。

### 1. flex-basis

老实说，我有很长一段时间完全没搞懂 `flex-basis` 到底是干嘛的。

**说穿了非常简单：** 在横向排布（`row`）的 Flexbox 里，`flex-basis` 和 `width` 干的是同一件事；在纵向排布（`column`）的 Flexbox 里，`flex-basis` 和 `height` 干的是同一件事。

前面提到，Flexbox 里所有属性都追随主轴旋转。可 `width` 和 `height` 这两个老属性不听指挥，就算你把 `flex-direction` 从 `row` 翻成 `column`，`width` 依然只管水平宽度。于是 Flexbox 规范专门造了一个跟着主轴走的通用尺寸属性 `flex-basis`，专门用来设定子元素沿**主轴方向**的「理想尺寸」。

和 `width` 一样，`flex-basis` 也只是一个建议，空间不够时大家依然会互相妥协。

### 2. flex-grow

默认情况下，Flexbox 里的元素只占据自己内容所需的舒适尺寸，容器里常常会剩出一大块空白。`flex-grow` 决定的就是：**这块多出来的剩余空间该分给谁？**

- `flex-grow` 的默认值是 `0`，意思是「默认不膨胀」，想要谁去吃掉剩余空间，必须显式开启。
- 如果**多个子元素**都设置了 `flex-grow`，剩余空间会按它们的 `flex-grow` 数值**按比例瓜分**。比如两项分别是 `1` 和 `2`，剩余空间就会分成 `1 + 2 = 3` 份，第一项拿 1/3，第二项拿 2/3。

动手调调下面这两项的 `flex-basis` 和 `flex-grow` 感受一下：

<FlexboxDemo mode="grow-basis" />

### 3. flex-shrink

前面聊的都是「容器太宽、空间有富余」的情况。可反过来，如果**子元素加起来比容器还宽**怎么办？

假设容器里有两项，理想尺寸（`flex-basis`）分别是 `250px` 和 `250px`，加起来需要 `500px`。现在我们把容器压窄到 **`400px`**，凭空少了 `100px`，出现了 **`100px` 的空间赤字**。

**`flex-shrink` 决定的就是：这笔 `100px` 的赤字，每个子元素按什么比例来分摊？**

- 默认状态下，每个子元素的 `flex-shrink` 都是 `1`，所以两项各出 1/2，每人让出 `50px`，双双从 `250px` 缩到 `200px`。
- 如果把第一项调成 `flex-shrink: 3`，总权重变成 `3 + 1 = 4`，第一项就要承担 3/4 的赤字（让出 `75px`，缩到 `175px`），第二项只需承担 1/4（让出 `25px`，缩到 `225px`）。

注意，绝对数值本身没有意义，真正起作用的是**比例**。两项都设为 `1` 和两项都设为 `1000`，算出来的结果分毫不差。

我后来对 `flex-shrink` 有过一次顿悟：**它其实就是 `flex-grow` 的镜像反面。** 它们是同一枚硬币的两面：

- `flex-grow`：当子元素总和**小于**容器时，决定**多余空间怎么分**。
- `flex-shrink`：当子元素总和**大于**容器时，决定**空间赤字怎么扣**。

这意味着**这两个属性永远不可能同时生效**。有剩余空间时，`flex-shrink` 毫无作用；空间吃紧时，`flex-grow` 完全歇菜。就像两个互不相干的平行世界，你此刻要么待在「富余世界」，要么待在「赤字世界」。

### 4. 阻止收缩（`flex-shrink: 0`）

有些元素我们打死也不想让它变形，比如导航条里的 SVG 图标、头像圆球。如果忘了处理，容器一挤，圆球立刻会被压成难看的椭圆。

解决办法只有一行代码：**给不想收缩的元素加上 `flex-shrink: 0`**。这就等于告诉 Flexbox 算法：「我退出赤字分摊，我的 `width` / `flex-basis` 是不可侵犯的硬底线！」

下面这个组件里，你可以切换两个标签，同时体验「赤字按比例分摊」和「给圆球加上 `flex-shrink: 0` 防止压扁」：

<FlexboxDemo mode="shrink" />

---

## 六、最小尺寸陷阱（The Minimum Size Gotcha）

接下来要讲的这一点极其重要，它很可能是整篇文章里最能帮你救火的实战知识！

想象你在做一个电商网站的弹性搜索栏：左边是一个自适应宽度的 `<input>` 输入框，右边是一个固定宽度的「搜索」按钮。明明输入框默认的 `flex-shrink` 是 `1`，可当你把窗口拖窄到一定程度时，**输入框居然拒绝继续变窄，直接撑破容器溢出了！**

**到底为什么？**

因为除了「理想尺寸（Hypothetical Size）」之外，Flexbox 算法心里还藏着另一道底线：**最小尺寸（Minimum Size）**。

**Flexbox 宁愿让内容溢出容器，也绝不把一个子元素压缩到它的最小尺寸以下，不管你把 `flex-shrink` 调到 `9999` 都没用！**

- 对于表单里的文本输入框 `<input>`，浏览器默认给它塞了一个 `170px ~ 200px` 的固有最小宽度。
- 对于装满文字的普通盒子，它的默认最小宽度等于里面**最长的那个不可折行单词的长度**（比如英文里的 `sesquipedalian`）。

**好消息是，破局只要一行代码：** 直接给那个倔强的 Flexbox 子元素加上 **`min-width: 0px`**（在纵向列布局里则对应 `min-height: 0px`）。

加上 `min-width: 0px` 就等于亲手覆盖了 Flexbox 内置的默认最小宽度，允许子元素毫无顾忌地收缩下去。不信你在下面亲自把容器拖窄试试：

<FlexboxDemo mode="min-width" />

---

## 七、间距（gap）与自动外边距（Auto Margins）

### 1. gap

近年来 Flexbox 最让人拍手称快的升级，非 `gap` 属性莫属。它直接在子元素**两两之间**均匀撑开缝隙，外侧边缘干干净净，再也不用写丑陋的 `:not(:last-child) { margin-right: 16px }` 了。早在 2021 年初，所有现代浏览器就已全面支持 Flexbox 的 `gap`。

### 2. 自动外边距（`margin: auto`）

另一个从 Flexbox 诞生第一天就存在、却常常被忽略的神技，是 `margin: auto`。

前面我们看到，`flex-grow` 可以把容器里的剩余空间全吞掉并加到元素自身宽度上。**而 `margin: auto` 同样会贪婪地吞掉所有剩余空间，只不过是把这些空间全塞进外边距里！**

这让我们能像操控资源一样，把空白精准地塞到任何两个元素之间。最经典的用法就是顶部导航栏：左边放 Logo，右边放一排链接，只需短短几行 CSS：

```css
ul {
  display: flex;
  gap: 12px;
}
li.logo {
  margin-right: auto;
}
```

给第一个元素（Logo）加上 `margin-right: auto`，所有剩余空间就会像一块强力弹簧一样全部挤在 Logo 和第二个菜单项之间。打开浏览器开发者工具，你能清清楚楚看到那块橙色的外边距区域：

![Chrome DevTools 中 margin-right: auto 占据全部剩余空间的示意图](/images/interactive-guide-to-flexbox/margin.webp)

你也可以在下面的交互导航栏里点点开关，感受 `gap` 与 `margin: auto` 的威力：

<FlexboxDemo mode="spacing" />

当然，实现左右分布也可以把右侧链接单独再包一层 `<div>`，或者给第一项加 `flex-grow`。但我个人格外喜欢 `margin: auto`，它把多余的空间当成一份显式资产，清清楚楚地指明「这块空白归这里」。

---

## 八、多行折行（Wrapping）与 align-content

呼，前面已经啃下了不少硬骨头，现在只剩最后一个重磅概念：**`flex-wrap`**。

到目前为止，所有子元素都死守在同一行或同一列里。只要给父容器加上 `flex-wrap: wrap`，一旦一行塞不下，超出空间的子元素就不会再苦苦被压缩到理想尺寸以下，而是大方地折到下一行。

在大多数严格的二维网格场景里，CSS Grid 通常是更合适的工具，但 `Flexbox + flex-wrap` 依然有自己的拿手好戏，比如经典的「解构松饼（Deconstructed Pancake）」布局：宽屏下三张卡片并排一行，中屏下两张在上、一张在下自动撑满。

**不过等等！多出好几行以后，我们前面那个「烤肉串 vs 牙签香肠」的比喻还成立吗？**

一旦开启 `flex-wrap: wrap`，一根签子再也没法串起所有元素了。实际上，**每一行都变成了各自独立的小型 Flex 容器**，不再是一根大烤串，而是好几根彼此平行的烤肉串：

![多行折行比喻：每一行各自成为一根独立的烤肉串](/images/interactive-guide-to-flexbox/multiple-souvlaki.webp)

这立刻引出一个关键问题：现在交叉轴上同时穿过**两行**烤肉串，那么 `align-items` 和 `align-content` 分别管什么？

动手拉窄下面这个容器触发折行，分别切换 `align-items` 和 `align-content`，答案一目了然：

<FlexboxDemo mode="wrap" />

总结一下刚才发生的事：

- `flex-wrap: wrap` 把子元素折成了多行。
- 在**每一行内部**，`align-items` 依然控制单个元素在当前行隐形盒子里的上下位置。
- 把镜头拉远，整个容器里现在躺着**一整组行**，交叉轴穿过了多行，行与行之间不能各自乱跑，必须作为一组整体分配。套回前面那套命名词典：**交叉轴（`align`）+ 整组内容（`content`）= `align-content`**！

这就是 `align-content` 存在的全部意义，也恰好补上了那张 2×2 拼图的最后一块。

---

## 九、拆解开篇的「一码四布」魔术

走完这一整趟旅程，回头再看文章最开头那个**零媒体查询、一套代码自动变出四种布局**的表单，是不是觉得魔法一下子全被看穿了？

```css
form {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}
.name {
  flex-grow: 1;
  flex-basis: 120px;
}
.email {
  flex-grow: 3;
  flex-basis: 170px;
}
button {
  flex-grow: 1;
  flex-basis: 70px;
}
```

我们来逐行拆解算法在背后干了什么：

1. **为什么能自动折行成 4 种形态？** 因为三个元素各自定下了自己的 `flex-basis`（理想底宽：`120px`、`170px`、`70px`），外加父容器开了 `flex-wrap: wrap`。只要容器够宽（超过三者底宽加间距），三者排成 1 行；容器略微收窄放不下按钮，按钮自动掉到第 2 行；再窄一点放不下邮箱，邮箱和按钮一起组成第 2 行；极窄屏幕下放不下任何两项，三者自动竖排成 3 行。
2. **为什么每次折行后都能严丝合缝铺满整行？** 因为三者都开启了 `flex-grow`！无论哪一行剩出了多少空白，留在这行里的元素都会按权重把空白吃干抹净。
3. **为什么邮箱框总是比姓名框宽得多？** 因为邮箱设了 `flex-grow: 3`，而姓名和按钮都是 `flex-grow: 1`。在同行瓜分剩余空间时，邮箱一口气拿走了 3/5 的多余宽度，视觉比例自然舒服。
4. **为什么提交按钮乖乖贴在底部、和输入框齐平？** 因为姓名和邮箱上方都带着文字标签（`<label>`），高度比按钮高出一截，父容器的 `align-items: flex-end` 正好把矮一点的按钮压到底部对齐！

---

## 写在最后

我想先替你点个赞：这篇教程信息量非常密集。如果你以前只把 Flexbox 当成「写两行 `justify-content: center` 居中用的工具」，现在脑子里大概正在嗡嗡作响。

就像 CSS 里的许多特性一样，Flexbox 入门看起来简单，稍微深入一点复杂度就会陡增。很多开发者因此早早撞上瓶颈，总觉得 CSS 像一座随时会断的破吊桥，出了样式错乱只能去 StackOverflow 上盲目复制几段代码碰运气。

但真相是，**CSS 其实是一门极其严密、自洽的语言**。我们觉得它「玄学」，往往是因为脑子里的心智模型缺了几块关键拼图。一旦花时间把这套布局规则真正理顺，所有的现象都会瞬间严丝合缝，写 CSS 也会变成一件非常畅快的事。
