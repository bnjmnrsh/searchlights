# searchLights.js

A fun little project to experiment with `mix-blend-mode` and drawing with `CanvasRenderingContext2D`.

**[Try the live demo](https://bnjmnrsh-projs.github.io/searchlights/)**

There were a number of project goals:

1. The plugin should be 'plug and play', running out of the box with some fun defaults.
2. These defaults should be able to be overwritten with user options provided by either:
   - The existence of DOM elements with the appropriate `class` and `data` attributes.
   - Or programmatically, via an options object `searchLights()._init(options)`.
3. The plugin should be extendable via callbacks, and/or by overwriting the public methods with your own to modify functionality.

## Basic Use

Fundamentally, you can just plunk the `searchlights.js` script in the footer of your HTML with an inline script instantiating the plugin (i.e. the script is an IIFE instantiated onto `window` — yolo).

```html
<script src="./searchlights.js"></script>
<script>
    searchLights()._init()
</script>
```

The searchlights cover the page's `<body>`, and blend with what is behind them. So the page needs some height, and a background. With the default colors and `screen` blend mode, a dark background works best, and they can't be seen at all on white:

```css
body {
    min-height: 100vh;
    background: #222;
}
```

The built files are not kept in the repository. To make them, clone it and run `npm ci && npm run build`. This creates `dist/searchlights.js`, a minified `dist/searchlights.min.js`, and `dist/searchlights.mjs` for use with `import`. It also creates TypeScript types for that last one, in `dist/searchlights.d.mts` and `dist/types.d.mts`. If you copy it into your project, copy those too. See [Types](#types).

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

`searchlights.js` will also test for [`mix-blend-mode`](https://caniuse.com/css-mixblendmode) when initialized, adding the class `mix-blend-mode` to the `<body>` if it is supported. If it isn't, the script will exit silently.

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

Each searchlight is fixed at `left: 0` and `top: 0`, and the plugin moves it from there by updating the CSS `translate` property. Changing `left` and `top` makes the browser recalculate the page's layout every time the pointer moves; changing `translate` does not. A separate `transform` centers the searchlight on the pointer.

If your own code works with the position of a searchlight, this means:

| To | Do this |
| --- | --- |
| Find where it is | Use `el.getBoundingClientRect()`. `el.style.left` and `el.style.top` are always `0px`. |
| Offset it from the pointer | Set `transform`, keeping the `-50%` that centers it: `transform: translate(calc(-50% + 20px), -50%)`. There is a [full example](#example-spreading-the-searchlights-out) below. |
| Move it yourself | Replace the `fnFollowPtr` [method](#replacing-methods). A `translate` you set yourself is overwritten the next time the pointer moves. |

Versions before 0.1.0 set `left` and `top` instead.

## When the pointer leaves

The `leave` setting decides what a searchlight does when the pointer leaves the parent element:

| Value | What happens |
| --- | --- |
| `'fade'` | It fades out where it is, and fades back in when the pointer returns. This is the default. |
| `'stay'` | It stays where it is. |
| `'center'` | It drifts back to the center of the parent element. |
| Any other position | It drifts back to that position in the parent element. |

Positions are written as they are for the CSS [`object-position`](https://developer.mozilla.org/en-US/docs/Web/CSS/object-position) property, so they can use any CSS unit and start from any side:

| Example | Where the middle of the searchlight goes |
| --- | --- |
| `'25% 75%'` | A quarter of the way across, and three quarters of the way down |
| `'120px 4em'` | 120 pixels from the left, and 4em from the top |
| `'right 10vw bottom 20%'` | 10vw from the right, and 20% from the bottom |
| `'left'` | On the left edge, halfway down |
| `'calc(50% - 100px) 50%'` | 100 pixels to the left of the center |

Searchlights with a position also start there, without waiting for the pointer. If only part of the parent element can be seen, the position is within that part. They keep their place if the parent element or the window changes size. `drift` sets how long they take to get there, and [`driftEasing`](#drifting-back) how they speed up and slow down.

```javascript
searchLights()._init({
    options: {
        leave: 'right 150px bottom 20%',
        drift: 4000,
    },
})
```

Or for one searchlight [in your HTML](#with-html):

```html
<canvas
    class="searchlight"
    data-sl-color="gold"
    data-sl-leave="right 150px bottom 20%"
    data-sl-drift="4000"
    hidden
></canvas>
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

Or for one searchlight [in your HTML](#with-html):

```html
<canvas
    class="searchlight"
    data-sl-color="gold"
    data-sl-dia="200"
    data-sl-shape="M12 2 22 20H2z"
    hidden
></canvas>
```

If an SVG file has several paths, join their data together with spaces. Only the outline is used: colors and strokes are not. Anything that isn't path data gives you a circle.

There is a second way to change what is drawn, which is to replace the plugin's `fnDraw` method:

| To draw | Use |
| --- | --- |
| A different outline in one color, with soft edges | `shape`. The plugin handles the size, color and `blur`, and each searchlight can have its own. |
| Anything else, such as gradients, images or several colors | [`fnDraw`](#replacing-methods). You do all of the drawing, for every searchlight. |

## Easing

`easing` changes how a searchlight speeds up and slows down as it follows the pointer. It can be any CSS [easing function](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/easing-function):

| To | Use | Example |
| --- | --- | --- |
| Pick a ready-made one | A keyword | `'ease-in-out'` |
| Draw your own curve, which can go past the pointer and come back | `cubic-bezier()` | `'cubic-bezier(0.34, 1.56, 0.64, 1)'` |
| Join up as many points as you like, such as for a bounce | `linear()` | `'linear(0, 0.25 18%, 1 36%, 0.75 55%, 1 73%, 0.94 82%, 1)'` |
| Move in jumps | `steps()` | `'steps(5)'` |

```javascript
searchLights()._init({
    options: {
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        timing: 600,
    },
})
```

Or for one searchlight [in your HTML](#with-html):

```html
<canvas
    class="searchlight"
    data-sl-color="gold"
    data-sl-easing="cubic-bezier(0.34, 1.56, 0.64, 1)"
    data-sl-timing="600"
    hidden
></canvas>
```

The easing starts again every time the pointer moves, so you'll see it best when the pointer stops. The default `timing` of `90` is too quick for most curves, so try `400` or more. If the browser doesn't recognize an easing, the searchlight uses the default, `'ease-out'`.

### Drifting back

Searchlights that drift back to a [`leave`](#when-the-pointer-leaves) position have their own setting for this, `driftEasing`. It takes the same values, and is `'ease-in-out'` if you don't set it:

```javascript
searchLights()._init({
    options: {
        leave: 'center',
        drift: 3000,
        driftEasing: 'linear(0, 0.25 18%, 1 36%, 0.75 55%, 1 73%, 0.94 82%, 1)',
    },
})
```

In HTML, it's `data-sl-drift-easing`.

## Configurations

There are two ways to set up your searchlights:

- [With JavaScript](#with-javascript), by passing an object to `_init()`.
- [With HTML](#with-html), by adding a `<canvas>` with `data-sl-*` attributes for each one.

Both take the same [options](#options), and give the same results. If you use neither, you get three searchlights: red, green and blue.

### With JavaScript

```javascript
const srchLts = {
    sParentEl: 'body',
    sTargetClass: '.searchlight',
    bUseInlineStyles: true,
    bEnableShowHide: true,
    bRespectReducedMotion: true,
}

// Defaults for every searchlight
srchLts.options = {
    blur: 3,
    dia: 100,
    blend: 'screen',
    opacity: 0.8,
    easing: 'ease-out',
    timing: 90,
    zindex: 0,
    drift: 2500,
    driftEasing: 'ease-in-out',
}

// One entry for each searchlight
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

### With HTML

Add a `<canvas>` with the `searchlight` class for each searchlight, and set its options with `data-sl-*` attributes. This makes the same three searchlights as the JavaScript above:

```html
<!-- The last one is on top -->
<canvas
    class="searchlight blue"
    data-sl-color="blue"
    data-sl-dia="250"
    data-sl-blur="3"
    data-sl-blend="exclusion"
    data-sl-opacity="0.4"
    data-sl-timing="275"
    hidden
></canvas>
<canvas
    class="searchlight green"
    data-sl-color="rgb(0,255,0)"
    data-sl-dia="200"
    data-sl-blur="4"
    data-sl-blend="difference"
    data-sl-opacity="0.5"
    data-sl-timing="325"
    hidden
></canvas>
<canvas
    class="searchlight red"
    data-sl-color="rgb(255,0,0)"
    data-sl-dia="150"
    data-sl-blur="2"
    data-sl-blend="screen"
    data-sl-opacity="0.8"
    data-sl-timing="400"
    hidden
></canvas>

<script src="./searchlights.js"></script>
<script>
    searchLights()._init()
</script>
```

Include `hidden`, so that the empty canvases don't take up space on the page before the plugin starts, or if it [doesn't run](#reduced-motion). The plugin shows them when they are needed.

To share options between searchlights, or change the plugin's [settings](#settings), put them in an element with a `data-sl` attribute:

```html
<div data-sl data-sl-dia="200" data-sl-leave="center" data-sl-parent="main">
    <canvas class="searchlight" data-sl-color="tomato" hidden></canvas>
    <canvas class="searchlight" data-sl-color="gold" data-sl-dia="120" hidden></canvas>
</div>

<script src="./searchlights.js"></script>
<script>
    searchLights()._init()
</script>
```

Both of these follow the pointer over `<main>`, then drift back to its center. The second is smaller. The wrapper is optional, and can go anywhere on the page. Don't give it a `z-index`, `opacity`, `transform` or `filter`, as they stop the searchlights from blending with the page behind.

If an option is set in more than one place, the first of these is used:

1. The searchlight's own attributes
2. The `options` passed to `_init()`
3. The wrapper
4. The [defaults](#options)

Here is how the two ways compare:

| | With JavaScript | With HTML |
| --- | --- | --- |
| A searchlight | An entry in `aSrchLtElsOpts` | `<canvas class="searchlight" hidden>` |
| An option | `dia: 150` | `data-sl-dia="150"` |
| An option for all of them | `options: { dia: 150 }` | `data-sl-dia="150"` on the wrapper |
| A setting | `sParentEl: 'main'` | `data-sl-parent="main"` on the wrapper |
| Extra classes | `classes: ['red', 'big']` | `class="searchlight red big"` |
| Where it is added | At the start of `sParentEl` | Wherever you put it |
| Which is on top, if they have the same `zindex` | The first | The last |
| [Callbacks](#callbacks) and [methods](#replacing-methods) | Passed to `_init()` | Passed to `_init()`, as they are functions |

If you have canvases in your HTML and also pass `aSrchLtElsOpts`, you get both sets of searchlights.

Other elements with the class, such as an `<img>`, will follow the pointer too, but the plugin won't draw on them.

### Settings

Pass these to `_init()`, or use the HTML name on a [wrapper](#with-html), such as `data-sl-show-hide="false"`. If a setting is in both, the one passed to `_init()` is used.

| Name | In HTML | Value | Default | Description |
| --- | --- | :---: | :---: | --- |
| `bEnableShowHide` | `data-sl-show-hide` | `bool` | `true` | Enables fading out searchlight elements when the pointer exits the parent element. Only applies to those without a [`leave`](#when-the-pointer-leaves) setting: `true` is the same as `'fade'`, and `false` the same as `'stay'`. |
| `bRespectReducedMotion` | `data-sl-respect-reduced-motion` | `bool` | `true` | When `true`, the plugin does not run for visitors who have asked their device for [less motion](#reduced-motion). |
| `bUseInlineStyles` | `data-sl-inline-styles` | `bool` | `true` | When `false`, disables the writing of most inline styles by the plugin. Use if you want to control styles purely in your style sheets. If this flag is `false`, the only inline element styles written will be `transform` (to center the element under the pointer), `left`, `top` and `translate` (to [follow the pointer](#positioning)), an `opacity` of `0` while they fade out, and `transition-duration` and `transition-timing-function` while they drift back to a position (see [`leave`](#when-the-pointer-leaves)). |
| `sTargetClass` | `data-sl-target-class` | `string` | `'.searchlight'` | The class shared by every searchlight in this set, starting with a dot. It is added to those the plugin creates, and used to find those in your HTML. |
| `sParentEl` | `data-sl-parent` | `string` | `'body'` | CSS selector for the DOM element to which programmatically generated searchlight elements will be appended. This element is also the target for `pointer` enter/exit events, meaning by default, the opacity of searchlights goes to `0` on exit and back to the default `opacity` when re-entering. See [`leave`](#when-the-pointer-leaves). |
| `options` | On the wrapper, without `options` | `{object}` | `undefined` | Settings for the searchlights themselves. See [Options](#options). |
| `m` | | `{object}` | | Your own versions of the plugin's [methods](#replacing-methods). |
| `fnPtrEnterCallbk`, `fnPtrMoveCallbk`, `fnPtrLeaveCallbk` | | `function` | | Your own code, to run when the pointer does something. See [Callbacks](#callbacks). |

### Options

Set these in `options` to apply them to every searchlight. To apply them to one, use an entry of `options.aSrchLtElsOpts`, or a `data-sl-*` attribute on its `<canvas>`, such as `data-sl-dia`.

| Name | Value | Default | Description |
| --- | :---: | :---: | --- |
| `color` | `string` | `undefined` | Any CSS color. Without a valid one, searchlights are drawn in black, which can't be seen with the default `screen` blend mode. |
| `dia` | `int` | `100` | The diameter in `px`, or the length of the longest side if it has a `shape`. |
| `blur` | `int` | `3` | How soft the edges are, in `px`. Use `0` for hard edges. |
| `shape` | `string` | `undefined` | SVG path data for the [shape](#shapes). It is a circle if this is not set. |
| `classes` | `array` | `undefined` | Only in an `aSrchLtElsOpts` entry. Extra class names for that searchlight, such as `['red', 'big']`. |
| `blend` | `string` | `'screen'` | Sets the CSS `mix-blend-mode` of searchlight elements. [Full list of blending mode keyword values](https://developer.mozilla.org/en-US/docs/Web/CSS/mix-blend-mode). |
| `opacity` | `float` | `0.8` | Sets the inline CSS `opacity` of searchlight elements. CSS uses values between `0` and `1`. |
| `timing` | `int` | `90` | Sets the inline CSS `transition-duration` of searchlight elements in milliseconds. When setting up custom pointers, use varying `timing` values to create different effects. |
| `easing` | `string` | `'ease-out'` | Sets the inline CSS `transition-timing-function` of searchlight elements. Use a keyword, such as `'linear'`, or your own [easing function](#easing). |
| `zindex` | `int` | `0` | Sets the inline CSS `z-index` of searchlight elements. |
| `leave` | `string` | `undefined` | What searchlight elements do [when the pointer leaves](#when-the-pointer-leaves): `'fade'`, `'stay'`, `'center'`, or any other CSS position, such as `'25% 75%'`. If not set, it depends on `bEnableShowHide`. |
| `drift` | `int` | `2500` | How long searchlight elements take to drift back to their `leave` position, in milliseconds. |
| `driftEasing` | `string` | `'ease-in-out'` | How searchlight elements speed up and slow down as they [drift back](#drifting-back). It can be any CSS [easing function](#easing). |
| `aSrchLtElsOpts` | `array` | red, green and blue | Only in the top-level `options`. Creates one searchlight for each entry. An entry can hold any of these options, and anything missing is taken from the top level. |

### Callbacks

These run after the plugin has done its own work. Each is given the pointer event, and the `searchLights` object.

```javascript
searchLights()._init({
    fnPtrEnterCallbk: function (e, srchLts) {
        console.log('The lights are on', e.clientX, e.clientY)
    },
})
```

| Name | When it runs |
| --- | --- |
| `fnPtrEnterCallbk` | The pointer enters the parent element. |
| `fnPtrMoveCallbk` | The pointer moves within it. This happens many times a second, so keep it quick. |
| `fnPtrLeaveCallbk` | The pointer leaves, or a finger is lifted. |

#### Example: spreading the searchlights out

This uses a callback to arrange any number of searchlights evenly in a ring around the pointer. They will converge on the pointer when it stops moving.

```javascript
const iDistance = 60
let iTimer

// Arrange the searchlights evenly in a ring, this many pixels from the pointer
function spread(iRadius) {
    const nlEls = document.querySelectorAll('.searchlight')
    nlEls.forEach(function (el, i) {
        const fAngle = (i / nlEls.length) * 2 * Math.PI
        const x = Math.cos(fAngle) * iRadius
        const y = Math.sin(fAngle) * iRadius
        // The -50% keeps the ring centered on the pointer
        el.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`
    })
}

searchLights()._init({
    // Runs after the plugin has moved the searchlights to the pointer
    fnPtrMoveCallbk: function () {
        spread(iDistance)
        // Bring them back together once the pointer has been still for 800ms
        clearTimeout(iTimer)
        iTimer = setTimeout(() => spread(0), 800)
    },
})
```

The plugin only sets `transform` once, so the callback is free to change it. See [Positioning](#positioning).

## Public Methods

- `searchLights()._init(oOptions)` — Initializes the plugin, builds/draws `<canvas>` searchlights, and attaches pointer listeners.
- `searchLights()._destroy()` — Removes pointer listeners, searchlight DOM elements, the injected `<style>` tag, and the `mix-blend-mode` class, and resets runtime state.
- `searchLights()._build(els, target)` — Adds elements back to the page after `_destroy()`. By default these are any searchlight elements that were in your HTML, returned to where they were. Provide a `target` (an element or CSS selector) to append them there instead.

`_init()` can be called again, to change something. It clears the `options` and callbacks you passed last time, so include any you still want. Other settings, methods you have replaced, and searchlights in your HTML are kept.

Each of these returns the `searchLights` object, so they can be chained. For example, to turn the plugin off, but leave the canvases in your HTML:

```javascript
const srchLts = searchLights()._init()
srchLts._destroy()._build()
```

To have more than one set of searchlights on a page, give each its own `sTargetClass`, and pass it to `_init()`. Each set uses the [wrapper](#with-html) around its own searchlights, if there is one.

### Replacing methods

The plugin keeps its main functions in an object called `m`, and calls them by name. Pass a function with the same name, and the plugin will call yours instead of its own. The rest stay as they are.

Unlike a [callback](#callbacks), which runs after the plugin has done its work, your method has to do the whole job itself. Names that aren't in the table below are ignored.

For example, this draws each searchlight as a gradient, which the [`shape`](#shapes) option can't do:

```javascript
searchLights()._init({
    m: {
        // Replaces the plugin's own fnDraw, which fills each searchlight with one
        // color. Ours fills it with a gradient: white in the middle, changing to
        // the searchlight's own color at the edge. Called once per searchlight.
        fnDraw: function (ctx, oSettings) {
            const { dia, color } = oSettings
            // The canvas is larger than the searchlight, to leave room for any
            // blur, so draw from the middle
            const iCenter = ctx.canvas.width / 2
            const oGradient = ctx.createRadialGradient(
                iCenter, iCenter, 0,
                iCenter, iCenter, dia / 2
            )
            oGradient.addColorStop(0, 'white')
            oGradient.addColorStop(1, color)

            // The plugin won't draw anything itself now, so draw the circle too
            ctx.fillStyle = oGradient
            ctx.beginPath()
            ctx.arc(iCenter, iCenter, dia / 2, 0, Math.PI * 2)
            ctx.fill()
        },
    },
})
```

`oSettings` holds the settings for that element, including any of your own: `data-sl-hot-sauce` is `oSettings.hotSauce`. Your `fnDraw` replaces all of the plugin's drawing, so `blur` and `shape` do nothing unless you use them yourself.

| Method | What it does |
| --- | --- |
| `fnDraw(ctx, oSettings)` | Draws one searchlight. Runs once for each. `ctx` is its 2D context, or the element itself if it isn't a canvas. |
| `fnCreateCtx(el)` | Sizes a canvas to fit its `dia` and `blur`, and returns its 2D context. |
| `fnCenterOnPtr(el)` | Sets the `left`, `top` and `transform` that center an element on the pointer. |
| `fnFollowPtr(e, nlEls)` | Moves the searchlights to the pointer, and shows them. |
| `fnSrchLtElsShow(nlEls, e, srchLts)` | Fades the searchlights in. |
| `fnSrchLtElsHide(nlEls, e, srchLts)` | Does what each searchlight's [`leave`](#when-the-pointer-leaves) setting asks. |
| `fnCreateSrchLtEls(aSrchLtElsOpts, sTargetClass)` | Creates a canvas for each entry, adds them to the parent element, and returns every searchlight on the page. |
| `fnStringifyClassArray(aClasses, s)` | Turns class names into a string for the `class` attribute. |
| `fnEventsCreate()`, `fnEventsDestroy()` | Add and remove the event listeners. Best left alone: the listeners are private, so your own versions can't add or remove them. |

## Types

`searchlights.js` is written in JavaScript, and the [build](#basic-use) makes types for TypeScript. Editors such as VS Code also use them to suggest options in plain JavaScript. They work with `dist/searchlights.mjs`, as long as the two type files are in the same folder.

```typescript
import searchLights from './searchlights.mjs'
import type { InitOptions } from './types.mjs'

const options: InitOptions = {
    sParentEl: 'main',
    options: { dia: 200, leave: 'center' },
    fnPtrEnterCallbk: function (e, srchLts) {
        console.log(e.clientX, srchLts.sParentEl)
    },
}
searchLights()._init(options)
```

To have mistakes reported in a JavaScript file too, add `// @ts-check` at the top. You can then use the types in comments:

```javascript
// @ts-check
import searchLights from './searchlights.mjs'

/** @type {import('./types.mjs').InitOptions} */
const options = { sParentEl: 'main' }
searchLights()._init(options)
```

A misspelled [setting](#settings) is reported, but a misspelled [option](#options) is not, as you can add options of your own. Options with the wrong kind of value are reported.

These are the most useful types:

| Type | What it describes |
| --- | --- |
| `InitOptions` | Everything you can pass to `_init()` |
| `Options` | The `options` in it, including `aSrchLtElsOpts` |
| `LightEntry` | One entry of `aSrchLtElsOpts` |
| `PointerCallback` | A [callback](#callbacks) |
| `Methods` | The [methods](#replacing-methods) you can replace in `m` |
| `ElSettings` | The `oSettings` passed to `fnDraw` |
| `SearchLights` | The object that `searchLights()` returns |
