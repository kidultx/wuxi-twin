// Night illumination in local coordinates at Changchun Bridge.
export const lights = `
#ifdef MODEL
    c+=night*vec3(.87,.395,.119)*smoothstep(.45,.94,base.r)*(1.-base.b*.76);
    if(night>.5){
      vec2 bridge=P.xz-vec2(-780.25,-950.6);
      float x=abs(dot(bridge,vec2(.2125,-.9772)));
      float floorY=3.6-2.6*pow(x/9.,1.55);
      float rim=exp(-6.4*abs(length(vec2(x,P.y))-3.03))*(1.-smoothstep(3.,3.3,x));
      float rail=exp(-4.1*abs(P.y-floorY-.14));
      c+=vec3(1.,.59,.26)*(.48*rim+.58*rail+.14*smoothstep(.05,1.,P.y))*(1.-smoothstep(9.,10.,length(bridge)));
      if(base.r<.225&&base.b>.17&&base.g>.135&&base.g<.30&&P.y>9.)
        c+=vec3(.88,.45,.097)*(.38+.42*noise(floor(P.xz*1.22)));
    }
#endif
`
