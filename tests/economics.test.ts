import { describe, expect, it } from 'vitest'
import {
  calculateEconomics,
  comparePlatforms,
  demoPresets,
  formatUsd,
  parseMoney,
  PLATFORM_FEES,
  type FormState,
  type Platform,
} from '../src/report'

const blender = demoPresets[0].form

function withForm(patch: Partial<FormState>): FormState {
  return { ...blender, ...patch }
}

describe('parseMoney', () => {
  it('解析正常数字', () => {
    expect(parseMoney('34')).toBe(34)
    expect(parseMoney('4.8')).toBe(4.8)
    expect(parseMoney('-68')).toBe(-68)
  })

  it('非数字返回 0 而不是 NaN', () => {
    expect(parseMoney('abc')).toBe(0)
    expect(parseMoney('')).toBe(0)
    expect(parseMoney('  ')).toBe(0)
  })
})

describe('calculateEconomics 基本结构', () => {
  it('七项成本都出现在明细里', () => {
    const result = calculateEconomics(blender, ['Amazon'])
    expect(result.breakdown).toHaveLength(7)
    expect(result.breakdown.map((line) => line.label)).toEqual([
      '采购成本',
      '运费',
      '广告费',
      '平台佣金',
      'FBA 配送',
      '仓储费',
      '退货损耗',
    ])
  })

  it('明细合计等于总成本', () => {
    const result = calculateEconomics(blender, ['Amazon'])
    const sum = result.breakdown.reduce((acc, line) => acc + line.usd, 0)
    expect(sum).toBeCloseTo(result.totalCostUsd, 10)
  })

  it('利润等于售价减总成本', () => {
    const result = calculateEconomics(blender, ['Amazon'])
    expect(result.profitUsd).toBeCloseTo(result.salePriceUsd - result.totalCostUsd, 10)
  })

  it('毛利率等于利润除以售价', () => {
    const result = calculateEconomics(blender, ['Amazon'])
    expect(result.margin).toBeCloseTo((result.profitUsd / result.salePriceUsd) * 100, 10)
  })

  it('各项占比合计约等于总成本占售价比例', () => {
    const result = calculateEconomics(blender, ['Amazon'])
    const shareSum = result.breakdown.reduce((acc, line) => acc + line.share, 0)
    const expected = (result.totalCostUsd / result.salePriceUsd) * 100
    expect(shareSum).toBeCloseTo(expected, 10)
  })
})

describe('calculateEconomics 人民币换算', () => {
  it('采购成本按汇率折算成美元', () => {
    const result = calculateEconomics(withForm({ sourceCostCny: '71.2', exchangeRate: '7.12' }), [
      'Amazon',
    ])
    expect(result.sourceCostUsd).toBeCloseTo(10, 10)
  })

  it('汇率变化会影响采购成本和利润', () => {
    const low = calculateEconomics(withForm({ exchangeRate: '6' }), ['Amazon'])
    const high = calculateEconomics(withForm({ exchangeRate: '8' }), ['Amazon'])
    // 汇率越高，人民币成本折成的美元越少，利润越高
    expect(high.sourceCostUsd).toBeLessThan(low.sourceCostUsd)
    expect(high.profitUsd).toBeGreaterThan(low.profitUsd)
  })

  it('汇率为 0 时回退到 7.12，不产生 Infinity', () => {
    const result = calculateEconomics(withForm({ exchangeRate: '0' }), ['Amazon'])
    expect(Number.isFinite(result.sourceCostUsd)).toBe(true)
    expect(result.sourceCostUsd).toBeCloseTo(68 / 7.12, 10)
  })
})

describe('calculateEconomics 平台差异', () => {
  it('Amazon 与 TikTok Shop 的费率不同', () => {
    expect(PLATFORM_FEES.Amazon.commissionRate).not.toBe(PLATFORM_FEES['TikTok Shop'].commissionRate)
    expect(PLATFORM_FEES.Amazon.fulfilmentUsd).not.toBe(PLATFORM_FEES['TikTok Shop'].fulfilmentUsd)
  })

  it('同一商品在两个平台得到不同利润', () => {
    const amazon = calculateEconomics(blender, ['Amazon'])
    const tiktok = calculateEconomics(blender, ['TikTok Shop'])
    expect(amazon.profitUsd).not.toBeCloseTo(tiktok.profitUsd, 2)
  })

  it('榨汁杯在 Amazon 是 WATCH，在 TikTok Shop 是 GO', () => {
    // 这个断言锁住演示时最关键的那句话：换个平台结论就翻转
    expect(calculateEconomics(blender, ['Amazon']).status).toBe('WATCH')
    expect(calculateEconomics(blender, ['TikTok Shop']).status).toBe('GO')
  })

  it('同时选中两个平台时取毛利率较低的那个作为结论', () => {
    const both = calculateEconomics(blender, ['Amazon', 'TikTok Shop'])
    const amazon = calculateEconomics(blender, ['Amazon'])
    const tiktok = calculateEconomics(blender, ['TikTok Shop'])
    const worst = amazon.margin < tiktok.margin ? amazon : tiktok
    expect(both.margin).toBeCloseTo(worst.margin, 10)
    expect(both.profitUsd).toBeCloseTo(worst.profitUsd, 10)
  })

  it('平台顺序不影响结果', () => {
    const a = calculateEconomics(blender, ['Amazon', 'TikTok Shop'])
    const b = calculateEconomics(blender, ['TikTok Shop', 'Amazon'])
    expect(a.margin).toBeCloseTo(b.margin, 10)
  })

  it('空平台数组回退到 Amazon，不崩溃', () => {
    const result = calculateEconomics(blender, [])
    const amazon = calculateEconomics(blender, ['Amazon'])
    expect(result.margin).toBeCloseTo(amazon.margin, 10)
  })

  it('平台标签随平台变化', () => {
    const tiktok = calculateEconomics(blender, ['TikTok Shop'])
    const labels = tiktok.breakdown.map((line) => line.label)
    expect(labels).toContain('履约配送')
    expect(labels).not.toContain('FBA 配送')
  })
})

