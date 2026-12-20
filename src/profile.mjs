const choices = new Map([
  ['norte', ['garantia']],
  ['sur', ['repuesto', 'garantia']],
  ['este', ['pliego']],
])
export function profile(value) {
  const p = typeof value === 'string' ? { schema: 1, company: value, modules: choices.get(value) } : value
  if (
    !p ||
    Object.keys(p).sort().join() !== 'company,modules,schema' ||
    p.schema !== 1 ||
    !choices.has(p.company) ||
    !Array.isArray(p.modules) ||
    new Set(p.modules).size !== p.modules.length ||
    p.modules.some((x) => !['pliego', 'repuesto', 'garantia'].includes(x))
  )
    throw Error('Perfil inválido')
  return Object.freeze({ company: p.company, enabled: p.modules.includes('garantia') })
}
