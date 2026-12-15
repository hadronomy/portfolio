import { Params, finish, hash, rotate } from "./ink.wgsl";
@group(0) @binding(0) var<uniform> params: Params;

const GLYPHS = array<u32,21>(
  30,17,17,30,20,18,17,
  14,17,17,31,17,17,17,
  17,27,21,21,17,17,17
);

fn letter(cell: vec2i) -> bool {
  let pixel = vec2i(floor(vec2f(cell+vec2i(25,10))/3.0));
  if(any(pixel<vec2i(0)) || pixel.y>6 || pixel.x>16 || pixel.x%6==5){return false;}
  return (GLYPHS[pixel.x/6*7+pixel.y] & (16u>>u32(pixel.x%6)))!=0u;
}

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let t = params.time*0.785398;
  let p = rotate((uv-0.5)*vec2f(params.aspect,1),0.155+0.048*sin(t));
  let s = p*(51.0+3.2*cos(t))/(1.0+p.y*0.29);
  let id = floor(s+0.5);
  let q = s-id;
  let delta = 0.014*id.x + 0.16*hash(id);
  let sweep = cos(t-0.22+delta);
  let on = letter(vec2i(id));
  let stray = hash(id+3.0)>0.88 && abs(sweep)<0.15;
  let power = select(0.0,1.0,on || stray)*smoothstep(-0.5,0.29,sweep);
  let r = length(q);
  let face = 1.0-smoothstep(0.356,0.435,r);
  let rim = 1.0-smoothstep(0.01,0.065,abs(r-0.436));
  let light = max(0.0,dot(q,vec2f(-1.3,-1.7)));
  let shade = 0.46+0.46*exp(-abs(p.x+p.y*1.1+0.37*sin(t))*2.4);
  let shell = vec3f(0.054,0.054,0.051)+vec3f(0.14,0.14,0.135)*(face*(0.39+light*0.3)+rim*light);
  let ember = mix(vec3f(1.0,0.21,0.025),vec3f(1,0.81,0.33),1.0-smoothstep(0.0,0.42,r));
  let led = ember*(1.0+0.37*(hash(id)-0.5))*face+vec3f(0.29,0.062,0.004)*exp(-r*r*3.2);
  return finish(shell*shade*0.82 + led*power,uv/params.pixel);
}
