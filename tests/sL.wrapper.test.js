import '../src/searchlights.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// An element around the canvases can hold options and settings for all of them
const wrap = (
    sAttributes,
    sCanvases = '<canvas class="searchlight"></canvas>'
) => `<div data-sl ${sAttributes}>${sCanvases}</div>`

let aInstances
const create = () => {
    const sl = window.searchLights()
    aInstances.push(sl)
    return sl
}
const fire = (type, sSelector = 'body') =>
    document.querySelector(sSelector).dispatchEvent(new MouseEvent(type))
const getAll = (sSelector = '.searchlight') => [
    ...document.querySelectorAll(sSelector),
]
const start = (sHTML, oOptions) => {
    document.body.innerHTML = sHTML
    return create()._init(oOptions)
}
// Is it still there after the pointer has been and gone?
const staysAfterLeaving = (el) => {
    fire('pointerenter')
    vi.advanceTimersByTime(1000)
    fire('pointerleave')
    vi.advanceTimersByTime(1000)
    return !el.hidden
}

beforeEach(() => {
    aInstances = []
    vi.useFakeTimers()
})
afterEach(() => {
    aInstances.forEach((sl) => sl._destroy())
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe('options on a wrapper', () => {
    const TWO =
        '<canvas class="searchlight"></canvas><canvas class="searchlight" data-sl-dia="50"></canvas>'

    it('are shared, unless a searchLight has its own', () => {
        start(wrap('data-sl-dia="200" data-sl-blur="0"', TWO))
        expect(getAll().map(({ width }) => width)).toEqual([200, 50])
    })

    it('are overridden by those passed to _init()', () => {
        start(wrap('data-sl-dia="200" data-sl-blur="0"', TWO), {
            options: { dia: 300 },
        })
        expect(getAll().map(({ width }) => width)).toEqual([300, 50])
    })

    it('apply to the default searchLights, and those from JavaScript', () => {
        const sHTML = wrap('data-sl-dia="200" data-sl-blur="0"', '')
        start(sHTML)
        expect(getAll().map(({ width }) => width)).toEqual([200, 200, 200])
        start(sHTML, {
            options: { aSrchLtElsOpts: [{ color: 'red' }, { dia: 50 }] },
        })
        expect(getAll().map(({ width }) => width)).toEqual([50, 200])
    })

    it('reach fnDraw, including your own, but not settings or other attributes', () => {
        const fnDraw = vi.fn()
        start(
            wrap(
                'data-sl-food="tacos" data-sl-hot-sauce="yes" data-sl-show-hide="true" data-food="no"',
                '<canvas class="searchlight" data-color="blue" data-slow="no"></canvas>'
            ),
            { m: { fnDraw } }
        )
        const [, oSettings] = fnDraw.mock.calls[0]
        expect(oSettings).toMatchObject({ food: 'tacos', hotSauce: 'yes' })
        expect(oSettings.color).toBeUndefined()
        expect(oSettings).not.toHaveProperty('showHide')
        expect(oSettings).not.toHaveProperty('ow')
    })

    it('have the same names as your own options from JavaScript', () => {
        const fnDraw = vi.fn()
        start('', {
            m: { fnDraw },
            options: { aSrchLtElsOpts: [{ hotSauce: 'yes' }] },
        })
        expect(fnDraw.mock.calls[0][1].hotSauce).toBe('yes')
        expect(getAll()[0].getAttribute('data-sl-hot-sauce')).toBe('yes')
    })
})

describe('settings on a wrapper', () => {
    it('data-sl-parent sets where the pointer is followed', () => {
        start(`<main></main>${wrap('data-sl-parent="main"')}`)
        fire('pointerenter')
        expect(getAll()[0].hidden).toBe(true)
        fire('pointerenter', 'main')
        expect(getAll()[0].hidden).toBe(false)
    })

    it('data-sl-target-class sets the class', () => {
        start(
            wrap(
                'data-sl-target-class=".spot"',
                '<canvas class="spot"></canvas><canvas class="other"></canvas>'
            )
        )
        expect(document.querySelector('.spot').style.transform).not.toBe('')
        expect(document.querySelector('.other').style.transform).toBe('')
        expect(document.querySelector('style[srchlts]').innerHTML).toContain(
            '.spot'
        )
    })

    it('data-sl-show-hide="false" lets them stay', () => {
        start(wrap('data-sl-show-hide="false"'))
        expect(staysAfterLeaving(getAll()[0])).toBe(true)
        start(wrap('data-sl-show-hide="true"'))
        expect(staysAfterLeaving(getAll()[0])).toBe(false)
        start(wrap('data-sl-show-hide'))
        expect(staysAfterLeaving(getAll()[0])).toBe(false)
    })

    it('data-sl-inline-styles="false" leaves styling to the page', () => {
        start(wrap('data-sl-inline-styles="false"'))
        expect(document.querySelector('style[srchlts]')).toBeNull()
        expect(getAll()[0].style.opacity).toBe('')
    })

    it('data-sl-respect-reduced-motion="false" starts regardless', () => {
        vi.stubGlobal('matchMedia', () => ({
            matches: true,
            addEventListener: () => {},
            removeEventListener: () => {},
        }))
        expect(start(wrap('')).settings).toBeUndefined()
        const sl = start(wrap('data-sl-respect-reduced-motion="false"'))
        expect(sl.settings).toBeDefined()
    })

    it('says so if the parent is not on the page, and leaves it alone', () => {
        const fnWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const sl = start(wrap('data-sl-parent="main" data-sl-leave="center"'))
        expect(fnWarn.mock.calls[0][0]).toContain("'main'")
        expect(getAll()[0].style.transform).toBe('')

        // It can start once it is there
        document.body.append(document.createElement('main'))
        sl._init()
        expect(fnWarn).toHaveBeenCalledTimes(1)
        expect(getAll()[0].style.transform).not.toBe('')
        fnWarn.mockRestore()
    })

    it('ignores empty selectors', () => {
        const sl = start(wrap('data-sl-parent="" data-sl-target-class=" "'))
        expect([sl.sParentEl, sl.sTargetClass]).toEqual([
            'body',
            '.searchlight',
        ])
    })

    it('are overridden by _init(), then and later', () => {
        const sl = start(wrap('data-sl-show-hide="false"'), {
            bEnableShowHide: true,
        })
        expect(staysAfterLeaving(getAll()[0])).toBe(false)
        sl._init()
        expect(staysAfterLeaving(getAll()[0])).toBe(false)
    })

    it('are read again by each _init()', () => {
        const sl = start(wrap('data-sl-show-hide="false" data-sl-dia="50"'))
        const nWrapper = document.querySelector('[data-sl]')
        nWrapper.removeAttribute('data-sl-show-hide')
        nWrapper.setAttribute('data-sl-dia', 60)
        sl._init()
        expect(sl.bEnableShowHide).toBe(true)
        expect(getAll()).toHaveLength(1)
        expect(getAll()[0].width).toBe(78)
    })
})

describe('several wrappers', () => {
    it('each belong to the searchLights with their class', () => {
        document.body.innerHTML =
            wrap(
                'data-sl-target-class=".a" data-sl-dia="50" data-sl-blur="0"',
                '<canvas class="a"></canvas>'
            ) +
            // Recognized by what is in it
            wrap(
                'data-sl-dia="60" data-sl-blur="0"',
                '<canvas class="b"></canvas>'
            )
        create()._init({ sTargetClass: '.b' })
        create()._init({ sTargetClass: '.a' })
        create()._init({
            sTargetClass: '.c',
            options: { aSrchLtElsOpts: [{ blur: 0 }] },
        })
        const getWidth = (s) => document.querySelector(s).width
        expect(['.a', '.b', '.c'].map(getWidth)).toEqual([50, 60, 100])
    })
})
