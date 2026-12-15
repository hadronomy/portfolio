import { Params, finish, hash, rotate } from "./ink.wgsl";
@group(0) @binding(0) var<uniform> params: Params;

fn ridge(p: vec2f) -> f32 {
  let i = floor(p);
  let u = smoothstep(vec2f(0),vec2f(1),fract(p));
  return mix(mix(hash(i),hash(i+vec2f(1,0)),u.x),mix(hash(i+vec2f(0,1)),hash(i+1.0),u.x),u.y);
}

fn elevation(p: vec2f) -> f32 {
  var x = p*2.7+vec2f(3.21,6.53);
  var sum = 0.0;
  var weight = 1.0;
  for(var i=0;i<6;i++) {
    sum += ridge(x)*weight;
    x = rotate(x*2.03,0.83);
    weight *= 0.44;
  }
  return sum*23.0;
}

// A collection tour through zones in instance1-mod, from the depot to IF1.
const TOUR = array<vec2f,9>(
  vec2f(10,10),vec2f(11,6),vec2f(12,3),vec2f(15,0),vec2f(16,8),
  vec2f(16,9),vec2f(17,8),vec2f(19,8),vec2f(20,0)
);

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let t = params.time*0.785398;
  let p = rotate((uv-0.5)*vec2f(params.aspect,1),0.046*cos(t)-0.17);
  let q = p*(1.0+0.031*sin(t))+vec2f(0.027*cos(t),0.018*sin(t));
  let h = elevation(q);
  let slope = vec2f(dpdx(h),dpdy(h));
  let normal = normalize(vec3f(slope,0.071));
  let shadow = dot(normal,normalize(vec3f(-0.45,0.91,0.18)));
  let contour = abs(fract(h)-0.5)/max(length(slope),0.001);
  let line = 1.0-smoothstep(0.15,0.87,contour);
  let bevel = exp(-contour*0.42)*shadow;
  let paper = 0.89+shadow*0.056+bevel*0.23-line*0.15;
  var color = vec3f(1.0,0.986,0.94)*paper;
  let pt = (q+vec2f(0.55,0.222))*vec2f(9.1,-21.0)+vec2f(10,10);
  let pen = smoothstep(0.0,5.25,params.time)*8.0;
  let erase = smoothstep(0.0,0.28,params.time)*(1.0-smoothstep(6.7,8.0,params.time));
  let red = vec3f(0.94,0.22,0.035);
  let scale = vec2f(9.1,-21.0);
  var route = 10.0;
  var node = 10.0;
  var truck = 10.0;
  for(var i=0; i<8; i++) {
    let a = (pt-TOUR[i])/scale;
    let b = (TOUR[i+1]-TOUR[i])/scale;
    let progress = clamp(pen-f32(i),0.0,1.0);
    let rel = clamp(dot(a,b)/dot(b,b),0.0,progress);
    if(pen>=f32(i)){
      route = min(route,length(a-b*rel));
      node = min(node,length(a));
    }
    if(pen>=f32(i) && pen<=f32(i+1)){truck=length(a-b*progress);}
  }
  color *= 1.0-0.24*exp(-route*70.0)*erase;
  color = mix(color,red,erase*(1.0-smoothstep(0.005,0.007,route)));
  color = mix(color,vec3f(0.09),erase*(1.0-smoothstep(0.011,0.013,node)));
  color = mix(color,vec3f(1),erase*(1.0-smoothstep(0.004,0.006,node)));
  color = mix(color,vec3f(1),erase*(1.0-smoothstep(0.022,0.024,truck)));
  color = mix(color,red,erase*(1.0-smoothstep(0.015,0.017,truck)));
  return finish(color,uv/params.pixel);
}
