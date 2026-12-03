import {
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardList,
  Copy,
  DollarSign,
  Download,
  Factory,
  FileText,
  Globe2,
  Megaphone,
  PackageSearch,
  RefreshCcw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Truck,
  Printer,
  Wand2,
  Gauge,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import './App.css'
import {
  buildReportText,
  calculateEconomics,
  comparePlatforms,
  createAdScript,
  createChineseReport,
  createEnglishCompetitorBrief,
  createListing,
  createProfitSandbox,
  DRAFT_STORAGE_KEY,
  defaultForm,
  demoPresets,
  evaluateSnapshot,
  formatStatus,
  formatUsd,
  getToneLabel,
  hasBlockingIssue,
  isFormState,
  isPlatform,
  parseMoney,
  PLATFORM_FEES,
  splitCompetitors,
  TONE_PRESETS,
  validateForm,
  type DemoPreset,
  type FormState,
  type Platform,
} from './report'

type ManualDownload = {
  url: string
  fileName: string
  label: string
}

type DocxModule = typeof import('docx')

type FileSavePickerOptions = {
  suggestedName?: string
  types?: Array<{
    description: string
    accept: Record<string, string[]>
  }>
}

type WritableFileHandle = {
  createWritable: () => Promise<{
    write: (data: Blob) => Promise<void>
    close: () => Promise<void>
  }>
}

type WindowWithFilePicker = Window &
  typeof globalThis & {
    showSaveFilePicker?: (options: FileSavePickerOptions) => Promise<WritableFileHandle>
  }

type SavedDraft = {
  form: FormState
  platforms: Platform[]
}

type SkillModule = {
  name: string
  role: string
  output: string
  status: '模板已实现' | '待接数据源' | '手动输入'
  icon: typeof Search
}

function loadSavedDraft(): SavedDraft {
  if (typeof window === 'undefined') {
    return {
      form: defaultForm,
      platforms: ['Amazon', 'TikTok Shop'],
    }
  }

  try {
    const rawDraft = window.localStorage.getItem(DRAFT_STORAGE_KEY)

    if (!rawDraft) {
      return {
        form: defaultForm,
        platforms: ['Amazon', 'TikTok Shop'],
      }
    }

    const parsed = JSON.parse(rawDraft) as Partial<SavedDraft>
    const savedPlatforms = Array.isArray(parsed.platforms)
      ? parsed.platforms.filter(isPlatform)
      : []

    return {
      form: isFormState(parsed.form) ? parsed.form : defaultForm,
      platforms: savedPlatforms.length > 0 ? savedPlatforms : ['Amazon', 'TikTok Shop'],
    }
  } catch {
    return {
      form: defaultForm,
      platforms: ['Amazon', 'TikTok Shop'],
    }
  }
}

function saveDraft(form: FormState, platforms: Platform[]) {
  try {
    window.localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        form,
        platforms,
      }),
    )
  } catch (error) {
    console.warn('Save draft failed', error)
  }
}

const skillModules: SkillModule[] = [
  {
    name: 'ecom-product-orchestrator',
    role: '总控编排',
    output: '把输入、测算、竞品、Listing、广告脚本和下一步任务串成一份运营报告。',
    status: '模板已实现',
    icon: ClipboardList,
  },
  {
    name: 'product-spy',
    role: '趋势雷达',
    output: '需要社媒热度和竞品销量数据。当前仅统计已输入的竞品链接数量。',
    status: '待接数据源',
    icon: PackageSearch,
  },
  {
    name: 'blue-ocean-sourcing',
    role: '蓝海采购',
    output: '需要供应商报价和工厂能力数据。当前只做成本结构提示。',
    status: '待接数据源',
    icon: Factory,
  },
  {
    name: 'global-price-comparison',
    role: '全球比价',
    output: '需要各站点价格带数据。当前只用美国站售价作为单一锚点。',
    status: '待接数据源',
    icon: Globe2,
  },
  {
    name: 'exchange-rate',
    role: '汇率换算',
    output: '把人民币采购价换算成美元成本，参与利润和毛利率判断。',
    status: '手动输入',
    icon: DollarSign,
  },
  {
    name: 'ecommerce-listing-generator',
    role: 'Listing 文案',
    output: '按类目模板生成标题、五点描述、长描述和搜索词。',
    status: '模板已实现',
    icon: FileText,
  },
  {
    name: 'skill-listing-image-optimizer',
    role: '图片检查',
    output: '提供主图、白底图、尺寸图和证明图的检查清单，不自动判定。',
    status: '模板已实现',
    icon: Camera,
  },
  {
    name: 'mjzj-sp',
    role: '服务商任务',
    output: '需要物流、海外仓和合规服务商数据。当前只列出待跟进事项。',
    status: '待接数据源',
    icon: Truck,
  },
]

