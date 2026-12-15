import { axis, rootT, stemLength } from './stem.util'
import { DoubleSide, ShaderMaterial, Texture, Vector2 } from 'three'
export function pigment(atlas: Texture) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      atlas: { value: atlas },
      bend: { value: new Vector2() },
      zoom: { value: 1 },
      gather: { value: 1 },
      bloom: { value: 1 },
    },
    vertexShader: `
   attribute float light,azimuth;
   attribute vec4 part,growth;
   attribute vec3 along,center;
   uniform float gather,bloom,zoom;
   uniform vec2 bend;
   varying vec4 P;
   varying vec2 U;
   varying vec3 N;
   varying float L,fade; varying vec2 arc;
   const vec3 axis=vec3(${axis.x},${axis.y},${axis.z});
   const vec3 base=-1.43*axis;
   vec3 mature(float t){
     float y=-${stemLength}*t;
     vec3 trunk=vec3(.29*sin(6.45*t)-.08*t+.047*sin(22.*t)+.018*sin(38.*t),y,.18*sin(6.1*t)+.052*sin(17.*t));
     return base+mix(axis*(y/axis.y),trunk,smoothstep(0.,.31,t));
   }
   // The growing spine starts at a fixed soil line. A hook straightens
   // from the base towards the tip while the upper internodes elongate.
   vec3 spine(float t){
     float s=1.-t/${rootT};
     float g=gather;
     float hookWeight=1.-smoothstep(.105,.41,g);
     vec3 root=mature(${rootT});
     vec3 hook=vec3(.39*(cos(3.48*s)-1.),1.18*s+.44*sin(3.8*s),.15*sin(5.*s));
     vec3 grown=mature(t)-root;
     vec3 shoot=mix(hook, grown*vec3(.32,.48,.68),1.-hookWeight);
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
    float ball=smoothstep(.53,.985,gather);
    vec3 tangentAxis=normalize(head-spine(.012)+vec3(0.,.000001,0.));
    vec3 right=normalize(cross(tangentAxis,vec3(0.,0.,1.)));
    vec3 front=cross(right,tangentAxis);
    if(part.z<.5){
      float h=dot(p,axis);
      vec3 radial=p-h*axis;
      // Roll each whorl over the same bud, from the receptacle to the crown.
      float whorl=floor(part.w);
      float phi=atan(radial.x,radial.z);
      float latitude=.085+v*(2.87-.23*pow(abs(2.*part.x-1.),3.)+.065*sin(part.w*7.));
      float r=(1.025-.066*whorl)*sin(latitude)+.042*sin(7.*phi+part.w)*v;
      float y=(1.-cos(latitude))*1.11+.05*sin(5.*phi+part.w)*pow(v,5.);
      vec3 bud=(right*sin(phi)+front*cos(phi))*r+tangentAxis*y;
      vec3 petal=mix(bud,p-base,open);
      petal+=radial*.09*sin(open*3.14159)*v;
      p=head+petal*ball;
      fade=smoothstep(.0,.12,ball);
    }else if(growth.w<0.){
      vec3 shell=position-mature(v);
      vec3 tangent=normalize(spine(v+.001)-spine(v)+vec3(0.,-.000001,0.));
      vec3 rest=mature(v+.001)-mature(v);
      float twist=atan(tangent.x,-tangent.y)-atan(rest.x,-rest.y);
      shell.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*shell.xy;
      float taper=mix(.65+.35*smoothstep(0.,.27,v),1.,smoothstep(.42,.86,gather));
      p=spine(v)+shell*(.32+.68*smoothstep(.13,.94,gather))*taper;

      fade=smoothstep(.0,.03,gather)*(1.-smoothstep(${rootT}-.01,${rootT}+.016,v));
    }else{
      float t=(base.y-growth.y)/${stemLength};
      vec3 node=spine(t);
      vec3 limb=position-growth.xyz;
      float start=growth.w;
      float leaf=smoothstep(start,start+.39,gather);
      float unfold=smoothstep(start+.075,start+.46,gather);
      if(start>.5){
        // The sepals first enclose the developing flower and then peel back.
        float lift=smoothstep(.015,.24,gather);
        float fullness=smoothstep(.12,.55,gather);
        float x=part.x*2.-1.;
        float wave=sin(3.14159265*v);
        float turn=azimuth+.18*wave+x*(.565*(1.-pow(v,2.))+.035*wave);
        vec3 outwards=right*sin(turn)+front*cos(turn);
        // The folded green tip straightens, swells around the bud and
        // finally bends down into the six open blades of the calyx.
        float radius=(.046*(1.-v)+(.068+.21*fullness)*wave)*lift;
        float len=.1+.53*lift+.45*fullness;
        vec3 cover=tangentAxis*(len*v-.08)+outwards*radius;
        float h=mix(-.36,1.34+.27*sin(azimuth*3.),v);
        float bulge=sqrt(max(.0,1.-pow(abs(h/1.11-1.),2.)));
        float skirt=.15+.93*(1.-exp(-v*5.));
        float width=max(skirt,1.11*bulge)+.044*wave*(1.-x*x)+.12*pow(v,7.);
        vec3 clasp=tangentAxis*h+outwards*width;
        vec3 shell=mix(cover,clasp,ball);
        float peel=smoothstep(.015,.53+.08*cos(azimuth*3.),bloom);
        p=head+mix(shell,limb,peel)+outwards*.26*sin(peel*3.14159)*wave;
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
    // Flex above the root. The flower head moves as one with the upper stem.
    vec3 fromRoot=p-mature(${rootT});
    vec2 flex=bend*smoothstep(0.,4.8,fromRoot.y);
    p.xz+=flex*fromRoot.y;
    p.y-=dot(flex,fromRoot.xz);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `
   uniform float zoom,gather,bloom;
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
      float t=clamp(.14+.51*L+.26*key+.15*P.w+.12*rim,0.,1.);
      if(P.z<1.5){
        float x=abs(u-.5)*2.;
        t+=.25*exp(-x*45.)+.145*exp(-edge*82.)+.059*pow(.5+.5*cos((v-.24*x)*66.),9.);
      }
      ink=mix(vec3(.082,.22,.156),vec3(.46,.86,.60),t);
      ink+=vec3(.53,.36,.14)*pow(t,4.);
    }
    vec2 stroke=arc*vec2(1.,gl_FrontFacing?1.:-1.);
    // Slight perspective correction at glancing angles keeps the handwriting visible.
    if(P.z<.5) {
      stroke=mix(stroke,U,vec2(.46,.24));
      stroke.y*=mix(.43,1.,smoothstep(.02,.78,bloom));
    }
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
