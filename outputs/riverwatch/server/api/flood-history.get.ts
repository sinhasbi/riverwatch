import { getFloodArchive } from '../utils/floodArchive'

export default defineEventHandler(async event => {
  const archive = await getFloodArchive()
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  return archive
})
