'use strict'

const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const nav = $('#menu')
const menuButton = $('#menu-toggle')
const header = $('.site-header')
const hero = $('.hero')
const sculpture = $('.sculpture')
const images = $$('img', sculpture)
const covers = $$('.cover')
const demo = $('#demo')
const reel = $('#reel')
const form = $('#quote')
const result = $('#result')
const reference = $('.reference')
const project = $('.demo-screen')

const setIcon = (button, icon, label) => {
  $('use', button).setAttribute('href', '#i-' + icon)
  button.setAttribute('aria-label', label)
}

function setMenu(open) {
  header.classList.toggle('is-open', open)
  menuButton.setAttribute('aria-expanded', String(open))
  setIcon(menuButton, open ? 'close' : 'menu', open ? 'Cerrar menú' : 'Abrir menú')
}

menuButton.addEventListener('click', event => {
  const opening = !header.classList.contains('is-open')
  setMenu(opening)
  if (opening && event.detail === 0) $('a', nav).focus()
})
document.addEventListener('click', event => {
  if (header.classList.contains('is-open') && (!header.contains(event.target) || event.target.closest('a'))) {
    setMenu(false)
  }
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('is-open')) {
    setMenu(false)
    menuButton.focus()
  }
})
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false)
})
matchMedia('(max-width: 900px)').addEventListener('change', () => setMenu(false))

const clock = $('#clock')
const localTime = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
})
function updateTime() {
  clock.dateTime = clock.textContent = localTime.format(new Date())
}
updateTime()
setInterval(updateTime, 1000)
$('#year').textContent = new Date().getFullYear()

let artIndex = 0
async function switchArt(direction) {
  artIndex = (artIndex + direction + images.length) % images.length
  const next = images[artIndex]
  if (!next.src) next.src = next.dataset.src
  try {
    await next.decode()
  } catch {
    if (!next.naturalWidth) return
  }
  if (images[artIndex] !== next) return
  images.forEach(img => img.classList.toggle('shown', img === next))
  $('#current span:nth-child(2)').textContent = String(artIndex + 1).padStart(2, '0')
  $('.track').style.setProperty('--offset', artIndex * 100 + '%')
}
$$('.gallery button').forEach((button, i) => {
  button.addEventListener('click', () => switchArt(i ? 1 : -1))
})
let touchStart
$('.art').addEventListener('pointerdown', event => {
  touchStart = [event.clientX, event.clientY]
  event.currentTarget.setPointerCapture(event.pointerId)
})
$('.art').addEventListener('pointerup', event => {
  if (!touchStart) return
  const dx = event.clientX - touchStart[0]
  const dy = event.clientY - touchStart[1]
  if (Math.abs(dx) > Math.max(40, Math.abs(dy))) switchArt(dx < 0 ? 1 : -1)
  touchStart = null
})
$('.art').addEventListener('pointercancel', () => { touchStart = null })

const mobile = matchMedia('(max-width: 740px)')
const sections = $$('main > section')
const navLinks = $$('nav a')
let activeSection
let frame
let mouseX = 0
let mouseY = 0
function paint() {
  frame = null
  const y = Math.max(0, window.scrollY)
  const height = window.innerHeight
  const length = Math.max(1, document.documentElement.scrollHeight - height)
  const current = sections.filter(el => el.getBoundingClientRect().top <= height * .33).pop()
  if (activeSection !== current) {
    activeSection = current
    navLinks.forEach(link => {
      if (current && link.hash === '#' + current.id) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    })
  }
  header.classList.toggle('scrolled', y > 24)
  header.style.setProperty('--fraction', Math.min(y / length, 1))
  if (reduced.matches) return
  if (y < hero.offsetHeight + 100) {
    const drift = Math.min(y / height, 1)
    sculpture.style.setProperty('--mx', mouseX * 15 + 'px')
    sculpture.style.setProperty('--my', mouseY * 12 + 'px')
    sculpture.style.setProperty('--drift', drift * (mobile.matches ? 0 : Math.min(height * .12, 96)) + 'px')
    sculpture.style.setProperty('--spin', (drift * (mobile.matches ? 16 : 31) + mouseX * 4) + 'deg')
  }
  for (const cover of covers) {
    const bounds = cover.getBoundingClientRect()
    if (bounds.top < height && bounds.bottom > 0) {
      const relative = (height - bounds.top) / (height + bounds.height)
      cover.style.setProperty('--offset-y', (relative - .5) * 12 + '%')
    }
  }
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(paint)
}
hero.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduced.matches) return
  mouseX = (event.clientX / innerWidth - .5) * 2
  mouseY = (event.clientY / innerHeight - .5) * 2
  schedule()
})
hero.addEventListener('pointerleave', () => {
  mouseX = mouseY = 0
  schedule()
})
window.addEventListener('scroll', schedule, { passive: true })
window.addEventListener('resize', schedule)
document.addEventListener('toggle', schedule, true)
reduced.addEventListener('change', () => {
  sculpture.removeAttribute('style')
  covers.forEach(cover => cover.style.removeProperty('--offset-y'))
  schedule()
})
if ('IntersectionObserver' in window && !reduced.matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('arrive')
      reveal.unobserve(entry.target)
    }
  }, { rootMargin: '0px 0px -6% 0px' })
  $$('.project, .split-title, .section-top').forEach(section => reveal.observe(section))
}

