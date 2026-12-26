import { previewServer } from './preview.mjs'

const server = previewServer()
server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () => {
  console.log('无锡漫游 http://127.0.0.1:' + server.address().port + '/')
})
