// Every initialised searchLights object on the page. They share one class on <body>,
// so it can only be removed along with the last of them.
const _oLiveInstances = new Set()
// False if the page already had the class before we arrived
let _bAddedBlendClass = false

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
        width: undefined,
        height: undefined,
        color: undefined,
        zindex: 0,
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
    // The style element added by this instance
    let _nBaseStyleEl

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
     * A JS-based test is necessary here as IE11 doesn't support mix-blend-mode, nor does it
     * support @supports.
     *
     * Note Safari has partial support, and will return true, despite not supporting the following:
     * hue, saturation, color, and luminosity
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
     * Get the settings for one element: its data attributes, with anything
     * missing filled in from sL.settings. Custom data attributes are included.
     *
     * @param {Element} el
     * @returns {object}
     */
    const _fnGetElSettings = function (el) {
        const oSettings = { ...sL.settings, ...el.dataset }
        delete oSettings.aSrchLtElsOpts
        oSettings.dia = _fnParsePx(oSettings.dia, _Defaults.dia)
        oSettings.blur = _fnParsePx(oSettings.blur, _Defaults.blur)
        return oSettings
    }

    /**
     * Convert the pointer's position into coordinates for an element.
     * These are relative to its nearest positioned ancestor, or the page if there isn't one.
     *
     * @param {event object} e
     * @param {Element} el
     * @returns {object} { x, y }
     */
    const _fnGetPosition = function (e, el) {
        let n = el.parentElement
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
                    x:
                        e.clientX -
                        oRect.left -
                        n.clientLeft +
                        (bIsPage ? 0 : n.scrollLeft),
                    y:
                        e.clientY -
                        oRect.top -
                        n.clientTop +
                        (bIsPage ? 0 : n.scrollTop),
                }
            }
            n = n.parentElement
        }
        return { x: e.pageX, y: e.pageY }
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
     * PointerFollow Event Listener callback
     *
     * @param {event object} e
     */
    const _fnPointerFollow = function (e) {
        sL.m.fnFollowPtr(e, sL._data._nlSrchLtsEls)
        sL.fnPtrMoveCallbk(e, sL)
    }

    /**
     * PointerEnter Event Listener callback
     *
     * @param {event object} e
     */
    const _fnPointerEnter = function (e) {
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
        sL.m.fnSrchLtElsHide(sL._data._nlSrchLtsEls, e, sL)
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
        const { aSrchLtElsOpts: aUserEls, ...oTopLevel } = sL.options ?? {}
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
    // Enables the hiding of searchLight elements when the pointer exits the parent El
    sL.bEnableShowHide = true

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
        const aPositions = [...nl].map((el) => _fnGetPosition(e, el))
        nl.forEach(function (el, i) {
            el.style.translate = `${aPositions[i].x}px ${aPositions[i].y}px`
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
                        nCanvas.setAttribute(
                            `data-${property}`,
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
        canvasEl.width = dia + blur * 2
        canvasEl.height = dia + blur * 2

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

        const { dia, blur, color } = oSettings
        // Safari doesn't support ctx.filter, so for soft edges we draw the circle
        // out of sight to the left of the canvas, leaving only its blurred shadow in view.
        const iOffset = ctx.canvas.width * 2

        // Reading fillStyle back gives us black if color is missing or invalid
        ctx.fillStyle = color
        ctx.shadowColor = ctx.fillStyle
        // The shadow of a see-through shape would be fainter than its color
        ctx.fillStyle = '#000'
        // A shadow is half as soft as the same value of blur()
        ctx.shadowBlur = blur * 2
        ctx.shadowOffsetX = iOffset
        ctx.beginPath()
        ctx.arc(
            dia / 2 + blur - iOffset,
            dia / 2 + blur,
            dia / 2,
            0,
            Math.PI * 2
        )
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
        nodeList.forEach(function (el) {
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
        })
    }

    /**
     * Hide the srchLt elements with a nice opacity decay based on the element's timing.
     *
     * @param {nodeList} nodeList
     * @param {Event} e
     * @param {object} [sLObj=sL] searchLights object
     */
    sL.m.fnSrchLtElsHide = function (nodeList, e, sLObj = sL) {
        if (!nodeList) return
        nodeList.forEach(function (el) {
            if (sLObj.bEnableShowHide) {
                // dial down the opacity
                el.style.opacity = '0'

                // hide DOM after transition completed
                _fnSetVisibility(
                    el,
                    false,
                    function () {
                        el.setAttribute('hidden', '')
                    },
                    _fnGetElSettings(el).timing
                )
            }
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
        // Make sure we have already been initialised
        if (!sL.settings) return sL

        // Remove event listeners
        sL.m.fnEventsDestroy()
        // Remove elements we built from Options and added to DOM
        // Not ALL srchLt elements may have been on the DOM initially
        if (sL._data._nlSrchLtsEls) {
            sL._data._nlSrchLtsEls.forEach(function (el) {
                // stop any timers still running
                clearTimeout(_wmVisibility.get(el)?.iTimer)
                _wmVisibility.delete(el)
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

        // Bail if browser doesn't support blending modes (see notes on Safari)
        if (!_fnSupportsBlend()) return sL

        // Merge Defaults and user options into new sL.settings object
        _fnBuildSettingsObj(oOptions)

        // Add the base styles to head if bUseInlineStyles
        if (sL.bUseInlineStyles) _fnSetBaseStyles()

        // Draw each searchlight and add it to the DOM
        _fnAssembleSrchLtEls()

        // Create event listeners
        sL.m.fnEventsCreate()

        // return updated srchLts object
        return sL
    }
    // return public API
    return sL
}
