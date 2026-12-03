import { describe, expect, it } from 'vitest'
import {
  analyzeBreakEven,
  buildScenarios,
  buildSensitivityMatrix,
  calculateEconomics,
  computePlatformNumbers,
  createProfitSandbox,
  demoPresets,
  evaluateSnapshot,
  formatUsd,
  getPrimaryPlatform,
  parseMoney,
  PLATFORM_FEES,
  SENSITIVITY_AD_FACTORS,
  SENSITIVITY_PRICE_FACTORS,
  type FormState,
  type Platform,
} from '../src/report'

const blender = demoPresets[0].form

function withForm(patch: Partial<FormState>): FormState {
  return { ...blender, ...patch }
}

describe('computePlatformNumbers 与主测算口径一致', () => {
  it('默认售价和广告费时与 calculateEconomics 的 Amazon 结果一致', () => {
    const economics = calculateEconomics(blender, ['Amazon'])
    const numbers = computePlatformNumbers(
      blender,
      'Amazon',
      parseMoney(blender.salePriceUsd),
      parseMoney(blender.adCostUsd),
    )

    expect(numbers.profitUsd).toBeCloseTo(economics.profitUsd, 10)
    expect(numbers.margin).toBeCloseTo(economics.margin, 10)
    expect(numbers.totalCostUsd).toBeCloseTo(economics.totalCostUsd, 10)
  })

  it('广告费不会被算成负数', () => {
    const numbers = computePlatformNumbers(blender, 'Amazon', 34, -10)
    expect(numbers.adCostUsd).toBe(0)
  })
})

describe('getPrimaryPlatform 与报告口径一致', () => {
  it('双平台时选基准假设下毛利率最低的平台', () => {
    const amazon = calculateEconomics(blender, ['Amazon'])
    const tiktok = calculateEconomics(blender, ['TikTok Shop'])
    const expected = amazon.margin < tiktok.margin ? 'Amazon' : 'TikTok Shop'

    expect(getPrimaryPlatform(blender, ['Amazon', 'TikTok Shop'])).toBe(expected)
  })

  it('单平台时直接返回该平台', () => {
    expect(getPrimaryPlatform(blender, ['TikTok Shop'])).toBe('TikTok Shop')
  })

  it('空平台数组回退 Amazon', () => {
    expect(getPrimaryPlatform(blender, [])).toBe('Amazon')
  })
})

describe('evaluateSnapshot 覆盖售价和广告费', () => {
  it('不带覆盖值时等于基准测算', () => {
    const economics = calculateEconomics(blender, ['Amazon'])
    const snapshot = evaluateSnapshot(blender, ['Amazon'])

    expect(snapshot.platform).toBe('Amazon')
    expect(snapshot.margin).toBeCloseTo(economics.margin, 10)
    expect(snapshot.status).toBe(economics.status)
    expect(snapshot.band).toBeTruthy()
  })

  it('提价后毛利率上升', () => {
    const base = evaluateSnapshot(blender, ['Amazon'])
    const raised = evaluateSnapshot(blender, ['Amazon'], {
      salePriceUsd: parseMoney(blender.salePriceUsd) * 1.1,
    })

    expect(raised.margin).toBeGreaterThan(base.margin)
  })

  it('广告费上升后利润下降', () => {
    const base = evaluateSnapshot(blender, ['Amazon'])
    const expensiveAds = evaluateSnapshot(blender, ['Amazon'], {
      adCostUsd: parseMoney(blender.adCostUsd) * 1.5,
    })

    expect(expensiveAds.profitUsd).toBeLessThan(base.profitUsd)
  })

  it('售价为 0 时不产生 NaN 或 Infinity', () => {
    const snapshot = evaluateSnapshot(withForm({ salePriceUsd: '0' }), ['Amazon'])
    expect(Number.isFinite(snapshot.margin)).toBe(true)
    expect(Number.isFinite(snapshot.profitUsd)).toBe(true)
  })
})

describe('analyzeBreakEven 保本与目标售价', () => {
  it('按保本售价重新计算时利润约等于 0', () => {
    const analysis = analyzeBreakEven(blender, ['Amazon'])
    const numbers = computePlatformNumbers(
      blender,
      'Amazon',
      analysis.breakEvenPriceUsd,
      parseMoney(blender.adCostUsd),
    )

    expect(numbers.profitUsd).toBeCloseTo(0, 8)
  })

  it('保本售价高于 0 且是有限数', () => {
    const analysis = analyzeBreakEven(blender, ['Amazon'])
    expect(analysis.breakEvenPriceUsd).toBeGreaterThan(0)
    expect(Number.isFinite(analysis.breakEvenPriceUsd)).toBe(true)
  })

  it('按目标售价计算时毛利率约等于目标毛利率', () => {
    const analysis = analyzeBreakEven(blender, ['Amazon'], 0.3)
    expect(analysis.targetPriceUsd).not.toBeNull()

    const numbers = computePlatformNumbers(
      blender,
      'Amazon',
      analysis.targetPriceUsd as number,
      parseMoney(blender.adCostUsd),
    )

    expect(numbers.margin).toBeCloseTo(30, 8)
  })

  it('目标毛利率超过可行区间时返回 null 而不是 Infinity', () => {
    const analysis = analyzeBreakEven(blender, ['Amazon'], 0.99)
    expect(analysis.targetPriceUsd).toBeNull()
  })

  it('当前 ACoS 等于广告费除以售价', () => {
    const analysis = analyzeBreakEven(blender, ['Amazon'])
    const expected = (parseMoney(blender.adCostUsd) / parseMoney(blender.salePriceUsd)) * 100
    expect(analysis.currentAcos).toBeCloseTo(expected, 8)
  })

  it('盈利商品的盈亏平衡 ACoS 高于当前 ACoS', () => {
    const analysis = analyzeBreakEven(blender, ['Amazon'])
    expect(analysis.breakEvenAcos).toBeGreaterThan(analysis.currentAcos)
    expect(analysis.acosHeadroom).toBeGreaterThan(0)
  })

  it('售价为 0 时 ACoS 相关指标回退为 0', () => {
    const analysis = analyzeBreakEven(withForm({ salePriceUsd: '0' }), ['Amazon'])
    expect(analysis.currentAcos).toBe(0)
    expect(analysis.breakEvenAcos).toBe(0)
  })
})

