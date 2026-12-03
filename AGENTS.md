# 接手档案

> 这份文件写给之后的 AI 助手（DSH / Claude / Codex）和接手的人。
> 原始对话记录在 Trae CN 里，加密不可导出，这里是从产物反推的完整脉络。
> 最后校准：2026-12-03（第五轮：利润沙盘），沙盘与前四轮改动一起首次入库。

## 一句话

跨境电商 AI 运营台的前端 MVP 原型。输入商品和竞品链接，输出一份中文运营报告 + 英文 Amazon Listing + 英文 TikTok 广告脚本，可导出 `.docx`。第五轮加入利润沙盘（What-if）：保本售价、目标售价、盈亏平衡 ACoS、三情景和 5×5 敏感性热力图。

**当前状态：能跑、能构建、126 个测试全绿，`npm run verify` 一条命令跑完四道关。**

## 用途与目标

- 用途：**给同事和老板演示**（已确认）
- 不是给自己用的工具，所以界面不可替代
- 演示要传递的核心信息：8 个电商 skill 能被编排成一条完整流水线

## 技术栈

```
React 19.3 + Vite 8.3 + TypeScript 6.0 + docx 9.13 + lucide-react
无路由、无状态管理库、无后端、无测试
约 1970 行：report.ts 959（领域逻辑）/ App.tsx 1013（UI）/ App.css 约 900 / main.tsx 10
```

## 健康状态

```bash
npm run verify   # 一条命令跑完下面四道关
```

```
typecheck  tsc -b + tsc -p tsconfig.test.json  → exit 0
lint       oxlint                              → 0 warnings, 0 errors
test       vitest run                          → 126 passed (4 files)
build      vite build                          → 1933 模块，约 220ms
```

依赖完整，无硬编码密钥。`node_modules` 和 `dist` 已在 `.gitignore` 里。

## 目录结构

```
src/
  report.ts    领域逻辑：类型、常量、成本测算、文案模板、报告生成（959 行）
  App.tsx      UI 层：状态、导出、复制、打印、JSX（1013 行）
  App.css      全部样式，2 个断点（1180px / 760px）
  main.tsx     入口
  index.css    全局重置
public/        favicon.svg, icons.svg
tests/         economics / sandbox / validation / copy，共 126 个测试
tsconfig.test.json  测试专用类型检查配置（含 tests 目录）
```

**2026-11-16 拆分过**：原来所有逻辑都在 `App.tsx`（1203 行）。加入三套类目文案后必然失控，所以把纯函数和常量挪到 `report.ts`。现在 `App.tsx` 只负责渲染和交互。

`src/report.ts` 内部顺序：

| 行号 | 内容 |
|---|---|
| 1-60 | 类型：Platform / FormState / Economics / PlatformFeeProfile |
| 62-96 | `PLATFORM_FEES`：Amazon 与 TikTok Shop 各自费率 |
| 98-190 | `defaultForm` + 3 个 `demoPresets` |
| 216-284 | `validateForm` / `hasBlockingIssue`：输入校验 |
| 318-399 | `calculateEconomics`：多平台取最差，七项成本 |
| 401-450 | `comparePlatforms`：平台对比明细 |
| 452-733 | `copyTemplates`：三个类目的完整文案 ← **加类目改这里** |
| 735-787 | `TONE_PRESETS` / `resolveTone` / `getToneLabel`：文案语气 |
| 789-960 | `createListing` / `createAdScript` / `createChineseReport` / `buildReportText` |

`src/App.tsx` 内部顺序：

| 行号 | 内容 |
|---|---|
| 86-133 | localStorage 草稿读写 |
| 135-192 | `skillModules`：8 个模块及真实状态 |
| 194-201 | `imageChecklist`：6 条人工核对项 |
| 203-336 | DOCX 生成、文件名清洗、三种保存兜底 |
| 338-810 | `App()` 组件 |

