import { seedLines } from '../model/seed.constant.ts'
import { introDuration } from './timeline.util.ts'

export function assemblyStage(ms: number) {
  const t = ms + introDuration
  return t < 5500
    ? 'letters'
    : t < 9100
      ? 'words'
      : t < 12000
        ? 'phrases'
        : 'wrapping'
}

// The four visible lines land three meridians apart on the near side.
// Between them, more copies fill in the shell as it turns.
export function strandLayout(row: number, measure: (s: string) => number) {
  const { text } = seedLines[row]
  const language = row % 4
  const primary = 20 - 3 * language
  const width = measure(text)
  const words = text.split(' ')
  let prefix = '',
    left = 0,
    word = 0
  return Array.from(text, (letter, i) => {
    prefix += letter
    const end =
      i === text.length - 1 ? 1 : 0.003 + (0.994 * measure(prefix)) / width
    const index = word / (words.length - 1)
    const cell = {
      letter,
      left,
      right: end,
      language,
      primary,
      word: index,
      advance: width / 80,
      id: i + language * 41 + 1,
    }
    left = end
    if (letter === ' ') word++
    return cell
  })
}

// Each letter keeps the same texture coordinates from free flight until landing.
// Flat text is placed in camera space. The final point is on the rotating mesh.
export const assemblyVertex = `
 attribute vec4 glyph;
 attribute vec3 strand;
 uniform float seconds;
 uniform vec4 layoutSize;
 uniform mat3 orbit;
 varying vec2 st;
 varying vec3 N;
 varying float alpha, bent;
 float randomValue(float p){return fract(sin(p*78.233)*43758.5453);}
 float ease(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
 void main(){
   st=uv;
   vec4 target=modelViewMatrix*vec4(position,1.);
   N=normalMatrix*normal;
   alpha=1.; bent=1.;
   gl_Position=projectionMatrix*target;
   if(seconds>=${introDuration / 1000}.)return;
   float lang=strand.x, row=strand.y, mainRow=strand.z;
   float word=glyph.y, id=glyph.z, advance=glyph.w;
   float seed=randomValue(id);
   float phase=6.283185*seed;
   float t=seconds;
   float arrival=ease((t-.18-.29*lang-1.42*seed)/3.04);
   float join=ease((t-6.15-.24*lang-.34*word)/1.86);
   float wrap=ease((t-12.-.23*lang-.62*uv.x)/4.65);
   float wave=sin(3.141593*wrap);
   float echoes=abs(row-mainRow);
   float band=1.5-lang;
   float unit=layoutSize.z;
   float gap=layoutSize.w;
   vec2 page=layoutSize.xy;
   vec2 letter=vec2((uv.x-glyph.x)*advance,uv.y*32.-row-.5)*unit;
   float center=(glyph.x-.5)*advance*unit;
   float spread=(1.-join);
   float size=mix(.78,1.,join);
   float drift=sin(phase+t*.69);
   vec2 sky=page*vec2((randomValue(id+105.)-.5)*.94,randomValue(id+320.)*.65-.305);
   sky+=unit*vec2(cos(t*.8+phase),drift)*.76;
   // Before they join words, the characters orbit the same planting point.
   vec2 pivot=vec2(0.,.415*page.y);
   vec3 loose=orbit*vec3(sky+pivot,-(.08+.32*seed)*page.y);
   sky=loose.xy-pivot;
   // Break the lines into separate, gently bobbing groups of words.
   float beat=word*5.1+lang*2.05;
   vec2 grouped=vec2(center*size+spread*(word-.5)*unit*3.26,
     band*gap+gap*.27*spread*sin(beat+t*.55));
   grouped.y+=.06*unit*sin(.9*t+lang);
   vec2 flight=mix(sky,grouped,arrival)+sin(arrival*3.141593)*vec2(
     sin(phase)*.095*page.x,cos(phase)*.073*page.y);
   float spin=(seed-.5)*2.35*(1.-arrival)+.08*spread*sin(beat+t*.55)*arrival;
   vec2 local=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*letter;
   flight+=local*mix(.32+.33*seed,size,arrival);
   vec4 sheet=modelViewMatrix*vec4(0.,0.,0.,1.);
   sheet.xy+=flight;
   vec4 p=mix(sheet,target,wrap);
   p.xy+=wave*vec2(unit*(.85*sin(uv.x*4.+lang)-.3*band),
     gap*(.81*sin(uv.x*3.14159+lang*.56)-.38+(.055*(row-mainRow))));
   p.z+=wave*.26*gap*cos(uv.x*6.283185+lang);
   // Let the four originals curl first. The echoes emerge as they separate.
   alpha=(.42+.48*seed+.1*drift)*(1.-arrival)+arrival;
   if(echoes>.5)alpha*=ease((wrap-.44-.009*echoes)/.34);
   bent=wrap;
   gl_Position=projectionMatrix*p;
 }
`
