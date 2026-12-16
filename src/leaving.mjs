import {
    _fnGetOrigins,
    _fnGetVisibleParent,
    _fnIsPosition,
    _fnMeasurePosition,
} from './geometry.mjs'
import { _fnGetDefaults } from './defaults.mjs'
import { _fnSetEasing, _fnSetTiming } from './styles.mjs'
/** @import { ElSettings, LightList, Point, SearchLights } from './types.mjs' */

// eslint-disable-next-line jsdoc/require-returns -- TypeScript works it out
/**
 * Looks after what one set of searchLights does when the pointer leaves.
 *
 * @param {SearchLights} sL searchLights object
 * @param {(el: HTMLElement) => ElSettings} _fnGetElSettings Gets the settings for one element
 */
export const _fnCreateLeaving = function (sL, _fnGetElSettings) {
    // Is the pointer somewhere other than over the parent?
    let _bAway = true
    /**
     * Waiting to act on a finger being lifted
     *
     * @type {ReturnType<typeof setTimeout>|undefined}
     */
    let _iLeaveTimer
    /**
     * Positions we have already measured, until something changes size
     *
     * @type {Map<string, Point>}
     */
    const _mPositions = new Map()

    /**
     * Turn a CSS position into pixels, if we haven't already.
     *
     * @param {string} sPosition The position
     * @param {number} fWidth of the area it is in
     * @param {number} fHeight of the area it is in
     * @returns {Point} its distance from the top left of that area
     */
    const _fnFindPosition = function (sPosition, fWidth, fHeight) {
        const sKey = [sPosition, fWidth, fHeight].join()
        const oKnown = _mPositions.get(sKey)
        if (oKnown) return oKnown

        const oPosition = _fnMeasurePosition(
            sL._data._nSrchLtsParent,
            sPosition,
            fWidth,
            fHeight
        )
        _mPositions.set(sKey, oPosition)
        return oPosition
    }

    /**
     * Does an element return to a position when the pointer leaves?
     *
     * @param {HTMLElement} el The element
     * @returns {boolean} Whether it does
     */
    const _fnHasHome = (el) => _fnIsPosition(_fnGetElSettings(el).leave)

    /**
     * Send elements to the position they return to, if they have one.
     *
     * @param {LightList} nl The elements
     * @param {boolean} [bAtOnce=false] go straight there, rather than drifting
     */
    const _fnSendHome = function (nl, bAtOnce = false) {
        const aEls = [...nl].filter(_fnHasHome)
        if (!aEls.length) return

        // Measure everything before moving anything, to avoid needless reflows
        const mOrigins = _fnGetOrigins(aEls)
        const { left, top, right, bottom } = _fnGetVisibleParent(
            sL._data._nSrchLtsParent
        )

        aEls.forEach(function (el) {
            const { leave, drift, driftEasing } = _fnGetElSettings(el)
            const oHome = _fnFindPosition(leave, right - left, bottom - top)
            const oOrigin = /** @type {Point} */ (
                mOrigins.get(el.parentElement)
            )
            const x = left + oHome.x - oOrigin.x
            const y = top + oHome.y - oOrigin.y
            const sTranslate = `${x}px ${y}px`
            // Already there, or on the way
            if (el.style.translate === sTranslate) return

            _fnSetTiming(el, bAtOnce ? 0 : drift)
            _fnSetEasing(el, driftEasing, _fnGetDefaults().driftEasing)
            el.style.translate = sTranslate
        })
    }

    /**
     * Give elements back their own timing and easing, once the pointer has returned.
     */
    const _fnWake = function () {
        clearTimeout(_iLeaveTimer)
        if (!_bAway) return
        _bAway = false
        sL._data._nlSrchLtsEls.forEach(function (el) {
            const { timing, easing } = _fnGetElSettings(el)
            // Without inline styles, clear ours so the style sheet applies
            _fnSetTiming(el, timing)
            _fnSetEasing(el, easing)
            if (!sL.bUseInlineStyles) {
                el.style.transitionDuration = ''
                el.style.transitionTimingFunction = ''
            }
        })
    }

    /**
     * Keep waiting elements in position when the window or parent changes size,
     * or the page scrolls.
     */
    const _fnKeepHome = function () {
        if (_bAway) _fnSendHome(sL._data._nlSrchLtsEls)
    }

    /**
     * The window has changed size, so units such as vw and em may have too.
     */
    const _fnWindowResize = function () {
        _mPositions.clear()
        _fnKeepHome()
    }

    /**
     * Put waiting elements straight into position, without drifting.
     */
    const _fnSettle = function () {
        _mPositions.clear()
        if (_bAway) _fnSendHome(sL._data._nlSrchLtsEls, true)
    }

    /**
     * The parent has changed size, for example as images and style sheets load.
     * Until the page has finished loading it is still taking shape, so don't drift yet.
     */
    const _fnParentResize = function () {
        document.readyState === 'complete' ? _fnKeepHome() : _fnSettle()
    }

    /**
     * The pointer has left, so do what each element's leave setting asks.
     *
     * @param {PointerEvent} e The pointer event
     */
    const _fnLeave = function (e) {
        const fnLeave = function () {
            _bAway = true
            sL.m.fnSrchLtElsHide(sL._data._nlSrchLtsEls, e, sL)
        }
        clearTimeout(_iLeaveTimer)
        if (e.pointerType === 'touch') {
            // A finger leaves as soon as it is lifted, so after a tap
            // give the elements time to arrive, and a second to be seen
            const aTimings = [...sL._data._nlSrchLtsEls].map(
                (el) => Number(_fnGetElSettings(el).timing) || 0
            )
            _iLeaveTimer = setTimeout(fnLeave, Math.max(0, ...aTimings) + 1000)
        } else {
            fnLeave()
        }
    }

    /**
     * Elements that return to a position start there too.
     */
    const _fnStartAway = function () {
        _bAway = true
        _fnSendHome(sL._data._nlSrchLtsEls)
    }

    /**
     * Stop waiting, and forget what we have measured.
     */
    const _fnStopLeaving = function () {
        clearTimeout(_iLeaveTimer)
        _mPositions.clear()
    }

    return {
        _fnHasHome,
        _fnSendHome,
        _fnWake,
        _fnKeepHome,
        _fnWindowResize,
        _fnSettle,
        _fnParentResize,
        _fnLeave,
        _fnStartAway,
        _fnStopLeaving,
    }
}