## 数据流

```
表单 11 个字段
  ↓ useEffect 自动写 localStorage（key: cross-border-ecommerce-draft）
  ↓ useMemo 派生出 6 个值
    ├─ competitors          竞品链接数组
    ├─ listingDraft         createListing()          按类目查表
    ├─ adScript             createAdScript()         按类目查表
    ├─ competitorBrief      createEnglishCompetitorBrief()
    ├─ report               createChineseReport()    结论与行动项
    └─ economics            calculateEconomics()     七项成本
  ↓ buildReportText() 拼成纯文本
  ↓ 三条出口
    ├─ exportDocx()   → docx 库 → Blob → showSaveFilePicker → 兜底 downloadBlob
    ├─ copyReport()   → navigator.clipboard
    └─ openPrintView()→ window.open 写 HTML 打印
```

导出有三重兜底，这是 7 次提交打出来的，**不要为了"简化"删掉任何一层**。

## 已修复（2026-11-16 第二轮）

### P0 换商品就串味 —— 已修

原来 `createListing` / `createAdScript` / `createEnglishCompetitorBrief` 只用了 `form.productName` 一个变量，其余全是便携榨汁杯的硬编码。加载"宠物除毛刷"，标题会变成 `Self-cleaning pet grooming brush, USB-C Rechargeable Portable Blender, BPA-Free 12 oz Travel Cup...`。

现在改为按类目查表：`src/report.ts` 里的 `copyTemplates` 为每个类目提供完整的标题后缀、五点描述、长描述、搜索关键词、视频角度、分镜、CTA、竞品 claim 和痛点。

| 类目 key | 样例 | 标题实测输出 |
|---|---|---|
| `kitchen & home` | 便携榨汁杯 | `Cordless portable blender, USB-C Rechargeable, BPA-Free 12 oz Travel Cup...` |
| `pet supplies` | 宠物除毛刷 | `Self-cleaning pet grooming brush with Gentle Steel Pins, Ergonomic Handle for Cats and Dogs...` |
| `travel accessories` | 旅行收纳包 | `Compression travel packing cubes for Suitcase Organization, Lightweight Water-Resistant Travel Organizer Set` |

未建模类目走 `buildFallbackTemplate`：只复述用户填的卖点，不编造，并提示需人工复核。

新增类目只需在 `copyTemplates` 加一条，键为小写类目名。

### P0 四个评分是纯装饰 —— 已删除

原来的 `productSpyScore` / `imageScore` / `sourcingScore` / `priceScore` 全部移除。它们分别只依赖"竞品链接条数"和"卖点里有没有 bpa 这个词"，贴 4 条一样的链接能让趋势分从 74 涨到 90。

替代方案：
- **成本结构卡片**：七项成本的真实占比条形图，每个数字都来自输入
- **图片检查清单**：6 条人工核对项，明确标注"系统不做自动判定"
- **Skill 状态标记**：每个模块标 `模板已实现` / `待接数据源` / `手动输入`，不假装全部可用

### P1 利润测算漏项 —— 已修

原来只算采购 + 运费 + 广告。现在七项：

```
采购成本（CNY / 汇率）
运费
广告费
平台佣金    售价 × 15%
FBA 配送    $3.90/件
仓储费      $0.85/件
退货损耗    售价 × 2%
```

费率在 `FEE_ASSUMPTIONS` 里集中定义，UI 和导出报告都标注"按标准费率量级估算"。

**这个改动让结论翻转了。** 原来三个样例毛利率都是 42.5%（假象），现在：

| 样例 | 售价 | 利润 | 毛利率 | 判断 |
|---|---|---|---|---|
| 便携榨汁杯 | $34.00 | $3.92 | 11.5% | 继续观察 |
| 宠物除毛刷 | $19.90 | $1.72 | 8.6% | 暂不建议 |
| 旅行收纳包 | $29.90 | $6.27 | 21.0% | 可以测试 |

