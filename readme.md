# searchLights.js

A fun little project to experiment with `mix-blend-mode` and drawing with `CanvasRenderingContext2D`.

**[Try the live demo](https://bnjmnrsh-projs.github.io/searchlights/)**

There are also two earlier demos on CodePen, which use an older version of the plugin:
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

The searchlights cover the page's `<body>`, and blend with what is behind them. So the page needs some height, and a background. With the default colours and `screen` blend mode, a dark background works best, and they can't be seen at all on white:

```css
body {
    min-height: 100vh;
    background: #222;
}
```

The built files are not kept in the repository. To make them, clone it and run `npm ci && npm run build`. This creates `dist/searchlights.js`, a minified `dist/searchlights.min.js`, and `dist/searchlights.mjs` for use with `import`.

## Accessibility

### Reduced motion

If a visitor has [asked their device for less motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), the plugin does nothing: no elements, styles or pointer listeners are added. It starts or stops by itself if they change that setting while the page is open.

You can offer them a button to turn the searchlights on anyway:

```html
<button type="button" id="lights" hidden>Turn the lights on</button>

<script src="./searchlights.js"></script>
<script>
    const srchLts = searchLights()._init()
    const button = document.querySelector('#lights')

    button.hidden = !matchMedia('(prefers-reduced-motion: reduce)').matches
    button.addEventListener('click', function () {
        srchLts._init({ bRespectReducedMotion: false })
        button.hidden = true
    })
</script>
```

### Clicks and text selection

The searchlights always sit under the pointer, so the plugin's base styles set `pointer-events: none` on them. This lets clicks and text selection reach the page underneath. If you set `bUseInlineStyles: false`, the base styles are not added, and you will need to do this in your own style sheet: see [Styles](#styles).

## Touch screens

The searchlights go to wherever the screen is tapped. As a finger "leaves" the moment it is lifted, they wait until they have arrived, plus one second, before doing what the [`leave` setting](#when-the-pointer-leaves) asks.

Dragging a finger scrolls the page as usual, so the searchlights won't follow it. If you would rather they did, set [`touch-action`](https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action) on the parent element: `pan-y` lets them follow sideways drags and leaves vertical scrolling alone, while `none` lets them follow everywhere, but stops that element from scrolling the page.

## Performance

Each searchlight is drawn once, and then only moved. Nothing runs while the pointer is still. Every searchlight does have to be blended with the page for each frame that it moves, so for older phones use fewer and smaller ones.

## Browser Support

| Browser | Minimum version |
| --- | :---: |
| Chrome | 104 |
| Edge | 104 |
| Firefox | 74 |
| Safari | 14.1 |
| Safari on iOS | 14.5 |

These are the first versions to support both the CSS [`translate` property](https://developer.mozilla.org/en-US/docs/Web/CSS/translate), which moves the searchlights, and the JavaScript syntax used (ES2020). In older browsers the searchlights will not follow the pointer, or the script will not run.

`searchlights.js` will also test for [`mix-blend-mode`](https://caniuse.com/css-mixblendmode) when initialised, adding the class `mix-blend-mode` to the `<body>` if it is supported. If it isn't, the script will exit silently.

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
mix-blend-mode: saturation;
mix-blend-mode: color;
mix-blend-mode: luminosity;

/* Global values */
mix-blend-mode: initial;
mix-blend-mode: inherit;
mix-blend-mode: unset;
```

## Styles

These base styles are added to the `<head>`. If you set `bUseInlineStyles: false`, copy them into your own style sheet as a starting point:

```css
.mix-blend-mode .searchlight {
    position: absolute;
    pointer-events: none;
    will-change: translate, opacity;
}
```

### Positioning

Each searchlight is fixed at `left: 0` and `top: 0`, and the plugin moves it from there by updating the CSS `translate` property. Changing `left` and `top` makes the browser recalculate the page's layout every time the pointer moves; changing `translate` does not. A separate `transform` centres the searchlight on the pointer.

If your own code works with the position of a searchlight, this means:

| To | Do this |
| --- | --- |
| Find where it is | Use `el.getBoundingClientRect()`. `el.style.left` and `el.style.top` are always `0px`. |
| Offset it from the pointer | Set `transform`, keeping the `-50%` that centres it: `transform: translate(calc(-50% + 20px), -50%)`. There is a [full example](#example-spreading-the-searchlights-out) below. |
| Move it yourself | Replace the `fnFollowPtr` [method](#replacing-methods). A `translate` you set yourself is overwritten the next time the pointer moves. |

Versions before 0.1.0 set `left` and `top` instead.

## When the pointer leaves

The `leave` setting decides what a searchlight does when the pointer leaves the parent element:

| Value | What happens |
| --- | --- |
| `'fade'` | It fades out where it is, and fades back in when the pointer returns. This is the default. |
| `'stay'` | It stays where it is. |
| `'center'` | It drifts back to the centre of the parent element. |
| Any other position | It drifts back to that position in the parent element. |

Positions are written as they are for the CSS [`object-position`](https://developer.mozilla.org/en-US/docs/Web/CSS/object-position) property, so they can use any CSS unit and start from any side:

| Example | Where the middle of the searchlight goes |
| --- | --- |
| `'25% 75%'` | A quarter of the way across, and three quarters of the way down |
| `'120px 4em'` | 120 pixels from the left, and 4em from the top |
| `'right 10vw bottom 20%'` | 10vw from the right, and 20% from the bottom |
| `'left'` | On the left edge, halfway down |
| `'calc(50% - 100px) 50%'` | 100 pixels to the left of the centre |

Searchlights with a position also start there, without waiting for the pointer. If only part of the parent element can be seen, the position is within that part. They keep their place if the parent element or the window changes size. `drift` sets how long they take to get there.

```javascript
searchLights()._init({
    options: {
        leave: 'right 150px bottom 20%',
        drift: 4000,
    },
})
```

## Shapes

Searchlights are round, unless you give them a `shape`. This is SVG path data: the contents of the `d` attribute of a `<path>`. It can be drawn at any size, as its longest side is scaled to match `dia`.

```javascript
searchLights()._init({
    options: {
        dia: 200,
        shape: 'M12 2 22 20H2z', // a triangle
    },
})
```

If an SVG file has several paths, join their data together with spaces. Only the outline is used: colours and strokes are not. Anything that isn't path data gives you a circle.

## Configurations

| Name | Value | Defaults | Description |
| --- | :---: | :---: | --- |
| `searchLights` | `{object}` | `undefined` | The `searchLights` object is the public API of `searchlights.js` and exposes a number of [methods](#public-methods) and options. |
| `bEnableShowHide` | `bool` | `true` | Enables fading out searchlight elements when the pointer exits the parent element. Only applies to those without a [`leave`](#when-the-pointer-leaves) setting: `true` is the same as `'fade'`, and `false` the same as `'stay'`. |
| `bRespectReducedMotion` | `bool` | `true` | When `true`, the plugin does not run for visitors who have asked their device for [less motion](#reduced-motion). |
| `bUseInlineStyles` | `bool` | `true` | When `false`, disables the writing of most inline styles by the plugin. Use if you want to control styles purely in your style sheets. If this flag is `false`, the only inline element styles written will be `transform` (to centre the element under the pointer), `left`, `top` and `translate` (to [follow the pointer](#positioning)), an `opacity` of `0` while they fade out, and `transition-duration` and `transition-timing-function` while they drift back to a position (see [`leave`](#when-the-pointer-leaves)). |
| `sTargetClass` | `string` | `'.searchlight'` | CSS selector / class to be added to any searchlight DOM element. |
| `sParentEl` | `string` | `'body'` | CSS selector for the DOM element to which programmatically generated searchlight elements will be appended. This element is also the target for `pointer` enter/exit events, meaning by default, the opacity of searchlights goes to `0` on exit and back to the default `opacity` when re-entering. See [`leave`](#when-the-pointer-leaves). |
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
| `options.shape` | `string` | `undefined` | SVG path data for the [shape](#shapes) of searchlight elements. They are circles if this is not set. |
| `options.leave` | `string` | `undefined` | What searchlight elements do [when the pointer leaves](#when-the-pointer-leaves): `'fade'`, `'stay'`, `'center'`, or any other CSS position, such as `'25% 75%'`. If not set, it depends on `bEnableShowHide`. |
| `options.drift` | `int` | `2500` | How long searchlight elements take to drift back to their `leave` position, in milliseconds. |
| `options.aSrchLtElsOpts` | `array` | `_Defaults.aSrchLtElsOpts` | An array of individual searchlight element setting objects used to add searchlight elements to the DOM dynamically. Anything not specifically set is taken from the top-level `options` above. Each entry can hold any `options` property for fine control. Keep in mind that the only "required" per-element property is `color`. Without a valid CSS color value, the searchlight elements will be drawn in black, which is invisible with the default `screen` blend mode. |

```javascript
const srchLts = {
    sParentEl: 'body',
    sTargetClass: '.searchlight',
    bUseInlineStyles: true,
    bEnableShowHide: true,
    bRespectReducedMotion: true,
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
    shape: undefined,
    leave: undefined,
    drift: 2500,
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

### Example: spreading the searchlights out

This uses a callback to arrange any number of searchlights evenly in a ring around the pointer. They come together when it pauses.

```javascript
const iDistance = 60
let iTimer

function spread(iRadius) {
    const nlEls = document.querySelectorAll('.searchlight')
    nlEls.forEach(function (el, i) {
        const fAngle = (i / nlEls.length) * 2 * Math.PI
        const x = Math.cos(fAngle) * iRadius
        const y = Math.sin(fAngle) * iRadius
        el.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`
    })
}

searchLights()._init({
    fnPtrMoveCallbk: function () {
        spread(iDistance)
        clearTimeout(iTimer)
        iTimer = setTimeout(() => spread(0), 800)
    },
})
```

The plugin only sets `transform` once, so the callback is free to change it. See [Positioning](#positioning).
