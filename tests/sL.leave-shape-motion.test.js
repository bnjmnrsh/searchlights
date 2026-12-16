import '../src/searchlights.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const one = (opts) => ({
    options: {
        aSrchLtElsOpts: [
            { classes: ['one'], color: 'red', timing: 400, ...opts },
        ],
    },
})
const fire = (type, init = {}, target = document.body) => {
    const { pointerType, ...rest } = init
    const e = new MouseEvent(type, rest)
    target.dispatchEvent(Object.assign(e, { pointerType }))
}
const getOne = () => document.querySelector('.one')
const rect = (left, top, right, bottom) => () => ({ left, top, right, bottom })

// jsdom can't work out CSS positions, so stand in for the browser with percentages
const PERCENT = /^(-?[\d.]+)% (-?[\d.]+)%$/
const supports = (_, s) => s === 'center' || PERCENT.test(s)
const getComputedStyle = window.getComputedStyle
const getStyle = (el) => {
    const oBox = el.parentElement?.style
    if (oBox?.visibility === 'hidden') {
        return {
            left: `${(parseFloat(el.style.left) / 100) * parseFloat(oBox.width)}px`,
            top: `${(parseFloat(el.style.top) / 100) * parseFloat(oBox.height)}px`,
        }
    }
    const { backgroundPosition: sPosition } = el.style
    if (!sPosition) return getComputedStyle(el)
    const [, x, y] = PERCENT.exec(sPosition) ?? [0, 50, 50]
    return { backgroundPositionX: `${x}%`, backgroundPositionY: `${y}%` }
}

let aInstances
const create = () => {
    const sl = window.searchLights()
    aInstances.push(sl)
    return sl
}

