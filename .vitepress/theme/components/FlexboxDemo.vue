<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  mode: {
    type: String,
    default: 'four-layouts' // 'four-layouts' | 'direction' | 'align' | 'grow-basis' | 'shrink' | 'min-width' | 'spacing' | 'wrap'
  }
});

// Mode 1: 4 layouts for the price of 1
const fourWidth = ref(540);
const fourStageLabel = computed(() => {
  if (fourWidth.value >= 460) return '布局 1：单行水平展开（姓名 + 邮箱 + 按钮）';
  if (fourWidth.value >= 350) return '布局 2：姓名与邮箱同行，提交按钮自动折行撑满';
  if (fourWidth.value >= 275) return '布局 3：姓名独占首行，邮箱与按钮拼成第二行';
  return '布局 4：窄屏三行垂直堆叠';
});

// Mode 2: display & flex-direction
const dirDisplay = ref('flex'); // 'block' | 'flex'
const dirAxis = ref('row'); // 'row' | 'column'
const showAxes = ref(true);

// Mode 3: justify-content, align-items, align-self
const alignDir = ref('row');
const justifyVal = ref('flex-start');
const alignItemsVal = ref('stretch');
const alignSelfVal = ref('auto');

// Mode 4: flex-basis & flex-grow
const gbDir = ref('row');
const gbBasis1 = ref(90);
const gbGrow1 = ref(1);
const gbGrow2 = ref(1);
const gbTotalUnits = computed(() => gbGrow1.value + gbGrow2.value);

// Mode 5: flex-shrink & circle anti-squash
const shrinkTab = ref('ratio'); // 'ratio' | 'circles'
const shrinkContainerW = ref(400);
const shrinkFactor1 = ref(3);
const circleContainerW = ref(260);
const circleShrink = ref(1);

const shrinkCalc = computed(() => {
  const b1 = 250;
  const b2 = 250;
  const totalBasis = b1 + b2;
  const deficit = Math.max(0, totalBasis - shrinkContainerW.value);
  const wSum = shrinkFactor1.value * b1 + 1 * b2;
  const loss1 = deficit > 0 && wSum > 0 ? deficit * ((shrinkFactor1.value * b1) / wSum) : 0;
  const loss2 = deficit > 0 && wSum > 0 ? deficit * ((1 * b2) / wSum) : 0;
  const actual1 = Math.max(0, b1 - loss1);
  const actual2 = Math.max(0, b2 - loss2);
  return {
    deficit: Math.round(deficit),
    actual1: Math.round(actual1),
    actual2: Math.round(actual2),
    pct1: Math.round((loss1 / b1) * 100),
    pct2: Math.round((loss2 / b2) * 100)
  };
});

// Mode 6: min-width gotcha
const minTab = ref('search'); // 'search' | 'word'
const minContainerW = ref(250);
const minFix = ref(false);

// Mode 7: gap & auto margins
const spacingGap = ref(12);
const autoMarginRight = ref(true);
const autoMarginLeft = ref(false);

// Mode 8: flex-wrap & align-content
const wrapMode = ref('wrap'); // 'nowrap' | 'wrap'
const wrapContainerW = ref(390);
const wrapAlignItems = ref('flex-start');
const wrapAlignContent = ref('stretch');
</script>

