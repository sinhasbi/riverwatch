const archiveUrl = 'https://opendata.wra.gov.tw/cloud/HistoricalFloodingArea/210-%E6%AD%B7%E5%B9%B4%E9%A2%B1%E9%A2%A8%E6%B7%B9%E6%B0%B4%E7%AF%84%E5%9C%8D.kml'

const fetchArchive = defineCachedFunction(
  async () => {
    const response = await $fetch.raw<string>(archiveUrl, {
      responseType: 'text',
      timeout: 15000,
      retry: 0,
    }).catch((error) => {
      console.error('[FloodHistory] Fetch failed', error)

      throw createError({
        statusCode: 502,
        statusMessage: 'Flood history unavailable',
      })
    })

    const archive = response._data

    console.info('[FloodHistory] Upstream response', {
      status: response.status,
      contentType: response.headers.get('content-type'),
      length: archive?.length,
      preview: archive?.slice(0, 500),
    })

    if (!archive || !/<kml\b/.test(archive)) {
      console.error('[FloodHistory] Invalid KML')

      throw createError({
        statusCode: 502,
        statusMessage: 'Invalid flood history',
      })
    }

    return archive
  },
  {
    name: 'flood-history',
    maxAge: 3600,
    swr: false,
  },
)

export default defineEventHandler(async (event) => {
  const archive = await fetchArchive()

  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')

  return archive
})