const imageChecklist = [
  { label: '主图纯白背景，商品占比约 85%', detail: 'Amazon 主图硬性规范' },
  { label: '主图不含水印、边框、促销文字', detail: '违规会导致 listing 被压制' },
  { label: '至少 6 张副图，覆盖尺寸和场景', detail: '影响转化率的直接因素' },
  { label: '尺寸图标注真实单位（英寸）', detail: '退货率的主要来源之一' },
  { label: '卖点 claim 配对应证明图', detail: 'BPA-free、防水等需可验证' },
  { label: '视频素材 15 秒内出现产品', detail: 'TikTok 完播率的关键' },
]

function createDocxParagraphs(content: string, docx: DocxModule) {
  const { HeadingLevel, Paragraph, TextRun } = docx

  return content.split('\n').map((line) => {
    const trimmed = line.trim()

    if (!trimmed) {
      return new Paragraph({ text: '', spacing: { after: 80 } })
    }

    if (trimmed === '跨境电商 AI 运营报告') {
      return new Paragraph({
        text: trimmed,
        heading: HeadingLevel.TITLE,
        spacing: { after: 220 },
      })
    }

    const isSectionHeading = /^[一二三四五六七八九十]+、/.test(trimmed)

    if (isSectionHeading) {
      return new Paragraph({
        text: trimmed,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 260, after: 120 },
      })
    }

    if (/^\d+\.\s/.test(trimmed)) {
      return new Paragraph({
        children: [new TextRun(trimmed)],
        spacing: { after: 80 },
        indent: { left: 360 },
      })
    }

    if (trimmed.startsWith('- ')) {
      return new Paragraph({
        text: trimmed.slice(2),
        bullet: { level: 0 },
        spacing: { after: 80 },
      })
    }

    const [label, ...rest] = trimmed.split('：')

    if (rest.length > 0 && label.length <= 12) {
      return new Paragraph({
        children: [
          new TextRun({ text: `${label}：`, bold: true }),
          new TextRun(rest.join('：')),
        ],
        spacing: { after: 90 },
      })
    }

    return new Paragraph({
      children: [new TextRun(trimmed)],
      spacing: { after: 90 },
    })
  })
}

function createDocxDocument(content: string, docx: DocxModule) {
  const { Document } = docx

  return new Document({
    creator: 'Cross-Border-E-Commerce',
    title: '跨境电商 AI 运营报告',
    description: 'Chinese operation report with English ecommerce assets.',
    sections: [
      {
        properties: {},
        children: createDocxParagraphs(content, docx),
      },
    ],
  })
}

function sanitizeFileName(value: string) {
  return value
    .trim()
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-')
    .slice(0, 80)
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}

async function saveDocxBlob(blob: Blob, fileName: string) {
  const pickerWindow = window as WindowWithFilePicker

  if (!pickerWindow.showSaveFilePicker) {
    downloadBlob(blob, fileName)
    return 'download'
  }

  try {
    const fileHandle = await pickerWindow.showSaveFilePicker({
      suggestedName: fileName,
      types: [
        {
          description: 'Word document',
          accept: {
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
          },
        },
      ],
    })
    const writable = await fileHandle.createWritable()
    await writable.write(blob)
    await writable.close()
    return 'saved'
  } catch (error) {
    const isCanceled = error instanceof DOMException && error.name === 'AbortError'

    if (isCanceled) {
      throw error
    }

    downloadBlob(blob, fileName)
    return 'download'
  }
}