<template>
  <!-- ================================================================= -->
  <!-- MODE 1: 4 LAYOUTS FOR THE PRICE OF 1                              -->
  <!-- ================================================================= -->
  <div v-if="props.mode === 'four-layouts'" class="fbd-card">
    <div class="fbd-header">
      <div>
        <div class="fbd-title">交互演示：零媒体查询实现「一套代码、四种响应布局」</div>
        <div class="fbd-subtitle">拖动下方容器宽度滑块，观察三个元素仅靠 flex-grow + flex-basis + flex-wrap 自动重组。</div>
      </div>
      <span class="fbd-badge">{{ fourWidth }}px</span>
    </div>

    <div class="fbd-slider-bar">
      <label>容器宽度</label>
      <input v-model.number="fourWidth" type="range" min="220" max="580" step="2" class="fbd-slider" />
      <span class="fbd-stage-tag">{{ fourStageLabel }}</span>
    </div>

    <div class="fbd-stage-center">
      <div class="fbd-resizable-box" :style="{ width: `${fourWidth}px`, maxWidth: '100%' }">
        <form class="fbd-demo-form" @submit.prevent>
          <label class="fbd-form-field fbd-field-name">
            <span>姓名 Name <small>(basis 140 · grow 1)</small></span>
            <input type="text" placeholder="林小满" readonly />
          </label>
          <label class="fbd-form-field fbd-field-email">
            <span>邮箱 Email <small>(basis 180 · grow 3)</small></span>
            <input type="email" placeholder="hello@example.com" readonly />
          </label>
          <button type="button" class="fbd-form-btn">提交</button>
        </form>
      </div>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 2: DISPLAY & FLEX-DIRECTION                                  -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'direction'" class="fbd-card">
    <div class="fbd-header">
      <div>
        <div class="fbd-title">交互演示：布局模式切换与主轴 / 交叉轴方向</div>
        <div class="fbd-subtitle">对比 Flow 流式布局与 Flexbox，切换 row / column 观察主轴方向变化。</div>
      </div>
      <div class="fbd-controls">
        <button type="button" class="fbd-tab" :class="{ 'is-active': dirDisplay === 'block' }" @click="dirDisplay = 'block'">display: block</button>
        <button type="button" class="fbd-tab" :class="{ 'is-active': dirDisplay === 'flex' }" @click="dirDisplay = 'flex'">display: flex</button>
        <template v-if="dirDisplay === 'flex'">
          <button type="button" class="fbd-tab" :class="{ 'is-active': dirAxis === 'row' }" @click="dirAxis = 'row'">row</button>
          <button type="button" class="fbd-tab" :class="{ 'is-active': dirAxis === 'column' }" @click="dirAxis = 'column'">column</button>
        </template>
        <label class="fbd-check">
          <input v-model="showAxes" type="checkbox" /> 显示坐标轴
        </label>
      </div>
    </div>

    <div class="fbd-canvas-wrap">
      <div
        class="fbd-canvas"
        :style="{
          display: dirDisplay,
          flexDirection: dirAxis,
          minHeight: '190px'
        }"
      >
        <div v-if="dirDisplay === 'flex' && showAxes" class="fbd-axis-overlay">
          <div :class="['fbd-axis-line', dirAxis === 'row' ? 'is-horiz is-primary' : 'is-vert is-primary']">
            <span>主轴 Primary Axis</span>
          </div>
          <div :class="['fbd-axis-line', dirAxis === 'row' ? 'is-vert is-cross' : 'is-horiz is-cross']">
            <span>交叉轴 Cross Axis</span>
          </div>
        </div>
        <div v-for="word in ['Hello', 'to', 'the', 'world']" :key="word" class="fbd-box">
          {{ word }}
        </div>
      </div>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 3: JUSTIFY-CONTENT / ALIGN-ITEMS / ALIGN-SELF                -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'align'" class="fbd-card">
    <div class="fbd-header">
      <div>
        <div class="fbd-title">交互演示：主轴分布（justify-content）与交叉轴对齐（align-items / align-self）</div>
        <div class="fbd-subtitle">注意橙色高亮的第 2 项如何通过 align-self 独立脱离整组的交叉轴对齐。</div>
      </div>
      <div class="fbd-controls">
        <button type="button" class="fbd-tab" :class="{ 'is-active': alignDir === 'row' }" @click="alignDir = 'row'">row</button>
        <button type="button" class="fbd-tab" :class="{ 'is-active': alignDir === 'column' }" @click="alignDir = 'column'">column</button>
      </div>
    </div>

    <div class="fbd-control-grid">
      <div class="fbd-select-group">
        <label>justify-content（主轴整组分布）</label>
        <select v-model="justifyVal" class="fbd-select">
          <option value="flex-start">flex-start</option>
          <option value="center">center</option>
          <option value="flex-end">flex-end</option>
          <option value="space-between">space-between</option>
          <option value="space-around">space-around</option>
          <option value="space-evenly">space-evenly</option>
        </select>
      </div>
      <div class="fbd-select-group">
        <label>align-items（交叉轴逐项对齐）</label>
        <select v-model="alignItemsVal" class="fbd-select">
          <option value="stretch">stretch（默认）</option>
          <option value="flex-start">flex-start</option>
          <option value="center">center</option>
          <option value="flex-end">flex-end</option>
          <option value="baseline">baseline</option>
        </select>
      </div>
      <div class="fbd-select-group">
        <label>第 2 项 align-self（单项覆盖）</label>
        <select v-model="alignSelfVal" class="fbd-select">
          <option value="auto">auto（跟随 align-items）</option>
          <option value="stretch">stretch</option>
          <option value="flex-start">flex-start</option>
          <option value="center">center</option>
          <option value="flex-end">flex-end</option>
        </select>
      </div>
    </div>

    <div class="fbd-canvas-wrap">
      <div
        class="fbd-canvas"
        :style="{
          display: 'flex',
          flexDirection: alignDir,
          justifyContent: justifyVal,
          alignItems: alignItemsVal,
          height: alignDir === 'row' ? '180px' : '250px'
        }"
      >
        <div class="fbd-box">Hello</div>
        <div class="fbd-box is-amber" :style="{ alignSelf: alignSelfVal }">to (self)</div>
        <div class="fbd-box" style="font-size: 1.15rem">the</div>
        <div class="fbd-box">World</div>
      </div>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 4: FLEX-BASIS & FLEX-GROW                                    -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'grow-basis'" class="fbd-card">
    <div class="fbd-header">
      <div>
        <div class="fbd-title">交互演示：理想尺寸（flex-basis）与剩余空间瓜分（flex-grow）</div>
        <div class="fbd-subtitle">调整两项的 flex-grow 权重与第 1 项的 flex-basis，观察剩余空间如何按比例分配。</div>
      </div>
      <div class="fbd-controls">
        <button type="button" class="fbd-tab" :class="{ 'is-active': gbDir === 'row' }" @click="gbDir = 'row'">row</button>
        <button type="button" class="fbd-tab" :class="{ 'is-active': gbDir === 'column' }" @click="gbDir = 'column'">column</button>
      </div>
    </div>

    <div class="fbd-control-grid">
      <div class="fbd-select-group">
        <label>项 1 flex-basis: <strong>{{ gbBasis1 }}px</strong></label>
        <input v-model.number="gbBasis1" type="range" min="40" max="200" step="10" class="fbd-slider" />
      </div>
      <div class="fbd-select-group">
        <label>项 1 flex-grow: <strong>{{ gbGrow1 }}</strong></label>
        <div class="fbd-stepper">
          <button type="button" class="fbd-tab" @click="gbGrow1 = Math.max(0, gbGrow1 - 1)">−</button>
          <button type="button" class="fbd-tab" @click="gbGrow1 = Math.min(5, gbGrow1 + 1)">+</button>
        </div>
      </div>
      <div class="fbd-select-group">
        <label>项 2 flex-grow: <strong>{{ gbGrow2 }}</strong></label>
        <div class="fbd-stepper">
          <button type="button" class="fbd-tab" @click="gbGrow2 = Math.max(0, gbGrow2 - 1)">−</button>
          <button type="button" class="fbd-tab" @click="gbGrow2 = Math.min(5, gbGrow2 + 1)">+</button>
        </div>
      </div>
    </div>

    <div class="fbd-canvas-wrap">
      <div
        class="fbd-canvas"
        :style="{
          display: 'flex',
          flexDirection: gbDir,
          gap: '8px',
          height: gbDir === 'column' ? '260px' : '110px'
        }"
      >
        <div
          class="fbd-box"
          :style="{ flexBasis: `${gbBasis1}px`, flexGrow: gbGrow1 }"
        >
          <span>项 1</span>
          <small>basis: {{ gbBasis1 }}px · grow: {{ gbGrow1 }}</small>
        </div>
        <div
          class="fbd-box is-amber"
          :style="{ flexBasis: '80px', flexGrow: gbGrow2 }"
        >
          <span>项 2</span>
          <small>basis: 80px · grow: {{ gbGrow2 }}</small>
        </div>
      </div>
    </div>

    <div class="fbd-footnote">
      <template v-if="gbTotalUnits > 0">
        剩余空间总份数 = <code>{{ gbGrow1 }} + {{ gbGrow2 }} = {{ gbTotalUnits }}</code>：项 1 分得 <strong>{{ gbGrow1 }}/{{ gbTotalUnits }}</strong>，项 2 分得 <strong>{{ gbGrow2 }}/{{ gbTotalUnits }}</strong>。
      </template>
      <template v-else>
        两项的 <code>flex-grow</code> 均为 0：谁也不吞噬剩余空间，右侧留出空白。
      </template>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 5: FLEX-SHRINK & ANTI-SQUASH CIRCLES                         -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'shrink'" class="fbd-card">
    <div class="fbd-header">
      <div>
        <div class="fbd-title">交互演示：空间不足时的赤字分摊（flex-shrink）与防止图标压扁</div>
        <div class="fbd-subtitle">把容器宽度拉到 500px 以下，观察两项如何按 flex-shrink 比例承担缺失的像素。</div>
      </div>
      <div class="fbd-controls">
        <button type="button" class="fbd-tab" :class="{ 'is-active': shrinkTab === 'ratio' }" @click="shrinkTab = 'ratio'">赤字分摊比例</button>
        <button type="button" class="fbd-tab" :class="{ 'is-active': shrinkTab === 'circles' }" @click="shrinkTab = 'circles'">防止圆球被压扁</button>
      </div>
    </div>

    <template v-if="shrinkTab === 'ratio'">
      <div class="fbd-control-grid">
        <div class="fbd-select-group">
          <label>容器宽度: <strong>{{ shrinkContainerW }}px</strong>（两项理想总宽 500px）</label>
          <input v-model.number="shrinkContainerW" type="range" min="240" max="560" step="10" class="fbd-slider" />
        </div>
        <div class="fbd-select-group">
          <label>项 1 flex-shrink: <strong>{{ shrinkFactor1 }}</strong>（项 2 固定为 1）</label>
          <input v-model.number="shrinkFactor1" type="range" min="0" max="4" step="1" class="fbd-slider" />
        </div>
      </div>

      <div class="fbd-stage-center">
        <div
          class="fbd-resizable-box fbd-shrink-row"
          :style="{ width: `${shrinkContainerW}px`, maxWidth: '100%' }"
        >
          <div class="fbd-box fbd-shrink-item" :style="{ flexBasis: '250px', flexShrink: shrinkFactor1 }">
            <strong>项 1 (shrink: {{ shrinkFactor1 }})</strong>
            <small>实际约 {{ shrinkCalc.actual1 }}px（缩减 {{ shrinkCalc.pct1 }}%）</small>
          </div>
          <div class="fbd-box is-amber fbd-shrink-item" :style="{ flexBasis: '250px', flexShrink: 1 }">
            <strong>项 2 (shrink: 1)</strong>
            <small>实际约 {{ shrinkCalc.actual2 }}px（缩减 {{ shrinkCalc.pct2 }}%）</small>
          </div>
        </div>
      </div>

      <div class="fbd-footnote">
        <template v-if="shrinkCalc.deficit > 0">
          当前空间赤字 = <code>500 - {{ shrinkContainerW }} = {{ shrinkCalc.deficit }}px</code>。
          项 1 承担 <code>{{ shrinkFactor1 }}/{{ shrinkFactor1 + 1 }}</code>，项 2 承担 <code>1/{{ shrinkFactor1 + 1 }}</code>。
        </template>
        <template v-else>
          当前容器宽度 ≥ 500px，空间充足，<code>flex-shrink</code> 此时完全不生效！
        </template>
      </div>
    </template>

    <template v-else>
      <div class="fbd-control-grid">
        <div class="fbd-select-group">
          <label>容器宽度: <strong>{{ circleContainerW }}px</strong></label>
          <input v-model.number="circleContainerW" type="range" min="180" max="500" step="10" class="fbd-slider" />
        </div>
        <div class="fbd-select-group">
          <label>左右圆球 flex-shrink</label>
          <div class="fbd-controls">
            <button type="button" class="fbd-tab" :class="{ 'is-active': circleShrink === 1 }" @click="circleShrink = 1">1（默认：被压扁）</button>
            <button type="button" class="fbd-tab" :class="{ 'is-active': circleShrink === 0 }" @click="circleShrink = 0">0（锁定正圆）</button>
          </div>
        </div>
      </div>

      <div class="fbd-stage-center">
        <div class="fbd-resizable-box fbd-circle-row" :style="{ width: `${circleContainerW}px`, maxWidth: '100%' }">
          <div class="fbd-ball" :style="{ flexShrink: circleShrink }"></div>
          <div class="fbd-bar-mid">弹性文本条</div>
          <div class="fbd-ball" :style="{ flexShrink: circleShrink }"></div>
        </div>
      </div>
    </template>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 6: MINIMUM SIZE GOTCHA                                       -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'min-width'" class="fbd-card">
    <div class="fbd-header">
      <div>
        <div class="fbd-title">交互演示：「最小尺寸陷阱」与 min-width: 0px 一键修复</div>
        <div class="fbd-subtitle">把容器拉窄时，观察输入框或长英文词如何拒绝收缩并撑破容器。</div>
      </div>
      <div class="fbd-controls">
        <button type="button" class="fbd-tab" :class="{ 'is-active': minTab === 'search' }" @click="minTab = 'search'">搜索框示例</button>
        <button type="button" class="fbd-tab" :class="{ 'is-active': minTab === 'word' }" @click="minTab = 'word'">超长单词示例</button>
      </div>
    </div>

    <div class="fbd-control-grid">
      <div class="fbd-select-group">
        <label>容器宽度: <strong>{{ minContainerW }}px</strong></label>
        <input v-model.number="minContainerW" type="range" min="190" max="460" step="5" class="fbd-slider" />
      </div>
      <div class="fbd-select-group">
        <label>子元素 min-width 设置</label>
        <div class="fbd-controls">
          <button type="button" class="fbd-tab" :class="{ 'is-active': !minFix }" @click="minFix = false">auto（默认，会溢出）</button>
          <button type="button" class="fbd-tab" :class="{ 'is-active': minFix }" @click="minFix = true">0px（允许继续收缩）</button>
        </div>
      </div>
    </div>

    <div class="fbd-stage-center" style="overflow-x: auto; padding-bottom: 6px;">
      <div
        v-if="minTab === 'search'"
        class="fbd-resizable-box fbd-min-search"
        :style="{ width: `${minContainerW}px` }"
      >
        <input
          type="text"
          value="搜索商品关键词..."
          readonly
          class="fbd-search-input"
          :style="{ minWidth: minFix ? '0px' : 'auto' }"
        />
        <button type="button" class="fbd-form-btn" style="flex-shrink: 0;">搜索</button>
      </div>

      <div
        v-else
        class="fbd-resizable-box fbd-min-words"
        :style="{ width: `${minContainerW}px` }"
      >
        <div class="fbd-word-box" :style="{ minWidth: minFix ? '0px' : 'auto', overflow: minFix ? 'hidden' : 'visible', textOverflow: minFix ? 'ellipsis' : 'clip' }">
          最长的不可断词是 “sesquipedalian”。
        </div>
        <div class="fbd-word-box is-amber">这一栏全是短词。</div>
      </div>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 7: GAP & AUTO MARGINS                                        -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'spacing'" class="fbd-card">
    <div class="fbd-header">
      <div>
        <div class="fbd-title">交互演示：gap 间距与 margin: auto 吞噬剩余空间</div>
        <div class="fbd-subtitle">开启 Logo 的 margin-right: auto，看看剩余空间如何像一块弹簧把右侧导航推到尽头。</div>
      </div>
    </div>

    <div class="fbd-control-grid">
      <div class="fbd-select-group">
        <label>gap: <strong>{{ spacingGap }}px</strong></label>
        <input v-model.number="spacingGap" type="range" min="0" max="32" step="2" class="fbd-slider" />
      </div>
      <div class="fbd-select-group">
        <label>Logo 外边距控制</label>
        <div class="fbd-controls">
          <button type="button" class="fbd-tab" :class="{ 'is-active': autoMarginLeft }" @click="autoMarginLeft = !autoMarginLeft">
            margin-left: {{ autoMarginLeft ? 'auto' : '0' }}
          </button>
          <button type="button" class="fbd-tab" :class="{ 'is-active': autoMarginRight }" @click="autoMarginRight = !autoMarginRight">
            margin-right: {{ autoMarginRight ? 'auto' : '0' }}
          </button>
        </div>
      </div>
    </div>

    <div class="fbd-canvas-wrap">
      <div class="fbd-nav-demo" :style="{ gap: `${spacingGap}px` }">
        <div v-if="autoMarginLeft" class="fbd-auto-spacer">margin-left: auto</div>
        <div class="fbd-nav-item is-logo">Corpatech</div>
        <div v-if="autoMarginRight" class="fbd-auto-spacer">margin-right: auto</div>
        <div class="fbd-nav-item">使命</div>
        <div class="fbd-nav-item">联系我们</div>
      </div>
    </div>
  </div>

  <!-- ================================================================= -->
  <!-- MODE 8: FLEX-WRAP & ALIGN-CONTENT                                 -->
  <!-- ================================================================= -->
  <div v-else-if="props.mode === 'wrap'" class="fbd-card">
    <div class="fbd-header">
      <div>
        <div class="fbd-title">交互演示：多行折行（flex-wrap）与 align-items vs align-content</div>
        <div class="fbd-subtitle">把容器拉窄触发折行后，对比「单行内部对齐 align-items」与「多行整组分布 align-content」的区别。</div>
      </div>
      <div class="fbd-controls">
        <button type="button" class="fbd-tab" :class="{ 'is-active': wrapMode === 'nowrap' }" @click="wrapMode = 'nowrap'">nowrap</button>
        <button type="button" class="fbd-tab" :class="{ 'is-active': wrapMode === 'wrap' }" @click="wrapMode = 'wrap'">wrap</button>
      </div>
    </div>

    <div class="fbd-control-grid">
      <div class="fbd-select-group">
        <label>容器宽度: <strong>{{ wrapContainerW }}px</strong></label>
        <input v-model.number="wrapContainerW" type="range" min="230" max="540" step="10" class="fbd-slider" />
      </div>
      <div class="fbd-select-group">
        <label>align-items（行内单元素）</label>
        <select v-model="wrapAlignItems" class="fbd-select">
          <option value="stretch">stretch</option>
          <option value="flex-start">flex-start</option>
          <option value="center">center</option>
          <option value="flex-end">flex-end</option>
        </select>
      </div>
      <div class="fbd-select-group">
        <label>align-content（多行整体分布）</label>
        <select v-model="wrapAlignContent" class="fbd-select">
          <option value="stretch">stretch（默认）</option>
          <option value="flex-start">flex-start</option>
          <option value="center">center</option>
          <option value="flex-end">flex-end</option>
          <option value="space-between">space-between</option>
          <option value="space-around">space-around</option>
        </select>
      </div>
    </div>

    <div class="fbd-stage-center">
      <div
        class="fbd-resizable-box fbd-wrap-stage"
        :style="{
          width: `${wrapContainerW}px`,
          maxWidth: '100%',
          flexWrap: wrapMode,
          alignItems: wrapAlignItems,
          alignContent: wrapAlignContent
        }"
      >
        <div class="fbd-box fbd-wrap-card">卡片 1<small>basis 150px</small></div>
        <div class="fbd-box is-amber fbd-wrap-card" style="min-height: 62px;">卡片 2<small>较高内容</small></div>
        <div class="fbd-box fbd-wrap-card">卡片 3<small>basis 150px</small></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fbd-card {
  margin: 1.5rem 0;
  padding: 1rem 1.2rem;
  border-radius: 14px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
}

