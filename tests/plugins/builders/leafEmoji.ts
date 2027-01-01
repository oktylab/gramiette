////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const LEAF_EMOJI = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="emoji leaf">
<style>
.leaf { --loop: 4s; --time: calc(var(--loop) * var(--emoji-tempo)) }
.leaf-stem { fill: #336600; animation: leaf-stem-grow var(--time) linear }
.leaf-tip { transform-origin: 50px 90px; animation: leaf-tip-sway var(--time) linear, leaf-tip-dye var(--time) linear }
.leaf-drop { opacity: 0; animation: leaf-drop-fall var(--time) steps(1, end) }
.leaf-shade { fill: url(#leaf-light) }
.leaf-glow { fill: url(#leaf-dew) }
@keyframes leaf-stem-grow {
0%{d:path("M0 0h10v20Z")}
50%,100%{d:path("M0 0h30v40Z")}
}
@keyframes leaf-tip-sway {
0%,100%{rotate:0deg}
50%{rotate:20deg}
}
@keyframes leaf-tip-dye {
0%{fill:#ffffff}
100%{fill:#000000}
}
@keyframes leaf-drop-fall {
0%{opacity:0}
50%,100%{opacity:1;translate:5px 7px}
}
</style>
<defs><linearGradient id="leaf-light"><stop offset="0"/></linearGradient><linearGradient id="leaf-dew"><stop offset="0"/></linearGradient></defs>
<path class="leaf-stem" d="M0 0h10v20Z"/><path class="leaf-tip" d="M1 1Z"/><path class="leaf-shade" d="M2 2Z"/><g class="leaf-drop"><path class="leaf-glow" d="M3 3Z"/></g>
</svg>`