document.fonts.ready.then(schedule)
paint()

for (const dialog of [demo, reel]) {
  $('.close', dialog).addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  })
}

const film = $('.film')
const scrub = $('.playback input')
const playback = $('#playback-toggle')
const duration = Number(scrub.max)
let playFrame, position = 0, playOrigin
const shots = [
  [0, 'hero', 'HIRO Studio', 'Diseño web<br>con carácter.', ''],
  [3000, 'project0', 'Web corporativa', 'Bruma', 'bruma'],
  [7000, 'project1', 'Tienda virtual', 'Origen', 'origen'],
  [11000, 'project2', 'Landing page', 'Cumbre', 'cumbre'],
  [15000, 'shape1', 'Medellín, Colombia', 'HIRO Studio', '']
]
function showFrame(time) {
  position = Math.min(time, duration)
  scrub.value = position
  const seconds = Math.floor(position / 1000)
  $('.counter').textContent = '0:' + ('0' + seconds).slice(-2) + ' / 0:18'
  scrub.setAttribute('aria-valuetext', seconds + ' de 18 segundos')
  const sequence = Array.from(film.children)
  sequence.forEach((shot, i) => {
    const start = shots[i][0]
    const end = shots[i + 1]?.[0] ?? duration
    const progress = (position - start) / (end - start)
    const visible = progress >= 0 && (progress < 1 || i === shots.length - 1)
    shot.hidden = !visible
    if (!visible) return
    const cut = Math.min(1, (position - start) / 300, (end - position) / 290)
    shot.style.opacity = reduced.matches || i === 0 && progress < .2 ||
      i === shots.length - 1 && progress > .8 ? 1 : cut
    $('img', shot).style.transform = reduced.matches ? 'none' : 'scale(' + (1.01 + .14 * progress) + ')'
    $('p', shot).style.transform = reduced.matches ? 'none' : 'translateY(' + 30 * (1 - Math.min(progress * 3, 1)) ** 3 + 'px)'
  })
}
function pauseFilm() {
  cancelAnimationFrame(playFrame)
  playFrame = null
  setIcon(playback, 'play', position >= duration ? 'Volver a reproducir' : 'Reproducir')
}
function playFilm() {
  if (position >= duration) position = 0
  playOrigin = performance.now() - position
  setIcon(playback, 'pause', 'Pausar')
  function tick(now) {
    showFrame(Math.max(0, now - playOrigin))
    if (position >= duration) pauseFilm()
    else playFrame = requestAnimationFrame(tick)
  }
  tick(performance.now())
}
$('#play-reel').addEventListener('click', () => {
  if (!film.childElementCount) {
    film.innerHTML = shots.map(([, image, label, text, style]) =>
      `<div class="shot ${style}"><img src="studio/${image}.webp" alt=""><p><small>${label}</small>${text}</p></div>`
    ).join('')
  }
  position = 0
  reel.showModal()
  playFilm()
})
playback.addEventListener('click', () => playFrame ? pauseFilm() : playFilm())
scrub.addEventListener('input', () => {
  showFrame(Number(scrub.value))
  playOrigin = performance.now() - position
})
reel.addEventListener('close', pauseFilm)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && reel.open) pauseFilm()
})

