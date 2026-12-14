import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import './src/reel.mjs'

const result = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  write: false,
  format: 'iife',
  minify: true,
  legalComments: 'inline',
  target: 'es2021'
})
const code = result.outputFiles[0].contents
const hash = createHash('sha256').update(code).digest('hex').slice(0,14)
const next = 'assets/walk-' + hash + '.js'
const html = fs.readFileSync('site/walk.html','utf8')
const [prev] = html.match(/assets\/walk-[a-f0-9]{14}\.js/) ?? []
if (!prev) throw Error('Missing viewer script in site/walk.html')
fs.writeFileSync('site/'+next,code)
if (prev !== next) {
  fs.writeFileSync('site/walk.html',html.replace(prev,next))
  fs.rmSync('site/'+prev,{force:true})
}
console.log('Viewer ready:', next)
