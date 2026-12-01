import * as T from "three";

// A non-uniform grid keeps geometry close to the raft and reaches the horizon
// without spending the same number of vertices on distant water.
export function ocean() {
  const grid = new T.PlaneGeometry(2, 2, 104, 104);
  grid.rotateX(-Math.PI / 2);
  const positions = grid.attributes.position;
  const stretch = (n: number) => n * (18 + 465 * n * n);
  for (let i = 0; i < positions.count; i++) {
    positions.setXYZ(
      i,
      stretch(positions.getX(i)),
      -0.6,
      stretch(positions.getZ(i)),
    );
  }
  const waves = `
    uniform float time;
    float swell(vec2 p) {
      return sin(dot(p,vec2(.45,.16))+time*.91)*.085+
             sin(dot(p,vec2(-.23,.66))+time*.65)*.052+
             sin(dot(p,vec2(.88,-.43))-time*1.12)*.028;
    }
  `;
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader:
      waves +
      `
      varying vec3 world;
      void main() {
        world=position;
        world.y+=swell(world.xz);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:
      waves +
      `
      varying vec3 world;
      float ripple(vec2 p) {
        return swell(p)+.024*sin(dot(p,vec2(2.5,1.2))+sin(p.y*.8+time*.5)+time*1.5)
         +.011*sin(dot(p,vec2(-3.3,6.1))+1.3*sin(p.x*1.5)-time*1.8);
      }
      void main() {
        vec2 p=world.xz;float e=.055;
        vec3 n=normalize(vec3(ripple(p-vec2(e,0))-ripple(p+vec2(e,0)),2.*e,
                              ripple(p-vec2(0,e))-ripple(p+vec2(0,e))));
        vec3 v=normalize(cameraPosition-world);
        float fresnel=pow(1.-max(dot(v,n),0.),4.);
        vec3 reflected=reflect(-v,n);
        vec3 horizon=vec3(.65,.39,.59);
        vec3 sky=mix(horizon,vec3(.30,.20,.47),smoothstep(0.,.48,reflected.y));
        float glint=pow(max(dot(reflected,normalize(vec3(.40,.18,-.78))),0.),180.);
        vec3 water=mix(vec3(.075,.042,.125),sky,.20+.76*fresnel)+vec3(1.,.79,.63)*glint;
        water=mix(water,horizon,1.-exp(-length(cameraPosition-world)*.004));
        gl_FragColor=vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new T.Mesh(grid, material);
  mesh.onBeforeRender = () => {
    material.uniforms.time.value = performance.now() * 0.001;
  };
  return mesh;
}
