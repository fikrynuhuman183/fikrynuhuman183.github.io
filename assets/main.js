// Fikry Nuhuman — research portfolio
// Plain JavaScript, no build step. Each block below wires up one kind of interactive part.

const DATA = JSON.parse(document.getElementById('site-data').textContent)
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/* ---------- Expandable items: click the header to open or close ---------- */
document.querySelectorAll('.item:not(.static)').forEach((item) => {
  const head = item.querySelector(':scope > .item-head')
  const btn = head.querySelector('.item-title button')
  const panel = item.querySelector(':scope > .item-panel')
  head.addEventListener('click', () => {
    const open = !item.classList.contains('open')
    item.classList.toggle('open', open)
    btn.setAttribute('aria-expanded', String(open))
    panel.inert = !open
  })
})

/* ---------- Segmented controls: publication filter and JPEG encoder mode ---------- */
function filterPapers(list, mode) {
  // mode 0 = all, 1 = first author, 2 = co-author
  list.querySelectorAll('.ticket').forEach((t) => {
    const first = t.classList.contains('first')
    t.hidden = mode === 1 ? !first : mode === 2 ? first : false
  })
}

function setJpegMode(pipeline, hw) {
  pipeline.classList.toggle('hw', hw)
  pipeline.querySelectorAll('.hw-chip').forEach((c) => (c.textContent = hw ? 'Verilog' : 'Software'))
  const note = pipeline.nextElementSibling
  note.textContent =
    'Squares are 8×8 pixel blocks moving through hardware FIFOs between the six processors. ' +
    (hw ? 'Highlighted stages run on custom Verilog blocks.' : 'Every stage runs in software.')
  const rows = note.nextElementSibling.querySelectorAll('.bar-row')
  rows[0].classList.toggle('cur', !hw)
  rows[1].classList.toggle('cur', hw)
}

document.querySelectorAll('.seg').forEach((seg) => {
  const buttons = [...seg.querySelectorAll('button')]
  const target = seg.nextElementSibling
  buttons.forEach((b, i) =>
    b.addEventListener('click', () => {
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)))
      if (target.matches('.tickets')) filterPapers(target, i)
      else if (target.matches('.jpeg')) setJpegMode(target, i === 1)
    }),
  )
})

/* ---------- Routes: pick a stop to read about it ---------- */
document.querySelectorAll('.route').forEach((route) => {
  const steps = DATA.routes[route.querySelector('.route-stops').getAttribute('aria-label')]
  const stops = [...route.querySelectorAll('.stop')]
  const detail = route.querySelector('.route-detail')
  stops.forEach((stop, i) =>
    stop.addEventListener('click', () => {
      stops.forEach((s) => s.setAttribute('aria-pressed', String(s === stop)))
      detail.innerHTML = `${steps[i].icon}<span><b>${esc(steps[i].label)}.</b> ${esc(steps[i].detail)}</span>`
    }),
  )
})

/* ---------- Processor datapath: pick a block, or run one instruction ---------- */
document.querySelectorAll('.datapath').forEach((dp) => {
  const { blocks, stages } = DATA.cpu
  const idByName = Object.fromEntries(Object.entries(blocks).map(([id, b]) => [b.name, id]))
  const groups = [...dp.querySelectorAll('.blk')]
  const stageItems = [...dp.querySelectorAll('.dp-stages li')]
  const runBtn = dp.querySelector('.dp-controls .btn')
  const detail = dp.querySelector('.route-detail')
  let sel = 'alu'
  let step = -1
  let timer = null

  const draw = () => {
    const playing = step >= 0
    const lit = playing ? stages[step].blocks : [sel]
    const shown = playing ? stages[step].blocks[0] : sel
    groups.forEach((g) => {
      const on = lit.includes(idByName[g.getAttribute('aria-label')])
      g.classList.toggle('on', on)
      g.setAttribute('aria-pressed', String(on))
    })
    stageItems.forEach((li, i) => li.classList.toggle('on', i === step))
    runBtn.innerHTML = playing ? `${DATA.icons.Pause} Stop` : `${DATA.icons.Play} Run one instruction`
    detail.innerHTML = `${DATA.icons.Cpu}<span><b>${esc(blocks[shown].name)}.</b> ${esc(blocks[shown].detail)}</span>`
  }
  const tick = () => {
    step = step + 1 < stages.length ? step + 1 : -1
    draw()
    if (step >= 0) timer = setTimeout(tick, 1300)
  }
  const stop = () => {
    clearTimeout(timer)
    step = -1
  }
  const pick = (g) => {
    stop()
    sel = idByName[g.getAttribute('aria-label')]
    draw()
  }

  runBtn.addEventListener('click', () => {
    if (step >= 0) {
      stop()
      draw()
    } else {
      step = 0
      draw()
      timer = setTimeout(tick, 1300)
    }
  })
  groups.forEach((g) => {
    g.addEventListener('click', () => pick(g))
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        pick(g)
      }
    })
  })
})

/* ---------- Figures that animate once when scrolled into view ---------- */
document.querySelectorAll('.wave, .speedup').forEach((el) => {
  // only elements that start below the fold are hidden first, so nothing stays invisible
  if (el.getBoundingClientRect().top > innerHeight) el.classList.add('armed')
  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        el.classList.add('in')
        io.disconnect()
      }
    },
    { threshold: el.matches('.wave') ? 0.4 : 0.5 },
  )
  io.observe(el)
})