.fbd-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.7rem;
  margin-bottom: 0.85rem;
  padding-bottom: 0.65rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

.fbd-title {
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.fbd-subtitle {
  font-size: 0.77rem;
  color: var(--vp-c-text-2);
  margin-top: 0.18rem;
}

.fbd-badge {
  font-family: var(--vp-font-family-mono);
  font-size: 0.76rem;
  font-weight: 700;
  padding: 0.16rem 0.55rem;
  border-radius: 999px;
  background: rgba(37, 99, 235, 0.14);
  color: var(--vp-c-brand-1);
}

.fbd-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.38rem;
}

.fbd-tab {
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

.fbd-tab:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-text-1);
}

.fbd-tab.is-active {
  background: var(--vp-c-brand-1);
  color: #fff;
  border-color: var(--vp-c-brand-1);
}

.fbd-check {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  color: var(--vp-c-text-2);
  cursor: pointer;
  margin-left: 0.25rem;
}

.fbd-slider-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 0.85rem;
  font-size: 0.8rem;
  color: var(--vp-c-text-1);
}

.fbd-slider {
  width: 170px;
  accent-color: var(--vp-c-brand-1);
}

.fbd-stage-tag {
  font-size: 0.76rem;
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.fbd-control-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.1rem;
  margin-bottom: 0.85rem;
}

