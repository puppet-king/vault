import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { defineConfig, createContentLoader } from 'vitepress';
import { works } from './theme/works.mjs';

try {
  process.loadEnvFile('.env');
} catch {}

let audioDurations = {};
try {
  const rawCache = JSON.parse(fsSync.readFileSync('.vitepress/cache/tts-uploaded.json', 'utf8'));
  for (const [k, v] of Object.entries(rawCache)) {
    if (v?.duration > 0) audioDurations[k] = v.duration;
  }
} catch {}

const SITE_URL = process.env.SITE_URL || 'https://example.com';
const BAIDU_VERIFICATION = process.env.BAIDU_SITE_VERIFICATION || '';
const ICP_NUMBER = process.env.ICP_NUMBER || '';
const QINIU_DOMAIN = (process.env.QINIU_DOMAIN || '').replace(/\/+$/, '');
const SITE_TITLE = '导哥的知识库';
const SITE_DESC = '导哥的个人知识库。聊 AI、拆技术、精译海外经典长文，也记录独立开发与思考。不贩卖焦虑，只把事讲明白。';

async function generateMetaFiles(outDir) {
  const posts = await createContentLoader(['posts/**/*.md', 'translations/**/index.md'], {
    includeSrc: true
  }).load();

  posts.sort((a, b) => new Date(b.frontmatter.date || 0) - new Date(a.frontmatter.date || 0));

  // 1. 生成 rss.xml
  const rssItems = posts
    .map(post => {
      const title = post.frontmatter.title || post.url;
      const link = `${SITE_URL}${post.url}`;
      const pubDate = post.frontmatter.date ? new Date(post.frontmatter.date).toUTCString() : new Date().toUTCString();
      const desc = post.frontmatter.description || '';
      return `    <item>
      <title><![CDATA[${title}]]></title>
      <link>${link}</link>
      <guid>${link}</guid>
      <pubDate>${pubDate}</pubDate>
      <description><![CDATA[${desc}]]></description>
    </item>`;
    })
    .join('\n');

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${SITE_TITLE}</title>
    <link>${SITE_URL}</link>
    <description>${SITE_DESC}</description>
    <language>zh-CN</language>
${rssItems}
  </channel>
</rss>
`;

  // 2. 生成 robots.txt
  const robotsTxt = `User-agent: *
Allow: /
Disallow: /stats

Sitemap: ${SITE_URL}/sitemap.xml
# LLMs index: ${SITE_URL}/llms.txt
# LLMs full content: ${SITE_URL}/llms-full.txt
`;

  // 3. 生成 llms.txt（遵循 llmstxt.org 规范）
  const postListMd = posts
    .map(post => {
      const title = post.frontmatter.title || post.url;
      const link = `${SITE_URL}${post.url}`;
      const desc = post.frontmatter.description ? `: ${post.frontmatter.description}` : '';
      return `- [${title}](${link})${desc}`;
    })
    .join('\n');

  const worksListMd = works
    .map(w => `- **${w.name}${w.fullName ? `（${w.fullName}）` : ''}**: ${w.desc || ''}`)
    .join('\n');

  const llmsTxt = `# ${SITE_TITLE}

> ${SITE_DESC}

- [全量知识库正文 (llms-full.txt)](${SITE_URL}/llms-full.txt): 包含本站所有文章与译文的完整 Markdown 正文

## 文章与译文

${postListMd}

## 我的作品（微信小程序）

${worksListMd}
`;

  // 4. 生成 llms-full.txt（全站文章完整 Markdown 聚合）
  const fullSections = posts
    .map(post => {
      const title = post.frontmatter.title || post.url;
      const link = `${SITE_URL}${post.url}`;
      const body = (post.src || '').replace(/^---[\s\S]*?---\s*/, '').trim();
      return `================================================================================\nURL: ${link}\nTITLE: ${title}\n================================================================================\n\n${body}`;
    })
    .join('\n\n\n');

  const llmsFullTxt = `# ${SITE_TITLE} - Full Content\n\n> ${SITE_DESC}\n\n${fullSections}\n`;

  await fs.mkdir(outDir, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(outDir, 'rss.xml'), rssXml, 'utf8'),
    fs.writeFile(path.join(outDir, 'robots.txt'), robotsTxt, 'utf8'),
    fs.writeFile(path.join(outDir, 'llms.txt'), llmsTxt, 'utf8'),
    fs.writeFile(path.join(outDir, 'llms-full.txt'), llmsFullTxt, 'utf8')
  ]);
}

