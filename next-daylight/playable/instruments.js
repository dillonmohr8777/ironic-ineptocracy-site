export function puzzle(code, seed, done) {
  let [kind, ...args] = code.split('|'),
    [mode, question] = kind.split(':')
  const panel = document.querySelector('#puzzle'),
    note = document.querySelector('#note')
  panel.className = mode
  const say = (t) => (note.textContent = t)
  const rnd = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * n)
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      let j = rnd(i + 1)
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  const add = (t, fn) => {
    let b = document.createElement('button')
    b.textContent = t
    b.onclick = () => fn(b)
    panel.append(b)
    return b
  }
  let solved = false
  const finish = (choice = '') => {
    if (!solved) {
      solved = true
      done(choice)
    }
  }
  if (mode === 'choose') {
    say(question)
    for (let a of args) add(a, () => finish(a))
    return
  }
  if (mode === 'order') {
    let n = 0
    const prompt = () => say(question + '  ' + n + ' / ' + args.length)
    let list = shuffle([...args])
    if (list[0] === args[0]) list.reverse()
    for (let a of list)
      add(a, (b) => {
        if (a !== args[n]) {
          say('That comes later. ' + question)
          return
        }
        b.disabled = true
        b.textContent = ++n + '   ' + a
        prompt()
        if (n === args.length) finish()
      })
    prompt()
    return
  }
  if (mode === 'pairs') {
    const names = shuffle(['A3', 'B4', 'C2', 'D9', 'E6', 'G5', 'I8', 'R7', 'K4', 'P2', 'X6', 'W8']).slice(
      0,
      6,
    )
    let last = null,
      second = null,
      found = 0,
      tries = 0
    say('Turn over two labels at a time. Find all six pairs.')
    for (let a of shuffle([...names, ...names])) {
      const b = add('File ' + (panel.children.length + 1), () => {
        if (b === last) return
        if (second) {
          for (const e of [last, second]) {
            e.textContent = e.dataset.title
            e.className = ''
          }
          last = null
          second = null
        }
        b.textContent = a
        b.className = 'primary'
        if (last === null) {
          last = b
          return
        }
        tries++
        if (a === last.textContent) {
          b.disabled = last.disabled = true
          last = null
          found++
          if (found === 6) return finish()
        } else second = b
        say(found + ' / 6 matched. ' + tries + ' comparisons.')
      })
      b.dataset.title = b.textContent
    }
    return
  }
  if (mode === 'grid') {
    const cells = Array(9).fill(0),
      buttons = []
    function turn(i) {
      for (let j = 0; j < 9; j++)
        if (Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) <= 1)
          cells[j] ^= 1
    }
    let moves = []
    for (let j = 0; j < 5; j++) {
      let i = rnd(9)
      turn(i)
      moves.push(i)
    }
    const render = () =>
      buttons.forEach((b, i) => {
        b.textContent = cells[i] ? 'Dark' : 'Light'
        b.className = cells[i] ? '' : 'primary'
        b.setAttribute('aria-label', 'Piece ' + (i + 1) + ' ' + b.textContent)
      })
    function hint() {
      let n = moves.find((i) => moves.filter((j) => j === i).length % 2)
      say('Try piece ' + (n + 1) + '. Count from the top left, across each row.')
    }
    for (let i = 0; i < 9; i++)
      buttons.push(
        add('', () => {
          turn(i)
          moves.push(i)
          render()
          if (!cells.some(Boolean)) finish()
        }),
      )
    render()
    say('Light all nine pieces. A press flips one piece and its four nearest neighbors.')
    const b = add('Show next move', hint)
    b.style.gridColumn = '1 / -1'
    return
  }
  const photo = mode === 'focus'
  let canvas = document.createElement('canvas')
  panel.append(canvas)
  canvas.width = 780
  canvas.height = 248
  const c = canvas.getContext('2d'),
    target = [18 + rnd(63), 18 + rnd(63), 18 + rnd(63)],
    value = target.map((n) => (n < 50 ? 83 : 17))
  const names = photo ? ['Frame', 'Focus', 'Light'] : ['Band', 'Gain', 'Phase']
  function update() {
    c.clearRect(0, 0, 780, 248)
    let a = value.map((v, i) => v - target[i])
    const ok = a.every((n) => Math.abs(n) <= 4)
    c.strokeStyle = '#947c53'
    c.lineWidth = 2
    for (let i = 0; i < 780; i += 30) c.strokeRect(i, 0, 30, 248)
    for (let i of [1, 0]) {
      c.save()
      c.strokeStyle = i ? '#ffd392' : '#88d6ee'
      c.lineWidth = 5
      c.translate(390, 124)
      if (photo) {
        if (i) {
          c.translate(a[0] * 2.4, a[2] * 1.2)
          c.scale(1 + a[1] * 0.011, 1 + a[1] * 0.011)
        }
        c.strokeRect(-94, -93, 188, 186)
        c.beginPath()
        c.arc(0, -27, 32, 0, Math.PI * 2)
        c.stroke()
        c.beginPath()
        c.arc(0, 71, 58, Math.PI, 2 * Math.PI)
        c.stroke()
        c.strokeRect(-148, -4, 22, 8)
        c.strokeRect(126, -4, 22, 8)
      } else {
        c.beginPath()
        for (let x = -390; x < 391; x++) {
          let y =
            Math.sin(x * (0.03 + (i ? a[0] * 0.00021 : 0)) + (i ? a[2] * 0.038 : 0)) *
            (65 + (i ? a[1] * 0.73 : 0))
          c.lineTo(x, y)
        }
        c.stroke()
      }
      c.restore()
    }
    say(
      ok
        ? 'Aligned. Save this record.'
        : (photo ? 'Register both images.' : 'Match the two waves.') +
            ' ' +
            Math.round(100 - a.reduce((n, x) => n + Math.abs(x), 0) / 3) +
            '% aligned.',
    )
    record.disabled = !ok
  }
  value.forEach((v, i) => {
    let l = document.createElement('label')
    l.textContent = names[i]
    let b = document.createElement('input')
    b.type = 'range'
    b.min = 0
    b.max = 100
    b.value = v
    const read = document.createElement('span')
    function show() {
      read.textContent =
        Math.abs(value[i] - target[i]) <= 4 ? 'Set' : value[i] < target[i] ? 'Higher' : 'Lower'
    }
    b.oninput = () => {
      value[i] = Number(b.value)
      show()
      update()
    }
    l.append(b, read)
    panel.append(l)
    show()
  })
  const record = add(photo ? 'Save photograph' : 'Record signal', () => finish())
  update()
}
