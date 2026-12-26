import { world } from './world.js'
import { fresh, advance, pilot, lights, duration } from './run.js'
import { clamp } from './paint.js'
import poster from './cover.jpg'
import scoreSong from './score.mp3'
import ring from './bell.mp3'
import rustle from './fold.mp3'
const $ = (s) => document.querySelector(s),
  text = (sel, t) => {
    if ($(sel).textContent !== String(t)) $(sel).textContent = t
  }
const offline = __FILM__
const root = $('#river'),
  panel = $('#panel'),
  status = $('#status')
let game
try {
  game = world(root, offline)
} catch (e) {
  $('#notice').style.background =
    'linear-gradient(#1008217a,#0a0a22c7),url("' + poster + '") center/cover'
  $('#notice').innerHTML =
    'Lantern Wake needs WebGL 2.<br>Try a browser with hardware acceleration.<br><a href="https://github.com/syunkuro123/lantern-wake">View the project</a>'
  console.warn('WebGL 2 unavailable', e)
}
if (game) {
  let mode = 'intro',
    demo = false,
    jp = navigator.language.startsWith('ja'),
    mobile = matchMedia('(pointer:coarse)').matches
  let r = fresh(),
    mt = 0,
    finish = 0,
    input = { up: false, x: 0 },
    drag = null,
    origin = 0,
    dx = 0,
    key = {},
    muted = false
  let best = 0
  try {
    best = +localStorage.getItem('lantern-wake-v1') || 0
  } catch {}
  const song = new Audio(scoreSong)
  song.volume = 0.69
  let ctx,
    clips = [],
    out
  function unlock() {
    if (offline || muted) return
    if (!window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      out = ctx.createGain()
      out.connect(ctx.destination)
      ;[ring, rustle].forEach(async (src, i) => {
        let data = await fetch(src).then((r) => r.arrayBuffer())
        clips[i] = await ctx.decodeAudioData(data)
      })
    }
    ctx.resume().catch(() => {})
    if (mode === 'play') {
      song.currentTime = r.time
      song.play().catch(() => {})
    }
  }
  function sound(i, gain, rate, pan) {
    if (!clips[i] || muted || offline) return
    let src = ctx.createBufferSource(),
      v = ctx.createGain(),
      p = ctx.createStereoPanner()
    src.buffer = clips[i]
    src.playbackRate.value = rate
    v.gain.value = gain
    p.pan.value = pan
    src.connect(v).connect(p).connect(out)
    src.start()
  }
  const say = (en, ja) => (jp ? ja : en)
  function panelText() {
    document.documentElement.lang = jp ? 'ja' : 'en'
    text('#lang', say('JP', 'EN'))
    text('#fly span', say('FLY', '飛ぶ'))
    $('#lang').ariaLabel = say('日本語', 'English')
    $('#pause').ariaLabel = say('Pause', '一時停止')
    $('#sound').ariaLabel = muted ? say('Unmute', '音を出す') : say('Mute', '音を消す')
    $('#waves').setAttribute(
      'd',
      muted ? 'M15 9l6 6m0-6-6 6' : 'M15.5 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14',
    )
    let end = mode === 'end',
      pause = mode === 'pause',
      intro = mode === 'intro'
    panel.hidden = !(end || pause || intro)
    status.hidden = !panel.hidden
    $('#pause').hidden = !panel.hidden || mode === 'finish'
    $('#lang').hidden = panel.hidden
    $('#fly').hidden = !mobile || demo || mode !== 'play'
    $('#watch').hidden = end && demo
    text(
      '#chapter',
      pause
        ? say('On the river', '一時停止')
        : end
          ? say(demo ? 'Demo complete' : 'Journey complete', demo ? 'お手本' : '川下りの記録')
          : say('A river in one minute', '一分間の川下り'),
    )
    $('#name').innerHTML = end
      ? String(r.count) + '<small> / ' + lights.length + '</small>'
      : pause
        ? say('Paused', 'ひと休み')
        : 'Lantern<br><em>Wake</em>'
    text(
      '#brief',
      end
        ? say(
            r.count + ' paper cranes took flight. Best streak · ' + r.best,
            '飛び立った折り鶴は' + r.count + '羽。最長で' + r.best + '個連続。',
          )
        : say(
            'Catch the golden lanterns to light up the town.',
            '金の灯籠を集めると、町に明かりが灯ります。',
          ),
    )
    let control = mobile
      ? say(
          'Drag to steer. Hold Fly to become a crane.',
          '左右にスワイプ。「飛ぶ」を長押しで折り鶴に。',
        )
      : say(
          '← → or mouse to steer. Hold Space or click and hold to fly.',
          '左右キーで移動。スペースを長押しで飛びます。',
        )
    if (!jp && !mobile && innerWidth < 650) control = '← → to steer. Hold Space to fly.'
    const rule = $('#rule')
    rule.textContent = end
      ? say(
          demo ? 'Now take the helm.' : 'Personal best · ' + best,
          demo ? '次は自分で操ってみよう。' : '自己ベストは' + best + '個',
        )
      : control
    if (jp) {
      const pieces = __PHRASES__[rule.textContent]
      if (pieces)
        rule.replaceChildren(
          ...pieces.map((v) => {
            let el = document.createElement('span')
            el.textContent = v
            return el
          }),
        )
    }
    text(
      '#play span',
      pause
        ? say('Resume', '再開する')
        : end && !demo
          ? say('Play again', 'もう一度遊ぶ')
          : say('Play', '遊ぶ'),
    )
    text('#watch', pause ? say('Start over', '最初から') : say('Watch a run', 'お手本を見る'))
    text('#of', '/ ' + lights.length)
  }
  function hud() {
    text('#found', r.count)
    text('#combo', r.streak > 1 ? '×' + r.streak + ' ' + say('STREAK', '連続') : '')
    text('#time', r.time < 1 ? '1:00' : '0:' + String(Math.ceil(duration - r.time)).padStart(2, '0'))
    $('#track i').style.transform = 'scaleX(' + r.time / duration + ')'
    let o = lights[r.n],
      hint = ''
    if (mode === 'finish') hint = say('One crane for every light', '集めた灯籠の数だけ、折り鶴が空へ')
    else if (demo) hint = say('DEMO  ·  Tap to play', 'お手本　タップで遊ぶ')
    else if (o && o.s - r.s < 23 && o.air !== +r.fly)
      hint = o.air
        ? say('↑  Hold to fly', '↑  長押しで飛ぶ')
        : say('↓  Release to land', '↓  離して着水')
    else if (r.time < 4.1)
      hint = mobile
        ? say('Drag left or right', '指で左右に移動')
        : say('←   Steer   →', '←   左右に移動   →')
    else if (r.time > 57 && r.count > 0) hint = say('The last crossing', '最後の鳥居へ')
    text('#tip', hint)
    $('#fly').classList.toggle('down', r.fly)
  }
  function begin(auto = false) {
    demo = auto
    mode = 'play'
    r = fresh()
    mt = 0
    finish = 0
    game.reset()
    key = {}
    input = { up: false, x: 0 }
    drag = null
    panelText()
    hud()
    root.focus({ preventScroll: true })
    last = performance.now()
    unlock()
  }
  function pause() {
    if (mode === 'finish' || mode === 'end' || mode === 'intro') return
    if (mode === 'play') {
      mode = 'pause'
      input.up = false
      drag = null
      key = {}
      song.pause()
    } else if (mode === 'pause') {
      mode = 'play'
      last = performance.now()
      unlock()
    }
    panelText()
  }
  $('#play').onclick = () => (mode === 'pause' ? pause() : begin())
  $('#watch').onclick = () => begin(mode !== 'pause')
  $('#pause').onclick = pause
  $('#lang').onclick = () => {
    jp = !jp
    panelText()
  }
  $('#sound').onclick = () => {
    muted = !muted
    song.muted = muted
    if (out) out.gain.value = muted ? 0 : 1
    if (!muted) unlock()
    panelText()
  }
  function hold(e) {
    if (mode !== 'play') return
    if (demo) {
      begin()
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    if (e.pointerType === 'touch' && e.currentTarget === root) {
      if (!mobile) {
        mobile = true
        panelText()
      }
      drag = e.pointerId
      origin = e.clientX
      dx = input.x
    } else input.up = true
  }
  for (let el of [root, $('#fly')]) {
    el.onpointerdown = hold
    el.onlostpointercapture =
      el.onpointerup =
      el.onpointercancel =
        (e) => {
          if (e.pointerId === drag) {
            drag = null
            return
          }
          if (el !== root || e.pointerType !== 'touch') input.up = false
        }
    el.oncontextmenu = (e) => e.preventDefault()
  }
  root.tabIndex = -1
  window.addEventListener('blur', () => {
    key = {}
    drag = null
    input.up = false
  })
  root.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    if (mode === 'play') pause()
  })
  root.addEventListener('webglcontextrestored', () => draw())
  root.onpointermove = (e) => {
    if (mode !== 'play' || demo) return
    if (e.pointerType === 'touch') {
      if (e.pointerId === drag)
        input.x = clamp(
          dx + ((e.clientX - origin) * 15) / Math.min(innerWidth, innerHeight * 1.33),
          -4.95,
          4.95,
        )
    } else input.x = clamp((e.clientX / innerWidth - 0.5) * 13.7, -4.95, 4.95)
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if ((e.code === 'Space' || e.code === 'Enter') && e.target.tagName === 'BUTTON' && mode !== 'play')
      return
    if (['Space', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'Enter'].includes(e.code)) e.preventDefault()
    if (e.repeat) return
    if (mode === 'play' && e.code === 'Space' && e.target.tagName === 'BUTTON')
      root.focus({ preventScroll: true })
    if (e.code === 'KeyP' || e.code === 'Escape') {
      pause()
      return
    }
    if (e.code === 'Enter' || e.code === 'Space') {
      if (mode === 'pause') {
        pause()
        return
      }
      if (mode === 'intro' || mode === 'end' || demo) {
        begin()
        return
      }
    }
    key[e.code] = true
  })
  window.addEventListener('keyup', (e) => (key[e.code] = false))
  document.addEventListener('visibilitychange', () => {
    if (!offline && document.hidden && mode === 'play') pause()
  })
  function event(kind, o) {
    game.event(kind, r, mt, o)
    if (kind === 'hit') sound(0, 0.33, [1, 1.12, 1.26, 1.5, 1.68, 2][(r.streak - 1) % 6], r.x * 0.112)
    if (kind === 'fold') sound(1, 0.29, r.fly ? 1.29 : 0.94, r.x * 0.11)
    if (kind === 'end') {
      mode = 'finish'
      $('#pause').hidden = true
      $('#fly').hidden = true
      if (!demo && !offline) {
        best = Math.max(best, r.count)
        try {
          localStorage.setItem('lantern-wake-v1', best)
        } catch {}
      }
    }
  }
  function step(dt) {
    if (mode === 'pause') return
    mt += dt
    if (mode === 'play') {
      input.x = clamp(
        input.x +
          ((key.ArrowRight || key.KeyD ? 1 : 0) - (key.ArrowLeft || key.KeyA ? 1 : 0)) * dt * 8.7,
        -4.95,
        4.95,
      )
      let command = demo ? pilot(r.s) : { x: input.x, up: !!(input.up || key.Space || key.ArrowUp) }
      advance(r, dt, command, event)
    } else if (mode === 'finish') {
      finish += dt
      if (finish > 4.35) {
        mode = 'end'
        panelText()
      }
    }
  }
  function draw() {
    game.draw(r, mt, mode, finish)
    if (mode === 'play' || mode === 'finish') hud()
    $('#notice').hidden = true
  }
  let last = performance.now(),
    total = 0,
    frames = 0
  function loop(now) {
    requestAnimationFrame(loop)
    if (document.hidden || mode === 'pause') {
      last = now
      return
    }
    let dt = clamp((now - last) * 0.001, 0, 0.12)
    last = now
    if (dt > 0) {
      let n = Math.ceil(dt * 90)
      for (let i = 0; i < n; i++) step(dt / n)
    }
    if (++frames > 2) total += dt
    if (frames === 90) {
      if (total > 2.7) game.adapt()
      frames = 0
      total = 0
    }
    draw()
  }
  panelText()
  if (!offline) {
    addEventListener('resize', () => {
      if (mode === 'pause') draw()
    })
    requestAnimationFrame(loop)
  } else {
    __RECORDER__
  }
}