function App() {
  const [initialDraft] = useState(loadSavedDraft)
  const [form, setForm] = useState<FormState>(initialDraft.form)
  const [platforms, setPlatforms] = useState<Platform[]>(initialDraft.platforms)
  const [generatedAt, setGeneratedAt] = useState('报告已就绪')
  const [isExporting, setIsExporting] = useState(false)
  const [exportStatus, setExportStatus] = useState('点击“导出 DOCX”保存完整中文运营报告。')
  const [manualDownload, setManualDownload] = useState<ManualDownload | null>(null)
  const [draftStatus, setDraftStatus] = useState('草稿已载入')
  const [sandboxPrice, setSandboxPrice] = useState(() => parseMoney(initialDraft.form.salePriceUsd))
  const [sandboxAd, setSandboxAd] = useState(() => parseMoney(initialDraft.form.adCostUsd))

  const competitors = useMemo(
    () => splitCompetitors(form.competitorUrls),
    [form.competitorUrls],
  )
  const listingDraft = useMemo(() => createListing(form), [form])
  const adScript = useMemo(() => createAdScript(form), [form])
  const competitorBrief = useMemo(() => createEnglishCompetitorBrief(form), [form])
  const report = useMemo(() => createChineseReport(form, platforms), [form, platforms])
  const economics = useMemo(() => calculateEconomics(form, platforms), [form, platforms])
  const platformCompare = useMemo(() => comparePlatforms(form, platforms), [form, platforms])
  const fieldIssues = useMemo(() => validateForm(form), [form])
  const blocked = hasBlockingIssue(fieldIssues)
  const issueByField = useMemo(() => {
    const map = new Map<string, { level: 'error' | 'warn'; message: string }>()
    for (const issue of fieldIssues) {
      if (!map.has(issue.field)) {
        map.set(issue.field, { level: issue.level, message: issue.message })
      }
    }
    return map
  }, [fieldIssues])
  const fullReportText = useMemo(
    () => buildReportText(form, platforms, listingDraft, adScript),
    [adScript, form, listingDraft, platforms],
  )

  const basePrice = parseMoney(form.salePriceUsd)
  const baseAd = parseMoney(form.adCostUsd)
  const sandbox = useMemo(() => createProfitSandbox(form, platforms), [form, platforms])
  const liveSnapshot = useMemo(
    () => evaluateSnapshot(form, platforms, { salePriceUsd: sandboxPrice, adCostUsd: sandboxAd }),
    [form, platforms, sandboxPrice, sandboxAd],
  )
  const sandboxDirty = sandboxPrice !== basePrice || sandboxAd !== baseAd
  const priceSliderMin = Math.max(1, Math.round(basePrice * 0.5))
  const priceSliderMax = Math.max(priceSliderMin + 1, Math.round(basePrice * 1.5))
  const adSliderMax = Math.max(8, Math.round(baseAd * 2 * 2) / 2)

  const inputChecklist = useMemo(
    () => [
      {
        label: '商品名称',
        done: Boolean(form.productName.trim()),
      },
      {
        label: '商品链接',
        done: Boolean(form.productUrl.trim()),
      },
      {
        label: '竞品链接',
        done: competitors.length > 0,
      },
      {
        label: '商品卖点',
        done: Boolean(form.sellingPoints.trim()),
      },
      {
        label: '利润字段',
        done:
          parseMoney(form.salePriceUsd) > 0 &&
          parseMoney(form.sourceCostCny) > 0 &&
          parseMoney(form.shippingUsd) >= 0 &&
          parseMoney(form.adCostUsd) >= 0,
      },
    ],
    [competitors.length, form],
  )

  const filledCount = inputChecklist.filter((item) => item.done).length

  useEffect(() => {
    return () => {
      if (manualDownload) {
        URL.revokeObjectURL(manualDownload.url)
      }
    }
  }, [manualDownload])

  useEffect(() => {
    saveDraft(form, platforms)
  }, [form, platforms])

  function setManualDownloadBlob(blob: Blob, fileName: string, label: string) {
    setManualDownload((current) => {
      if (current) {
        URL.revokeObjectURL(current.url)
      }

      return {
        url: URL.createObjectURL(blob),
        fileName,
        label,
      }
    })
  }

  function updateForm(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    if (field === 'salePriceUsd') {
      setSandboxPrice(parseMoney(value))
    }
    if (field === 'adCostUsd') {
      setSandboxAd(parseMoney(value))
    }
    setDraftStatus('草稿已自动保存')
  }

  function applySandbox() {
    setForm((current) => ({
      ...current,
      salePriceUsd: sandboxPrice.toFixed(2),
      adCostUsd: sandboxAd.toFixed(2),
    }))
    setDraftStatus('沙盘假设已写回输入区')
    setExportStatus('利润沙盘的售价和广告费已写回输入区，报告结论已按新假设重算。')
  }

  function resetSandbox() {
    setSandboxPrice(basePrice)
    setSandboxAd(baseAd)
  }

  function togglePlatform(platform: Platform) {
    setPlatforms((current) => {
      if (current.includes(platform)) {
        return current.length === 1 ? current : current.filter((item) => item !== platform)
      }

      return [...current, platform]
    })
    setDraftStatus('草稿已自动保存')
  }

  function generateReport() {
    setGeneratedAt(`生成于 ${new Date().toLocaleTimeString()}`)
  }

  function loadPreset(preset: DemoPreset) {
    setForm(preset.form)
    setPlatforms(preset.platforms)
    setSandboxPrice(parseMoney(preset.form.salePriceUsd))
    setSandboxAd(parseMoney(preset.form.adCostUsd))
    setGeneratedAt(`已加载演示样例：${preset.name}`)
    setExportStatus('样例已加载，可以直接演示报告、利润沙盘、复制或导出 DOCX。')
    setDraftStatus(`已加载样例：${preset.name}`)
  }

  function resetDraft() {
    setForm(defaultForm)
    setPlatforms(['Amazon', 'TikTok Shop'])
    setSandboxPrice(parseMoney(defaultForm.salePriceUsd))
    setSandboxAd(parseMoney(defaultForm.adCostUsd))
    setGeneratedAt('已重置为默认演示数据')
    setExportStatus('默认演示数据已恢复。')
    setDraftStatus('已重置为默认演示数据')
  }

  async function exportDocx() {
    if (blocked) {
      setExportStatus('输入存在错误，请先修正标红的字段再导出。')
      return
    }

    const fileName = `${sanitizeFileName(form.productName) || 'ecommerce-report'}-运营报告.docx`
    setIsExporting(true)
    setExportStatus('正在准备 DOCX 文件...')

    try {
      const docx = await import('docx')
      const document = createDocxDocument(fullReportText, docx)
      const blob = await docx.Packer.toBlob(document)
      setManualDownloadBlob(blob, fileName, '手动下载 DOCX 文件')
      const result = await saveDocxBlob(blob, fileName)
      setExportStatus(
        result === 'saved'
          ? `DOCX 文件已保存：${fileName}。下方也保留了手动下载链接。`
          : `DOCX 文件已生成：${fileName}。如果浏览器没有自动下载，请点下面的手动下载链接。`,
      )
    } catch (error) {
      const isCanceled = error instanceof DOMException && error.name === 'AbortError'

      setExportStatus(
        isCanceled
          ? '已取消系统保存窗口。文件已生成，可以点下面的手动下载 DOCX 文件。'
          : 'DOCX 导出失败。请使用“复制报告”或“打印版”作为兜底。',
      )

      if (!isCanceled) {
        console.error('DOCX export failed', error)
      }
    } finally {
      setIsExporting(false)
    }
  }

  async function copyReport() {
    if (blocked) {
      setExportStatus('输入存在错误，请先修正标红的字段再复制。')
      return
    }

    try {
      await navigator.clipboard.writeText(fullReportText)
      setExportStatus('报告正文已复制。可以直接粘贴到 Word、WPS 或飞书文档。')
    } catch (error) {
      setExportStatus('复制失败。请手动选中页面内容复制。')
      console.error('Copy report failed', error)
    }
  }

  function openPrintView() {
    if (blocked) {
      setExportStatus('输入存在错误，请先修正标红的字段再打开打印版。')
      return
    }

    const escapedReport = fullReportText
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')

    const printWindow = window.open('', '_blank')

    if (!printWindow) {
      setExportStatus('打印窗口被浏览器拦截。请允许弹窗，或使用 DOCX 下载。')
      return
    }

    printWindow.opener = null
    printWindow.document.write(`
      <html>
        <head>
          <title>跨境电商 AI 运营报告</title>
          <meta charset="utf-8" />
          <style>
            body { margin: 40px; color: #111827; font-family: Arial, "PingFang SC", "Microsoft YaHei", sans-serif; }
            pre { white-space: pre-wrap; font-size: 14px; line-height: 1.65; }
          </style>
        </head>
        <body>
          <pre>${escapedReport}</pre>
        </body>
      </html>
    `)
    printWindow.document.close()
    printWindow.focus()
    setExportStatus('已打开打印版。可以在浏览器里打印，或另存为 PDF。')
  }

  return (
    <main className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">跨境电商 AI 运营台</p>
          <h1>输入商品和竞品链接，一键生成中文运营报告与英文销售素材</h1>
          <p className="hero-copy">
            把 8 个电商 Skill 串成一条完整流程：趋势判断、蓝海采购、成本测算、Listing、广告脚本、图片检查和服务商任务。
            当前版本为前端原型，竞品销量与社媒热度尚未接入，成本按标准费率量级估算。
          </p>
        </div>
        <div className="hero-actions">
          <button type="button" className="secondary-button" onClick={generateReport}>
            <RefreshCcw size={18} />
            一键生成报告
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={exportDocx}
            disabled={isExporting || blocked}
            title={blocked ? '请先修正输入区的错误项' : undefined}
          >
            <Download size={18} />
            {isExporting ? '导出中...' : '导出 DOCX'}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={copyReport}
            disabled={blocked}
          >
            <Copy size={18} />
            复制报告
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={openPrintView}
            disabled={blocked}
          >
            <Printer size={18} />
            打印版
          </button>
        </div>
      </header>

      <section className="workspace">
        <aside className="input-panel">
          <div className="panel-heading">
            <Search size={19} />
            <div>
              <h2>输入区</h2>
              <p>先填商品、链接和利润假设，右侧报告会同步更新。</p>
            </div>
          </div>

          <div className="demo-card">
            <div className="card-heading">
              <Wand2 size={18} />
              <div>
                <h3>演示样例</h3>
                <p>{draftStatus}</p>
              </div>
            </div>
            <div className="preset-list">
              {demoPresets.map((preset) => (
                <button key={preset.id} type="button" onClick={() => loadPreset(preset)}>
                  <strong>{preset.name}</strong>
                  <span>{preset.description}</span>
                </button>
              ))}
            </div>
            <button type="button" className="text-button" onClick={resetDraft}>
              重置为默认演示数据
            </button>
          </div>

          <div className="checklist-card">
            <div>
              <strong>输入完整度</strong>
              <span>
                {filledCount}/{inputChecklist.length}
              </span>
            </div>
            <ul>
              {inputChecklist.map((item) => (
                <li key={item.label} className={item.done ? 'done' : ''}>
                  <CheckCircle2 size={15} />
                  {item.label}
                </li>
              ))}
            </ul>
            <p className="checklist-note">只检查是否填写，不校验内容是否正确。</p>
          </div>

          <div className="step-card">
            <span>步骤 1</span>
            <h3>选择目标平台</h3>
            <div className="platform-switch">
              {(['Amazon', 'TikTok Shop'] as Platform[]).map((platform) => (
                <button
                  key={platform}
                  type="button"
                  className={platforms.includes(platform) ? 'selected' : ''}
                  onClick={() => togglePlatform(platform)}
                >
                  {platform}
                </button>
              ))}
            </div>
          </div>

          <div className="step-card">
            <span>步骤 2</span>
            <h3>商品和竞品信息</h3>
            <label>
              商品名称
              <input
                value={form.productName}
                onChange={(event) => updateForm('productName', event.target.value)}
              />
            </label>
            <label>
              商品类目
              <input
                value={form.category}
                onChange={(event) => updateForm('category', event.target.value)}
              />
            </label>
            <label>
              商品链接
              <input
                value={form.productUrl}
                onChange={(event) => updateForm('productUrl', event.target.value)}
              />
            </label>
            <label>
              竞品链接
              <textarea
                rows={4}
                value={form.competitorUrls}
                onChange={(event) => updateForm('competitorUrls', event.target.value)}
              />
            </label>
            <label>
              商品卖点
              <textarea
                rows={4}
                value={form.sellingPoints}
                onChange={(event) => updateForm('sellingPoints', event.target.value)}
              />
            </label>
            <label>
              文案语气
              <select
                value={form.tone}
                onChange={(event) => updateForm('tone', event.target.value)}
              >
                {TONE_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.label}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="step-card">
            <span>步骤 3</span>
            <h3>利润测算假设</h3>
            <div className="money-grid">
              {(
                [
                  { field: 'salePriceUsd', label: '售价 USD', wide: false },
                  { field: 'sourceCostCny', label: '采购成本 CNY', wide: false },
                  { field: 'shippingUsd', label: '运费 USD', wide: false },
                  { field: 'adCostUsd', label: '广告费 USD', wide: false },
                  { field: 'exchangeRate', label: '人民币兑美元', wide: true },
                ] as const
              ).map((item) => {
                const issue = issueByField.get(item.field)
                return (
                  <label key={item.field} className={item.wide ? 'wide-field' : ''}>
                    {item.label}
                    <input
                      inputMode="decimal"
                      className={issue ? `input-${issue.level}` : ''}
                      value={form[item.field]}
                      onChange={(event) => updateForm(item.field, event.target.value)}
                    />
                    {issue && <em className={`field-issue issue-${issue.level}`}>{issue.message}</em>}
                  </label>
                )
              })}
            </div>
            <ul className="fee-list">
              {platforms.map((platform) => {
                const fees = PLATFORM_FEES[platform]
                return (
                  <li key={platform}>
                    <strong>{platform}</strong>
                    <span>
                      佣金 {(fees.commissionRate * 100).toFixed(0)}% · {fees.fulfilmentLabel} $
                      {fees.fulfilmentUsd.toFixed(2)} · 仓储 ${fees.storageFeeUsd.toFixed(2)} ·
                      退货 {(fees.returnsRate * 100).toFixed(1)}%
                    </span>
                  </li>
                )
              })}
            </ul>
            <p className="field-note">
              {platforms.length > 1
                ? '已同时选中多个平台，结论取毛利率最低的那个。'
                : '费率按公开标准量级估算，实际以类目、尺寸和季度费率为准。'}
            </p>
          </div>
        </aside>

        <section className="report-panel">
          <div className="report-toolbar">
            <div>
              <p className="eyebrow">中文运营报告</p>
              <h2>{form.productName}</h2>
              <p>
                {generatedAt}，目标市场：美国，平台：{report.platforms}，语气：
                {getToneLabel(form.tone)}
              </p>
            </div>
            <div className="export-status" role="status">
              <span>{exportStatus}</span>
              {manualDownload && (
                <a href={manualDownload.url} download={manualDownload.fileName}>
                  {manualDownload.label}
                </a>
              )}
            </div>
          </div>

          {fieldIssues.length > 0 && (
            <div className={blocked ? 'issue-banner issue-error' : 'issue-banner issue-warn'}>
              <strong>{blocked ? '输入有问题，报告暂不可用' : '输入有需要确认的地方'}</strong>
              <ul>
                {fieldIssues.map((issue) => (
                  <li key={`${issue.field}-${issue.message}`}>{issue.message}</li>
                ))}
              </ul>
            </div>
          )}

          <div className={blocked ? 'kpi-grid is-blocked' : 'kpi-grid'}>
            <article>
              <span>机会判断</span>
              <strong>{blocked ? '—' : report.decision}</strong>
              <p>{blocked ? '输入修正后重新计算。' : report.decisionSummary}</p>
            </article>
            <article>
              <span>输入完整度</span>
              <strong>
                {filledCount}/{inputChecklist.length}
              </strong>
              <p>只统计已填写的字段数量。</p>
            </article>
            <article>
              <span>毛利率</span>
              <strong>{blocked ? '—' : `${economics.margin.toFixed(1)}%`}</strong>
              <p>{blocked ? '输入修正后重新计算。' : '已计入佣金、配送、仓储和退货损耗。'}</p>
            </article>
            <article>
              <span>单件利润</span>
              <strong>{blocked ? '—' : formatUsd(economics.profitUsd)}</strong>
              <p>{blocked ? '输入修正后重新计算。' : '售价减全部七项成本。'}</p>
            </article>
          </div>

          <div className="section-grid">
            <article className="report-card">
              <div className="card-heading">
                <ShieldCheck size={18} />
                <h3>一、机会结论</h3>
              </div>
              {blocked ? (
                <p className="blocked-note">
                  输入存在错误，暂不给出结论。修正左侧标红的字段后会自动重新计算。
                </p>
              ) : (
                <>
                  <p>
                    当前商品在 {report.platforms} 的初步判断为 <strong>{report.decision}</strong>。
                    {report.decisionSummary}
                  </p>
                  <p className="card-note">
                    判断依据只有成本与利润结构。竞品销量、评价数量和社媒热度尚未接入，不参与判断。
                  </p>
                </>
              )}
            </article>

            <article className="report-card">
              <div className="card-heading">
                <DollarSign size={18} />
                <h3>二、成本结构</h3>
              </div>
              {blocked && (
                <p className="blocked-note">输入存在错误，成本结构暂不计算。</p>
              )}
              <ul className={blocked ? 'cost-list is-blocked' : 'cost-list'}>
                {economics.breakdown.map((line) => (
                  <li key={line.label}>
                    <div>
                      <span>{line.label}</span>
                      <strong>{formatUsd(line.usd)}</strong>
                    </div>
                    <div className="cost-bar">
                      <span style={{ width: `${Math.min(100, line.share)}%` }} />
                    </div>
                    <em>占售价 {line.share.toFixed(1)}%</em>
                  </li>
                ))}
              </ul>
              {!blocked && (
                <div className="cost-total">
                  <span>总成本 {formatUsd(economics.totalCostUsd)}</span>
                  <strong>利润 {formatUsd(economics.profitUsd)}</strong>
                </div>
              )}
              {!blocked && platformCompare.length > 1 && (
                <div className="platform-compare">
                  <strong>平台对比</strong>
                  {platformCompare.map((item) => (
                    <div key={item.platform} className="compare-row">
                      <span>{item.platform}</span>
                      <span>{formatUsd(item.profitUsd)}</span>
                      <em>{item.margin.toFixed(1)}%</em>
                    </div>
                  ))}
                  <p>结论取毛利率较低的平台，因为它决定这个 SKU 能不能做。</p>
                </div>
              )}
            </article>
          </div>

          <article className="report-card sandbox-card">
            <div className="card-heading">
              <SlidersHorizontal size={18} />
              <h3>三、利润沙盘 What-if</h3>
            </div>
            {blocked ? (
              <p className="blocked-note">
                输入存在错误，沙盘暂不可用。修正左侧标红字段后会自动恢复。
              </p>
            ) : (
              <>
                <p className="card-note">
                  拖动滑块模拟售价和广告费变化，测算口径与报告正文完全一致。沙盘只做模拟，点“写回输入区”才会修改左侧假设。
                </p>

                <div className="sandbox-sliders">
                  <label>
                    <span>
                      模拟售价 USD <strong>{formatUsd(sandboxPrice)}</strong>
                    </span>
                    <input
                      type="range"
                      min={priceSliderMin}
                      max={priceSliderMax}
                      step={0.5}
                      value={Math.min(sandboxPrice, priceSliderMax)}
                      onChange={(event) => setSandboxPrice(Number(event.target.value))}
                    />
                    <em>
                      区间 {formatUsd(priceSliderMin)} – {formatUsd(priceSliderMax)}
                    </em>
                  </label>
                  <label>
                    <span>
                      模拟广告费 USD <strong>{formatUsd(sandboxAd)}</strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={adSliderMax}
                      step={0.25}
                      value={Math.min(sandboxAd, adSliderMax)}
                      onChange={(event) => setSandboxAd(Number(event.target.value))}
                    />
                    <em>
                      区间 {formatUsd(0)} – {formatUsd(adSliderMax)}
                    </em>
                  </label>
                  <div className="sandbox-actions">
                    <button
                      type="button"
                      className="text-button"
                      onClick={applySandbox}
                      disabled={!sandboxDirty}
                    >
                      写回输入区
                    </button>
                    <button
                      type="button"
                      className="text-button"
                      onClick={resetSandbox}
                      disabled={!sandboxDirty}
                    >
                      <RotateCcw size={14} />
                      恢复表单值
                    </button>
                  </div>
                </div>

                <div className={`sandbox-live band-${liveSnapshot.band}`}>
                  <div>
                    <span>模拟毛利率</span>
                    <strong>{liveSnapshot.margin.toFixed(1)}%</strong>
                  </div>
                  <div>
                    <span>单件利润</span>
                    <strong>{formatUsd(liveSnapshot.profitUsd)}</strong>
                  </div>
                  <div>
                    <span>机会判断</span>
                    <strong>{formatStatus(liveSnapshot.status)}</strong>
                  </div>
                  <div>
                    <span>测算平台</span>
                    <strong>{liveSnapshot.platform}</strong>
                  </div>
                </div>

                <div className="breakeven-grid">
                  <div>
                    <span>保本售价</span>
                    <strong>{formatUsd(sandbox.breakEven.breakEvenPriceUsd)}</strong>
                    <em>利润为 0 时的最低售价</em>
                  </div>
                  <div>
                    <span>30% 毛利目标售价</span>
                    <strong>
                      {sandbox.breakEven.targetPriceUsd === null
                        ? '不可达'
                        : formatUsd(sandbox.breakEven.targetPriceUsd)}
                    </strong>
                    <em>达到 30% 毛利率所需售价</em>
                  </div>
                  <div>
                    <span>盈亏平衡 ACoS</span>
                    <strong>{sandbox.breakEven.breakEvenAcos.toFixed(1)}%</strong>
                    <em>广告费占售价比例上限</em>
                  </div>
                  <div>
                    <span>当前 ACoS</span>
                    <strong>{sandbox.breakEven.currentAcos.toFixed(1)}%</strong>
                    <em>安全余量 {sandbox.breakEven.acosHeadroom.toFixed(1)}%</em>
                  </div>
                </div>

                <div className="sandbox-section-title">
                  <Gauge size={16} />
                  <strong>三情景测算（只调整广告费）</strong>
                </div>
                <table className="scenario-table">
                  <thead>
                    <tr>
                      <th>情景</th>
                      <th>广告费</th>
                      <th>单件利润</th>
                      <th>毛利率</th>
                      <th>判断</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sandbox.scenarios.map((scenario) => (
                      <tr key={scenario.id}>
                        <td>
                          <strong>{scenario.label}</strong>
                          <em>{scenario.description}</em>
                        </td>
                        <td>
                          {formatUsd(scenario.adCostUsd)}
                          <em>×{scenario.adFactor}</em>
                        </td>
                        <td>{formatUsd(scenario.profitUsd)}</td>
                        <td>{scenario.margin.toFixed(1)}%</td>
                        <td>
                          <span className={`band-badge band-${scenario.band}`}>
                            {formatStatus(scenario.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="sandbox-section-title">
                  <Target size={16} />
                  <strong>敏感性矩阵（单元格为毛利率 %）</strong>
                </div>
                <div className="heatmap" role="table" aria-label="售价和广告费敏感性矩阵">
                  <div className="heatmap-row heatmap-header">
                    <span>售价 ＼ 广告费</span>
                    {sandbox.adFactors.map((factor) => (
                      <span key={factor}>×{factor.toFixed(2)}</span>
                    ))}
                  </div>
                  {sandbox.sensitivity.map((row) => (
                    <div className="heatmap-row" key={row[0].priceFactor}>
                      <span className="heatmap-row-label">
                        ×{row[0].priceFactor.toFixed(2)}
                      </span>
                      {row.map((cell) => (
                        <span
                          key={`${cell.priceFactor}-${cell.adFactor}`}
                          className={`heatmap-cell band-${cell.band}${cell.isBase ? ' is-base' : ''}`}
                          title={`售价 ${formatUsd(cell.priceUsd)}，广告费 ${formatUsd(cell.adCostUsd)}，单件利润 ${formatUsd(cell.profitUsd)}，毛利率 ${cell.margin.toFixed(1)}%`}
                        >
                          {cell.margin.toFixed(1)}%
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
                <div className="heatmap-legend">
                  <span>
                    <i className="band-strong" />
                    ≥35% 强烈可测
                  </span>
                  <span>
                    <i className="band-go" />
                    20–35% 可以测试
                  </span>
                  <span>
                    <i className="band-watch" />
                    10–20% 继续观察
                  </span>
                  <span>
                    <i className="band-pass" />
                    &lt;10% 暂不建议
                  </span>
                </div>
              </>
            )}
          </article>

          <article className="report-card">
            <div className="card-heading">
              <Sparkles size={18} />
              <h3>四、Skill 编排结果</h3>
            </div>
            <div className="skill-orchestrator">
              {skillModules.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.name} className="skill-node">
                    <div>
                      <Icon size={17} />
                      <strong>{item.role}</strong>
                    </div>
                    <span>{item.name}</span>
                    <p>{item.output}</p>
                    <em
                      className={
                        item.status === '模板已实现'
                          ? 'status-ready'
                          : item.status === '手动输入'
                            ? 'status-manual'
                            : 'status-pending'
                      }
                    >
                      {item.status}
                    </em>
                  </div>
                )
              })}
            </div>
          </article>

          <div className="section-grid">
            <article className="report-card">
              <div className="card-heading">
                <BarChart3 size={18} />
                <h3>五、竞品洞察</h3>
              </div>
              <pre>{competitorBrief}</pre>
            </article>

            <article className="report-card">
              <div className="card-heading">
                <Camera size={18} />
                <h3>六、图片与素材检查</h3>
              </div>
              <ul className="check-list">
                {imageChecklist.map((item) => (
                  <li key={item.label}>
                    <CheckCircle2 size={15} />
                    <div>
                      <strong>{item.label}</strong>
                      <span>{item.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="card-note">这是人工核对清单，系统不做自动判定。</p>
            </article>
          </div>

          <article className="report-card">
            <div className="card-heading">
              <CheckCircle2 size={18} />
              <h3>七、下一步行动</h3>
            </div>
            <ol className="action-list">
              {report.nextActions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </article>

          <div className="section-grid">
            <article className="report-card">
              <div className="card-heading">
                <FileText size={18} />
                <h3>八、英文 Listing 素材</h3>
              </div>
              <pre>{listingDraft}</pre>
            </article>

            <article className="report-card">
              <div className="card-heading">
                <Megaphone size={18} />
                <h3>九、英文 TikTok 素材</h3>
              </div>
              <pre>{adScript}</pre>
            </article>
          </div>

          <article className="risk-note">
            <strong>边界提醒</strong>
            <ul>
              {report.risks.map((risk) => (
                <li key={risk}>{risk}</li>
              ))}
            </ul>
          </article>
        </section>
      </section>
    </main>
  )
}

export default App
