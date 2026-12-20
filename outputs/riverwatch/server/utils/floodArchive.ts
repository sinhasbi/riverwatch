const archiveUrl = 'https://opendata.wra.gov.tw/cloud/HistoricalFloodingArea/210-%E6%AD%B7%E5%B9%B4%E9%A2%B1%E9%A2%A8%E6%B7%B9%E6%B0%B4%E7%AF%84%E5%9C%8D.kml'

export const getFloodArchive = defineCachedFunction(async () => {
  const response = await $fetch.raw<string>(archiveUrl, {
    responseType: 'text',
    signal: AbortSignal.timeout(15000),
    retry: 0,
  }).catch((error: unknown) => {
    console.warn('[FloodHistory] Fetch failed', error)
    throw createError({ statusCode: 502, statusMessage: 'Flood history unavailable' })
  })

  const archive = response._data
  if (!archive || !/<kml\b/.test(archive) || !/<\/kml>\s*$/.test(archive) || !/<Placemark\b/.test(archive)) {
    console.warn('[FloodHistory] Invalid KML', { status: response.status, length: archive?.length })
    throw createError({ statusCode: 502, statusMessage: 'Invalid flood history' })
  }

  return archive
}, {
  name: 'flood-history',
  maxAge: 3600,
  swr: false,
})