三个不同结论，演示时正好能讲"为什么这个能做那个不能做"。

**注意：售价保持原始值，没有为了好看去调数据。** 早期我一度把榨汁杯售价改成 39.9 让毛利率好看，那是错的——数据不能迁就结论。

### P1 输入完整度 —— 已改

原来是 0-100 的加权分（输入 `asdf` 也能拿满分）。现在是 `5/5` 计数，只统计填了几项，并明确写"只检查是否填写，不校验内容是否正确"。

### P2 其他顺手改的

- 补了「文案语气」输入框（原来 `form.tone` 有字段但没地方填）
- 竞品来源做了去重（原来 4 条 amazon.com 会显示 4 次）
- 风险提示从一句话改成列表，与导出报告一致
- `section-grid` 加 `align-items: start`，消除卡片互相拉高留下的空白

## 第三轮优化（2026-11-16，未提交）

### 平台选择真正参与计算 —— 新修

原来 `platforms` 只用于显示，选 Amazon、TikTok Shop 还是双选，七项成本**完全相同**。界面上的"步骤 1 选择目标平台"是纯装饰。

现在 `PLATFORM_FEES` 定义了两套费率：

| 平台 | 佣金 | 配送 | 仓储 | 退货 |
|---|---|---|---|---|
| Amazon | 15% | FBA $3.90 | $0.85 | 2.0% |
| TikTok Shop | 8% | 履约 $2.60 | $0.40 | 4.5% |

**同一商品在不同平台会得到不同结论**（以榨汁杯为例）：

| 平台 | 利润 | 毛利率 | 判断 |
|---|---|---|---|
| Amazon | $3.92 | 11.5% | 继续观察 |
| TikTok Shop | $7.20 | 21.2% | 可以测试 |

同时选中两个平台时，`calculateEconomics` 取毛利率**较低**的那个作为结论——一个 SKU 同时上两个平台，短板决定它能不能做。界面会展示两个平台的对比行。

### 文案语气真正生效 —— 新修

原来 `form.tone` 只在页头显示，填了不影响任何文案。现在 `resolveTone` 把输入映射到四档语气：

| 语气 | CTA | 开场钩子 |
|---|---|---|
| Direct response | Shop now | Here is the short version. |
| Problem solution | Fix it today | Still dealing with this? |
| Premium practical | See the details | Built to last longer than the cheap option. |
| Playful casual | Grab yours | Okay, this is actually satisfying. |

语气影响 TikTok 脚本的第一句 voiceover、CTA 和 caption 前缀。输入框改成了下拉，选项就是这四档；填其他值会回退到 Direct response 并在文案里标注实际生效的语气。

### 输入校验 —— 新修

原来填负数成本能骗到 STRONG_GO（毛利率 67.7%），汇率填 0 或 abc 会静默回退到 7.12。

现在 `validateForm` 分两级：

**阻塞级**（禁用导出/复制/打印，KPI 显示占位）：
- 金额字段留空、非数字、负数
- 售价或汇率为 0

**警告级**（照常可用，但提示）：
- 汇率偏离 5–10 常见区间
- 售价低于采购成本

**关键设计：阻塞时不显示虚假结论。** 早期版本只在顶部弹横幅，下面照样显示"强烈可测 / 67.7%"，自相矛盾。现在阻塞态下 KPI 显示 `—`，机会结论卡片替换为提示，成本明细变灰，三个出口按钮全部禁用。

## 第四轮：测试（2026-11-17，未提交）

上一轮结束时判断"真正的下一步不是加第四个类目，而是加测试"。这轮做了。

### 为什么必须现在做

`validateForm` 和 `calculateEconomics` 承担了全部可信度，但零测试覆盖。前三轮都是手写脚本逐个边界验的，验完就丢。改一次费率，没人知道会不会把边界又改坏。

### 三个测试文件，99 个用例

