# searchLights.js

A fun little project to experiment with `mix-blend-mode` and drawing with `CanvasRenderingContext2D`.

There are two demos on CodePen:
- using [DOM `<canvas>` elements for configuration](https://codepen.io/bnjmnrsh/pen/XWGpaLV)
- using [JavaScript Objects for configuration](https://codepen.io/bnjmnrsh/pen/eYXgGjL)

There were a number of project goals:

1. The plugin should be 'plug and play', running out of the box with some fun defaults.
2. These defaults should be able to be overwritten with user options provided by either:
   - The existence of DOM elements with the appropriate `class` and `data` attributes.
   - Or programmatically, via an options object `searchLights()._init(options)`.
3. The plugin should be extendable via custom events, callbacks, and/or by overwriting the public methods with your own to modify functionality.

## Basic Use

Fundamentally, you can just plunk the `searchlights.js` script in the footer of your HTML with an inline script instantiating the plugin (i.e. the script is an IIFE instantiated onto `window` — yolo).

```html
<script src="./searchlights.js"></script>
<script>
    searchLights()._init()
</script>
```

The built files are not kept in the repository. To make them, clone it and run `npm ci && npm run build`. This creates `dist/searchlights.js`, a minified `dist/searchlights.min.js`, and `dist/searchlights.mjs` for use with `import`.

## Known accessibility issues

The searchlights always sit under the pointer, so the plugin's base styles set `pointer-events: none` on them. This lets clicks and text selection reach the page underneath. If you set `bUseInlineStyles: false`, the base styles are not added, and you will need to do this in your own style sheet: see [Styles](#styles).

## Browser Support

`searchlights.js` will test the browser when initialised, adding the class `mix-blend-mode` to the `<body>` if it is supported. If the browser doesn't report support, the script will exit silently.

> Note: Safari has partial support and will return true, though some modes are not supported, including hue, saturation, colour, and luminosity.

https://caniuse.com/css-mixblendmode

## Blending mode keyword values

https://developer.mozilla.org/en-US/docs/Web/CSS/mix-blend-mode

```css
/* Keyword values */
mix-blend-mode: normal;
mix-blend-mode: multiply;
mix-blend-mode: screen;
mix-blend-mode: overlay;
mix-blend-mode: darken;
mix-blend-mode: lighten;
mix-blend-mode: color-dodge;
mix-blend-mode: color-burn;
mix-blend-mode: hard-light;
mix-blend-mode: soft-light;
mix-blend-mode: difference;
mix-blend-mode: exclusion;
mix-blend-mode: hue;
mix-blend-mode: saturation; /* * */
mix-blend-mode: color; /* * */
mix-blend-mode: luminosity; /* * */

/* Global values */
mix-blend-mode: initial;
mix-blend-mode: inherit;
mix-blend-mode: unset;
```

\* These values are not supported in Safari; see [Browser Support](#browser-support).

## Styles

These base styles are added to the `<head>`. If you set `bUseInlineStyles: false`, copy them into your own style sheet as a starting point:

```css
.mix-blend-mode .searchlight {
    position: absolute;
    pointer-events: none;
    will-change: transform, opacity, left, top;
}
```

## Configurations

| Name | Value | Defaults | Description |
| --- | :---: | :---: | --- |
| `searchLights` | `{object}` | `undefined` | The `searchLights` object is the public API of `searchlights.js` and exposes a number of [methods](#public-methods) and options. |
| `bEnableShowHide` | `bool` | `true` | Enables fading out searchlight elements when the pointer exits the parent element. |
| `bUseInlineStyles` | `bool` | `true` | When `false`, disables the writing of most inline styles by the plugin. Use if you want to control styles purely in your style sheets. If this flag is `false`, the only inline element styles written will be `transform` (to centre the element under the pointer), the dynamic positioning of the elements to follow the pointer, and an `opacity` of `0` while they fade out (see `bEnableShowHide`). |
| `sTargetClass` | `string` | `'.searchlight'` | CSS selector / class to be added to any searchlight DOM element. |
| `sParentEl` | `string` | `'body'` | CSS selector for the DOM element to which programmatically generated searchlight elements will be appended. This element is also the target for `pointer` enter/exit events, meaning by default, the opacity of searchlights goes to `0` on exit and back to the default `opacity` when re-entering. See `bEnableShowHide`. |
| `options` | `{object}` | `undefined` | The options object is the primary configuration object of the public API. See the example below. |
| `options.blur` | `int` | `3` | Sets the global default edge blur value in `px` of the drawn searchlight elements. |
| `options.color` | `string` | `undefined` | Takes any valid CSS color value. This top-level option becomes the default color of the pixels drawn for each searchlight if not specifically set on individual entries in `options.aSrchLtElsOpts`. |
| `options.dia` | `int` | `100` | Sets the diameter in `px` of the drawn searchlight elements. |
| `options.height`, `options.width` | `int` | `undefined` | These values are calculated dynamically and are placeholders for future work. |
| `options.blend` | `string` | `'screen'` | Sets the CSS `mix-blend-mode` of searchlight elements. [Full list of blending mode keyword values](https://developer.mozilla.org/en-US/docs/Web/CSS/mix-blend-mode). |
| `options.opacity` | `float` | `0.8` | Sets the inline CSS `opacity` of searchlight elements. CSS uses values between `0` and `1`. |
| `options.easing` | `string` | `'ease-out'` | Sets the inline CSS `transition-timing-function` of searchlight elements. [Full list of keyword values](https://developer.mozilla.org/en-US/docs/Web/CSS/transition-timing-function). |
| `options.timing` | `int` | `90` | Sets the inline CSS `transition-duration` of searchlight elements in milliseconds. When setting up custom pointers, use varying `timing` values to create different effects. |
| `options.zindex` | `int` | `0` | Sets the inline CSS `z-index` of searchlight elements. |
| `options.aSrchLtElsOpts` | `array` | `_Defaults.aSrchLtElsOpts` | An array of individual searchlight element setting objects used to add searchlight elements to the DOM dynamically. Anything not specifically set is taken from the top-level `options` above. Each entry can hold any `options` property for fine control. Keep in mind that the only "required" per-element property is `color`. Without a valid CSS color value, the searchlight elements will be drawn in black, which is invisible with the default `screen` blend mode. |

```javascript
const srchLts = {
    sParentEl: 'body',
    sTargetClass: '.searchlight',
    bUseInlineStyles: true,
    bEnableShowHide: true,
}

// General settings for all pointers
srchLts.options = {
    blur: 3,
    dia: 100,
    blend: 'screen',
    opacity: 0.8,
    easing: 'ease-out',
    timing: 90,
    zindex: 0,
    width: undefined,
    height: undefined,
    color: undefined,
}

// Pointer elements with options defined
srchLts.options.aSrchLtElsOpts = [
    {
        classes: ['red'],
        color: 'rgb(255,0,0)',
        dia: 150,
        blur: 2,
        blend: 'screen',
        opacity: 0.8,
        timing: 400,
    },
    {
        classes: ['green'],
        color: 'rgb(0,255,0)',
        dia: 200,
        blur: 4,
        blend: 'difference',
        opacity: 0.5,
        timing: 325,
    },
    {
        classes: ['blue'],
        color: 'blue',
        dia: 250,
        blur: 3,
        blend: 'exclusion',
        opacity: 0.4,
        timing: 275,
    },
]

searchLights()._init(srchLts)
```

## Public Methods

- `searchLights()._init(oOptions)` — Initialises the plugin, builds/draws `<canvas>` searchlights, and attaches pointer listeners.
- `searchLights()._destroy()` — Removes pointer listeners, searchlight DOM elements, the injected `<style>` tag, and the `mix-blend-mode` class, and resets runtime state.
- `searchLights()._build(els, target)` — Adds elements back to the page after `_destroy()`. By default these are any searchlight elements that were in your HTML, returned to where they were. Provide a `target` (an element or CSS selector) to append them there instead.

Each of these returns the `searchLights` object, so they can be chained. For example, to start again with the canvases from your HTML:

```javascript
const srchLts = searchLights()._init()
srchLts._destroy()._build()._init()
```

To have more than one set of searchlights on a page, give each its own `sTargetClass`.

### Replacing methods

The methods in `searchLights().m` can be replaced individually. For example, to draw squares:

```javascript
searchLights()._init({
    m: {
        fnDraw: function (ctx, oSettings) {
            ctx.fillStyle = oSettings.color
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
        },
    },
})
```

`oSettings` holds the settings for that element, including any custom `data-*` attributes.

## Gotchas

- `CanvasRenderingContext2D.filter` is not currently supported in Safari:
  https://caniuse.com/?search=CanvasRenderingContext2D.filter

- Firefox: mouse movements can be very janky, so the effect of following the mouse is not smooth and hypnotic. Firefox waits for the mouse to stop moving and then redraws :( Evident in this early draft pen: https://codepen.io/ShonenKnife/pen/ExgOxzy?editors=1111
  Related to https://bugzilla.mozilla.org/show_bug.cgi?id=1471840

Possibly using tips here:
- https://stackoverflow.com/questions/53989222/getting-jank-on-css-transform
- https://stackoverflow.com/a/54013312/362445

Removed position property, used `translate3d` for hardware acceleration, and `will-change: transform;`.

## Code Conventions

**camelCase**
All functions and variables should be given descriptive camelCase names using Hungarian Notation.

**Hungarian Notation**
Variables and function names should be prefixed with the following Hungarian notation codes:

| Prefix | Description |
| :----: | --- |
| `s` | String |
| `b` | Boolean |
| `f` | Float |
| `i` | Integer |
| `o` | Object |
| `a` | Array |
| `fn` | Function or method |
| `n` | DOM node |
| `nl` | DOM NodeList |
| `_` | Treat as private |
| `C` | Class name prefix |

Notable exceptions are `searchLights()._init()`, `searchLights()._build()`, and `searchLights()._destroy()`, which are not prefixed with `fn`, and the `searchLights.options` object parameters, which are not prefixed by datatype.

**Capitalization:** `const` variables that should not be mutated directly are capitalized. Class names are prefixed with a capital `C`.

## TO DO

- [ ] Revise docs...
- [ ] Better handling of the pointer's first appearance on screen (now they sit at `0,0` until the pointer event).
- [ ] Consistently sanitize or parse every `data-*` attr before it hits the DOM?
- [ ] Consider a constructor to be able to create more than one.
- [ ] `onpointermove` vs `onmousemove` — `onpointermove` is janky on Firefox, but using `onmousemove` means that touch/pen pointers aren't registered. Detect if the user is using a pointer.
  - https://github.com/rafgraph/event-from, https://github.com/rafgraph/detect-it
- [ ] On Safari, the drawn borders are not blurred (no support) — fake it with drop shadow?
- [ ] Look at dynamically calling methods based on the `data-*` attr-name: https://www.sitepoint.com/call-javascript-function-string-without-using-eval/
  - This would be useful for regenerating new DOM elements based on existing `data-*` values, i.e., given `data-opacity='.5'`, check if a method exists, and if so, run `srchlte.opacity(el, .5)`.
- [ ] Add a flag for the type of element to be made. Global only or on a per-element basis? i.e., canvas or block...
- [ ] Consider being able to disable inline styles on a per-element basis.
- [ ] Make sure that when adding elements to the DOM, it is done in such a way as to minimise redraw/reflow.

**These might be best as an experiment in extending the plugin:**

- [ ] Automatically calculate degrees of separation for `n` searchlights.
- [ ] Automatically calculate off-centre separation of searchlights provided a distance value.
- [ ] Optionally be able to converge searchlights to `0` (cursor tip) after the cursor pauses.

**Completed**

- [x] Make sure we are not directly manipulating incoming params (objects & arrays).
- [x] Keep data about elements in a `WeakMap`, rather than as properties on the elements and their `2d` contexts.
- [x] Make adding styles more efficient with classes where possible. (I added a `hidden` attribute; not much else makes sense.)
- [x] Add `z-index` to list of params.
- [x] Believe that the `ctx` element is not getting all the default values.
- [x] Bug with timing being passed through as string, should be an int. (We turn it into a string anyway though...)
- [x] Hungarian notation — http://cws.cengage.co.uk/rautenbach/students/ancillary_content/hungarian_notation.pdf
- [x] BUG `_fnBuildOptionsObj()` method works, but it does not add default els to DOM.
- [x] FOUC — modify base styles to set to `display: none`, `visibility: hidden`, add a visible display method to make the el visible on load. Bonus points for using debounce to have `_fnSetOpacity` run after all the other styles are added for a fade-in effect.
- [x] `_fnBuildOptionsObj` method should capture the existing DOM nodes and store them for later.
- [x] `_build()` method should take a list of nodes and attach them to the provided target element.
- [x] Should `_fnAssembleSrchLtEls` begin with adding the style element to the body? (prob not)
- [x] `_oSrchLtsParentNode` rename to `_nSrchLtsParentNode`.
- [x] Bug — calling `_init({})` on searchLights when there were already elements in the DOM does not redraw the default ones.
- [x] Consider removing the escape hatch if DOM elements exist. This could prevent us from creating algorithmic configurations in the future.
- [x] Assess if, rather than tracking when the mouse leaves the body to show/hide, instead track if it leaves the 'attach' target with the custom event.
- [x] Ensure that any provided options are dynamically turned into `data-*` attributes.
- [x] If we are inlining styles on the element, we should create the basic stylesheet on the fly.
- [x] Destroy method for cleanup...
- [x] Be able to specify in options what element the pointers should be prepended to.
- [x] Consider referencing the actual pointer DOM element computed width and height rather than trying to calculate centre settings. This will keep the pointer centred even if the values are changed with JS later.
- [x] Refactor `m.fnCreateSrchLtEls()` to allow numeric `0` values from `data-*`.
- [x] Refactor the merging of Defaults and options into the settings object.

@wont Detect when the pointer is over an array of DOM elements and optionally hide the element.
@wont Convert `nodeList.forEach()` to `Array.prototype.slice.call()` for better backward compatibility if we were to use this with (for example) just CSS or perhaps SVG approaches. (Not needed according to CF.)
@wont Consider ways to adjust layering order. Is `z-index` easiest? (Achievable with a callback or event listener.)
@wont Optionally be able to shuffle or randomize the CSS transition value for each searchlight after cursor pause to make its behaviour less predictable (could be done with CSS and external JS).
--> https://css-tricks.com/newsletter/236-initialisms-and-layout-shifts/ && https://imagineer.in/blog/stacking-context-with-opacity/
@wont `::before` `::after` pseudo-elements in order to transition blending mode on cursor stop? (Could be achieved with CSS, so I added a flag to disable inline styles.)
