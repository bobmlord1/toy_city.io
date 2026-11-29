"use strict";
// =============================================================================
// src/renderer.js
// MeshBuilder (procedural toy geometry), shaders, lighting modes, matrices, draw().
// Pure rendering plumbing. No game rules live here.
// =============================================================================

// A tiny mesh builder keeps every visual asset inside this one HTML file.
// Vertex layout (MESH_STRIDE floats): position 3, normal 3, color 3, material 3, edge 4.
// material = [roughness, metallic, tangent axis + 4 if fabric]; edge = [u, v, half width, half height].
// T-029 pass 2: box faces record where their edges are (u, v measured from the face center along
// the face's tangent T and bitangent cross(N, T); axis 1, 2, 3 = local x, y, z). The shaders bend
// the normal in a thin band along each edge so blocks look like molded plastic with rounded
// edges that catch the light, without extra triangles. Other shapes leave edge at 0 (no bevel).
const MESH_STRIDE = 16;
class MeshBuilder {
  constructor() {
    this.data = [];
    this.material = [0.27, 0.015, 0];
    this.edgeFace = null; // set by box() while it writes a face
  }
  useMaterial(roughness = 0.35, metallic = 0, texture = 0) {
    // T-029: toys are glossy molded plastic (roughness about 0.15 to 0.35); the ground, roads and
    // concrete are a satin play mat (about 0.8 to 0.95). The old mapping squeezed every value into
    // 0.17 to 0.36, so the lawn and roads were as shiny as the toys and caught sky glare.
    const toyRoughness = clamp(roughness, 0.15, 0.95);
    const toyMetallic = clamp(metallic, 0, 0.85) * 0.2; // painted toy metal, never bare chrome
    // Texture 1 is the knitted play-mat fabric (the lawn); other texture numbers are unused.
    this.material = [toyRoughness, toyMetallic, texture === 1 ? 4 : 0];
  }
  tri(a, b, c, color, na = null, nb = null, nc = null) {
    const n = normalize(
      cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]),
    );
    const m = this.material,
      f = this.edgeFace;
    for (const [p, norm] of [
      [a, na || n],
      [b, nb || n],
      [c, nc || n],
    ])
      this.data.push(
        p[0],
        p[1],
        p[2],
        norm[0],
        norm[1],
        norm[2],
        color[0],
        color[1],
        color[2],
        m[0],
        m[1],
        m[2] + (f ? f.axis : 0),
        f ? (p[0] - f.c[0]) * f.t[0] + (p[1] - f.c[1]) * f.t[1] + (p[2] - f.c[2]) * f.t[2] : 0,
        f ? (p[0] - f.c[0]) * f.b[0] + (p[1] - f.c[1]) * f.b[1] + (p[2] - f.c[2]) * f.b[2] : 0,
        f ? f.hu : 0,
        f ? f.hv : 0,
      );
  }
  quad(a, b, c, d, color, normal = null) {
    this.tri(a, b, c, color, normal, normal, normal);
    this.tri(a, c, d, color, normal, normal, normal);
  }
  box(x0, y0, z0, x1, y1, z1, color) {
    const a = [x0, y0, z0],
      b = [x1, y0, z0],
      c = [x1, y1, z0],
      d = [x0, y1, z0];
    const e = [x0, y0, z1],
      f = [x1, y0, z1],
      g = [x1, y1, z1],
      h = [x0, y1, z1];
    const c0 = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    const hx = Math.abs(x1 - x0) / 2,
      hy = Math.abs(y1 - y0) / 2,
      hz = Math.abs(z1 - z0) / 2;
    // Side faces use "up" as the tangent (so u is height, used for contact shading); top and
    // bottom use x. The bitangent is cross(normal, tangent), matching the shader.
    const face = (n, axis, t, hu, hv) => {
      const off = [c0[0] + n[0] * hx, c0[1] + n[1] * hy, c0[2] + n[2] * hz];
      this.edgeFace = { axis, t, b: cross(n, t), c: off, hu, hv };
    };
    face([0, 0, 1], 2, [0, 1, 0], hy, hx);
    this.quad(e, f, g, h, color, [0, 0, 1]);
    face([0, 0, -1], 2, [0, 1, 0], hy, hx);
    this.quad(b, a, d, c, color, [0, 0, -1]);
    face([1, 0, 0], 2, [0, 1, 0], hy, hz);
    this.quad(f, b, c, g, color, [1, 0, 0]);
    face([-1, 0, 0], 2, [0, 1, 0], hy, hz);
    this.quad(a, e, h, d, color, [-1, 0, 0]);
    face([0, 1, 0], 1, [1, 0, 0], hx, hz);
    this.quad(h, g, c, d, color, [0, 1, 0]);
    face([0, -1, 0], 1, [1, 0, 0], hx, hz);
    this.quad(a, b, f, e, color, [0, -1, 0]);
    this.edgeFace = null;
  }
  cylinderY(cx, cy, cz, r, h, color, segments = 12) {
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2,
        b = ((i + 1) / segments) * Math.PI * 2;
      const p0 = [cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r],
        p1 = [cx + Math.cos(b) * r, cy, cz + Math.sin(b) * r];
      const q0 = [p0[0], cy + h, p0[2]],
        q1 = [p1[0], cy + h, p1[2]];
      // T-029: round the top and bottom rims of the side (no edge around the circumference).
      const mid = (a + b) / 2,
        n = [Math.cos(mid), 0, Math.sin(mid)];
      this.edgeFace = { axis: 2, t: [0, 1, 0], b: cross(n, [0, 1, 0]), c: [cx, cy + h / 2, cz], hu: h / 2, hv: 1000 };
      this.tri(p0, p1, q1, color);
      this.tri(p0, q1, q0, color);
      this.edgeFace = null;
      this.tri([cx, cy, cz], p1, p0, color);
      this.tri([cx, cy + h, cz], q0, q1, color);
    }
  }
  cylinderX(cx, cy, cz, r, len, color, segments = 10) {
    const x0 = cx - len / 2,
      x1 = cx + len / 2;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2,
        b = ((i + 1) / segments) * Math.PI * 2;
      const p0 = [x0, cy + Math.cos(a) * r, cz + Math.sin(a) * r],
        p1 = [x0, cy + Math.cos(b) * r, cz + Math.sin(b) * r];
      const q0 = [x1, p0[1], p0[2]],
        q1 = [x1, p1[1], p1[2]];
      this.tri(p0, p1, q1, color);
      this.tri(p0, q1, q0, color);
      this.tri([x0, cy, cz], p0, p1, [0.12, 0.14, 0.16]);
      this.tri([x1, cy, cz], q1, q0, [0.12, 0.14, 0.16]);
    }
  }
  cone(cx, cy, cz, r, h, color, segments = 8) {
    const tip = [cx, cy + h, cz];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2,
        b = ((i + 1) / segments) * Math.PI * 2;
      this.tri(
        [cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r],
        [cx + Math.cos(b) * r, cy, cz + Math.sin(b) * r],
        tip,
        color,
      );
    }
  }
  finish() {
    const data = new Float32Array(this.data);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { buffer, count: data.length / MESH_STRIDE, stride: MESH_STRIDE * 4 };
  }
}

