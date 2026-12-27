// Skin scatters light. Shade keeps its warmth and a close lamp does not bleach it.
// The face, neck and hands use different materials, so they share this response.
export const skinLight = `
vec3 easeSkin(vec3 light,vec3 pigment){
  const vec3 eye=vec3(.299,.587,.114);
  float lit=dot(light,eye)/(dot(pigment,eye)+.015);
  float eased=.27*smoothstep(0.,.12,lit)+.88*lit/(1.+.62*max(0.,lit-.80));
  return light*min(eased/max(lit,.001),3.);
}
// Cloth and skin are one mesh below the jaw. Complexions sit in a narrow band of hue.
float isSkin(vec3 c){
  float warm=c.r/max(c.g,.001),deep=c.g/max(c.b,.001);
  return smoothstep(1.68,1.86,warm)*(1.-smoothstep(4.1,4.8,warm))*smoothstep(1.32,1.48,deep)*(1.-smoothstep(2.25,2.5,deep));
}
`
