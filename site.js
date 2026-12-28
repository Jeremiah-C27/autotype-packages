const screenshot = document.querySelector('#screenshot')
const views = document.querySelectorAll('[data-view]')
const theme = document.querySelector('#theme')
let view = 'editor'
let mode = 'dark'

function showScreenshot() {
  for (const button of views) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view))
  }
  screenshot.src = view + '-' + mode + '.png'
  screenshot.alt = view === 'editor'
    ? 'Autotype editor with a prepared message and a 2.5 second delay in ' + mode + ' mode'
    : 'Shortcut settings for Start and Stop in ' + mode + ' mode'
  theme.title = 'Show ' + (mode === 'dark' ? 'light' : 'dark') + ' screenshot'
  theme.setAttribute('aria-label', theme.title)
}

for (const button of views) {
  button.addEventListener('click', () => {
    view = button.dataset.view
    showScreenshot()
  })
}
theme.addEventListener('click', () => {
  mode = mode === 'dark' ? 'light' : 'dark'
  showScreenshot()
})
document.querySelector('figcaption').hidden = false

for (const command of document.querySelectorAll('.command')) {
  const copy = document.createElement('button')
  const code = command.querySelector('code')
  copy.type = 'button'
  copy.textContent = 'Copy'
  copy.setAttribute('aria-live', 'polite')
  let reset
  copy.addEventListener('click', async () => {
    clearTimeout(reset)
    try {
      await navigator.clipboard.writeText(code.textContent)
      copy.textContent = 'Copied'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      copy.textContent = 'Selected'
    }
    reset = setTimeout(() => { copy.textContent = 'Copy' }, 2200)
  })
  command.append(copy)
}
