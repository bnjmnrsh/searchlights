/**
 * Test if provided element is a DOM node
 *
 * @param {DOM element} el
 * @returns {boolean}
 */
export const _fnIsDOM = (el) => el instanceof Element

/**
 * Test for if provided value is a NodeList, through existence of item().
 *
 * @param {nodeList} nl
 * @returns {boolean}
 */
export const _fnIsNodeList = (nl) =>
    nl ? typeof nl.item !== 'undefined' : false
