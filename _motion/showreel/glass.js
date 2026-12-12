// The recording is a texture on the front glass. Extrude the rounded bezel
// along its local normal so the side becomes visible as a device turns.
const glass = (() => {
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) throw Error('The offline showreel renderer requires WebGL 2');
  const program = gl.createProgram();
  function shader(type, source) {
    const stage = gl.createShader(type);
    gl.shaderSource(stage, '#version 300 es\nprecision highp float;\n' + source);
    gl.compileShader(stage);
    if (!gl.getShaderParameter(stage, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(stage));
    gl.attachShader(program, stage);
  }
  shader(
    gl.VERTEX_SHADER,
    `
    uniform vec2 size, centre;
    uniform vec3 turn;
    uniform float depth;
    out vec2 pos;
    out float layer;
    mat2 rot(float a){ return mat2(cos(a),sin(a),-sin(a),cos(a)); }
    void main(){
      vec2 corner = vec2(gl_VertexID & 1,gl_VertexID >> 1)-.5;
      pos = corner*(size+3.);
      layer = float(gl_InstanceID)-depth;
      vec3 p=vec3(pos,layer);
      p.yz=rot(turn.x)*p.yz;
      p.xz=rot(turn.y)*p.xz;
      p.xy=rot(turn.z)*p.xy;
      gl_Position=vec4((centre+p.xy)/vec2(960.,-540.),0.,1.-p.z/2150.);
    }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `
    in vec2 pos;
    in float layer;
    uniform vec2 size;
    uniform vec3 turn;
    uniform float radius, bezel;
    uniform sampler2D picture;
    out vec4 color;
    void main(){
      vec2 q=abs(pos)-size*.5+radius;
      float d=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
      if(d>0.) discard;
      vec2 uv=pos/(size-2.*bezel)+.5;
      float spec=sin(uv.y*10.+turn.y*4.+uv.x*3.);
      float rim=.14+.49*pow(abs(spec),9.)+.28*uv.y;
      vec3 col=vec3(.93,.95,1.)*rim;
      if(layer<-.5)col*=.45+.25*cos(layer*.32);
      else if(d < -bezel) {
        col=texture(picture,uv).rgb;
        float stripe=(uv.x+uv.y*.32-.28+turn.y*1.45);
        col+=vec3(.76,.84,1.)*(.075*exp(-stripe*stripe*13.)+.023*uv.y);
      } else if(d < -3.5)col=vec3(.026)+.026*rim;
      color=vec4(col,1.);
    }`,
  );
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
  const loc = (name) => gl.getUniformLocation(program, name);
  return (ctx, img, x, y, w, h, yaw, pitch, roll, phone = false) => {
    const target = ctx.canvas;
    if (surface.width !== target.width || surface.height !== target.height) {
      surface.width = target.width;
      surface.height = target.height;
      gl.viewport(0, 0, surface.width, surface.height);
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    const depth = phone ? Math.ceil(w * 0.057) : 0;
    gl.uniform2f(loc('centre'), x - 960, y - 540);
    gl.uniform2f(loc('size'), w, h);
    gl.uniform3f(loc('turn'), pitch, yaw, roll);
    gl.uniform1f(loc('radius'), phone ? w * 0.115 : h * 0.029);
    gl.uniform1f(loc('bezel'), phone ? w * 0.034 : 2);
    gl.uniform1f(loc('depth'), depth);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, depth + 1);
    ctx.drawImage(surface, 0, 0, 1920, 1080);
  };
})();
