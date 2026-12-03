import { describe, expect, it } from 'vitest'
import {
  buildReportText,
  createAdScript,
  createChineseReport,
  createEnglishCompetitorBrief,
  createListing,
  demoPresets,
  getToneLabel,
  resolveTone,
  TONE_PRESETS,
  type FormState,
} from '../src/report'

const [blender, petBrush, travelCubes] = demoPresets

/** 榨汁杯文案里才会出现的词，用来检测串味 */
const BLENDER_ONLY = ['portable blender', 'USB-C', 'BPA-Free', 'smoothie', '12 oz']

function withForm(form: FormState, patch: Partial<FormState>): FormState {
  return { ...form, ...patch }
}

/** 按标签取下一行的值，避免依赖固定行号 */
function valueAfter(text: string, label: string): string {
  const lines = text.split('\n')
  const index = lines.indexOf(label)
  return index >= 0 ? lines[index + 1] : ''
}

function listingTitle(form: FormState): string {
  return valueAfter(createListing(form), 'Title')
}

function adVideoAngle(form: FormState): string {
  return valueAfter(createAdScript(form), 'Video angle')
}

describe('createListing 按类目独立', () => {
  it('三个样例的标题各不相同', () => {
    const titles = demoPresets.map((preset) => listingTitle(preset.form))
    expect(new Set(titles).size).toBe(3)
  })

  it('宠物刷的 Listing 不出现榨汁杯文案', () => {
    const listing = createListing(petBrush.form).toLowerCase()
    for (const word of BLENDER_ONLY) {
      expect(listing, `宠物刷文案里不该出现 "${word}"`).not.toContain(word.toLowerCase())
    }
  })

  it('旅行包的 Listing 不出现榨汁杯文案', () => {
    const listing = createListing(travelCubes.form).toLowerCase()
    for (const word of BLENDER_ONLY) {
      expect(listing, `旅行包文案里不该出现 "${word}"`).not.toContain(word.toLowerCase())
    }
  })

  it('榨汁杯的 Listing 仍然包含自己的关键词', () => {
    const listing = createListing(blender.form)
    expect(listing).toContain('portable blender')
    expect(listing).toContain('BPA-Free')
  })

  it('标题以商品名开头', () => {
    for (const preset of demoPresets) {
      const title = listingTitle(preset.form)
      expect(title.startsWith(preset.form.productName), preset.name).toBe(true)
    }
  })

  it('标题不重复商品名', () => {
    for (const preset of demoPresets) {
      const title = listingTitle(preset.form)
      const name = preset.form.productName.toLowerCase()
      const occurrences = title.toLowerCase().split(name).length - 1
      expect(occurrences, `${preset.name} 标题重复了商品名`).toBe(1)
    }
  })

  it('包含五个卖点', () => {
    for (const preset of demoPresets) {
      const listing = createListing(preset.form)
      const bulletSection = listing.split('Bullet points\n')[1].split('\n\n')[0]
      expect(bulletSection.split('\n'), preset.name).toHaveLength(5)
    }
  })

  it('包含搜索关键词和长描述', () => {
    const listing = createListing(blender.form)
    expect(listing).toContain('Long description')
    expect(listing).toContain('Search keywords')
  })

  it('标注了实际生效的语气', () => {
    const listing = createListing(blender.form)
    expect(listing).toContain('Tone: Direct response')
  })
})

describe('createAdScript 按类目独立', () => {
  it('三个样例的视频角度各不相同', () => {
    const angles = demoPresets.map((preset) => adVideoAngle(preset.form))
    expect(new Set(angles).size).toBe(3)
  })

  it('宠物刷的广告脚本不出现 smoothie', () => {
    expect(createAdScript(petBrush.form).toLowerCase()).not.toContain('smoothie')
  })

  it('旅行包的广告脚本不出现 smoothie', () => {
    expect(createAdScript(travelCubes.form).toLowerCase()).not.toContain('smoothie')
  })

  it('包含四段分镜', () => {
    for (const preset of demoPresets) {
      const script = createAdScript(preset.form)
      const sceneCount = (script.match(/^\d+-\d+s:/gm) || []).length
      expect(sceneCount, preset.name).toBe(4)
    }
  })

  it('包含 CTA 和 caption 变体', () => {
    const script = createAdScript(blender.form)
    expect(script).toContain('Primary CTA')
    expect(script).toContain('Caption variants')
  })
})

describe('createEnglishCompetitorBrief 按类目独立', () => {
  it('三个样例的痛点各不相同', () => {
    const painSections = demoPresets.map((preset) => {
      const brief = createEnglishCompetitorBrief(preset.form)
      return brief.split('Observed buyer pain points\n')[1]
    })
    expect(new Set(painSections).size).toBe(3)
  })

  it('宠物刷的痛点不是榨汁杯的', () => {
    const brief = createEnglishCompetitorBrief(petBrush.form).toLowerCase()
    expect(brief).not.toContain('frozen fruit')
    expect(brief).not.toContain('battery life')
  })

  it('竞品来源去重', () => {
    const form = withForm(blender.form, {
      competitorUrls: 'https://www.amazon.com/dp/a\nhttps://www.amazon.com/dp/b\nhttps://www.amazon.com/dp/c',
    })
    const brief = createEnglishCompetitorBrief(form)
    const sources = brief.split('Sources\n')[1].split('\n')[0]
    expect(sources).toBe('amazon.com')
  })

  it('无竞品链接时给出占位文案', () => {
    const brief = createEnglishCompetitorBrief(withForm(blender.form, { competitorUrls: '' }))
    expect(brief).toContain('manual competitor set')
  })
})

