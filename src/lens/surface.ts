import { lensUniforms } from './displacement'

export const surfaceFragment =
  lensUniforms +
  /* glsl */ `
  varying vec3 surfaceNormal;
  varying vec3 depthInfo;
  vec3 aperture(vec2 q, vec3 original, float amount) {
    if (amount < .035) return original;
    // A hexagonal highlight kernel over the video mip pyramid. Near pixels
    // stay sharp at depth discontinuities, including hair and moving hands.
    float radius = amount * .018 * min(frameSize.x, frameSize.y);
    float lod = max(log2(max(radius,1.)) - .45, 0.);
    vec2 pixel = radius / frameSize;
    vec3 sum = textureLod(cameraImage,q,lod).rgb;
    for(int i=0;i<6;i++){
      float a=float(i)*1.04719755;
      sum += textureLod(cameraImage,q+vec2(cos(a),sin(a))*pixel,lod).rgb;
    }
    return mix(original,sum/7.,smoothstep(.0,.43,amount));
  }
  vec3 comicColor(vec2 q, vec3 rgb, float shading) {
    vec3 broad = textureLod(cameraImage,q,2.).rgb;
    vec3 base = mix(rgb,broad,.62);
    float value = dot(base,Y);
    float ink = smoothstep(.06,.18,abs(dot(rgb-broad,Y)));
    vec3 vibrant = mix(vec3(value),base,1.32);
    float levels = floor(value*7. + .5) / 7.;
    vec3 painted = vibrant + (levels-value)*.78;
    float bands = .78 + .19*smoothstep(.60,.66,shading) + .12*smoothstep(.89,.94,shading);
    return mix(painted*bands,vec3(.045,.029,.081),ink*.89);
  }
  void main(){
    vec2 screen = gl_FragCoord.xy / resolution;
    vec2 q = sensor(screen);
    vec3 rgb = texture2D(cameraImage,q).rgb;
    if(freshness < .001) {
      gl_FragColor = vec4(grade(rgb),1.);
      return;
    }
    float d = depthInfo.x;
    // Reject misregistered depth at moving silhouettes. Keep the current frame.
    float trust = depthInfo.y;
    float strength = trust * relief;
    vec3 n = normalize(surfaceNormal);
    vec3 lamp = normalize(vec3((light-.5)*2.5,.62,.92));
    float shading = dot(n,lamp);
    float gain = shading - lamp.z;
    float rim = pow(1.-max(n.z,0.),2.);
    float specular = pow(max(dot(n,normalize(lamp+vec3(0.,0.,1.))),0.),24.);
    float contact = depthInfo.z;
    float value = dot(rgb,Y);
    vec3 c;
    if(style == 2) {
      // Glazed clay under a large warm key and cool bounce.
      vec3 slip = mix(vec3(.18,.20,.29), vec3(1.,.8,.64), smoothstep(-.65,.92,shading));
      float details = value-dot(textureLod(cameraImage,q,2.6).rgb,Y);
      c = slip * (.57+.34*value+.17*d+details*.55);
      c += .15*specular + vec3(.16,.19,.22)*rim - .16*contact;
      c = mix(vec3(value)*.32 + vec3(.38,.31,.28),c,strength);
    } else if(style == 3) {
      c = comicColor(q,rgb,mix(.78,shading,strength));
      c = c*(1.-strength*contact*.48) + .11*rim*strength;
    } else {
      bool portrait = style == 1;
      float nearField = smoothstep(.04,portrait ? .54 : .37,d);
      c = aperture(q,rgb,(1.-nearField)*focus*trust);
      float contrast = clamp(gain,-.7,.48)*.57 + (d-.47)*.15 - contact*.28;
      c *= 1.+strength*contrast;
      c += strength*(rim*vec3(.105,.154,.18) + .046*specular);
      if(portrait) {
        float edge = dot(screen-.5,screen-.5);
        c *= 1.+strength*(nearField*.12-edge*.52);
      }
    }
    gl_FragColor = vec4(grade(c),1.);
  }
`
