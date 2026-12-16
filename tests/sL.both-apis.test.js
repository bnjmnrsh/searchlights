import '../src/searchlights.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Searchlights can be set up with JavaScript or HTML, and should work the same.
// Each of these takes the same lights, with the top one first, and the same settings.
const withJavaScript = (aLights, oSettings = {}) =>
    create()._init({
        ...oSettings,
        options: { ...oSettings.options, aSrchLtElsOpts: aLights },
    })

// Attributes have no capitals, so driftEasing is data-sl-drift-easing
const getAttribute = (name) =>
    `data-sl-${name.replace(/[A-Z]/g, (s) => `-${s.toLowerCase()}`)}`

const addCanvases = (aLights, oSettings, nParent) => {
    const sClass = oSettings.sTargetClass?.slice(1) ?? 'searchlight'
    aLights.forEach(({ classes = [], ...oLight }) => {
        const el = document.createElement('canvas')
        el.className = [sClass, ...classes].join(' ')
        el.hidden = true
        Object.entries(oLight).forEach(([name, value]) =>
            el.setAttribute(getAttribute(name), value)
        )
        // In HTML the last one is on top
        nParent.prepend(el)
    })
}

const withHTML = (aLights, oSettings = {}) => {
    addCanvases(aLights, oSettings, document.body)
    return create()._init(oSettings)
}

// Only functions are left for JavaScript
const withWrapper = (aLights, oSettings = {}) => {
    const nWrapper = document.createElement('div')
    nWrapper.setAttribute('data-sl', '')
    const oFunctions = {}
    const setAll = (o) =>
        Object.entries(o).forEach(([name, value]) => {
            const sName = SETTINGS[name] ?? name
            if (name === 'options') setAll(value)
            else if (name === 'm' || typeof value === 'function')
                oFunctions[name] = value
            else nWrapper.setAttribute(getAttribute(sName), value)
        })
    setAll(oSettings)
    addCanvases(aLights, oSettings, nWrapper)
    document.body.append(nWrapper)
    return create()._init(oFunctions)
}

const SETTINGS = {
    sParentEl: 'parent',
    sTargetClass: 'target-class',
    bEnableShowHide: 'show-hide',
    bUseInlineStyles: 'inline-styles',
    bRespectReducedMotion: 'respect-reduced-motion',
}

let aInstances
const create = () => {
    const sl = window.searchLights()
    aInstances.push(sl)
    return sl
}
const fire = (type, init) =>
    document.body.dispatchEvent(new MouseEvent(type, init))
const getAll = (sSelector = '.searchlight') => [
    ...document.querySelectorAll(sSelector),
]
// The color in the middle of a canvas
const getColor = (el) => {
    const { width, height } = el
    const { data } = el
        .getContext('2d')
        .getImageData(width / 2, height / 2, 1, 1)
    return [...data]
}