describe('buildScenarios 三情景', () => {
  it('返回保守、基准、乐观三个情景且广告费系数正确', () => {
    const scenarios = buildScenarios(blender, ['Amazon'])
    expect(scenarios.map((item) => item.id)).toEqual([
      'conservative',
      'base',
      'optimistic',
    ])
    expect(scenarios.map((item) => item.adFactor)).toEqual([1.5, 1, 0.7])
  })

  it('毛利率排序为乐观 > 基准 > 保守', () => {
    const [conservative, base, optimistic] = buildScenarios(blender, ['Amazon'])
    expect(optimistic.margin).toBeGreaterThan(base.margin)
    expect(base.margin).toBeGreaterThan(conservative.margin)
  })

  it('基准情景与主测算结果一致', () => {
    const [, base] = buildScenarios(blender, ['Amazon'])
    const economics = calculateEconomics(blender, ['Amazon'])
    expect(base.margin).toBeCloseTo(economics.margin, 10)
    expect(base.profitUsd).toBeCloseTo(economics.profitUsd, 10)
  })
})

describe('buildSensitivityMatrix 敏感性矩阵', () => {
  it('矩阵是 5 行 5 列', () => {
    const matrix = buildSensitivityMatrix(blender, ['Amazon'])
    expect(matrix).toHaveLength(SENSITIVITY_PRICE_FACTORS.length)
    for (const row of matrix) {
      expect(row).toHaveLength(SENSITIVITY_AD_FACTORS.length)
    }
  })

  it('中心点（售价 ×1、广告费 ×1）等于基准毛利率', () => {
    const matrix = buildSensitivityMatrix(blender, ['Amazon'])
    const baseCell = matrix.flat().find((cell) => cell.isBase)
    expect(baseCell).toBeDefined()

    const economics = calculateEconomics(blender, ['Amazon'])
    expect(baseCell?.margin).toBeCloseTo(economics.margin, 10)
  })

  it('同一广告费列下，售价越高毛利率越高', () => {
    const matrix = buildSensitivityMatrix(blender, ['Amazon'])
    for (let column = 0; column < SENSITIVITY_AD_FACTORS.length; column += 1) {
      for (let row = 1; row < matrix.length; row += 1) {
        expect(matrix[row][column].margin).toBeGreaterThan(matrix[row - 1][column].margin)
      }
    }
  })

  it('同一售价行下，广告费越高毛利率越低', () => {
    const matrix = buildSensitivityMatrix(blender, ['Amazon'])
    for (const row of matrix) {
      for (let column = 1; column < row.length; column += 1) {
        expect(row[column].margin).toBeLessThan(row[column - 1].margin)
      }
    }
  })

  it('每个单元格都带有分档颜色标记', () => {
    const matrix = buildSensitivityMatrix(blender, ['Amazon'])
    for (const cell of matrix.flat()) {
      expect(['strong', 'go', 'watch', 'pass']).toContain(cell.band)
    }
  })
})

describe('createProfitSandbox 聚合结果', () => {
  it('包含保本分析、情景和矩阵，且主平台选择正确', () => {
    const sandbox = createProfitSandbox(blender, ['Amazon', 'TikTok Shop'])
    const expectedPlatform = getPrimaryPlatform(blender, ['Amazon', 'TikTok Shop'])

    expect(sandbox.primaryPlatform).toBe(expectedPlatform)
    expect(sandbox.scenarios).toHaveLength(3)
    expect(sandbox.sensitivity).toHaveLength(5)
    expect(sandbox.breakEven.platform).toBe(expectedPlatform)
  })

  it('基准快照与主测算一致', () => {
    const sandbox = createProfitSandbox(blender, ['Amazon'])
    const economics = calculateEconomics(blender, ['Amazon'])
    expect(sandbox.base.margin).toBeCloseTo(economics.margin, 10)
  })
})

describe('沙盘使用的平台费率常量', () => {
  it('两个平台都配置了佣金、配送、仓储和退货费率', () => {
    for (const platform of ['Amazon', 'TikTok Shop'] as Platform[]) {
      const fees = PLATFORM_FEES[platform]
      expect(fees.commissionRate).toBeGreaterThan(0)
      expect(fees.fulfilmentUsd).toBeGreaterThan(0)
      expect(fees.storageFeeUsd).toBeGreaterThan(0)
      expect(fees.returnsRate).toBeGreaterThan(0)
      expect(formatUsd(fees.fulfilmentUsd)).toContain('$')
    }
  })
})
