/**
 * Is this a position, in any form that CSS understands?
 *
 * @param {string} sPosition
 * @returns {boolean}
 */
export const _fnIsPosition = (sPosition) =>
    typeof sPosition === 'string' &&
    sPosition.trim() !== '' &&
    Boolean(window.CSS?.supports('object-position', sPosition))

/**
 * Turn a CSS position into pixels, by asking the browser to do it.
 * This way it can use any unit, calc(), and distances from any side.
 *
 * @param {Element} nParent
 * @param {string} sPosition such as 'center', '25% 75%' or 'right 2em bottom 20%'
 * @param {number} fWidth of the area it is in
 * @param {number} fHeight
 * @returns {object} { x, y } from the top left of that area
 */
export const _fnMeasurePosition = function (
    nParent,
    sPosition,
    fWidth,
    fHeight
) {
    // Add a box of the same size for a moment, out of sight, with a point inside it
    const nBox = document.createElement('div')
    const nPoint = document.createElement('div')
    nBox.style.cssText = `all: initial; position: fixed; visibility: hidden; font-size: inherit; width: ${fWidth}px; height: ${fHeight}px`
    nBox.style.backgroundPosition = sPosition
    nBox.append(nPoint)
    nParent.append(nBox)

    // The browser splits the position in two, and counts both from the top left
    const oBoxStyle = window.getComputedStyle(nBox)
    nPoint.style.cssText = `position: absolute; left: ${oBoxStyle.backgroundPositionX}; top: ${oBoxStyle.backgroundPositionY}`
    const oPointStyle = window.getComputedStyle(nPoint)
    const oPosition = {
        x: parseFloat(oPointStyle.left) || 0,
        y: parseFloat(oPointStyle.top) || 0,
    }
    nBox.remove()
    return oPosition
}

/**
 * Find the part of the parent that can be seen, as it may be larger than the window,
 * or inside something that scrolls.
 *
 * @param {Element} nParent
 * @returns {object} { left, top, right, bottom } in window coordinates
 */
export const _fnGetVisibleParent = function (nParent) {
    const oWhole = nParent.getBoundingClientRect()
    let { left, top, right, bottom } = oWhole
    const fnClip = function (oRect) {
        left = Math.max(left, oRect.left)
        top = Math.max(top, oRect.top)
        right = Math.min(right, oRect.right)
        bottom = Math.min(bottom, oRect.bottom)
    }

    // The body is left out, as its overflow belongs to the window
    let n = nParent.parentElement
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
    return right > left && bottom > top ? { left, top, right, bottom } : oWhole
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
export const _fnGetOrigins = function (aEls) {
    const mOrigins = new Map()
    aEls.forEach(function ({ parentElement: nParent }) {
        if (mOrigins.has(nParent)) return
        mOrigins.set(nParent, _fnGetOrigin(nParent))
    })
    return mOrigins
}
