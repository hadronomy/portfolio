export struct Params {
  time: f32,
  aspect: f32,
  pixel: f32,
}

export fn rotate(p: vec2f, angle: f32) -> vec2f {
  let c = cos(angle);
  let s = sin(angle);
  return vec2f(c*p.x-s*p.y, s*p.x+c*p.y);
}

export fn hash(p: vec2f) -> f32 {
  var q = fract(vec3f(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

export fn finish(rgb: vec3f, position: vec2f) -> vec4f {
  let grain = (hash(floor(position)) - 0.5) * 0.018;
  return vec4f(clamp(rgb + grain, vec3f(0), vec3f(1)), 1.0);
}
