// The camera's optical center is fixed. Reconstruct along each pixel ray, so
// even a large depth change keeps the original color registered to the image.
export const lensUniforms = /* glsl */ `
  uniform sampler2D cameraImage, depthImage;
  uniform vec2 cover, frameSize, resolution, sampleStep, cells;
  uniform float relief, freshness, light, focus, warmth, exposure;
  uniform int style;
  uniform bool useGuide;
  const vec3 Y = vec3(0.299, 0.587, 0.114);

  vec2 sensor(vec2 p) { return (p - .5) * cover + .5; }
  vec3 grade(vec3 c) {
    vec3 white = vec3(1.0 + warmth*.13, 1.0 + warmth*.012, 1.0 - warmth*.16);
    c *= white * exp2(exposure * .72);
    // Soft highlight roll-off, in display RGB as delivered by the video source.
    vec3 h = max(c - .88, 0.0);
    return c - h + h / (1.0 + 6.0 * h);
  }
`

export const projection = /* glsl */ `
  vec2 halfView() {
    return 1.0 / vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
  }
  vec3 cameraPoint(vec2 p, float d) {
    float range = 1.0 / (.34 + .66 * d);
    return vec3((p * 2.0 - 1.0) * halfView(), -1.0) * range;
  }
  float confidence(vec2 q, float reference) {
    if (!useGuide) return freshness;
    float lod = max(log2(max(sampleStep.x * frameSize.x, 1.0)) - .35, 0.0);
    float now = dot(textureLod(cameraImage, q, lod).rgb, Y);
    return freshness * (1.0 - smoothstep(.08,.32,abs(now-reference)));
  }
`

export const surfaceVertex =
  lensUniforms +
  projection +
  /* glsl */ `
  varying vec3 surfaceNormal;
  varying vec3 depthInfo;
  varying vec3 cameraSpace;
  void main() {
    vec2 q = sensor(uv);
    vec2 middle = texture2D(depthImage,q).rg;
    float trust = confidence(q,middle.g);
    vec2 stepSize = sampleStep / abs(cover);
    vec2 x = vec2(stepSize.x,0.), y = vec2(0.,stepSize.y);
    vec4 D = vec4(
      texture2D(depthImage,q-x*cover).r, texture2D(depthImage,q+x*cover).r,
      texture2D(depthImage,q-y*cover).r, texture2D(depthImage,q+y*cover).r);
    // Central differences in camera space. Compress slope to avoid clipping
    // silhouettes at discontinuities in the monocular estimate.
    float d = middle.r;
    vec3 h = cameraPoint(uv+x, mix(d,D.y,.24)) - cameraPoint(uv-x,mix(d,D.x,.24));
    vec3 v = cameraPoint(uv+y, mix(d,D.w,.24)) - cameraPoint(uv-y,mix(d,D.z,.24));
    surfaceNormal = normalize(cross(h,v));
    float horizon = dot(max(D-d-.008,0.),vec4(.25));
    depthInfo = vec3(d, trust, min(horizon*6.,1.));
    float displacement = mix(.5, d, relief * trust);
    cameraSpace = cameraPoint(uv, displacement);
    gl_Position = projectionMatrix * vec4(cameraSpace,1.0);
  }
`
