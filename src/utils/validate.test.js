import { describe, it, expect } from 'vitest'
import { validateItem } from './validate'

const base = {
  type: 'lost',
  title: '검정 우산',
  category: '기타',
  location: '3층 복도',
  date: '2024-01-15',
  description: '',
  contact: '',
}

describe('validateItem', () => {
  it('유효한 분실물은 에러 없음', () => {
    expect(validateItem(base, '', '')).toEqual({})
  })

  it('물품명 없으면 title 에러', () => {
    expect(validateItem({ ...base, title: '' }, '', '').title).toBeTruthy()
  })

  it('물품명 공백만 있으면 title 에러', () => {
    expect(validateItem({ ...base, title: '   ' }, '', '').title).toBeTruthy()
  })

  it('위치 없으면 location 에러', () => {
    expect(validateItem({ ...base, location: '' }, '', '').location).toBeTruthy()
  })

  it('날짜 없으면 date 에러', () => {
    expect(validateItem({ ...base, date: '' }, '', '').date).toBeTruthy()
  })

  it('습득물은 보관위치 필수', () => {
    expect(validateItem({ ...base, type: 'found' }, '', '').storageLocation).toBeTruthy()
  })

  it('기타 선택 시 직접 입력 필수', () => {
    expect(validateItem({ ...base, type: 'found' }, '기타', '').storageLocation).toBeTruthy()
  })

  it('유효한 습득물 + 보관위치 preset은 에러 없음', () => {
    expect(validateItem({ ...base, type: 'found' }, '1학년교무실', '')).toEqual({})
  })

  it('유효한 습득물 + 기타 직접입력은 에러 없음', () => {
    expect(validateItem({ ...base, type: 'found' }, '기타', '행정실')).toEqual({})
  })

  it('여러 필드 동시 에러', () => {
    const errs = validateItem({ ...base, title: '', location: '' }, '', '')
    expect(errs.title).toBeTruthy()
    expect(errs.location).toBeTruthy()
  })
})