.fbd-select-group {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  font-size: 0.76rem;
  color: var(--vp-c-text-2);
}

.fbd-select {
  height: 30px;
  padding: 0 0.5rem;
  border-radius: 7px;
  font-size: 0.76rem;
  font-family: var(--vp-font-family-mono);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  border: 1px solid var(--vp-c-divider);
}

.fbd-stepper {
  display: flex;
  gap: 0.3rem;
}

.fbd-stage-center {
  display: flex;
  justify-content: center;
}

.fbd-resizable-box {
  padding: 0.9rem;
  border-radius: 10px;
  background: var(--vp-c-bg);
  border: 2px dashed var(--vp-c-brand-1);
  box-sizing: border-box;
  transition: width 0.08s linear;
}

.fbd-demo-form {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 10px;
}

.fbd-form-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.fbd-form-field small {
  font-weight: 400;
  color: var(--vp-c-text-3);
  font-size: 0.68rem;
}

.fbd-form-field input {
  width: 100%;
  height: 34px;
  padding: 0 0.6rem;
  border-radius: 7px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 0.8rem;
  box-sizing: border-box;
}

.fbd-field-name {
  flex-grow: 1;
  flex-basis: 140px;
}

.fbd-field-email {
  flex-grow: 3;
  flex-basis: 180px;
}

