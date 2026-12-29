import type { Config } from '@netlify/functions'
import { metrics } from '@/lib/metrics'
import { getClient } from '@/lib/supabase/server-client'

export default async function handler() {
  const supabase = getClient()

  const { data, error } = await supabase
    .from('shops')
    .select('neighborhood')
    .eq('permanently_closed', false)

  if (error || !data) return

  const counts = data.reduce<Record<string, number>>((acc, { neighborhood }) => {
    if (neighborhood) acc[neighborhood] = (acc[neighborhood] ?? 0) + 1
    return acc
  }, {})

  for (const [neighborhood, count] of Object.entries(counts)) {
    metrics.shopsPerNeighborhood(neighborhood, count)
  }
}

export const config: Config = {
  schedule: '0 0 * * *',
}
