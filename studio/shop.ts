'use strict';

(() => {
  type Bag = Record<string, number>
  type Product = {
    id: string
    name: string
    price: number
    row: HTMLElement
    buy: HTMLButtonElement
  }
  type Line = Product & { quantity: number }

  const get = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document): T => {
    const result = root.querySelector<T>(selector)
    if (!result) throw new Error('Missing shop control ' + selector)
    return result
  }

  const products: Product[] = Array.from(document.querySelectorAll<HTMLElement>('[data-price]'), card => ({
    id: card.id,
    name: get('h2', card).innerText,
    price: Number(card.dataset.price),
    row: get('[data-id="' + card.id + '"]'),
    buy: get<HTMLButtonElement>('.buy', card)
  }))
  const cart = get<HTMLDialogElement>('#cart')
  const items = get('#items')
  const review = get('#review')
  const customer = get<HTMLInputElement>('#customer')
  const idea = get<HTMLTextAreaElement>('#idea')
  const message = get<HTMLTextAreaElement>('#message')
  const mail = get<HTMLAnchorElement>('#mail')
  const storageKey = 'hiro.shop.v1'
  const money = (value: number) => '$' + value.toLocaleString('es-CO') + ' COP'
  const limit = 9

  function restore(): Bag {
    const result: Bag = {}
    let stored: Bag
    try {
      stored = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}
    } catch {
      stored = {}
    }
    for (const {id} of products) {
      const number = stored[id]
      result[id] = Number.isInteger(number) && number >= 1 && number <= limit ? number : 0
    }
    return result
  }
  let bag = restore()
  const lines = (): Line[] => products
    .filter(item => bag[item.id] > 0)
    .map(item => ({...item, quantity: bag[item.id]}))

  function subtotal(entries: Line[]): number {
    return entries.reduce((sum, item) => sum + item.price * item.quantity, 0)
  }

  function refresh() {
    const selected = lines()
    const count = selected.reduce((sum, line) => sum + line.quantity, 0)
    get('#count').textContent = String(count)
    get('#empty').hidden = count > 0
    items.hidden = !count
    review.hidden = true
    get('#cart-title').textContent = 'Tu carrito'
    get('#copied').textContent = ''
    mail.removeAttribute('href')
    message.value = ''
    get('#amount').textContent = money(subtotal(selected))
    for (const {id, name, price, row, buy} of products) {
      const qty = bag[id]
      row.hidden = !qty
      get('output', row).textContent = String(qty)
      get<HTMLButtonElement>('[data-minus]', row).disabled = qty <= 1
      get<HTMLButtonElement>('[data-plus]', row).disabled = qty >= limit
      get('.subtotal', row).textContent = money(price * qty)
      get('span', buy).textContent = qty ? 'Ver carrito (' + qty + ')' : 'Agregar al carrito'
      buy.setAttribute('aria-label', qty ? 'Ver ' + name + ' en el carrito' : 'Agregar ' + name + ' al carrito')
    }
  }

  function change(id: string, value: number) {
    bag[id] = Math.min(limit, Math.max(0, value))
    try { localStorage.setItem(storageKey, JSON.stringify(bag)) } catch { /* In-memory cart */ }
    refresh()
  }
  function show() {
    cart.showModal()
    cart.scrollTop = 0
  }

  for (const {id, row, buy} of products) {
    buy.addEventListener('click', () => {
      if (!bag[id]) change(id, 1)
      show()
    })
    get('[data-plus]', row).addEventListener('click', () => change(id, bag[id] + 1))
    get('[data-minus]', row).addEventListener('click', () => change(id, bag[id] - 1))
    get('[data-remove]', row).addEventListener('click', () => {
      change(id, 0)
      get('[data-close]', cart).focus()
    })
  }
  get('#cart-toggle').addEventListener('click', show)
  cart.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => cart.close()))
  cart.addEventListener('click', event => {
    if (event.target === cart && event.clientX < cart.getBoundingClientRect().left) cart.close()
  })
  cart.addEventListener('close', refresh)
  customer.addEventListener('input', () => customer.setCustomValidity(''))
  get('#order').addEventListener('submit', event => {
    event.preventDefault()
    const selected = lines()
    if (!selected.length) return
    if (!customer.value.trim()) {
      customer.setCustomValidity('Escribe tu nombre o el de tu negocio.')
      customer.reportValidity()
      return
    }
    message.value = [
      'Hola, Santiago. Quisiera confirmar un pedido de HIRO.',
      'Nombre o negocio: ' + customer.value.trim(),
      '',
      ...selected.map(item => item.quantity + ' × ' + item.name + ' — ' + money(item.price * item.quantity)),
      'Total estimado: ' + money(subtotal(selected)),
      '',
      ...(idea.value.trim() ? [idea.value.trim(), ''] : []),
      '¿Me confirmas el alcance, el precio final y la fecha de entrega?'
    ].join('\n')
    mail.href = 'mailto:' + cart.dataset.email + '?subject=Pedido%20HIRO&body=' + encodeURIComponent(message.value)
    items.hidden = true
    review.hidden = false
    get('#cart-title').textContent = 'Revisa tu pedido'
    cart.scrollTop = 0
    get('#edit').focus({preventScroll: true})
  })
  get('#edit').addEventListener('click', () => {
    refresh()
    cart.scrollTop = 0
    customer.focus({preventScroll: true})
  })
  get('#copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message.value)
      get('#copied').textContent = 'Pedido copiado.'
    } catch {
      message.focus()
      message.select()
      get('#copied').textContent = 'Copia el texto seleccionado desde tu dispositivo.'
    }
  })
  function sync() {
    bag = restore()
    refresh()
  }
  window.addEventListener('pageshow', event => { if (event.persisted) sync() })
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) sync()
  })
  refresh()
})()
