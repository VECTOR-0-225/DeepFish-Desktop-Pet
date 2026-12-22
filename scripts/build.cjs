#!/usr/bin/env node
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { execFileSync } = require('node:child_process')
const adaptColors = require('./colors.cjs')

const root = path.resolve(__dirname, '..')
const version = require('../package.json').version
const portable = process.argv.includes('--portable')
if (process.argv.includes('--help')) {
  console.log('deepfish-build [--portable]\n默认构建到当前目录的 dist，需要 CUBISM_CORE。')
  console.log('--portable 构建到 .release，排除角色模型和 Cubism Core。详见仓库 README。')
  process.exit(0)
}
const cache = path.resolve('.cache')
const output = portable ? path.resolve('.release', 'DeepFish-Desktop-Pet-v' + version + '-win-x64') : path.resolve('dist')
const runtime = path.join(output, 'runtime')
const app = path.join(runtime, 'resources', 'app')
const lib = path.join(app, 'lib')
const core = path.resolve(process.env.CUBISM_CORE || path.join('vendor', 'live2dcubismcore.min.js'))
const csc = path.join(process.env.SystemRoot || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe')

const downloads = {
  'electron.zip': [
    'https://github.com/electron/electron/releases/download/v39.2.7/electron-v39.2.7-win32-x64.zip',
    '3464537fa4be6b7b073f1c9b694ac2eb1f632d6ec36f6eeac9e00d8a279f188c'
  ],
  'pixi.tgz': [
    'https://registry.npmjs.org/pixi.js/-/pixi.js-6.5.10.tgz',
    'f7830312c02742e1a29a31ac3ff3fdf3b264d8a772a0678b9a07a3b6d77474a0'
  ],
  'live.tgz': [
    'https://registry.npmjs.org/pixi-live2d-display/-/pixi-live2d-display-0.4.0.tgz',
    '60831e21bf7e53c0dc81a780fe2f5ba5157f790f316ab692de2d66b622d7dab5'
  ],
  'vision.tgz': [
    'https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.18.tgz',
    'd283ade293c9a3eb86afd362ac2558d3efc25e0d43ca1f5f32a04d80dbe36776'
  ],
  'face.task': [
    'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff'
  ],
  'hand.task': [
    'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
    '97952348cf6a6a4915c2ea1496b4b37ebabc50cbbf80571435643c455f2b0482'
  ]
}

function run(program, args, cwd = root) {
  execFileSync(program, args, { cwd, stdio: 'inherit', windowsHide: true })
}
function digest(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex')
}
function fetchDependency(filename, url, hash) {
  const file = path.join(cache, filename)
  if (fs.existsSync(file) && digest(file) === hash) return
  console.log('下载 ' + filename)
  run('curl.exe', ['--fail', '--location', '--proto', '=https', '--retry', '2',
    '--connect-timeout', '20', '--output', file + '.part', url])
  if (digest(file + '.part') !== hash) throw Error(filename + ' 校验失败')
  fs.renameSync(file + '.part', file)
}
function unpack(archive, files) {
  const dest = path.join(cache, archive + '.contents')
  fs.mkdirSync(dest, { recursive: true })
  run('tar.exe', ['-xzf', path.join(cache, archive), '-C', dest, ...Object.keys(files).map(n => 'package/' + n)])
  for (const [from, to] of Object.entries(files)) {
    const src = path.join(dest, 'package', from)
    const target = path.join(lib, to)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    if (to === 'cubism4.js') fs.writeFileSync(target, adaptColors(fs.readFileSync(src, 'utf8')))
    else fs.copyFileSync(src, target)
  }
}

if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('请在 Windows x64 上构建')
if (portable && fs.existsSync(output)) throw Error('发布目录已存在。请先移动旧目录再构建。')
if (!portable && (!fs.existsSync(core) || !fs.readFileSync(core, 'utf8').includes('Live2DCubismCore'))) {
  throw Error('请先从 Live2D 官方 SDK for Web 获取 Core，放到 vendor/live2dcubismcore.min.js 或设置 CUBISM_CORE')
}
if (!fs.existsSync(csc)) throw Error('缺少 .NET Framework 4.x 的 csc.exe')
run('g++.exe', ['--version'])
fs.mkdirSync(cache, { recursive: true })
for (const [name, [url, hash]] of Object.entries(downloads)) fetchDependency(name, url, hash)

fs.mkdirSync(lib, { recursive: true })
run('tar.exe', ['-xf', path.join(cache, 'electron.zip'), '-C', runtime, '--exclude', 'resources/default_app.asar'])
for (const name of fs.readdirSync(path.join(root, 'src'))) {
  if (/^[a-z0-9_-]+\.(?:js|css|html)$/i.test(name) || ['package.json','rhythm.cpp'].includes(name)) {
    fs.copyFileSync(path.join(root, 'src', name), path.join(app, name))
  }
}
if (!portable) fs.copyFileSync(core, path.join(lib, 'core.js'))
for (const name of ['face.task', 'hand.task']) fs.copyFileSync(path.join(cache, name), path.join(lib, name))
unpack('pixi.tgz', { 'dist/browser/pixi.min.js': 'pixi.min.js', LICENSE: 'Pixi-LICENSE.txt' })
unpack('live.tgz', { 'dist/cubism4.js': 'cubism4.js', LICENSE: 'Live2D-display-LICENSE.txt' })
const vision = { 'vision_bundle.cjs': 'vision_bundle.cjs' }
for (const mode of ['', '_nosimd']) {
  for (const extension of ['js', 'wasm']) {
    const file = 'wasm/vision_wasm' + mode + '_internal.' + extension
    vision[file] = file
  }
}
unpack('vision.tgz', vision)

// Keep the installed project's original G: default. Override at build time for another local model location.
if (!portable && process.env.DEEPFISH_MODEL_DIR) {
  const model = path.resolve(process.env.DEEPFISH_MODEL_DIR)
  if (!fs.existsSync(path.join(model, '大肥鱼.model3.json'))) throw Error('DEEPFISH_MODEL_DIR 中缺少大肥鱼.model3.json')
  const entry = path.join(app, 'main.js')
  const original = fs.readFileSync(entry, 'utf8')
  const changed = original.replace(/^const defaultModel=String\.raw.*$/m, () => 'const defaultModel=' + JSON.stringify(model))
  if (original === changed) throw Error('模型路径设置失败')
  fs.writeFileSync(entry, changed)
}
run('g++.exe', ['rhythm.cpp', '-std=c++17', '-O2', '-static', '-s', '-o', 'rhythm.exe', '-lole32', '-luuid'], app)
run(csc, ['/nologo', '/target:winexe', '/optimize+', '/codepage:65001', '/reference:System.Windows.Forms.dll',
  '/out:' + path.join(output, '大肥鱼桌宠.exe'), path.join(root, 'launcher', 'StartPet.cs')])
fs.copyFileSync(path.join(root, 'docs', '使用说明.txt'), path.join(output, '使用说明.txt'))
for (const file of ['DeepFish-LICENSE.txt', 'MediaPipe-LICENSE.txt', 'THIRD-PARTY.txt']) {
  fs.copyFileSync(path.join(root, 'licenses', file), path.join(output, file))
}
if (portable) {
  const extras = fs.readdirSync(output, { recursive: true }).filter(file =>
    /(^|[\\/])(core\.js|live2dcubismcore[^\\/]*\.js|daily\.json|position\.json|DeepSeek|\.env)|\.(moc3|model3\.json|motion3\.json)$/i.test(file))
  if (extras.length) throw Error('发布目录包含禁止打包的文件 ' + extras.join(', '))
}
console.log('构建完成 ' + output)
