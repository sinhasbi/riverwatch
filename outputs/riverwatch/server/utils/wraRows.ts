export type WraRow = Record<string, unknown>

const baseUrl = 'https://opendata.wra.gov.tw/api/v2/'
const resources = {
  water: '73c4c3de-4045-4765-abeb-89f9f9cd5ff0',
  station: 'c4acc691-7416-40ca-9464-292c0c00da92',
  rain: '01a17b56-ba21-72cd-ae77-3d058fe5680f',
}

function isRow(value: unknown): value is WraRow {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export async function fetchWraRows(resource: keyof typeof resources, timeoutMs = 9500): Promise<WraRow[]> {
  const startedAt = Date.now()
  const response = await $fetch.raw<string>(baseUrl + resources[resource], {
    query: { format: 'JSON', limit: 10000 },
    responseType: 'text',
    signal: AbortSignal.timeout(timeoutMs),
    retry: 0,
    ignoreResponseError: true,
  }).catch((error: unknown) => {
    console.warn('[WRA] Request failed', {
      resource,
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : String(error),
    })
    throw new Error(`WRA ${resource} request failed`, { cause: error })
  })

  const body = response._data?.trim() ?? ''
  let data: unknown
  if (response.ok && body) {
    try {
      data = JSON.parse(body)
    } catch {
      // Keep malformed or truncated JSON out of the cache.
    }
  }
  const rows = Array.isArray(data) ? data.filter(isRow) : []

  if (!response.ok || !rows.length) {
    const reason = !response.ok ? 'http_error'
      : !body ? 'empty_body'
      : data === undefined ? 'invalid_json'
      : 'no_valid_rows'
    console.warn('[WRA] Invalid response', {
      resource,
      reason,
      status: response.status,
      contentType: response.headers.get('content-type'),
      contentLength: response.headers.get('content-length'),
      bodyChars: body.length,
      supportId: body.match(/Your support ID is:\s*(\d{1,32})\b/i)?.[1],
      durationMs: Date.now() - startedAt,
    })
    throw new Error(`WRA ${resource}: ${reason}`)
  }

  return rows
}