beforeEach(() => {
    aInstances = []
    vi.useFakeTimers()
    document.body.innerHTML = '<p>Some text</p>'
})
afterEach(() => {
    aInstances.forEach((sl) => sl._destroy())
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe.each([
    ['JavaScript', withJavaScript],
    ['HTML', withHTML],
    ['HTML, with a wrapper', withWrapper],
])('set up with %s', (_, init) => {
    const RED = { classes: ['red', 'big'], color: 'red', dia: 200, blur: 5 }
    const BLUE = { classes: ['blue'], color: 'blue' }

    it('makes a searchlight for each one, with the first on top', () => {
        init([RED, BLUE])
        const aEls = getAll()
        expect(aEls).toHaveLength(2)
        const [blue, red] = aEls
        expect([...red.classList].sort()).toEqual(['big', 'red', 'searchlight'])
        expect([...blue.classList].sort()).toEqual(['blue', 'searchlight'])
        // They wait for the pointer
        expect(aEls.every((el) => el.hidden)).toBe(true)
    })

    it('draws them in their own size and color', () => {
        init([RED, BLUE])
        const [blue, red] = getAll()
        // There is room for the blur on each side
        expect(red.width).toBe(230)
        expect(getColor(red)).toEqual([255, 0, 0, 255])
        expect(blue.width).toBe(118)
        expect(getColor(blue)).toEqual([0, 0, 255, 255])
    })

    it('uses their own options, then shared ones, then the defaults', () => {
        init([{ ...RED, opacity: 0.4 }], {
            options: { opacity: 0.6, timing: 700 },
        })
        const { opacity, transitionDuration, zIndex } = getAll()[0].style
        expect(opacity).toBe('0.4')
        expect(transitionDuration).toBe('700ms')
        expect(zIndex).toBe('0')
    })

    it('follows the pointer, and fades out when it leaves', () => {
        init([RED, BLUE])
        fire('pointerenter', { clientX: 30, clientY: 20 })
        fire('pointermove', { clientX: 50, clientY: 40 })
        vi.advanceTimersByTime(1000)
        getAll().forEach((el) => {
            expect(el.hidden).toBe(false)
            expect(el.style.translate).toBe('50px 40px')
            expect(el.style.opacity).toBe('0.8')
        })

        fire('pointerleave')
        vi.advanceTimersByTime(1000)
        expect(getAll().every((el) => el.hidden)).toBe(true)
    })

    it('lets each one do something else when the pointer leaves', () => {
        init([{ ...RED, leave: 'stay' }, BLUE])
        fire('pointerenter', { clientX: 30, clientY: 20 })
        vi.advanceTimersByTime(1000)
        fire('pointerleave')
        vi.advanceTimersByTime(1000)
        const [blue, red] = getAll()
        expect(red.hidden).toBe(false)
        expect(blue.hidden).toBe(true)
    })

    it('runs callbacks', () => {
        const fnPtrEnterCallbk = vi.fn()
        const fnPtrMoveCallbk = vi.fn()
        const fnPtrLeaveCallbk = vi.fn()
        const sl = init([RED], {
            fnPtrEnterCallbk,
            fnPtrMoveCallbk,
            fnPtrLeaveCallbk,
        })
        ;[
            ['pointerenter', fnPtrEnterCallbk],
            ['pointermove', fnPtrMoveCallbk],
            ['pointerleave', fnPtrLeaveCallbk],
        ].forEach(([type, fn]) => {
            fire(type)
            expect(fn).toHaveBeenCalledTimes(1)
            const [e, srchLts] = fn.mock.calls[0]
            expect(e.type).toBe(type)
            expect(srchLts).toBe(sl)
        })
    })

    it('can replace a method', () => {
        const fnDraw = vi.fn()
        init([RED, BLUE], { m: { fnDraw } })
        expect(fnDraw.mock.calls.map(([, { color }]) => color)).toEqual([
            'blue',
            'red',
        ])
        // Nothing else draws them
        expect(getColor(getAll()[0])).toEqual([0, 0, 0, 0])
    })

    it('uses the settings passed to _init()', () => {
        init([RED], {
            sTargetClass: '.spot',
            bEnableShowHide: false,
            bUseInlineStyles: false,
        })
        expect(getAll('.searchlight')).toHaveLength(0)
        const [el] = getAll('.spot')
        expect(el.style.mixBlendMode).toBeFalsy()
        expect(el.style.opacity).toBe('')
        expect(document.querySelector('style[srchlts]')).toBeNull()

        fire('pointerenter')
        vi.advanceTimersByTime(1000)
        fire('pointerleave')
        vi.advanceTimersByTime(1000)
        expect(el.hidden).toBe(false)
    })

    it('follows the pointer over another parent', () => {
        document.body.innerHTML = '<main>Some text</main>'
        init([RED], { sParentEl: 'main' })
        fire('pointerenter')
        expect(getAll()[0].hidden).toBe(true)
        document
            .querySelector('main')
            .dispatchEvent(new MouseEvent('pointerenter'))
        expect(getAll()[0].hidden).toBe(false)
    })

    it('shows nothing to visitors who prefer less motion', () => {
        vi.stubGlobal('matchMedia', () => ({
            matches: true,
            addEventListener: () => {},
            removeEventListener: () => {},
        }))
        init([RED])
        fire('pointerenter')
        vi.advanceTimersByTime(1000)
        expect(getAll().every((el) => el.hidden)).toBe(true)
        expect(document.querySelector('style[srchlts]')).toBeNull()

        // unless we are told to
        document.body.innerHTML = ''
        init([RED], { bRespectReducedMotion: false })
        fire('pointerenter')
        vi.advanceTimersByTime(1000)
        expect(getAll()[0].hidden).toBe(false)
    })

    it('can be removed', () => {
        const sl = init([RED, BLUE])
        sl._destroy()
        expect(getAll()).toHaveLength(0)
        expect(document.querySelector('style[srchlts]')).toBeNull()
        expect(document.body.textContent).toBe('Some text')
    })
})

describe('JavaScript and HTML give the same result', () => {
    // Everything that can be seen of a searchlight, once the pointer has arrived
    const look = (init, oLight) => {
        document.body.innerHTML = ''
        let oSettings
        const sl = create()
        const { fnDraw } = sl.m
        sl._destroy()
        init([{ color: 'red', ...oLight }], {
            m: {
                fnDraw: (ctx, o) => {
                    oSettings = o
                    fnDraw(ctx, o)
                },
            },
        })
        const [el] = getAll()
        fire('pointerenter', { clientX: 30, clientY: 20 })
        vi.advanceTimersByTime(5000)
        const oResult = {
            // Attributes are always strings
            settings: Object.fromEntries(
                Object.entries(oSettings).map(([k, v]) => [k, String(v)])
            ),
            image: el.toDataURL(),
            style: el.style.cssText,
            blend: el.style.mixBlendMode,
        }
        aInstances.at(-1)._destroy()
        return oResult
    }

    it.each([
        ['color', 'rgb(0, 128, 0)'],
        ['color', 'not a color'],
        ['dia', 40],
        ['blur', 0],
        ['shape', 'M12 2 22 20H2z'],
        ['blend', 'difference'],
        ['opacity', 0],
        ['opacity', 0.3],
        ['timing', 0],
        ['timing', 900],
        ['easing', 'linear'],
        ['easing', 'cubic-bezier(0.34, 1.56, 0.64, 1)'],
        ['easing', 'steps(5)'],
        ['easing', 'not an easing'],
        ['zindex', -1],
        ['leave', 'stay'],
        ['leave', '25% 75%'],
        ['drift', 0],
        ['driftEasing', 'steps(5)'],
        ['driftEasing', 'not an easing'],
        ['custom', 'tacos'],
    ])('%s: %s', (name, value) => {
        // jsdom doesn't know which CSS positions are valid
        vi.stubGlobal('CSS', { supports: () => true })
        const oLight = { [name]: value }
        const oResult = look(withJavaScript, oLight)
        expect(look(withHTML, oLight)).toEqual(oResult)
        expect(oResult.settings[name]).toBe(String(value))
    })
})
