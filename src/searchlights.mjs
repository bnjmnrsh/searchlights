// Every initialised searchLights object on the page. They share one class on <body>,
// so it can only be removed along with the last of them.
const _oLiveInstances = new Set()
// False if the page already had the class before we arrived
let _bAddedBlendClass = false

// The settings that can be given on a wrapper in the HTML, and their names there.
// For example, sParentEl is data-sl-parent.
const _WrapperSettings = {
    parent: 'sParentEl',
    targetClass: 'sTargetClass',
    showHide: 'bEnableShowHide',
    inlineStyles: 'bUseInlineStyles',
    respectReducedMotion: 'bRespectReducedMotion',
}

/**
 * The base searchLights function.
 *
 * @returns {object} searchLights - the searchLights object.
 */
export default function searchLights() {
    // * Default element values
    const _Defaults = {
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
    }
    // Anything not set here comes from the top-level options
    _Defaults.aSrchLtElsOpts = [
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
    ]

    // * Private data about elements
    // Kept in WeakMaps, rather than as properties on the elements themselves,
    // so that we never alter objects that belong to the browser or the page.

    // Where captured elements sat in the page: { nParent, nPrevious, nNext }
    const _wmOrigins = new WeakMap()
    // Whether elements are being shown or hidden: { bShow, iTimer }
    const _wmVisibility = new WeakMap()
    // Captured elements that _destroy() has taken off the page
    let _aRemovedEls = []
    // The style element added by this instance
    let _nBaseStyleEl
    // The element around the searchLights in the HTML, with settings for all of them
    let _nWrapper
    // The names of any settings passed to _init(), which override the wrapper's
    const _oPassedSettings = new Set()
    // What settings were, before the wrapper changed them
    let _oReplacedSettings = {}
    // Is the pointer somewhere other than over the parent?
    let _bAway = true
    // Waiting to act on a finger being lifted
    let _iLeaveTimer
    // Watches the size of the parent
    let _oResizeObserver
    // Positions we have already measured, until something changes size
    const _mPositions = new Map()
    // The options last passed to _init(), in case we need to start again
    let _oLastOptions
    // Has the visitor asked their device for less motion?
    const _oReducedMotion = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
    )

    // * Private internal helper methods
    /**
     * Test if provided element is a DOM node
     *
     * @param {DOM element} el
     * @returns {boolean}
     */
    const _fnIsDOM = (el) => el instanceof Element

    /**
     * Test for if provided value is a NodeList, through existence of item().
     *
     * @param {nodeList} nl
     * @returns {boolean}
     */
    const _fnIsNodeList = (nl) => (nl ? typeof nl.item !== 'undefined' : false)

    /**
     * Checks if the browser reports supporting mix-blend-mode.
     * Adds the class "mix-blend-mode" to body if the browser supports it.
     *
     * https://caniuse.com/css-mixblendmode
     *
     * @returns {boolean}
     */
    const _fnSupportsBlend = function () {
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
     * Builds the base styles for searchLights and prepends them to the head.
     * Use of pointer-events none lets clicks, text selection and pointerleave
     * reach the page underneath, as the searchLights always sit below the pointer.
     */
    const _fnSetBaseStyles = function () {
        _nBaseStyleEl = document.createElement('style')
        _nBaseStyleEl.innerHTML = `
.mix-blend-mode ${sL.sTargetClass} {
    position: absolute;
    pointer-events: none;
    will-change: translate, opacity;
}`
        _nBaseStyleEl.setAttribute('srchlts', '')
        document.head.insertAdjacentElement('afterbegin', _nBaseStyleEl)
    }

    /**
     * Set an element's opacity mode
     *
     * @param {Element} n
     * @param {number|string} fOpacity
     */
    const _fnSetOpacity = function (n, fOpacity = sL.settings.opacity) {
        const opacity = Number(fOpacity)
        if (!_fnIsDOM(n) || Number.isNaN(opacity)) return
        n.style.opacity = opacity
    }

    /**
     * Set an element's blend mode
     *
     * @param {Element} n
     * @param {string} sBlend
     */
    const _fnSetBlending = function (n, sBlend = sL.settings.blend) {
        if (!_fnIsDOM(n) || typeof sBlend !== 'string') return
        n.style.mixBlendMode = sBlend
    }

    /**
     * Set an element's easing (transitionTimingFunction)
     *
     * @param {Element} n
     * @param {string} sEasing
     */
    const _fnSetEasing = function (n, sEasing = sL.settings.easing) {
        if (!_fnIsDOM(n) || typeof sEasing !== 'string') return
        n.style.transitionTimingFunction = sEasing
    }

    /**
     * Set an element's transition duration in milliseconds
     *
     * @param {Element} n
     * @param {number|string} iTiming
     */
    const _fnSetTiming = function (n, iTiming = sL.settings.timing) {
        const timing = Number(iTiming)
        if (!_fnIsDOM(n) || Number.isNaN(timing)) return
        n.style.transitionDuration = timing + 'ms'
    }

    /**
     * Set an element's z-index
     *
     * @param {Element} n
     * @param {number|string} iZindex
     */
    const _fnSetZindex = function (n, iZindex = sL.settings.zindex) {
        const zindex = Number(iZindex)
        if (!_fnIsDOM(n) || Number.isNaN(zindex)) return
        n.style.zIndex = zindex
    }

    /**
     * Turn a pixel value into a positive integer
     *
     * @param {number|string} value
     * @param {number} iFallback used if value is not a number
     * @returns {number}
     */
    const _fnParsePx = function (value, iFallback) {
        const i = Math.abs(parseInt(value, 10))
        return Number.isNaN(i) ? iFallback : i
    }

    /**
     * Read our data attributes from an element, without the data-sl- at the start.
     * For example, data-sl-dia is dia. Anyone else's are left out.
     *
     * @param {Element} [el]
     * @returns {object}
     */
    const _fnGetData = function (el) {
        const oData = {}
        Object.entries(el?.dataset ?? {}).forEach(function ([name, value]) {
            if (!/^sl[A-Z]/.test(name)) return
            oData[name[2].toLowerCase() + name.slice(3)] = value
        })
        return oData
    }

    /**
     * Has this setting been chosen in JavaScript?
     *
     * @param {string} name
     * @returns {boolean}
     */
    const _fnIsSettingChosen = (name) =>
        _oPassedSettings.has(name) || sL[name] !== _oDefaultSettings[name]

    /**
     * Find the wrapper for this set of searchLights, if there is one.
     *
     * @returns {Element|undefined}
     */
    const _fnFindWrapper = function () {
        const aWrappers = [...document.querySelectorAll('[data-sl]')]
        if (!_fnIsSettingChosen('sTargetClass')) return aWrappers[0]

        // There may be several sets on the page, so look for the one with our class
        const { sTargetClass } = sL
        return aWrappers.find(function (n) {
            const { targetClass = _oDefaultSettings.sTargetClass } =
                _fnGetData(n)
            return targetClass === sTargetClass || n.querySelector(sTargetClass)
        })
    }

    /**
     * Use the settings passed to _init(), then any on the wrapper.
     *
     * @param {object} [oOptions]
     */
    const _fnApplySettings = function (oOptions = {}) {
        Object.values(_WrapperSettings).forEach(function (name) {
            if (oOptions?.[name] === undefined) return
            sL[name] = oOptions[name]
            _oPassedSettings.add(name)
        })

        _nWrapper = _fnFindWrapper()
        const oData = _fnGetData(_nWrapper)
        Object.entries(_WrapperSettings).forEach(function ([attr, name]) {
            const value = oData[attr]?.trim()
            if (value === undefined || _fnIsSettingChosen(name)) return
            const bIsFlag = typeof _oDefaultSettings[name] === 'boolean'
            // An empty selector would be an error
            if (!bIsFlag && !value) return
            _oReplacedSettings[name] = sL[name]
            sL[name] = bIsFlag ? value.toLowerCase() !== 'false' : value
        })
    }

    /**
     * The options on the wrapper, which are shared by all of its searchLights.
     *
     * @returns {object}
     */
    const _fnGetWrapperOptions = () =>
        Object.fromEntries(
            Object.entries(_fnGetData(_nWrapper)).filter(
                ([name]) => !(name in _WrapperSettings)
            )
        )

    /**
     * Get the settings for one element: its data attributes, with anything
     * missing filled in from sL.settings. Custom data attributes are included.
     *
     * @param {Element} el
     * @returns {object}
     */
    const _fnGetElSettings = function (el) {
        const oSettings = { ...sL.settings, ..._fnGetData(el) }
        delete oSettings.aSrchLtElsOpts
        oSettings.dia = _fnParsePx(oSettings.dia, _Defaults.dia)
        oSettings.blur = _fnParsePx(oSettings.blur, _Defaults.blur)
        oSettings.drift = _fnParsePx(oSettings.drift, _Defaults.drift)
        if (
            !['fade', 'stay'].includes(oSettings.leave) &&
            !_fnIsPosition(oSettings.leave)
        ) {
            oSettings.leave = sL.bEnableShowHide ? 'fade' : 'stay'
        }
        return oSettings
    }

    /**
     * Is this a position, in any form that CSS understands?
     *
     * @param {string} sPosition
     * @returns {boolean}
     */
    const _fnIsPosition = (sPosition) =>
        typeof sPosition === 'string' &&
        sPosition.trim() !== '' &&
        Boolean(window.CSS?.supports('object-position', sPosition))

    /**
     * Turn a CSS position into pixels, by asking the browser to do it.
     * This way it can use any unit, calc(), and distances from any side.
     *
     * @param {string} sPosition such as 'center', '25% 75%' or 'right 2em bottom 20%'
     * @param {number} fWidth of the area it is in
     * @param {number} fHeight
     * @returns {object} { x, y } from the top left of that area
     */
    const _fnMeasurePosition = function (sPosition, fWidth, fHeight) {
        const sKey = [sPosition, fWidth, fHeight].join()
        if (_mPositions.has(sKey)) return _mPositions.get(sKey)

        // Add a box of the same size for a moment, out of sight, with a point inside it
        const nBox = document.createElement('div')
        const nPoint = document.createElement('div')
        nBox.style.cssText = `all: initial; position: fixed; visibility: hidden; font-size: inherit; width: ${fWidth}px; height: ${fHeight}px`
        nBox.style.backgroundPosition = sPosition
        nBox.append(nPoint)
        sL._data._nSrchLtsParent.append(nBox)

        // The browser splits the position in two, and counts both from the top left
        const oBoxStyle = window.getComputedStyle(nBox)
        nPoint.style.cssText = `position: absolute; left: ${oBoxStyle.backgroundPositionX}; top: ${oBoxStyle.backgroundPositionY}`
        const oPointStyle = window.getComputedStyle(nPoint)
        const oPosition = {
            x: parseFloat(oPointStyle.left) || 0,
            y: parseFloat(oPointStyle.top) || 0,
        }
        nBox.remove()
        _mPositions.set(sKey, oPosition)
        return oPosition
    }

    /**
     * Does an element return to a position when the pointer leaves?
     *
     * @param {Element} el
     * @returns {boolean}
     */
    const _fnHasHome = (el) => _fnIsPosition(_fnGetElSettings(el).leave)

    /**
     * Find the size and position of SVG path data, in its own units.
     *
     * @param {string} sPath
     * @returns {object|null} { x, y, width, height }, or null if it can't be drawn
     */
    const _fnMeasurePath = function (sPath) {
        // Only an SVG in the page can be measured, so add one for a moment, out of sight
        const sNamespace = 'http://www.w3.org/2000/svg'
        const nSvg = document.createElementNS(sNamespace, 'svg')
        const nPath = document.createElementNS(sNamespace, 'path')
        nSvg.style.cssText = 'position:absolute;width:0;height:0'
        nPath.setAttribute('d', sPath)
        nSvg.append(nPath)
        document.body.append(nSvg)
        const oBox = nPath.getBBox?.()
        nSvg.remove()
        return oBox?.width && oBox?.height ? oBox : null
    }

    /**
     * Find the part of the parent that can be seen, as it may be larger than the window,
     * or inside something that scrolls.
     *
     * @returns {object} { left, top, right, bottom } in window coordinates
     */
    const _fnGetVisibleParent = function () {
        const oWhole = sL._data._nSrchLtsParent.getBoundingClientRect()
        let { left, top, right, bottom } = oWhole
        const fnClip = function (oRect) {
            left = Math.max(left, oRect.left)
            top = Math.max(top, oRect.top)
            right = Math.min(right, oRect.right)
            bottom = Math.min(bottom, oRect.bottom)
        }

        // The body is left out, as its overflow belongs to the window
        let n = sL._data._nSrchLtsParent.parentElement
        while (n && n !== document.body && n !== document.documentElement) {
            if (window.getComputedStyle(n).overflow !== 'visible') {
                fnClip(n.getBoundingClientRect())
            }
            n = n.parentElement
        }
        fnClip({
            left: 0,
            top: 0,
            right: window.innerWidth,
            bottom: window.innerHeight,
        })

        // If it is out of sight altogether, use all of it
        return right > left && bottom > top
            ? { left, top, right, bottom }
            : oWhole
    }

    /**
     * Send elements to the position they return to, if they have one.
     *
     * @param {nodeList} nl
     * @param {boolean} [bAtOnce=false] go straight there, rather than drifting
     */
    const _fnSendHome = function (nl, bAtOnce = false) {
        const aEls = [...nl].filter(_fnHasHome)
        if (!aEls.length) return

        // Measure everything before moving anything, to avoid needless reflows
        const mOrigins = _fnGetOrigins(aEls)
        const { left, top, right, bottom } = _fnGetVisibleParent()

        aEls.forEach(function (el) {
            const { leave, drift } = _fnGetElSettings(el)
            const oHome = _fnMeasurePosition(leave, right - left, bottom - top)
            const oOrigin = mOrigins.get(el.parentElement)
            const x = left + oHome.x - oOrigin.x
            const y = top + oHome.y - oOrigin.y
            const sTranslate = `${x}px ${y}px`
            // Already there, or on the way
            if (el.style.translate === sTranslate) return

            _fnSetTiming(el, bAtOnce ? 0 : drift)
            _fnSetEasing(el, 'ease-in-out')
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
     * Should we leave the page alone, as the visitor has asked for less motion?
     *
     * @returns {boolean}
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
     * Find where elements are positioned from, in window coordinates.
     * This is the corner of their nearest positioned ancestor, or the page if there isn't one.
     *
     * @param {Element} nParent
     * @returns {object} { x, y }
     */
    const _fnGetOrigin = function (nParent) {
        let n = nParent
        while (n && n !== document.documentElement) {
            const oStyle = window.getComputedStyle(n)
            if (
                oStyle.position !== 'static' ||
                (oStyle.transform && oStyle.transform !== 'none')
            ) {
                const oRect = n.getBoundingClientRect()
                // The rect of the page's own scroller already includes its scroll
                const bIsPage = n === document.scrollingElement
                return {
                    x: oRect.left + n.clientLeft - (bIsPage ? 0 : n.scrollLeft),
                    y: oRect.top + n.clientTop - (bIsPage ? 0 : n.scrollTop),
                }
            }
            n = n.parentElement
        }
        return { x: -window.scrollX, y: -window.scrollY }
    }

    /**
     * Elements with the same parent share an origin, so only work each one out once.
     *
     * @param {Element[]} aEls
     * @returns {Map} origins, by parent element
     */
    const _fnGetOrigins = function (aEls) {
        const mOrigins = new Map()
        aEls.forEach(function ({ parentElement: nParent }) {
            if (mOrigins.has(nParent)) return
            mOrigins.set(nParent, _fnGetOrigin(nParent))
        })
        return mOrigins
    }

    /**
     * Start showing or hiding an element, calling fn once its timing has passed.
     * Cancels a pending change the other way, and does nothing if already under way:
     * the pointer moves far more often than the timers fire.
     *
     * @param {Element} el
     * @param {boolean} bShow
     * @param {function} fn
     * @param {number|string} iTiming
     */
    const _fnSetVisibility = function (el, bShow, fn, iTiming) {
        const oCurrent = _wmVisibility.get(el)
        if (oCurrent?.bShow === bShow) return
        clearTimeout(oCurrent?.iTimer)
        _wmVisibility.set(el, { bShow, iTimer: setTimeout(fn, iTiming) })
    }

    /**
     * Show an element, fading it in if it was hidden.
     *
     * @param {Element} el
     * @param {object} sLObj searchLights object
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
                el.style.opacity = sLObj.bUseInlineStyles ? opacity : ''
            },
            timing
        )
    }

    /**
     * PointerFollow Event Listener callback
     *
     * @param {event object} e
     */
    const _fnPointerFollow = function (e) {
        _fnWake()
        sL.m.fnFollowPtr(e, sL._data._nlSrchLtsEls)
        sL.fnPtrMoveCallbk(e, sL)
    }

    /**
     * PointerEnter Event Listener callback
     *
     * @param {event object} e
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
     * @param {event object} e
     */
    const _fnPointerLeave = function (e) {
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
        sL.fnPtrLeaveCallbk(e, sL)
    }

    /**
     * Create the sL.options object
     * by combining any provided user options with the _Defaults object.
     *
     * @param {object} oOptions
     */
    const _fnBuildSettingsObj = function (oOptions) {
        // Allow user to override any API method by including them with their options object.
        // sL.m is merged separately, so that replacing one method leaves the others in place.
        const { m: oMethods, ...oOtherOptions } = oOptions ?? {}
        Object.assign(sL, oOtherOptions)
        Object.assign(sL.m, oMethods)

        // Capture any elements already in the DOM, and where they were,
        // as el.parentNode is lost after removal from the DOM
        const nlCurrentEls = document.querySelectorAll(sL.sTargetClass)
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
        sL._data._nSrchLtsParent = document.querySelector(sL.sParentEl)
    }

    /**
     * Add searchLight elements to DOM, apply inline styles, and render the Context.
     */
    const _fnAssembleSrchLtEls = function () {
        sL._data._nlSrchLtsEls = sL.m.fnCreateSrchLtEls(
            sL.settings.aSrchLtElsOpts,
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

    // * The public searchLights object
    const sL = {}

    // Default parent to attach searchLight elements to
    sL.sParentEl = 'body'
    // Default searchLight element class
    sL.sTargetClass = '.searchlight'
    // Prevent most inline styles on searchLight elements
    sL.bUseInlineStyles = true
    // Enables the hiding of searchLight elements when the pointer exits the parent El.
    // Elements with their own leave setting ignore this.
    sL.bEnableShowHide = true
    // Don't start if the visitor has asked their device for less motion
    sL.bRespectReducedMotion = true
    const _oDefaultSettings = { ...sL }

    // * searchLight Private objects
    sL._data = {}
    // An array of captured srchLt DOM API elements if they exist on first load
    sL._data._aDOMhadEls = []
    // A nodeList of current srchLt elements
    sL._data._nlSrchLtsEls
    // The srchLts parent node
    sL._data._nSrchLtsParent

    // * searchLights Public API methods
    sL.m = {}

    /**
     * Follow the pointer.
     * Moving elements with translate, rather than left and top,
     * means the browser doesn't have to redo the page's layout for every frame.
     *
     * @param {event object} e
     * @param {nodeList} nl
     */
    sL.m.fnFollowPtr = function (e, nl) {
        if (!_fnIsNodeList(nl)) return

        // Measure everything before moving anything, to avoid needless reflows
        const mOrigins = _fnGetOrigins([...nl])
        nl.forEach(function (el) {
            const { x, y } = mOrigins.get(el.parentElement)
            el.style.translate = `${e.clientX - x}px ${e.clientY - y}px`
        })
        sL.m.fnSrchLtElsShow(nl, e, sL)
    }

    /**
     * Takes an array of class names, and merges it with any provided string.
     * It will strip empty values and remove any stray periods (.) from user data.
     * It returns the assembled string of classes.
     *
     * @param {array} aClasses
     * @param {string} s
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
     * @param {array} [aSrchLtElsOpts]
     * @param {string} sTargetClass
     * @returns {nodeList}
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
                for (const property in aCopySrchLtEls) {
                    if (
                        aCopySrchLtEls[property] !== undefined &&
                        aCopySrchLtEls[property] !== null
                    ) {
                        // Attributes have no capitals, so fooBar is data-sl-foo-bar
                        const sName = property.replace(
                            /[A-Z]/g,
                            (s) => `-${s.toLowerCase()}`
                        )
                        nCanvas.setAttribute(
                            `data-sl-${sName}`,
                            `${aCopySrchLtEls[property]}`
                        )
                    }
                }
                htmlTemp.prepend(nCanvas)
            })

            // Attach it to the DOM
            sL._data._nSrchLtsParent
                ? sL._data._nSrchLtsParent.prepend(htmlTemp)
                : ''
        }
        // refresh the nodeList of searchlight elements now in the DOM
        const nlAllSrcLtsEls = document.querySelectorAll(sTargetClass)
        return nlAllSrcLtsEls ? nlAllSrcLtsEls : -1
    }

    /**
     * Sizes the provided canvas element, and creates its 2D context.
     *
     * @param {Element} canvasEl
     * @returns {object} context object, or the element itself if it is not a canvas
     */
    sL.m.fnCreateCtx = function (canvasEl) {
        // If it's not a canvas el, return the element
        if (canvasEl.tagName !== 'CANVAS') return canvasEl

        const { dia, blur } = _fnGetElSettings(canvasEl)

        // Set height and width of canvas element
        // A blur fades out over about three times its value, on every side
        canvasEl.width = dia + blur * 6
        canvasEl.height = dia + blur * 6

        return canvasEl.getContext('2d')
    }

    /**
     * Draw elements in provided rendering context.
     *
     * @param {object} ctx
     * @param {object} oSettings the element's settings: its data attributes, including any
     * custom ones, with missing values filled in from sL.settings. dia and blur are integers.
     */
    sL.m.fnDraw = function (ctx, oSettings) {
        // Only a canvas context has a canvas property
        if (!ctx?.canvas) return

        const { dia, blur, color, shape } = oSettings
        // Safari doesn't support ctx.filter, so for soft edges we draw the shape
        // out of sight to the left of the canvas, leaving only its blurred shadow in view.
        const iOffset = ctx.canvas.width * 2
        const iCenter = ctx.canvas.width / 2

        // Reading fillStyle back gives us black if color is missing or invalid
        ctx.fillStyle = color
        ctx.shadowColor = ctx.fillStyle
        // The shadow of a see-through shape would be fainter than its color
        ctx.fillStyle = '#000'
        // A shadow is half as soft as the same value of blur()
        ctx.shadowBlur = blur * 2
        ctx.shadowOffsetX = iOffset

        const oBox = shape && _fnMeasurePath(shape)
        if (oBox) {
            // Fit the longest side of the shape to the diameter, and center it
            const fScale = dia / Math.max(oBox.width, oBox.height)
            ctx.save()
            ctx.translate(iCenter - iOffset, iCenter)
            ctx.scale(fScale, fScale)
            ctx.translate(-oBox.x - oBox.width / 2, -oBox.y - oBox.height / 2)
            ctx.fill(new Path2D(shape))
            ctx.restore()
            return
        }

        ctx.beginPath()
        ctx.arc(iCenter - iOffset, iCenter, dia / 2, 0, Math.PI * 2)
        ctx.closePath()
        ctx.fill()
    }

    /**
     * Show the srchLt elements
     *
     * @param {nodeList} nodeList
     * @param {Event} e
     * @param {object} [sLObj=sL] searchLights object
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
     * @param {nodeList} nodeList
     * @param {Event} e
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
     * @param {Element} n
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
     * @param {array|NodeList} [els=sL._data._aDOMhadEls]
     * @param {Element|string} [target=''] element or CSS selector
     * @returns {object} searchLights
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
     * @returns {object} searchLights
     */
    sL._destroy = function () {
        _oReducedMotion?.removeEventListener('change', _fnMotionChange)
        _oLastOptions = undefined

        // Forget the wrapper's settings, as they may have changed by next time
        Object.assign(sL, _oReplacedSettings)
        _oReplacedSettings = {}

        // Make sure we have already been initialised
        if (!sL.settings) return sL

        // Remove event listeners
        clearTimeout(_iLeaveTimer)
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
        delete sL._data._nlSrchLtsEls
        delete sL._data._nSrchLtsParent
        // * sL._data._aDOMhadEls is not destroyed so that we have the option to _build() them in future.

        // reset callbacks
        sL.fnPtrMoveCallbk = function () {}
        sL.fnPtrLeaveCallbk = function () {}
        sL.fnPtrEnterCallbk = function () {}

        _mPositions.clear()

        // remove our style element, leaving those of any other instances
        _nBaseStyleEl?.remove()
        _nBaseStyleEl = undefined

        // remove the body class, if nobody else needs it
        _oLiveInstances.delete(sL)
        if (!_oLiveInstances.size && _bAddedBlendClass) {
            document.body.classList.remove('mix-blend-mode')
        }

        return sL
    }

    /**
     * Public init method
     *
     * @param {object} oOptions
     * @returns {object} searchLights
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
        if (!_fnSupportsBlend()) return sL

        // Merge Defaults and user options into new sL.settings object
        _fnBuildSettingsObj(oOptions)

        // Add the base styles to head if bUseInlineStyles
        if (sL.bUseInlineStyles) _fnSetBaseStyles()

        // Draw each searchlight and add it to the DOM
        _fnAssembleSrchLtEls()

        // Create event listeners
        sL.m.fnEventsCreate()

        // Elements that return to a position start there too
        _bAway = true
        _fnSendHome(sL._data._nlSrchLtsEls)
        sL._data._nlSrchLtsEls.forEach(function (el) {
            if (_fnHasHome(el)) _fnShowEl(el, sL)
        })

        // return updated srchLts object
        return sL
    }
    // return public API
    return sL
}
