export const LIMITS = {
  title: 50,
  location: 50,
  description: 300,
  contact: 50,
  storageCustom: 50,
}

export function validateItem(form, storagePreset, storageCustom) {
  const errs = {}
  if (!form.title.trim()) errs.title = '물품명을 입력해주세요'
  else if (form.title.length > LIMITS.title)
    errs.title = `물품명은 ${LIMITS.title}자 이내로 입력해주세요`
  if (!form.location.trim())
    errs.location = `${form.type === 'lost' ? '분실' : '습득'} 위치를 입력해주세요`
  else if (form.location.length > LIMITS.location)
    errs.location = `위치는 ${LIMITS.location}자 이내로 입력해주세요`
  if (!form.date) errs.date = '날짜를 선택해주세요'
  if (form.description.length > LIMITS.description)
    errs.description = `상세 설명은 ${LIMITS.description}자 이내로 입력해주세요`
  if (form.contact.length > LIMITS.contact)
    errs.contact = `연락처는 ${LIMITS.contact}자 이내로 입력해주세요`
  if (form.type === 'found') {
    if (!storagePreset) errs.storageLocation = '현재 보관 위치를 선택해주세요'
    else if (storagePreset === '기타' && !storageCustom.trim())
      errs.storageLocation = '보관 위치를 입력해주세요'
    else if (storagePreset === '기타' && storageCustom.length > LIMITS.storageCustom)
      errs.storageLocation = `보관 위치는 ${LIMITS.storageCustom}자 이내로 입력해주세요`
  }
  return errs
}