describe('未建模类目兜底', () => {
  const unknown: FormState = withForm(blender.form, {
    productName: 'LED desk lamp',
    category: 'Lighting',
    sellingPoints: 'touch dimming, USB charging port, adjustable arm',
  })

  it('不崩溃', () => {
    expect(() => createListing(unknown)).not.toThrow()
    expect(() => createAdScript(unknown)).not.toThrow()
    expect(() => createEnglishCompetitorBrief(unknown)).not.toThrow()
  })

  it('标题以商品名开头', () => {
    expect(listingTitle(unknown).startsWith('LED desk lamp')).toBe(true)
  })

  it('卖点只复述用户输入，不编造', () => {
    const listing = createListing(unknown).toLowerCase()
    expect(listing).toContain('touch dimming')
    expect(listing).toContain('usb charging port')
    for (const word of BLENDER_ONLY) {
      expect(listing).not.toContain(word.toLowerCase())
    }
  })

  it('明确提示需要人工复核', () => {
    const brief = createEnglishCompetitorBrief(unknown)
    expect(brief).toContain('not configured for this category yet')
  })

  it('没有卖点时也不崩溃，并给出提示', () => {
    const empty = withForm(unknown, { sellingPoints: '' })
    expect(() => createListing(empty)).not.toThrow()
    expect(createListing(empty)).toContain('selling points')
  })
})

describe('文案语气', () => {
  it('四档语气都能解析', () => {
    for (const preset of TONE_PRESETS) {
      expect(resolveTone(preset.label)).toBe(preset.id)
    }
  })

  it('中文语气词也能识别', () => {
    expect(resolveTone('痛点')).toBe('problem')
    expect(resolveTone('高端')).toBe('premium')
  })

  it('无法识别时回退到 direct', () => {
    expect(resolveTone('乱填的')).toBe('direct')
    expect(resolveTone('')).toBe('direct')
  })

  it('不同语气产生不同 CTA', () => {
    const ctas = new Set(
      TONE_PRESETS.map((preset) => {
        const script = createAdScript(withForm(blender.form, { tone: preset.label }))
        return script.split('Primary CTA\n')[1].split('\n')[0]
      }),
    )
    expect(ctas.size).toBe(TONE_PRESETS.length)
  })

  it('语气影响第一句 voiceover', () => {
    const direct = createAdScript(withForm(blender.form, { tone: 'Direct response' }))
    const playful = createAdScript(withForm(blender.form, { tone: 'Playful casual' }))
    expect(direct).not.toBe(playful)
  })

  it('getToneLabel 返回可读标签', () => {
    expect(getToneLabel('Direct response')).toBe('Direct response')
    expect(getToneLabel('乱填')).toBe('Direct response')
  })
})

describe('createChineseReport', () => {
  it('平台字段反映实际选择', () => {
    expect(createChineseReport(blender.form, ['Amazon']).platforms).toBe('Amazon')
    expect(createChineseReport(blender.form, ['Amazon', 'TikTok Shop']).platforms).toBe(
      'Amazon / TikTok Shop',
    )
  })

  it('单平台时费率说明只提该平台', () => {
    const report = createChineseReport(blender.form, ['Amazon'])
    expect(report.feeNote).toContain('Amazon')
    expect(report.feeNote).not.toContain('TikTok Shop')
  })

  it('多平台时说明取较低毛利率的平台', () => {
    const report = createChineseReport(blender.form, ['Amazon', 'TikTok Shop'])
    expect(report.feeNote).toContain('最低')
    expect(report.worstPlatform).toBe('Amazon')
  })

  it('平台对比包含每一行', () => {
    const report = createChineseReport(blender.form, ['Amazon', 'TikTok Shop'])
    expect(report.platformBreakdown).toHaveLength(2)
  })

  it('结论与成本测算一致', () => {
    const report = createChineseReport(blender.form, ['Amazon'])
    expect(report.decision).toBe('继续观察')
  })

  it('风险提示包含数据未接入的说明', () => {
    const report = createChineseReport(blender.form, ['Amazon'])
    expect(report.risks.some((risk) => risk.includes('尚未接入'))).toBe(true)
  })
})

describe('buildReportText', () => {
  const text = buildReportText(
    blender.form,
    ['Amazon'],
    createListing(blender.form),
    createAdScript(blender.form),
  )

  it('包含八个章节', () => {
    for (const heading of ['一、', '二、', '三、', '四、', '五、', '六、', '七、', '八、']) {
      expect(text, `缺少 ${heading}`).toContain(heading)
    }
  })

  it('包含成本明细的七项', () => {
    for (const label of ['采购成本', '运费', '广告费', '平台佣金', '仓储费', '退货损耗']) {
      expect(text).toContain(label)
    }
  })

  it('包含语气与平台信息', () => {
    expect(text).toContain('文案语气')
    expect(text).toContain('平台：Amazon')
  })

  it('包含英文素材', () => {
    expect(text).toContain('Amazon Listing Draft')
    expect(text).toContain('TikTok Shop Ad Script')
  })

  it('标注费率是估算', () => {
    expect(text).toContain('估算')
  })

  it('标注竞品数据未接入', () => {
    expect(text).toContain('尚未接入')
  })
})
