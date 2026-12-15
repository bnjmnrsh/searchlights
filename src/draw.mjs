/** @import { ElSettings } from './types.mjs' */

/**
 * Sizes the provided canvas element, and creates its 2D context.
 *
 * @param {HTMLCanvasElement} canvasEl The element to size
 * @param {Pick<ElSettings, 'dia'|'blur'>} oSettings the element's settings
 * @returns {CanvasRenderingContext2D|HTMLCanvasElement|null} its context, or the element itself if it is not a canvas
 */
export const _fnCreateCtx = function (canvasEl, { dia, blur }) {
    // If it's not a canvas el, return the element
    if (canvasEl.tagName !== 'CANVAS') return canvasEl

    // Set height and width of canvas element
    // A blur fades out over about three times its value, on every side
    canvasEl.width = dia + blur * 6
    canvasEl.height = dia + blur * 6

    return canvasEl.getContext('2d')
}

/**
 * Find the size and position of SVG path data, in its own units.
 *
 * @param {string} sPath SVG path data
 * @returns {DOMRect|null} { x, y, width, height }, or null if it can't be drawn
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
 * Draw elements in provided rendering context.
 *
 * @param {CanvasRenderingContext2D} ctx the canvas's 2D context, or an element that isn't a canvas, which is left alone
 * @param {ElSettings} oSettings the element's settings: its data attributes, including any
 * custom ones, with missing values filled in from sL.settings. dia and blur are integers.
 */
export const _fnDraw = function (ctx, oSettings) {
    // Only a canvas context has a canvas property
    if (!ctx?.canvas) return

    const { dia, blur, color, shape } = oSettings
    // Safari doesn't support ctx.filter, so for soft edges we draw the shape
    // out of sight to the left of the canvas, leaving only its blurred shadow in view.
    const iOffset = ctx.canvas.width * 2
    const iCenter = ctx.canvas.width / 2

    // Reading fillStyle back gives us black if color is missing or invalid
    ctx.fillStyle = /** @type {string} */ (color)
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