const money = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 0
})
const stepper = (name, max, callback) => {
  let count = 1
  const [minus, plus] = $$('.stepper button', project)
  function change(delta) {
    count = Math.max(1, Math.min(count + delta, max))
    minus.disabled = count === 1
    plus.disabled = count === max
    $('output', project).textContent = count
    callback(count)
  }
  minus.addEventListener('click', () => change(-1))
  plus.addEventListener('click', () => change(1))
  $('.stepper', project).setAttribute('aria-label', name)
  change(0)
}
const quantity = `<span class="stepper" role="group">
  <button type="button" aria-label="Restar uno">−</button><output>1</output>
  <button type="button" aria-label="Sumar uno">+</button>
</span>`
const experiences = {
  bruma: {
    title: 'Bruma', service: 'Web corporativa',
    content: `<div class="kicker">Arquitectura residencial</div><h3>Casa Oliva</h3>
      <p>Un refugio frente al mar. Recorre el proyecto a través de sus detalles.</p>
      <div class="tabs" role="group" aria-label="Espacios de Casa Oliva">
        <button type="button">Fachada</button><button type="button">Arco</button><button type="button">Jardín</button>
      </div>
      <p class="description" aria-live="polite"></p>
      <div class="fact"><span>Superficie construida</span><b>186 m²</b></div>
      <div class="fact"><span>Materiales</span><b>Cal y piedra</b></div>`,
    start() {
      const areas = [
        ['La fachada de cal refleja la luz. La entrada, al fondo del patio, queda a la sombra por la tarde.', '72% center', 'center', 1],
        ['El arco conecta el patio con la sala y enmarca una zona de descanso a la sombra.', '55% center', '60% 48%', 1.78],
        ['El olivo da sombra al camino de piedra y deja libre la vista desde la terraza hacia el mar.', '100% center', '97% 52%', 1.58]
      ]
      const buttons = $$('.tabs button', project)
      buttons.forEach((button, index) => button.addEventListener('click', () => {
        buttons.forEach(tab => tab.setAttribute('aria-pressed', String(button === tab)))
        const [description, position, origin, scale] = areas[index]
        $('.description', project).textContent = description
        const photo = $('.demo-photo img', project)
        photo.style.objectPosition = position
        photo.style.transformOrigin = origin
        photo.style.transform = 'scale(' + scale + ')'
      }))
      buttons[0].click()
    }
  },
  origen: {
    title: 'Origen', service: 'Tienda virtual',
    content: `<div class="kicker">Café de especialidad · 340 g</div><h3>Cosecha de altura</h3>
      <p class="notes" aria-live="polite"></p>
      <div class="field-pair">
        <label>Origen<span class="select"><select class="blend"><option>Huila</option><option>Antioquia</option></select></span></label>
        <label>Presentación<span class="select"><select class="grind"><option>En grano</option><option>Molido fino</option><option>Molido medio</option><option>Molido grueso</option></select></span></label>
      </div>
      <div class="total">${quantity}<strong aria-live="polite"></strong></div>
      <button class="btn order" type="button">Agregar al carrito</button>
      <p class="receipt" role="status"></p>`,
    start() {
      const blend = $('.blend', project)
      const grind = $('.grind', project)
      const receipt = $('.receipt', project)
      const cart = new Map()
      let amount, total
      function update(count) {
        amount = count
        const classic = blend.selectedIndex === 0
        $('.notes', project).textContent = classic ? 'Notas de panela y naranja. Tueste medio.' : 'Cacao y avellanas. Tueste medio oscuro.'
        total = (classic ? 38000 : 42000) * count
        $('.total strong', project).textContent = money.format(total)
      }
      stepper('Bolsas de café', 12, update)
      blend.addEventListener('change', () => update(amount))
      $('.order', project).addEventListener('click', () => {
        const key = blend.value + ' · ' + grind.value.toLowerCase()
        const previous = cart.get(key) || { count: 0, cost: 0 }
        cart.set(key, { count: amount + previous.count, cost: total + previous.cost })
        let sum = 0
        receipt.replaceChildren()
        for (const [label, line] of cart) {
          sum += line.cost
          receipt.append(line.count + ' × ' + label, document.createElement('br'))
        }
        const reset = document.createElement('button')
        reset.className = 'clear'
        reset.textContent = 'Vaciar carrito'
        reset.onclick = () => { cart.clear(); receipt.replaceChildren(); $('.order', project).focus() }
        receipt.append('Total: ' + money.format(sum) + ' COP', document.createElement('br'), reset)
      })
    }
  },
  cumbre: {
    title: 'Cumbre', service: 'Landing page',
    content: `<div class="kicker">Senderismo guiado</div><h3>Elige tu ruta</h3>
      <p class="notes" aria-live="polite"></p>
      <div class="field-pair">
        <label>Recorrido<span class="select"><select class="route"><option>Mirador</option><option>Alto del Sol</option></select></span></label>
        <label>Salida<span class="select"><select class="day"></select></span></label>
      </div>
      <div class="total">${quantity}<strong aria-live="polite"></strong></div>
      <button class="btn order" type="button">Ver plan de salida</button>
      <p class="receipt" role="status"></p>`,
    start() {
      const route = $('.route', project)
      const day = $('.day', project)
      const receipt = $('.receipt', project)
      let people
      const date = new Date()
      const saturday = 6 - date.getDay() || 7
      for (let i = 0; i < 3; i++) {
        const trip = new Date(date.getFullYear(), date.getMonth(), date.getDate() + saturday + i * 7)
        const label = trip.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', weekday: 'short' })
        day.add(new Option(label, label))
      }
      function update(count) {
        receipt.textContent = ''
        people = count
        $('.notes', project).textContent = route.selectedIndex === 0 ?
          '5 km · 3 horas · Nivel inicial · Sale a las 8 a. m.' : '12 km · 6 horas · Nivel alto · Sale a las 6 a. m.'
        $('.total strong', project).textContent = count === 1 ? '1 persona' : count + ' personas'
      }
      stepper('Caminantes', 8, update)
      route.addEventListener('change', () => update(people))
      day.addEventListener('change', () => update(people))
      $('.order', project).addEventListener('click', () => {
        receipt.textContent = route.value + ' · ' + day.value + ' · ' + $('.total strong', project).textContent +
          '. Encuentro en el centro de visitantes ' + (route.selectedIndex === 0 ? 'a las 7:45 a. m.' : 'a las 5:45 a. m.') + ' Incluye guía y refrigerio.'
      })
    }
  }
}