.fbd-form-btn {
  flex-grow: 1;
  flex-basis: 76px;
  height: 34px;
  padding: 0 0.85rem;
  border-radius: 7px;
  border: none;
  background: var(--vp-c-brand-1);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.fbd-canvas-wrap {
  position: relative;
}

.fbd-canvas {
  position: relative;
  padding: 0.85rem;
  border-radius: 10px;
  background: var(--vp-c-bg);
  border: 1.5px solid var(--vp-c-divider);
  gap: 8px;
  box-sizing: border-box;
}

.fbd-axis-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
}

.fbd-axis-line {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
}

.fbd-axis-line span {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--vp-c-bg);
  white-space: nowrap;
}

.fbd-axis-line.is-horiz {
  left: 8px;
  right: 8px;
  top: 50%;
  border-top: 2px dashed currentColor;
}

.fbd-axis-line.is-vert {
  top: 8px;
  bottom: 8px;
  left: 50%;
  border-left: 2px dashed currentColor;
}

.fbd-axis-line.is-primary {
  color: #2563eb;
}

.fbd-axis-line.is-cross {
  color: #d97706;
  opacity: 0.72;
}

.fbd-box {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  background: rgba(37, 99, 235, 0.14);
  border: 1.5px solid #2563eb;
  color: var(--vp-c-text-1);
  font-weight: 700;
  font-size: 0.82rem;
  box-sizing: border-box;
}