| 文件 | 用例 | 覆盖什么 |
|---|---|---|
| `tests/economics.test.ts` | 31 | 七项成本自洽、汇率换算、平台差异、状态分级、三个样例的结论 |
| `tests/validation.test.ts` | 27 | 空值/非数字/负数/零汇率逐字段、警告与阻塞分级、组合场景 |
| `tests/copy.test.ts` | 41 | 三套模板互不串味、兜底不编造、语气四档、报告八章节 |

### 关键测试

有几条是为了防止**历史问题复发**而写的：

- `榨汁杯在 Amazon 是 WATCH，在 TikTok Shop 是 GO` —— 锁住演示时最关键的结论翻转
- `宠物刷的 Listing 不出现榨汁杯文案` —— 检测"串味"这个原始 P0 是否复发
- `未建模类目的卖点只复述用户输入，不编造` —— 锁住兜底行为
- `同时选中两个平台时取毛利率较低的那个` —— 锁住保守判断
- `每个字段最多报一条，避免刷屏` —— 锁住校验体验

### 变异测试验证

写完测试后故意改坏代码，确认测试真的会报警（否则测试只是装饰）：

| 变异 | 被捕获 |
|---|---|
| TikTok 费率改成和 Amazon 一样 | 3 个失败 |
| 未建模类目回退到榨汁杯模板（串味复发） | 3 个失败 |
| 删除负数校验 | 4 个失败 |
| 多平台改取较高毛利率（乐观结论） | 3 个失败 |

四个变异全部被捕获，源码已完整还原。

### 顺带修的问题

- `tsconfig.app.json` 的 `include` 只有 `src`，测试文件原本不被类型检查覆盖。新增 `tsconfig.test.json` 补上。
- 测试原本按固定行号取值（`split('\n')[3]`），上一轮加了 `Tone:` 行后就全错位了。改成 `valueAfter(text, 'Title')` 按标签解析，以后改文案格式不会再误报。

### 新增脚本

```bash
npm test          # vitest run
npm run test:watch
npm run typecheck # tsc -b + 测试文件类型检查
npm run verify    # typecheck + lint + test + build
```

**改任何逻辑后跑 `npm run verify`。**

## 第五轮：利润沙盘 What-if（2026-12-03）

目标是让演示从"看报告"升级成"当场推演"，所有数字仍然走真实算式，不接后端也能成立。

### 新增的领域函数（都在 `src/report.ts`，纯函数）

| 函数 | 作用 |
|---|---|
| `computePlatformNumbers` | 单平台、任意售价/广告费下的七项成本与利润，沙盘唯一计算入口，保证和报告同口径 |
| `getPrimaryPlatform` | 主平台选择，沿用"多平台取毛利率最低"的规则 |
| `evaluateSnapshot` | 给定售价和广告费覆盖值，返回一版快照（含状态分档） |
| `analyzeBreakEven` | 保本售价、30% 目标毛利售价、盈亏平衡 ACoS、当前 ACoS 和安全余量 |
| `buildScenarios` | 保守 ×1.5 / 基准 ×1.0 / 乐观 ×0.7 三个广告费情景 |
| `buildSensitivityMatrix` | 5 个售价系数 × 5 个广告费系数的 25 格矩阵，带四档颜色标记 |
| `createProfitSandbox` | 聚合以上结果 |
| `buildSandboxText` | 沙盘纯文本版，进入 DOCX 导出报告（报告从八章变九章） |

关键公式：佣金和退货随售价变化，保本售价需要解方程 `price × (1 − 佣金率 − 退货率) = 固定成本`，不是简单拿成本加总。目标毛利率在费率结构下不可达时返回 `null`，不产生 `Infinity`。

### UI 行为

