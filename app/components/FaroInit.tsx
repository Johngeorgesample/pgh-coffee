'use client'

import { useEffect } from 'react'
import { setFaro } from '@/lib/faro'

const FARO_IDLE_TIMEOUT_MS = 4000

export function FaroInit() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return

    let cancelled = false
    let idleHandle: number | undefined
    let timerHandle: number | undefined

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
      if (typeof window.requestIdleCallback === 'function') {
        idleHandle = window.requestIdleCallback(loadFaro, { timeout: FARO_IDLE_TIMEOUT_MS })
      } else {
        timerHandle = window.setTimeout(loadFaro, FARO_IDLE_TIMEOUT_MS)
      }
    }

    if (document.readyState === 'complete') {
      schedule()
    } else {
      window.addEventListener('load', schedule, { once: true })
    }

    return () => {
      cancelled = true
      window.removeEventListener('load', schedule)
      if (idleHandle !== undefined) window.cancelIdleCallback?.(idleHandle)
      if (timerHandle !== undefined) window.clearTimeout(timerHandle)
    }
  }, [])

  return null
}
