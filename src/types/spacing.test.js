import { clearAstCache, updateVariableInStyleTags } from '../index'
import { prepareSpacingValueFor } from './spacing'

const spacing = (state, sides) => ({
  state,
  values: sides.map((value) => ({ value, unit: 'px' })),
  custom: '',
})

test.each(['', 0, 30])(
  'cleared spacing is skipped with emptyValue %p',
  (emptyValue) => {
    for (const state of [1, 2]) {
      for (const sides of [Array(4).fill(''), ['', 'auto', '', 'auto']]) {
        expect(
          prepareSpacingValueFor(spacing(state, sides), { emptyValue })
        ).toBe('CT_CSS_SKIP_RULE')
      }
    }
  }
)

test('an unset legacy value is skipped and explicit zero respects the descriptor default', () => {
  const zero = spacing(1, Array(4).fill(0))
  expect(prepareSpacingValueFor({}, { emptyValue: '' })).toBe(
    'CT_CSS_SKIP_RULE'
  )
  expect(prepareSpacingValueFor(zero, { emptyValue: '' })).toBe('0px')
  expect(prepareSpacingValueFor(zero, {})).toBe('CT_CSS_SKIP_RULE')
})

test('partially filled unlinked spacing retains zero on its empty sides', () => {
  const partial = spacing(2, [12, '', 0, 'auto'])
  expect(prepareSpacingValueFor(partial, { emptyValue: 30 })).toBe(
    '12px 0px 0px 0px'
  )
})

test('custom spacing is independent of its unused side values', () => {
  const custom = { ...spacing(3, Array(4).fill('')), custom: '1em 2em' }
  expect(prepareSpacingValueFor(custom, { emptyValue: '' })).toBe('1em 2em')
})

test('responsive spacing applies explicit mobile zero and removes it when cleared', () => {
  let css = ''
  const update = (mobile) =>
    updateVariableInStyleTags({
      cacheId: 'responsive-spacing-test',
      initialStyleTagsDescriptor: [
        {
          readStyles: () => css,
          persistStyles: (value) => {
            css = value
          },
        },
      ],
      variableDescriptor: {
        selector: '.cover',
        variable: 'padding',
        variableType: 'property',
        type: 'spacing',
        responsive: true,
        emptyValue: '',
      },
      value: {
        desktop: spacing(1, Array(4).fill(40)),
        tablet: spacing(1, Array(4).fill(28)),
        mobile,
      },
    })

  update(spacing(1, Array(4).fill(0)))
  expect(css).toContain('@media (max-width: 689.98px){.cover{padding:0px;}}')
  update(spacing(2, Array(4).fill('')))
  expect(css).not.toContain('padding:0px')
  expect(css).toContain('.cover{padding:40px;}')
  expect(css).toContain('@media (max-width: 999.98px){.cover{padding:28px;}}')
  clearAstCache()
})
