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
    _Defaults.aSrchLtElsOpts = [
        {
            classes: ['red', 'srchLts-def'],
            color: 'rgb(255,0,0)',
            dia: _Defaults.dia,
            blur: _Defaults.blur,
            blend: _Defaults.blend,
            opacity: _Defaults.opacity,
            timing: 400,
        },
        {
            classes: ['green', 'srchLts-def'],
            color: 'rgb(0,255,0)',
            dia: _Defaults.dia,
            blur: _Defaults.blur,
            blend: _Defaults.blend,
            opacity: _Defaults.opacity,
            timing: 425,
        },
        {
            classes: ['blue', 'srchLts-def'],
            color: 'rgb(0,0,255)',
            dia: _Defaults.dia,
            blur: _Defaults.blur,
            blend: _Defaults.blend,
            opacity: _Defaults.opacity,
            timing: 475,
        },
    ]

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
        bSupported ? document.body.classList.add('mix-blend-mode') : ''
        return bSupported
    }

    /**
     * Builds the base styles for searchLights and prepends them to the head.
     * Use of display none helps prevent FOUC.
     * We use opacity 0, so that opacity transitions rather than just 'appearing' on the screen.
     */
    const _fnSetBaseStyles = function () {
        const nBaseStyleEl = document.createElement('style')
        nBaseStyleEl.innerHTML = `
.mix-blend-mode ${sL.sTargetClass} {
    position: absolute;
    will-change: transform, opacity, left, top;
}`
        nBaseStyleEl.setAttribute('srchlts', '')
        document.head.insertAdjacentElement('afterbegin', nBaseStyleEl)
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
        // copy the _Defaults obj so we don't accidentally mutate it
        let oDefaultsCopy = { ..._Defaults }

        // Allow user to override any API method by including them with their options object.
        sL = Object.assign(sL, oOptions)

        // do we have any current elements in the DOM?
        const nlCurrentEls = document.querySelectorAll(sL.sTargetClass)

        if (
            sL._data._aDOMhadEls.length &&
            oOptions &&
            oOptions.options?.aSrchLtElsOpts === undefined
        ) {
            // delete the _Default.aSrchLtElsOpts
            // if we've had DOM els, and we're not receiving any oOptions.options.aSrchLtElsOpts
            delete oDefaultsCopy.aSrchLtElsOpts
        } else {
            // if we found some previously
            if (nlCurrentEls.length) {
                // delete the _Default.aSrchLtElsOpts
                // if we have some in the DOM already
                delete oDefaultsCopy.aSrchLtElsOpts
            }

            if (!sL._data._aDOMhadEls.length) {
                // We've not been here before
                // Turn the node list into an array
                sL._data._aDOMhadEls = [...nlCurrentEls]
                // Add our custom parentNode prop to each el,
                // as el.parentNode is lost after removal from DOM
                sL._data._aDOMhadEls.forEach(function (n, i) {
                    n.srchLtParentNode = sL._data._aDOMhadEls[i].parentNode
                    n.srchLtPreviousElementSibling =
                        sL._data._aDOMhadEls[i].previousElementSibling
                })
            }
        }
        // create a new settings obj by merging the incoming options with oDefaultsCopy
        sL.settings = Object.assign({}, oDefaultsCopy, sL.options)

        // If the user provided options.aSrchLtElsOpts with only partial options,
        // merge any missing top-level defaults into each element.
        if (oOptions?.options?.aSrchLtElsOpts !== undefined) {
            sL.settings.aSrchLtElsOpts.forEach((srchLtEl, i) => {
                srchLtEl = Object.assign(
                    srchLtEl,
                    oOptions.options.aSrchLtElsOpts[i]
                )
                srchLtEl = Object.assign({}, oDefaultsCopy, srchLtEl)
                // prevent Inception moment that later creates a data-aSrchLtElsOpts attr
                delete srchLtEl.aSrchLtElsOpts
                sL.settings.aSrchLtElsOpts[i] = srchLtEl
            })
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

                // create the 2d context
                const oCtx = sL.m.fnCreateCtx(el, sL)

                // Set each element's specific styles
                sL.m.fnCenterOnPtr(el)

                // if bUseInlineStyles is true assign the styles to each element
                if (sL.bUseInlineStyles) {
                    _fnSetBlending(el, oCtx.srchLt.blend)
                    _fnSetOpacity(el, oCtx.srchLt.opacity)
                    _fnSetEasing(el, oCtx.srchLt.easing)
                    _fnSetTiming(el, oCtx.srchLt.timing)
                    _fnSetZindex(el, oCtx.srchLt.zindex)
                }

                // do any rendering on the elements
                sL.m.fnDraw(oCtx)
            })
        }
    }

    // * The public searchLights object
    let sL = {}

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
     * Follow the pointer
     *
     * @param {event object} e
     * @param {nodeList} nl
     */
    sL.m.fnFollowPtr = function (e, nl) {
        if (!_fnIsNodeList(nl)) return

        nl.forEach(function (el) {
            el.style.left = e.pageX + 'px'
            el.style.top = e.pageY + 'px'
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
     * A terse debounce function
     *
     * @param {function} fn
     * @param {int} iDelay
     * @returns {function}
     */
    sL.m._fnDbnce = (fn, iDelay = 300) => {
        let timer
        return (...args) => {
            clearTimeout(timer)
            timer = setTimeout(() => {
                fn(...args)
            }, iDelay)
        }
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
     * Creates a 2D context from the provided canvas element
     * and sanitises dataset values used in drawing.
     *
     * @param {Element} canvasEl
     * @returns {object} context object, with element data attrs attached
     */
    sL.m.fnCreateCtx = function (canvasEl) {
        // If it's not a canvas el, return the element
        if (canvasEl.tagName !== 'CANVAS') return canvasEl

        const dia = Math.abs(
            parseInt(canvasEl.dataset.dia ?? sL.settings.dia, 10)
        )
        const blur = Math.abs(
            parseInt(canvasEl.dataset.blur ?? sL.settings.blur, 10)
        )

        // Set height and width of canvas element
        canvasEl.width = dia + blur * 2
        canvasEl.height = dia + blur * 2
        canvasEl.setAttribute('hidden', '')

        const ctx = canvasEl.getContext('2d')

        // copy the current settings into a new object
        let oSlsettingsCopy = 'settings' in sL ? { ...sL.settings } : {}

        // Merge the data attrs with settings into ctx object for future use
        ctx.srchLt = { ...oSlsettingsCopy, ...canvasEl.dataset }

        return ctx
    }

    /**
     * Draw elements in provided rendering context.
     * You could also use values from ctx.canvas.dataset.x,
     * but we have them in ctx.srchLt.x, with dia and blur sanitised
     * as well as all top-level sL.settings, if they were missing off the original element.
     * Any custom data-attrs are included as well.
     *
     * @param {object} ctx
     */
    sL.m.fnDraw = function (ctx) {
        if (!ctx || ctx.constructor.name !== 'CanvasRenderingContext2D') return

        const dia = Math.abs(parseInt(ctx.srchLt.dia, 10))
        const blur = Math.abs(parseInt(ctx.srchLt.blur, 10))
        ctx.fillStyle = ctx.srchLt.color
        ctx.filter = 'blur(' + blur + 'px)'
        ctx.beginPath()
        ctx.arc(dia / 2 + blur, dia / 2 + blur, dia / 2, 0, Math.PI * 2)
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
            el.removeAttribute('hidden')
            const timing = el.dataset.timing ?? sLObj.settings.timing
            sLObj.m._fnDbnce(function () {
                el.style.opacity = el.dataset.opacity ?? sLObj.settings.opacity
            }, timing)()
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

                // Grab timing value of current element
                const timing = el.dataset.timing ?? sLObj.settings.timing

                // hide DOM after transition completed
                sLObj.m._fnDbnce(function () {
                    el.setAttribute('hidden', '')
                }, timing)()
            }
        })
    }

    /**
     * Adjusts the style property of a srchLt element so that the cursor is centered over it by default.
     * Uses translate3d in order to trigger hardware acceleration.
     *
     * @param {Element} n
     */
    sL.m.fnCenterOnPtr = function (n) {
        if (!_fnIsDOM(n)) return
        n.style.transform =
            'translate3d(  ' + -n.width / 2 + 'px, ' + -n.height / 2 + 'px, 0)'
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
     * If a target node is provided it will append to it;
     * otherwise it will look for our custom node attribute el.srchLtParentNode.
     *
     * @param {array|NodeList} [els=sL._data._aDOMhadEls]
     * @param {Element|string} [nTarget='']
     * @returns {object} searchLights
     */
    sL._build = function (els = sL._data._aDOMhadEls, nTarget = '') {
        if (els && els.length) {
            // have we been provided a target node?
            if (_fnIsDOM(nTarget)) {
                const htmlTemp = document.createDocumentFragment()
                els.forEach(function (el) {
                    htmlTemp.appendChild(el)
                })
                // this is more efficient for large numbers of elements...
                nTarget.appendChild(htmlTemp)
            } else {
                // otherwise, do the els have a custom srchLtParentNode?
                els.forEach(function (el) {
                    if (_fnIsDOM(el.srchLtParentNode)) {
                        el.srchLtParentNode.appendChild(el)
                    }
                })
            }
        }
        return sL
    }

    /**
     * Public destroy method.
     * Removes event listeners and srchLtEls.
     * Clears settings & options and pointer objects.
     */
    sL._destroy = function () {
        // Make sure we have already been initialised

        if (!sL.settings) return
        // Remove event listeners
        sL.m.fnEventsDestroy()
        // Remove elements we built from Options and added to DOM
        // Not ALL srchLt elements may have been on the DOM initially
        if (sL._data._nlSrchLtsEls) {
            sL._data._nlSrchLtsEls.forEach(function (el) {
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

        // remove the style element
        const styleEL = document.querySelector('style[srchlts]')
        styleEL ? styleEL.remove() : ''

        return sL
    }

    /**
     * Public init method
     *
     * @param {object} oOptions
     */
    sL._init = function (oOptions) {
        // Destroy any preexisting initialisation
        sL._destroy()

        // Bail if browser doesn't support blending modes (see notes on Safari)
        if (!_fnSupportsBlend()) return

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