.fbd-box small {
  font-size: 0.68rem;
  font-weight: 500;
  color: var(--vp-c-text-2);
  margin-top: 2px;
}

.fbd-box.is-amber {
  background: rgba(217, 119, 6, 0.16);
  border-color: #d97706;
}

.fbd-shrink-row {
  display: flex;
  padding: 0.5rem;
  gap: 0;
}

.fbd-shrink-item {
  min-width: 0;
  overflow: hidden;
  text-align: center;
}

.fbd-circle-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.fbd-ball {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: rgba(37, 99, 235, 0.2);
  border: 2px solid #2563eb;
}

.fbd-bar-mid {
  flex: 1;
  min-width: 90px;
  height: 44px;
  border-radius: 8px;
  background: rgba(217, 119, 6, 0.16);
  border: 1.5px solid #d97706;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.76rem;
  font-weight: 700;
}

.fbd-min-search {
  display: flex;
  gap: 8px;
  overflow: visible;
}

.fbd-search-input {
  flex-grow: 1;
  height: 34px;
  padding: 0 0.65rem;
  border-radius: 7px;
  border: 1.5px solid #2563eb;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 0.8rem;
}

.fbd-min-words {
  display: flex;
  gap: 8px;
  overflow: visible;
}

.fbd-word-box {
  flex: 1;
  padding: 0.55rem;
  border-radius: 8px;
  background: rgba(37, 99, 235, 0.14);
  border: 1.5px solid #2563eb;
  font-size: 0.78rem;
  font-weight: 600;
}

