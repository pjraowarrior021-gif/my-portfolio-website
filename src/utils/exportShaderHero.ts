import { safeAccentColor } from './sanitize';

export const SHADER_HERO_SLUGS = [
  'simplex-ocean',
  'aurora-field',
  'attractor-swarm',
  'plasma-caustics',
  'voronoi-crystal',
] as const;

export type ShaderHeroSlug = (typeof SHADER_HERO_SLUGS)[number];

export function isShaderHeroTemplate(slug: string | undefined | null): slug is ShaderHeroSlug {
  if (!slug) return false;
  return (SHADER_HERO_SLUGS as readonly string[]).includes(slug);
}

function hexToRgbVec3(hex: string, fallback: string): string {
  const clean = safeAccentColor(hex, fallback).slice(1);
  const r = (parseInt(clean.slice(0, 2), 16) / 255).toFixed(3);
  const g = (parseInt(clean.slice(2, 4), 16) / 255).toFixed(3);
  const b = (parseInt(clean.slice(4, 6), 16) / 255).toFixed(3);
  return `vec3(${r},${g},${b})`;
}

export interface LiveShaderHeroOptions {
  slug: string;
  bg: string;
  accent: string;
}

/**
 * Tiny dependency-free vanilla WebGL fragment shader for exported shader-family heroes.
 * Pauses off-screen via IntersectionObserver, respects prefers-reduced-motion,
 * and leaves the static fallback visible if WebGL is unavailable.
 */
export function buildLiveShaderHeroScript({ slug, bg, accent }: LiveShaderHeroOptions): string {
  const bgVec = hexToRgbVec3(bg, '#090D10');
  const acVec = hexToRgbVec3(accent, '#B33A1B');
  const mode =
    slug === 'aurora-field'
      ? 1
      : slug === 'attractor-swarm'
        ? 2
        : slug === 'plasma-caustics'
          ? 3
          : slug === 'voronoi-crystal'
            ? 4
            : 0;

  return `(function(){
  var host = document.getElementById('liveShaderHero');
  if (!host) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canvas = document.createElement('canvas');
  canvas.className = 'shader-hero-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  var gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
  var fs = 'precision mediump float;uniform vec2 r;uniform float t;' +
    'void main(){vec2 uv=gl_FragCoord.xy/max(r,vec2(1.0));vec2 c=uv-0.5;float d=length(c);' +
    'vec3 bg=${bgVec};vec3 ac=${acVec};float m=0.0;' +
    (${mode} === 0 ? 'm=0.5+0.5*sin(uv.x*7.0+t*0.7+sin(uv.y*5.0-t*0.4));' :
     ${mode} === 1 ? 'm=0.5+0.5*sin(uv.y*6.0+sin(uv.x*4.0+t*0.5)*1.4);' :
     ${mode} === 2 ? 'm=smoothstep(0.45,0.05,d)*(0.55+0.45*sin(atan(c.y,c.x)*5.0-t*0.8));' :
     ${mode} === 3 ? 'm=0.5+0.5*sin((uv.x+uv.y)*9.0+t*0.8)*cos((uv.x-uv.y)*8.0-t*0.6);' :
                     'm=abs(sin(uv.x*10.0+t*0.3)*sin(uv.y*10.0-t*0.25));') +
    'vec3 col=mix(bg,ac,clamp(m*0.38,0.0,0.45));gl_FragColor=vec4(col,0.92);}';
  function compile(type, src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return gl.getShaderParameter(s,gl.COMPILE_STATUS)?s:null;}
  var v=compile(gl.VERTEX_SHADER,vs), f=compile(gl.FRAGMENT_SHADER,fs);
  if(!v||!f) return;
  var prog=gl.createProgram();gl.attachShader(prog,v);gl.attachShader(prog,f);gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  var loc=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  var uR=gl.getUniformLocation(prog,'r'), uT=gl.getUniformLocation(prog,'t');
  host.insertBefore(canvas, host.firstChild);
  var raf=0, active=true, lost=false, start=performance.now();
  function renderFrame(now){
    if(lost) return;
    gl.uniform2f(uR,canvas.width,canvas.height);
    gl.uniform1f(uT,reduced?0:(now-start)/1000);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  function resize(){
    if(lost) return;
    var w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    canvas.width=Math.min(w,640);canvas.height=Math.min(h,640);
    gl.viewport(0,0,canvas.width,canvas.height);
    if(reduced) renderFrame(start);
  }
  function draw(now){
    if(!active||lost) return;
    renderFrame(now);
    if(!reduced) raf=requestAnimationFrame(draw);
  }
  canvas.addEventListener('webglcontextlost', function(e){
    e.preventDefault();
    lost=true;
    active=false;
    if(raf){cancelAnimationFrame(raf);raf=0;}
  }, false);
  resize();
  if(!reduced) draw(start);
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){
      if(lost) return;
      var vis=es.some(function(e){return e.isIntersecting;});
      if(vis&&!active){active=true;draw(performance.now());}
      else if(!vis){active=false;if(raf){cancelAnimationFrame(raf);raf=0;}}
    }).observe(host);
  }
  window.addEventListener('resize', resize, { passive: true });
})();`;
}
