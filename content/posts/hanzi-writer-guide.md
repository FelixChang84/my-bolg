---
title: "给网页加个田字格：HanziWriter 汉字笔顺动画与手写练习"
date: 2026-11-30T14:50:00+08:00
draft: false
tags: ["JavaScript", "HanziWriter", "汉字", "前端"]
categories: ["技术"]
description: "HanziWriter 是一个能把汉字笔顺画出来、还能判你写得对不对的 JS 库。这篇讲清它的用法、字库加载的坑，以及怎么让读者在网页上直接练字。"
aliases: ["/posts/hanzi-writer/"]
---

## 起因

我一直在想把汉字笔顺这件事搬到网页上。两个场景：给小孩做认字页面，或者纯粹自己查——"这个字第一笔到底从哪儿起？"

网上搜出来的方案基本分两类。一类是拿现成的笔顺 GIF 或者视频，字写死了，想换字得重新找素材。另一类是直接上 SVG 路径数据，能画，但你只是看到一条线在动，没有任何交互。

`HanziWriter` 走的是第三条路：**它知道每一笔的走向、顺序，也知道判定规则**。所以它不光能"播放笔顺"，还能让你在格子里自己写，写错了它会告诉你——这一笔方向不对，重来。

下面这个就是我嵌在文章里的真实演示，不是截图，你现在就能上手写：

{{< hanzi-demo char="永" chars="永你我好学习汉字中国大小上下天地日月水火山木" >}}

左边点"播放笔顺"看它怎么走，右边点"开始书写"自己写一遍。用鼠标拖或者手指划都行，笔画方向、起笔位置错了它不会放你过去。

<!--more-->

## 它到底是什么

先看项目本体：

