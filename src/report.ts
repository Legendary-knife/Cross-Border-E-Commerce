export type Platform = 'Amazon' | 'TikTok Shop'

export type FormState = {
  productName: string
  category: string
  productUrl: string
  competitorUrls: string
  sellingPoints: string
  tone: string
  salePriceUsd: string
  sourceCostCny: string
  shippingUsd: string
  adCostUsd: string
  exchangeRate: string
}

export type DemoPreset = {
  id: string
  name: string
  description: string
  form: FormState
  platforms: Platform[]
}

export type CostLine = {
  label: string
  usd: number
  share: number
}

export type Economics = {
  salePriceUsd: number
  sourceCostUsd: number
  shippingUsd: number
  adCostUsd: number
  commissionUsd: number
  fulfilmentUsd: number
  storageFeeUsd: number
  returnsUsd: number
  totalCostUsd: number
  profitUsd: number
  margin: number
  status: string
  breakdown: CostLine[]
}

export type PlatformFeeProfile = {
  label: string
  commissionRate: number
  commissionLabel: string
  fulfilmentLabel: string
  fulfilmentUsd: number
  storageFeeUsd: number
  returnsRate: number
  note: string
}

/**
 * 平台费率假设。这些是公开的标准费率量级，不是实时报价。
 * 报告和界面都会标注，避免被当成精确成本。
 */
export const PLATFORM_FEES: Record<Platform, PlatformFeeProfile> = {
  Amazon: {
    label: 'Amazon',
    commissionRate: 0.15,
    commissionLabel: '平台佣金',
    fulfilmentLabel: 'FBA 配送',
    fulfilmentUsd: 3.9,
    storageFeeUsd: 0.85,
    returnsRate: 0.02,
    note: 'Amazon 美国站标准费率量级：佣金 15%，FBA 配送 $3.90/件，仓储 $0.85/件，退货 2%。',
  },
  'TikTok Shop': {
    label: 'TikTok Shop',
    commissionRate: 0.08,
    commissionLabel: '平台佣金',
    fulfilmentLabel: '履约配送',
    fulfilmentUsd: 2.6,
    storageFeeUsd: 0.4,
    returnsRate: 0.045,
    note: 'TikTok Shop 美国站费率量级：佣金 8%，履约配送 $2.60/件，仓储 $0.40/件，退货 4.5%。',
  },
}

export const DRAFT_STORAGE_KEY = 'cross-border-ecommerce-draft'

export const defaultForm: FormState = {
  productName: 'Cordless portable blender',
  category: 'Kitchen & Home',
  productUrl: 'https://www.amazon.com/dp/example-blender',
  competitorUrls:
    'https://www.amazon.com/dp/competitor-a\nhttps://shop.tiktok.com/view/product/example',
  sellingPoints:
    'USB-C charging, BPA-free cup, easy cleaning, compact for travel, 12 oz capacity',
  tone: 'Direct response',
  salePriceUsd: '34',
  sourceCostCny: '68',
  shippingUsd: '4.8',
  adCostUsd: '5.2',
  exchangeRate: '7.12',
}

export const demoPresets: DemoPreset[] = [
  {
    id: 'portable-blender',
    name: '便携榨汁杯',
    description: '适合演示 Amazon + TikTok Shop 双平台机会判断。',
    form: defaultForm,
    platforms: ['Amazon', 'TikTok Shop'],
  },
  {
    id: 'pet-grooming-brush',
    name: '宠物除毛刷',
    description: '适合演示高频内容营销、痛点文案和广告脚本生成。',
    form: {
      productName: 'Self-cleaning pet grooming brush',
      category: 'Pet Supplies',
      productUrl: 'https://www.amazon.com/dp/example-pet-brush',
      competitorUrls:
        'https://www.amazon.com/dp/competitor-pet-a\nhttps://shop.tiktok.com/view/product/pet-brush-example',
      sellingPoints:
        'Self-cleaning button, gentle stainless steel pins, ergonomic handle, suitable for cats and dogs, reduces loose fur',
      tone: 'Problem solution',
      salePriceUsd: '19.9',
      sourceCostCny: '26',
      shippingUsd: '2.6',
      adCostUsd: '3.8',
      exchangeRate: '7.12',
    },
    platforms: ['Amazon', 'TikTok Shop'],
  },
  {
    id: 'travel-organizer',
    name: '旅行收纳包',
    description: '适合演示利润测算、Listing 和图片检查清单。',
    form: {
      productName: 'Compression travel packing cubes',
      category: 'Travel Accessories',
      productUrl: 'https://www.amazon.com/dp/example-packing-cubes',
      competitorUrls:
        'https://www.amazon.com/dp/competitor-travel-a\nhttps://www.amazon.com/dp/competitor-travel-b',
      sellingPoints:
        'Compression zipper, lightweight fabric, suitcase organization, multiple sizes, water-resistant material',
      tone: 'Premium practical',
      salePriceUsd: '29.9',
      sourceCostCny: '42',
      shippingUsd: '3.4',
      adCostUsd: '4.5',
      exchangeRate: '7.12',
    },
    platforms: ['Amazon'],
  },
]

export function isPlatform(value: unknown): value is Platform {
  return value === 'Amazon' || value === 'TikTok Shop'
}

export function isFormState(value: unknown): value is FormState {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<keyof FormState, unknown>
  const requiredFields: Array<keyof FormState> = [
    'productName',
    'category',
    'productUrl',
    'competitorUrls',
    'sellingPoints',
    'tone',
    'salePriceUsd',
    'sourceCostCny',
    'shippingUsd',
    'adCostUsd',
    'exchangeRate',
  ]

  return requiredFields.every((field) => typeof candidate[field] === 'string')
}

