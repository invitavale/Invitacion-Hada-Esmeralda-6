(() => {
'use strict';
const $ = id => document.getElementById(id), raiz = document.documentElement, cuerpo = document.body;
const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
raiz.classList.add('js', 'cerrada');
scrollTo(0, 0);
try { history.scrollRestoration = 'manual' } catch (e) {}

/* ---------- fecha: todo sale de data-iv-fecha ---------- */
const iso = cuerpo.dataset.ivFecha, fin = new Date(iso).getTime();
const [, A, M, D, h, m] = iso.match(/(\d+)-(\d+)-(\d+)T(\d+):(\d+)/).map(Number);
const MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const DIA = 'Domingo Lunes Martes Miércoles Jueves Viernes Sábado'.split(' ');
const mes = MES[M - 1], sem = new Date(A, M - 1, D).getDay();
$('cal-mes').textContent = mes[0].toUpperCase() + mes.slice(1) + ' ' + A;
$('cal-dia').textContent = `${DIA[sem]} ${D}, ${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
$('pie-fecha').textContent = `${D} de ${mes}, ${A}`;
{
  let s = [...'LMMJVSD'].map(d => `<u>${d}</u>`).join('') + '<span></span>'.repeat((new Date(A, M - 1, 1).getDay() + 6) % 7);
  for (let d = 1, n = new Date(A, M, 0).getDate(); d <= n; d++) s += d === D ? `<span class="hoy"><i class="perla"></i>${d}</span>` : `<span>${d}</span>`;
  $('cal').innerHTML = s;
}
const cuenta = () => {
  const s = Math.max(0, Math.floor((fin - Date.now()) / 1000));
  $('dias').textContent = Math.floor(s / 86400); $('horas').textContent = Math.floor(s / 3600) % 24;
  $('min').textContent = Math.floor(s / 60) % 60; $('seg').textContent = s % 60;
};
cuenta(); setInterval(cuenta, 1000);
$('mapa').href = cuerpo.dataset.mapa; $('subir').href = cuerpo.dataset.fotos;

/* ---------- música ---------- */
const audio = $('cancion'), bm = $('musica');
const pinta = () => { bm.classList.toggle('muda', audio.paused); bm.setAttribute('aria-label', audio.paused ? 'Poner música' : 'Pausar música') };
audio.addEventListener('play', pinta); audio.addEventListener('pause', pinta);
const suena = () => audio.play().catch(pinta);
bm.onclick = () => audio.paused ? suena() : audio.pause();
let sonaba = false;
document.addEventListener('visibilitychange', () => { if (document.hidden) { sonaba = !audio.paused; audio.pause() } else if (sonaba) suena() });

/* ---------- WebGL ---------- */
const CAUS = `float caus(vec2 u,float t){vec2 p=mod(u*6.2832,6.2832)-250.,i=p;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)/.005),p.y/(cos(i.y+k)/.005)));}c/=4.;return pow(abs(1.17-pow(c,1.4)),8.);}`;
function gl(cv, frag, op) {
  const g = cv.getContext('webgl', op); if (!g) return null;
  const pr = g.createProgram();
  for (const [t, s] of [[g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [g.FRAGMENT_SHADER, 'precision highp float;' + frag]]) {
    const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(pr, o);
    if (!g.getShaderParameter(o, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(o)); return null }
  }
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
  g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'a'); g.linkProgram(pr); g.useProgram(pr); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const U = {}; const u = (n, ...v) => g['uniform' + v.length + 'f'](U[n] ??= g.getUniformLocation(pr, n), ...v);
  return { g, u, pr, pinta: () => g.drawArrays(g.TRIANGLES, 0, 3) };
}

/* entrada: el nombre sobre el agua con su reflejo; al tocar la perla la onda descubre la portada */
const ent = $('entrada'), ce = $('agua-entrada'), port = $('portada');
let E = null, toque = 0, viva = true, listas = 0;
const FE = CAUS + `
uniform vec2 R,P,C;uniform float T,K,S,H,V;uniform vec4 F;uniform sampler2D f,q;
vec4 nombre(vec2 p){vec2 u=(p-F.xy)/F.zw;return (u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec4(0):texture2D(f,u);}
vec3 esc(vec2 p){vec3 c;vec2 m=vec2(R.x*.5,H);
 if(p.y<H){float y=p.y/H;c=mix(vec3(.03,.22,.17),vec3(.10,.48,.37),smoothstep(0.,.7,y));c=mix(c,vec3(.20,.60,.47),smoothstep(.55,1.,y));
  float g=length((p-vec2(m.x,H*.62))/vec2(H*.62,H*.5));c+=vec3(.12,.17,.13)*exp(-g*g*1.8);}
 else{float d=(p.y-H)/(R.y-H);c=mix(vec3(.17,.56,.44),vec3(.015,.14,.105),pow(d,.6));
  float z=1./(d+.16);c+=vec3(.6,.95,.78)*min(caus(vec2((p.x-m.x)/R.y*z*.55,z*.32),T*.55+20.),1.)*.5*(1.-d);
  float w=sin((p.y-H)*.16/(.4+d)-T*2.2)*(2.+16.*d);vec4 a=nombre(vec2(p.x+w,H+6.-(p.y-H)*1.55));c=mix(c,a.rgb/max(a.a,.01),a.a*.42*(1.-smoothstep(.0,.6,d)));}
 float e=length((p-m-vec2(0,2))/vec2(1.,.12));float o=sin(e*.085-T*1.6);c+=vec3(1.,.95,.78)*smoothstep(.93,1.,o)*exp(-e*.0085)*.45*step(H-26.,p.y);
 vec4 a=nombre(p);return mix(c,a.rgb/max(a.a,.01),a.a*V);}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*S-gl_FragCoord.y)/S;vec3 c;
 if(K<0.)c=esc(p);else{vec2 v=p-C;float r=length(v),L=length(R)*1.15,Q=L*(1.-pow(1.-min(K/2.3,1.),2.2)),x=r-Q;
  float a=smoothstep(3.1,1.2,K);vec2 o=v/max(r,1.)*(sin(x*.055)*exp(-abs(x)*.012)*26.+sin(x*.03)*exp(min(x,0.)*.0035)*9.*step(x,0.))*a;
  float s=max(P.x/740.,P.y/804.);vec2 im=(p+o-(P-vec2(740.,804.)*s)*vec2(P.x<700.?.43:.5,.08))/(vec2(740.,804.)*s);
  c=x>4.?esc(p+o):mix(texture2D(q,im).rgb,esc(p+o),smoothstep(-22.,4.,x));
  c+=vec3(1.,.97,.85)*(exp(-x*x/260.)*.5+exp(-x*x/5200.)*.22)*a;}
 gl_FragColor=vec4(c,1);}`;
/* dibuja el nombre en nácar con borde dorado. Va nítido encima del agua (canvas .letrero)
   y como textura para el reflejo. Devuelve dónde va: [x, y, ancho, alto] */
function letrero(g, texto, w, hor, padre) {
  const s = Math.min(Math.max(devicePixelRatio || 1, 2), 3), px = Math.min(w * .275, 124) * s, f = `${px}px "Great Vibes"`;
  const t = padre.querySelector('.letrero') || padre.appendChild(document.createElement('canvas')), x = t.getContext('2d');
  t.className = 'letrero'; t.setAttribute('aria-hidden', 'true');
  x.font = f; const m = x.measureText(texto), aire = 16 * s, l = m.actualBoundingBoxLeft + aire, arr = m.actualBoundingBoxAscent + aire;
  t.width = l + m.actualBoundingBoxRight + aire; t.height = arr + m.actualBoundingBoxDescent + aire;
  x.font = f; x.lineJoin = x.lineCap = 'round';
  const oro = x.createLinearGradient(0, 0, t.width, t.height);
  [['#fff0c0', 0], ['#c9973f', .3], ['#ffe9ae', .5], ['#b98532', .72], ['#ffeebd', 1]].forEach(([c, p]) => oro.addColorStop(p, c));
  const nacar = x.createLinearGradient(0, aire, 0, t.height - aire);
  [['#ffffff', 0], ['#fffdf6', .45], ['#fff1cf', .72], ['#f6d793', 1]].forEach(([c, p]) => nacar.addColorStop(p, c));
  x.shadowColor = '#022017b3'; x.shadowBlur = px * .05; x.shadowOffsetY = px * .02;
  x.strokeStyle = oro; x.lineWidth = px * .024; x.strokeText(texto, l, arr);
  x.shadowColor = 'transparent';
  x.fillStyle = nacar; x.fillText(texto, l, arr);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, t);
  const k = Math.min(1, (w - 8) / (t.width / s)), fw = t.width / s * k, fh = t.height / s * k, F = [(w - fw) / 2, hor + 22 - fh, fw, fh];
  t.style.cssText = `left:${F[0]}px;top:${F[1]}px;width:${fw}px;height:${fh}px`;
  F.lienzo = t; return F;
}
const borde = g => { for (const [a, b] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, a, b) };
const letra = () => document.fonts.load('80px "Great Vibes"', 'Yerianny').catch(() => {});
function medir() {
  const w = ent.clientWidth, H = ent.clientHeight, s = Math.min(devicePixelRatio || 1, 2) * (w > 900 ? .7 : 1);
  ce.width = w * s; ce.height = H * s; E.g.viewport(0, 0, ce.width, ce.height);
  const hor = Math.min(H * .47, document.querySelector('.ent-texto').offsetTop - 96), g = E.g;
  document.querySelector('.ent-cima').style.bottom = H - hor + 12 + 'px';
  g.activeTexture(g.TEXTURE0); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  E.f = letrero(g, document.querySelector('.ent-nombre').textContent, w, hor, ent);
  E.u('R', w, H); E.u('S', s); E.u('H', hor); E.u('P', port.clientWidth, port.clientHeight);
  const b = document.querySelector('#perla .perla').getBoundingClientRect(); E.u('C', b.left + b.width / 2, b.top + b.height / 2);
}
function cuadro(t) {
  if (!viva) return;
  t /= 1000; const k = toque ? performance.now() / 1000 - toque : -1;
  E.u('T', t); E.u('K', k); const baja = Math.sin(t * 1.1) * 4;
  E.u('F', E.f[0], E.f[1] + baja, E.f[2], E.f[3]); E.u('V', k < 0 ? 0 : 1); E.pinta();
  E.f.lienzo.style.transform = `translateY(${baja}px)`; if (k >= 0) E.f.lienzo.style.display = 'none'; // ya lo mueve la onda
  if (k > 3) cerrar(); else requestAnimationFrame(cuadro);
}
function cerrar() {
  viva = false; ent.classList.add('ida');
  setTimeout(() => { ent.remove(); E?.g.getExtension('WEBGL_lose_context')?.loseContext() }, 700);
}
if (!calma) E = gl(ce, FE, { alpha: false, antialias: false });
if (E) {
  const g = E.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, g.createTexture()); borde(g);
  g.uniform1i(g.getUniformLocation(E.pr, 'f'), 0); g.uniform1i(g.getUniformLocation(E.pr, 'q'), 1);
  letra().then(() => { if (!viva) return; medir(); listas++; ent.classList.add('gl'); requestAnimationFrame(cuadro) });
  const im = new Image(); im.onload = () => {
    if (!viva) return; g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, g.createTexture()); borde(g);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); listas++;
  }; im.src = 'portada.jpg';
  addEventListener('resize', () => viva && ent.classList.contains('gl') && !toque && medir());
} else ce.remove();
function entrar(conMusica) {
  if (toque) return; toque = performance.now() / 1000;
  if (conMusica) suena(); else pinta();
  ent.classList.add('tocada'); raiz.classList.remove('cerrada'); bm.hidden = false;
  setTimeout(() => cuerpo.classList.add('dentro'), E ? 1300 : 0);
  if (!E || listas < 2) cerrar();
  fondo();
}
$('perla').onclick = () => entrar(true); $('sin-musica').onclick = () => entrar(false);

/* fondo de la laguna: luz del agua y burbujas, más tenue mientras más profundo */
function fondo() {
  const cv = $('agua'), lag = $('laguna'); if (calma) return cv.remove();
  const G = gl(cv, CAUS + `
