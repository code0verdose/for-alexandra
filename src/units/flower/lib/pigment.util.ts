import { rootT } from './soil.util'
import { DoubleSide, ShaderMaterial, Texture } from 'three'
export function pigment(atlas: Texture) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      atlas: { value: atlas },
      zoom: { value: 1 },
      gather: { value: 1 },
      bloom: { value: 1 },
    },
    vertexShader: `
   attribute float light;
   attribute vec4 part,growth;
   attribute vec3 along,center;
   uniform float gather,bloom,zoom;
   varying vec4 P;
   varying vec2 U;
   varying vec3 N;
   varying float L,fade; varying vec2 arc;
   const vec3 axis=vec3(.120,.768,.629);
   const vec3 base=-1.43*axis;
   vec3 mature(float t){
     return base+vec3(.62*sin(5.3*t)-.59*t+.052*sin(22.*t)+.022*sin(38.*t),-6.*t,.26*sin(6.*t)+.084*sin(17.*t));
   }
   // The growing spine starts at a fixed soil line. A hook straightens
   // from the base towards the tip while the upper internodes elongate.
   vec3 spine(float t){
     float s=1.-t/${rootT};
     float g=gather;
     float bend=1.-smoothstep(.105,.41,g);
     vec3 root=mature(${rootT});
     vec3 hook=vec3(.55*(cos(3.86*s)-1.),.99*s+.625*sin(3.91*s),.15*sin(5.*s));
     vec3 grown=mature(t)-root;
     vec3 shoot=mix(hook, grown*vec3(.32,.48,.68),1.-bend);
     vec3 shape=mix(shoot,grown,smoothstep(.22,1.,g));
     return root+shape*smoothstep(.0,.34,g);
   }
   void main(){
    P=part; L=light; N=normalMatrix*normal;
    float v=part.y;
    float stage=clamp(part.w*.030,0.,.30);
    float delay=stage+v*.14;
    float open=smoothstep(delay,delay+.56,bloom);
    vec3 p=position;
    vec3 head=spine(0.);
    if(part.z<.5){
      float h=dot(p,axis);
      vec3 radial=p-h*axis;
      vec3 bud=radial*(.535-.367*pow(v,4.))+axis*mix(-1.42,1.08,v);
      vec3 petal=mix(bud,p,open)-base;
      // The stem lifts the nodding bud before the outer tips unroll.
      float ball=smoothstep(.56,.99,gather);
      float tilt=1.12*(1.-smoothstep(.6,.97,gather));
      petal.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*petal.xy;
      petal+=radial*.09*sin(open*3.14159)*v;
      p=head+petal*ball;
      fade=smoothstep(.0,.12,ball);
    }else if(growth.w<0.){
      vec3 shell=position-mature(v);
      vec3 tangent=normalize(spine(v+.001)-spine(v)+vec3(0.,-.000001,0.));
      float twist=atan(tangent.x,-tangent.y)-atan(3.286*cos(5.3*v)-.59+1.144*cos(22.*v)+.836*cos(38.*v),6.);
      shell.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*shell.xy;
      float taper=mix(.65+.35*smoothstep(0.,.27,v),1.,smoothstep(.42,.86,gather));
      p=spine(v)+shell*(.32+.68*smoothstep(.13,.94,gather))*taper;

      fade=smoothstep(.0,.03,gather)*(1.-smoothstep(${rootT}-.01,${rootT}+.016,v));
    }else{
      float t=(base.y-growth.y)/6.;
      vec3 node=spine(t);
      vec3 limb=position-growth.xyz;
      float start=growth.w;
      float leaf=smoothstep(start,start+.39,gather);
      float unfold=smoothstep(start+.075,start+.46,gather);
      if(start>.5){
        // The sepals first enclose the developing flower and then peel back.
        float spread=smoothstep(.63,.97,gather);
        float shellSize=smoothstep(.12,.52,gather);
        float lift=smoothstep(.025,.24,gather);
        float len=.12+.61*lift+.62*shellSize;
        vec3 tangent=normalize(head-spine(.027)+vec3(0.,.00001,0.));
        // Fold six sepals into a pointed terminal shoot that follows the bending stem.
        vec3 right=normalize(cross(tangent,vec3(0.,0.,1.)));
        vec3 front=cross(right,tangent);
        float phi=atan(limb.z,limb.x);
        float curve=sin(3.14159*v);
        float radius=(.035*(1.-v)+(.053+.23*shellSize)*curve)*lift;
        float turn=phi+.88*v+(part.x-.5)*1.9;
        vec3 cover=tangent*(len*v-.052)+radius*(right*cos(turn)+front*sin(turn));
        // Stay clasped around the developing bud. The outer petals
        // and calyx then open together, leaving the stem junction intact.
        vec3 clasp=vec3(limb.x*.72,limb.y*.29+.58*v,limb.z*.77);
        vec3 calyx=mix(clasp,limb,smoothstep(.04,.64,bloom));
        p=head+mix(cover,calyx,spread);
        leaf=lift;
      }else{
        float dist=length(limb);
        float curl=(1.-unfold)*dist*1.17;
        vec3 folded=vec3(limb.x*.19,dist*.87,limb.z*.43);
        vec3 blade=mix(folded,limb,unfold);
        blade.y+=.27*sin(curl)*dist;
        blade.z+=.19*(1.-cos(curl))*dist;
        p=node+blade*leaf;
      }
      fade=smoothstep(.0,.10,leaf);
      if(part.z<1.5 && start<.5){
        float edge=abs(part.x-.5)*2.;
        float at=start+.09*v+.23*edge;
        fade*=smoothstep(at,at+.10,gather);
      }
    }
    vec3 tangent=mat3(modelViewMatrix)*along;
    vec2 dir=normalize(tangent.xy+vec2(.0001,0.));
    float orientation=dir.x<0.?-1.:1.;
    dir*=orientation;
    vec3 world=mat3(modelViewMatrix)*(position-center);
    U=vec2(dot(world.xy,dir),dot(world.xy,vec2(-dir.y,dir.x)));
    arc=uv*orientation;
    if(part.z>.5&&part.z<1.5)arc=vec2(uv.x*orientation,uv.y);
    if(growth.w<0.)arc=-arc;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `
   uniform float zoom,gather;
   uniform sampler2D atlas;
   varying vec4 P;
   varying vec2 U;
   varying vec3 N;
   varying float L,fade; varying vec2 arc;
   void main(){
    if(fade<.001)discard;
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
    float u=P.x, v=P.y;
    float edge=min(min(u,1.-u),1.-v);
    float rim=pow(1.-abs(n.z),3.);
    float key=dot(n,normalize(vec3(-.42,.72,.55)));
    float nearView=smoothstep(1.1,3.2,zoom);
    vec3 ink;
    if(P.z<.5){
      float t=clamp(.175+.63*L+.064*key+.16*v+.041*sin(P.w*24.)-.013*P.w,0.,1.);
      ink=mix(vec3(.55,.048,.177),vec3(.99,.36,.52),smoothstep(.0,.49,t));
      ink=mix(ink,vec3(1.,.732,.754),smoothstep(.33,.74,t));
      ink=mix(ink,vec3(1.,.92,.835),smoothstep(.62,1.,t));
      ink+=vec3(.068,.12,.102)*(rim*.76+exp(-edge*105.))*(.28+.72*v);
      ink*=.71+.29*smoothstep(.0,.78,v);
      ink=mix(vec3(.42,.67,.34),ink,smoothstep(.55,.87,gather));
    }else{
      float t=clamp(.08+.51*L+.31*key+.12*P.w+.12*rim,0.,1.);
      if(P.z<1.5){
        float x=abs(u-.5)*2.;
        t+=.25*exp(-x*45.)+.145*exp(-edge*82.)+.059*pow(.5+.5*cos((v-.24*x)*66.),9.);
      }
      ink=mix(vec3(.082,.22,.156),vec3(.46,.86,.60),t);
      ink+=vec3(.53,.36,.14)*pow(t,4.);
    }
    vec2 stroke=arc*vec2(1.,gl_FrontFacing?1.:-1.);
    // Slight perspective correction at glancing angles keeps the handwriting visible.
    if(P.z<.5) stroke=mix(stroke,U,vec2(.46,.24));
    stroke+=vec2(4.31,3.28)*P.w;
    if(P.z>.5&&P.z<1.5){
      float lengthwise=abs(arc.x);
      float r=abs(arc.y);
      float face=gl_FrontFacing?1.:-1.;
      float direction=arc.x<0.?-1.:1.;
      if(r<.026){
        // Isolate one luminous line along the midrib.
        stroke=vec2(lengthwise,-arc.y*face)*direction*.78;
        stroke+=vec2(.16, .04*(floor(P.w*31.)+.5));
        ink=mix(ink,vec3(.86,1.,.61),.87);
      }else{
        // Lines branch off the midrib and bend towards the leaf tip.
        float side=arc.y<0.?-1.:1.;
        float across=r-.026;
        float sweep=.58*across+.82*across*across;
        vec2 vein=vec2(.57*lengthwise+.86*across,.835*(lengthwise-sweep));
        stroke=vein*vec2(1.,side*face)*direction;
        stroke+=vec2(2.7,2.1)*P.w+vec2(.42,.34)*side;
        ink*=.73+.28*pow(.5+.5*cos(6.283185*vein.y/.12),3.);
      }
    }
    vec2 coord=stroke*vec2(.5,1.)/(32.*.040);
    float glyph=texture2D(atlas,coord,-.46*(1.-nearView)).r;
    float coverage=mix(min(1.,glyph*2.45),smoothstep(.04,.85,glyph),nearView);
    float alpha=coverage*fade;
    vec3 color=min(ink*1.07+.055*nearView,vec3(1.));
    // Premultiplied canvas alpha. Empty space between strokes shows the page behind the flower.
    gl_FragColor=vec4(color*alpha,alpha);
   }`,
  })
}