// T-029 knit play mat: stitch size (smaller than a car tire) and bump strength.
const FABRIC_GLSL_CONSTS = `
const vec2 FABRIC_STITCH=vec2(0.7,0.504); // stitch width and row height in world units
const float FABRIC_BUMP=1.7;`;
const vs = `
precision mediump float;
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec3 aColor; attribute vec3 aMaterial; attribute vec4 aEdge;
uniform mat4 uViewProj; uniform mat4 uModel; uniform mediump vec3 uCamera; uniform vec2 uFogRange;
varying vec3 vColor; varying vec3 vNormal; varying vec3 vWorld; varying vec3 vMaterial; varying float vFog;
varying vec4 vEdge; varying vec3 vTangent; varying vec3 vFabric;
uniform vec2 uFabricOrigin;
${FABRIC_GLSL_CONSTS}
void main(){
 vec4 world=uModel*vec4(aPosition,1.0); gl_Position=uViewProj*world;
 vNormal=normalize(mat3(uModel)*aNormal); vWorld=world.xyz; vColor=aColor; vMaterial=aMaterial;
 vEdge=aEdge;
 float fabric=step(3.5,aMaterial.z),axis=aMaterial.z-4.0*fabric;
 vec3 t=axis<1.5?vec3(1.0,0.0,0.0):(axis<2.5?vec3(0.0,1.0,0.0):vec3(0.0,0.0,1.0));
 // Stitch coordinates relative to a point near the camera (uFabricOrigin, snapped to whole
 // stitches) keep the numbers small, so phones with low shader precision still draw clean stitches.
 vFabric=vec3((world.xz-uFabricOrigin)/FABRIC_STITCH,fabric);
 vTangent=mat3(uModel)*t;
 vFog=smoothstep(uFogRange.x,uFogRange.y,distance(uCamera,world.xyz)); // city 480 to 1050; backyard farther (T-026)
}`;
// T-029 pass 2, shared by both lighting shaders: fake rounded edges and contact shading on boxes.
const TOY_EDGE_GLSL = `
uniform float uPixelAngle;
varying vec4 vEdge; varying vec3 vTangent;
const float TOY_BEVEL=0.22;        // rounded-edge width in world units (narrower on small boxes)
const float TOY_BEVEL_FAR=260.0;   // edges fade to plain flat faces by this distance
const float TOY_CONTACT=0.4;       // darkening where a block meets the ground
const float TOY_CONTACT_HEIGHT=1.1;
// Bends the normal near box edges as if they were rounded, and returns contact shading in ao.
vec3 toyEdgeNormal(vec3 N,float dist,out float ao){
 ao=1.0;
 if(vEdge.z<=0.0||vEdge.w<=0.0) return N;
 vec3 T=normalize(vTangent-N*dot(vTangent,N));
 vec3 B=cross(N,T);
 // Keep the band at least about a pixel wide so far edges do not sparkle.
 float minHalf=min(vEdge.z,vEdge.w);
 float r=min(max(min(TOY_BEVEL,minHalf*0.3),dist*uPixelAngle*1.3),minHalf*0.5);
 float tu=1.0-clamp((vEdge.z-abs(vEdge.x))/r,0.0,1.0);
 float tv=1.0-clamp((vEdge.w-abs(vEdge.y))/r,0.0,1.0);
 float fade=1.0-smoothstep(TOY_BEVEL_FAR*0.5,TOY_BEVEL_FAR,dist);
 // Quarter-round profile: the normal turns up to 45 degrees toward the neighbouring face.
 vec3 n=N+T*(sign(vEdge.x)*tan(0.785*tu*tu)*fade)+B*(sign(vEdge.y)*tan(0.785*tv*tv)*fade);
 // Side faces have "up" as tangent, so u+half height is the height above the block's base.
 if(abs(N.y)<0.5&&abs(vTangent.y)>0.9){
  // Height above the block's own base, or above y = 0 (most of the play mat) if that is lower:
  // building boxes start below the ground, so their own base is hidden.
  float h=min((vEdge.x*sign(vTangent.y))+vEdge.z,max(vWorld.y,0.0));
  float reach=min(TOY_CONTACT_HEIGHT,vEdge.z*0.7);
  ao=1.0-TOY_CONTACT*(1.0-smoothstep(0.0,reach,h));
 }
 return normalize(n);
}`;
// T-029: knitted play-mat fabric for the lawn (in the spirit of a yarn world). Bump mapping: a
// baked normal map of stockinette stitches (assets/images/knit_normal.png, made by
// tools/make_knit_texture.js) tiles across the lawn. R, G bend the normal along the yarn strands
// and their twisted plies; B darkens the grooves between strands and varies each stitch a little.
// Mipmaps blur the bumps smoothly with distance, so far grass does not shimmer.
const TOY_FABRIC_GLSL = `
uniform sampler2D uFabricMap;
varying vec3 vFabric;
const float FABRIC_TILE=4.0; // stitches (and rows) per texture tile
// Returns the fabric normal and changes base color and occlusion. dist = distance to camera.
vec3 toyFabric(vec3 N,float dist,inout vec3 base,out float occl,out float sheen){
 occl=1.0; sheen=0.0;
 if(vFabric.z<0.5) return N;
 sheen=1.0;
 // Fade the bumps toward a flat even knit once a stitch is only a few pixels tall.
 float footprint=dist*uPixelAngle/FABRIC_STITCH.y;
 float detail=1.0-smoothstep(0.25,0.8,footprint);
 vec3 t=texture2D(uFabricMap,vFabric.xy/FABRIC_TILE).rgb;
 vec2 n=(t.rg*2.0-1.0)*FABRIC_BUMP*detail;
 occl=mix(0.78,t.b,detail);
 // Tangent space: x along world x, y along world z, up out of the mat.
 return normalize(vec3(n.x,1.0,n.y)*vec3(1.0,max(N.y,0.0),1.0)+N*(1.0-max(N.y,0.0)));
}`;
const fs = `
precision mediump float;
uniform vec3 uFogColor; uniform vec3 uSunDirection; uniform vec3 uSunColor;
uniform vec3 uSkyAmbient; uniform vec3 uGroundAmbient; uniform mediump vec3 uCamera; uniform vec2 uFogRange;
varying vec3 vColor; varying vec3 vNormal; varying vec3 vWorld; varying vec3 vMaterial; varying float vFog;
const float PI=3.14159265;
${TOY_EDGE_GLSL}
${FABRIC_GLSL_CONSTS}
${TOY_FABRIC_GLSL}
const float TOY_CLEARCOAT=0.55; const float TOY_CLEARCOAT_ROUGHNESS=0.07; const float TOY_WRAP=0.18;
const float TOY_AMBIENT=0.7; const float TOY_REFLECT=0.75; const float TOY_REFLECT_MAX=0.45; const float TOY_EXPOSURE=0.8; const float TOY_SHADE_SATURATION=0.3;
vec3 fresnelSchlick(float cosTheta,vec3 f0){return f0+(1.0-f0)*pow(1.0-cosTheta,5.0);}
float distributionGGX(vec3 N,vec3 H,float roughness){float a=roughness*roughness;float a2=a*a;float nDotH=max(dot(N,H),0.0);float n2=nDotH*nDotH;float d=n2*(a2-1.0)+1.0;return a2/max(PI*d*d,0.001);}
float geometrySchlickGGX(float nDotV,float roughness){float r=roughness+1.0;float k=(r*r)/8.0;return nDotV/max(nDotV*(1.0-k)+k,0.001);}
void main(){
 vec3 V=normalize(uCamera-vWorld),L=normalize(uSunDirection),H=normalize(V+L);
 float ao;
 vec3 N=toyEdgeNormal(normalize(vNormal),distance(uCamera,vWorld),ao);
 float roughness=clamp(vMaterial.x,0.14,0.95),metallic=clamp(vMaterial.y,0.0,0.45);
 float glossy=1.0-smoothstep(0.15,0.6,roughness);
 // Flat, saturated vertex colors are intentional: every object should read as molded toy plastic.
 vec3 base=pow(max(vColor,vec3(0.0)),vec3(2.2));
 float fabricOccl,fabricSheen;
 N=toyFabric(N,distance(uCamera,vWorld),base,fabricOccl,fabricSheen);
 H=normalize(V+L);
 float nDotL=max(dot(N,L),0.0),nDotV=max(dot(N,V),0.001),vDotH=max(dot(V,H),0.0);
 vec3 F0=mix(vec3(0.045),base,metallic),F=fresnelSchlick(vDotH,F0);
 float D=distributionGGX(N,H,roughness),G=geometrySchlickGGX(nDotV,roughness)*geometrySchlickGGX(nDotL,roughness);
 vec3 sunSpec=(D*G*F)/max(4.0*nDotV*nDotL,0.001);
 vec3 sunDiffuse=(1.0-F)*(1.0-metallic)*base/PI;
 // Plastic lets a little light through: the lit side wraps slightly past the shadow line, with a
 // touch of the toy's own color there (cheap stand-in for subsurface scattering).
 float wrap=max((dot(N,L)+TOY_WRAP)/(1.0+TOY_WRAP),0.0);
 vec3 wrapTint=mix(vec3(1.0),sqrt(base)*1.4,TOY_WRAP*(1.0-nDotL)*glossy);
 // Clearcoat: a second, very sharp highlight like the hard shiny skin on molded plastic.
 float cD=distributionGGX(N,H,TOY_CLEARCOAT_ROUGHNESS);
 float cF=0.04+0.96*pow(1.0-vDotH,5.0);
 float clearcoat=cD*cF*0.25*TOY_CLEARCOAT*glossy;
 vec3 directSun=(sunDiffuse*wrap*wrapTint+(sunSpec*2.15+clearcoat)*nDotL)*uSunColor;
 // A broad studio-style fill source creates readable glossy highlights on the toy surfaces.
 // Studio fill: a soft second light from the opposite side so shaded faces keep their shape.
 vec3 fillL=normalize(vec3(-0.58,0.62,-0.53)),fillH=normalize(V+fillL);
 float fillNdotL=max(dot(N,fillL),0.0);
 float fillD=distributionGGX(N,fillH,roughness*1.18);
 vec3 directFill=(base*(1.0-metallic)/PI*vec3(.20,.24,.32)+F0*fillD*0.18*vec3(.85,.92,1.0))*fillNdotL;
 // Ambient multiplies the base color, so faces in shade stay saturated instead of turning grey.
 float hemi=clamp(N.y*0.5+0.5,0.0,1.0);
 vec3 ambient=mix(uGroundAmbient,uSkyAmbient,hemi);
 float groundBounce=0.16*(1.0-hemi)*clamp(1.0-vWorld.y/20.0,0.0,1.0);
 vec3 indirectDiffuse=base*(1.0-metallic)*(ambient*TOY_AMBIENT+uGroundAmbient*groundBounce)*ao;
 // Glossy plastic reflects its surroundings only at glancing angles (Fresnel). A procedural
 // sky/horizon/ground gradient stands in for an environment map: faces turned toward the camera
 // keep their pure color, edges and faces seen side-on pick up a bright sky sheen.
 vec3 R=reflect(-V,N);
 float up=R.y;
 vec3 skyLin=vec3(0.78,0.84,0.95);
 vec3 env=mix(pow(uGroundAmbient,vec3(2.2))*0.6,vec3(1.0,1.02,1.05),smoothstep(-0.2,0.02,up));
 env=mix(env,skyLin,smoothstep(0.05,0.55,up));
 vec3 envF=min(fresnelSchlick(nDotV,F0),vec3(TOY_REFLECT_MAX))*glossy;
 vec3 indirectSpecular=env*envF*TOY_REFLECT;
 vec3 color=(directSun*mix(1.0,ao,0.5)+directFill+indirectDiffuse)*(1.0-envF)+indirectSpecular*ao;
 // Yarn: grooves between strands stay dark, and fuzzy fibres glow softly at glancing angles
 // (a sheen, not a shiny highlight), lit by both the sun and the sky.
 color*=fabricOccl;
 color+=fabricSheen*mix(base,vec3(0.9,0.95,0.85),0.2)*pow(1.0-nDotV,3.0)*(0.1+0.16*nDotL)*fabricOccl;
 color*=TOY_EXPOSURE;
 vec3 fogLinear=pow(max(uFogColor,vec3(0.0)),vec3(2.2));
 color=mix(color,fogLinear,smoothstep(uFogRange.x,uFogRange.y,distance(uCamera,vWorld)));
 // Filmic (ACES-style) curve on brightness only: keeps mid-tones punchy and a strong red red,
 // where the old per-channel curve pulled every color toward grey and pink.
 float lum=dot(color,vec3(0.2126,0.7152,0.0722));
 float mapped=clamp(lum*(2.51*lum+0.03)/(lum*(2.43*lum+0.59)+0.14),0.0,1.0);
 color*=mapped/max(lum,0.0001);
 // Faces turned away from the sun keep (slightly boost) their color, so a yellow wall in shade
 // reads as deep yellow rather than olive.
 float shadeAmount=1.0-clamp(nDotL*1.6,0.0,1.0);
 color=max(mix(vec3(dot(color,vec3(0.2126,0.7152,0.0722))),color,1.0+TOY_SHADE_SATURATION*shadeAmount),0.0);
 // Anything still over 1.0 (a hot highlight) blends toward white like a real overexposed sheen.
 float over=max(max(color.r,max(color.g,color.b))-1.0,0.0);
 color=mix(color,vec3(1.0),clamp(over*0.6,0.0,1.0));
 color=pow(clamp(color,0.0,1.0),vec3(1.0/2.2));
 gl_FragColor=vec4(color,1.0);
}`;
function shader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(s) || "Unknown shader compilation error");
  return s;
}
const fallbackFs = `
precision mediump float;
uniform vec3 uFogColor; uniform vec3 uSunDirection; uniform vec3 uSunColor;
uniform vec3 uSkyAmbient; uniform vec3 uGroundAmbient; uniform mediump vec3 uCamera; uniform vec2 uFogRange;
varying vec3 vColor; varying vec3 vNormal; varying vec3 vWorld; varying vec3 vMaterial; varying float vFog;
${TOY_EDGE_GLSL}
${FABRIC_GLSL_CONSTS}
${TOY_FABRIC_GLSL}
// Simple lighting: the same toy look as the PBR shader (T-029) with a cheaper Blinn-Phong highlight.
void main(){
 vec3 V=normalize(uCamera-vWorld),L=normalize(uSunDirection);
 float ao;
 vec3 N=toyEdgeNormal(normalize(vNormal),distance(uCamera,vWorld),ao);
 float roughness=clamp(vMaterial.x,0.14,0.95),metallic=clamp(vMaterial.y,0.0,0.45);
 vec3 base=pow(max(vColor,vec3(0.0)),vec3(2.2));
 float fabricOccl,fabricSheen;
 N=toyFabric(N,distance(uCamera,vWorld),base,fabricOccl,fabricSheen);
 float ndl=max(dot(N,L),0.0),ndv=max(dot(N,V),0.001),hemi=clamp(N.y*0.5+0.5,0.0,1.0);
 vec3 ambient=mix(uGroundAmbient,uSkyAmbient,hemi);
 vec3 H=normalize(L+V);
 float glossy=1.0-smoothstep(0.15,0.6,roughness);
 float shine=pow(max(dot(N,H),0.0),mix(160.0,18.0,roughness))*mix(0.15,1.0,glossy)
   +pow(max(dot(N,H),0.0),900.0)*2.2*glossy; // clearcoat glint
 vec3 f0=mix(vec3(0.045),base,metallic);
 vec3 fillL=normalize(vec3(-0.58,0.62,-0.53));
 vec3 color=base*(1.0-metallic)*(uSunColor*ndl/3.14159+vec3(.2,.24,.32)*max(dot(N,fillL),0.0)/3.14159+ambient*0.7*ao)
   +(f0+0.3)*shine*ndl*uSunColor*0.9;
 vec3 R=reflect(-V,N);
 vec3 env=mix(pow(uGroundAmbient,vec3(2.2))*0.6,vec3(1.0,1.02,1.05),smoothstep(-0.2,0.02,R.y));
 env=mix(env,vec3(0.78,0.84,0.95),smoothstep(0.05,0.55,R.y));
 float fres=min(0.045+0.955*pow(1.0-ndv,5.0),0.45)*glossy;
 color=color*(1.0-fres)+env*fres*0.75;
 color*=fabricOccl;
 color+=fabricSheen*mix(base,vec3(0.9,0.95,0.85),0.2)*pow(1.0-ndv,3.0)*(0.1+0.16*ndl)*fabricOccl;
 color*=0.8;
 vec3 fogLinear=pow(max(uFogColor,vec3(0.0)),vec3(2.2));
 color=mix(color,fogLinear,smoothstep(uFogRange.x,uFogRange.y,distance(uCamera,vWorld)));
 float lum=dot(color,vec3(0.2126,0.7152,0.0722));
 color*=clamp(lum*(2.51*lum+0.03)/(lum*(2.43*lum+0.59)+0.14),0.0,1.0)/max(lum,0.0001);
 float shade=1.0-clamp(ndl*1.6,0.0,1.0);
 color=max(mix(vec3(dot(color,vec3(0.2126,0.7152,0.0722))),color,1.0+0.3*shade),0.0);
 float over=max(max(color.r,max(color.g,color.b))-1.0,0.0);
 color=mix(color,vec3(1.0),clamp(over*0.6,0.0,1.0));
 gl_FragColor=vec4(pow(clamp(color,0.0,1.0),vec3(1.0/2.2)),1.0);
}`;
function buildProgram(fragmentSource) {
  const p = gl.createProgram();
  gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(p) || "Unknown shader link error");
  return p;
}
function buildProgramFromSources(vertexSource, fragmentSource) {
  const p = gl.createProgram();
  gl.attachShader(p, shader(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(p) || "Unknown shader link error");
  return p;
}
const shadowVS = `
precision mediump float;
attribute vec3 aShadowPosition;
attribute float aShadowAlpha;
uniform mat4 uShadowViewProj;
varying float vShadowAlpha;
void main(){gl_Position=uShadowViewProj*vec4(aShadowPosition,1.0);vShadowAlpha=aShadowAlpha;}
`;
const shadowFS = `
precision mediump float;
varying float vShadowAlpha;
void main(){gl_FragColor=vec4(.035,.055,.045,vShadowAlpha);}
`;
let shadowProgram = null;
try {
  shadowProgram = buildProgramFromSources(shadowVS, shadowFS);
} catch (shadowError) {
  console.warn(
    "Soft projected shadows are unavailable on this WebGL implementation.",
    shadowError,
  );
}
let advancedProgram = null,
  simpleProgram = null,
  activeProgram = null,
  activeLighting = "simple",
  loc = null;
try {
  advancedProgram = buildProgram(fs);
} catch (primaryError) {
  console.warn("Advanced PBR shader unavailable; using simple glossy lighting.", primaryError);
}
try {
  simpleProgram = buildProgram(fallbackFs);
} catch (simpleError) {
  if (!advancedProgram) throw simpleError;
  console.warn("Simple lighting shader unavailable; using PBR for both modes.", simpleError);
  simpleProgram = advancedProgram;
}
// T-029: the knit bump map. A flat 1 x 1 stand-in is used until the image arrives (and in the
// headless tests, which load no images).
const FABRIC_MAP_URL = "assets/images/knit_normal.png";
const fabricMap = gl.createTexture();
function uploadFabricMap(source) {
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, fabricMap);
  // Normals are data, not colors: no gamma or premultiply changes on upload.
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (source && source.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, source.width, source.height, 0, gl.RGB, gl.UNSIGNED_BYTE, source.data);
  else if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 255]));
  const mip = !!source;
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
}
uploadFabricMap(null);
if (typeof Image !== "undefined") {
  const img = new Image();
  img.onload = () => uploadFabricMap(img);
  img.src = FABRIC_MAP_URL;
}
function locationsFor(p) {
  return {
    pos: gl.getAttribLocation(p, "aPosition"),
    norm: gl.getAttribLocation(p, "aNormal"),
    color: gl.getAttribLocation(p, "aColor"),
    material: gl.getAttribLocation(p, "aMaterial"),
    edge: gl.getAttribLocation(p, "aEdge"),
    pixelAngle: gl.getUniformLocation(p, "uPixelAngle"),
    fabricOrigin: gl.getUniformLocation(p, "uFabricOrigin"),
    fabricMap: gl.getUniformLocation(p, "uFabricMap"),
    fogRange: gl.getUniformLocation(p, "uFogRange"),
    vp: gl.getUniformLocation(p, "uViewProj"),
    model: gl.getUniformLocation(p, "uModel"),
    camera: gl.getUniformLocation(p, "uCamera"),
    fog: gl.getUniformLocation(p, "uFogColor"),
    sunDir: gl.getUniformLocation(p, "uSunDirection"),
    sunColor: gl.getUniformLocation(p, "uSunColor"),
    sky: gl.getUniformLocation(p, "uSkyAmbient"),
    ground: gl.getUniformLocation(p, "uGroundAmbient"),
  };
}
const fogColor = [0.61, 0.76, 0.81];
// T-029 toy daylight. A strong warm sun against a softer sky fill gives each face of a block a
// clearly different shade (about 3:1 lit to shaded), which is what makes simple shapes read as
// solid plastic toys. The old sun was barely brighter than the ambient light, so faces looked flat.
const TOY_LIGHT = {
  sunDirection: [-0.45, 0.82, 0.36], // unchanged: shadows.js projects with the same direction
  sunColor: [2.9, 2.68, 2.3],
  skyAmbient: [0.58, 0.68, 0.84],
  groundAmbient: [0.34, 0.36, 0.28],
};
function activateLighting(mode, notify = false) {
  const useAdvanced = mode === "advanced" && !!advancedProgram;
  activeLighting = useAdvanced ? "advanced" : "simple";
  activeProgram = useAdvanced ? advancedProgram : simpleProgram;
  gl.useProgram(activeProgram);
  loc = locationsFor(activeProgram);
  gl.uniform3fv(loc.fog, fogColor);
  gl.uniform3fv(loc.sunDir, normalize(TOY_LIGHT.sunDirection));
  gl.uniform3fv(loc.sunColor, TOY_LIGHT.sunColor);
  gl.uniform3fv(loc.sky, TOY_LIGHT.skyAmbient);
  gl.uniform3fv(loc.ground, TOY_LIGHT.groundAmbient);
  if (loc.fabricMap) gl.uniform1i(loc.fabricMap, 0);
  if (loc.fogRange) gl.uniform2f(loc.fogRange, 480, 1050);
  const toggle = $("lightingToggle");
  toggle.dataset.mode = activeLighting;
  if (!advancedProgram) {
    toggle.textContent = "ADVANCED LIGHTING UNAVAILABLE";
    toggle.setAttribute("aria-label", "Advanced PBR lighting is unavailable; simple lighting is active.");
    toggle.disabled = true;
    toggle.title = "This GPU/browser could not compile the advanced PBR shader.";
  } else if (simpleProgram === advancedProgram) {
    toggle.textContent = "ADVANCED LIGHTING: ON";
    toggle.setAttribute("aria-label", "Advanced PBR lighting is active. Simple comparison lighting is unavailable.");
    toggle.disabled = true;
    toggle.title = "Advanced PBR is active; the simple comparison shader was unavailable.";
  } else {
    toggle.disabled = false;
    toggle.textContent = activeLighting === "advanced" ? "ADVANCED LIGHTING: ON" : "ADVANCED LIGHTING: OFF";
    toggle.setAttribute("aria-label", activeLighting === "advanced"
      ? "Advanced PBR lighting is on. Switch to simple lighting."
      : "Advanced PBR lighting is off. Switch to advanced lighting.");
    toggle.title = "Choose the glossy lighting style before starting the game.";
  }
  if (notify)
    say(
      activeLighting === "advanced"
        ? "Advanced PBR lighting enabled."
        : "Simple glossy lighting enabled.",
      1400,
    );
}
activateLighting(advancedProgram ? "advanced" : "simple");
$("lightingToggle").addEventListener("click", () =>
  activateLighting(activeLighting === "advanced" ? "simple" : "advanced", true),
);
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.disable(gl.CULL_FACE);
gl.clearColor(...fogColor, 1);
function matMul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
}
function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2),
    nf = 1 / (near - far);
  const o = new Float32Array(16);
  o[0] = f / aspect;
  o[5] = f;
  o[10] = (far + near) * nf;
  o[11] = -1;
  o[14] = 2 * far * near * nf;
  return o;
}
function lookAt(eye, target, up) {
  const z = normalize([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]),
    x = normalize(cross(up, z)),
    y = cross(z, x);
  return new Float32Array([
    x[0],
    y[0],
    z[0],
    0,
    x[1],
    y[1],
    z[1],
    0,
    x[2],
    y[2],
    z[2],
    0,
    -dot(x, eye),
    -dot(y, eye),
    -dot(z, eye),
    1,
  ]);
}
function modelMatrix(x, y, z, yaw, scale = 1, pitch = 0, roll = 0) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch),
    cr = Math.cos(roll),
    sr = Math.sin(roll);
  // Yaw * local pitch * local roll lets the chassis visibly dive, squat and lean on suspension.
  const m00 = cy * cr + sy * sp * sr,
    m01 = -cy * sr + sy * sp * cr,
    m02 = sy * cp;
  const m10 = cp * sr,
    m11 = cp * cr,
    m12 = -sp;
  const m20 = -sy * cr + cy * sp * sr,
    m21 = sy * sr + cy * sp * cr,
    m22 = cy * cp;
  return new Float32Array([
    m00 * scale,
    m10 * scale,
    m20 * scale,
    0,
    m01 * scale,
    m11 * scale,
    m21 * scale,
    0,
    m02 * scale,
    m12 * scale,
    m22 * scale,
    0,
    x,
    y,
    z,
    1,
  ]);
}
// T-060 renderer speedups (less battery and heat). Each mesh records its vertex layout once in a
// vertex array object (OES_vertex_array_object, in practically every WebGL1 browser), so a draw is
// one bind plus the model matrix instead of about fifteen calls. Layouts depend on the program's
// attribute slots, so each mesh keeps one VAO per program. A VAO stays bound between draws of the
// same mesh; any other code that sets up vertex attributes or binds an index buffer must call
// releaseMeshVao() first (shadows.js and the vehicle loader do), or it would change the VAO.
const vaoExt = (() => {
  const ext = gl.getExtension("OES_vertex_array_object");
  return ext && typeof ext.createVertexArrayOES === "function" ? ext : null;
})();
let boundVao = null;
let edgeZeroSlot = -1; // attribute slot whose constant value is already (0, 0, 0, 0)
function releaseMeshVao() {
  if (boundVao) {
    vaoExt.bindVertexArrayOES(null);
    boundVao = null;
  }
}
// Free a mesh's GPU buffer and its VAOs (for meshes that get rebuilt, like the street lamps).
function disposeMesh(mesh) {
  if (!mesh) return;
  if (mesh.vaos && vaoExt)
    for (const vao of mesh.vaos.values()) {
      if (boundVao === vao) releaseMeshVao();
      vaoExt.deleteVertexArrayOES(vao);
    }
  mesh.vaos = null;
  if (mesh.buffer) gl.deleteBuffer(mesh.buffer);
  if (mesh.indexBuffer) gl.deleteBuffer(mesh.indexBuffer);
}
function setupMeshAttributes(mesh) {
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
  gl.enableVertexAttribArray(loc.pos);
  gl.enableVertexAttribArray(loc.norm);
  gl.enableVertexAttribArray(loc.color);
  gl.enableVertexAttribArray(loc.material);
  const stride = mesh.stride || 48; // vehicle model meshes are 12 floats, builder meshes 16
  gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, stride, 0);
  gl.vertexAttribPointer(loc.norm, 3, gl.FLOAT, false, stride, 12);
  gl.vertexAttribPointer(loc.color, 3, gl.FLOAT, false, stride, 24);
  gl.vertexAttribPointer(loc.material, 3, gl.FLOAT, false, stride, 36);
  if (loc.edge >= 0) {
    if (stride >= 64) {
      gl.enableVertexAttribArray(loc.edge);
      gl.vertexAttribPointer(loc.edge, 4, gl.FLOAT, false, stride, 48);
    } else gl.disableVertexAttribArray(loc.edge);
  }
  if (mesh.indexBuffer) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
}
function draw(mesh, model, vp, camera) {
  if (vaoExt) {
    if (!mesh.vaos) mesh.vaos = new Map();
    let vao = mesh.vaos.get(activeProgram);
    if (!vao) {
      vao = vaoExt.createVertexArrayOES();
      vaoExt.bindVertexArrayOES(vao);
      boundVao = vao;
      setupMeshAttributes(mesh);
      mesh.vaos.set(activeProgram, vao);
    } else if (boundVao !== vao) {
      vaoExt.bindVertexArrayOES(vao);
      boundVao = vao;
    }
  } else setupMeshAttributes(mesh);
  // A disabled edge attribute reads its constant value (not part of the VAO): keep it at zero
  // (no bevel) for meshes without edge data.
  if (loc.edge >= 0 && (mesh.stride || 48) < 64 && edgeZeroSlot !== loc.edge) {
    gl.vertexAttrib4f(loc.edge, 0, 0, 0, 0);
    edgeZeroSlot = loc.edge;
  }
  gl.uniformMatrix4fv(loc.model, false, model);
  if (mesh.indexBuffer) gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  else gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
}
function translationMatrix(x, y, z) {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
}
function rotationXMatrix(a) {
  const c = Math.cos(a),
    s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
}
function rotationYMatrix(a) {
  const c = Math.cos(a),
    s = Math.sin(a);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
}
function wheelPartMatrix(root, wheel, spin, steer) {
  const p = wheel.pivot;
  // The wheel mesh is centered on its GLB node pivot. Steering occurs first,
  // then the tire rolls around its local axle (X axis).
  return matMul(
    matMul(
      matMul(root, translationMatrix(p[0], p[1], p[2])),
      rotationYMatrix(wheel.steer ? steer : 0),
    ),
    rotationXMatrix(spin),
  );
}
function drawVehicleVisual(visual, root, spin, steer, vp, camera) {
  draw(visual.body, root, vp, camera);
  for (const wheel of visual.wheels) {
    const wm = wheelPartMatrix(root, wheel, spin, steer);
    draw(wheel.mesh, wm, vp, camera);
  }
}
