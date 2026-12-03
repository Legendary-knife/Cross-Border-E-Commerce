import { describe, expect, it } from 'vitest'
import {
  demoPresets,
  hasBlockingIssue,
  validateForm,
  type FormState,
} from '../src/report'

const blender = demoPresets[0].form

function withForm(patch: Partial<FormState>): FormState {
  return { ...blender, ...patch }
}

function messagesFor(patch: Partial<FormState>) {
  return validateForm(withForm(patch)).map((issue) => issue.message)
}

describe('validateForm 正常输入', () => {
  it('三个演示样例都没有任何问题', () => {
    for (const preset of demoPresets) {
      expect(validateForm(preset.form), `${preset.name} 不应有问题`).toEqual([])
    }
  })

  it('正常输入不阻塞', () => {
    expect(hasBlockingIssue(validateForm(blender))).toBe(false)
  })
})

describe('validateForm 阻塞级：空值', () => {
  const requiredFields: Array<[keyof FormState, string]> = [
    ['salePriceUsd', '售价'],
    ['sourceCostCny', '采购成本'],
    ['shippingUsd', '运费'],
    ['adCostUsd', '广告费'],
    ['exchangeRate', '汇率'],
  ]

  for (const [field, label] of requiredFields) {
    it(`${label}留空时阻塞`, () => {
      const issues = validateForm(withForm({ [field]: '' } as Partial<FormState>))
      expect(hasBlockingIssue(issues)).toBe(true)
      expect(issues.some((issue) => issue.message.includes(label))).toBe(true)
    })

    it(`${label}只有空格时阻塞`, () => {
      const issues = validateForm(withForm({ [field]: '   ' } as Partial<FormState>))
      expect(hasBlockingIssue(issues)).toBe(true)
    })
  }
})

describe('validateForm 阻塞级：非法数字', () => {
  it('非数字阻塞', () => {
    const issues = validateForm(withForm({ sourceCostCny: 'abc' }))
    expect(hasBlockingIssue(issues)).toBe(true)
    expect(issues[0].message).toContain('不是有效数字')
  })

  it('负数阻塞', () => {
    const issues = validateForm(withForm({ sourceCostCny: '-68' }))
    expect(hasBlockingIssue(issues)).toBe(true)
    expect(issues[0].message).toContain('不能为负数')
  })

  it('售价为负数阻塞', () => {
    expect(hasBlockingIssue(validateForm(withForm({ salePriceUsd: '-34' })))).toBe(true)
  })

  it('汇率为 0 阻塞', () => {
    const issues = validateForm(withForm({ exchangeRate: '0' }))
    expect(hasBlockingIssue(issues)).toBe(true)
    expect(issues[0].message).toContain('不能为 0')
  })

  it('售价为 0 阻塞', () => {
    expect(hasBlockingIssue(validateForm(withForm({ salePriceUsd: '0' })))).toBe(true)
  })

  it('运费为 0 不阻塞（允许包邮）', () => {
    const issues = validateForm(withForm({ shippingUsd: '0' }))
    expect(hasBlockingIssue(issues)).toBe(false)
  })

  it('广告费为 0 不阻塞（允许自然流量）', () => {
    const issues = validateForm(withForm({ adCostUsd: '0' }))
    expect(hasBlockingIssue(issues)).toBe(false)
  })
})

describe('validateForm 警告级', () => {
  it('汇率偏低只警告不阻塞', () => {
    const issues = validateForm(withForm({ exchangeRate: '3' }))
    expect(hasBlockingIssue(issues)).toBe(false)
    expect(issues.some((issue) => issue.level === 'warn')).toBe(true)
    expect(messagesFor({ exchangeRate: '3' })[0]).toContain('偏离常见区间')
  })

  it('汇率偏高只警告不阻塞', () => {
    const issues = validateForm(withForm({ exchangeRate: '100' }))
    expect(hasBlockingIssue(issues)).toBe(false)
    expect(issues.some((issue) => issue.level === 'warn')).toBe(true)
  })

  it('汇率在 5-10 之间不警告', () => {
    for (const rate of ['5', '7.12', '10']) {
      expect(validateForm(withForm({ exchangeRate: rate })), `汇率 ${rate}`).toEqual([])
    }
  })

  it('售价低于采购成本时警告', () => {
    const issues = validateForm(withForm({ salePriceUsd: '1', sourceCostCny: '68' }))
    expect(hasBlockingIssue(issues)).toBe(false)
    expect(issues.some((issue) => issue.message.includes('必然亏损'))).toBe(true)
  })

  it('售价高于采购成本不警告', () => {
    const issues = validateForm(withForm({ salePriceUsd: '34', sourceCostCny: '68' }))
    expect(issues).toEqual([])
  })
})

describe('validateForm 组合场景', () => {
  it('多个错误同时报告', () => {
    const issues = validateForm(
      withForm({ salePriceUsd: '', sourceCostCny: '-1', exchangeRate: 'abc' }),
    )
    expect(issues.length).toBeGreaterThanOrEqual(3)
    expect(hasBlockingIssue(issues)).toBe(true)
  })

  it('每个字段最多报一条，避免刷屏', () => {
    const issues = validateForm(withForm({ exchangeRate: '-5' }))
    const exchangeIssues = issues.filter((issue) => issue.field === 'exchangeRate')
    expect(exchangeIssues).toHaveLength(1)
  })

  it('错误信息带上字段名，用户知道改哪', () => {
    const issues = validateForm(withForm({ adCostUsd: 'xyz' }))
    expect(issues[0].message).toContain('广告费')
  })
})
