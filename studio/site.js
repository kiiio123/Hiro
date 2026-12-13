const form = document.querySelector('form')
const result = document.querySelector('#result')
const send = document.querySelector('#send')
const summary = result.querySelector('textarea')
const statusLine = result.querySelector('p')
const {phone, email} = form.dataset
document.querySelectorAll('[data-service]').forEach(link => {
  link.onclick = () => {
    form.elements.service.value = link.dataset.service
    result.hidden = true
  }
})
form.oninput = () => { result.hidden = true }
form.onsubmit = event => {
  event.preventDefault()
  const {brand, service, goal} = Object.fromEntries(new FormData(form))
  summary.value = 'Hola, Hiro. Quisiera cotizar una web para ' + brand.trim() + '.\nTipo: ' + service + '\nObjetivo: ' + goal.trim()
  const body = encodeURIComponent(summary.value)
  send.href = phone ? 'https://wa.me/' + phone + '?text=' + body :
    email ? 'mailto:' + email + '?subject=Cotización%20web&body=' + body : 'https://wa.me/?text=' + body
  send.textContent = phone ? 'Abrir WhatsApp ↗' : email ? 'Abrir correo ↗' : 'Compartir por WhatsApp ↗'
  statusLine.textContent = phone || email ? 'Revisa el mensaje y confirma el envío en tu aplicación.' : 'Elige el contacto de Hiro en WhatsApp. La solicitud todavía no se ha enviado.'
  result.hidden = false
  summary.focus()
  result.scrollIntoView({block:'nearest'})
}
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const images = Array.from(document.images)
let pending = false
function paint() {
  pending = false
  for (const image of images) {
    const rect = image.parentElement.getBoundingClientRect()
    const progress = (innerHeight - rect.top) / (innerHeight + rect.height)
    const offset = image.closest('.hero') ? Math.min(8,scrollY / innerHeight * 12) : Math.max(-8,Math.min(8,(progress - .5)*16))
    image.style.transform = motion.matches ? '' : 'translate3d(0,' + offset + '%,0)'
  }
}
function schedule() {
  if (!pending) requestAnimationFrame(paint)
  pending = true
}
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',schedule)
motion.addEventListener('change',schedule)
paint()
