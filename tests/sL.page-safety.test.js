import '../src/searchlights.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const CANVAS = '<canvas class="searchlight" data-sl-color="red"></canvas>'
const one = (opts) => ({
    options: {
        aSrchLtElsOpts: [{ classes: ['one'], color: 'red', ...opts }],
    },
})
const fire = (type, init) =>
    document.body.dispatchEvent(new MouseEvent(type, init))

let aInstances
const create = () => {
    const sl = window.searchLights()
    aInstances.push(sl)
    return sl
}

beforeEach(() => {
    aInstances = []
    vi.useFakeTimers()
    document.body.innerHTML = ''
    document.body.className = ''
})
afterEach(() => {
    aInstances.forEach((sl) => sl._destroy())
    vi.useRealTimers()
})

describe('leaves the page as it was found', () => {
    it('adds no properties to canvases or their contexts', () => {
        document.body.innerHTML = CANVAS
        const canvas = document.querySelector('canvas')
        const ctx = canvas.getContext('2d')
        const before = [Object.keys(canvas), Object.keys(ctx)]
        create()._init()
        expect([Object.keys(canvas), Object.keys(ctx)]).toEqual(before)
    })

    it('_build() returns canvases to their original positions', () => {
        document.body.innerHTML = `<p>a</p>text ${CANVAS}${CANVAS}<p>b</p><div>${CANVAS}</div>`
        const nodes = [...document.body.childNodes]
        const sl = create()._init()
        sl._destroy()
        expect(document.querySelector('canvas')).toBeNull()
        sl._build()
        expect([...document.body.childNodes]).toEqual(nodes)
        expect(document.querySelector('div canvas')).not.toBeNull()
    })

    it('_build() copes when the neighbouring elements have gone', () => {
        document.body.innerHTML = `<p>a</p>${CANVAS}<p>b</p><p>c</p>`
        const [a, canvas, b, c] = document.body.children
        const sl = create()._init()

        sl._destroy()
        a.remove()
        sl._build()
        expect([...document.body.children]).toEqual([canvas, b, c])

        sl._init()._destroy()
        b.remove()
        sl._build()
        expect([...document.body.children]).toEqual([c, canvas])
    })

    it('_build() accepts a selector', () => {
        document.body.innerHTML = `${CANVAS}<div></div>`
        create()._init()._destroy()._build(undefined, 'div')
        expect(document.querySelector('div canvas')).not.toBeNull()
    })

    it('_destroy() removes the body class, unless the page already had it', () => {
        create()._init()._destroy()
        expect(document.body.className).toBe('')

        document.body.className = 'mix-blend-mode'
        create()._init()._destroy()
        expect(document.body.className).toBe('mix-blend-mode')
    })

    it('_destroy() leaves other instances working', () => {
        const a = create()._init({ sTargetClass: '.a' })
        const b = create()._init({ sTargetClass: '.b' })
        a._destroy()
        const styles = document.querySelectorAll('style[srchlts]')
        expect(styles.length).toBe(1)
        expect(styles[0].innerHTML).toContain('.b')
        expect(document.body.className).toBe('mix-blend-mode')
        b._destroy()
        expect(document.querySelector('style[srchlts]')).toBeNull()
        expect(document.body.className).toBe('')
    })

    it('lets the pointer through to the page', () => {
        create()._init()
        expect(
            getComputedStyle(document.querySelector('.red')).pointerEvents
        ).toBe('none')
    })
})

describe('options', () => {
    it('can replace one method and keep the rest', () => {
        const fnDraw = vi.fn()
        const sl = create()._init({ m: { fnDraw } })
        expect(fnDraw).toHaveBeenCalledTimes(3)
        expect(sl.m.fnCreateCtx).toBeTypeOf('function')
    })

    it('applies top-level options to the default searchLights', () => {
        create()._init({ options: { dia: 200 } })
        const { slDia, slTiming } = document.querySelector('.red').dataset
        expect([slDia, slTiming]).toEqual(['200', '400'])
    })

    it('draws the defaults again when re-initialised with an empty object', () => {
        const sl = create()._init(one())
        expect(document.querySelectorAll('.searchlight').length).toBe(1)
        sl._init({})
        expect(document.querySelectorAll('.srchLts-def').length).toBe(3)
    })

    it('keeps searchLights from the HTML, and their places, when re-initialised', () => {
        document.body.innerHTML = `<p>a</p>${CANVAS}<p>b</p>${CANVAS}`
        const nodes = [...document.body.children]
        const sl = create()._init()
        sl._init()
        expect([...document.body.children]).toEqual(nodes)
        sl._destroy()
        sl._init({})
        expect([...document.body.children]).toEqual(nodes)
        expect(document.querySelector('.srchLts-def')).toBeNull()
    })

    it('does not bring back searchLights that the page has removed', () => {
        document.body.innerHTML = `${CANVAS}<p>a</p>${CANVAS}`
        const [first, , last] = document.body.children
        const sl = create()._init()
        first.remove()
        sl._init()
        expect([...document.querySelectorAll('canvas')]).toEqual([last])
    })

    it('falls back to the default size when data attributes are not numbers', () => {
        document.body.innerHTML =
            '<canvas class="searchlight" data-sl-dia="big" data-sl-blur="-2"></canvas>'
        create()._init()
        expect(document.querySelector('canvas').width).toBe(112)
    })

    it('accepts elements that are not canvases', () => {
        document.body.innerHTML = '<div class="searchlight"></div>'
        create()._init()
        expect(document.querySelector('.searchlight').style.opacity).toBe('0.8')
    })
})

