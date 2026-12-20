import { getSnapshot } from '../utils/snapshot'

export default defineEventHandler(event => {
  setHeader(event, 'Cache-Control', 'no-store')
  return getSnapshot()
})