beforeEach(() => {
    aInstances = []
    vi.useFakeTimers()
    vi.stubGlobal('CSS', { supports })
    vi.stubGlobal('getComputedStyle', getStyle)
    document.body.innerHTML = ''
    // The window is 1024 by 768 in jsdom, and the page is taller
    document.body.getBoundingClientRect = rect(0, 0, 1024, 2000)
})
afterEach(() => {
    aInstances.forEach((sl) => sl._destroy())
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe('when the pointer leaves', () => {
    const leaveFrom = (opts, rest) => {
        create()._init({ ...one(opts), ...rest })
        fire('pointerenter', { clientX: 30, clientY: 20 })
        vi.advanceTimersByTime(1000)
        fire('pointerleave')
        const { translate, transitionDuration } = getOne().style
        vi.advanceTimersByTime(5000)
        return { translate, transitionDuration, hidden: getOne().hidden }
    }
    const atPointer = { translate: '30px 20px', transitionDuration: '400ms' }

    it('fades by default', () => {
        expect(leaveFrom()).toEqual({ ...atPointer, hidden: true })
    })

    it('can stay', () => {
        expect(leaveFrom({ leave: 'stay' })).toEqual({
            ...atPointer,
            hidden: false,
        })
    })

    it('stays by default when bEnableShowHide is false', () => {
        const opts = { bEnableShowHide: false }
        expect(leaveFrom({}, opts).hidden).toBe(false)
        expect(leaveFrom({ leave: 'fade' }, opts).hidden).toBe(true)
    })

    it('can drift to the center of what can be seen', () => {
        expect(leaveFrom({ leave: 'center' })).toEqual({
            translate: '512px 384px',
            transitionDuration: '2500ms',
            hidden: false,
        })
    })

    it('can drift to a position, at its own pace', () => {
        expect(leaveFrom({ leave: '25% 75%', drift: 900 })).toEqual({
            translate: '256px 576px',
            transitionDuration: '900ms',
            hidden: false,
        })
    })

    it('fades when the setting makes no sense', () => {
        for (const leave of ['banana', '25% 10% 5%', '', 5]) {
            expect(leaveFrom({ leave }).hidden).toBe(true)
            aInstances.pop()._destroy()
        }
    })

    it('can be set for all of them, or with data attributes', () => {
        document.body.innerHTML =
            '<canvas class="searchlight a"></canvas><canvas class="searchlight b" data-sl-leave="50% 0%"></canvas>'
        create()._init({ options: { leave: '0% 0%' } })
        const translate = (s) => document.querySelector(s).style.translate
        expect([translate('.a'), translate('.b')]).toEqual([
            '0px 0px',
            '512px 0px',
        ])
    })

    it('starts in position, before the pointer arrives', () => {
        create()._init(one({ leave: 'center' }))
        expect(getOne().hidden).toBe(false)
        expect(getOne().style.translate).toBe('512px 384px')
    })

    it('follows at its own speed again when the pointer returns', () => {
        leaveFrom({ leave: 'center', easing: 'linear' })
        expect(getOne().style.transitionTimingFunction).toBe('ease-in-out')
        fire('pointermove', { clientX: 5, clientY: 6 })
        const { translate, transitionDuration, transitionTimingFunction } =
            getOne().style
        expect([
            translate,
            transitionDuration,
            transitionTimingFunction,
        ]).toEqual(['5px 6px', '400ms', 'linear'])
    })

    it.each([
        ['cubic-bezier(0.34, 1.56, 0.64, 1)'],
        ['linear(0, 0.25 18%, 1 36%, 0.75 55%, 1)'],
        ['steps(5)'],
        ['banana', 'ease-out'],
        ['', 'ease-out'],
    ])('uses the easing "%s"', (easing, sExpected = easing) => {
        create()._init(one({ easing }))
        const { style } = getOne()
        expect(style.transitionTimingFunction).toBe(sExpected)
        aInstances.pop()._destroy()

        // and again, after drifting
        leaveFrom({ easing, leave: 'center' })
        expect(getOne().style.transitionTimingFunction).toBe('ease-in-out')
        fire('pointermove', { clientX: 5, clientY: 6 })
        expect(getOne().style.transitionTimingFunction).toBe(sExpected)
    })

    it.each([
        ['cubic-bezier(0.34, 1.56, 0.64, 1)'],
        ['linear(0, 0.25 18%, 1 36%, 0.75 55%, 1)'],
        ['banana', 'ease-in-out'],
        ['', 'ease-in-out'],
    ])(
        'drifts with the easing "%s"',
        (driftEasing, sExpected = driftEasing) => {
            const getEasing = () => getOne().style.transitionTimingFunction
            leaveFrom({ leave: 'center', easing: 'linear', driftEasing })
            expect(getEasing()).toBe(sExpected)
            fire('pointermove', { clientX: 5, clientY: 6 })
            expect(getEasing()).toBe('linear')
        }
    )

    it('can have a drift easing in the HTML', () => {
        document.body.innerHTML =
            '<div data-sl data-sl-leave="center" data-sl-drift-easing="linear"><canvas class="searchlight a"></canvas><canvas class="searchlight b" data-sl-drift-easing="steps(5)"></canvas></div>'
        create()._init()
        const easing = (s) =>
            document.querySelector(s).style.transitionTimingFunction
        expect([easing('.a'), easing('.b')]).toEqual(['linear', 'steps(5)'])
    })

    it('leaves timing to the style sheet when bUseInlineStyles is false', () => {
        leaveFrom({ leave: 'center' }, { bUseInlineStyles: false })
        fire('pointermove')
        expect(getOne().style.transitionDuration).toBe('')
        expect(getOne().style.transitionTimingFunction).toBe('')
    })

    it('keeps to the part of the parent inside a scrolling element', () => {
        document.body.innerHTML =
            '<div style="overflow: auto"><div id="page"></div></div>'
        const page = document.querySelector('#page')
        page.getBoundingClientRect = rect(0, -500, 600, 3000)
        page.parentElement.getBoundingClientRect = rect(0, 0, 600, 400)
        create()._init({ ...one({ leave: 'center' }), sParentEl: '#page' })
        expect(getOne().style.translate).toBe('300px 200px')
    })

    it('keeps its position when the window changes, unless it is following', () => {
        create()._init(one({ leave: 'center' }))
        vi.stubGlobal('innerWidth', 400)
        window.dispatchEvent(new Event('resize'))
        expect(getOne().style.translate).toBe('200px 384px')

        fire('pointermove', { clientX: 5, clientY: 6 })
        window.dispatchEvent(new Event('resize'))
        expect(getOne().style.translate).toBe('5px 6px')
    })

    it('keeps its position when the parent changes size', () => {
        let fnResize
        const disconnect = vi.fn()
        vi.stubGlobal(
            'ResizeObserver',
            class {
                constructor(fn) {
                    fnResize = fn
                }
                observe() {}
                disconnect = disconnect
            }
        )
        const sl = create()._init(one({ leave: 'center' }))
        const { style } = getOne()
        const resize = (iHeight) => {
            document.body.getBoundingClientRect = rect(0, 0, 1024, iHeight)
            fnResize()
            return [style.translate, style.transitionDuration]
        }
        const readyState = vi.spyOn(document, 'readyState', 'get')
        readyState.mockReturnValue('interactive')
        expect(resize(400)).toEqual(['512px 200px', '0ms'])
        readyState.mockRestore()
        expect(resize(600)).toEqual(['512px 300px', '2500ms'])

        fire('pointermove', { clientX: 5, clientY: 6 })
        expect(resize(400)[0]).toBe('5px 6px')
        sl._destroy()
        expect(disconnect).toHaveBeenCalled()
    })

    it('stops listening to the window after _destroy()', () => {
        const sl = create()._init(one({ leave: 'center' }))
        const el = getOne()
        sl._destroy()
        vi.stubGlobal('innerWidth', 400)
        window.dispatchEvent(new Event('resize'))
        expect(el.style.translate).toBe('512px 384px')
    })
})

describe('touch', () => {
    const touch = { clientX: 30, clientY: 20, pointerType: 'touch' }
    const tap = () => {
        fire('pointerenter', touch)
        vi.advanceTimersByTime(80)
        fire('pointerleave', touch)
    }

    it('gives a tap time to be seen', () => {
        create()._init(one())
        tap()
        vi.advanceTimersByTime(1300)
        expect(getOne().hidden).toBe(false)
        expect(getOne().style.opacity).toBe('0.8')
        vi.advanceTimersByTime(600)
        expect(getOne().hidden).toBe(true)
    })

    it('goes to a tap before drifting back', () => {
        create()._init(one({ leave: 'center' }))
        tap()
        vi.advanceTimersByTime(1300)
        expect(getOne().style.translate).toBe('30px 20px')
        vi.advanceTimersByTime(200)
        expect(getOne().style.translate).toBe('512px 384px')
    })

    it('starts waiting again with each tap', () => {
        create()._init(one())
        tap()
        vi.advanceTimersByTime(1300)
        tap()
        vi.advanceTimersByTime(1300)
        expect(getOne().hidden).toBe(false)
    })

    it('_destroy() stops the wait', () => {
        const sl = create()._init(one())
        tap()
        sl._destroy()
        expect(vi.getTimerCount()).toBe(0)
    })
})

describe('shapes', () => {
    const draw = (oBox, oSettings) => {
        window.SVGElement.prototype.getBBox = () => oBox
        vi.stubGlobal(
            'Path2D',
            class {
                constructor(sPath) {
                    this.sPath = sPath
                }
            }
        )
        const ctx = { canvas: { width: 218 } }
        const aNames = 'save restore translate scale fill arc beginPath'
        for (const s of [...aNames.split(' '), 'closePath']) ctx[s] = vi.fn()
        create().m.fnDraw(ctx, { dia: 200, blur: 3, ...oSettings })
        delete window.SVGElement.prototype.getBBox
        return ctx
    }

    it('draws SVG path data, with its longest side as the diameter', () => {
        const shape = 'M10 10h50v20h-50z'
        const ctx = draw({ x: 10, y: 10, width: 50, height: 20 }, { shape })
        expect(ctx.fill).toHaveBeenCalledWith({ sPath: shape })
        expect(ctx.scale).toHaveBeenCalledWith(4, 4)
        // Centered, two canvas widths to the left
        expect(ctx.translate.mock.calls).toEqual([
            [109 - 436, 109],
            [-35, -20],
        ])
        expect(ctx.arc).not.toHaveBeenCalled()
        expect(document.querySelector('svg')).toBe(null)
    })

    it('draws a circle when there is no shape, or it is not path data', () => {
        const oEmpty = { x: 0, y: 0, width: 0, height: 0 }
        for (const shape of [undefined, '', 'star']) {
            const ctx = draw(oEmpty, { shape })
            expect(ctx.arc).toHaveBeenCalledWith(-327, 109, 100, 0, 2 * Math.PI)
            expect(ctx.scale).not.toHaveBeenCalled()
        }
    })
})

describe('reduced motion', () => {
    const CANVAS = '<canvas class="searchlight one"></canvas>'
    let oQuery
    const prefer = (matches) => {
        oQuery.matches = matches
        oQuery.dispatchEvent(new Event('change'))
    }
    beforeEach(() => {
        oQuery = Object.assign(new EventTarget(), { matches: true })
        vi.stubGlobal('matchMedia', () => oQuery)
    })

    it('does not start, and leaves the page alone', () => {
        document.body.className = ''
        document.body.innerHTML = CANVAS
        const before = document.documentElement.outerHTML
        create()._init()
        fire('pointermove')
        expect(document.documentElement.outerHTML).toBe(before)
    })

    it('can be turned on regardless, and off again', () => {
        const sl = create()._init(one())
        expect(getOne()).toBe(null)
        sl._init({ ...one(), bRespectReducedMotion: false })
        expect(getOne()).not.toBe(null)
        prefer(true)
        expect(getOne()).not.toBe(null)
        sl._init({ ...one(), bRespectReducedMotion: true })
        expect(getOne()).toBe(null)
    })

    it('stops and starts with the preference', () => {
        oQuery.matches = false
        document.body.innerHTML = CANVAS
        create()._init({ options: { dia: 70 } })
        for (let i = 0; i < 2; i++) {
            prefer(true)
            expect(getOne()).toBe(null)
            prefer(false)
            expect(getOne().width).toBe(88)
        }
        expect(document.querySelectorAll('.one').length).toBe(1)
    })

    it('does not start again after _destroy()', () => {
        create()._init(one())._destroy()
        prefer(false)
        expect(getOne()).toBe(null)
    })
})
