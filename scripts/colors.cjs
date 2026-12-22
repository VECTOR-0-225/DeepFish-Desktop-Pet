// Apply the model's per-drawable colors to pixi-live2d-display 0.4.0.
// Only the adapter is stored in this repository. Install the upstream library at build time.
module.exports = function adaptColors(source) {
  const matrix = '        this.gl.uniformMatrix4fv(shaderSet.uniformMatrixLocation, false, matrix4x4.getArray());'
  const culling = '        this.setIsCulling(this.getModel().getDrawableCulling(drawableIndex));'
  const uniforms = [
    '        // Local adaptation for Cubism 5 per-drawable multiply and screen colors.',
    '        const colors=renderer.getModel().getModel().drawables, j=renderer.colorIndex*4;',
    '        if(shaderSet.tint===undefined){',
    '          shaderSet.tint=this.gl.getUniformLocation(shaderSet.shaderProgram,"u_tint");',
    '          shaderSet.screen=this.gl.getUniformLocation(shaderSet.shaderProgram,"u_screen");',
    '        }',
    '        const mul=colors.multiplyColors, scr=colors.screenColors;',
    '        this.gl.uniform3f(shaderSet.tint,mul[j],mul[j+1],mul[j+2]);',
    '        this.gl.uniform3f(shaderSet.screen,scr[j],scr[j+1],scr[j+2]);'
  ]
  const shader = 'uniform vec3 u_tint;uniform vec3 u_screen;vec4 tint(vec4 c){c.rgb*=u_tint;c.rgb+=u_screen*(vec3(c.a)-c.rgb);return c;}'
  const result = source
    .replace(matrix, [matrix, ...uniforms].join('\n'))
    .replace(culling, culling + '\n        this.colorIndex=drawableIndex;')
    .replaceAll('precision mediump float;', 'precision mediump float;' + shader)
    .replace(/texture2D\(s_texture0 *, v_texCoord\) \* u_baseColor/g, 'tint(texture2D(s_texture0,v_texCoord)) * u_baseColor')
  if (!result.includes(uniforms[0]) || !result.includes('this.colorIndex=drawableIndex;') ||
      result.split('tint(texture2D(').length !== 4) {
    throw new Error('渲染库版本不符，无法加载图层颜色适配。')
  }
  return result + '\r\n'
}
