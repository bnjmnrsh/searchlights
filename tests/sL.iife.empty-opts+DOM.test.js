import '../src/searchlights.js'
import { describe, expect, it, vi } from 'vitest'

describe('_init() with options, no aSrchLtElsOpts', () => {
    document.body.innerHTML = `<div>
        <!-- Load searchlights from canvas element -->
        <canvas class="searchlight dom-api" data-sl-color="red" data-sl-blend="normal" data-sl-dia="20" data-sl-blur="3" data-sl-timing="900" data-sl-food="tacos" data-sl-z="1" hidden></canvas>
    </div>`

    it('should pass fnDraw the context of the provided canvas element, with settings taken from its data attributes', () => {
        const comparison = {
            blur: 3,
            dia: 20,
            blend: 'normal',
            opacity: 0.8,
            easing: 'ease-out',
            timing: '900',
            color: 'red',
            zindex: 0,
            shape: undefined,
            leave: 'fade',
            drift: 2500,
            driftEasing: 'ease-in-out',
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
