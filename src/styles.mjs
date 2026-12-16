import { _fnGetDefaults } from './defaults.mjs'
import { _fnIsDOM } from './dom.mjs'
/** @import { SearchLights } from './types.mjs' */

/**
 * Every initialised searchLights object on the page. They share one class on <body>,
 * so it can only be removed along with the last of them.
 *
 * @type {Set<SearchLights>}
 */
const _oLiveInstances = new Set()
// False if the page already had the class before we arrived
let _bAddedBlendClass = false

/**
 * Checks if the browser reports supporting mix-blend-mode.
 * Adds the class "mix-blend-mode" to body if the browser supports it.
 *
 * https://caniuse.com/css-mixblendmode
 *
 * @param {SearchLights} sL searchLights object
 * @returns {boolean} Whether it does
 */
export const _fnSupportsBlend = function (sL) {
    const bSupported =
        typeof window.getComputedStyle(document.body).mixBlendMode !==
        'undefined'
    if (bSupported) {
        if (!_oLiveInstances.size) {
            _bAddedBlendClass =
                !document.body.classList.contains('mix-blend-mode')
        }
        _oLiveInstances.add(sL)
        document.body.classList.add('mix-blend-mode')
    }
    return bSupported
}

/**
 * Remove the class from body, if nobody else needs it.
 *
 * @param {SearchLights} sL searchLights object
 */
export const _fnReleaseBlend = function (sL) {
    _oLiveInstances.delete(sL)
    if (!_oLiveInstances.size && _bAddedBlendClass) {
        document.body.classList.remove('mix-blend-mode')
    }
}

/**
 * Builds the base styles for searchLights and prepends them to the head.
 * Use of pointer-events none lets clicks, text selection and pointerleave
 * reach the page underneath, as the searchLights always sit below the pointer.
 *
 * @param {string} sTargetClass The class shared by the searchLights
 * @returns {Element} the style element
 */
export const _fnSetBaseStyles = function (sTargetClass) {
    const nStyle = document.createElement('style')
    nStyle.innerHTML = `
.mix-blend-mode ${sTargetClass} {
    position: absolute;
    pointer-events: none;
    will-change: translate, opacity;
}`
    nStyle.setAttribute('srchlts', '')
    document.head.insertAdjacentElement('afterbegin', nStyle)
    return nStyle
}

/**
 * Set an element's opacity mode
 *
 * @param {HTMLElement} n The element
 * @param {number|string} fOpacity From 0 to 1
 */
export const _fnSetOpacity = function (n, fOpacity) {
    const opacity = Number(fOpacity)
    if (!_fnIsDOM(n) || Number.isNaN(opacity)) return
    n.style.opacity = `${opacity}`
}

/**
 * Set an element's blend mode
 *
 * @param {HTMLElement} n The element
 * @param {string} sBlend CSS mix-blend-mode
 */
export const _fnSetBlending = function (n, sBlend) {
    if (!_fnIsDOM(n) || typeof sBlend !== 'string') return
    n.style.mixBlendMode = sBlend
}

/**
 * Set an element's easing (transitionTimingFunction)
 *
 * @param {HTMLElement} n The element
 * @param {string} sEasing Any CSS easing function
 * @param {string} [sFallback] used if the browser doesn't know sEasing
 */
export const _fnSetEasing = function (
    n,
    sEasing,
    sFallback = _fnGetDefaults().easing
) {
    if (!_fnIsDOM(n) || typeof sEasing !== 'string') return
    // Browsers ignore any easing they don't know, which leaves the fallback
    n.style.transitionTimingFunction = sFallback
    if (sEasing.trim()) n.style.transitionTimingFunction = sEasing
}

/**
 * Set an element's transition duration in milliseconds
 *
 * @param {HTMLElement} n The element
 * @param {number|string} iTiming Milliseconds
 */
export const _fnSetTiming = function (n, iTiming) {
    const timing = Number(iTiming)
    if (!_fnIsDOM(n) || Number.isNaN(timing)) return
    n.style.transitionDuration = timing + 'ms'
}

/**
 * Set an element's z-index
 *
 * @param {HTMLElement} n The element
 * @param {number|string} iZindex CSS z-index
 */
export const _fnSetZindex = function (n, iZindex) {
    const zindex = Number(iZindex)
    if (!_fnIsDOM(n) || Number.isNaN(zindex)) return
    n.style.zIndex = `${zindex}`
}