export function splitCompetitors(value: string) {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function getDomain(url: string) {
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return 'manual input'
  }
}

export function parseMoney(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function formatUsd(value: number) {
  return `$${value.toFixed(2)}`
}

export type FieldIssue = {
  field: keyof FormState
  level: 'error' | 'warn'
  message: string
}

/**
 * 输入校验。目的不是拦住用户，而是把"这个数字有问题"说出来，
 * 避免用明显错误的输入得到一份看起来很专业的报告。
 */
export function validateForm(form: FormState): FieldIssue[] {
  const issues: FieldIssue[] = []

  const numericFields: Array<{
    field: keyof FormState
    label: string
    allowZero: boolean
  }> = [
    { field: 'salePriceUsd', label: '售价', allowZero: false },
    { field: 'sourceCostCny', label: '采购成本', allowZero: false },
    { field: 'shippingUsd', label: '运费', allowZero: true },
    { field: 'adCostUsd', label: '广告费', allowZero: true },
    { field: 'exchangeRate', label: '汇率', allowZero: false },
  ]

  for (const { field, label, allowZero } of numericFields) {
    const raw = form[field].trim()

    if (!raw) {
      issues.push({ field, level: 'error', message: `${label}未填写` })
      continue
    }

    const value = Number(raw)

    if (!Number.isFinite(value)) {
      issues.push({ field, level: 'error', message: `${label}不是有效数字` })
      continue
    }

    if (value < 0) {
      issues.push({ field, level: 'error', message: `${label}不能为负数` })
      continue
    }

    if (!allowZero && value === 0) {
      issues.push({ field, level: 'error', message: `${label}不能为 0` })
    }
  }

  // 汇率异常：偏离常见区间太多，通常是填错单位
  const rate = parseMoney(form.exchangeRate)
  if (rate > 0 && (rate < 5 || rate > 10)) {
    issues.push({
      field: 'exchangeRate',
      level: 'warn',
      message: `汇率 ${rate} 偏离常见区间（5–10），请确认是否填错`,
    })
  }

  // 售价低于采购成本，通常说明算错了
  const salePrice = parseMoney(form.salePriceUsd)
  const rate2 = parseMoney(form.exchangeRate) || 7.12
  const sourceUsd = parseMoney(form.sourceCostCny) / rate2
  if (salePrice > 0 && sourceUsd > 0 && salePrice < sourceUsd) {
    issues.push({
      field: 'salePriceUsd',
      level: 'warn',
      message: `售价低于采购成本（${formatUsd(sourceUsd)}），必然亏损`,
    })
  }

  return issues
}

export function hasBlockingIssue(issues: FieldIssue[]) {
  return issues.some((issue) => issue.level === 'error')
}

export function formatStatus(value: string) {
  const statusLabels: Record<string, string> = {
    STRONG_GO: '强烈可测',
    GO: '可以测试',
    WATCH: '继续观察',
    PASS: '暂不建议',
  }

  return statusLabels[value] ?? value.replaceAll('_', ' ')
}

export const MARGIN_THRESHOLDS = { strong: 35, go: 20, watch: 10 } as const

export type MarginBand = 'strong' | 'go' | 'watch' | 'pass'

export function classifyMargin(margin: number) {
  if (margin >= MARGIN_THRESHOLDS.strong) {
    return 'STRONG_GO'
  }
  if (margin >= MARGIN_THRESHOLDS.go) {
    return 'GO'
  }
  if (margin >= MARGIN_THRESHOLDS.watch) {
    return 'WATCH'
  }
  return 'PASS'
}

export function marginBand(margin: number): MarginBand {
  if (margin >= MARGIN_THRESHOLDS.strong) {
    return 'strong'
  }
  if (margin >= MARGIN_THRESHOLDS.go) {
    return 'go'
  }
  if (margin >= MARGIN_THRESHOLDS.watch) {
    return 'watch'
  }
  return 'pass'
}

function getDecisionSummary(status: string) {
  if (status === 'STRONG_GO') {
    return '扣掉平台费用后利润空间仍然充足，可以进入样品验证和素材测试。'
  }

  if (status === 'GO') {
    return '扣掉平台费用后仍有利润，可以小规模测试，但需要继续确认竞品价格和广告成本。'
  }

  if (status === 'WATCH') {
    return '扣掉平台费用后利润偏薄，建议先压低采购成本或上调售价，再决定是否测试。'
  }

  return '扣掉平台费用后利润不足，不建议直接进入投放测试。'
}

/**
 * 成本测算。
 * 选中单个平台时按该平台费率计算；同时选中两个平台时，
 * 按两个平台的费率分别算出利润，取较差的那个作为结论——
 * 因为一个 SKU 同时上两个平台，短板决定它能不能做。
 */
export function calculateEconomics(
  form: FormState,
  platforms: Platform[] = ['Amazon'],
): Economics {
  const salePriceUsd = parseMoney(form.salePriceUsd)
  const sourceCostCny = parseMoney(form.sourceCostCny)
  const shippingUsd = parseMoney(form.shippingUsd)
  const adCostUsd = parseMoney(form.adCostUsd)
  const exchangeRate = parseMoney(form.exchangeRate) || 7.12

  const activePlatforms = platforms.length > 0 ? platforms : (['Amazon'] as Platform[])

  const scenarios = activePlatforms.map((platform) => {
    const fees = PLATFORM_FEES[platform]
    const sourceCostUsd = sourceCostCny / exchangeRate
    const commissionUsd = salePriceUsd * fees.commissionRate
    const returnsUsd = salePriceUsd * fees.returnsRate

    const totalCostUsd =
      sourceCostUsd +
      shippingUsd +
      adCostUsd +
      commissionUsd +
      fees.fulfilmentUsd +
      fees.storageFeeUsd +
      returnsUsd
    const profitUsd = salePriceUsd - totalCostUsd
    const margin = salePriceUsd > 0 ? (profitUsd / salePriceUsd) * 100 : 0

    return {
      platform,
      fees,
      sourceCostUsd,
      commissionUsd,
      returnsUsd,
      totalCostUsd,
      profitUsd,
      margin,
    }
  })

  // 取毛利率最低的平台作为主结论
  const primary = scenarios.reduce((worst, item) =>
    item.margin < worst.margin ? item : worst,
  )
  const { fees } = primary

  const margin = primary.margin
  const status = classifyMargin(margin)

  const rawLines: Array<{ label: string; usd: number }> = [
    { label: '采购成本', usd: primary.sourceCostUsd },
    { label: '运费', usd: shippingUsd },
    { label: '广告费', usd: adCostUsd },
    { label: fees.commissionLabel, usd: primary.commissionUsd },
    { label: fees.fulfilmentLabel, usd: fees.fulfilmentUsd },
    { label: '仓储费', usd: fees.storageFeeUsd },
    { label: '退货损耗', usd: primary.returnsUsd },
  ]

  return {
    salePriceUsd,
    sourceCostUsd: primary.sourceCostUsd,
    shippingUsd,
    adCostUsd,
    commissionUsd: primary.commissionUsd,
    fulfilmentUsd: fees.fulfilmentUsd,
    storageFeeUsd: fees.storageFeeUsd,
    returnsUsd: primary.returnsUsd,
    totalCostUsd: primary.totalCostUsd,
    profitUsd: primary.profitUsd,
    margin,
    status,
    breakdown: rawLines.map((line) => ({
      ...line,
      share: salePriceUsd > 0 ? (line.usd / salePriceUsd) * 100 : 0,
    })),
  }
}

/**
 * 多平台对比：选中两个平台时，分别给出各自利润，供界面展示差异。
 */
export function comparePlatforms(form: FormState, platforms: Platform[]) {
  const salePriceUsd = parseMoney(form.salePriceUsd)
  const sourceCostCny = parseMoney(form.sourceCostCny)
  const shippingUsd = parseMoney(form.shippingUsd)
  const adCostUsd = parseMoney(form.adCostUsd)
  const exchangeRate = parseMoney(form.exchangeRate) || 7.12
  const sourceCostUsd = sourceCostCny / exchangeRate

  return platforms.map((platform) => {
    const fees = PLATFORM_FEES[platform]
    const commissionUsd = salePriceUsd * fees.commissionRate
    const returnsUsd = salePriceUsd * fees.returnsRate
    const totalCostUsd =
      sourceCostUsd +
      shippingUsd +
      adCostUsd +
      commissionUsd +
      fees.fulfilmentUsd +
      fees.storageFeeUsd +
      returnsUsd
    const profitUsd = salePriceUsd - totalCostUsd
    const margin = salePriceUsd > 0 ? (profitUsd / salePriceUsd) * 100 : 0

    return { platform, profitUsd, margin, totalCostUsd }
  })
}

type AdScene = {
  timing: string
  action: string
  voiceover: string
}

type CopyTemplate = {
  titleSuffix: string
  bullets: string[]
  longDescription: string
  searchKeywords: string
  videoAngle: string
  scenes: AdScene[]
  cta: string
  captions: string[]
  competitorClaims: string[]
  painPoints: string[]
  opportunityAngles: string[]
}

/**
 * 按类目建模的文案模板。
 * 新增类目在这里加一条，键用小写类目名。未命中时走 buildFallbackTemplate。
 */
const copyTemplates: Record<string, CopyTemplate> = {
  'kitchen & home': {
    titleSuffix:
      ', USB-C Rechargeable, BPA-Free 12 oz Travel Cup for Smoothies, Shakes, Gym, Office, and Travel',
    bullets: [
      'Blend on the go: compact 12 oz design fits commute, gym, office, and travel routines.',
      'USB-C rechargeable: simple charging keeps the blender ready without extra adapters.',
      'BPA-free cup: built for daily smoothies, protein shakes, and light fruit blends.',
      'Easy to clean: detachable cup design helps reduce cleaning friction after each use.',
      'Clear usage fit: best for soft fruit, protein powder, and everyday drinks.',
    ],
    longDescription:
      'Built for buyers who want a fast personal smoothie without a full kitchen setup, this portable blender combines a compact cup, USB-C charging, and a simple cleaning flow. It is positioned for morning routines, post-workout drinks, desk use, and travel.',
    searchKeywords:
      'portable blender, personal blender, USB blender, travel blender, smoothie blender, protein shake blender',
    videoAngle: 'Daily smoothie in 30 seconds, from desk to gym bag.',
    scenes: [
      {
        timing: '0-3s',
        action: 'Show the bulky blender problem on a busy morning.',
        voiceover: 'No time for the big blender?',
      },
      {
        timing: '4-8s',
        action: 'Add soft fruit, milk, and protein powder into the portable cup.',
        voiceover: 'This USB-C portable blender makes a quick shake anywhere.',
      },
      {
        timing: '9-12s',
        action: 'Show blending, pouring, and quick rinse.',
        voiceover: 'Blend, drink, rinse, and go.',
      },
      {
        timing: '13-15s',
        action: 'Product close-up with an offer frame.',
        voiceover: 'Tap to get yours on TikTok Shop.',
      },
    ],
    cta: 'Shop now',
    captions: [
      'Your morning smoothie just got easier.',
      'Small blender, simple routine.',
      'For desk, gym, travel, and busy mornings.',
    ],
    competitorClaims: [
      'Fast blending for shakes and smoothies',
      'Travel-friendly form factor',
      'USB charging and easy cleaning',
      'Giftable lifestyle positioning',
    ],
    painPoints: [
      'Weak motor performance with frozen fruit',
      'Battery life is unclear or overstated',
      'Cleaning claims need proof',
      'Leakage risk is a repeated trust concern',
    ],
    opportunityAngles: [
      'Lead with proof-backed portability',
      'Avoid overpromising frozen-fruit performance',
      'Show cleaning and leak testing in video assets',
      'Keep Amazon copy specification-heavy and TikTok copy demo-heavy',
    ],
  },

  'pet supplies': {
    titleSuffix:
      ' with Gentle Steel Pins, Ergonomic Handle for Cats and Dogs, Reduces Loose Fur',
    bullets: [
      'One-press self-cleaning: retract the pins and wipe the collected fur away without touching it.',
      'Gentle on skin: rounded stainless steel pins glide through the coat without scratching.',
      'Ergonomic grip: a shaped handle keeps the wrist steady through longer grooming sessions.',
      'Cats and dogs: one brush covers short, medium, and long coats.',
      'Less loose fur at home: regular grooming lifts shed hair before it reaches the sofa.',
    ],
    longDescription:
      'Built for owners who groom at home between vet visits, this brush pairs a self-cleaning mechanism with gentle steel pins. Press the release to retract the pins and lift the collected fur off in one motion, so cleanup takes seconds instead of picking strands out by hand. The rounded pin tips and shaped handle keep the session comfortable for both the animal and the person holding it.',
    searchKeywords:
      'pet grooming brush, self cleaning dog brush, cat brush for shedding, deshedding brush, pet hair remover, dog brush for short hair',
    videoAngle: 'A fur-covered cushion, then 20 seconds with the brush, then a clean cushion.',
    scenes: [
      {
        timing: '0-3s',
        action: 'Show a fur-covered sofa cushion and a hand picking at it.',
        voiceover: 'Tired of fur on everything?',
      },
      {
        timing: '4-8s',
        action: 'Brush the pet in slow strokes while fur collects on the head.',
        voiceover: 'One pass lifts the loose coat.',
      },
      {
        timing: '9-12s',
        action: 'Press the self-cleaning button and drop the fur into a bin.',
        voiceover: 'Press once, and the brush is clean.',
      },
      {
        timing: '13-15s',
        action: 'Pet sitting calmly next to a clean cushion, product close-up.',
        voiceover: 'Grab yours on TikTok Shop.',
      },
    ],
    cta: 'Shop now',
    captions: [
      'Fur on the couch ends here.',
      'One press to clean the brush.',
      'Calm grooming, less shedding.',
    ],
    competitorClaims: [
      'Self-cleaning button as the headline feature',
      'Gentle pins advertised for sensitive skin',
      'Suitability across cat and dog coats',
      'Ergonomic handle positioned for long sessions',
    ],
    painPoints: [
      'Pins bend or rust after a few months',
      'Self-cleaning mechanism jams with long fur',
      'Handle feels hollow or slips in the hand',
      'Claimed gentle pins still scratch thinner skin',
    ],
    opportunityAngles: [
      'Show the cleaning mechanism working, not just described',
      'Prove pin quality with a close-up and a bend test',
      'State the coat types the brush actually handles',
      'Use before-and-after fur volume as the primary proof',
    ],
  },

  'travel accessories': {
    titleSuffix:
      ' for Suitcase Organization, Lightweight Water-Resistant Travel Organizer Set',
    bullets: [
      'Compression zipper: a second zip flattens the cube so bulky clothing takes less space.',
      'Lightweight fabric: the set adds organization without eating into the baggage allowance.',
      'Water-resistant shell: a spill or a damp toiletry bag does not soak through to clothes.',
      'Multiple sizes: separate tops, bottoms, and shoes without repacking the whole case.',
      'Suitcase fit: the cubes are sized to sit flat inside standard carry-on dimensions.',
    ],
    longDescription:
      'Packing cubes solve one problem: finding things in a suitcase without unpacking it. This set adds a compression zip, so a full cube can be flattened after packing and take noticeably less room on the return trip. The fabric is light enough that the set itself barely registers on a scale, and water-resistant enough to contain a small spill. Different sizes keep categories apart, which is what makes the case readable at a glance.',
    searchKeywords:
      'packing cubes, compression packing cubes, travel organizer, suitcase organizer, travel packing cubes set, carry on packing cubes',
    videoAngle:
      'A messy suitcase, then the same case packed in cubes, then the compression zip closing it flat.',
    scenes: [
      {
        timing: '0-3s',
        action: 'Open a suitcase with clothes spilling out.',
        voiceover: 'Packing always ends like this?',
      },
      {
        timing: '4-8s',
        action: 'Sort clothes into cubes and zip each one closed.',
        voiceover: 'Sort once, and the case stays readable.',
      },
      {
        timing: '9-12s',
        action: 'Pull the compression zip and press the cube flat.',
        voiceover: 'Compress it and take half the space.',
      },
      {
        timing: '13-15s',
        action: 'Closed case, then a clean hotel drawer, product close-up.',
        voiceover: 'Get the set on TikTok Shop.',
      },
    ],
    cta: 'Shop now',
    captions: [
      'Pack once, find everything.',
      'Compression that actually flattens.',
      'A suitcase you can read at a glance.',
    ],
    competitorClaims: [
      'Compression zipper as the headline feature',
      'Water-resistant fabric for toiletry separation',
      'Multi-size sets covering shoes and clothing',
      'Lightweight construction for carry-on travel',
    ],
    painPoints: [
      'Compression zip splits or jams when the cube is full',
      'Fabric feels thin and tears at the seams',
      'Sizes do not match common carry-on dimensions',
      'Water-resistant coating washes off after a few trips',
    ],
    opportunityAngles: [
      'Show the compression zip under a full load, not empty',
      'Publish exact dimensions against standard carry-on limits',
      'Test the seam and the coating on camera',
      'Demonstrate the return trip, where compression actually matters',
    ],
  },
}

function splitPoints(value: string) {
  return value
    .split(/[,，;；\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function toSentence(value: string) {
  const trimmed = value.trim()
  if (!trimmed) {
    return ''
  }
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`
}

/**
 * 未建模类目的兜底文案：只用用户自己填的卖点，不编造卖点。
 * 生成的文案会明确提示需要人工复核。
 */
function buildFallbackTemplate(form: FormState): CopyTemplate {
  const points = splitPoints(form.sellingPoints)
  const bullets =
    points.length > 0
      ? points.slice(0, 5).map(toSentence)
      : ['Product facts were not provided. Add selling points to generate usable copy.']

  const keywordSeeds = [
    form.productName.toLowerCase(),
    form.category.toLowerCase(),
    ...points.slice(0, 3).map((point) => point.toLowerCase()),
  ]
  const searchKeywords = Array.from(new Set(keywordSeeds.filter(Boolean))).join(', ')

  return {
    titleSuffix: `, ${form.category} product, see product facts for verified specifications`,
    bullets,
    longDescription: `This draft is assembled from the product facts supplied for ${form.productName}. Bullet points restate those facts without adding claims. Replace the placeholder positioning with verified selling points before publishing.`,
    searchKeywords: searchKeywords || form.productName.toLowerCase(),
    videoAngle:
      'Open on the problem this product removes, then show the product solving it in one continuous shot.',
    scenes: [
      {
        timing: '0-3s',
        action: 'Open on the problem this product removes.',
        voiceover: 'Still dealing with this?',
      },
      {
        timing: '4-8s',
        action: `Show ${form.productName} in use.`,
        voiceover: 'Here is the simpler way.',
      },
      {
        timing: '9-12s',
        action: 'Show the result, then a close-up of the product.',
        voiceover: 'Same job, less effort.',
      },
      {
        timing: '13-15s',
        action: 'Product close-up with an offer frame.',
        voiceover: 'Tap to get yours on TikTok Shop.',
      },
    ],
    cta: 'Shop now',
    captions: [
      'A simpler way to handle this.',
      'Watch it work.',
      'Available now.',
    ],
    competitorClaims: [
      'Claim extraction is not configured for this category yet',
    ],
    painPoints: [
      'Pain point extraction is not configured for this category yet',
    ],
    opportunityAngles: [
      'Add a template in src/report.ts to enable category-specific analysis',
      'Verify competitor claims manually before publishing',
    ],
  }
}

function getTemplate(form: FormState): CopyTemplate {
  const key = form.category.trim().toLowerCase()
  return copyTemplates[key] ?? buildFallbackTemplate(form)
}

/**
 * 文案语气。用户填的词会匹配到最近的一档，影响 CTA、标题口吻和开头钩子。
 * 匹配不到时用 direct 档，但会在文案里标注实际生效的语气。
 */
export const TONE_PRESETS = [
  { id: 'direct', label: 'Direct response', keywords: ['direct', 'response', '直给', '直接'] },
  { id: 'problem', label: 'Problem solution', keywords: ['problem', 'solution', '痛点', '问题'] },
  { id: 'premium', label: 'Premium practical', keywords: ['premium', 'practical', '高端', '品质'] },
  { id: 'playful', label: 'Playful casual', keywords: ['playful', 'casual', 'fun', '轻松', '活泼'] },
] as const

export type ToneId = (typeof TONE_PRESETS)[number]['id']

type ToneFlavor = {
  cta: string
  hook: string
  captionPrefix: string
}

const toneFlavors: Record<ToneId, ToneFlavor> = {
  direct: {
    cta: 'Shop now',
    hook: 'Here is the short version.',
    captionPrefix: '',
  },
  problem: {
    cta: 'Fix it today',
    hook: 'Still dealing with this?',
    captionPrefix: 'The fix: ',
  },
  premium: {
    cta: 'See the details',
    hook: 'Built to last longer than the cheap option.',
    captionPrefix: 'Considered design: ',
  },
  playful: {
    cta: 'Grab yours',
    hook: 'Okay, this is actually satisfying.',
    captionPrefix: 'Real talk: ',
  },
}

export function resolveTone(tone: string): ToneId {
  const normalized = tone.trim().toLowerCase()
  if (!normalized) {
    return 'direct'
  }
  const matched = TONE_PRESETS.find((preset) =>
    preset.keywords.some((keyword) => normalized.includes(keyword)),
  )
  return matched ? matched.id : 'direct'
}

export function getToneLabel(tone: string) {
  const id = resolveTone(tone)
  return TONE_PRESETS.find((preset) => preset.id === id)?.label ?? 'Direct response'
}

export function createListing(form: FormState) {
  const template = getTemplate(form)

  return `Amazon Listing Draft - US Market
Tone: ${getToneLabel(form.tone)}

Title
${form.productName}${template.titleSuffix}

Bullet points
${template.bullets.map((bullet, index) => `${index + 1}. ${bullet}`).join('\n')}

Long description
${template.longDescription}

Search keywords
${template.searchKeywords}`
}

export function createAdScript(form: FormState) {
  const template = getTemplate(form)
  const flavor = toneFlavors[resolveTone(form.tone)]

  const scenes = template.scenes.map((scene, index) =>
    index === 0
      ? { ...scene, voiceover: flavor.hook }
      : scene,
  )

  return `TikTok Shop Ad Script - US Market
Tone: ${getToneLabel(form.tone)}

Product
${form.productName}

Video angle
${template.videoAngle}

15-second script
${scenes
  .map((scene) => `${scene.timing}: ${scene.action}\nVoiceover: "${scene.voiceover}"`)
  .join('\n\n')}

Primary CTA
${flavor.cta}

Caption variants
${template.captions.map((caption) => `- ${flavor.captionPrefix}${caption}`).join('\n')}`
}

export function createEnglishCompetitorBrief(form: FormState) {
  const template = getTemplate(form)
  const competitors = splitCompetitors(form.competitorUrls)
  const domains = Array.from(new Set(competitors.map(getDomain)))
  const sources = domains.length > 0 ? domains.join(', ') : 'manual competitor set'

  return `Competitor Readout - US Market

Product
${form.productName}

Category
${form.category}

Sources
${sources}

Main competitor claims
${template.competitorClaims.map((claim) => `- ${claim}`).join('\n')}

Observed buyer pain points
${template.painPoints.map((painPoint) => `- ${painPoint}`).join('\n')}

Opportunity angle
${template.opportunityAngles.map((angle) => `- ${angle}`).join('\n')}`
}

export function createChineseReport(form: FormState, platforms: Platform[]) {
  const activePlatforms = platforms.length > 0 ? platforms : (['Amazon'] as Platform[])
  const economics = calculateEconomics(form, activePlatforms)
  const platformBreakdown = comparePlatforms(form, activePlatforms)
  const competitors = splitCompetitors(form.competitorUrls)
  const competitorDomains = Array.from(new Set(competitors.map(getDomain)))
  const primaryFees = PLATFORM_FEES[activePlatforms[0]]
  const worstPlatform = platformBreakdown.reduce((worst, item) =>
    item.margin < worst.margin ? item : worst,
  )

  return {
    economics,
    platformBreakdown,
    competitors,
    competitorDomains,
    decision: formatStatus(economics.status),
    decisionSummary: getDecisionSummary(economics.status),
    platforms: activePlatforms.join(' / '),
    worstPlatform: worstPlatform.platform,
    feeNote:
      activePlatforms.length === 1
        ? primaryFees.note
        : `多平台对比，结论取毛利率最低的 ${worstPlatform.platform}。` +
          activePlatforms.map((platform) => PLATFORM_FEES[platform].note).join(' '),
    nextActions: [
      '确认竞品真实销量、评价数量和近 30 天内容热度（当前未接入，需人工核对）。',
      '找 3 家供应商询价，重点确认 MOQ、打样费、交期、质检标准。',
      '补齐主图、场景图、尺寸图、卖点证明图，优先满足 Amazon 主图规范。',
      '用英文 Listing 和 TikTok 脚本各做 2 个版本，准备小预算广告测试。',
      '导出报告给运营或供应链同事复核，再决定是否进入样品采购。',
    ],
    risks: [
      '链接解析、竞品销量和社媒热度尚未接入，报告中所有竞品结论来自人工输入。',
      '各平台佣金、配送和仓储按公开标准费率量级估算，实际费用以类目、尺寸和季度费率为准。',
      '文案为模板生成，上线前必须人工复核平台禁词、医疗和功效类 claim。',
    ],
  }
}

export function buildReportText(
  form: FormState,
  platforms: Platform[],
  listing: string,
  adScript: string,
) {
  const report = createChineseReport(form, platforms)
  const { economics } = report

  return `跨境电商 AI 运营报告

商品：${form.productName}
类目：${form.category}
目标市场：美国
平台：${report.platforms}
文案语气：${getToneLabel(form.tone)}

一、机会结论
判断：${report.decision}
说明：${report.decisionSummary}

二、成本与利润测算
目标售价：${formatUsd(economics.salePriceUsd)}
${economics.breakdown.map((line) => `${line.label}：${formatUsd(line.usd)}（占售价 ${line.share.toFixed(1)}%）`).join('\n')}
总成本：${formatUsd(economics.totalCostUsd)}
单件利润：${formatUsd(economics.profitUsd)}
毛利率：${economics.margin.toFixed(1)}%
费率说明：${report.feeNote}

${buildSandboxText(form, platforms)}

四、平台对比
${report.platformBreakdown
  .map(
    (item) =>
      `${item.platform}：总成本 ${formatUsd(item.totalCostUsd)}，单件利润 ${formatUsd(item.profitUsd)}，毛利率 ${item.margin.toFixed(1)}%`,
  )
  .join('\n')}

五、竞品信息
竞品数量：${report.competitors.length}
竞品来源：${report.competitorDomains.join(', ') || 'manual input'}
数据说明：竞品销量、评价数量和社媒热度尚未接入，当前仅统计已输入的链接数量。

六、下一步行动
${report.nextActions.map((item, index) => `${index + 1}. ${item}`).join('\n')}

七、主要风险
${report.risks.map((item, index) => `${index + 1}. ${item}`).join('\n')}

八、英文 Listing 素材
${listing}

九、英文 TikTok 素材
${adScript}`
}

// ---------------------------------------------------------------------------
// 利润沙盘（What-if）
// 所有公式和现有成本模型保持同一套口径：
// 价格无关成本 = 采购 + 运费 + 广告 + 配送 + 仓储
// 价格相关成本 = 售价 ×（佣金率 + 退货率）
// ---------------------------------------------------------------------------

export const DEFAULT_TARGET_MARGIN = 0.3

export const SENSITIVITY_PRICE_FACTORS = [0.9, 0.95, 1, 1.05, 1.1] as const

export const SENSITIVITY_AD_FACTORS = [0.5, 0.75, 1, 1.25, 1.5] as const

export const SCENARIO_AD_FACTORS = [
  {
    id: 'conservative',
    label: '保守',
    adFactor: 1.5,
    description: '冷启动竞价加剧，广告费上升 50%。',
  },
  {
    id: 'base',
    label: '基准',
    adFactor: 1,
    description: '按当前广告费假设测算。',
  },
  {
    id: 'optimistic',
    label: '乐观',
    adFactor: 0.7,
    description: '素材跑量后广告费下降 30%。',
  },
] as const

export type ScenarioId = (typeof SCENARIO_AD_FACTORS)[number]['id']

export type SandboxSnapshot = {
  platform: Platform
  salePriceUsd: number
  adCostUsd: number
  totalCostUsd: number
  profitUsd: number
  margin: number
  status: string
  band: MarginBand
}

export type BreakEvenAnalysis = {
  platform: Platform
  breakEvenPriceUsd: number
  targetMargin: number
  targetPriceUsd: number | null
  breakEvenAcos: number
  currentAcos: number
  acosHeadroom: number
}

export type SensitivityCell = {
  priceFactor: number
  adFactor: number
  priceUsd: number
  adCostUsd: number
  margin: number
  profitUsd: number
  band: MarginBand
  isBase: boolean
}

export type ScenarioResult = {
  id: ScenarioId
  label: string
  description: string
  adFactor: number
  adCostUsd: number
  profitUsd: number
  margin: number
  status: string
  band: MarginBand
}

export type ProfitSandbox = {
  primaryPlatform: Platform
  base: SandboxSnapshot
  breakEven: BreakEvenAnalysis
  scenarios: ScenarioResult[]
  sensitivity: SensitivityCell[][]
  priceFactors: readonly number[]
  adFactors: readonly number[]
}

/**
 * 单平台、任意售价和广告费下的成本利润。
 * 沙盘的所有入口都走这里，保证和报告正文口径一致。
 */
export function computePlatformNumbers(
  form: FormState,
  platform: Platform,
  priceUsd: number,
  adCostUsd: number,
) {
  const fees = PLATFORM_FEES[platform]
  const exchangeRate = parseMoney(form.exchangeRate) || 7.12
  const sourceCostUsd = parseMoney(form.sourceCostCny) / exchangeRate
  const shippingUsd = parseMoney(form.shippingUsd)
  const safeAdCostUsd = Math.max(0, adCostUsd)
  const commissionUsd = priceUsd * fees.commissionRate
  const returnsUsd = priceUsd * fees.returnsRate

  const totalCostUsd =
    sourceCostUsd +
    shippingUsd +
    safeAdCostUsd +
    commissionUsd +
    fees.fulfilmentUsd +
    fees.storageFeeUsd +
    returnsUsd
  const profitUsd = priceUsd - totalCostUsd
  const margin = priceUsd > 0 ? (profitUsd / priceUsd) * 100 : 0

  return {
    fees,
    sourceCostUsd,
    shippingUsd,
    adCostUsd: safeAdCostUsd,
    commissionUsd,
    returnsUsd,
    totalCostUsd,
    profitUsd,
    margin,
  }
}

/**
 * 主平台沿用报告口径：同时选中多个平台时，取基准假设下毛利率最低的那个。
 */
export function getPrimaryPlatform(form: FormState, platforms: Platform[]): Platform {
  const activePlatforms = platforms.length > 0 ? platforms : (['Amazon'] as Platform[])
  const basePrice = parseMoney(form.salePriceUsd)
  const baseAd = parseMoney(form.adCostUsd)

  return activePlatforms.reduce((worst, platform) => {
    const current = computePlatformNumbers(form, platform, basePrice, baseAd)
    const worstNumbers = computePlatformNumbers(form, worst, basePrice, baseAd)
    return current.margin < worstNumbers.margin ? platform : worst
  }, activePlatforms[0])
}

export function evaluateSnapshot(
  form: FormState,
  platforms: Platform[],
  overrides: { salePriceUsd?: number; adCostUsd?: number } = {},
): SandboxSnapshot {
  const platform = getPrimaryPlatform(form, platforms)
  const salePriceUsd = overrides.salePriceUsd ?? parseMoney(form.salePriceUsd)
  const adCostUsd = overrides.adCostUsd ?? parseMoney(form.adCostUsd)
  const numbers = computePlatformNumbers(form, platform, salePriceUsd, adCostUsd)

  return {
    platform,
    salePriceUsd,
    adCostUsd: numbers.adCostUsd,
    totalCostUsd: numbers.totalCostUsd,
    profitUsd: numbers.profitUsd,
    margin: numbers.margin,
    status: classifyMargin(numbers.margin),
    band: marginBand(numbers.margin),
  }
}

/**
 * 保本与 ACoS 分析。
 * 保本售价：利润为 0 时的最低售价，佣金和退货随售价变化，需要解方程。
 * 目标售价：达到指定毛利率所需的售价。
 * 盈亏平衡 ACoS：广告费占售价比例的上限，超过就亏损。
 */
export function analyzeBreakEven(
  form: FormState,
  platforms: Platform[],
  targetMargin: number = DEFAULT_TARGET_MARGIN,
): BreakEvenAnalysis {
  const platform = getPrimaryPlatform(form, platforms)
  const fees = PLATFORM_FEES[platform]
  const exchangeRate = parseMoney(form.exchangeRate) || 7.12
  const sourceCostUsd = parseMoney(form.sourceCostCny) / exchangeRate
  const shippingUsd = parseMoney(form.shippingUsd)
  const adCostUsd = parseMoney(form.adCostUsd)
  const salePriceUsd = parseMoney(form.salePriceUsd)

  const variableRate = fees.commissionRate + fees.returnsRate
  const fixedNoAd = sourceCostUsd + shippingUsd + fees.fulfilmentUsd + fees.storageFeeUsd
  const fixedWithAd = fixedNoAd + adCostUsd

  const breakEvenPriceUsd = fixedWithAd / (1 - variableRate)
  const targetDenominator = 1 - variableRate - targetMargin
  const targetPriceUsd = targetDenominator > 0.01 ? fixedWithAd / targetDenominator : null

  const breakEvenAcos =
    salePriceUsd > 0
      ? ((salePriceUsd * (1 - variableRate) - fixedNoAd) / salePriceUsd) * 100
      : 0
  const currentAcos = salePriceUsd > 0 ? (adCostUsd / salePriceUsd) * 100 : 0

  return {
    platform,
    breakEvenPriceUsd,
    targetMargin,
    targetPriceUsd,
    breakEvenAcos,
    currentAcos,
    acosHeadroom: breakEvenAcos - currentAcos,
  }
}

export function buildScenarios(form: FormState, platforms: Platform[]): ScenarioResult[] {
  const baseAd = parseMoney(form.adCostUsd)
  const basePrice = parseMoney(form.salePriceUsd)

  return SCENARIO_AD_FACTORS.map((scenario) => {
    const adCostUsd = baseAd * scenario.adFactor
    const snapshot = evaluateSnapshot(form, platforms, {
      salePriceUsd: basePrice,
      adCostUsd,
    })

    return {
      id: scenario.id,
      label: scenario.label,
      description: scenario.description,
      adFactor: scenario.adFactor,
      adCostUsd,
      profitUsd: snapshot.profitUsd,
      margin: snapshot.margin,
      status: snapshot.status,
      band: snapshot.band,
    }
  })
}

export function buildSensitivityMatrix(
  form: FormState,
  platforms: Platform[],
): SensitivityCell[][] {
  const basePrice = parseMoney(form.salePriceUsd)
  const baseAd = parseMoney(form.adCostUsd)

  return SENSITIVITY_PRICE_FACTORS.map((priceFactor) =>
    SENSITIVITY_AD_FACTORS.map((adFactor) => {
      const priceUsd = basePrice * priceFactor
      const adCostUsd = baseAd * adFactor
      const snapshot = evaluateSnapshot(form, platforms, { salePriceUsd: priceUsd, adCostUsd })

      return {
        priceFactor,
        adFactor,
        priceUsd,
        adCostUsd,
        margin: snapshot.margin,
        profitUsd: snapshot.profitUsd,
        band: snapshot.band,
        isBase: priceFactor === 1 && adFactor === 1,
      }
    }),
  )
}

export function createProfitSandbox(
  form: FormState,
  platforms: Platform[],
  targetMargin: number = DEFAULT_TARGET_MARGIN,
): ProfitSandbox {
  const primaryPlatform = getPrimaryPlatform(form, platforms)

  return {
    primaryPlatform,
    base: evaluateSnapshot(form, platforms),
    breakEven: analyzeBreakEven(form, platforms, targetMargin),
    scenarios: buildScenarios(form, platforms),
    sensitivity: buildSensitivityMatrix(form, platforms),
    priceFactors: SENSITIVITY_PRICE_FACTORS,
    adFactors: SENSITIVITY_AD_FACTORS,
  }
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`
}

/**
 * 沙盘的纯文本版本，供 DOCX 导出使用。
 */
export function buildSandboxText(form: FormState, platforms: Platform[]): string {
  const sandbox = createProfitSandbox(form, platforms)
  const { breakEven } = sandbox

  const scenarioLines = sandbox.scenarios
    .map(
      (scenario) =>
        `- ${scenario.label}（广告费 ×${scenario.adFactor}）：单件利润 ${formatUsd(scenario.profitUsd)}，毛利率 ${formatPercent(scenario.margin)}，判断 ${formatStatus(scenario.status)}`,
    )
    .join('\n')

  const matrixHeader = `售价系数\\广告费系数 | ${sandbox.adFactors
    .map((factor) => `×${factor.toFixed(2)}`)
    .join(' | ')}`

  const matrixRows = sandbox.sensitivity
    .map((row) => {
      const priceFactor = row[0]?.priceFactor ?? 1
      const cells = row.map((cell) => formatPercent(cell.margin)).join(' | ')
      return `×${priceFactor.toFixed(2)} | ${cells}`
    })
    .join('\n')

  return `三、利润沙盘（What-if）
测算平台：${sandbox.primaryPlatform}
保本售价：${formatUsd(breakEven.breakEvenPriceUsd)}（利润为 0 时的最低售价）
目标售价：${breakEven.targetPriceUsd === null ? '当前费率下无法达成该目标毛利率' : `${formatUsd(breakEven.targetPriceUsd)}（毛利率达到 ${(breakEven.targetMargin * 100).toFixed(0)}% 的售价）`}
盈亏平衡 ACoS：${formatPercent(breakEven.breakEvenAcos)}（广告费占售价比例上限）
当前 ACoS：${formatPercent(breakEven.currentAcos)}（安全余量 ${formatPercent(breakEven.acosHeadroom)}）

情景测算
${scenarioLines}

敏感性矩阵（单元格为毛利率 %，行是售价系数，列是广告费系数）
${matrixHeader}
${matrixRows}`
}
