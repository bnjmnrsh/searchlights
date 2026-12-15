import { _DefaultSettings, _fnGetDefaults } from './defaults.mjs'
import { _fnIsDOM, _fnIsNodeList } from './dom.mjs'
import { _fnCreateCtx, _fnDraw } from './draw.mjs'
import { _fnGetOrigins } from './geometry.mjs'
import { _fnCreateLeaving } from './leaving.mjs'
import { _fnCreateSettings, _fnSetData } from './settings.mjs'
import {
    _fnReleaseBlend,
    _fnSetBaseStyles,
    _fnSetBlending,
    _fnSetEasing,
    _fnSetOpacity,
    _fnSetTiming,
    _fnSetZindex,
    _fnSupportsBlend,
} from './styles.mjs'
/** @import { InitOptions, LightEntry, LightList, Point, PrivateData, SearchLights } from './types.mjs' */

/**
 * The base searchLights function.
 *
 * @returns {SearchLights} the searchLights object.
 */
export default function searchLights() {
    // * The public searchLights object
    const sL = /** @type {SearchLights} */ ({ ..._DefaultSettings })
    const _Defaults = _fnGetDefaults()

    const {
        _fnApplySettings,
        _fnResetSettings,
        _fnGetWrapperOptions,
        _fnGetElSettings,
    } = _fnCreateSettings(sL)
    const {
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
    } = _fnCreateLeaving(sL, _fnGetElSettings)

    // * Private data about elements
    // Kept in WeakMaps, rather than as properties on the elements themselves,
    // so that we never alter objects that belong to the browser or the page.

    /**
     * Where captured elements sat in the page
     *
     * @type {WeakMap<HTMLElement, { nParent: ParentNode|null, nPrevious: ChildNode|null, nNext: ChildNode|null }>}
     */
    const _wmOrigins = new WeakMap()
    /**
     * Whether elements are being shown or hidden
     *
     * @type {WeakMap<HTMLElement, { bShow: boolean, iTimer: ReturnType<typeof setTimeout> }>}
     */
    const _wmVisibility = new WeakMap()
    /**
     * Captured elements that _destroy() has taken off the page
     *
     * @type {HTMLElement[]}
     */
    let _aRemovedEls = []
    /**
     * The style element added by this instance
     *
     * @type {Element|undefined}
     */
    let _nBaseStyleEl
    /**
     * Watches the size of the parent
     *
     * @type {ResizeObserver|undefined}
     */
    let _oResizeObserver
    /**
     * The options last passed to _init(), in case we need to start again
     *
     * @type {InitOptions|undefined}
     */
    let _oLastOptions
    // Has the visitor asked their device for less motion?
    const _oReducedMotion = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
    )

    // * Private internal helper methods
    /**
     * Should we leave the page alone, as the visitor has asked for less motion?
     *
     * @returns {boolean} Whether we should
     */
    const _fnIsMotionReduced = () =>
        sL.bRespectReducedMotion && Boolean(_oReducedMotion?.matches)

    /**
     * Stop, or start again, if the visitor changes their motion preference.
     */
    const _fnMotionChange = function () {
        if (_fnIsMotionReduced()) {
            const oOptions = _oLastOptions
            sL._destroy()
            // _destroy() stops listening, but the preference may change back
            _oLastOptions = oOptions
            _oReducedMotion.addEventListener('change', _fnMotionChange)
        } else if (!sL.settings) {
            sL._init(_oLastOptions)
        }
    }

    /**
     * Start showing or hiding an element, calling fn once its timing has passed.
     * Cancels a pending change the other way, and does nothing if already under way:
     * the pointer moves far more often than the timers fire.
     *
     * @param {HTMLElement} el The element
     * @param {boolean} bShow Show it, or hide it
     * @param {() => void} fn Called once the time has passed
     * @param {number|string} iTiming Milliseconds to wait
     */
    const _fnSetVisibility = function (el, bShow, fn, iTiming) {
        const oCurrent = _wmVisibility.get(el)
        if (oCurrent?.bShow === bShow) return
        clearTimeout(oCurrent?.iTimer)
        _wmVisibility.set(el, {
            bShow,
            iTimer: setTimeout(fn, Number(iTiming)),
        })
    }

    /**
     * Show an element, fading it in if it was hidden.
     *
     * @param {HTMLElement} el The element
     * @param {SearchLights} sLObj searchLights object
     */
    const _fnShowEl = function (el, sLObj) {
        // This runs for every move of the pointer, so stop early if there is nothing to do
        if (_wmVisibility.get(el)?.bShow) return
        const { opacity, timing } = _fnGetElSettings(el)
        el.removeAttribute('hidden')
        _fnSetVisibility(
            el,
            true,
            function () {
                // Without inline styles, clear our 0 so the style sheet applies
                el.style.opacity = /** @type {string} */ (
                    sLObj.bUseInlineStyles ? opacity : ''
                )
            },
            timing
        )
    }

    /**
     * PointerFollow Event Listener callback
     *
     * @param {PointerEvent} e The pointer event
     */
    const _fnPointerFollow = function (e) {
        _fnWake()
        sL.m.fnFollowPtr(e, sL._data._nlSrchLtsEls)
        sL.fnPtrMoveCallbk(e, sL)
    }

    /**
     * PointerEnter Event Listener callback
     *
     * @param {PointerEvent} e The pointer event
     */
    const _fnPointerEnter = function (e) {
        _fnWake()
        // Move to the pointer while still hidden, so they don't slide in from elsewhere
        sL.m.fnFollowPtr(e, sL._data._nlSrchLtsEls)
        sL.m.fnSrchLtElsShow(sL._data._nlSrchLtsEls, e, sL)
        sL.fnPtrEnterCallbk(e, sL)
    }

    /**
     *   PointerLeave Event Listener callback
     *
     * @param {PointerEvent} e The pointer event
     */
    const _fnPointerLeave = function (e) {
        _fnLeave(e)
        sL.fnPtrLeaveCallbk(e, sL)
    }

    /**
     * Create the sL.options object
     * by combining any provided user options with the _Defaults object.
     *
     * @param {InitOptions} [oOptions] The options passed to _init()
     */
    const _fnBuildSettingsObj = function (oOptions) {
        // Allow user to override any API method by including them with their options object.
        // sL.m is merged separately, so that replacing one method leaves the others in place.
        const { m: oMethods, ...oOtherOptions } = oOptions ?? {}
        Object.assign(sL, oOtherOptions)
        Object.assign(sL.m, oMethods)

        // Capture any elements already in the DOM, and where they were,
        // as el.parentNode is lost after removal from the DOM
        const nlCurrentEls = /** @type {LightList} */ (
            document.querySelectorAll(sL.sTargetClass)
        )
        nlCurrentEls.forEach(function (el) {
            if (_wmOrigins.has(el)) return
            _wmOrigins.set(el, {
                nParent: el.parentNode,
                nPrevious: el.previousSibling,
                nNext: el.nextSibling,
            })
            sL._data._aDOMhadEls.push(el)
        })

        // create a new settings obj by merging the incoming options with _Defaults
        const { aSrchLtElsOpts: aDefaultEls, ...oDefaults } = _Defaults
        const { aSrchLtElsOpts: aUserEls, ...oUserOptions } = sL.options ?? {}
        const oTopLevel = { ..._fnGetWrapperOptions(), ...oUserOptions }
        sL.settings = { ...oDefaults, ...oTopLevel }

        // Elements in the DOM take the place of the default searchLights
        const aEls = aUserEls ?? (nlCurrentEls.length ? undefined : aDefaultEls)

        // The top-level settings are the defaults for each element.
        // These are new objects: the ones in _Defaults and oOptions are left alone.
        if (aEls) {
            sL.settings.aSrchLtElsOpts = aEls.map((oElOpts) => ({
                ...oDefaults,
                ...oTopLevel,
                ...oElOpts,
            }))
        }

        // Now that we have set up Defaults, grab the parent to attach to
        sL._data._nSrchLtsParent = /** @type {HTMLElement} */ (
            document.querySelector(sL.sParentEl)
        )
    }

    /**
     * Add searchLight elements to DOM, apply inline styles, and render the Context.
     */
    const _fnAssembleSrchLtEls = function () {
        sL._data._nlSrchLtsEls = sL.m.fnCreateSrchLtEls(
            sL.settings?.aSrchLtElsOpts,
            sL.sTargetClass
        )

        if (sL._data._nlSrchLtsEls) {
            // draw each element
            sL._data._nlSrchLtsEls.forEach(function (el) {
                if (!_fnIsDOM(el)) return

                const oSettings = _fnGetElSettings(el)

                // stay hidden until the pointer arrives
                el.setAttribute('hidden', '')

                // create the 2d context
                const oCtx = sL.m.fnCreateCtx(el)

                // Set each element's specific styles
                sL.m.fnCenterOnPtr(el)

                // if bUseInlineStyles is true assign the styles to each element
                if (sL.bUseInlineStyles) {
                    _fnSetBlending(el, oSettings.blend)
                    _fnSetOpacity(el, oSettings.opacity)
                    _fnSetEasing(el, oSettings.easing)
                    _fnSetTiming(el, oSettings.timing)
                    _fnSetZindex(el, oSettings.zindex)
                }

                // do any rendering on the elements
                sL.m.fnDraw(oCtx, oSettings)
            })
        }
    }

    // * searchLight Private objects
    sL._data = /** @type {PrivateData} */ ({})
    // An array of captured srchLt DOM API elements if they exist on first load
    sL._data._aDOMhadEls = []
    // A nodeList of current srchLt elements
    sL._data._nlSrchLtsEls
    // The srchLts parent node
    sL._data._nSrchLtsParent

    // * searchLights Public API methods
    sL.m = /** @type {SearchLights['m']} */ ({})

    /**
     * Follow the pointer.
     * Moving elements with translate, rather than left and top,
     * means the browser doesn't have to redo the page's layout for every frame.
     *
     * @param {PointerEvent} e The pointer event
     * @param {LightList} nl The elements
     */
    sL.m.fnFollowPtr = function (e, nl) {
        if (!_fnIsNodeList(nl)) return

        // Measure everything before moving anything, to avoid needless reflows
        const mOrigins = _fnGetOrigins([...nl])
        nl.forEach(function (el) {
            const { x, y } = /** @type {Point} */ (
                mOrigins.get(el.parentElement)
            )
            el.style.translate = `${e.clientX - x}px ${e.clientY - y}px`
        })
        sL.m.fnSrchLtElsShow(nl, e, sL)
    }

    /**
     * Takes an array of class names, and merges it with any provided string.
     * It will strip empty values and remove any stray periods (.) from user data.
     * It returns the assembled string of classes.
     *
     * @param {string[]} [aClasses=[]] Class names
     * @param {string} [s=''] Any more class names
     *
     * @returns {string} string of CSS classes
     */
    sL.m.fnStringifyClassArray = function (aClasses = [], s = '') {
        // Leave the original array alone
        let aClassesCopy = [...aClasses]
        // merge with provided string
        aClassesCopy.push(s)
        // Remove falsy elements
        aClassesCopy = aClassesCopy.filter(Boolean)
        // Remove duplicates
        aClassesCopy = [...new Set(aClassesCopy)]
        // Return string, removing full stops and extra spaces
        return aClassesCopy
            .join(' ')
            .replace(/\s\s+/g, ' ')
            .replace(/[.]/g, '')
            .trim()
    }

    /**
     * Create canvas elements using provided array of aSrchLtElsOpts
     * Returns the resulting DOM NodeList of canvas elements.
     *
     * @param {LightEntry[]} [aSrchLtElsOpts=[]] The options for each element
     * @param {string} [sTargetClass=sL.sTargetClass] The class shared by every element
     * @returns {LightList} Every element with that class
     */
    sL.m.fnCreateSrchLtEls = function (
        aSrchLtElsOpts = [],
        sTargetClass = sL.sTargetClass
    ) {
        if (aSrchLtElsOpts.length) {
            // We have element options, so create them
            const htmlTemp = document.createDocumentFragment()
            aSrchLtElsOpts.forEach(function (elOpts) {
                const nCanvas = document.createElement('canvas')
                // Add classes
                nCanvas.className = sL.m.fnStringifyClassArray(
                    elOpts.classes,
                    sTargetClass
                )

                // copy the current element options into a new object
                const aCopySrchLtEls = { ...elOpts }

                // remove the classes array
                delete aCopySrchLtEls.classes

                // turn any incoming settings.aSrchLtElsOpts into data attributes
                // used for showHide and other flags
                _fnSetData(nCanvas, aCopySrchLtEls)
                htmlTemp.prepend(nCanvas)
            })

            // Attach it to the DOM
            sL._data._nSrchLtsParent
                ? sL._data._nSrchLtsParent.prepend(htmlTemp)
                : ''
        }
        // refresh the nodeList of searchlight elements now in the DOM
        return document.querySelectorAll(sTargetClass)
    }

    sL.m.fnCreateCtx = (el) =>
        /** @type {CanvasRenderingContext2D} */ (
            _fnCreateCtx(
                /** @type {HTMLCanvasElement} */ (el),
                _fnGetElSettings(el)
            )
        )

    sL.m.fnDraw = _fnDraw

    /**
     * Show the srchLt elements
     *
     * @param {LightList} nodeList The elements
     * @param {Event} [e] The event that showed them
     * @param {SearchLights} [sLObj=sL] searchLights object
     */
    sL.m.fnSrchLtElsShow = function (nodeList, e, sLObj = sL) {
        if (!_fnIsNodeList(nodeList)) return
        nodeList.forEach((el) => _fnShowEl(el, sLObj))
    }

    /**
     * When the pointer leaves, do what each element's leave setting asks:
     * send it back to a position, leave it where it is, or
     * hide it with a nice opacity decay based on the element's timing.
     *
     * @param {LightList} nodeList The elements
     */
    sL.m.fnSrchLtElsHide = function (nodeList) {
        if (!nodeList) return
        _fnSendHome(nodeList)
        nodeList.forEach(function (el) {
            const { leave, timing } = _fnGetElSettings(el)
            if (leave !== 'fade') return

            // dial down the opacity
            el.style.opacity = '0'

            // hide DOM after transition completed
            _fnSetVisibility(
                el,
                false,
                function () {
                    el.setAttribute('hidden', '')
                },
                timing
            )
        })
    }

    /**
     * Adjusts the style property of a srchLt element so that the cursor is centered over it by default.
     * Elements start at the top left of their positioned ancestor, and are moved from there.
     *
     * @param {HTMLElement} n The element
     */
    sL.m.fnCenterOnPtr = function (n) {
        if (!_fnIsDOM(n)) return
        n.style.left = '0'
        n.style.top = '0'
        n.style.transform = 'translate(-50%, -50%)'
    }

    /**
     * Sets up event listeners onto the sL._data._nSrchLtsParent element
     * TODO: Does this need to be public?
     */
    sL.m.fnEventsCreate = function () {
        const node = sL._data._nSrchLtsParent
        if (!node) return
        node.addEventListener('pointermove', _fnPointerFollow, false)
        node.addEventListener('pointerenter', _fnPointerEnter, false)
        node.addEventListener('pointerleave', _fnPointerLeave, false)
        window.addEventListener('resize', _fnWindowResize)
        // Scroll events don't bubble, so capture them to hear from any element
        window.addEventListener('scroll', _fnKeepHome, true)
        window.addEventListener('load', _fnSettle)
        if (window.ResizeObserver) {
            _oResizeObserver = new ResizeObserver(_fnParentResize)
            _oResizeObserver.observe(node)
        }
    }

    /**
     * Destroy event listeners on the sL._data._nSrchLtsParent element
     * TODO: Does this need to be public?
     */
    sL.m.fnEventsDestroy = function () {
        const node = sL._data._nSrchLtsParent
        if (!node) return
        node.removeEventListener('pointermove', _fnPointerFollow, false)
        node.removeEventListener('pointerenter', _fnPointerEnter, false)
        node.removeEventListener('pointerleave', _fnPointerLeave, false)
        window.removeEventListener('resize', _fnWindowResize)
        window.removeEventListener('scroll', _fnKeepHome, true)
        window.removeEventListener('load', _fnSettle)
        _oResizeObserver?.disconnect()
    }

    /**
     * Public callback methods
     */
    sL.fnPtrMoveCallbk = function () {}
    sL.fnPtrLeaveCallbk = function () {}
    sL.fnPtrEnterCallbk = function () {}

    /**
     * Build DOM elements.
     * Takes an array or NodeList of elements and adds them to the DOM.
     * Defaults to any previously captured srchLt els.
     * If a target is provided it will append to it;
     * otherwise captured els go back to where they were first found.
     *
     * @param {HTMLElement[]|LightList} [els=sL._data._aDOMhadEls] The elements
     * @param {HTMLElement|string} [target=''] element or CSS selector
     * @returns {SearchLights} searchLights
     */
    sL._build = function (els = sL._data._aDOMhadEls, target = '') {
        if (!els || !els.length) return sL

        const nTarget = _fnIsDOM(target)
            ? target
            : target && document.querySelector(target)

        if (nTarget) {
            // this is more efficient for large numbers of elements...
            nTarget.append(...els)
            return sL
        }

        els.forEach(function (el) {
            const oOrigin = _wmOrigins.get(el)
            if (!oOrigin?.nParent) return
            const { nParent, nPrevious, nNext } = oOrigin

            // Use whichever neighbour is still there
            if (nPrevious?.parentNode === nParent) {
                nPrevious.after(el)
            } else if (nNext?.parentNode === nParent) {
                nNext.before(el)
            } else {
                nParent.append(el)
            }
        })
        return sL
    }

    /**
     * Public destroy method.
     * Removes event listeners and srchLtEls.
     * Clears settings & options and pointer objects.
     *
     * @returns {SearchLights} searchLights
     */
    sL._destroy = function () {
        _oReducedMotion?.removeEventListener('change', _fnMotionChange)
        _oLastOptions = undefined

        _fnResetSettings()

        // Make sure we have already been initialised
        if (!sL.settings) return sL

        // Remove event listeners
        _fnStopLeaving()
        sL.m.fnEventsDestroy()
        // Remove elements we built from Options and added to DOM
        // Not ALL srchLt elements may have been on the DOM initially
        if (sL._data._nlSrchLtsEls) {
            sL._data._nlSrchLtsEls.forEach(function (el) {
                // stop any timers still running
                clearTimeout(_wmVisibility.get(el)?.iTimer)
                _wmVisibility.delete(el)
                // Those from the HTML go back if we start again
                if (_wmOrigins.has(el) && el.isConnected) _aRemovedEls.push(el)
                el.setAttribute('hidden', '')
                el.remove()
            })
        }

        // Nuke runtime objects: settings, nodeLists, etc.
        delete sL.options
        delete sL.settings
        delete (/** @type {Partial<PrivateData>} */ (sL._data)._nlSrchLtsEls)
        delete (/** @type {Partial<PrivateData>} */ (sL._data)._nSrchLtsParent)
        // * sL._data._aDOMhadEls is not destroyed so that we have the option to _build() them in future.

        // reset callbacks
        sL.fnPtrMoveCallbk = function () {}
        sL.fnPtrLeaveCallbk = function () {}
        sL.fnPtrEnterCallbk = function () {}

        // remove our style element, leaving those of any other instances
        _nBaseStyleEl?.remove()
        _nBaseStyleEl = undefined

        // remove the body class, if nobody else needs it
        _fnReleaseBlend(sL)

        return sL
    }

    /**
     * Public init method
     *
     * @param {InitOptions} [oOptions] Settings, options, callbacks and methods
     * @returns {SearchLights} searchLights
     */
    sL._init = function (oOptions) {
        // Destroy any preexisting initialisation
        sL._destroy()
        // Put back any elements that came from the HTML, unless somebody else has
        sL._build(_aRemovedEls.filter((el) => !el.isConnected))
        _aRemovedEls = []

        // Start again, or stop, if the visitor changes their motion preference
        _oLastOptions = oOptions
        _oReducedMotion?.addEventListener('change', _fnMotionChange)
        _fnApplySettings(oOptions)
        if (_fnIsMotionReduced()) return sL

        // There is nowhere to follow the pointer
        if (!document.querySelector(sL.sParentEl)) {
            console.warn(
                `searchLights: nothing on the page matches '${sL.sParentEl}', so there is no parent element to light up.`
            )
            return sL
        }

        // Bail if browser doesn't support blending modes
        if (!_fnSupportsBlend(sL)) return sL

        // Merge Defaults and user options into new sL.settings object
        _fnBuildSettingsObj(oOptions)

        // Add the base styles to head if bUseInlineStyles
        if (sL.bUseInlineStyles) {
            _nBaseStyleEl = _fnSetBaseStyles(sL.sTargetClass)
        }

        // Draw each searchlight and add it to the DOM
        _fnAssembleSrchLtEls()

        // Create event listeners
        sL.m.fnEventsCreate()

        // Elements that return to a position start there too
        _fnStartAway()
        sL._data._nlSrchLtsEls.forEach(function (el) {
            if (_fnHasHome(el)) _fnShowEl(el, sL)
        })

        // return updated srchLts object
        return sL
    }
    // return public API
    return sL
}
