import { Params, finish, rotate } from "./ink.wgsl";
@group(0) @binding(0) var<uniform> params: Params;

// The camera travels exactly four gates per shot. A new gate enters the
// vanishing point as the one closest to the lens clears the frame.
@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let t = params.time*0.785398;
  let p = (uv-0.5)*vec2f(params.aspect,1);
  let travel = fract(params.time*0.5);
  var color = vec3f(0.98,0.957,0.92) - 0.052*p.y;
  for(var i=18; i>=0; i--) {
    let z = f32(i)-travel;
    let scale = 1.25*exp(-z*0.104);
    let theta = 0.28*cos(t+z*0.17) + 0.075*sin(t*2.0);
    let q = rotate(p,theta)/scale;
    let corner = abs(q)-vec2f(1.08,0.77);
    let d = max(corner.x,corner.y);
    let soften = params.pixel/scale;
    let side = smoothstep(-soften,soften,corner.x-corner.y);
    let key = mix(select(0.36,0.93,q.y<0),select(0.72,0.5,q.x<0),side);
    let reveal = smoothstep(0.018,0.09,d);
    let falloff = exp(-abs(d-0.12)*22.0);
    let end = select(q.x,q.y,side>0.5);
    let shade = 0.68+0.32*cos(3.2*end+z*0.55-t);
    let vermilion = vec3f(1.0,0.21,0.055);
    let lacquer = vec3f(0.18,0.013,0.008) + vermilion * (key*shade+0.17*falloff);
    let facet = mix(lacquer,vec3f(0.20,0.025,0.012)+0.23*lacquer,reveal);
    let edge = exp(-abs(d-0.018)*290.0);
    let light = vec3f(1,0.59,0.32)*edge*0.43;
    let depth = 1.0 - smoothstep(17.0, 18.0, z);
    color = mix(color,facet+light,smoothstep(-soften,soften,d)*depth);
  }
  return finish(color,uv/params.pixel);
}
