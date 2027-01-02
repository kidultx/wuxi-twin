import { lights as canalLights } from '../../qingmingqiao/src/lighting.js'
import { bridgeZ } from './alignment.js'

// The shared bridge lighting equations use the arch centre as their origin.
export const lights = `
  {
    vec3 localPosition=P-vec3(0.,0.,${bridgeZ.toFixed(1)});
    #define P localPosition
    ${canalLights}
    #undef P
  }
  #ifndef GLOW
    float lane=abs(P.x+25.+.076*P.z);
    float river=abs(P.x+.076*P.z);
    float street=1.-smoothstep(3.,7.,lane);
    float bank=1.-smoothstep(2.,7.,abs(river-12.));
    vec3 warm=vec3(1.,.54,.21);
    float lampPool=exp(-abs(P.y-4.)*.52)*(.54+.46*cos(1.03*P.z));
    c+=lamps*base*warm*(.65*street+.49*bank)*(.18+lampPool);
    // Damp paving below the strings and amber highlights along the quay.
    if(P.y<1.6 && P.y>1.46 && n.y>.9){
      float strip=exp(-abs(lane-2.6)*.97);
      float wet=fbm(P.xz*vec2(2.,.48));
      c+=lamps*warm*(strip*street+.4*bank)*wet*wet*.51;
    }
    #ifdef SIGN
      c+=base*vec3(.41,.32,.21)*lamps;
    #endif
  #endif
`