// 预生成到 public/ 目录，方便本地 dev 模式下也能直接访问
generateMetaFiles(path.resolve('public')).catch(() => {});

export default defineConfig({
  lang: 'zh-CN',
  title: SITE_TITLE,
  description: '导哥的个人知识库 · AI、技术随笔与海外经典长文精译',
  srcExclude: ['README.md', 'README-zh.md', '.agent/**', '.agents/**', 'drafts/**'],
  lastUpdated: true,
  head: [
    ['link', { rel: 'icon', type: 'image/png', href: '/favicon.png' }],
    ['link', { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
    ['link', { rel: 'apple-touch-icon', href: '/favicon.png' }],
    ...(BAIDU_VERIFICATION ? [['meta', { name: 'baidu-site-verification', content: BAIDU_VERIFICATION }]] : [])
  ],
  sitemap: {
    hostname: SITE_URL
  },
  markdown: {
    math: true,
    config(md) {
      // 支持 ==荧光笔高亮== 语法（兼容内部含行内代码）及修复中文括号旁 **加粗** 失效问题
      const applyPairTag = (children, marker, openTag, closeTag) => {
        let count = 0;
        for (const child of children) {
          if (child.type === 'text' || child.type === 'html_inline') {
            count += child.content.split(marker).length - 1;
          }
        }
        if (count < 2) return;
        let pairsLeft = Math.floor(count / 2) * 2;
        let isOpen = false;
        for (const child of children) {
          if ((child.type === 'text' || child.type === 'html_inline') && child.content.includes(marker) && pairsLeft > 0) {
            child.type = 'html_inline';
            const parts = child.content.split(marker);
            let out = '';
            for (let i = 0; i < parts.length; i++) {
              out += parts[i];
              if (i < parts.length - 1) {
                if (pairsLeft > 0) {
                  out += isOpen ? closeTag : openTag;
                  isOpen = !isOpen;
                  pairsLeft--;
                } else {
                  out += marker;
                }
              }
            }
            child.content = out;
          }
        }
      };

      md.core.ruler.after('inline', 'mark_highlight', state => {
        let quoteDepth = 0;
        for (let i = 0; i < state.tokens.length; i++) {
          const token = state.tokens[i];
          if (token.type === 'blockquote_open') { quoteDepth++; continue; }
          if (token.type === 'blockquote_close') { quoteDepth = Math.max(0, quoteDepth - 1); continue; }
          if (quoteDepth > 0 && token.type === 'paragraph_open') {
            const next = state.tokens[i + 1];
            if (next && next.type === 'inline' && /^——/.test(next.content.trim())) {
              token.attrJoin('class', 'vp-quote-author');
            }
          }
          if (token.type !== 'inline' || !token.children) continue;
          applyPairTag(token.children, '==', '<mark class="vp-mark">', '</mark>');
          applyPairTag(token.children, '**', '<strong>', '</strong>');
        }
      });
    }
  },
  themeConfig: {
    logo: '/avatar.webp',
    audioBaseUrl: QINIU_DOMAIN ? `${QINIU_DOMAIN}/vault/audio` : '',
    audioDurations,
    nav: [
      { text: '首页', link: '/' },
      {
        text: '随笔',
        items: [
          { text: '从 AlphaGo 到机械臂：AI 用十年，终于走到了屏幕边缘', link: '/posts/ai-from-digital-to-physical/' },
          { text: '搜索这件事，是怎么学会读心术的', link: '/posts/evolution-of-search/' },
          { text: '文件命名指南', link: '/posts/file-naming-guide/' },
          { text: '我认为养成好习惯的一种方式', link: '/posts/joyful-learning/' },
          { text: '为什么技术总爱走回头路', link: '/posts/vdom-and-vapor-mode/' },
          { text: '如何写好一个提示词', link: '/posts/how-to-write-prompts/' },
          { text: 'CSS 动画缓动曲线指南', link: '/posts/css-easing/' }
        ]
      },
      {
        text: '译文',
        items: [
          { text: '正则表达式匹配本可以既简单又飞快', link: '/translations/regexp1/' },
          { text: '增强长期记忆（Augmenting Long-term Memory）', link: '/translations/ltm/' },
          { text: '当我们争论“理性”时，我们到底在争什么？', link: '/translations/arguing-about-rationality/' },
          { text: '费曼算法：高手没有秘籍，只有拼命思考', link: '/translations/thinkrealhard/' },
          { text: '伟大的互联网游戏（The Great Online Game）', link: '/translations/the-great-online-game/' },
          { text: '卡片笔记写作法实战指南', link: '/translations/smart-notes/' },
          { text: '自我对话与自我破坏', link: '/translations/self-talk-and-self-sabotage/' },
          { text: '什么是信号传递（Signaling）', link: '/translations/what-is-signaling/' },
          { text: '我人生中所有顺遂的事，都遵循同一套设计过程', link: '/translations/unfolding/' },
          { text: '创意迷宫（The Idea Maze）', link: '/translations/the-idea-maze/' },
          { text: '你为什么应该写作', link: '/translations/why-you-should-write/' },
          { text: '为什么你现在就该开始写博客', link: '/translations/why-have-a-blog/' },
          { text: '显而易见的设计永远会赢', link: '/translations/obvious-always-wins/' },
          { text: '地位即服务（StaaS）', link: '/translations/status-as-a-service/' },
          { text: '如何挑选一份真正适合你的职业', link: '/translations/picking-career/' },
          { text: '创业唯一重要的事（PMF）', link: '/translations/the-only-thing-that-matters/' },
          { text: '我写了《超级学习》：因为 AI，我会改写这些内容', link: '/translations/ultralearning-ai/' },
          { text: 'CSS Flexbox 交互式指南', link: '/translations/interactive-guide-to-flexbox/' },
          { text: '如何取得非凡成功', link: '/translations/how-to-be-successful/' },
          { text: '只要产品足够伟大，就不必面面俱到', link: '/translations/great-not-good/' },
          { text: '恐惧设定：我每月必做的最有价值练习', link: '/translations/fear-setting/' },
          { text: '六边形网格完全指南', link: '/translations/hexagons/' },
          { text: '你的生活方式，早就被设计好了', link: '/translations/your-lifestyle-has-already-been-designed/' },
          { text: '熵增定律：生活为何越来越复杂', link: '/translations/entropy/' },
          { text: '基本归因错误：为何难测人心', link: '/translations/fundamental-attribution-error/' },
          { text: '我怎么用 AI：我的大模型实习生', link: '/translations/how-i-ai/' },
          { text: '高效认知负荷：用好你的工作记忆', link: '/translations/productive-cognitive-load/' },
          { text: '来自地狱的反馈循环', link: '/translations/feedback-loop-from-hell/' },
          { text: '为什么要记一本“札记本”', link: '/translations/commonplace-book/' },
          { text: '快软件，就是好软件', link: '/translations/fast-software/' },
          { text: '2025 年的稀缺与丰裕', link: '/translations/scarcity-and-abundance-in-2025/' },
          { text: 'Figma 为何能赢', link: '/translations/why-figma-wins/' },
          { text: '公开学习：最快的成长方式', link: '/translations/learn-in-public/' },
          { text: '永无止境的当下', link: '/translations/never-ending-now/' },
          { text: '别爬错了山', link: '/translations/climbing-the-wrong-hill/' },
          { text: '协作的演进弧线：从 Slack 到 Figma', link: '/translations/the-arc-of-collaboration/' },
          { text: '如何获得动力：“先做点什么”原则', link: '/translations/how-to-get-motivated/' },
          { text: '先堆量，再谈刻意练习', link: '/translations/practice/' },
          { text: '幸存者偏差：被遗忘的失败者', link: '/translations/survivorship-bias/' },
          { text: '要钱还是要权：我为什么卖掉公司', link: '/translations/rich-vs-king-sold-company/' },
          { text: '金发姑娘法则：保持长久动力的秘诀', link: '/translations/goldilocks-rule/' },
          { text: '可得性偏误：脑海最先蹦出的陷阱', link: '/translations/availability-bias/' },
          { text: '从繁杂中筛出关键：爱因斯坦的化繁为简', link: '/translations/albert-einstein-simplicity/' },
          { text: '1% 法则：少数人为何拿走大部分回报', link: '/translations/the-1-percent-rule/' },
          { text: '用户讨厌 MVP，不如做一个 SLC 产品', link: '/translations/slc/' },
          { text: '为什么生活无法更简单', link: '/translations/why-life-cant-be-simpler/' },
          { text: '在日本做生意', link: '/translations/doing-business-in-japan/' },
          { text: '复杂性偏误：为什么我们偏爱复杂', link: '/translations/complexity-bias/' },
          { text: '为什么值得提升效率与执行速度', link: '/translations/productivity-velocity/' },
          { text: '谈薪指南：赚得更多，也更受重视', link: '/translations/salary-negotiation/' },
          { text: '目标塑造的是当下，不是未来', link: '/translations/goals/' },
          { text: '我默认自己低于平均水平', link: '/translations/below-average/' },
          { text: '放松一点，结果一样', link: '/translations/relax/' },
          { text: '程序员关于姓名的错误假设', link: '/translations/falsehoods-programmers-believe-about-names/' },
          { text: '把测试写成数据', link: '/translations/tests-as-data/' },
          { text: '互联网正在失去个性', link: '/translations/web-personality/' },
          { text: '创造者的品味', link: '/translations/taste/' },
          { text: '做生意如何改变你的思维', link: '/translations/business-psychology/' },
          { text: '能力圈：守住自己的边界', link: '/translations/circle-of-competence/' },
          { text: '我是个很慢的思考者', link: '/translations/slow/' },
          { text: '让链路追踪发挥更大价值', link: '/translations/tracing-analytics/' },
          { text: '你大概可以多收点钱', link: '/translations/you-can-probably-stand-to-charge-more/' },
          { text: '越快的 AI，越需要慢思考', link: '/translations/ma/' },
          { text: '切斯特顿的栅栏', link: '/translations/chestertons-fence/' },
          { text: '如何写出有用的文章', link: '/translations/useful/' },
          { text: '对其他一切说“不”', link: '/translations/no2/' },
          { text: '没有什么事像看起来那么简单', link: '/translations/nothing-is-as-simple-as-it-seems/' },
          { text: '只是个普通小兵，怎么把事做成', link: '/translations/getting-things-done-when-youre-only-a-grunt/' },
          { text: '来自过去的来信：关于怀旧', link: '/translations/thoughts-on-nostalgia/' },
          { text: '帕默斯顿勋爵论编程', link: '/translations/lord-palmerston-on-programming/' },
          { text: '表单报错的 10 条设计指南', link: '/translations/errors-forms-design-guidelines/' },
          { text: '如何创办谷歌（How to Start Google）', link: '/translations/google/' },
          { text: '不能说的话（What You Can\'t Say）', link: '/translations/say/' },
          { text: '我有几个问题（I Have A Few Questions）', link: '/translations/i-have-a-few-questions/' },
          { text: '该做什么（What to Do）', link: '/translations/do/' },
          { text: '开发抽象层（The Development Abstraction Layer）', link: '/translations/the-development-abstraction-layer/' },
          { text: '走自己的路（Do It Your Way）', link: '/translations/your-way-is-the-only-way/' },
          { text: '随笔的引力场（The Shape of the Essay Field）', link: '/translations/field/' },
          { text: '拥有一个自己的项目（A Project of One\'s Own）', link: '/translations/own/' },
          { text: '7 个实用的 UI 动效技巧', link: '/translations/7-practical-animation-tips/' },
          { text: '如何赚到十亿美元（How to Earn a Billion Dollars）', link: '/translations/earn/' },
          { text: '为什么必须阅读（The Need to Read）', link: '/translations/read/' },
          { text: '早期作品（Early Work）', link: '/translations/early/' },
          { text: '无痛缺陷跟踪指南', link: '/translations/painless-bug-tracking/' },
          { text: '创业最难学会的七条铁律', link: '/translations/startuplessons/' },
          { text: '也许没必要做“软删除”', link: '/translations/soft-deletion/' },
          { text: '循证排期法（EBS）', link: '/translations/ebs/' },
          { text: '超越聪明（Beyond Smart）', link: '/translations/smart/' },
          { text: '真挚的力量（Earnestness）', link: '/translations/earnest/' },
          { text: '如何努力工作', link: '/translations/hwh/' },
          { text: '如何独立思考', link: '/translations/think/' },
          { text: '创始人模式（Founder Mode）', link: '/translations/foundermode/' },
          { text: '超线性回报', link: '/translations/superlinear/' },
          { text: '花钱的艺术与科学', link: '/translations/spending-money/' },
          { text: '四炉灶理论：工作与生活平衡的真相', link: '/translations/four-burners-theory/' },
          { text: '甘愿显得愚蠢', link: '/translations/look-stupid/' },
          { text: '如何反驳（反驳金字塔）', link: '/translations/disagree/' },
          { text: '如何制定真正有效的设计原则', link: '/translations/developing-design-principles/' },
          { text: '你脑海中的头号念头', link: '/translations/top-idea/' },
          { text: '创造者与管理者的时间表', link: '/translations/makersschedule/' },
          { text: '迪特·拉姆斯：好设计的十项原则', link: '/translations/dieter-rams-10-principles/' },
          { text: '乔尔测试：12 步写出好代码', link: '/translations/joel-test/' },
          { text: '好产品经理，坏产品经理', link: '/translations/good-pm-bad-pm/' },
          { text: '打造一亿美元公司的五种方式', link: '/translations/five-ways-to-100m/' },
          { text: '抽象漏洞法则', link: '/translations/leaky-abstractions/' },
          { text: '十年学会编程', link: '/translations/21-days/' },
          { text: '金钱心理学', link: '/translations/the-psychology-of-money/' },
          { text: '默认存活还是默认死亡？', link: '/translations/aord/' },
          { text: '深度工作的苦与乐', link: '/translations/deep-work/' },
          { text: '杰维斯法则', link: '/translations/gervais-principle/' },
          { text: '如何不靠运气变得富有', link: '/translations/rich/' },
          { text: '别自称“程序员”', link: '/translations/dont-call-yourself-a-programmer/' },
          { text: '一千个铁杆粉丝', link: '/translations/1000-true-fans/' },
          { text: '要么“太棒了”，要么“不”', link: '/translations/hellyeah/' },
          { text: '世界运转的微小法则', link: '/translations/little-ways/' },
          { text: '顺应 Web 的纹理', link: '/translations/the-webs-grain/' },
          { text: '多元思维模型大全', link: '/translations/mental-models/' },
          { text: '人生的尾声', link: '/translations/the-tail-end/' },
          { text: '如何做出卓越的工作', link: '/translations/greatwork/' },
          { text: '知识拆解二十条准则', link: '/translations/twenty-rules/' },
          { text: '用间隔重复记住编程语言', link: '/translations/srs/' },
          { text: '品牌时代', link: '/translations/brandage/' },
          { text: '何时去做自己热爱的事', link: '/translations/when/' },
          { text: '如何亏掉时间与金钱', link: '/translations/selfindulgence/' }
        ]
      },
      { text: '作品', link: '/works' },
      { text: '关于', link: '/about' },
      { text: 'RSS', link: '/rss.xml', target: '_blank' }
    ],
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            displayDetails: '显示详细列表',
            backButtonTitle: '关闭搜索',
            noResultsText: '无法找到相关结果',
            resetButtonTitle: '清除查询条件',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' }
          }
        }
      }
    },
    lastUpdated: {
      text: '最后更新于',
      formatOptions: { dateStyle: 'short', timeStyle: 'short' }
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/puppet-king/vault' }
    ],
    outline: {
      level: [2, 3],
      label: '目录'
    },
    footer: {
      copyright: `©2026 导哥${ICP_NUMBER ? ` &nbsp;<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">${ICP_NUMBER}</a>` : ''}`
    }
  },
  async buildEnd(siteConfig) {
    await generateMetaFiles(siteConfig.outDir);
  }
});