describe('calculateEconomics 状态分级', () => {
  it('毛利率 35% 以上是 STRONG_GO', () => {
    // 售价高、成本低
    const result = calculateEconomics(
      withForm({ salePriceUsd: '100', sourceCostCny: '10', shippingUsd: '1', adCostUsd: '1' }),
      ['Amazon'],
    )
    expect(result.margin).toBeGreaterThanOrEqual(35)
    expect(result.status).toBe('STRONG_GO')
  })

  it('毛利率 20-35% 是 GO', () => {
    const result = calculateEconomics(
      withForm({ salePriceUsd: '50', sourceCostCny: '130', shippingUsd: '2', adCostUsd: '2' }),
      ['Amazon'],
    )
    expect(result.margin).toBeGreaterThanOrEqual(20)
    expect(result.margin).toBeLessThan(35)
    expect(result.status).toBe('GO')
  })

  it('毛利率 10-20% 是 WATCH', () => {
    const result = calculateEconomics(blender, ['Amazon'])
    expect(result.margin).toBeGreaterThanOrEqual(10)
    expect(result.margin).toBeLessThan(20)
    expect(result.status).toBe('WATCH')
  })

  it('毛利率 10% 以下是 PASS', () => {
    const result = calculateEconomics(
      withForm({ salePriceUsd: '20', sourceCostCny: '200', shippingUsd: '2', adCostUsd: '2' }),
      ['Amazon'],
    )
    expect(result.margin).toBeLessThan(10)
    expect(result.status).toBe('PASS')
  })

  it('亏损时毛利率为负且判定 PASS', () => {
    const result = calculateEconomics(
      withForm({ salePriceUsd: '10', sourceCostCny: '500', shippingUsd: '3', adCostUsd: '3' }),
      ['Amazon'],
    )
    expect(result.profitUsd).toBeLessThan(0)
    expect(result.margin).toBeLessThan(0)
    expect(result.status).toBe('PASS')
  })

  it('售价为 0 时毛利率为 0，不产生 NaN 或 Infinity', () => {
    const result = calculateEconomics(withForm({ salePriceUsd: '0' }), ['Amazon'])
    expect(result.margin).toBe(0)
    expect(Number.isFinite(result.margin)).toBe(true)
    expect(Number.isFinite(result.totalCostUsd)).toBe(true)
  })
})

describe('calculateEconomics 三个演示样例', () => {
  it('三个样例给出三种不同结论', () => {
    const statuses = demoPresets.map(
      (preset) => calculateEconomics(preset.form, preset.platforms).status,
    )
    // 演示的核心价值：结论有差异，才讲得出为什么
    expect(new Set(statuses).size).toBe(3)
  })

  it('每个样例的结论与平台组合一致', () => {
    const expected: Record<string, string> = {
      'portable-blender': 'WATCH',
      'pet-grooming-brush': 'PASS',
      'travel-organizer': 'GO',
    }
    for (const preset of demoPresets) {
      const result = calculateEconomics(preset.form, preset.platforms)
      expect(result.status, `${preset.name} 结论不符`).toBe(expected[preset.id])
    }
  })

  it('三个样例的明细都自洽', () => {
    for (const preset of demoPresets) {
      const result = calculateEconomics(preset.form, preset.platforms)
      const sum = result.breakdown.reduce((acc, line) => acc + line.usd, 0)
      expect(sum, `${preset.name} 明细合计不符`).toBeCloseTo(result.totalCostUsd, 10)
      expect(result.totalCostUsd).toBeGreaterThan(0)
    }
  })
})

describe('comparePlatforms', () => {
  it('返回每个平台的利润与毛利率', () => {
    const rows = comparePlatforms(blender, ['Amazon', 'TikTok Shop'])
    expect(rows).toHaveLength(2)
    expect(rows.map((row) => row.platform)).toEqual(['Amazon', 'TikTok Shop'])
    for (const row of rows) {
      expect(Number.isFinite(row.profitUsd)).toBe(true)
      expect(Number.isFinite(row.margin)).toBe(true)
    }
  })

  it('与 calculateEconomics 的单平台结果一致', () => {
    const rows = comparePlatforms(blender, ['Amazon', 'TikTok Shop'])
    for (const row of rows) {
      const single = calculateEconomics(blender, [row.platform as Platform])
      expect(row.profitUsd).toBeCloseTo(single.profitUsd, 10)
      expect(row.margin).toBeCloseTo(single.margin, 10)
    }
  })

  it('单平台时只返回一行', () => {
    expect(comparePlatforms(blender, ['Amazon'])).toHaveLength(1)
  })
})

describe('formatUsd', () => {
  it('固定两位小数', () => {
    expect(formatUsd(3.9)).toBe('$3.90')
    expect(formatUsd(0)).toBe('$0.00')
  })

  it('保留负号', () => {
    expect(formatUsd(-7.78)).toBe('$-7.78')
  })
})
