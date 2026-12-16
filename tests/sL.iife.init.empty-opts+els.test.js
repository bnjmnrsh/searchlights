import '../src/searchlights.js'
import { describe, expect, it } from 'vitest'

describe('_init() sL.settings with options and aSrchLtElsOpts', () => {
    document.body.innerHTML = `<div></div>`
    it('should populate aSrchLtElsOpts array, and any missing values with _Defaults', () => {
        const opts = {
            options: {
                aSrchLtElsOpts: [
                    {
                        classes: ['test-a', 'blue'],
                        blur: 1,
                        color: 'rgb(33, 27, 27)',
                        dia: 300,
                        opacity: 0.5,
                        blend: 'screen',
                        easing: 'ease-in',
                        timing: 200,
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
        const [first, second, third] = opts.options.aSrchLtElsOpts
        const sl = window.searchLights()._init(opts)
        expect(sl.settings.aSrchLtElsOpts).toEqual([
            { ...first, zindex: 0, drift: 2500, driftEasing: 'ease-in-out' },
            {
                ...second,
                easing: 'ease-out',
                timing: 90,
                zindex: 0,
                drift: 2500,
                driftEasing: 'ease-in-out',
            },
            {
                ...third,
                blur: 3,
                dia: 100,
                blend: 'screen',
                easing: 'ease-out',
                timing: 90,
                zindex: 0,
                drift: 2500,
                driftEasing: 'ease-in-out',
            },
        ])
    })
})
