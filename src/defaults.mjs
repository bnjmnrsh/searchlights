/** @import { KnownLightOptions, LightEntry, SetSettings } from './types.mjs' */

/**
 * Default options for each searchLight.
 * These are new every time, so that no two sets of searchLights share them.
 *
 * @returns {KnownLightOptions & { blur: number, dia: number, easing: string, drift: number, driftEasing: string, aSrchLtElsOpts: LightEntry[] }} The defaults
 */
export const _fnGetDefaults = () => ({
    blur: 3,
    dia: 100,
    blend: 'screen',
    opacity: 0.8,
    easing: 'ease-out',
    timing: 90,
    color: undefined,
    zindex: 0,
    // SVG path data, or undefined for a circle
    shape: undefined,
    // 'fade', 'stay', or a CSS position such as 'center' or 'right 2em bottom 20%'.
    // If undefined, it depends on bEnableShowHide
    leave: undefined,
    // How long it takes to drift back to the leave position
    drift: 2500,
    driftEasing: 'ease-in-out',
    // Anything not set here comes from the top-level options
    aSrchLtElsOpts: [
        {
            classes: ['red', 'srchLts-def'],
            color: 'rgb(255,0,0)',
            timing: 400,
        },
        {
            classes: ['green', 'srchLts-def'],
            color: 'rgb(0,255,0)',
            timing: 425,
        },
        {
            classes: ['blue', 'srchLts-def'],
            color: 'rgb(0,0,255)',
            timing: 475,
        },
    ],
})

/**
 * Default settings for each set of searchLights
 *
 * @type {SetSettings}
 */
export const _DefaultSettings = {
    // Default parent to attach searchLight elements to
    sParentEl: 'body',
    // Default searchLight element class
    sTargetClass: '.searchlight',
    // Prevent most inline styles on searchLight elements
    bUseInlineStyles: true,
    // Enables the hiding of searchLight elements when the pointer exits the parent El.
    // Elements with their own leave setting ignore this.
    bEnableShowHide: true,
    // Don't start if the visitor has asked their device for less motion
    bRespectReducedMotion: true,
}

/**
 * The settings that can be given on a wrapper in the HTML, and their names there.
 * For example, sParentEl is data-sl-parent.
 *
 * @type {Record<string, keyof SetSettings>}
 */
export const _WrapperSettings = {
    parent: 'sParentEl',
    targetClass: 'sTargetClass',
    showHide: 'bEnableShowHide',
    inlineStyles: 'bUseInlineStyles',
    respectReducedMotion: 'bRespectReducedMotion',
}
