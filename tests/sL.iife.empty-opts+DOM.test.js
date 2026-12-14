import '../src/searchlights.js'
import { describe, expect, it, vi } from 'vitest'

describe('_init() with options, no aSrchLtElsOpts', () => {
    document.body.innerHTML = `<div>
        <!-- Load searchlights from canvas element -->
        <canvas class="searchlight dom-api" data-color="red" data-blend="normal" data-dia="20" data-blur="3" data-timing="900" data-food="tacos" data-z="1" hidden></canvas>
    </div>`

    it('should pass fnDraw the context of the provided canvas element, with settings taken from its data attributes', () => {
        const comparison = {
            blur: 3,
            dia: 20,
            blend: 'normal',
            opacity: 0.8,
            easing: 'ease-out',
            timing: '900',
            width: undefined,
            height: undefined,
            color: 'red',
            zindex: 0,
            shape: undefined,
            leave: 'fade',
            drift: 2500,
            food: 'tacos',
            z: '1',
        }

        const fnDraw = vi.fn()
        window.searchLights()._init({ m: { fnDraw } })

        expect(fnDraw).toHaveBeenCalledTimes(1)
        const [ctx, oSettings] = fnDraw.mock.calls[0]
        expect(ctx.canvas).toBe(document.querySelector('.dom-api'))
        expect(oSettings).toEqual(comparison)
    })
})