function openProject(slug) {
  const experience = experiences[slug]
  const picture = $('.' + slug + ' .cover img')
  $('#demo-title').textContent = 'Demo · ' + experience.title
  project.className = 'demo-screen ' + slug
  project.innerHTML = `<div class="demo-photo"><img src="${picture.getAttribute('src')}" alt="${picture.alt}">
    <strong>${experience.title}</strong></div><div class="demo-content">${experience.content}</div>`
  experience.start()
  const quoteLink = $('.demo-footer a', demo)
  quoteLink.onclick = () => {
    demo.close()
    selectService(experience.service, experience.title)
  }
  demo.showModal()
  demo.scrollTop = 0
}
$$('[data-open]').forEach(button => {
  button.addEventListener('click', () => openProject(button.dataset.open))
})

const service = form.elements.service
const summary = $('textarea', result)
const statusLine = $('#status')
const share = $('#share')
const { phone, email } = form.dataset
function resetSummary() {
  result.hidden = true
  $('button[type=submit]', form).hidden = false
  share.removeAttribute('href')
  statusLine.textContent = ''
  summary.value = ''
}
function selectService(name, title = '') {
  service.value = name
  reference.hidden = !title
  $('b', reference).textContent = title
  resetSummary()
}
$('.reference button').addEventListener('click', () => selectService(service.value))
service.addEventListener('change', () => selectService(service.value))
$$('[data-service]').forEach(link => {
  link.addEventListener('click', () => selectService(link.dataset.service))
})
form.addEventListener('input', event => {
  event.target.setCustomValidity?.('')
  resetSummary()
})
form.addEventListener('submit', event => {
  event.preventDefault()
  for (const field of [form.elements.brand, form.elements.goal]) {
    if (!field.value.trim()) {
      field.setCustomValidity('Escribe algo más que espacios.')
      field.reportValidity()
      return
    }
  }
  const data = new FormData(form)
  const features = data.getAll('feature')
  summary.value = [
    'Hola, HIRO. Quiero cotizar una página para ' + data.get('brand').trim().replace(/[.]+$/, '') + '.',
    'Tipo de página: ' + data.get('service'),
    !reference.hidden && 'Me gustó la demo de ' + $('b', reference).textContent + '.',
    features.length && 'Funciones: ' + features.join(', '),
    'Objetivo: ' + data.get('goal').trim()
  ].filter(Boolean).join('\n')
  const message = encodeURIComponent(summary.value)
  share.href = !phone && email ? 'mailto:' + email + '?subject=Cotizaci%C3%B3n%20web&body=' + message :
    'https://wa.me/' + phone + '?text=' + message
  share.textContent = phone ? 'Abrir WhatsApp' : email ? 'Abrir correo' : 'Compartir por WhatsApp'
  $('#share-note').textContent = phone || email ?
    'Confirma el envío en tu aplicación. También puedes editar los campos anteriores.' :
    'Elige el contacto de HIRO en WhatsApp y confirma el envío. Todavía no se ha enviado nada.'
  result.hidden = false
  $('button[type=submit]', form).hidden = true
  summary.focus({ preventScroll: true })
  result.scrollIntoView({ block: 'nearest' })
})
$('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(summary.value)
    statusLine.textContent = 'Solicitud copiada.'
  } catch {
    summary.focus()
    summary.select()
    statusLine.textContent = 'Seleccionamos el texto para que puedas copiarlo desde tu dispositivo.'
  }
})

