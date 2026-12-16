import '../src/searchlights.js'
import { describe, expect, it } from 'vitest'

describe('_init() without options', () => {
    document.body.innerHTML = `<div></div>`

    it('should populate sL.settings with _Defaults values', () => {
        const sl = window.searchLights()._init()
        const shared = {
            blur: 3,
            dia: 100,
            blend: 'screen',
            opacity: 0.8,
            easing: 'ease-out',
            zindex: 0,
            drift: 2500,
            driftEasing: 'ease-in-out',
        }
        expect(sl.settings).toEqual({
            ...shared,
            timing: 90,
            aSrchLtElsOpts: [
                {
                    ...shared,
                    classes: ['red', 'srchLts-def'],
                    color: 'rgb(255,0,0)',
                    timing: 400,
                },
                {
                    ...shared,
                    classes: ['green', 'srchLts-def'],
                    color: 'rgb(0,255,0)',
                    timing: 425,
                },
                {
                    ...shared,
                    classes: ['blue', 'srchLts-def'],
                    color: 'rgb(0,0,255)',
                    timing: 475,
                },
            ],
        })
    })
})
