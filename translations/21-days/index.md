---
title: "十年学会编程"
date: 2026-11-09
category: 译文
tags:
  - PeterNorvig
  - 译文
  - 编程学习
  - 刻意练习
  - 计算机科学
  - 工程师成长
description: Google 研究总监 Peter Norvig 的经典长文：为什么《21 天学会 C++》不靠谱？从十年刻意练习到每个程序员都该有数的硬件耗时表，讲清真正学会编程的路径。
---

# 十年学会编程

> 原文：[Teach Yourself Programming in Ten Years](https://www.norvig.com/21-days.html) · 作者：Peter Norvig（2001 年 / 2014 年修订）

![十年学会编程](/images/21-days/ten-years-programming.webp)

## 为什么大家都这么急？

走进任何一家书店，你都会看到一整排《24 小时自学 Java》（*Teach Yourself Java in 24 Hours*）之类的书，旁边还摆着各种同类版本，号称几天甚至几小时就能教会你 C 语言、SQL、Ruby 和算法。如果在亚马逊上按条件 `[书名包含: teach, yourself, hours, 出版年份晚于: 2000]` 搜索，会出来 512 本书。排在前十的书里，有九本都是编程书，剩下唯一一本教的是会计记账。把关键词里的 `teach yourself` 换成 `learn`，或者把 `hours` 换成 `days`，结果也差不多。

这只能说明两件事：要么大家学编程急得不得了，要么编程不知怎么回事，比别的任何手艺都好学得多。马蒂亚斯·费莱森（Felleisen）等人在 [《程序设计方法》](http://www.ccs.neu.edu/home/matthias/HtDP2e/index.html)（*How to Design Programs*）里顺手调侃过这种风气：**「写烂程序很容易。白痴也能在 21 天里学会，哪怕是彻头彻尾的傻瓜也行。」** 极客漫画《Abstruse Goose》也画过 [一幅漫画](http://abstrusegoose.com/249) 拿这件事开涮（想在 21 天内学会 C++，唯一办法是先苦练一万四千多天，再造台时光机穿回第 21 天替掉年轻时的自己）：

![如何在 21 天内自学 C++（Abstruse Goose 经典漫画）](/images/21-days/abstruse-goose-cpp-21-days.webp)

不如认真拆开看看，像 [《24 小时自学 C++》](http://www.amazon.com/Sams-Teach-Yourself-Hours-5th/dp/0672333317/) 这样的书名到底意味着什么：

- **自学（Teach Yourself）：** 24 小时里，你根本来不及写几个像样的程序，也来不及从成败里攒下教训。你同样没时间跟有经验的程序员共事，去体会真正用 C++ 做项目是怎么回事。简而言之，时间短到学不到多少东西，顶多算混个脸熟，谈不上真正理解。英国诗人亚历山大·蒲柏（Alexander Pope）说过：「一知半解是危险的。」
- **C++：** 24 小时里，如果你本来就会另一门语言，或许能记下不少 C++ 的语法，却学不会该怎么运用这门语言。打个比方，假如你原本写 Basic，24 小时确实够你「用 C++ 的语法写出 Basic 风格的程序」，但你根本体会不到 C++ 真正厉害的地方和真正别扭的地方在哪里。那费这劲图什么？[艾伦·佩利](http://www-pu.informatik.uni-tuebingen.de/users/klaeren/epigrams.html)（Alan Perlis）说过：**「如果一门语言不能改变你思考编程的方式，它就不值得学。」** 当然，有一种情况例外：你手头正要完成某个具体任务，必须跟现成工具对接，不得不临时学一点 C++ 皮毛（更常见的是学一点 JavaScript 或 Processing）。不过那不叫「学会编程」，只叫「搞定眼下这件活」。
- **24 小时内（in 24 Hours）：** 很遗憾，这远远不够，下面马上就能看出原因。

---

## 用十年时间学会编程

不少认知心理学研究者（[Bloom, 1985](http://www.amazon.com/exec/obidos/ASIN/034531509X/)、[Bryan & Harter, 1899](#bh)、[Hayes, 1989](http://www.amazon.com/exec/obidos/ASIN/0805803092)、[Simon & Chase, 1973](#cs)）都发现，无论在国际象棋、作曲、电报收发、绘画、钢琴、游泳、网球，还是神经心理学与拓扑学研究里，要成为某一领域的专家，大约都需要**十年**时间。

关键在于**刻意练习（deliberative practice）**：不是把已经会的东西反复做上千遍，而是不断挑那些刚好超出当前能力的任务去试，在做的过程和做完之后复盘自己的表现，纠偏，再继续。这里没有真正的捷径。4 岁就显露音乐天赋的莫扎特，也花了 13 年，才开始写出真正算得上世界级的作品。再看流行音乐，披头士乐队（The Beatles）看起来像是在 1964 年带着一连串冠军单曲登上艾德·沙利文秀而一夜走红，可实际上他们从 1957 年起就一直在利物浦和汉堡的小俱乐部演出；即便早早成名，他们公认的第一张代表作《佩珀军士的孤独之心俱乐部乐队》（*Sgt. Pepper's*），也是直到 1967 年才发行的。

[马尔科姆·格拉德威尔](http://www.amazon.com/Outliers-Story-Success-Malcolm-Gladwell/dp/0316017922)（Malcolm Gladwell）让这一观点广为人知，只不过他强调的是「一万小时」，而不是「十年」。摄影师亨利·卡蒂埃-布列松（Henri Cartier-Bresson，1908–2004）换了个说法：「你拍的前一万张照片都是最差的。」（当然，他当年没料到数码相机普及后，有人一个星期就能按出一万张。）

真正做到炉火纯青，甚至要花上一辈子。塞缪尔·约翰逊（Samuel Johnson，1709–1784）说：「任何领域的卓越，都要靠一生的劳作才能换来，想花更低的价钱买到是不可能的。」乔叟（Chaucer，1340–1400）感叹过：「生命如此短暂，技艺却要学这么久。」希波克拉底（Hippocrates，约公元前 400 年）留下了「人生苦短，技艺绵长（*Ars longa, vita brevis*）」的短句，其实完整原文更长：「人生苦短，技艺绵长，时机稍纵即逝，尝试充满风险，判断尤为艰难。」

当然，没有哪一个数字能套在所有人头上。把编程、国际象棋、跳棋和演奏乐器说成需要一模一样的时间去精通，显然说不通；认为每个人的进度分毫不差，也同样没道理。[安德斯·艾利克森](http://www.amazon.com/K.-Anders-Ericsson/e/B000APB8AQ/)（K. Anders Ericsson）教授总结得很到位：「在大多数领域，哪怕是最有天赋的人，要练到顶尖水准也得花上惊人的时间。所谓『一万小时』只是帮人建立一个量级感：它意味着每周高强度投入 10 到 20 个小时，连着坚持好几年，就连最有天赋的人也不例外。」

---

## 那么，你想成为一名程序员

下面是我整理的一份「学会编程的配方」：

- **对编程有真正的兴趣**，因为觉得好玩才去写代码。尽量让这件事一直保持趣味，这样你才愿意把十年或一万小时投进去。
- **动手写程序。** 最好的学法是 [边做边学](http://www.engines4ed.org/hyperbook/nodes/NODE-120-pg.html)。说得正式一点：「一个人在某一领域的最高水平，不会只因为干的年头长就自动提高；但哪怕经验非常丰富的人，只要持续刻意改进，水平仍然能继续上升」（[第 366 页](http://www2.umassd.edu/swpi/DesignInCS/expertise.html)）；「最有效的学习需要明确且难度合适的任务、信息充分的反馈，以及反复重来和纠错的机会」（第 20–21 页）。[《实践中的认知》](http://www.amazon.com/exec/obidos/ASIN/0521357349)（*Cognition in Practice*）一书对这一点有很有意思的讨论。
- **跟其他程序员交流，读别人写的程序。** 这比读任何书、上任何课都管用。
- 如果想的话，去**大学**读四年（或继续读研）。文凭能帮你够到一些设了学历门槛的岗位，系统的训练也会让你对这个领域的原理理解得更深。但如果你不喜欢学校，凭着自觉和投入，照样能在工作中攒出同等经验。不管走哪条路，光靠读书肯定不够。《新黑客词典》（*The New Hacker's Dictionary*）的作者埃里克·雷蒙德（Eric Raymond）说过：**「计算机科学教育不会把谁自动变成编程专家，就像研究画笔和颜料不会把谁变成画画大师一样。」** 我招过的最出色的程序员之一（Jamie Zawinski）只有高中学历，可他做出了 [XEmacs](http://www.xemacs.org) 和早期 [Mozilla/Netscape](http://www.mozilla.org) 等一批很棒的软件，有专门以他命名的 [粉丝新闻组](http://groups.google.com/groups?q=alt.fan.jwz&meta=site%3Dgroups)，还赚够了钱买下属于自己的 [夜店](http://en.wikipedia.org/wiki/DNA_Lounge)。
- **和其他程序员一起做项目。** 在一些项目里当最好的程序员，在另一些项目里当最差的那一个。当最强的人时，你能练怎么带项目、怎么用清晰的方向带动别人；当最差的人时，你能近距离看高手怎么干活，顺便见识一下他们最不想碰的活儿长什么样（因为他们会把那些活派给你）。
- **接手维护别人写过的项目。** 试着读懂一套完全由别人写的程序，体会一下原作者早就离开时，摸清代码逻辑、修好问题有多费劲。自己踩过这轮坑，就会琢磨怎么设计程序，好让后来接手你代码的人轻松一点。
- **至少学六门编程语言。** 最好覆盖这些类型：一门强调类抽象的语言（如 Java 或 C++）、一门强调函数式抽象的语言（如 Lisp、ML 或 Haskell）、一门支持语法抽象的语言（如 Lisp）、一门支持声明式规约的语言（如 Prolog 或 C++ 模板），以及一门强调并行计算的语言（如 Clojure 或 Go）。
- **别忘了「计算机科学」里还有「计算机」三个字。** 知道你的机器执行一条指令大概花多久，从内存里取一个字（命中缓存和未命中缓存）各花多久，从磁盘连续读取数据花多久，磁头寻道跳到新位置又花多久。（[参考数字见文末附表。](#answers)）
- **参与一次语言标准化工作。** 可以是 ANSI C++ 标准委员会，也可以只是决定团队内部代码规范到底用 2 个空格还是 4 个空格缩进。不管大小，你都会真切见识到别人对一门语言的偏好有多强烈，也能多少理解他们为什么这么坚持。
- **然后有自知之明，尽早从语言标准化的泥潭里抽身。**

把这些条条框框放在一起看，就知道单靠读书能走多远其实很有限。第一个孩子出生前，我把市面上教人带娃的《育儿指南》都买回来通读了一遍，结果孩子一落地，我还是觉得自己像个完全不会上手的新手。30 个月后第二个孩子出生，我有没有把那堆书再拿出来复习一遍？没有。我直接靠带老大攒下来的经验，事实证明，那些亲身经历比专家写下的几千页书有用得多，也靠谱得多。

弗雷德·布鲁克斯（Fred Brooks）在他的经典论文 [《没有银弹》](http://en.wikipedia.org/wiki/No_Silver_Bullet)（*No Silver Bullet*）里，给培养优秀软件设计师开过三步方子：

1. 尽早、系统地识别出有潜力的顶级设计师。
2. 给他们配职业导师，规划成长路径，并认真维护职业档案。
3. 给正在成长的设计师创造机会，让他们彼此交流、互相启发。

这套做法暗含一个前提：有些人本来就带着成为优秀软件设计师的潜质，要做的只是把他们带出来。[艾伦·佩利](http://www-pu.informatik.uni-tuebingen.de/users/klaeren/epigrams.html) 说得更精炼：「谁都能被教会怎么雕石头，但对米开朗基罗来说，你得教他怎么停手不去雕。优秀的程序员也一样。」佩利的意思是，真正厉害的人身上有某种超出训练之外的特质。可这特质是从哪儿来的？天生的吗？还是勤恳练出来的？

皮克斯动画《料理鼠王》（*Ratatouille*）里，虚构的名厨古斯托（Auguste Gusteau）说过：「人人都能做菜，但只有无畏者才能成就伟大。」在我看来，这里的「无畏」，其实更像是**愿意把自己生命里相当大的一段时光拿来做刻意练习**。不过，用「无畏」来概括这份投入，倒也贴切。或者用片里评论家安东·伊戈（Anton Ego）最后的话来说：**「不是每个人都能成为伟大的艺术家，但伟大的艺术家可能来自任何地方。」**

所以，放心去买那本 Java、Ruby、JavaScript 或 PHP 入门书吧，你多半能从中捞到点有用的东西。但别指望在 24 小时或 21 天里改变人生，或者真正变成一名职业程序员。不如换个想法，在接下来的 **24 个月**里踏实坚持改进，怎么样？嗯，这回你才算真正上路了。

---

## 参考文献

- Bloom, Benjamin (编), [《培养年轻人的才华》](http://www.amazon.com/exec/obidos/ASIN/034531509X)（*Developing Talent in Young People*）, Ballantine, 1985.
- Brooks, Fred, [《没有银弹》](http://citeseer.nj.nec.com/context/7718/0)（*No Silver Bullets*）, IEEE Computer, 第 20 卷第 4 期, 1987, 第 10–19 页.
- <span id="bh">Bryan, W.L. & Harter, N., "Studies on the telegraphic language: The acquisition of a hierarchy of habits", *Psychology Review*, 1899, 8, 345–375.</span>
- Hayes, John R., [《完全问题解决者》](http://www.amazon.com/exec/obidos/ASIN/0805803092)（*Complete Problem Solver*）, Lawrence Erlbaum, 1989.
- <span id="cs">Chase, William G. & Simon, Herbert A., ["Perception in Chess"](http://books.google.com/books?id=dYPSHAAACAAJ), *Cognitive Psychology*, 1973, 4, 55–81.</span>
- Lave, Jean, [《实践中的认知》](http://www.amazon.com/exec/obidos/ASIN/0521357349)（*Cognition in Practice: Mind, Mathematics, and Culture in Everyday Life*）, 剑桥大学出版社, 1988.

---

<span id="answers"></span>

## 附表：常见计算机操作的大致耗时

一台典型个人电脑执行各类常见操作的大致时间：

| 计算机操作 | 大致耗时 |
| :--- | ---: |
| 执行一条典型指令（execute typical instruction） | $1/1,000,000,000$ 秒 = **1 纳秒 (ns)** |
| 从 L1 缓存读取数据（fetch from L1 cache memory） | **0.5 纳秒** |
| 分支预测失败（branch misprediction） | **5 纳秒** |
| 从 L2 缓存读取数据（fetch from L2 cache memory） | **7 纳秒** |
| 互斥锁加锁/解锁（Mutex lock/unlock） | **25 纳秒** |
| 从主内存读取数据（fetch from main memory） | **100 纳秒** |
| 通过 1Gbps 网络发送 2KB 数据 | **20,000 纳秒**（20 微秒） |
| 从内存顺序读取 1MB 数据 | **250,000 纳秒**（250 微秒） |
| 磁盘磁头寻道至新位置（disk seek） | **8,000,000 纳秒**（8 毫秒） |
| 从磁盘顺序读取 1MB 数据 | **20,000,000 纳秒**（20 毫秒） |
| 数据包在美国与欧洲之间往返一趟（Round trip） | **150 毫秒 = 150,000,000 纳秒** |

---

## 附录一：第一门编程语言怎么选？

很多人写信问我，入门第一门编程语言该选哪一门。没有标准答案，但可以参考下面三条思路：

- **跟着朋友选。** 有人问我「该用什么操作系统，Windows、Unix 还是 Mac？」时，我通常回答：「你的朋友们用什么，你就用什么。」随时能找身边人请教带来的便利，足以盖过不同系统或语言本身的那点差别。顺便也想想「未来的朋友」：要是长期走下去，你会待在哪个社区里？这门语言的社区是在不断壮大，还是冷冷清清？遇到卡壳时，好不好找书、找网站、找论坛问人？你喜不喜欢那个论坛里的人？
- **保持简单。** 像 C++ 和 Java 这样的语言，是为大型专业团队开发大工程、并且抠运行时性能而设计的。所以它们身上背着一整套应付大项目的复杂机制。你眼下只是想学会编程，用不着那些负担，你需要一门专门设计给单个新手轻松上手、好记好用的语言。
- **选能互动玩起来的。** 换作学弹钢琴，你更愿意用哪一种方式：正常的「交互模式」，按下一个键立刻听到声音；还是「批处理模式」，必须一口气把整首曲子弹完，最后才能听到刚才弹出的声音？显而易见，有即时反馈的交互模式好学得多，编程也一样。挑一门带交互模式（REPL）的语言，多在里面动手试。

按这三条标准，我推荐把 **[Python](http://python.org)** 或 **[Scheme](http://www.schemers.org)** 作为第一门语言。另一个不错的选择是 **JavaScript**，倒不是因为它为初学者设计得多完美，而是网上的互动教程非常丰富，比如 [可汗学院的在线编程课](https://www.khanacademy.org/computing/cs/programming)。当然，每个人情况不同，还有其他好选择。如果你的年纪还是个位数，可能会更喜欢 [Alice](http://alice.org)、[Squeak](http://www.squeak.org/) 或 [Blockly](https://blockly-demo.appspot.com/static/apps/index.html)（其实大人用起来也挺有趣）。最重要的一件事只有一句：**定下来，然后开始写。**

---

## 附录二：推荐书籍与其他资源

也有很多人问该读什么书、看什么网站。我再重复一遍：「光靠读书不够。」不过我确实有几本愿意推荐的书：

- **Scheme：** 阿贝尔森与萨斯曼（Abelson & Sussman）合著的 [《计算机程序的构造和解释》](http://www.amazon.com/gp/product/0262011530)（*Structure and Interpretation of Computer Programs*，简称 **SICP**），很可能是最好的计算机科学导论书，把编程讲成了一种理解计算机科学的方式。网上有免费的 [配套授课视频](http://www.swiss.ai.mit.edu/classes/6.001/abelson-sussman-lectures/)，也能直接读到 [全书在线版](http://mitpress.mit.edu/sicp/full-text/book/book.html)。这本书有难度，可能会劝退一部分适合走更平缓路径的读者。
- **Scheme：** 费莱森（Felleisen）等人合著的 [《程序设计方法》](http://www.amazon.com/gp/product/0262062186)（*How to Design Programs*），是讲如何优雅、实用地设计程序的极佳读物。
- **Python：** 约翰·泽尔（John Zelle）所著的 [《Python 编程：计算机科学导论》](http://www.amazon.com/gp/product/1887902996)（*Python Programming: An Intro to CS*），是一本用 Python 讲计算机科学入门的好教材。
- **Python：** [Python.org](http://python.org) 官网上整理了不少实用的 [新手入门教程](http://wiki.python.org/moin/BeginnersGuide)。
- **Oz：** 范·罗伊与哈里迪（Van Roy & Haridi）合著的 [《计算机编程的概念、技术与模型》](http://www.amazon.com/gp/product/0262220695)（*Concepts, Techniques, and Models of Computer Programming*），被不少人看作现代版 SICP。它带你走过编程里的核心思想，覆盖面比 SICP 更广，读起来或许也更顺手。书里用的是 Oz 这门不怎么出名的语言，但用来当理解其他各种编程语言的跳板非常合适。

---

## 附注

网友 T. Capey 提到，现在去亚马逊看 [《完全问题解决者》](http://www.amazon.com/exec/obidos/ASIN/0805803092)（前面引用过的 Hayes 1989 年著作）页面时，底下的「买过这本书的人也买了」推荐栏里，放着《21 天自学孟加拉语》和《自学语法与文体》。我猜很大一部分点进那本书页面的访客，大概都是从我这篇网页顺藤摸瓜过去的。感谢 Ross Cohen 帮忙查证希波克拉底格言的完整原文。
