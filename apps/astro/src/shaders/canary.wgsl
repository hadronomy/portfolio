import { Params, finish, rotate, hash } from "./ink.wgsl";
@group(0) @binding(0) var<uniform> params: Params;

// Turn the edge of each leaf toward the light as the binding flexes.
fn leaf(x: f32, z: f32, t: f32) -> f32 {
  let bend = 3.7*x + z*3.1 + 0.43*sin(t + z*4.0);
  return z * 0.86 + 0.19*sin(bend) + 0.095*cos(5.3*x - z*4.7 - 0.64*cos(t)) + 0.04*sin(8.0*z+t);
}

@fragment
fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let t = params.time * 0.785398;
  let p = rotate((uv-0.5)*vec2f(params.aspect,1), -0.48 + 0.09*sin(t));
  let x = p.x + 0.08*sin(t);
  var color = vec3f(0.01,0.04,0.042);
  for(var i=0; i<189; i++) {
    let z = f32(i)/62.0 - 1.5;
    let h = leaf(x,z,t);
    let d = h-p.y;
    if (d < -0.004) {continue;}
    let slope = (leaf(x+0.002,z,t)-h)*500.0;
    let gap = max(h-leaf(x,z-1.0/62.0,t),0.002);
    let width = sqrt(1.0+slope*slope);
    let edge = 1.0 - smoothstep(0.0007,0.0025,abs(d)/width);
    let rim = exp(-max(d,0.0)*172.0);
    let normal = normalize(vec3f(-slope,1,gap*24.0));
    let diffuse = max(dot(normal,normalize(vec3f(-0.75,0.2,0.7))),0.0);
    let spec = pow(max(dot(normal,normalize(vec3f(-0.68,0.84,0.52))),0.0),24.0);
    let flare = exp(-12.0*abs(z-0.26*cos(t)-0.07*x));
    let light = (0.13+diffuse*0.68+spec*0.65+0.42*flare)*(0.86+0.14*hash(vec2f(f32(i),2)));
    let shade = smoothstep(0.0,0.021,gap);
    let ink = vec3f(0.005,0.024,0.028)+vec3f(0.005,0.105,0.091)*shade*light;
    let jade = vec3f(0.025,0.80,0.66)*light;
    let paper = ink + jade*(rim*0.72+0.25*shade) + vec3f(0.52,0.98,0.85)*spec*rim*0.54;
    color = mix(color,paper,smoothstep(-0.001,0.001,d/width));
    color += edge * (jade*0.44 + vec3f(0.5,0.72,0.63)*spec);
    if(d>0.004){break;}
  }
  return finish(color*(0.62+0.38*smoothstep(0.06,0.49,length(p))),uv/params.pixel);
}
