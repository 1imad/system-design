import { Children, cloneElement, isValidElement } from 'react'
import {
  LuBlocks, LuBrain, LuClapperboard, LuEye, LuGlobe, LuLightbulb, LuMap, LuMic,
  LuPuzzle, LuScale, LuTarget, LuTriangleAlert, LuZap,
} from 'react-icons/lu'

/** Emoji the lessons use as section markers, and the icon each one becomes. */
const EMOJI_ICONS = {
  '🎬': LuClapperboard,
  '⚡': LuZap,
  '🧩': LuPuzzle,
  '🧠': LuBrain,
  '🤔': LuLightbulb,
  '🎤': LuMic,
  '🗺': LuMap,
  '🎯': LuTarget,
  '⚖': LuScale,
  '🌍': LuGlobe,
  '🧱': LuBlocks,
  '👀': LuEye,
  '🚧': LuTriangleAlert,
}

// Matches one of the emoji above at the start of a string, with an optional variation selector and space.
const LEADING = new RegExp('^\\s*(' + Object.keys(EMOJI_ICONS).join('|') + ')\\uFE0F?\\s*', 'u')

/**
 * Replace a leading marker emoji in the first text of `children` with its icon.
 * Looks one level into nested elements, so "<b>🧠 Check yourself</b>" works too.
 */
export function iconize(children) {
  let done = false
  const walk = (nodes, depth) =>
    Children.map(nodes, (child) => {
      if (done) return child
      if (typeof child === 'string') {
        done = true
        const m = child.match(LEADING)
        if (!m) return child
        const Icon = EMOJI_ICONS[m[1]]
        return (
          <>
            <Icon className="inline-icon" aria-hidden="true" />
            {child.slice(m[0].length)}
          </>
        )
      }
      if (depth < 2 && isValidElement(child) && child.props.children != null)
        return cloneElement(child, undefined, walk(child.props.children, depth + 1))
      if (child != null && child !== false) done = true
      return child
    })
  return walk(children, 0)
}
