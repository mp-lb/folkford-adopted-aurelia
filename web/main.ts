import { folkford } from './folkford'
import { markup } from './interface'
import { notices } from './notices'
import css from './src/game.css'
import { startGame } from './src/main.js'

folkford.loading.start('Aurelia')
try {
  const canvas = document.querySelector('canvas') ?? document.body.appendChild(document.createElement('canvas'))
  canvas.id = 'world'
  canvas.setAttribute('aria-label', 'Aurelia Island')
  document.body.dataset.mode = 'title'
  document.head.appendChild(document.createElement('style')).textContent = css
  canvas.insertAdjacentHTML('afterend', markup)
  document.getElementById('licenses')!.textContent = notices
  startGame()
} catch (error) {
  folkford.loading.complete()
  throw error
}