- 两个滑块只改沙盘本地状态，实时显示模拟毛利率、单件利润和判断
- "写回输入区"才会改左侧表单；"恢复表单值"一键回退
- 输入被校验阻塞时，整张沙盘卡片显示提示而不是错误数字
- 热力图基准格（×1 / ×1）有描边，悬停显示售价、广告费、利润、毛利率

### 测试

新增 `tests/sandbox.test.ts`，27 个用例，总数 99 → 126。测试过程中抓到一个真实 bug：矩阵里售价覆盖参数名误写成 `priceUsd`（应为 `salePriceUsd`），导致售价变化被静默忽略、同一列毛利率完全相同，已修复并由单调性测试锁死。

## 仍然存在

| 问题 | 说明 |
|---|---|
| 竞品数据仍是模拟 | 报告里已明确标注"竞品销量、评价数量和社媒热度尚未接入" |
| 费率是量级估算 | 未按实际类目和尺寸查表，真实成本会有偏差 |
| 无后端 | 所有逻辑在前端，没有持久化到服务端 |
| 组件层无测试 | 126 个测试全在 `report.ts` 的纯函数上，`App.tsx` 的交互逻辑未覆盖 |
| 文案模板是人工编写 | 三套英文文案基于品类常识，不是从真实评论或数据里提取的 |

## 下一步（按投入产出排序）

P0 已全部修完。以下是演示前还可以做的：

| 优先级 | 事项 | 成本 |
|---|---|---|
| 1 | 演练平台切换：榨汁杯在 Amazon 是"继续观察"，在 TikTok Shop 是"可以测试" | 半小时 |
| 2 | 补一句开场话术："竞品销量和社媒热度尚未接入，成本按标准费率量级估算" | 0 |
| 3 | 加第四个类目样例（改 `copyTemplates` 一条，再补一组测试） | 1.5 小时 |
| 4 | 给 `App.tsx` 的交互逻辑补组件测试（需要 jsdom + testing-library） | 一天 |
| 5 | 接真实数据源（Amazon 销量 / TikTok 热度 / 汇率 API） | 大工程，另立项 |

**演示前建议做 1 和 2。** 平台切换是最强的演示素材，因为结论翻转有明确算式支撑。

**下一步的优先级判断**：如果这个项目还要继续演进，第 5 项（数据源）才是真正的瓶颈；第 3、4 项都是在打磨一个数据仍然为模拟的产品。如果只是演示，1 和 2 做完就够了。

## 演示话术要点

**最强的演示点：同一个商品，换个平台，结论就翻转。**

点"便携榨汁杯"，先只选 Amazon → 毛利率 11.5%，判定"继续观察"。再勾上 TikTok Shop，看平台对比行：

| 平台 | 利润 | 毛利率 |
|---|---|---|
| Amazon | $3.92 | 11.5% |
| TikTok Shop | $7.20 | 21.2% |

原因是 TikTok Shop 佣金 8%、履约 $2.60，比 Amazon 的 15% + $3.90 轻。**这个差异是算出来的，不是编的。**

三个样例的结论差异同样全部来自成本结构：

- **榨汁杯**：售价 $34，广告费占 15.3%，FBA 占 11.5%，利润只剩 $3.92 → 继续观察
- **宠物刷**：售价 $19.90，FBA 固定 $3.90 就吃掉 19.6%，利润 $1.72 → 暂不建议
- **旅行包**：售价 $29.90，采购成本占比最低（19.7%），利润 $6.27 → 可以测试

**一句话总结：低价商品被固定履约成本压死。**

还可以演示输入校验：把采购成本改成 `-68`，界面会立刻锁死——KPI 显示 `—`，成本明细变灰，三个导出按钮全禁用。这演示的是"系统知道自己什么时候不可信"。

主动说明边界：竞品销量、评价数量、社媒热度都还没接入，Skill 编排卡片上标着"待接数据源"就是这个意思。

## 在 DSH 里怎么继续

