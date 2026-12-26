// Direction, sun, ambient, haze, panorama, azimuth, night blend and lamp power.
export const lighting = [
  [[0.6, 0.84, 0.44], [1.21, 1.07, 0.93], [1.01, 1.1, 1.23], [0.86, 0.94, 1], 1, 0.72, 0, 0],
  [[-0.42, 0.27, 0.78], [1.18, 0.66, 0.32], [0.84, 0.86, 1.24], [0.95, 0.64, 0.51], 2, 0.58, 0.29, 0.71],
  [[-0.52, 0.52, -0.7], [0.42, 0.58, 0.86], [0.42, 0.53, 0.76], [0.145, 0.237, 0.42], 1, 0.57, 0.93, 1]
]
export const lights = `
  // Warm shop fronts and reflected light from the quays.
  float bank=abs(P.x+.088*P.z);
  float spill=smoothstep(6.,12.,bank)*exp(-abs(P.y-3.)*.39);
  vec3 amber=vec3(1.,.54,.19);
  c+=lamps*base*amber*(.075+.64*spill)*(.4+.74*noise(P.xz*.23));
  #ifdef GLOW
    float red=1.-smoothstep(.21,.49,base.g);
    c=mix(c,base*vec3(1.48,1.35,1.04)+vec3(.28,.15,.04)*(1.-red)+red*vec3(.37,.035,.014),lamps);
  #else
    if (abs(P.x)<22. && abs(P.z)<3.55 && P.y<8.6) {
      float r=length(P.xy);
      float face=smoothstep(2.14,2.72,abs(P.z));
      float deck=7.76-max(abs(P.x)-1.48,0.)*(P.x<0.?.2465:.3111);
      float pool=exp(-abs(r-6.59)*2.1);
      float ledge=exp(-abs(P.y-deck+.26)*2.4);
      vec3 litStone=mix(vec3(.66),base,.65);
      c+=lamps*litStone*(vec3(.94,.78,.55)*(.37+pool*.86+ledge*.91)*face+
        (1.-face)*vec3(.94,.84,.73)*pool*(.48+.29*cos(P.z)));
      float cone=exp(-distance(abs(P.xy),vec2(7.92,4.62))*.84)+exp(-distance(abs(P.xy),vec2(4.7,6.44))*.98);
      c+=lamps*face*amber*cone*.91;
    }
  #endif
`