uniform vec2 R;uniform float T,Y,D,S;
float az(float n){return fract(sin(n*91.7)*43758.5);}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*S-gl_FragCoord.y)/S;float y=p.y+Y;float e=min(R.x,900.);
 float a=min(caus((p+vec2(0.,Y*.92))/e*.95,T*.45+9.),1.)*.36*(1.-D*.75);
 float an=atan(p.x-R.x*.65,p.y+Y*.25+260.);a+=(.5+.5*sin(an*23.+T*.25))*(.5+.5*sin(an*41.-T*.18))*.17*exp(-(y)/1500.);
 for(int i=0;i<13;i++){float n=float(i),r=2.+az(n)*6.;vec2 b=vec2(az(n+3.)*R.x+sin(T*.9+n)*12.,R.y+30.-mod(T*(22.+az(n+7.)*34.)+az(n+5.)*R.y+Y*.25,R.y+60.));float d=length(p-b);
  a+=smoothstep(1.3,0.,abs(d-r))*.26+smoothstep(r*.45,0.,length(p-b+r*.35))*.3;}
 a*=smoothstep(0.,150.,y);gl_FragColor=vec4(vec3(.80,1.,.89)*a,a);}`, { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!G) return cv.remove();
  let s = 1, w = 0, H = 0, antes = 0;
  const mide = () => { w = cv.clientWidth; H = cv.clientHeight; s = w > 900 ? .6 : 1.25; cv.width = w * s; cv.height = H * s; G.g.viewport(0, 0, cv.width, cv.height); G.u('R', w, H); G.u('S', s) };
  mide(); addEventListener('resize', mide);
  requestAnimationFrame(function q(t) {
    requestAnimationFrame(q);
    if (t - antes < 31 || document.hidden) return; antes = t;
    const b = lag.getBoundingClientRect(); if (b.top > innerHeight) return;
    G.u('T', t / 1000 % 600); G.u('Y', Math.max(0, -b.top)); G.u('D', Math.min(1, Math.max(0, -b.top) / (b.height - H))); G.pinta();
  });
}

/* cierre: la misma agua de la entrada */
function cierre() {
  const pie = $('cierre'), cv = $('agua-cierre'), nombre = pie.querySelector('.firma');
  const N = gl(cv, FE, { alpha: false, antialias: false });
  if (!N) return cv.remove();
  const g = N.g; let F, ve = false, antes = 0;
  g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  borde(g); N.u('K', -1);
  function mide() {
    const w = cv.clientWidth, H = cv.clientHeight, s = Math.min(devicePixelRatio || 1, 2) * (w > 900 ? .8 : 1), hor = H * .49;
    cv.width = w * s; cv.height = H * s; g.viewport(0, 0, cv.width, cv.height);
    F = letrero(g, nombre.textContent, w, hor, pie); N.u('R', w, H); N.u('S', s); N.u('H', hor);
  }
  const cuadro = t => {
    if (!ve) return; requestAnimationFrame(cuadro);
    if (t - antes < 31 || document.hidden) return; antes = t; t = t / 1000 % 600;
    N.u('T', t); const baja = Math.sin(t * 1.1) * 3; N.u('F', F[0], F[1] + baja, F[2], F[3]); N.pinta(); F.lienzo.style.transform = `translateY(${baja}px)`;
  };
  letra().then(() => {
    mide(); pie.classList.add('gl'); let wa = cv.clientWidth; addEventListener('resize', () => { if (cv.clientWidth !== wa) { wa = cv.clientWidth; mide() } });
    new IntersectionObserver(l => { const v = l[l.length - 1].isIntersecting; if (v && !ve) { ve = true; requestAnimationFrame(cuadro) } else ve = v }, { rootMargin: '80px' }).observe(cv);
  });
}
if (calma) $('agua-cierre').remove(); else {
  const o = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { o.disconnect(); cierre() } }, { rootMargin: '900px' }); o.observe($('cierre'));
}

/* ---------- aparición ---------- */
const ojo = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vista'); ojo.unobserve(e.target) } }), { threshold: .18, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('.sube').forEach(e => ojo.observe(e));

/* ---------- retratos ---------- */
{
  const tira = $('tira'), fs = [...tira.children], hilo = $('hilo'); let act = 0, reloj;
  const ir = i => tira.scrollTo({ left: fs[i].offsetLeft - (tira.clientWidth - fs[i].clientWidth) / 2, behavior: calma ? 'auto' : 'smooth' });
  const bs = fs.map((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Ver foto ' + (i + 1)); b.innerHTML = '<span class="perla"></span>'; b.onclick = () => { para(); ir(i) }; hilo.append(b); return b });
  const mira = () => {
    const c = tira.scrollLeft + tira.clientWidth / 2; let best = 9;
    fs.forEach((f, i) => { const d = Math.min(1, Math.abs(f.offsetLeft + f.clientWidth / 2 - c) / f.clientWidth); f.style.setProperty('--d', d.toFixed(3)); if (d < best) { best = d; act = i } });
    bs.forEach((b, i) => b.setAttribute('aria-current', i === act));
  };
  const para = () => clearInterval(reloj);
  tira.addEventListener('scroll', mira, { passive: true }); addEventListener('resize', mira); mira();
  for (const ev of ['pointerdown', 'touchstart', 'wheel', 'keydown']) tira.addEventListener(ev, para, { passive: true });
  tira.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); ir((act + d + fs.length) % fs.length) } });
  if (!calma) new IntersectionObserver(l => { para(); if (l[0].isIntersecting) reloj = setInterval(() => ir((act + 1) % fs.length), 3200) }, { threshold: .5 }).observe(tira);
}

/* ---------- QR formado por perlas ---------- */
{
  const cv = $('qr'), x = cv.getContext('2d'), q = qrcode(0, 'M'); q.addData(cuerpo.dataset.fotos); q.make();
  const n = q.getModuleCount(), LADO = 288, MARG = 26, u = (LADO - 2 * MARG) / n; let W, H, L = [], t0 = 0, corre = false;
  const bola = (a, b, c) => { const k = document.createElement('canvas'); k.width = k.height = 40; const g = k.getContext('2d'), r = g.createRadialGradient(14, 12, 1, 20, 20, 19); r.addColorStop(0, a); r.addColorStop(.45, b); r.addColorStop(1, c); g.fillStyle = r; g.beginPath(); g.arc(20, 20, 19, 0, 7); g.fill(); return k };
  const verde = bola('#c4ffe6', '#1f9470', '#05382a'), perla = bola('#fff', '#f3e6dc', '#9fb0a4');
  function arma() {
    const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    const ox = (W - LADO) / 2 + MARG, oy = (H - LADO) / 2 + MARG - 8; L = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) {
      const a = Math.random() * 6.283, R = 60 + Math.random() * 230;
      L.push({ x: ox + c * u, y: oy + r * u, sx: W / 2 + Math.cos(a) * R * W / 400, sy: H / 2 + Math.sin(a) * R, r: 1.8 + Math.random() * 4.6, f: Math.random() * 6.28, p: Math.random() < .28, ret: .25 + .95 * (r / n) + Math.random() * .7, g: (Math.random() - .5) * 150 });
    }
  }
  const e3 = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, lim = k => Math.max(0, Math.min(1, k));
  function dibuja(T, s) {
    x.clearRect(0, 0, W, H);
    const pl = e3(lim((s - .5) / 1.1)), fij = lim((s - 3.1) / .5);
    if (pl > 0) {
      x.save(); x.globalAlpha = pl; x.translate(W / 2, H / 2 - 8); x.scale(.8 + .2 * pl, .8 + .2 * pl);
      x.shadowColor = '#02161099'; x.shadowBlur = 26; x.shadowOffsetY = 14; const g = x.createLinearGradient(-140, -140, 140, 140); g.addColorStop(0, '#fff'); g.addColorStop(.6, '#fcf4ea'); g.addColorStop(1, '#eadfce');
      x.fillStyle = g; x.beginPath(); x.roundRect(-LADO / 2, -LADO / 2, LADO, LADO, 34); x.fill(); x.shadowColor = 'transparent'; x.lineWidth = 2.5; x.strokeStyle = '#d9b566'; x.stroke(); x.restore();
    }
    if (fij < 1) for (const o of L) {
      const k = e3(lim((s - o.ret) / 1.5)), v = 1 - k, z = Math.sin(k * Math.PI) * o.g;
      const px = (o.sx + Math.sin(T * .8 + o.f) * 9) * v + (o.x + u / 2) * k + z, py = (o.sy + Math.cos(T * .7 + o.f) * 9) * v + (o.y + u / 2) * k + z * .4, r = o.r * v + u * .56 * k;
      if (o.p && k < .9) x.drawImage(perla, px - r, py - r, 2 * r, 2 * r); else x.drawImage(verde, px - r, py - r, 2 * r, 2 * r);
    }
    /* al terminar, cada perla queda como cuadrito plano para que cualquier teléfono lo lea */
    if (fij > 0) { x.globalAlpha = fij; x.fillStyle = '#063a2b'; for (const o of L) x.fillRect(o.x - .15, o.y - .15, u + .3, u + .3); x.globalAlpha = 1 }
  }
  const paso = t => {
    const s = t0 ? (t - t0) / 1000 : 0; dibuja(t / 1000, s);
    if (s > 3.7) { corre = false; return } if (corre) requestAnimationFrame(paso);
  };
  const anda = () => { if (!corre) { corre = true; requestAnimationFrame(paso) } };
  arma(); if (calma) dibuja(0, 9); else {
    dibuja(0, 0); let hecho = false;
    const ob = new IntersectionObserver(l => { const e = l[l.length - 1]; if (hecho) return; if (!e.isIntersecting) { corre = false; return } anda(); if (e.intersectionRatio > .6) { hecho = true; t0 = performance.now(); ob.disconnect() } }, { threshold: [0, .3, .62, .8] });
    ob.observe(cv); cv.onclick = () => { if (!corre) { arma(); t0 = performance.now(); anda() } };
  }
  let wa = innerWidth; addEventListener('resize', () => { if (innerWidth !== wa) { wa = innerWidth; const ya = t0 > 0; arma(); dibuja(0, ya || calma ? 9 : 0) } });
}

/* ---------- regalo ---------- */
{
  const d = $('regalo'), c = $('caja');
  const abre = () => { if (d.open || c.classList.contains('abre')) return; c.classList.add('abre'); setTimeout(() => d.showModal(), calma ? 0 : 950) };
  d.addEventListener('close', () => c.classList.remove('abre'));
  c.onclick = $('ver-regalo').onclick = abre;
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-copia]'); if (e.target === d || e.target.closest('[data-cerrar]')) return d.close(); if (!b) return;
    const s = $(b.dataset.copia), ok = () => { b.textContent = 'Copiado'; setTimeout(() => b.textContent = 'Copiar', 1600) };
    const marca = () => { getSelection().selectAllChildren(s); try { if (document.execCommand('copy')) ok() } catch (x) {} };
    navigator.clipboard ? navigator.clipboard.writeText(s.textContent).then(ok, marca) : marca();
  });
}
})();
