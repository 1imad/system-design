import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const KEY = 'system-design-lms:progress:v1'
const empty = { completed: {}, visited: {}, quiz: {}, last: null, theme: null }

function load() {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return { ...empty }
  }
}

const Ctx = createContext(null)

export function ProgressProvider({ children }) {
  const [state, setState] = useState(load)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (e) => e.key === KEY && setState(load())
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const update = useCallback((fn) => setState((s) => fn(structuredClone(s))), [])

  const api = {
    state,
    isDone: (p) => !!state.completed[p],
    toggleDone: (p) =>
      update((s) => {
        if (s.completed[p]) delete s.completed[p]
        else s.completed[p] = Date.now()
        return s
      }),
    markDone: (p) => update((s) => ((s.completed[p] ||= Date.now()), s)),
    visit: (p) => update((s) => ((s.visited[p] = Date.now()), (s.last = p), s)),
    rate: (p, question, value) =>
      update((s) => {
        s.quiz[p] ||= {}
        if (s.quiz[p][question] === value) delete s.quiz[p][question]
        else s.quiz[p][question] = value
        return s
      }),
    rating: (p, question) => state.quiz[p]?.[question],
    setTheme: (t) => update((s) => ((s.theme = t), s)),
    reset: () => setState({ ...empty, theme: state.theme }),
    importJson: (obj) => setState({ ...empty, ...obj }),
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export const useProgress = () => useContext(Ctx)