/* ---------- Photos: strips of thumbnails and one full-size viewer ---------- */
const photoSrc = (album, name, small) => `gallery/${album}/${name}${small ? '-sm' : ''}.jpg`
const lightbox = document.querySelector('.lightbox')
let viewing = null // { album, i }

function showPhoto() {
  const album = DATA.albums[viewing.album]
  const [name, w, h, caption] = album.photos[viewing.i]
  const figure = document.createElement('figure')
  figure.innerHTML = `<img src="${photoSrc(viewing.album, name)}" width="${w}" height="${h}" alt="${esc(caption)}">
    <figcaption><span>${esc(caption)}</span><span class="meta">${esc(album.title)} · ${viewing.i + 1} / ${album.photos.length}</span></figcaption>`
  lightbox.querySelector('figure').replaceWith(figure)
}
function openPhoto(album, i) {
  viewing = { album, i }
  showPhoto()
  if (!lightbox.open) lightbox.showModal()
  lightbox.querySelector('.lb-next').focus()
}
function stepPhoto(d) {
  const n = DATA.albums[viewing.album].photos.length
  viewing.i = (viewing.i + d + n) % n
  showPhoto()
}

lightbox.querySelector('.lb-prev').addEventListener('click', () => stepPhoto(-1))
lightbox.querySelector('.lb-next').addEventListener('click', () => stepPhoto(1))
lightbox.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') stepPhoto(1)
  if (e.key === 'ArrowLeft') stepPhoto(-1)
})
let touchX = null
lightbox.addEventListener('touchstart', (e) => (touchX = e.touches[0].clientX))
lightbox.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - (touchX ?? 0)
  if (Math.abs(dx) > 50) stepPhoto(dx < 0 ? 1 : -1)
})
// close when clicking outside the photo, where the browser does not do it already
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e) => {
    const r = lightbox.getBoundingClientRect()
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
  }
  let pressedOutside = false
  lightbox.addEventListener('pointerdown', (e) => (pressedOutside = outside(e)))
  lightbox.addEventListener('pointerup', (e) => pressedOutside && outside(e) && lightbox.close())
}

document.querySelectorAll('.photostrip').forEach((strip) => {
  const id = strip.dataset.album
  const album = DATA.albums[id]
  const btn = strip.querySelector('.photos-btn')
  const panel = strip.querySelector('.photostrip-panel')
  const inner = strip.querySelector('.photostrip-inner')
  btn.addEventListener('click', () => {
    // thumbnails load on first open, then stay
    if (!inner.childElementCount) {
      inner.innerHTML =
        `<p class="meta">${esc(album.place)} · ${esc(album.date)}</p><ul class="thumbs">` +
        album.photos
          .map(
            ([name, w, h, caption], i) =>
              `<li style="--ar:${w / h};--n:${i}"><button class="thumb" data-i="${i}" aria-label="Open photo: ${esc(caption)}">` +
              `<img src="${photoSrc(id, name, true)}" width="${w}" height="${h}" alt="${esc(caption)}" loading="lazy" decoding="async"></button></li>`,
          )
          .join('') +
        '</ul>'
      inner.querySelectorAll('.thumb').forEach((t) => t.addEventListener('click', () => openPhoto(id, +t.dataset.i)))
    }
    const open = !strip.classList.contains('open')
    strip.classList.toggle('open', open)
    btn.setAttribute('aria-expanded', String(open))
    panel.inert = !open
  })
})

/* ---------- Section menu: the line fills up to the section in view ---------- */
const navList = document.querySelector('.secnav ol')
const navLinks = [...navList.querySelectorAll('a')]
const sections = navLinks.map((a) => document.getElementById(a.hash.slice(1)))
let current = -1

function placeNav(smooth) {
  const mid = (a) => a.offsetLeft + a.offsetWidth / 2
  const first = mid(navLinks[0])
  const a = navLinks[current]
  navList.style.setProperty('--line-l', `${first}px`)
  navList.style.setProperty('--line-w', `${mid(navLinks.at(-1)) - first}px`)
  navList.style.setProperty('--fill-w', a ? `${mid(a) - first}px` : '0px')
  navList.style.setProperty('--mark-x', a ? `${mid(a)}px` : `${first}px`)
  navList.dataset.on = a ? 'true' : 'false'
  navLinks.forEach((l, i) => {
    if (i === current) l.setAttribute('aria-current', 'location')
    else l.removeAttribute('aria-current')
    l.parentElement.classList.toggle('passed', current > i)
  })
  // on narrow screens the menu scrolls sideways: keep the current stop in sight
  if (a && navList.scrollWidth > navList.clientWidth) {
    const left = a.offsetLeft - (navList.clientWidth - a.offsetWidth) / 2
    navList.scrollTo({ left, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' })
  }
}

navLinks.forEach((a, i) =>
  a.addEventListener('click', (e) => {
    e.preventDefault()
    const el = sections[i]
    el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' })
    el.focus({ preventScroll: true })
    history.replaceState(null, '', `#${el.id}`)
  }),
)

const spy = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return
      current = sections.indexOf(e.target)
      placeNav(true)
    }),
  { rootMargin: '-40% 0px -55% 0px' },
)
sections.forEach((s) => spy.observe(s))
placeNav(false)
addEventListener('resize', () => placeNav(false))
document.fonts?.ready.then(() => placeNav(false))
