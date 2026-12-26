// Browsers often ignore download on file: links between opaque origins.
// In a local export frame, serialize this self-contained page before the app starts.
// The Blob belongs to this frame, so it can be saved without a server or a fetch.
const single = document.documentElement.cloneNode(true)
single.querySelector('#atlas-home')?.remove()
single.querySelector('#atlas-link')?.remove()
const link = document.createElement('a')
const body = '<!doctype html>\n' + single.outerHTML
link.href = URL.createObjectURL(new Blob([body], { type: 'text/html;charset=UTF-8' }))
link.download = __NAME__
link.click()
setTimeout(() => URL.revokeObjectURL(link.href), 15000)