| 项目 | 信息 |
| :--- | :--- |
| 仓库 | [chanind/hanzi-writer](https://github.com/chanind/hanzi-writer) |
| 官网 | [hanziwriter.org](https://hanziwriter.org) |
| 当前版本 | 3.7.3 |
| 协议 | MIT |
| 语言 | TypeScript（编译后产出 UMD / ESM / CJS） |
| 热度 | 5k+ star，749 fork |
| 体积 | `hanzi-writer.min.js` 约 37 KB，gzip 后 9 KB 左右 |

作者 chanind 是把它从更早的 [hanzi-writer-jquery](https://github.com/chanind/hanzi-writer) 版本重写出来的。**3.7.3 是 2025 年 9 月发的**，仓库最近一次提交在 2025 年底——差不多一年没动了。这不一定是坏事：汉字笔顺这套逻辑本身不会变，库已经相当稳定，只是别指望它有新特性。

它干的事可以拆成三层：

1. **数据层**：每个字对应一份 JSON，里面是若干条 SVG 路径（每一笔一条），还有每笔的"中轴线"和书写方向。
2. **渲染层**：把这堆路径画成 SVG（或 canvas），默认只画轮廓，动画时按笔画逐条描出来。
3. **判定层**：你写的时候，它拿你画的轨迹去比对目标笔画的中轴线和方向，偏太多就算错。

第三层是关键。有它才有"练习"，不然只是个播放器。

## 五分钟接进去

最省事的方式是 CDN 引一个文件，不依赖任何框架：

```html
<div id="hz-target" style="width: 220px; height: 220px;"></div>

<script src="https://cdn.jsdelivr.net/npm/hanzi-writer@3.7.3/dist/hanzi-writer.min.js"></script>
<script>
  var writer = HanziWriter.create('hz-target', '永', {
    width: 220,
    height: 220,
    padding: 10
  });

  // 播放一遍笔顺
  writer.animateCharacter();
</script>
```

就这样，一个字就动起来了。

如果要"手写测验"，把 `showCharacter` 关掉（这样格子里只有淡淡轮廓），然后调 `quiz()`：

```html
<div id="hz-quiz" style="width: 220px; height: 220px;"></div>

<script>
  var quiz = HanziWriter.create('hz-quiz', '永', {
    width: 220,
    height: 220,
    padding: 10,
    showCharacter: false,   // 不显示完整的字，只留轮廓
    showOutline: true,
    drawingColor: '#dc2626' // 你写出来的笔画用红色，和轮廓区分
  });

  quiz.quiz({
    onMistake: function (data) {
      console.log('第 ' + (data.strokeNum + 1) + ' 笔写错了');
    },
    onCorrectStroke: function (data) {
      console.log('第 ' + (data.strokeNum + 1) + ' 笔正确，还剩 ' + data.strokesRemaining + ' 笔');
    },
    onComplete: function (data) {
      console.log('写完了，总共错了 ' + data.totalMistakes + ' 次');
    }
  });
</script>
```

就这两个 API，覆盖了绝大多数需求。

## 配置项里真正要调的

文档列的选项挺多，但大部分你一辈子不会碰。挑几个实际会用到的说：

### 外观

| 选项 | 默认 | 说明 |
| :--- | :--- | :--- |
| `width` / `height` | 无 | **必填**，不填就画不出来 |
| `padding` | `20` | 字和边框的间距，格子小时要调小 |
| `strokeColor` | `#555` | 笔画颜色 |
| `outlineColor` | `#DDD` | 轮廓色，描红时的底色 |
| `radicalColor` | `null` | 部首单独上色。注意独体字（比如「永」）整字都算部首，会全变成这个颜色 |
| `drawingColor` | `#333` | 测验时用户写出来的颜色 |

### 动画节奏

| 选项 | 默认 | 说明 |
| :--- | :--- | :--- |
| `strokeAnimationSpeed` | `1` | 每笔速度，数字越大越快 |
| `delayBetweenStrokes` | `1000` | 笔画之间的停顿（毫秒） |
| `strokeFadeDuration` | `400` | 笔画淡入淡出的时长 |

`delayBetweenStrokes: 1000` 我觉得偏慢，一秒的停顿看两笔就有点不耐烦了。我用的 `260`，节奏舒服很多。

### 测验行为

| 选项 | 默认 | 说明 |
| :--- | :--- | :--- |
| `showHintAfterMisses` | `3` | 错几次后闪烁提示正确笔画，设 `false` 关掉 |
| `markStrokeCorrectAfterMisses` | 禁用 | 错多少次后强制判对，给小孩用可以设个 5 |
| `highlightOnComplete` | `true` | 写完后整字闪一下 |
| `acceptBackwardsStrokes` | `false` | 允许倒笔 |

`showHintAfterMisses` 我调到 `2`。错三次才提示有点磨人，尤其第一笔方向反了的话，第二次就该给个提示。

## 方法速查

创建出来之后能调这些：

| 方法 | 干什么 |
| :--- | :--- |
| `animateCharacter(opts)` | 按顺序把整个字画一遍，返回 Promise |
| `animateStroke(n, opts)` | 只画第 n 笔（从 0 开始） |
| `highlightStroke(n, opts)` | 高亮某一笔，不画 |
| `loopCharacterAnimation()` | 无限循环播放 |
| `quiz(opts)` | 开始书写测验 |
| `cancelQuiz()` | 取消当前测验 |
| `setCharacter(char)` | 换字，**返回 Promise** |
| `showCharacter()` / `hideCharacter()` | 显示/隐藏完整的字 |
| `showOutline()` / `hideOutline()` | 显示/隐藏轮廓 |
| `updateDimensions(opts)` | 改尺寸（响应式时用） |
| `updateColor(name, val)` | 改颜色 |

动画类的 `opts` 都支持 `onComplete` 和 `duration`。

## 字库：这才是最容易翻车的地方

`hanzi-writer.min.js` 里**没有字形数据**。它只负责画和判，字从哪来是另一回事。

默认行为是：运行时通过 AJAX 去 jsDelivr 拉 `hanzi-writer-data` 包里的 JSON。

```
https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/永.json
```

一个字的 JSON 大概 3~5 KB，里面是笔画路径。**注意它不是打包好的全集**——全量 `all.json` 有 28 MB 左右，官方明确说不建议生产环境用。

这就带来一个现实问题：**国内访问 jsDelivr 时好时坏**。你本地测试一切正常，读者打开是空白格子，控制台一个 404 或者超时，你还没法复现。

我的解法是**把字库和库文件都放到自己站里**，然后写一个 `charDataLoader`，本地优先、CDN 兜底：

```js
var CDN = 'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/';

function loadCharData(char, onComplete, onError) {
  var local = '/hanzi-data/' + encodeURIComponent(char) + '.json';
  var remote = CDN + encodeURIComponent(char) + '.json';

  function fromCdn() {
    fetch(remote)
      .then(function (r) {
        if (!r.ok) throw new Error('cdn ' + r.status);
        return r.json();
      })
      .then(onComplete)
      .catch(function (e) { if (onError) onError(e); });
  }

  fetch(local)
    .then(function (r) {
      if (!r.ok) throw new Error('local ' + r.status);
      return r.json();
    })
    .then(onComplete)
    .catch(fromCdn);   // 本地没有就回退 CDN
}

var writer = HanziWriter.create('hz-target', '永', {
  width: 220,
  height: 220,
  charDataLoader: loadCharData
});
```

这样常用字 100% 本地命中，稳；遇到生僻字再回退 CDN，能用就用，用不了也不影响主干。

我这篇文章就下了 38 个常用字的 JSON，加起来 169 KB——**比一张照片还小**。如果你的场景是固定的几十个生字（比如课本某一课），全下下来就行，一次请求都不用发。

## 我在实现里踩过的坑

这些坑网上搜不到，都是写出来跑不通才发现的。

### 1. 没有 `destroy()` 方法

很多老教程（包括 jQuery 时代和早期 3.x 的示例）会这么写：

```js
writer.destroy();   // ✗ 这个方法不存在
```

3.x 里**根本没有 destroy**。你调它会直接抛 `TypeError`，然后整个初始化流程断掉，表现得像"换字换不了"。

换字只有一个正确姿势：

```js
writer.setCharacter('汉');   // ✓ 返回 Promise
```

它会自己清理旧的 SVG 和状态。所以别想着"销毁重建"，直接用 `setCharacter`。

### 2. `setCharacter` 是异步的

```js
writer.setCharacter('汉');
writer.animateCharacter();   // ✗ 可能在新字的数据还没加载完时就调了
```

因为它要去加载新字的 JSON。不 `await` 的话，动画要么不动，要么动画的是旧字。

```js
await writer.setCharacter('汉');   // ✓
writer.animateCharacter();
```

如果是 Promise 风格：

```js
writer.setCharacter('汉').then(function () {
  writer.animateCharacter();
});
```

### 3. 重复 `quiz()` 会叠加回调

用户点两次"开始"，你调了两次 `quiz()`，那么每写一笔，`onCorrectStroke` 会被触发两次，计数翻倍。

调之前先看一眼状态：

```js
if (isQuizActive) writer.cancelQuiz();
writer.quiz({ /* ... */ });
```

`cancelQuiz()` 之后用户写了一半的字会消失，这是正常行为。

### 4. 容器没尺寸 = 白屏

`width` / `height` 是必填的。如果你只给了 CSS 尺寸没给选项，或者反过来给了选项但容器 `display: none`，都会得到一片空白。

我一开始用 `width: '100%'` 想让它自适应——**不行**，它要的是数字。正确做法是读容器的实际宽度：

```js
var size = container.clientWidth || 220;
HanziWriter.create(container, '永', { width: size, height: size });
```

窗口变化时用 `updateDimensions` 更新，别重建实例。

### 5. 手机上写字，页面跟着滚

默认情况下，手指在格子里划，页面会跟着上下滚动，写一个字滚一次，体验极差。

给格子加一条 CSS 就解决了：

```css
.hz-grid {
  touch-action: none;
}
```

### 6. `showCharacter: false` 不等于"没渲染"

刚接触时容易误会：设了 `false`，格子看起来是空的（只有一个很淡的轮廓），你可能以为初始化失败了。

其实这正是预期效果——它把字藏起来让你写，轮廓是给你描红用的。想看到轮廓明显一点，把 `outlineColor` 调深一点，或者加粗轮廓。

## 完整实现

下面是我这篇文章里那个演示的完整结构，可以照着抄。

**HTML 结构**（两个格子：左边演示，右边练习）

```html
<div class="hz-demo">
  <div class="hz-head">
    <span class="hz-current" id="hz-current">永</span>
  </div>

  <div class="hz-chars" id="hz-chars"></div>

  <div class="hz-stages">
    <div class="hz-stage">
      <span class="hz-label">笔顺演示</span>
      <div class="hz-grid" id="hz-anim"></div>
      <button id="hz-play" type="button">播放笔顺</button>
    </div>

    <div class="hz-stage">
      <span class="hz-label">手写练习</span>
      <div class="hz-grid" id="hz-quiz"></div>
      <button id="hz-start" type="button">开始书写</button>
      <button id="hz-reset" type="button">重置</button>
    </div>
  </div>

  <div id="hz-status">正在加载…</div>
</div>
```

**田字格样式**（白底 + 虚线十字，纯 CSS，不用图片）

```css
.hz-grid {
  width: 100%;
  aspect-ratio: 1 / 1;
  background-color: #fff;
  background-image:
    repeating-linear-gradient(90deg, #d4d4d8 0 6px, transparent 6px 12px),
    repeating-linear-gradient(180deg, #d4d4d8 0 6px, transparent 6px 12px);
  background-size: 100% 1px, 1px 100%;
  background-position: 0 50%, 50% 0;
  background-repeat: no-repeat;
  box-shadow: inset 0 0 0 1px #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
  touch-action: none;
}
```

`repeating-linear-gradient` 画虚线，再用 `background-size` 把它压成 1px 细线，就得到了传统的田字格十字线。不依赖 SVG、不依赖图片，随便缩放都清晰。

**初始化与交互**

```js
var size = 220;
var anim = HanziWriter.create('hz-anim', '永', {
  width: size, height: size, padding: 8,
  showCharacter: true,
  showOutline: true,
  strokeColor: '#111827',
  outlineColor: '#e8e8ea',
  delayBetweenStrokes: 260,
  charDataLoader: loadCharData
});

var quiz = HanziWriter.create('hz-quiz', '永', {
  width: size, height: size, padding: 8,
  showCharacter: false,     // 藏起来，让用户写
  showOutline: true,
  outlineColor: '#e8e8ea',
  drawingColor: '#dc2626',  // 用户写的用红色
  drawingWidth: 6,
  highlightColor: '#bfdbfe',
  charDataLoader: loadCharData
});

document.getElementById('hz-play').onclick = function () {
  anim.animateCharacter();
};

document.getElementById('hz-start').onclick = function () {
  quiz.cancelQuiz();   // 防重复叠加
  quiz.quiz({
    showHintAfterMisses: 2,
    onCorrectStroke: function (d) {
      setStatus('第 ' + (d.strokeNum + 1) + ' 笔对了，还剩 ' + d.strokesRemaining + ' 笔');
    },
    onMistake: function (d) {
      setStatus('这一笔不对，再试试');
    },
    onComplete: function (d) {
      setStatus('写完！共错 ' + d.totalMistakes + ' 次', 'done');
    }
  });
};
```

关键就三处：`showCharacter: false` 让它变成练习模式、`charDataLoader` 决定字库从哪来、`cancelQuiz()` 挡住重复点击。

## 什么情况下别用它

总结一下它的边界，省得你踩完坑才发现不合适：

- **只要静态笔顺图** → 直接存 SVG，比引一个 37 KB 的库划算
- **要毛笔笔锋、粗细变化** → 它画的是等宽线条，做不出书法效果
- **要识别真实手写**（比如扫一张手写作业） → 它只判定"有没有按笔顺写对"，不是 OCR，也不是手写识别
- **字库要全量 2 万+ 汉字** → 得自己搭字库服务，别指望 CDN 扛

反过来说，只要是"教一笔一划怎么写"这类需求——识字卡片、笔顺查询、课后练习——它基本是最省事的选择。数据现成、判定现成，你要做的只是把它摆到页面上。

---

## 参考

- 官网文档：[hanziwriter.org/docs.html](https://hanziwriter.org/docs.html)
- 源码仓库：[github.com/chanind/hanzi-writer](https://github.com/chanind/hanzi-writer)
- 字库仓库：[github.com/chanind/hanzi-writer-data](https://github.com/chanind/hanzi-writer-data)
- 本文用的版本：`hanzi-writer@3.7.3`、`hanzi-writer-data@2.0.1`

> 文中演示的库文件和 38 个常用字数据都放在本站，不依赖外部 CDN；遇到没有的字才回退到 jsDelivr。
