'use client'

const indexKey = 'refundrule.case-index'
const backupKey = (id: string) => 'refundrule.recovery.' + id
export const caseIdPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i

export function recentCases(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(indexKey) || '[]')
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string' && caseIdPattern.test(id)) : []
  } catch { return [] }
}

export function rememberCase(id: string, recoveryKey?: string) {
  if (!caseIdPattern.test(id)) return
  try {
    localStorage.setItem(indexKey, JSON.stringify([id, ...recentCases().filter(item => item !== id)].slice(0, 30)))
    if (recoveryKey) sessionStorage.setItem(backupKey(id), recoveryKey)
  } catch { /* The session cookie still grants access when browser storage is disabled. */ }
}

export function recoveryCode(id: string) {
  try {
    const key = sessionStorage.getItem(backupKey(id))
    return key ? id + '.' + key : ''
  } catch { return '' }
}
