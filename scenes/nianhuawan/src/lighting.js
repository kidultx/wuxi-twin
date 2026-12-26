// Key direction, direct light, fill, haze, sky map, azimuth, night factor, lantern power.
export const lighting = [
  [[0.57, 0.86, 0.62], [1.2, 1.08, 0.9], [1.08, 1.12, 1.21], [0.82, 0.93, 1], 1, 0.71, 0, 0],
  [[-0.82, 0.36, 0.62], [1.23, 0.79, 0.41], [0.97, 0.86, 1.13], [0.99, 0.75, 0.64], 2, 0.59, 0.18, 0.48],
  [[-0.63, 0.51, -0.38], [0.59, 0.69, 0.99], [0.45, 0.57, 0.89], [0.152, 0.242, 0.42], 1, 0.55, 0.91, 1]
]
export const lights = `
vec3 amber=vec3(1.,.52,.16);
float pulse = sin(.66*clockT);
float radius=length(P.xz);
float glowBand=smoothstep(4.5,6.5,abs(P.x))*(1.-smoothstep(8.,13.,abs(P.x)));
float pavement=exp(-max(0.,P.y-1.4)*1.3);
float street=smoothstep(10.,23.,P.z)*(1.-smoothstep(138.,175.,P.z));
float phase=mod(clockT+3.,32.);
float illuminate=.18+.82*smoothstep(-1.,.65,phase*3.5-P.y+2.)*(1.-smoothstep(30.,32.,phase));
#ifdef GLOW
  c=mix(c,base*vec3(1.35,1.05,.78)+vec3(.19,.112,.024),illuminate*lamps);
#elif defined(BLUSH)
  c=mix(c,base*vec3(.97,.92,1.),lamps*.75);
#elif defined(BLOOM)
  float edge=pow(abs(dot(n,normalize(P-cameraPosition))),.64);
  float wash=.85+.17*cos(clockT*1.58+P.y*1.32+P.x*.26);
  c=mix(c+base*.14,base*wash*(.86+.22*edge)+vec3(.14,.028,.034),lamps);
#elif defined(LAMP)
  float wavering=.935+.045*noise(P.xz*.75+P.y)+.05*pulse;
  float interior=.85+.15*cos(P.y*1.94-6.4)+.09*fbm(P.xz*2.5+.04*clockT);
  c=mix(c,(base*vec3(1.39,1.15,.9)+vec3(.18,.064,.016))*interior,lamps*wavering);
#elif defined(SIGN)
  c+=base*lamps*vec3(.77,.66,.4);
#elif defined(MODEL)
  float height=max(0.,P.y-1.38);
  float eave=1.-smoothstep(.41,.85,n.y);
  float fascia=.4+.6*eave;
  float lantern=.68+.32*cos(P.x*2.22)*cos(P.z*2.22);
  float illumination=1.6*fascia*lantern*(.75+.25*smoothstep(0.,.2,abs(n.y)));
  float bronze=smoothstep(20.6,21.9,height);
  vec3 vermilion=vec3(1.,.68,.32);
  c+=base*lamps*illuminate*mix(vermilion*illumination,vec3(1.13,.75,.26),bronze);
  c+=lamps*illuminate*vec3(.97,.47,.128)*.085*(.6+.4*eave);
  if(height<2.5)c=mix(c,base*vec3(1.,.73,.55),lamps*.88);
#else
  float uneven=.78+.22*cos(P.z*1.23);
  float facade=(.31+.64*glowBand*street)*exp(-abs(P.y-3.8)*.41);
  float glare=pow(.5+.5*cos(P.x*1.6+P.z*.241),1.8);
  float warm=(.11+.89*glowBand)*street+.78*exp(-abs(radius-6.)*.25)*illuminate;
  c+=base*lamps*amber*(1.4*facade*uneven+pavement*warm*.87)*(.76+.54*noise(P.xz*.27));
  c+=lamps*amber*(pavement*(.065+glare*.12)*warm+facade*.13);
#endif
`
