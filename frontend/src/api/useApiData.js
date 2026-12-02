import { useCallback, useEffect, useRef, useState } from 'react'
import { toApiError } from './errors'

// loads data on mount (and whenever `load` changes) and exposes { data, error, loading, reload };
// `load` must be stable, e.g. a module function or a useCallback keyed on its parameters
export function useApiData(load) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const latestRequest = useRef(0)

  // only sets state when the request settles, never synchronously inside the effect
  const fetchData = useCallback(() => {
    const requestId = ++latestRequest.current
    // a slower, older response (e.g. page 2 arriving after page 3) must not overwrite the newer one
    const isLatest = () => requestId === latestRequest.current
    return load().then(
      (data) => isLatest() && setState({ data, error: null, loading: false }),
      (error) => isLatest() && setState({ data: null, error: toApiError(error), loading: false }),
    )
  }, [load])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // the returned promise settles once the new data (or error) is in state
  function reload() {
    setState((previous) => ({ ...previous, loading: true, error: null }))
    return fetchData()
  }

  return { ...state, reload }
}
