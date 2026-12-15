/** @import { LightList } from './types.mjs' */

/**
 * Test if provided element is a DOM node
 *
 * @param {unknown} el The value to test
 * @returns {el is HTMLElement} Whether it is an element
 */
export const _fnIsDOM = (el) => el instanceof Element

/**
 * Test for if provided value is a NodeList, through existence of item().
 *
 * @param {LightList|null|undefined} nl The value to test
 * @returns {boolean} Whether it is a NodeList
 */
export const _fnIsNodeList = (nl) =>
    nl ? typeof nl.item !== 'undefined' : false
