import { localFrame } from '../geodesy.js'

const rad = Math.PI / 180
const directions = ['北', '东北', '东', '东南', '南', '西南', '西', '西北']
const WIDTH = 320,
  HEIGHT = 200,
  DPR = 2
const $ = (id) => document.getElementById(id)
const put = (id, text) => {
  const el = $(id)
  if (el.textContent !== text) el.textContent = text
}

function compass(ctx, north) {
  ctx.save()
  ctx.translate(298, 25)
  ctx.fillStyle = '#fffdf2ed'
  ctx.strokeStyle = '#395c5150'
  ctx.beginPath()
  ctx.arc(0, 0, 18, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.rotate(north)
  ctx.translate(0, 4)
  ctx.fillStyle = '#18483b'
  ctx.font = 'bold 10px Georgia,serif'
  ctx.textAlign = 'center'
  ctx.fillText('N', 0, -10)
  ctx.fill(new Path2D('M0 9L-4 0L0 2L4 0Z'))
  ctx.fillStyle = '#b7422f'
  ctx.fill(new Path2D('M0 -9L-4 0L0 2L4 0Z'))
  ctx.restore()
}

function locator(ctx, u, v, angle, halfAngle) {
  ctx.save()
  ctx.translate(u, v)
  ctx.rotate(angle)
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 54)
  light.addColorStop(0, '#b43621c7')
  light.addColorStop(1, '#d7421d00')
  ctx.fillStyle = light
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, 54, -Math.PI / 2 - halfAngle, -Math.PI / 2 + halfAngle)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0, 0, 6.5, 0, Math.PI * 2)
  ctx.fillStyle = '#fffeee'
  ctx.shadowColor = '#273e3699'
  ctx.shadowBlur = 6
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#b4452e'
  ctx.lineWidth = 2.3
  ctx.strokeStyle = '#fffeee'
  ctx.lineJoin = 'round'
  const arrow = new Path2D('M0 -11 L5 3 L0 1.4 L-5 3Z')
  ctx.stroke(arrow)
  ctx.fill(arrow)
  ctx.restore()
}

function setup(canvas) {
  canvas.width = WIDTH * DPR
  canvas.height = HEIGHT * DPR
  const ctx = canvas.getContext('2d')
  ctx.scale(DPR, DPR)
  return ctx
}

export function planPanel(plan, info, redraw) {
  const open = $('show-plan'),
    box = $('plan'),
    canvas = $('plan-map')
  const frame = localFrame(info)
  const project = (x, z) => [
    WIDTH / 2 + ((x - plan.center[0]) * WIDTH) / plan.span,
    HEIGHT / 2 + ((z - plan.center[1]) * WIDTH) / plan.span
  ]
  let ctx, base, previous
  function prepare() {
    ctx = setup(canvas)
    base = document.createElement('canvas')
    const ink = setup(base)
    ink.fillStyle = '#f6f2e4'
    ink.fillRect(0, 0, WIDTH, HEIGHT)
    ink.save()
    plan.paint(ink, project)
    ink.restore()
    if (plan.trail?.length) {
      const route = new Path2D()
      plan.trail.forEach((p, i) => (i ? route.lineTo(...project(...p)) : route.moveTo(...project(...p))))
      ink.lineJoin = 'round'
      ink.lineCap = 'round'
      ink.lineWidth = 4
      ink.strokeStyle = '#fffae8de'
      ink.stroke(route)
      ink.lineWidth = 2
      ink.strokeStyle = '#af3d29'
      ink.setLineDash([4, 4])
      ink.stroke(route)
      ink.setLineDash([])
    }
    compass(ink, frame.north)
  }
  function show(visible) {
    box.hidden = !visible
    open.setAttribute('aria-expanded', visible)
    if (visible && !base) prepare()
    redraw()
  }
  open.hidden = false
  open.onclick = () => show(box.hidden)
  $('close-plan').onclick = () => {
    show(false)
    open.focus({ preventScroll: true })
  }
  function draw({ camera, target }, progress) {
    if (box.hidden) return
    const { x, y, z } = camera.position
    const dx = target.x - x,
      dz = target.z - z
    const profile = !!plan.ridePaint && progress !== null
    const state = [x, y, z, dx, dz, camera.fov, camera.aspect, profile ? progress : null]
    if (previous && state.every((v, i) => v === previous[i])) return
    previous = state
    const [lon, lat] = frame.toWGS84(x, z)
    const bearing = Math.round(frame.heading(dx, dz)) % 360
    const azimuth = directions[Math.round(bearing / 45) % 8]
    put('plan-location', lon.toFixed(5) + '° E　' + lat.toFixed(5) + '° N')
    put('plan-height', '视点高 ' + y.toFixed(1) + ' m')
    put('plan-angle', azimuth + ' ' + bearing + '°')
    put('plan-caption', profile ? '座舱位置' : '视点定位')
    ctx.clearRect(0, 0, WIDTH, HEIGHT)
    if (profile) {
      put('plan-scale', '模拟运行')
      ctx.save()
      plan.ridePaint(ctx, progress)
      ctx.restore()
    } else {
      ctx.drawImage(base, 0, 0, WIDTH, HEIGHT)
      const [u, v] = project(x, z)
      const k = Math.max(
        1,
        Math.abs(u - WIDTH / 2) / (WIDTH / 2 - 11),
        Math.abs(v - HEIGHT / 2) / (HEIGHT / 2 - 11)
      )
      put('plan-scale', k > 1 ? '视点在图外' : '图宽 ' + plan.span + ' m')
      const field = Math.atan(Math.tan((camera.fov * rad) / 2) * camera.aspect)
      locator(
        ctx,
        WIDTH / 2 + (u - WIDTH / 2) / k,
        HEIGHT / 2 + (v - HEIGHT / 2) / k,
        Math.atan2(dx, -dz),
        field
      )
    }
  }
  return { draw, show, isOpen: () => !box.hidden }
}
