import { parsePackageList } from '@/lib/python-sandbox'

describe('parsePackageList', () => {
  it('splits on commas and whitespace', () => {
    expect(parsePackageList('numpy, pandas  requests')).toEqual(['numpy', 'pandas', 'requests'])
  })

  it('drops anything that is not a plain package name', () => {
    // Quotes, brackets and semicolons never survive, so a name cannot break out of the install call.
    expect(parsePackageList("numpy'); import js; js.alert(1) #")).toEqual(['import'])
    expect(parsePackageList("x') or __import__('os")).toEqual(['or'])
    expect(parsePackageList('')).toEqual([])
  })
})
