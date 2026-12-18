import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Small data-loading helper with loading/error/reload states.
 * The loader is re-created when `deps` change.
 */
export function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [nonce, setNonce] = useState(0)
  const mounted = useRef(true)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps)

  useEffect(() => {
    mounted.current = true
    let active = true
    setState((current) => ({ ...current, loading: true, error: null }))
    Promise.resolve()
      .then(run)
      .then((data) => {
        if (active && mounted.current) setState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (active && mounted.current) setState({ data: null, loading: false, error })
      })
    return () => {
      active = false
      mounted.current = false
    }
  }, [run, nonce])

  const reload = useCallback(() => setNonce((value) => value + 1), [])
  return { ...state, reload, setData: (data) => setState({ data, loading: false, error: null }) }
}
