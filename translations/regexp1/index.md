---
title: "正则表达式匹配本可以既简单又飞快"
date: 2026-12-31
category: 译文
tags:
  - Russ Cox
  - 译文
  - 正则表达式
  - 编译原理
  - 算法
description: "同样是匹配一个 29 字符的字符串，Perl 需要超过 60 秒，而 400 行 C 代码实现的 Thompson NFA 只需 20 微秒，快出一百万倍。拉斯·考克斯经典长文，从有限自动机、NFA 模拟、按需构建 DFA 到现实正则特性，彻底讲透正则表达式引擎的快与慢。"
---

# 正则表达式匹配本可以既简单又飞快

> 原文：[Regular Expression Matching Can Be Simple And Fast (but is slow in Java, Perl, PHP, Python, Ruby, ...)](https://swtch.com/~rsc/regexp/regexp1.html) · 作者：Russ Cox · 发布时间：2007年1月

![正则表达式匹配本可以既简单又飞快](/images/regexp1/cover.webp)

## 引言

这是一个关于两种正则表达式匹配实现路线的故事。其中一种被广泛用在许多主流语言的标准解释器里，包括 Perl；另一种只出现在少数地方，最典型的是大多数 `awk` 和 `grep` 的实现。可这两种路线的性能表现天差地别：

![Perl 匹配耗时曲线](/images/regexp1/grep3p.webp)

![Thompson NFA 匹配耗时曲线](/images/regexp1/grep4p.webp)

*用 `a?`<sup>n</sup>`a`<sup>n</sup> 匹配 `a`<sup>n</sup> 所需的时间对比*

这里我们用上标表示字符串重复，比如 `a?`<sup>3</sup>`a`<sup>3</sup> 是 `a?a?a?aaa` 的简写。上面两张图画的，正是两种算法用正则表达式 `a?`<sup>n</sup>`a`<sup>n</sup> 去匹配字符串 `a`<sup>n</sup> 时花掉的时间。

注意看：Perl 匹配一个区区 29 个字符的字符串，竟然花了超过 **60 秒**。而另一种叫 Thompson NFA（原因后文揭晓）的做法，只用了 **20 微秒**。没写错单位：Perl 那张图的纵轴单位是**秒**，Thompson NFA 这张图的纵轴单位是**微秒**。==在一个只有 29 个字符的小字符串上，Thompson NFA 比 Perl 快了一百万倍。==而且这个趋势还会一路延续下去：面对 100 个字符的字符串，Thompson NFA 跑完不到 200 微秒，而 Perl 需要超过 $10^{15}$ 年。（Perl 只是用这套算法的众多流行程序里最显眼的一个；换成 Python、PHP、Ruby 或其他许多语言，画出来的曲线也一样惨烈。后文有更详尽的多引擎对比图。）

光看这两张图可能有点难以置信：也许你平时用过 Perl，从没觉得正则匹配有多慢。事实上，大多数时候 Perl 的正则确实够快。但正如曲线所示，我们完全可以写出所谓的“病态”正则表达式，让 Perl 慢到令人发指；反过来，==对 Thompson NFA 实现而言，压根不存在任何“病态”正则表达式。==把两张图摆在一起，任谁都会脱口而出一个问题：“那 Perl 干嘛不用 Thompson NFA 呢？”它完全可以用，也应该用，而这正是本文要讲清楚的事。

从历史上看，正则表达式曾是计算机科学里“好理论催生好程序”的光辉典范。它最初由理论学者提出，本是一种简洁的计算模型，肯·汤普森（Ken Thompson）在为 CTSS 系统编写文本编辑器 QED 时，把它带进了程序员的世界。丹尼斯·里奇（Dennis Ritchie）紧随其后，也在自己为 GE-TSS 写的 QED 里加入了正则。后来汤普森和里奇联手创造了 Unix，顺理成章把正则表达式也带了进去。到 1970 年代末，正则表达式已经成为 Unix 版图上的核心基石，活跃在 `ed`、`sed`、`grep`、`egrep`、`awk` 和 `lex` 等一众经典工具里。

可到了今天，正则表达式却反过来成了“无视好理论酿出烂程序”的典型反面教材。如今最流行的那些编程语言自带的正则引擎，居然比三十年前老 Unix 工具里的实现还要慢上几个数量级。

本文将重温那套扎实的好理论：正则表达式、有限自动机，以及肯·汤普森在 1960 年代中期发明的正则搜索算法。接着我们把理论落进代码，一步步展示如何用不到 400 行 C 代码实现汤普森算法，正是这份实现在上面把 Perl 打得落花流水，并且跑赢了 Perl、Python、PCRE 等更复杂的工业级引擎。文末我们还会讨论，现实世界里的主流正则引擎该如何把这套理论真正用起来。

## 正则表达式

正则表达式是一种用来描述“字符串集合”的记法。如果某个具体字符串落在这个集合里，我们就说这个正则表达式**匹配**了该字符串。

最简单的正则表达式就是单个普通字符。除了 `* + ? ( ) |` 这几个特殊元字符之外，每个字符都只匹配它自己。如果想匹配元字符本身，前面加反斜杠转义即可，比如 `\+` 匹配加号字符本身。

两个正则表达式可以通过“或（选择）”和“连接”拼成新的正则表达式：如果 $e_1$ 匹配 $s$，$e_2$ 匹配 $t$，那么 $e_1$ `|` $e_2$ 匹配 $s$ 或 $t$，而 $e_1 e_2$ 匹配拼接后的 $st$。

元字符 `*`、`+` 和 `?` 是重复运算符：$e_1$ `*` 匹配零个或多个（彼此可以不同的）符合 $e_1$ 的字符串序列；$e_1$ `+` 匹配一个或多个；$e_1$ `?` 匹配零个或一个。

运算符优先级从弱到强依次为：选择 `|`、连接、重复运算符。和算术表达式一样，可以用括号强制改变结合顺序。例如 `ab|cd` 等价于 `(ab)|(cd)`，`ab*` 等价于 `a(b*)`。

目前介绍的这套语法，是传统 Unix 工具 `egrep` 正则语法的子集，但它已经足以表达全部的**正则语言**。粗略来说，正则语言就是“只需从头到尾扫描一遍文本、且只占用固定大小内存就能完成匹配”的字符串集合。较新的正则引擎（以 Perl 及效仿者为代表）增加了[大量新运算符和转义序列](http://www.perl.com/doc/manual/html/pod/perlre.html)。这些扩展让正则表达式写起来更简短（有时也更晦涩），但通常并没有增强表达能力，绝大多数花哨写法都能展开成等价的传统长写法。

不过有一个常见扩展确实增加了表达能力，叫做**反向引用（backreferences）**。像 `\1` 或 `\2` 这样的反向引用，必须原封不动地匹配前面某个括号子表达式刚刚匹配到的内容：`(cat|dog)\1` 能匹配 `catcat` 和 `dogdog`，却不能匹配 `catdog` 或 `dogcat`。从形式语言理论来说，带反向引用的“正则表达式”其实已经不再是正则语言了。反向引用带来的额外威力代价高昂：在最坏情况下，人类目前已知的所有算法都只能靠指数级搜索硬扛，就像 Perl 正在做的那样。当然，Perl 等语言现在不可能砍掉反向引用功能，但在遇到不含反向引用的常规表达式（比如开头那个例子）时，它们完全可以切换成快得多的算法。本文聊的就是那些更快的算法。

## 有限自动机

描述字符串集合还有另一种方式：**有限自动机（finite automata）**，也常被称为状态机。下文我会交替使用“自动机”和“状态机”这两个词。

举个简单例子，下面这台状态机识别的正是正则表达式 `a(bb)+a` 匹配的所有字符串：

![识别 a(bb)+a 的 DFA](/images/regexp1/fig0.webp)

有限自动机在任何时刻都处于某一个状态里，图中用圆圈表示。（圆圈里的编号只是为了方便讲解，并不参与机器运转。）随着逐字读入字符串，机器会在状态之间跳转。这台机器有两个特殊状态：起始状态 $s_0$（用一条悬空箭头指向它）和匹配状态 $s_4$（画成双层圆圈）。

机器每次读入输入字符串里的一个字符，顺着标有该字符的箭头跳到下一个状态。假设输入字符串是 `abbbba`。读入第一个字符 `a` 时，机器从起始状态 $s_0$ 顺着 `a` 箭头跳到 $s_1$；接着顺次读入其余字符：`b` 到 $s_2$，`b` 到 $s_3$，`b` 到 $s_2$，`b` 到 $s_3$，最后读入 `a` 抵达 $s_4$：

![DFA 在输入 abbbba 上的执行过程](/images/regexp1/fig1.webp)

机器停在双圈匹配状态 $s_4$，所以匹配成功。如果停在非匹配状态，则匹配失败。如果在执行中途遇到某个输入字符、当前状态却没有对应箭头可走，机器就会提前终止并判失败。

上面这台机器叫做**确定性有限自动机（DFA）**，因为在任意状态下，每一个可能的输入字符最多只会指向一个新状态。但我们也可以造出需要“在多个候选下一状态里做选择”的机器。比如这台机器和上面那台完全等价，却不是确定性的：

![识别 a(bb)+a 的 NFA](/images/regexp1/fig2.webp)

它之所以非确定，是因为在状态 $s_2$ 读入 `b` 时，眼前有两条路：可以退回 $s_1$ 指望后面还有一对 `bb`，也可以往前走到 $s_3$ 指望后面立刻接上收尾的 `a`。由于机器不能偷看后面的字符，它压根不知道该选哪条路。在这种场合下，理论家想出了一个妙招：==干脆假设这台机器“每次都能蒙对”。==这类机器叫做**非确定性有限自动机（NFA）**。只要存在至少一条路线能让 NFA 读完字符串并最终走到匹配状态，就算匹配成功。

有时为了方便，我们还会允许 NFA 拥有不对应任何输入字符的箭头，图里把这类箭头留空不标字。NFA 随时可以顺着空箭头跳转，不需要消耗任何输入字符。下面这台 NFA 与前面两台完全等价，而有了空箭头之后，它和 `a(bb)+a` 的对应关系一眼就能看穿：

![带空箭头的 a(bb)+a NFA](/images/regexp1/fig3.webp)

## 把正则表达式编译成 NFA

正则表达式和 NFA 在表达能力上完全等价：每个正则表达式都能转成一台匹配相同字符串集合的 NFA，反之亦然。（其实 DFA 在表达能力上也与 NFA、正则表达式完全等价，这点后文会看到。）把正则转成 NFA 的办法不止一种，这里介绍的是肯·汤普森在 1968 年 CACM 论文中首次提出的方法。

整台 NFA 是由各个子表达式的局部 NFA 片段拼接起来的，每种运算符各有一套拼法。局部 NFA 片段暂时还没有匹配状态，而是留着一条或多条悬空指向空白处的“出边箭头”。拼装全部完成后，把最后的悬空箭头统一接到一个匹配状态上就大功告成了。

匹配单个字符的 NFA 片段长这样：

![单字符 NFA 片段](/images/regexp1/fig4.webp)

连接运算 $e_1 e_2$ 的 NFA，把 $e_1$ 的悬空出边接到 $e_2$ 的起点：

![连接运算 NFA 片段](/images/regexp1/fig5.webp)

选择运算 $e_1$ `|` $e_2$ 的 NFA，新增一个起始分叉状态，分别指向 $e_1$ 和 $e_2$：

![选择运算 NFA 片段](/images/regexp1/fig6.webp)

零次或一次 $e$ `?`，让 $e$ 和一条空路径并列分叉：

![零次或一次 NFA 片段](/images/regexp1/fig7.webp)

零次或多次 $e$ `*`，在同样分叉的基础上，把 $e$ 的出口弯回起点形成循环：

![零次或多次 NFA 片段](/images/regexp1/fig8.webp)

一次或多次 $e$ `+` 同样形成循环，但强制至少先穿过一遍 $e$：

![一次或多次 NFA 片段](/images/regexp1/fig9.webp)

数一数上面几张图里新增的状态节点就能发现：除了括号之外，正则表达式里的每个字符或元字符恰好只生成一个状态节点。因此，==最终生成的 NFA 状态总数，绝不会超过原正则表达式的长度。==

和前面的例子一样，空箭头随时都可以消去，甚至一开始就能直接生成不带空箭头的 NFA。但保留空箭头既方便人眼理解，又能让 C 代码结构格外简洁，所以我们保留它们。

## 正则表达式搜索算法

现在检测一个正则表达式能否匹配字符串就很简单了：先把正则转成 NFA，再拿字符串去跑这台 NFA。别忘了，NFA 自带“逢岔路必能蒙对”的超能力，可在普通计算机上跑，我们得想办法模拟这种“蒙对”。

第一种模拟办法很直白：先随便蒙一条路走到底，走不通再退回来换另一条路。以正则表达式 `abab|abbb` 匹配字符串 `abbb` 为例：

![abab|abbb 的 NFA](/images/regexp1/fig10.webp)

![回溯法匹配 abbb 的过程](/images/regexp1/fig11.webp)

第 0 步时 NFA 面临岔路：先试 `abab` 还是先试 `abbb`？图里它先试了 `abab`，走到第 3 步碰壁失败，于是回退重来，改走另一条路，经过第 4 步最终匹配成功。这种**回溯法（backtracking）**写起递归代码来极其简单，但匹配成功前可能反复重读输入字符串很多遍；如果字符串最终根本不匹配，机器得把**所有**可能路径全试完才肯认输。上例里只有两条路，可到了最坏情况，可能路径的数量会呈指数级爆炸，运行速度直接跌穿地板。

第二种模拟办法稍微费点巧思，但效率高得惊人：**同时把所有岔路一起走。** 这种做法允许状态机在同一时刻身处多个状态之中。每读入一个字符，就把当前所有活跃状态一齐沿着匹配该字符的箭头往前推一步：

![多状态并行模拟匹配 abbb 的过程](/images/regexp1/fig12.webp)

机器从起始状态（以及从起始状态顺着空箭头能到达的所有状态）出发。第 1 步和第 2 步里，NFA 同时处于两个状态中；直到第 3 步，活跃状态集合才收束成单个状态。这种多状态并行法同时探索两条路，==从头到尾只需把输入字符串读一遍。==哪怕在最坏情况下每一步都同时激活了 NFA 里的**全部**状态，处理每个字符所需的工作量也只是一个与输入长度无关的常数，因此再长的输入字符串都能在**线性时间**内跑完。相比回溯法的指数级耗时，这是脱胎换骨的飞跃。效率的秘密在于：==我们只追踪“此刻能到达哪些状态”，完全不管“当初是沿着哪条具体路径走到这些状态的”。==一台有 $n$ 个节点的 NFA，任何一步最多只有 $n$ 个可达状态，可穿过它的具体路径却可能多达 $2^n$ 条。

## 代码实现

肯·汤普森在 1968 年的论文里就提出了这种多状态并行模拟法。在他的原始设计中，NFA 的每个状态对应一小段机器指令，活跃状态列表就是一串函数调用指令，相当于把正则表达式直接编译成了精巧的机器码。四十年后，计算机快了不知多少倍，已经没必要动用机器码技巧了。接下来几节会用可移植的标准 C 语言完整演示这套实现。全部源码（不到 400 行）和基准测试脚本都[公开在网上](https://swtch.com/~rsc/regexp/)。（不熟悉或不习惯 C 语言指针的读者，完全可以跳过代码块，只看文字说明。）

## 实现一：编译为 NFA

第一步是把正则表达式编译成等价的 NFA。在 C 程序里，我们用一组互相链接的 `State` 结构体来表示 NFA：

```c
struct State
{
	int c;
	State *out;
	State *out1;
	int lastlist;
};
```

根据字段 `c` 的取值，每个 `State` 分别代表下面三种 NFA 节点之一：

![单个 State 对应的三种 NFA 片段](/images/regexp1/fig13.webp)

（`lastlist` 用于执行阶段的去重，下一节会讲到。）

遵循汤普森的论文，编译器接收的是**后缀表达式**形式的正则，并显式加上点号 `.` 作为连接运算符。我们另写一个 `re2post` 函数，把中缀形式如 `a(bb)+a` 改写成等价的后缀形式 `abb.+.a.`。（生产级实现当然会把点号留作“匹配任意字符”，也往往在语法分析时顺手构造 NFA，不必先转成显式后缀串；但后缀形式特别顺手，也更贴近汤普森原论文。）

扫描后缀表达式时，编译器维护一个存放 NFA 局部片段的栈。遇到普通字符就压入一个新片段；遇到运算符就从栈里弹出已有片段，拼完再把新片段压回去。比如编译 `abb.+.a.` 读完前三个字符 `abb` 后，栈里躺着 `a`、`b`、`b` 三个片段；紧接着遇到 `.`，就弹出两个 `b` 拼成 `bb.` 压回栈。每个局部片段由起始状态和一组悬空出边箭头定义：

```c
struct Frag
{
	State *start;
	Ptrlist *out;
};
```

`start` 指向片段起点，`out` 是一个链表，装着所有尚未接上目标的 `State*` 指针地址，也就是片段里所有悬空的出边箭头。

再配三个操纵指针列表的小函数：

```c
Ptrlist *list1(State **outp);
Ptrlist *append(Ptrlist *l1, Ptrlist *l2);

void patch(Ptrlist *l, State *s);
```

`list1` 创建一个只含单个指针 `outp` 的列表；`append` 把两个列表拼在一起；`patch` 则把列表 `l` 里的所有悬空箭头统一接到目标状态 `s` 上（即对每个 `outp` 执行 `*outp = s`）。

有了这三个原语和片段栈，整个编译器就是一个遍历后缀串的简单循环。循环结束时栈里只剩最后一个完整片段，把它的悬空出边全接到 `matchstate` 上，整台 NFA 就建成了：

```c
State*
post2nfa(char *postfix)
{
	char *p;
	Frag stack[1000], *stackp, e1, e2, e;
	State *s;

	#define push(s) *stackp++ = s
	#define pop()   *--stackp

	stackp = stack;
	for(p=postfix; *p; p++){
		switch(*p){
		/* 下面列出的各编译分支 */
		}
	}

	e = pop();
	patch(e.out, matchstate);
	return e.start;
}
```

`switch` 里的六个分支和前面画的转换图一一对应：

- **普通字符**：

```c
default:
	s = state(*p, NULL, NULL);
	push(frag(s, list1(&s->out)));
	break;
```

![普通字符 NFA 编译示意图](/images/regexp1/fig14.webp)

- **连接运算 `.`**：

```c
case '.':
	e2 = pop();
	e1 = pop();
	patch(e1.out, e2.start);
	push(frag(e1.start, e2.out));
	break;
```

![连接运算 NFA 编译示意图](/images/regexp1/fig15.webp)

- **选择运算 `|`**：

```c
case '|':
	e2 = pop();
	e1 = pop();
	s = state(Split, e1.start, e2.start);
	push(frag(s, append(e1.out, e2.out)));
	break;
```

![选择运算 NFA 编译示意图](/images/regexp1/fig16.webp)

- **零次或一次 `?`**：

```c
case '?':
	e = pop();
	s = state(Split, e.start, NULL);
	push(frag(s, append(e.out, list1(&s->out1))));
	break;
```

![零次或一次 NFA 编译示意图](/images/regexp1/fig17.webp)

- **零次或多次 `*`**：

```c
case '*':
	e = pop();
	s = state(Split, e.start, NULL);
	patch(e.out, s);
	push(frag(s, list1(&s->out1)));
	break;
```

![零次或多次 NFA 编译示意图](/images/regexp1/fig18.webp)

- **一次或多次 `+`**：

```c
case '+':
	e = pop();
	s = state(Split, e.start, NULL);
	patch(e.out, s);
	push(frag(e.start, list1(&s->out1)));
	break;
```

![一次或多次 NFA 编译示意图](/images/regexp1/fig19.webp)

## 实现二：模拟执行 NFA

建好 NFA 后，接下来就是模拟执行它。模拟过程需要追踪 `State` 集合，我们用一个简单的定长数组列表来存：

```c
struct List
{
	State **s;
	int n;
};
```

模拟过程维护两个列表：`clist` 存放 NFA 当前所处的状态集合，`nlist` 存放读完当前字符后 NFA 将要进入的下一组状态集合。主循环先把起始状态放进 `clist`，然后逐个字符向前推进：

```c
int
match(State *start, char *s)
{
	List *clist, *nlist, *t;

	/* l1 和 l2 是预分配的全局列表 */
	clist = startlist(start, &l1);
	nlist = &l2;
	for(; *s; s++){
		step(clist, *s, nlist);
		t = clist; clist = nlist; nlist = t;	/* 交换 clist 与 nlist */
	}
	return ismatch(clist);
}
```

为了避免每轮循环反复分配内存，`match` 直接复用两个预先分配好的全局列表 `l1` 和 `l2`，每走一步就把两者指针互换。

字符串扫完后，只要最终状态列表里包含 `matchstate`，就说明匹配成功：

```c
int
ismatch(List *l)
{
	int i;

	for(i=0; i<l->n; i++)
		if(l->s[i] == matchstate)
			return 1;
	return 0;
}
```

`addstate` 负责把某个状态加入列表，且不能重复添加。每次加入都去遍历整个列表查重太慢，我们用一个递增的全局代数编号 `listid` 巧妙解决：把状态 `s` 加入当前列表时，顺手把 `s->lastlist` 设为 `listid`；如果两者本来就相等，说明 `s` 已经在当前列表里了，直接跳过。另外 `addstate` 还会顺着空箭头往下走：如果 `s` 是个带两条空箭头的 `Split` 分叉节点，就不把 `s` 本身放进列表，而是递归把两条出边指向的状态加进去：

```c
void
addstate(List *l, State *s)
{
	if(s == NULL || s->lastlist == listid)
		return;
	s->lastlist = listid;
	if(s->c == Split){
		/* 顺着空箭头继续展开 */
		addstate(l, s->out);
		addstate(l, s->out1);
		return;
	}
	l->s[l->n++] = s;
}
```

`startlist` 负责生成初始状态列表，只要递增 `listid` 并加入起始状态即可：

```c
List*
startlist(State *s, List *l)
{
	listid++;
	l->n = 0;
	addstate(l, s);
	return l;
}
```

最后，`step` 负责把 NFA 推进一个字符，依据当前列表 `clist` 算出下一列表 `nlist`：

```c
void
step(List *clist, int c, List *nlist)
{
	int i;
	State *s;

	listid++;
	nlist->n = 0;
	for(i=0; i<clist->n; i++){
		s = clist->s[i];
		if(s->c == c)
			addstate(nlist, s->out);
	}
}
```

## 性能对比

上面这段 C 代码写的时候压根没刻意追求极致优化。可即便如此，一旦指数涨上去，==线性时间算法的朴素实现照样能把指数时间算法的精雕细琢打得毫无还手之力。==拿一个所谓的“病态”正则表达式，把市面上常见的主流正则引擎拉出来跑一圈，结果一目了然。

看看正则表达式 `a?`<sup>n</sup>`a`<sup>n</sup>。拿它去匹配字符串 `a`<sup>n</sup> 时，只有让前面全部 $n$ 个 `a?` 都选择“不匹配任何字符”，把整串 `a`<sup>n</sup> 留给后面的 `a`<sup>n</sup>，才能匹配成功。回溯法实现零次或一次 `?` 时，会先试匹配一次，不行再退回来试零次。这里一共有 $n$ 个这样的岔路口，总共 $2^n$ 种组合，而且偏偏只有**最后一种**组合（所有 `?` 全选零次）才能成功。因此回溯法需要 $O(2^n)$ 的时间，$n$ 刚过 25 就彻底跑不动了。

相比之下，汤普森算法每一步维护的状态列表长度最多大约为 $n$，扫完长度为 $n$ 的字符串总共只需 $O(n^2)$ 时间。（这里之所以超过线性，是因为测试时正则表达式的长度也在跟着输入一起增长；对长度为 $m$ 的正则和长度为 $n$ 的文本，Thompson NFA 只需 $O(mn)$ 时间。）

下面这张图画出了各大引擎用 `a?`<sup>n</sup>`a`<sup>n</sup> 匹配 `a`<sup>n</sup> 的耗时对比：

![各主流正则引擎匹配 a?^n a^n 的性能对比](/images/regexp1/grep1p.webp)

*横轴为正则表达式与文本规模 $n$（用 `a?`<sup>n</sup>`a`<sup>n</sup> 匹配 `a`<sup>n</sup>），纵轴为耗时（对数坐标）*

注意纵轴采用了对数刻度，才能把横跨多个数量级的耗时画进同一张图里。

图上清清楚楚显示，Perl、PCRE、Python 和 Ruby 全都在用递归回溯。PCRE 到 $n=23$ 就干脆停摆并给出错误结果了，因为它在递归回溯步数超过上限后直接强行中止。从 Perl 5.6 起，听说 Perl 的正则引擎给递归回溯加上了[记忆化缓存（memoization）](http://perlmonks.org/index.pl?node_id=502408)，按理说只要不涉及反向引用，多花点内存就能避开指数级耗时。可实测曲线明摆着，这套记忆化并不彻底：明明表达式里压根没有反向引用，Perl 的耗时照样呈指数级飙升。虽然图里没测 Java，但 Java 同样用的是回溯实现，甚至 `java.util.regex` 的接口设计就强制要求回溯，因为它允许把任意 Java 代码插进匹配路径里。PHP 用的则是 PCRE 库。

图中那条粗蓝线，正是上面给出的那份 C 语言汤普森算法实现。而 `awk`、Tcl、GNU `grep` 和 GNU `awk` 则会构建 DFA，要么提前算好整张表，要么采用下一节要讲的“按需实时构建”。

有人可能会辩解说，这个测试挑的是个冷门极端用例，对回溯引擎不公平。这种说法完全偏了题：==摆在你面前有两个引擎，一个在任何输入下都稳定、可预期、飞快；另一个平时挺快，但在某些输入下会卡死跑上好几年 CPU 时间，这选择题根本不难做。==而且，虽然像上面这么极端的例子实战里少见，没那么极端但足够致命的例子却屡见不鲜：比如拿 `(.*)(.*)(.*)(.*)(.*)` 去切五个空格分隔的字段，或者写 `|` 选择分支时没把常见情况排在前面。结果程序员们不得不硬背哪些写法“开销大”去绕着走，或者去求助各种所谓的[正则优化器](http://search.cpan.org/~dankogai/Regexp-Optimizer-0.15/lib/Regexp/Optimizer.pm)。用 Thompson NFA 模拟，根本不需要搞这些迁就：对它而言，压根不存在“昂贵的正则表达式”。

## 缓存 NFA 状态，按需长出 DFA

回想一下，DFA 跑起来比 NFA 更快，因为 DFA 任何时刻只处在一个确定状态里，绝不需要在多个候选状态之间折腾。事实上，任何一台 NFA 都能转成等价的 DFA，而新 DFA 里的每一个状态，恰好对应原 NFA 里的一组状态列表。

举个例子，这是前面给 `abab|abbb` 画的 NFA（加上了节点编号）：

![带编号的 abab|abbb NFA](/images/regexp1/fig20.webp)

与它等价的 DFA 长这样：

![与 abab|abbb 等价的 DFA](/images/regexp1/fig21.webp)

你看，DFA 里的每一个圆圈，正好就是原 NFA 里的一张活跃状态列表。

某种意义上，汤普森 NFA 模拟其实本来就是在跑这台等价的 DFA：每一个 `List` 对应一个 DFA 状态，而 `step` 函数干的活，就是根据当前列表和下一个字符，算出要跳进哪个新的 DFA 状态。区别只在于，纯 NFA 模拟每走一步都把算好的 DFA 状态随手扔掉，下次再重新算。与其白白扔掉，不如顺手把算出来的 `List` 缓存进闲置内存里，避免日后重复计算，等于边匹配边**按需构建出等价的 DFA**。下面就在前一节 NFA 代码的基础上，再加不到 100 行 C 代码，把它升级成按需 DFA 实现。

首先定义一个新结构体 `DState`，代表缓存里的一个 DFA 状态：

```c
struct DState
{
	List l;
	DState *next[256];
	DState *left;
	DState *right;
};
```

`DState` 里保存着对应的 NFA 状态列表 `l`。数组 `next[256]` 存着面对每一种可能输入字节时该跳往的下一个状态：如果当前在 `d`、下一个输入字符是 `c`，那么 `d->next[c]` 就是下一个状态；如果它是 `NULL`，说明这条跳转还没算过，交给 `nextstate` 算完、存好再返回即可。

于是匹配主循环就简化成沿着 `d->next[c]` 一路狂奔，碰到空位才调 `nextstate` 补算：

```c
int
match(DState *start, char *s)
{
	int c;
	DState *d, *next;

	d = start;
	for(; *s; s++){
		c = *s & 0xFF;
		if((next = d->next[c]) == NULL)
			next = nextstate(d, c);
		d = next;
	}
	return ismatch(&d->l);
}
```

算出来的所有 `DState` 需要存进一个数据结构里，方便按 `List` 内容查找是否已经存在。这里把排序后的 `List` 当作键，顺手放进一棵二叉搜索树里。`dstate` 函数查找给定 `List` 对应的 `DState`，找不到就新分配一个插进树里：

```c
DState*
dstate(List *l)
{
	int i;
	DState **dp, *d;
	static DState *alldstates;

	qsort(l->s, l->n, sizeof l->s[0], ptrcmp);

	/* 在二叉树中查找已缓存的 DState */
	dp = &alldstates;
	while((d = *dp) != NULL){
		i = listcmp(l, &d->l);
		if(i < 0)
			dp = &d->left;
		else if(i > 0)
			dp = &d->right;
		else
			return d;
	}

	/* 未命中则分配并初始化新的 DState */
	d = malloc(sizeof *d + l->n*sizeof l->s[0]);
	memset(d, 0, sizeof *d);
	d->l.s = (State**)(d+1);
	memmove(d->l.s, l->s, l->n*sizeof l->s[0]);
	d->l.n = l->n;

	/* 插入搜索树 */
	*dp = d;
	return d;
}
```

`nextstate` 调一遍 NFA 的 `step`，把结果交给 `dstate` 缓存并返回：

```c
DState*
nextstate(DState *d, int c)
{
	step(&d->l, c, &l1);
	return d->next[c] = dstate(&l1);
}
```

最后，DFA 的起始状态就是 NFA 初始列表对应的 `DState`（同样复用预分配的 `l1`）：

```c
DState*
startdstate(State *start)
{
	return dstate(startlist(start, &l1));
}
```

这批 `DState` 构成的正是等价 DFA，但只按实际需要动态长出来：只要搜索过程中没踩到某个 DFA 状态，它就压根不会被创建。另一种做法是在启动时一口气算完整个 DFA，那样能省掉 `match` 循环里的一次空指针判断、跑得再快一丁点，代价是启动时间变长、内存占用可能暴涨。

你或许会担心按需构建的 DFA 吃掉太多内存。其实大可放心：既然 `DState` 只是 `step` 函数的缓存，一旦缓存涨得太大，`dstate` 随时可以把目前已缓存的 DFA 整块清空重来。加上这套缓存淘汰机制，只需在 `dstate` 和 `nextstate` 里添几行代码，外加约 50 行内存管理代码即可（完整源码同样[公开在网上](https://swtch.com/~rsc/regexp/)）。（[Awk](http://cm.bell-labs.com/cm/cs/awkbook/) 用的就是类似的有界缓存策略，把缓存上限固定卡在 32 个状态，这也解释了前面性能对比图里 `awk` 在 $n=28$ 处为什么突然跳了一下。）

从正则表达式编出来的 NFA 通常有极佳的局部性：跑在大多数文本上时，来回踩的总是那几个老状态、顺的总是那几条老箭头。所以缓存极值回票价：某条箭头第一次走时需要跑一遍 NFA 计算，之后再踩上去就只是一次内存查表。工业级 DFA 引擎还能叠加上更多优化跑得飞快。后续文章会再细聊 DFA 实现的更多门道。

## 真实世界里的正则表达式

实际程序里用到的正则表达式，比上面演示的玩具版复杂不少。下面简短过一遍常见的现实扩展，细节展开则留待后文。

- **字符类（Character classes）**：不管是 `[0-9]`、`\w` 还是点号 `.`，其实都只是“选择运算 `|`”的简写。编译时完全可以展开成选择分支，不过更高效的做法是加一种专门的 NFA 节点来表示字符类。[POSIX 标准](http://www.opengroup.org/onlinepubs/009695399/basedefs/xbd_chap09.html)还定义了随本地语言环境变化的特殊字符类（如 `[[:upper:]]`），但这类特性的难点在于确定语言环境规则，而不是塞进 NFA。
- **转义序列（Escape sequences）**：实用正则语法必须处理转义序列，既用于匹配元字符本身（`\(`、`\)`、`\\` 等），也用于表达不好直接输入的字符（如 `\n`）。
- **计数重复（Counted repetition）**：很多引擎提供 `{n}`（恰好匹配 $n$ 次）、`{n,m}`（至少 $n$ 次、至多 $m$ 次）和 `{n,}`（至少 $n$ 次）。回溯法用个循环就能写出来，NFA 或 DFA 则需要展开：$e$`{3}` 展开成 $eee$，$e$`{3,5}` 展开成 $eeee$`?`$e$`?`，$e$`{3,}` 展开成 $eee$`+`。
- **子匹配提取（Submatch extraction）**：拿正则切分或解析字符串时，往往需要知道每个括号子表达式各自匹配到了哪一段。比如拿 `([0-9]+-[0-9]+-[0-9]+) ([0-9]+:[0-9]+)` 匹配日期和时间，在 Perl 里可以这样写：

```perl
if(/([0-9]+-[0-9]+-[0-9]+) ([0-9]+:[0-9]+)/){
	print "date: $1, time: $2\n";
}
```

子匹配边界提取长期被计算机理论界忽略，这大概也是大家为递归回溯辩护时最有力的理由。然而，汤普森式算法完全可以改造来追踪子匹配边界，同时不牺牲高效性能。早在 1985 年，第八版 Unix 的 `regexp(3)` 库就实现了这套算法，只是正如后文会讲到的，它当年没能广泛流传，甚至几乎没人注意到。

- **非锚定匹配（Unanchored matches）**：本文前面一直假设正则要匹配整个输入字符串，但实战里往往是在大段文本里找一段匹配的子串。Unix 工具的传统是返回“从最靠左位置开始、且尽可能长”的匹配子串。对 $e$ 做非锚定搜索，其实是子匹配提取的特例：相当于搜索 `.*(e).*`，同时要求开头那个 `.*` 匹配得越短越好。
- **非贪婪运算符（Non-greedy operators）**：在传统 Unix 正则里，`?`、`*`、`+` 只要能让整体匹配成功，就会尽量多吃字符（现在称为**贪婪模式**）：比如拿 `(.+)(.+)` 匹配 `abcd`，第一组吃掉 `abc`，第二组吃掉 `d`。Perl 引入了 `??`、`*?`、`+?` 作为非贪婪版本，在保证整体匹配的前提下尽量少吃：拿 `(.+?)(.+?)` 匹配 `abcd`，第一组只吃 `a`，第二组吃 `bcd`。按定义，贪婪与否绝不影响整个字符串“能不能匹配上”，只影响子匹配边界切在哪儿。回溯法实现非贪婪只需调换尝试顺序（先试短的再试长的），而支持子匹配追踪的汤普森算法变体同样可以适配非贪婪运算符。
- **断言（Assertions）**：传统元字符 `^` 和 `$` 可以看作对前后文本的**断言**：`^` 断言前一个字符是换行符或字符串开头，`$` 断言后一个字符是换行符或字符串结尾。Perl 增加了更多断言，比如词边界 `\b`，甚至泛化成任意条件的先行断言 `(?=re)` / `(?!re)` 和后行断言 `(?<=re)` / `(?<!re)`。像 `^`、`$`、`\b` 这类简单断言很容易放进 NFA（前向断言只需把匹配判定推迟一字节），泛化断言麻烦些，但原则上也能编码进 NFA。
- **反向引用（Backreferences）**：前面提过，至今没人知道怎么高效实现带反向引用的正则，也没人能证明它不可能高效实现。（确切说，[这是个 NP 完全问题](http://perl.plover.com/NPC/NPC-3SAT.html)：谁要是真找到了高效算法，不仅会震动整个计算机界，还能直接抱走[百万美元千禧年大奖](http://www.claymath.org/Popular_Lectures/Minesweeper/)。）最简单干脆的策略，就是像初代 `awk` 和 `egrep` 那样压根不实现它。可如今这么做已不现实，用户偶尔确实离不开反向引用，而且它写进了 [POSIX 标准](http://www.opengroup.org/onlinepubs/009695399/basedefs/xbd_chap09.html)。即便如此，更合理的做法也是：对绝大多数不含反向引用的常规表达式跑 Thompson NFA，只在真碰上反向引用时才掏出回溯法。够聪明的引擎甚至可以把两者混用，只在反向引用那一小块才退回回溯。
- **带记忆化的回溯（Backtracking with memoization）**：Perl 用记忆化来尽量躲开回溯的指数爆炸，思路本身不错，理论上应该能让它表现得更像 NFA。但记忆化没法根治问题：光缓存本身就需要占用大约“文本长度 × 正则长度”级别的内存；更糟的是，它没解决递归回溯调用栈随文本长度线性增长的问题，碰到长字符串照样会爆栈崩溃：

```bash
$ perl -e '("a" x 100000) =~ /^(ab?)*$/;'
Segmentation fault (core dumped)
$
```

- **字符集（Character sets）**：现代正则引擎必须支持 Unicode 这类庞大的非 ASCII 字符集。[Plan 9 正则库](https://swtch.com/plan9port/unix/)的做法是让 NFA 每一步直接吃进一个完整的 Unicode 字符，同时把“跑 NFA”和“解码输入字节流”拆开，这样同一套匹配代码既能处理 [UTF-8](http://plan9.bell-labs.com/sys/doc/utf.html)，也能处理宽字符输入。

## 历史与文献脉络

1959 年，迈克尔·拉宾（Michael Rabin）和达纳·斯科特（Dana Scott）<sup><a href="#ref7">[7]</a></sup>提出了非确定性有限自动机和“非确定性”概念，并证明任何 NFA 都可以由一台（可能大得多的）DFA 来模拟，其中每个 DFA 状态对应原 NFA 的一组状态集合。（两人凭这篇论文里提出的非确定性概念，于 1976 年共获图灵奖。）

人们通常把“最早给出正则转 NFA 构造法”的功劳归于麦克诺顿与山田（R. McNaughton & H. Yamada）<sup><a href="#ref4">[4]</a></sup>以及肯·汤普森<sup><a href="#ref9">[9]</a></sup>，尽管这两篇论文里压根没提当时刚萌芽的“NFA”一词。麦克诺顿和山田的构造法直接造出一台 DFA，汤普森的构造法则直接生成 IBM 7094 机器码，但透过字里行间都能看到底下潜伏的 NFA 构造。不同的正则转 NFA 算法，区别只在于怎么编码选择岔路：本文效仿汤普森的做法，用显式分叉节点（`Split`）和空箭头表达选择；另一种常归功于麦克诺顿和山田的路线则省掉空箭头，允许一个 NFA 状态伸出多条标有相同字符的出边。道格拉斯·麦基尔罗伊（Douglas McIlroy）<sup><a href="#ref3">[3]</a></sup>曾用 Haskell 给出过后者一份极其优雅的实现。

汤普森的正则实现最初用在他为 IBM 7094 上的 CTSS 操作系统<sup><a href="#ref10">[10]</a></sup>编写的 QED 编辑器里，这份编辑器源码至今仍可在归档的 CTSS 源码库里翻到<sup><a href="#ref5">[5]</a></sup>。最早做出 QED 的是彼得·多伊奇（L. Peter Deutsch）和巴特勒·兰普森（Butler Lampson）<sup><a href="#ref1">[1]</a></sup>，但汤普森的重实现版本首次引入了正则表达式。写了另一版 QED 的丹尼斯·里奇记录过 QED 的早期历史<sup><a href="#ref8">[8]</a></sup>。（汤普森、里奇和兰普森后来全都拿了图灵奖，而且获奖理由和 QED 或有限自动机毫无关系。）

汤普森的论文开启了漫长的正则引擎演化史。有意思的是，汤普森自己在写第一版 Unix（1971）的文本编辑器 `ed`、以及第四版 Unix（1973）里脱胎于它的 `grep` 时，反而**没有**用自己的算法，而是用了递归回溯！那时候用回溯情有可原，因为早期正则语法极其简陋，压根没有括号分组，也没有 `|`、`?` 和 `+`。直到第七版 Unix（1979），艾尔·阿霍（Al Aho）写的 `egrep` 才首次支持完整的正则语法，采用的是预计算 DFA；到了第八版 Unix（1985），`egrep` 已经改成和本文一样的按需动态构建 DFA 了。

1980 年代初，罗伯·派克（Rob Pike）在写文本编辑器 `sam` <sup><a href="#ref6">[6]</a></sup>时写出了一套新的正则实现，戴夫·普雷索托（Dave Presotto）把它抽成了库，收进第八版 Unix。派克的实现把子匹配边界追踪无缝融进了高效 NFA 模拟里，可惜和第八版 Unix 其余源码一样没能广泛流向外界，派克本人当时甚至没意识到自己的技巧有什么新鲜的。后来亨利·斯宾塞（Henry Spencer）参照第八版正则库的接口从头重写了一版，但内部用的是**递归回溯**，并把代码[放进了公有领域](http://arglist.com/regex/)。斯宾塞这版代码流传极广，最终成了前面提到的 Perl、PCRE、Python 等一众慢速正则引擎的祖师爷。（平心而论，斯宾塞心里清楚自己的实现可能很慢，他当年只是不知道存在更高效的算法，甚至还在文档里好心提醒过：“许多用户觉得速度完全够用，不过拿这段代码去替换 `egrep` 的内核绝对是个错误。”）派克那版后来扩展支持了 Unicode，于 [1992 年底](http://groups.google.com/group/comp.os.research/msg/f1783504a2d18051)随 `sam` 开源发布，可里面那套极其高效的搜索算法依然无人问津。如今这份代码随处可见：既在 [`sam` 源码](http://plan9.bell-labs.com/sources/plan9/sys/src/cmd/sam/)里，也在 [Plan 9 正则库](http://plan9.bell-labs.com/sources/plan9/sys/src/libregexp/)里，还有[单独打包给 Unix 的版本](https://swtch.com/plan9port/unix/)。1999 年，维莱·劳里卡里（Ville Laurikari）独立重新发现了派克的算法，并补齐了理论基础<sup><a href="#ref2">[2]</a></sup>。

最后，聊正则表达式绕不开杰弗里·弗里德尔（Jeffrey Friedl）那本《精通正则表达式》（*Mastering Regular Expressions*），它大概是当下程序员手边最流行的正则参考书。这本书教人怎么用好现有的正则引擎，却没教人怎么实现好引擎。书里仅有的少量篇幅谈及实现细节时，反倒助长了“模拟 NFA 只能靠递归回溯”的普遍误解。弗里德尔自己也毫不掩饰，他对背后的自动机理论[既不理解，也不尊重](http://regex.info/blog/2006-09-15/248)。

## 总结

借助几十年前就已成熟的有限自动机技术，==正则表达式匹配完全可以做到既简单又飞快。==反观 Perl、PCRE、Python、Ruby、Java 以及其他许多语言，它们基于递归回溯的实现固然写起来简单，遇到特定输入时却能慢到让人崩溃。除了反向引用之外，慢速回溯引擎提供的所有特性，自动机路线全都能支持，而且速度快出几个数量级，耗时也稳得多。

本系列后续文章包括：第二篇《[正则表达式匹配：虚拟机路线](https://swtch.com/~rsc/regexp/regexp2.html)》（讲基于 NFA 的子匹配提取）、第三篇《[生产环境中的正则表达式匹配](https://swtch.com/~rsc/regexp/regexp3.html)》（剖析工业级实现）以及第四篇《[用三元组索引做正则表达式匹配](https://swtch.com/~rsc/regexp/regexp4.html)》（揭秘 Google Code Search 的实现原理）。

## 致谢

感谢 Lee Feigenbaum、James Grimmelmann、Alex Healy、William Josephson 和 Arnold Robbins 审阅本文草稿并提出宝贵建议，也感谢 Rob Pike 澄清了他那版正则实现的相关历史细节。

---

## 参考文献

<span id="ref1"></span>**[1]** L. Peter Deutsch & Butler Lampson, "An online editor", *Communications of the ACM* 10(12) (Dec 1967), pp. 793–799.

<span id="ref2"></span>**[2]** Ville Laurikari, "NFAs with Tagged Transitions, their Conversion to Deterministic Automata and Application to Regular Expressions", *SPIRE* (Sept 2000).

<span id="ref3"></span>**[3]** M. Douglas McIlroy, "Enumerating the strings of regular languages", *Journal of Functional Programming* 14 (2004), pp. 503–518.

<span id="ref4"></span>**[4]** R. McNaughton & H. Yamada, "Regular expressions and state graphs for automata", *IRE Transactions on Electronic Computers* EC-9(1) (Mar 1960), pp. 39–47.

<span id="ref5"></span>**[5]** Paul Pierce, "[CTSS source listings](http://www.piercefuller.com/library/ctss.html)" (Thompson's QED is in `com5`, marked `0QED`).

<span id="ref6"></span>**[6]** Rob Pike, "The text editor sam", *Software: Practice & Experience* 17(11) (Nov 1987), pp. 813–845.

<span id="ref7"></span>**[7]** Michael Rabin & Dana Scott, "Finite automata and their decision problems", *IBM Journal of Research and Development* 3 (1959), pp. 114–125.

<span id="ref8"></span>**[8]** Dennis Ritchie, "[An incomplete history of the QED text editor](http://plan9.bell-labs.com/~dmr/qed.html)".

<span id="ref9"></span>**[9]** Ken Thompson, "Regular expression search algorithm", *Communications of the ACM* 11(6) (June 1968), pp. 419–422.

<span id="ref10"></span>**[10]** Tom Van Vleck, "[The IBM 7094 and CTSS](http://www.multicians.org/thvv/7094.html)".

---

*译者注：本文作者拉斯·考克斯（Russ Cox）后来在谷歌主导开源了著名的线性时间正则引擎 **RE2**，并长期担任 Go 语言技术负责人。受这篇经典文章影响，Go 标准库的 `regexp` 包以及 Rust 生态的 `regex` 库都直接采用了基于有限自动机的线性时间算法，从根源上免疫了回溯型正则引发的 ReDoS（正则拒绝服务）安全漏洞。*
