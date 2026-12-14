'use strict';

(() => {
  const host = document.querySelector('.art')
  const motion = document.querySelector('#motion')
  const slot = document.createElement('div')
  slot.className = 'art art-slot'
  slot.setAttribute('aria-hidden', 'true')
  host.before(slot)
  document.body.append(host)
  host.classList.add('world-art')
  const worldControl = document.createElement('button')
  worldControl.type = 'button'
  worldControl.className = 'world-motion'
  worldControl.hidden = true
  document.body.append(worldControl)
  worldControl.addEventListener('click', () => motion.click())
  const chapters = [...document.querySelectorAll('main > section')]
  const hero = chapters[0]
  let flight = {x:0,y:0,size:1,opacity:1,turn:0,hero:true}
  const clamp = n => Math.max(0, Math.min(1,n))
  const mix = (a,b,t) => a+(b-a)*t
  const ease = t => t*t*(3-2*t)
  function route() {
    const w=innerWidth,h=innerHeight, mobile=w<=740
    const rect=slot.getBoundingClientRect()
    const initial={x:rect.left+rect.width/2,y:rect.top+rect.height/2,size:mobile?Math.min(w*1.05,h*.70):rect.width,opacity:1,turn:0}
    const y=scrollY, total=Math.max(1,document.documentElement.scrollHeight-h)
    const exit=clamp((y-Math.max(0,hero.offsetHeight-h*1.1))/(h*.9))
    const routes=[
      [ .80,.46,.63,.58 ],
      [ .24,.53,.54,.39 ],
      [ .84,.47,.64,.52 ],
      [ .72,.50,.61,.45 ],
      [ .50,.48,.80,.39 ]
    ]
    const stops=chapters.map((el,i)=>({at:i===0?0:Math.max(0,el.getBoundingClientRect().top+y-h*.35),v:routes[Math.min(i,routes.length-1)]}))
    let i=0
    while(i<stops.length-2 && y>=stops[i+1].at)i++
    const a=stops[i],b=stops[Math.min(i+1,stops.length-1)]
    const t=ease(clamp((y-a.at)/Math.max(1,b.at-a.at)))
    const v=a.v.map((n,k)=>mix(n,b.v[k],t))
    const target={x:w*(mobile?.72:v[0]),y:h*(mobile?.62:v[1]),size:Math.min(w*(mobile?1.02:v[2]),h*(mobile?.69:.90),1050),opacity:mobile?.24:v[3],turn:y/total*Math.PI*4}
    const f=ease(exit)
    return {x:mix(initial.x,target.x,f),y:mix(initial.y,target.y,f),size:mix(initial.size,target.size,f),opacity:mix(1,target.opacity,f),turn:target.turn,hero:exit<.18}
  }
  function positionWorld() {
    flight=route()
    const {x,y,size,opacity,hero:inHero}=flight
    host.style.setProperty('--world-x',x+'px')
    host.style.setProperty('--world-y',y+'px')
    host.style.setProperty('--world-size',size+'px')
    host.style.setProperty('--world-opacity',String(paused&&!inHero?0:opacity))
    host.classList.toggle('world-interactive',inHero)
    host.tabIndex=inHero?0:-1
    host.setAttribute('aria-hidden',String(!inHero))
    worldControl.hidden=inHero
    worldControl.textContent=paused?'Activar 3D':'Pausar 3D'
    worldControl.setAttribute('aria-pressed',String(paused))
  }
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const { sin, cos, min, max, abs, hypot } = Math
  const bytes = Uint8Array.from(atob(window.hiroMesh), c => c.charCodeAt(0))
  delete window.hiroMesh
  const mesh = new DataView(bytes.buffer)
  const faces = []
  for (let i = 0; i < bytes.length; i += 26) {
    const p = Array.from({length: 12}, (_, j) => mesh.getInt16(i + 2 + j * 2, true) / 16384)
    const u = p.slice(3, 6).map((x, j) => x - p[j])
    const v = p.slice(6, 9).map((x, j) => x - p[j])
    const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]
    const length = hypot(...n)
    if (length < 1e-8) continue
    const count = p[6] === p[9] && p[7] === p[10] && p[8] === p[11] ? 3 : 4
    faces.push({ joint: bytes[i], material: bytes[i+1], p, n: n.map(x => x / length), count })
  }

  const vertex = `
    attribute vec3 position, normal;
    attribute float material, joint;
    uniform mat3 rotation[5];
    varying vec3 point, surface;
    varying float kind;
    void main() {
      mat3 r = rotation[int(joint)];
      point = r * position;
      surface = r * normal;
      kind = material;
      float w = 1.0-point.z*.127;
      gl_Position = vec4(point.xy*.715, -point.z*.48, w);
    }`

  const fragment = `
    precision highp float;
    varying vec3 point, surface;
    varying float kind;
    uniform float time;
    float strip(float x, float edge, float width) {
      return 1.0-smoothstep(0.,width,abs(x-edge));
    }
    vec3 sky(vec3 r) {
      float h = r.y + .18*r.x;
      vec3 c = mix(vec3(.075,.02,.115),vec3(.84,.54,1.),smoothstep(-.03,.65,h));
      c += vec3(1.,.22,.35)*strip(h,-.12,.051);
      c += vec3(.69,.1,.95)*strip(h,-.53,.32);
      c += vec3(1.,.91,.98)*strip(h,.65,.092);
      c += vec3(.81,.51,1.)*strip(r.x-.22*r.z,-.81,.15);
      c += vec3(1.,.35,.42)*strip(r.x+.33*r.z,.59,.052);
      return c;
    }
    void main() {
      vec3 eye = normalize(vec3(0.,0.,7.87)-point);
      vec3 n = normalize(surface);
      n *= dot(n,eye)<0. ? -1. : 1.;
      vec3 r = reflect(-eye,n);
      float fresnel = pow(1.-clamp(dot(n,eye),0.,1.),3.);
      float a = atan(point.y,point.x);
      vec3 reflection = sky(r);
      float light = .5+.5*cos(3.*a+time*.39);
      float inner = max(0.,dot(n,-normalize(point)));
      float glint = pow(max(0.,dot(r,normalize(vec3(-.65,.8,.28)))),24.);
      vec3 color = reflection*(.48+.38*light)+vec3(.05,.014,.069);
      color += vec3(.63,.03,.1)*inner;
      if (kind>.5 && kind<1.5) color *= vec3(.2,.085,.27);
      if (kind>1.5 && kind<2.5) color = reflection*.95 + vec3(.15,.08,.2);
      if (kind>2.5 && kind<3.5) {
        color = vec3(1.,.12,.16)*(.24+.76*reflection.b)+reflection*.16;
      }
      if (kind>3.5 && kind<4.5) color=vec3(.69,.25,1.)+reflection*.54;
      if (kind>5.5 && kind<6.5) color=vec3(1.,.63,.79);
      if (kind>4.5 && (kind<5.5 || kind>6.5)) {
        vec3 ray = refract(-eye,n,.62);
        vec3 q = point;
        float energy = 0.;
        for (int j=0;j<12;j++) {
          q += ray*.045;
          vec3 s=q*vec3(1.7,.86,1.5);
          energy += .023/(.032+dot(s,s)*4.)*(.88+.12*sin(24.*q.y-time*1.4));
        }
        float shard = .4+.6*abs(dot(n,normalize(vec3(.29,-.7,.3))));
        float flash = .5+.5*sin(dot(n,vec3(6.,17.,5.))+time*.24);
        vec3 deep = mix(vec3(.19,.002,.047),vec3(1.,.015,.05),flash);
        color = deep*shard + reflection*.27 + vec3(1.,.055,.095)*energy;
        if(kind>6.5) color+= vec3(.38,.08,.51)*shard;
        color += vec3(.23,.18,.14)*strip(point.y,.06+.15*sin(time*.65),.13);
        if(kind>7.5) color = vec3(1.,.79,.82);
      }
      color += (.13+.25*light)*fresnel*vec3(.79,.43,.98)+vec3(1.,.93,.8)*glint;
      color += vec3(.14,.04,.19)*pow(max(0.,-point.z),2.);
      gl_FragColor = vec4(color,1.);
    }`

  function gpu(canvas) {
    const gl = canvas.getContext('webgl', { antialias:true, alpha:true, powerPreference:'low-power' })
    if (!gl) throw new Error('WebGL unavailable')
    const program = gl.createProgram()
    for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(kind)
      gl.shaderSource(shader, code)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const data = []
    for (const f of faces) {
      for (const j of (f.count === 3 ? [0,1,2] : [0,1,2,0,2,3])) {
        data.push(...f.p.slice(j*3,j*3+3), ...f.n, f.material, f.joint)
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    for (const [name, count, offset] of [['position',3,0],['normal',3,12],['material',1,24],['joint',1,28]]) {
      const slot = gl.getAttribLocation(program, name)
      gl.enableVertexAttribArray(slot)
      gl.vertexAttribPointer(slot,count,gl.FLOAT,false,32,offset)
    }
    gl.clearColor(0,0,0,0)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    const matrices = gl.getUniformLocation(program,'rotation[0]')
    const clock = gl.getUniformLocation(program,'time')
    const length = data.length / 8
    canvas.dataset.renderer = 'webgl'
    return (pose,t) => {
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix3fv(matrices,false,pose.flat())
      gl.uniform1f(clock,t)
      gl.drawArrays(gl.TRIANGLES,0,length)
    }
  }

  function software(canvas) {
    const ctx = canvas.getContext('2d')
    const projected = faces.map(f => ({...f, screen:new Float32Array(8),z:0,color:''}))
    canvas.dataset.renderer = 'canvas'
    const colors = [
      [137,86,185],[38,12,48],[217,181,246],[251,28,51],[169,76,252],
      [246,11,39],[255,149,175],[180,65,241],[255,209,228]
    ]
    return (pose,t) => {
      const side = canvas.width
      ctx.clearRect(0,0,side,side)
      const glow=ctx.createRadialGradient(side*.5,side*.5,0,side*.5,side*.5,side*.19)
      glow.addColorStop(0,'rgba(255,128,95,'+(.5+.14*cos(t*1.2))+')')
      glow.addColorStop(.34,'rgba(255,16,56,.35)')
      glow.addColorStop(1,'rgba(255,5,28,0)')
      for (const f of projected) {
        const m=pose[f.joint], n=f.n
        f.z=0
        for(let j=0;j<f.count;j++) {
          const x=f.p[j*3], y=f.p[j*3+1], z=f.p[j*3+2]
          const depth=m[2]*x+m[5]*y+m[8]*z
          const k=.3575*side/(1-.127*depth)
          f.screen[j*2]=side*.5+k*(m[0]*x+m[3]*y+m[6]*z)
          f.screen[j*2+1]=side*.5-k*(m[1]*x+m[4]*y+m[7]*z)
          f.z+=depth/f.count
        }
        const a=m[0]*n[0]+m[3]*n[1]+m[6]*n[2]
        const b=m[1]*n[0]+m[4]*n[1]+m[7]*n[2]
        const c=m[2]*n[0]+m[5]*n[1]+m[8]*n[2]
        const h=a*.51+b*.73-c*.45
        const rim=abs(h)
        const shine=max(0,1-abs(.74-rim)*6)**2
        const lum=.32+rim*.9+.19*cos(f.screen[0]/side*19+t*.38)
        const [r,g,blue]=colors[f.material]
        const v=f.joint===3?1.4*lum+.08:lum
        const spec=shine*(f.material===1?27:140)
        f.color='rgb('+((r*v+spec)|0)+','+((g*v+spec)|0)+','+((blue*v+spec)|0)+')'
      }
      projected.sort((a,b)=>a.z-b.z)
      ctx.lineWidth=.74
      for (const f of projected) {
        const p=f.screen
        ctx.beginPath()
        ctx.moveTo(p[0],p[1])
        for(let i=1;i<f.count;i++)ctx.lineTo(p[i*2],p[i*2+1])
        ctx.closePath()
        ctx.fillStyle=ctx.strokeStyle=f.color
        ctx.fill()
        ctx.stroke()
        if (f.joint===3 && f.material!==8) {
          ctx.globalCompositeOperation='lighter'
          ctx.fillStyle=glow
          ctx.fill()
          ctx.globalCompositeOperation='source-over'
        }
      }
    }
  }

  function matrix(x,y,z) {
    const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z)
    return [c*e,c*f,-d,b*d*e-a*f,b*d*f+a*e,b*c,a*d*e+b*f,a*d*f-b*e,a*c]
  }

  let display = host.querySelector('canvas')
  let paintMesh
  function backup() {
    const replacement = display.cloneNode(false)
    display.replaceWith(replacement)
    display = replacement
    paintMesh = software(display)
  }
  try {
    paintMesh = gpu(display)
    display.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      backup()
      draw()
    })
  } catch (error) {
    if (error.message !== 'WebGL unavailable') console.warn('Could not compile HIRO shader',error)
    backup()
  }

  const motes = document.querySelector('#motes')
  const dust = motes.getContext('2d')
  let seed=97483
  const rng=()=>((seed=seed*16807%2147483647)/2147483647)
  const stars=Array.from({length:125},()=>[rng(),rng(),rng(),rng()*6.28])
  function drawDust(time,scroll) {
    const w=motes.width,h=motes.height
    dust.clearRect(0,0,w,h)
    for(const [dx,dy,depth,phase] of stars){
      const x=dx*w+sin(time*.16+phase)*16
      const y=((dy+2-time*(.004+.009*depth)-scroll*depth*.27)%1+1)%1*h
      const r=(.56+1.33*depth*depth)*w/1400
      const strength=(.55+.4*cos(time*.68+phase))*depth*(dx<.42?.36:1)
      dust.fillStyle='rgba(255,209,232,'+strength+')'
      dust.beginPath()
      dust.arc(x,y,r,0,Math.PI*2)
      dust.fill()
      if(depth>.78) {
        dust.fillStyle='rgba(255,78,153,'+strength*.13+')'
        dust.beginPath()
        dust.arc(x,y,r*3.5,0,Math.PI*2)
        dust.fill()
      }
    }
  }

  let last=0, elapsed=0, raf, visible=true, paused=media.matches
  let target=0, dragAngle=0, drag=null, x=0, y=0, tilt=0, lean=0
  function draw() {
    const progress = paused ? 0 : max(0,min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))
    positionWorld()
    const angle = dragAngle + tilt*.38 + (paused ? 0 : flight.turn)
    const t=elapsed
    paintMesh([
      matrix(.42+sin(.21*t)*.16+lean*.3, -.63+angle*.54, .51+t*.12+progress*.62),
      matrix(-.99+lean*.48+.15*sin(.34*t),.38+angle,.63-t*.12-progress*.74),
      matrix(.44+angle*.12,.69+.28*sin(t*.3)+tilt*.36, -.77+t*.25),
      matrix(.11+lean*.19,t*.33+angle*1.4,-.137+sin(.29*t)*.067),
      matrix(.28+.22*sin(t*.12),.08+angle*.21,t*.085+progress*.67)
    ],t)
    drawDust(t,progress)
    host.style.setProperty('--lift',(sin(t*1.12)*7)+'px')
    host.classList.add('ready')
  }
  function tick(now) {
    raf=null
    const delay=display.dataset.renderer==='webgl' ? 1000/51 : 1000/22
    if(!last || now-last>=delay) {
      const dt=last?min((now-last)/1000,.08):0
      last=now
      if(!paused) elapsed+=dt
      const weight=paused?1:1-Math.exp(-dt*7)
      tilt+=(x-tilt)*weight
      lean+=(y-lean)*weight
      dragAngle+=(target-dragAngle)*weight
      draw()
    }
    request()
  }
  function request() {
    if(raf || document.hidden || !visible || paused || document.querySelector('dialog[open]')) return
    raf=requestAnimationFrame(tick)
  }
  function scale() {
    const size=Math.round(min(1200,max(innerWidth<=740?innerWidth*1.05:innerWidth*.65,display.clientWidth)*min(1.6,devicePixelRatio)))
    if (size!==display.width) display.width=display.height=max(1,size)
    const rect=motes.getBoundingClientRect()
    motes.width=min(1800,max(800,Math.round(rect.width)))
    motes.height=Math.round(motes.width*rect.height/max(rect.width,1))
    draw()
  }
  function setPause(value) {
    paused=value
    if(paused) { cancelAnimationFrame(raf); raf=null }
    document.documentElement.classList.toggle('still',paused)
    motion.setAttribute('aria-label',paused?'Activar movimiento':'Pausar movimiento')
    motion.querySelector('span').textContent=paused?'Activar movimiento':'Pausar movimiento'
    motion.querySelector('use').setAttribute('href',paused?'#i-play':'#i-pause')
    window.dispatchEvent(new Event('hiromotion'))
    draw()
    request()
  }
  motion.addEventListener('click',()=>setPause(!paused))
  media.addEventListener('change',()=>setPause(media.matches))
  window.addEventListener('resize',scale)
  document.addEventListener('visibilitychange',request)
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('close',request))
  window.addEventListener('pointermove',e=>{
    if (!paused && e.pointerType==='mouse') {
      x=e.clientX/innerWidth-.6
      y=e.clientY/innerHeight-.48
    }
  })
  host.addEventListener('pointerdown',e=>{
    drag=[e.clientX,target]
    host.setPointerCapture(e.pointerId)
  })
  host.addEventListener('pointermove',e=>{
    if(!drag)return
    target=drag[1]+(e.clientX-drag[0])*.014
    if(paused){dragAngle=target;draw()}
  })
  host.addEventListener('lostpointercapture',()=>{drag=null})
  host.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    target+=e.key==='ArrowLeft'?-.36:.36
    if(paused){dragAngle=target;draw()}
  })
  window.addEventListener('scroll', () => {
    positionWorld()
    request()
  }, {passive:true})
  positionWorld()
  scale()
  setPause(paused)
})()
