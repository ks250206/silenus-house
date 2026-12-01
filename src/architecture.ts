import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gateX, HALF_DEPTH, PORTAL_RADIUS, type Obstacle } from './walk';
import { rooms, art } from './rooms';

export type Residence = Awaited<ReturnType<typeof buildResidence>>;
const standard=(color:T.ColorRepresentation,metalness=0,roughness=.68)=>new T.MeshStandardMaterial({color,metalness,roughness});
const PI=Math.PI;
const unitBox=new T.BoxGeometry();
const cylinder=new T.CylinderGeometry(1,1,1,48);
const ball=new T.SphereGeometry(1,28,18);

const colors=['#ffd6a0','#c0e3e7','#a9c4cc','#fee2ee'];
export async function buildResidence(renderer:T.WebGLRenderer){
  const loader=new T.TextureLoader();
  const skies=await Promise.all(rooms.map(r=>loader.loadAsync(art(r.id))));
  async function surface(asset:string,repeat:number,tint:string){
    const [map,normalMap,roughnessMap]=await Promise.all(['color','normal','rough'].map(k=>loader.loadAsync(import.meta.env.BASE_URL+'materials/'+asset+'-'+k+'.webp')));
    for(const t of [map,normalMap,roughnessMap]){
      t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    }
    map.colorSpace=T.SRGBColorSpace;
    return new T.MeshStandardMaterial({color:tint,map,normalMap,normalScale:new T.Vector2(.55,.55),roughnessMap,roughness:.68});
  }
  const [stone,wood]=await Promise.all([surface('marble_01',1,'#ac9a82'),surface('brown_planks_03',1,'#936446')]);
  const ivory=standard('#dbceab'), dark=standard('#393932',.23), brass=standard('#bd9457',.8,.32), antique=standard('#82613d',.68,.48), black=standard('#242a29',.72,.36);
  const porcelain=standard('#ece4d5',.05,.15),linen=standard('#dfd4be',0,1), leather=standard('#4c2b24',.04,.49);
  const glow=new T.MeshStandardMaterial({color:'#ffe0a0',emissive:'#ffbd64',emissiveIntensity:2});
  const pmrem=new T.PMREMGenerator(renderer);
  const worlds=skies.map((sky,index)=>{
    const scene=new T.Scene(), solids:Obstacle[]=[], gates:T.Mesh<T.ShapeGeometry,T.ShaderMaterial>[]=[];
    // Mirror the landscape at its edges to wrap the horizon without an equirectangular seam.
    const pano=document.createElement('canvas');pano.width=2048;pano.height=1024;
    const ctx=pano.getContext('2d')!;const img=sky.image;
    for(let i=0;i<4;i++){ctx.save();ctx.translate(i*512+(i%2?512:0),0);ctx.scale(i%2?-1:1,1);
      ctx.drawImage(img,0,0,img.width,1,0,0,512,300);
      ctx.drawImage(img,0,299,512,428);
      ctx.drawImage(img,0,img.height-1,img.width,1,0,726,512,298);ctx.restore();}
    const env=new T.CanvasTexture(pano);env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping;
    scene.background=env;scene.environment=pmrem.fromEquirectangular(env).texture;scene.environmentIntensity=.72;
    const hemi=new T.HemisphereLight(colors[index],index===2?'#282e31':'#655442',1.15);scene.add(hemi);
    const sun=new T.DirectionalLight(colors[index],index===2?1.4:2.95);sun.position.set(14,11,-9);
    sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,far:55});sun.shadow.normalBias=.018;sun.shadow.bias=-.00018;scene.add(sun);
    const batches=new Map<T.Material,T.BufferGeometry[]>();
    const add=(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,w=1,h=1,d=1,rx=0,ry=0,rz=0)=>{
      const geometry=g.clone().applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(w,h,d)));
      if(!batches.has(m)) batches.set(m,[]);batches.get(m)!.push(geometry);
    };
    const box=(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>add(unitBox,m,x,y,z,w,h,d);
    const cyl=(m:T.Material,x:number,y:number,z:number,r:number,h:number)=>add(cylinder,m,x,y,z,r,h,r);
    const solid=(x:number,z:number,w:number,d:number)=>solids.push({x,z,w,d});
    const lathe=(m:T.Material,x:number,z:number,profile:number[][],y=0)=>add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48),m,x,y,z);
    function column(x:number,z:number,height:number){
      const scale=height/5;
      box(dark,x,.13,z,.98,.26,.98);
      lathe(stone,x,z,[[.51,0],[.51,.10],[.46,.12],[.48,.18],[.4,.24],[.37,.36],[.31,height-.85],[.35,height-.74],[.45,height-.66],[.46,height-.56],[.36,height-.51],[.49,height-.33],[.50,height-.27]],.24);
      for(let i=0;i<18;i++){const a=i*PI/9;cyl(ivory,x+.32*Math.cos(a),height*.50,z+.32*Math.sin(a),.035,3.9*scale);}
      for(const y of [.31,.48,height-.50,height-.35,height-.23])cyl(antique,x,y,z,.49,.045);
      box(stone,x,height-.07,z,1.14,.16,1.14);solid(x,z,.8,.8);
    }
    // The grille, furniture and trim are batched by finish after construction.
    const floor=index===3?wood:index===2?black:stone;
    for(let ix=0;ix<8;ix++)for(let iz=0;iz<7;iz++)
      box(floor,-7+ix*2,-.095,-6+iz*2,1.993,.18,1.993);
    box(dark,0,-.24,0,16.04,.32,14.04);
    if(index!==3){
      for(const x of [-7.6,7.6])for(const z of [-6.55,-2.15,2.15,6.55])column(x,z,5.65);
      for(const x of [-7.65,7.65]){
        for(const [y,w,h] of [[5.66,.94,.27],[5.88,1.12,.19],[6.04,1.24,.14],[.20,.47,.4],[.83,.16,.09]])
          box(y<1?antique:stone,x,y,0,w,h,14);
        for(let z=-6.7;z<7;z+=.49)cyl(antique,x,.55,z,.055,.68);
      }
      box(index===2?dark:wood,0,6.23,0,16.3,.24,14.25);
      for(let x=-8;x<=8;x+=2)box(antique,x,6.025,0,.14,.21,14);
      for(let z=-7;z<=7;z+=2)box(antique,0,6.02,z,16,.22,.13);
    }
    for(const dir of [-1,1]){
      const x=gateX(dir),z=dir*HALF_DEPTH,r=PORTAL_RADIUS,h=2.48;
      // Build concentric archivolts and individually jointed voussoirs.
      for(const [offset,tube,material] of [[.01,.025,glow],[.10,.085,brass],[.29,.17,dark],[.48,.08,antique],[.59,.065,brass]] as const){
        const arc=new T.TorusGeometry(r+offset,tube,12,80,PI);add(arc,material,x,h,z);
        for(const s of [-1,1])cyl(material,x+s*(r+offset),h/2,z,tube,h);
      }
      for(let i=0;i<23;i++){
        const a=i*PI/23+.004,b=(i+1)*PI/23-.004;
        const shape=new T.Shape();shape.absarc(0,0,r+.48,a,b,false);shape.absarc(0,0,r+.16,b,a,true);shape.closePath();
        add(new T.ExtrudeGeometry(shape,{depth:.27,bevelEnabled:true,bevelThickness:.017,bevelSize:.018,bevelSegments:2}),antique,x,h,z-.135);
      }
      for(const sign of [-1,1]){
        const px=x+sign*(r+.32);box(dark,px,h/2,z,.58,h,.52);
        for(const face of [-1,1])for(const dx of [-.18,-.06,.06,.18])cyl(antique,px+dx,h/2,z+.27*face,.033,h);
        for(const y of [.13,.32,h-.14,h+.02])box(brass,px,y,z,.75,.09,.66);
      }
      const shape=new T.Shape();shape.moveTo(-r,-.04);shape.lineTo(r,-.04);shape.lineTo(r,h);shape.absarc(0,h,r,0,PI,false);shape.closePath();
      const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{image:{value:sky}},vertexShader:
        'varying vec4 clip;void main(){clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;}',fragmentShader:
        'uniform sampler2D image;varying vec4 clip;void main(){gl_FragColor=texture2D(image,clip.xy/clip.w*.5+.5);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
      const gate=new T.Mesh(new T.ShapeGeometry(shape,64),mat);gate.position.set(x,0,z);scene.add(gate);gates.push(gate);
    }
    const goblet=(x:number,y:number,z:number)=>lathe(brass,x,z,[[.09,0],[.095,.018],[.03,.04],[.019,.14],[.085,.18],[.11,.28],[.10,.29],[.084,.20]],y);
    function candles(x:number,y:number,z:number){
      lathe(brass,x,z,[[.17,0],[.19,.04],[.08,.09],[.045,.3],[.1,.34],[.055,.4]],y);
      for(const dx of [-.19,0,.19]){
        const cy=y+.46+(dx===0?.17:0);
        box(brass,x+dx/2,y+.33,z,Math.abs(dx)+.04,.035,.05);
        cyl(brass,x+dx,(y+.33+cy)/2,z,.035,cy-y-.33);cyl(ivory,x+dx,cy+.13,z,.033,.26);
        add(ball,glow,x+dx,cy+.29,z,.025,.065,.025);
      }
    }
    if(index===0){
      // The dining suite sits along the window, clear of both gate approaches.
      const tx=-4.55;
      box(wood,tx,1.03,0,2.2,.18,7.25);box(brass,tx,.94,0,2.13,.045,7.12);
      for(const z of [-2.5,2.5]){lathe(wood,tx,z,[[.64,0],[.69,.09],[.31,.25],[.4,.55],[.28,.78],[.54,.94]]);}
      box(linen,tx,1.128,0,.51,.014,7.14);solid(tx,0,2.25,7.25);
      for(const s of [-1,1])for(let i=-2;i<=2;i++){
        const z=i*1.32,x=tx+s*1.52;
        box(leather,x,.57,z,.66,.15,.68);box(wood,x+s*.29,.98,z,.11,.86,.7);
        box(leather,x+s*.222,1.04,z,.035,.58,.56);
        for(const a of [-.25,.25])for(const b of [-.26,.26])cyl(wood,x+a,.26,z+b,.043,.52);
        solid(x,z,.68,.7);
        lathe(porcelain,tx+s*.74,z,[[.03,0],[.18,.008],[.245,.035],[.26,.041],[.25,.046],[.16,.023],[0,.022]],1.121);
        goblet(tx+s*.55,1.126,z+.25);
        for(const dz of [-.30,.30])box(brass,tx+s*.76,1.134,z+dz,.28,.015,.026);
      }
      for(const z of [-2.75,0,2.75])candles(tx,1.14,z);
    } else if(index===1){
      box(linen,-3,.014,0,8,.038,9);
      for(const z of [-2.75,2.75]){
        const s=Math.sign(z);
        box(wood,-3.9,.24,z,4.1,.21,1.28);box(linen,-3.9,.8,z+s*.53,4.1,1.06,.22);
        for(const x of [-5.15,-3.9,-2.65])box(linen,x,.52,z,1.22,.4,1.04);
        for(const dx of [-2,2])box(wood,-3.9+dx,.69,z,.16,.46,1.21);
        solid(-3.9,z,4.22,1.4);
      }
      box(wood,-4,.56,0,3,.14,1.26);solid(-4,0,3,1.26);
      for(const x of [-5.2,-2.8])for(const z of [-.48,.48])cyl(brass,x,.27,z,.055,.54);
      for(let i=0;i<3;i++)add(unitBox,i%2?leather:dark,-4.7,.67+.075*i,.08,.64,.073,.42,0,.12*i);candles(-3.35,.64,0);
    } else if(index===2){
      for(const x of [-5.8,-3.5]){
        for(const z of [-2,2]){cyl(black,x,1.02,z,.09,2.04);box(black,x,.08,z,.68,.14,.78);}
        add(cylinder,brass,x,1.95,0,.044,5.65,.044,PI/2);
        for(const z of [-2.24,2.24])for(let j=0;j<3;j++)add(cylinder,black,x,1.95,z+Math.sign(z)*j*.13,.31-j*.035,.12,.31-j*.035,PI/2);
        box(leather,x,.69,0,.65,.2,2.7);solid(x,0,.86,5.2);
      }
      for(const x of [-7.2,7.2])for(let z=-5;z<=5;z+=2)box(glow,x,4.9,z,.07,.07,1.25);
    } else {
      for(const [x,z] of [[-4.6,1.2],[-4.6,-.65]]){
        lathe(porcelain,x,z,[[.18,0],[.23,.09],[.15,.27],[.31,.38],[.36,.52],[.325,.55],[.27,.46],[.14,.37]],.01);
        box(porcelain,x,.63,z+.35,.62,.48,.21);solid(x,z,.8,1);
      }
      lathe(porcelain,-4.55,-3,[[.27,0],[.16,.16],[.15,.76],[.4,.85],[.50,1],[.46,1.03],[.15,.88]]);
      cyl(brass,-4.55,1.07,-3.38,.033,.27);box(brass,-4.55,1.20,-3.30,.06,.05,.22);solid(-4.55,-3,1,1);
      box(stone,5,.05,-2,2.05,.11,2.05);cyl(brass,5.8,1.38,-2.8,.048,2.76);
      box(brass,5.45,2.73,-2.8,.75,.06,.065);cyl(brass,5.12,2.69,-2.8,.21,.06);solid(5.8,-2.8,.1,.1);
    }
    if(index===0 || index===1){
      for(const z of [-3.1,3.1]){
        const x=-3.45;
        cyl(brass,x,4.96,z,.028,2.13);
        lathe(antique,x,z,[[.07,0],[.18,.08],[.25,.15],[.13,.22],[.12,.44],[.2,.49],[.08,.53]],3.83);
        add(new T.TorusGeometry(.73,.036,12,64),brass,x,4.08,z,1,1,1,PI/2);
        for(let i=0;i<8;i++){
          const a=i*PI/4,dx=Math.cos(a),dz=Math.sin(a);
          add(unitBox,antique,x+.37*dx,4.09,z+.37*dz,.75,.037,.037,0,-a);
          cyl(ivory,x+.74*dx,4.23,z+.74*dz,.045,.28);
          add(ball,glow,x+.74*dx,4.41,z+.74*dz,.03,.08,.03);
        }
      }
    }
    if(index===3){
      const sea=new T.Mesh(new T.PlaneGeometry(1200,1200),new T.MeshPhysicalMaterial({color:'#877599',metalness:.52,roughness:.19,normalMap:wood.normalMap,normalScale:new T.Vector2(.18,.07)}));
      sea.rotation.x=-PI/2;sea.position.y=-.55;scene.add(sea);
      const normal=wood.normalMap!.clone();normal.repeat.set(145,65);sea.material.normalMap=normal;
      sea.onBeforeRender=()=>{normal.offset.y=(performance.now()*.000012)%1;};
    }
    for(const [mat,geos] of batches){
      // Primitive geometries share position, UV and normal channels. Normalize indexing for extrusion.
      const normalized=geos.map(g=>g.index?g.toNonIndexed():g);
      const merged=mergeGeometries(normalized)!;
      const mesh=new T.Mesh(merged,mat);mesh.receiveShadow=true;mesh.castShadow=true;scene.add(mesh);
      normalized.forEach(g=>g.dispose());geos.forEach(g=>g.dispose());
    }
    return {scene,solids,gates,sky,env};
  });
  pmrem.dispose();return worlds;
}
