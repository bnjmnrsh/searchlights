/**
 * Descriptions of the plugin's objects, for editors and the type checker.
 * There is no code here, so nothing in this file reaches the built plugin.
 */

/**
 * Settings for one set of searchLights.
 *
 * @typedef {object} SetSettings
 * @property {string} sParentEl CSS selector for the element the searchLights follow the pointer over
 * @property {string} sTargetClass The class shared by every searchLight in the set, starting with a dot
 * @property {boolean} bUseInlineStyles Write most styles inline
 * @property {boolean} bEnableShowHide Fade out when the pointer leaves, unless an element has its own leave setting
 * @property {boolean} bRespectReducedMotion Don't start if the visitor has asked for less motion
 */

/**
 * Options for a searchLight. Numbers may be strings, as they are in data attributes.
 *
 * @typedef {object} KnownLightOptions
 * @property {string} [color] Any CSS color
 * @property {number|string} [dia=100] Diameter in pixels, or the longest side of a shape
 * @property {number|string} [blur=3] How soft the edges are, in pixels
 * @property {string} [shape] SVG path data, or undefined for a circle
 * @property {string} [blend='screen'] CSS mix-blend-mode
 * @property {number|string} [opacity=0.8] CSS opacity
 * @property {number|string} [timing=90] CSS transition-duration, in milliseconds
 * @property {string} [easing='ease-out'] Any CSS easing function
 * @property {number|string} [zindex=0] CSS z-index
 * @property {string} [leave] 'fade', 'stay' or a CSS position
 * @property {number|string} [drift=2500] How long it takes to drift back to the leave position, in milliseconds
 * @property {string} [driftEasing='ease-in-out'] Any CSS easing function, for drifting back to the leave position
 */

/**
 * Options for a searchLight, along with any custom ones for your own methods.
 *
 * @typedef {KnownLightOptions & Record<string, unknown>} LightOptions
 */

/**
 * An entry of aSrchLtElsOpts.
 *
 * @typedef {LightOptions & { classes?: string[] }} LightEntry
 */

/**
 * Options for every searchLight, and optionally an entry for each one.
 *
 * @typedef {LightOptions & { aSrchLtElsOpts?: LightEntry[] }} Options
 */

/**
 * The settings of one element, with anything missing filled in.
 *
 * @typedef {object} KnownElSettings
 * @property {string} [color] Any CSS color
 * @property {number} dia Diameter in pixels, or the longest side of a shape
 * @property {number} blur How soft the edges are, in pixels
 * @property {string} [shape] SVG path data, or undefined for a circle
 * @property {string} blend CSS mix-blend-mode
 * @property {number|string} opacity CSS opacity
 * @property {number|string} timing CSS transition-duration, in milliseconds
 * @property {string} easing Any CSS easing function
 * @property {number|string} zindex CSS z-index
 * @property {string} leave 'fade', 'stay' or a CSS position
 * @property {number} drift How long it takes to drift back to the leave position, in milliseconds
 * @property {string} driftEasing Any CSS easing function, for drifting back to the leave position
 */

/**
 * @typedef {KnownElSettings & Record<string, unknown>} ElSettings
 */

/**
 * @typedef {NodeListOf<HTMLElement>} LightList
 */

/**
 * A point, in pixels.
 *
 * @typedef {object} Point
 * @property {number} x Distance from the left
 * @property {number} y Distance from the top
 */

/**
 * The sides of an area, in window coordinates.
 *
 * @typedef {Pick<DOMRect, 'left'|'top'|'right'|'bottom'>} Sides
 */

/**
 * Runs after the plugin has done its own work.
 *
 * @callback PointerCallback
 * @param {PointerEvent} e The pointer event
 * @param {SearchLights} sL searchLights object
 * @returns {void}
 */

/**
 * The plugin's methods. Each can be replaced by passing your own to _init().
 *
 * @typedef {object} Methods
 * @property {(e: PointerEvent, nl: LightList) => void} fnFollowPtr Follow the pointer
 * @property {(aClasses?: string[], s?: string) => string} fnStringifyClassArray Combine class names
 * @property {(aSrchLtElsOpts?: LightEntry[], sTargetClass?: string) => LightList} fnCreateSrchLtEls Create the canvas elements
 * @property {(el: HTMLElement) => CanvasRenderingContext2D} fnCreateCtx Size a canvas, and get its 2D context
 * @property {(ctx: CanvasRenderingContext2D, oSettings: ElSettings) => void} fnDraw Draw one searchLight
 * @property {(nodeList: LightList, e?: Event, sLObj?: SearchLights) => void} fnSrchLtElsShow Show the elements
 * @property {(nodeList: LightList, e?: Event, sLObj?: SearchLights) => void} fnSrchLtElsHide Do what each element's leave setting asks
 * @property {(n: HTMLElement) => void} fnCenterOnPtr Center an element on the pointer
 * @property {() => void} fnEventsCreate Start listening to the pointer
 * @property {() => void} fnEventsDestroy Stop listening to the pointer
 */

/**
 * Private data. The last two are only there while the plugin is running.
 *
 * @typedef {object} PrivateData
 * @property {HTMLElement[]} _aDOMhadEls Elements that came from the HTML
 * @property {LightList} _nlSrchLtsEls The current elements
 * @property {HTMLElement} _nSrchLtsParent Their parent
 */

/**
 * Everything that can be passed to _init().
 *
 * @typedef {Partial<SetSettings & Callbacks> & { options?: Options, m?: Partial<Methods> }} InitOptions
 */

/**
 * @typedef {object} Callbacks
 * @property {PointerCallback} fnPtrEnterCallbk The pointer has entered the parent element
 * @property {PointerCallback} fnPtrMoveCallbk The pointer has moved within it
 * @property {PointerCallback} fnPtrLeaveCallbk The pointer has left
 */

/**
 * @typedef {object} PublicMethods
 * @property {Options} [options] The options passed to _init()
 * @property {Options} [settings] The options in use, once running
 * @property {Methods} m The plugin's methods
 * @property {PrivateData} _data Private data
 * @property {(oOptions?: InitOptions) => SearchLights} _init Start, or start again
 * @property {() => SearchLights} _destroy Stop, and clean up
 * @property {(els?: HTMLElement[]|LightList, target?: HTMLElement|string) => SearchLights} _build Add elements to the page
 */

/**
 * The searchLights object.
 *
 * @typedef {SetSettings & Callbacks & PublicMethods} SearchLights
 */

export {}
