// A worked example of a shape file for the soft style: a small ghost that leans, cut by the bottom edge.
// The icon goes from -1 to 1 on both axes, y points up, and z points at the viewer.

// The place and lean of the icon. The body and the mark both use it, so they move together.
vec2 at(vec2 p) { return rot(-.12) * (p - vec2(.06, -.3)); }

// The body, solid. Melt simple shapes with smin, so that no joint shows.
float body(vec3 p) {
  vec3 q = vec3(at(p.xy), p.z);
  float o = cone(q, vec3(0., .3, 0.), vec3(0., -1.1, 0.), .62, .76);          // head and robe
  o = smin(o, cone(q, vec3(-.5, -.3, .05), vec3(-.84, -.02, .1), .2, .11), .2); // left arm
  return smin(o, cone(q, vec3(.5, -.3, .05), vec3(.8, -.06, .1), .2, .11), .2); // right arm
}

// The mark, flat: one face or one sign.
float mark(vec2 p) {
  vec2 q = at(p);
  float eyes = min(oval2(q - vec2(-.24, .32), vec2(.105, .16)), oval2(q - vec2(.18, .32), vec2(.105, .16)));
  return min(eyes, oval2(q - vec2(-.03, .02), vec2(.07, .09)));
}
