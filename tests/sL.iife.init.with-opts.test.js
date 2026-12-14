import '../src/searchlights.js'
import { describe, expect, it } from 'vitest'

describe('_init() with options.', () => {
    document.body.innerHTML = `<div></div>`
    it('should merge the options provided into sL.settings, without changing them', () => {
        const opts = {
            sParentEl: 'body',
            sTargetClass: '.searchlight',
            bUseInlineStyles: true,
            bEnableShowHide: true,
            options: {
                blur: 2,
                dia: 200,
                blend: 'difference',
                opacity: 0.2,
                easing: 'ease',
                timing: 20,
                zindex: 1,
                shape: 'M0 0h10v10z',
                leave: '25% 75%',
                drift: 900,
                aSrchLtElsOpts: [
                    {
                        classes: ['test-a', 'blue'],
                        color: 'rgb(33, 27, 27)',
                        dia: 300,
                        blur: 1,
                        opacity: 0.5,
                        blend: 'screen',
                        easing: 'ease-in',
                        timing: 200,
                        width: '30px',
                        height: '30px',
                    },
                    {
                        classes: ['test-a', ' red'],
                        color: 'rgb(15,30,200)',
                        dia: 250,
                        blur: 2,
                        blend: 'normal',
                        opacity: 1,
                    },
                    {
                        classes: ['test-a', 'green'],
                        color: 'rgb(15,200,30)',
                        opacity: 0.5,
                    },
                ],
            },
        }

        const original = structuredClone(opts)
        const { aSrchLtElsOpts, ...topLevel } = original.options
        const sl = window.searchLights()._init(opts)

        // Top-level options fill in whatever each element leaves out
        expect(sl.settings).toEqual({
            ...topLevel,
            aSrchLtElsOpts: aSrchLtElsOpts.map((el) => ({
                ...topLevel,
                ...el,
            })),
        })
        expect(sl.settings.aSrchLtElsOpts[2].dia).toBe(200)
        // and the object we were given is left as it was
        expect(opts).toEqual(original)
    })
})