.fbd-word-box.is-amber {
  background: rgba(217, 119, 6, 0.16);
  border-color: #d97706;
}

.fbd-nav-demo {
  display: flex;
  align-items: center;
  padding: 0.75rem 0.9rem;
  border-radius: 10px;
  background: var(--vp-c-bg);
  border: 1.5px solid var(--vp-c-divider);
}

.fbd-nav-item {
  padding: 0.4rem 0.75rem;
  border-radius: 7px;
  background: rgba(37, 99, 235, 0.14);
  border: 1.5px solid #2563eb;
  font-size: 0.8rem;
  font-weight: 700;
  white-space: nowrap;
}

.fbd-nav-item.is-logo {
  background: rgba(5, 150, 105, 0.16);
  border-color: #059669;
}

.fbd-auto-spacer {
  flex: 1;
  min-width: 24px;
  height: 30px;
  border-radius: 6px;
  background: rgba(245, 158, 11, 0.22);
  border: 1.5px dashed #d97706;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--vp-font-family-mono);
  font-size: 0.68rem;
  font-weight: 700;
  color: #b45309;
  overflow: hidden;
  white-space: nowrap;
}

.dark .fbd-auto-spacer {
  color: #fcd34d;
}

.fbd-wrap-stage {
  display: flex;
  gap: 8px;
  min-height: 210px;
}

.fbd-wrap-card {
  flex-basis: 150px;
  flex-grow: 1;
}

.fbd-footnote {
  margin-top: 0.65rem;
  font-size: 0.78rem;
  color: var(--vp-c-text-2);
}

.fbd-footnote code {
  font-size: 0.76rem;
  padding: 0.08rem 0.35rem;
  border-radius: 4px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
}
</style>
