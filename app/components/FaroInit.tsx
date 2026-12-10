'use client'

import { useEffect } from 'react'
import { setFaro } from '@/lib/faro'

const FARO_IDLE_TIMEOUT_MS = 4000

function scheduleFaro(load: () => void) {
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(load, { timeout: FARO_IDLE_TIMEOUT_MS })
    return () => window.cancelIdleCallback(handle)
  }

  const handle = window.setTimeout(load, FARO_IDLE_TIMEOUT_MS)
  return () => window.clearTimeout(handle)
}

export function FaroInit() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return

    let cancelled = false
    let cancelScheduledLoad: (() => void) | undefined

    const loadFaro = () => {
      if (cancelled) return
      Promise.all([import('@grafana/faro-web-sdk'), import('@grafana/faro-web-tracing')]).then(
        ([{ getWebInstrumentations, initializeFaro }, { TracingInstrumentation }]) => {
          if (cancelled) return
          setFaro(
            initializeFaro({
              url: 'https://faro-collector-prod-us-east-2.grafana.net/collect/8844f973079025ab519a2686d969081b',
              app: {
                name: 'pgh-coffee',
                version: '1.0.0',
                environment: 'production',
              },
              instrumentations: [...getWebInstrumentations(), new TracingInstrumentation()],
            }),
          )
        },
      )
    }

    const schedule = () => {
      cancelScheduledLoad = scheduleFaro(loadFaro)
    }

    if (document.readyState === 'complete') {
      schedule()
    } else {
      window.addEventListener('load', schedule, { once: true })
    }

    return () => {
      cancelled = true
      window.removeEventListener('load', schedule)
      cancelScheduledLoad?.()
    }
  }, [])

  return null
}