describe('showing and hiding', () => {
    const setup = (opts) => {
        create()._init({ ...one({ timing: 400 }), ...opts })
        return document.querySelector('.one')
    }

    it('appears while the pointer keeps moving', () => {
        const el = setup()
        fire('pointerenter')
        fire('pointerleave')
        for (let i = 0; i < 10; i++) {
            fire('pointermove')
            vi.advanceTimersByTime(50)
        }
        expect(el.hidden).toBe(false)
        expect(el.style.opacity).toBe('0.8')
    })

    it('stays hidden if the pointer leaves before it has appeared', () => {
        const el = setup()
        fire('pointerenter')
        vi.advanceTimersByTime(300)
        fire('pointerleave')
        vi.advanceTimersByTime(150)
        expect(el.style.opacity).toBe('0')
        vi.advanceTimersByTime(300)
        expect(el.hidden).toBe(true)
    })

    it('stays visible if the pointer comes straight back', () => {
        const el = setup()
        fire('pointerenter')
        vi.advanceTimersByTime(500)
        fire('pointerleave')
        vi.advanceTimersByTime(100)
        fire('pointerenter')
        vi.advanceTimersByTime(1000)
        expect(el.hidden).toBe(false)
        expect(el.style.opacity).toBe('0.8')
    })

    it('leaves opacity to the style sheet when bUseInlineStyles is false', () => {
        const el = setup({ bUseInlineStyles: false })
        fire('pointerenter')
        vi.advanceTimersByTime(500)
        expect(el.style.opacity).toBe('')
    })

    it('_destroy() cancels timers that are still running', () => {
        setup()
        fire('pointerenter')
        expect(vi.getTimerCount()).toBe(1)
        aInstances[0]._destroy()
        expect(vi.getTimerCount()).toBe(0)
    })

    it('is positioned relative to a positioned parent', () => {
        document.body.innerHTML =
            '<div id="box" style="position: relative"></div>'
        const box = document.querySelector('#box')
        box.getBoundingClientRect = () => ({ left: 100, top: 50 })
        create()._init({ ...one(), sParentEl: '#box' })
        box.dispatchEvent(
            new MouseEvent('pointermove', { clientX: 130, clientY: 70 })
        )
        expect(document.querySelector('.one').style.translate).toBe('30px 20px')
    })

    it('is already at the pointer when it first appears', () => {
        const el = setup()
        let sTranslate
        const removeAttribute = el.removeAttribute.bind(el)
        el.removeAttribute = (name) => {
            sTranslate ??= el.style.translate
            removeAttribute(name)
        }
        fire('pointerenter', { clientX: 30, clientY: 20 })
        expect(el.hidden).toBe(false)
        expect(sTranslate).toBe('30px 20px')
    })
})

describe('drawing', () => {
    // Shadows can be a level or two out, depending on how they are rounded
    const near = (value) => expect.closeTo(value, -1)
    const pixel = (canvas, x) => [
        ...canvas.getContext('2d').getImageData(x, canvas.height / 2, 1, 1)
            .data,
    ]
    const draw = (opts) => {
        create()._init(one({ dia: 100, blur: 10, ...opts }))
        return document.querySelector('.one')
    }

    it('has soft edges without needing ctx.filter', () => {
        const canvas = draw()
        const alphas = [2, 6, 10, 14, 18].map((x) => pixel(canvas, x)[3])
        expect(alphas).toEqual([...alphas].sort((a, b) => a - b))
        expect(new Set(alphas).size).toBe(5)
        expect(pixel(canvas, 60)).toEqual([near(255), 0, 0, near(255)])
    })

    it('fades out completely before the edge of the canvas', () => {
        for (const blur of [1, 10, 30]) {
            document.querySelector('.one')?.remove()
            const canvas = draw({ blur })
            expect(pixel(canvas, 0)[3]).toBeLessThan(3)
            expect(pixel(canvas, canvas.width - 1)[3]).toBeLessThan(3)
        }
    })

    it('has hard edges when blur is 0', () => {
        const canvas = draw({ blur: 0 })
        expect(pixel(canvas, 2)).toEqual([255, 0, 0, 255])
    })

    it('keeps the transparency of a color', () => {
        expect(pixel(draw({ color: 'rgba(255,0,0,0.5)' }), 60)[3]).toEqual(
            near(128)
        )
    })

    it('is black when there is no color', () => {
        expect(pixel(draw({ color: undefined }), 60)).toEqual([
            0,
            0,
            0,
            near(255),
        ])
    })
})
