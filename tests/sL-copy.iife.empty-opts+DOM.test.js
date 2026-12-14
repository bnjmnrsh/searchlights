import '../src/searchlights.js'
import { describe, expect, it, vi } from 'vitest'

describe('test if _build(), _destroy(), and bug fixes work', () => {
    document.body.innerHTML = `<div></div>`
    const sl = window.searchLights()._init()

    it('test if searchLight elements are created on the dom', () => {
        const nodes = document.querySelectorAll('.searchlight')
        // Default number of searchlights
        expect(nodes.length).toBe(3)
        expect(nodes[0].style.opacity).toBe('0.8')
        expect(nodes[0].style.zIndex).toBe('0')
        expect(nodes[0].style.transitionDuration).toMatch(/^\d+ms$/)
    })

    it('test if searchLights()._destroy() nukes them out of the DOM', () => {
        sl._destroy() // nuke them all
        const nodes = document.querySelectorAll('.searchlight')
        expect(nodes.length).toBe(0)
        expect(document.querySelector('style[srchlts]')).toBeNull()
    })

    it('test if searchLights()._build() appends elements to a target node', () => {
        const els = `<canvas class="searchlight dom-api" data-color="red" data-blend="normal" data-dia="20" data-blur="3" data-timing="900" data-food="tacos" data-z="1" hidden></canvas>
        <canvas class="searchlight dom-api" data-color="rgb(0,0,255)" data-blend="exclusion" data-dia="70" data-blur="3" data-easing="ease-out" data-timing="500" data-opacity="1" hidden></canvas>
        <canvas class="searchlight dom-api" data-color="green" data-blend="exclusion" data-dia="70" data-blur="3" data-easing="ease-out" data-timing="90" data-opacity="1" hidden></canvas>`

        const htmlTemp = document.createElement('div')
        htmlTemp.innerHTML = els
        const canvases = htmlTemp.querySelectorAll('canvas')
        sl._build(canvases, document.body)
        const nodes = document.querySelectorAll('.searchlight')
        expect(nodes.length).toBe(3)
        document.body.innerHTML = `<div></div>`
    })

    it('respects top-level options passed to _init() without an options sub-object', () => {
        const slNoStyles = window
            .searchLights()
            ._init({ bUseInlineStyles: false })
        expect(document.querySelector('style[srchlts]')).toBeNull()
        slNoStyles._destroy()
    })

    it('strips falsy values in fnStringifyClassArray and fires pointerenter callback', () => {
        const enterCb = vi.fn()
        const slInstance = window
            .searchLights()
            ._init({ fnPtrEnterCallbk: enterCb })
        expect(
            slInstance.m.fnStringifyClassArray(
                ['foo', '', null, undefined, '.bar', 'foo'],
                '.searchlight'
            )
        ).toBe('foo bar searchlight')

        document.body.dispatchEvent(new Event('pointerenter'))
        expect(enterCb).toHaveBeenCalledTimes(1)
        slInstance._destroy()
    })

    it('preserves numeric 0 values as data attributes', () => {
        const slZero = window.searchLights()._init({
            options: {
                aSrchLtElsOpts: [
                    {
                        classes: ['zero-test'],
                        color: 'red',
                        blur: 0,
                        timing: 0,
                        opacity: 0,
                        zindex: 0,
                    },
                ],
            },
        })
        const canvas = document.querySelector('.zero-test')
        expect(canvas.dataset.blur).toBe('0')
        expect(canvas.dataset.timing).toBe('0')
        expect(canvas.dataset.opacity).toBe('0')
        expect(canvas.dataset.zindex).toBe('0')
        slZero._destroy()
    })
})