```bash
cd /Users/bytedance/Documents/Trae-CN/temp_20261019_02
npm run dev        # 起开发服务器
npm run build      # 构建验证
npx tsc -b         # 类型检查
npx oxlint         # lint
```

注意：
- 这是**独立仓库**，跟 DSH 的实现代码库（`.app/Contents/Resources/app.asar/dsh`）没有任何关系
- 改完记得跑 `npx tsc -b && npx oxlint`，两个都是零容忍
- `.gitignore` 忽略了截图和 `export-test.docx`，别提交它们
- 加类目改 `src/report.ts` 的 `copyTemplates`，不要在 `App.tsx` 里加文案

## 历史脉络

### 原始开发（Trae CN，12 次提交，2026-10-21 到 10-27）

```
f2ba3e4 10-21 14:16  first commit                                   英文原型
6dcee56 10-21 14:29  fix docx export                                ┐
f24de19 10-21 14:37  improve docx export flow                       │
47d0e19 10-21 14:48  add skill-assisted opportunity workspace       │ 8 个 skill
a7ff4fa 10-21 15:56  make docx export recoverable                   │ 编排上线
ec34b43 10-21 18:06  switch word export to rtf          ← 换方案    │
d32c9e4 10-22 14:30  localize app interface to chinese              │
c008c2e 10-22 20:28  rework app into chinese operation report       │
52b3af6 10-23 14:42  make word export robust with docx fallbacks    │
45407e6 10-23 14:49  hide rtf and copy export actions   ← 砍功能    │
044ac25 10-23 14:59  restore copy action and harden docx export     ┘
05d7c32 10-27 14:34  add demo presets and draft autosave
```

**12 次提交里 7 次在跟 Word 导出搏斗**，从 10-21 14:29 折腾到 10-23 14:59，三天。这是浏览器沙箱不让写文件导致的，跟产品目标无关。

### 第二轮优化（DSH，2026-11-16，未提交）

- 拆出 `src/report.ts`，`App.tsx` 从 1203 行降到 810 行
- 三套类目文案模板 + 未建模类目兜底
- 删除四个装饰性评分，换成成本条形图和图片检查清单
- 利润测算补齐佣金、FBA、仓储、退货四项
- 输入完整度从假分数改为 5/5 计数
- 补「文案语气」输入框、竞品来源去重、风险提示列表化

### 第三轮优化（DSH，2026-11-16，未提交）

- `PLATFORM_FEES`：Amazon 与 TikTok Shop 两套费率，平台选择真正影响结论
- 多平台同时选中时取毛利率较低者作为结论，并展示对比行
- `TONE_PRESETS`：四档文案语气，影响 CTA、开场钩子和 caption
- `validateForm`：阻塞级与警告级两级校验，阻塞时隐藏虚假结论并禁用三个出口
- 文案语气输入框改为下拉

### 第四轮：测试（DSH，2026-11-17）

- 引入 vitest，三个测试文件 99 个用例
- 变异测试验证：四个故意改坏的版本全部被捕获
- 新增 `tsconfig.test.json`，测试文件纳入类型检查
- 新增 `npm run verify` 一条命令跑完 typecheck / lint / test / build

### 第五轮：利润沙盘（Trae CN，2026-12-03）

- 新增 What-if 沙盘：滑块模拟、保本售价、目标售价、盈亏平衡 ACoS、三情景、5×5 敏感性热力图
- 新增 `tests/sandbox.test.ts` 27 个用例，总数达到 126
- 报告从八章扩为九章，沙盘章节同步进入 DOCX 导出
- 第二至第五轮改动在本轮一起首次入库，远端 origin/main 从此对齐本地

## 原始对话

在 Trae CN 里，但**不可导出**：`ModularData/ai-agent/database.db`（1.2GB）不是 SQLite，头部是随机字节，加密的。`conversation-tips` 只有 UI 提示语。

能续上的只有：这份档案 + `README.md` + `git log` + 代码本身。
