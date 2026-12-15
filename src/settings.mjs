import {
    _DefaultSettings,
    _WrapperSettings,
    _fnGetDefaults,
} from './defaults.mjs'
import { _fnIsPosition } from './geometry.mjs'
/** @import { ElSettings, InitOptions, SearchLights, SetSettings } from './types.mjs' */

/**
 * Turn a pixel value into a positive integer
 *
 * @param {number|string|undefined} value The value
 * @param {number} iFallback used if value is not a number
 * @returns {number} The integer
 */
const _fnParsePx = function (value, iFallback) {
    const i = Math.abs(parseInt(/** @type {string} */ (value), 10))
    return Number.isNaN(i) ? iFallback : i
}

/**
 * Read our data attributes from an element, without the data-sl- at the start.
 * For example, data-sl-dia is dia. Anyone else's are left out.
 *
 * @param {HTMLElement} [el] The element
 * @returns {Record<string, string|undefined>} The values, by name
 */
const _fnGetData = function (el) {
    /** @type {Record<string, string|undefined>} */
    const oData = {}
    Object.entries(el?.dataset ?? {}).forEach(function ([name, value]) {
        if (!/^sl[A-Z]/.test(name)) return
        oData[name[2].toLowerCase() + name.slice(3)] = value
    })
    return oData
}

/**
 * Write our data attributes to an element. The opposite of _fnGetData.
 *
 * @param {Element} el The element
 * @param {Record<string, unknown>} oData The values, by name
 */
export const _fnSetData = function (el, oData) {
    for (const property in oData) {
        if (oData[property] !== undefined && oData[property] !== null) {
            // Attributes have no capitals, so fooBar is data-sl-foo-bar
            const sName = property.replace(
                /[A-Z]/g,
                (s) => `-${s.toLowerCase()}`
            )
            el.setAttribute(`data-sl-${sName}`, `${oData[property]}`)
        }
    }
}

// eslint-disable-next-line jsdoc/require-returns -- TypeScript works it out
/**
 * Works out the settings for one set of searchLights.
 *
 * @param {SearchLights} sL searchLights object
 */
export const _fnCreateSettings = function (sL) {
    const _Defaults = _fnGetDefaults()
    /**
     * The element around the searchLights in the HTML, with settings for all of them
     *
     * @type {HTMLElement|undefined}
     */
    let _nWrapper
    // The names of any settings passed to _init(), which override the wrapper's
    const _oPassedSettings = new Set()
    /**
     * What settings were, before the wrapper changed them
     *
     * @type {Record<string, unknown>}
     */
    let _oReplacedSettings = {}

    /**
     * Has this setting been chosen in JavaScript?
     *
     * @param {keyof SetSettings} name The setting
     * @returns {boolean} Whether it has
     */
    const _fnIsSettingChosen = (name) =>
        _oPassedSettings.has(name) || sL[name] !== _DefaultSettings[name]

    /**
     * Find the wrapper for this set of searchLights, if there is one.
     *
     * @returns {HTMLElement|undefined} The wrapper
     */
    const _fnFindWrapper = function () {
        const aWrappers = [
            .../** @type {NodeListOf<HTMLElement>} */ (
                document.querySelectorAll('[data-sl]')
            ),
        ]
        if (!_fnIsSettingChosen('sTargetClass')) return aWrappers[0]

        // There may be several sets on the page, so look for the one with our class
        const { sTargetClass } = sL
        return aWrappers.find(function (n) {
            const { targetClass = _DefaultSettings.sTargetClass } =
                _fnGetData(n)
            return targetClass === sTargetClass || n.querySelector(sTargetClass)
        })
    }

    /**
     * Use the settings passed to _init(), then any on the wrapper.
     *
     * @param {InitOptions} [oOptions] The options passed to _init()
     */
    const _fnApplySettings = function (oOptions = {}) {
        // The same object, but any setting can be given any value
        const oSettable = /** @type {Record<string, unknown>} */ (sL)
        Object.values(_WrapperSettings).forEach(function (name) {
            if (oOptions?.[name] === undefined) return
            oSettable[name] = oOptions[name]
            _oPassedSettings.add(name)
        })

        _nWrapper = _fnFindWrapper()
        const oData = _fnGetData(_nWrapper)
        Object.entries(_WrapperSettings).forEach(function ([attr, name]) {
            const value = oData[attr]?.trim()
            if (value === undefined || _fnIsSettingChosen(name)) return
            const bIsFlag = typeof _DefaultSettings[name] === 'boolean'
            // An empty selector would be an error
            if (!bIsFlag && !value) return
            _oReplacedSettings[name] = sL[name]
            oSettable[name] = bIsFlag ? value.toLowerCase() !== 'false' : value
        })
    }

    /**
     * Forget the wrapper's settings, as they may have changed by next time.
     */
    const _fnResetSettings = function () {
        Object.assign(sL, _oReplacedSettings)
        _oReplacedSettings = {}
    }

    /**
     * The options on the wrapper, which are shared by all of its searchLights.
     *
     * @returns {Record<string, string|undefined>} The options, by name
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
     * @param {HTMLElement} el The element
     * @returns {ElSettings} Its settings
     */
    const _fnGetElSettings = function (el) {
        const oSettings = { ...sL.settings, ..._fnGetData(el) }
        delete oSettings.aSrchLtElsOpts
        oSettings.dia = _fnParsePx(oSettings.dia, _Defaults.dia)
        oSettings.blur = _fnParsePx(oSettings.blur, _Defaults.blur)
        oSettings.drift = _fnParsePx(oSettings.drift, _Defaults.drift)
        if (
            !['fade', 'stay'].includes(
                /** @type {string} */ (oSettings.leave)
            ) &&
            !_fnIsPosition(oSettings.leave)
        ) {
            oSettings.leave = sL.bEnableShowHide ? 'fade' : 'stay'
        }
        return /** @type {ElSettings} */ (oSettings)
    }

    return {
        _fnApplySettings,
        _fnResetSettings,
        _fnGetWrapperOptions,
        _fnGetElSettings,
    }
}
