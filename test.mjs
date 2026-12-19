import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import './test-bridge.mjs'
import {cuts} from './src/cuts.mjs'

const read = path => fs.readFileSync('site/' + path, 'utf8')
const reel = JSON.parse(read('reel.js').trim().slice('window.reel='.length, -1))
assert.equal(reel.length, 25)
let time = 0
for (const [i,shot] of reel.entries()) {
  assert.equal(shot.start, time)
  assert.equal(shot.duration, cuts[i][1])
  assert.equal(shot.site, time < 42 ? 'dm' : 'ng')
  time += shot.duration
}
assert.equal(time, 81)
for (const variant of ['bells','light']) {
  const playlist = read('film/' + variant + '.m3u8')
  const duration = [...playlist.matchAll(/#EXTINF:([\d.]+)/g)].reduce((s,m)=>s+Number(m[1]),0)
  assert.equal(duration,time)
  const parts = playlist.match(/^[\w-]+\.m4s$/gm)
  assert.equal(parts.length,27)
  for(const path of [playlist.match(/URI="([^"]+)"/)[1],...parts]){
    assert(fs.statSync('site/film/'+path).size > 0,path)
  }
}
const files = fs.readdirSync('site/assets')
for (const f of files) {
  const digest = createHash('sha256').update(fs.readFileSync('site/assets/'+f)).digest('hex').slice(0,14)
  assert(f.includes('-'+digest+'.'), f)
}
const bundle = read('walk.html').match(/assets\/walk-[a-f0-9]{14}\.js/)[0]
for (const [,path] of read(bundle).matchAll(/"(assets\/[a-z0-9.-]+)"/g)) {
  assert(fs.existsSync('site/'+path), path)
}
console.log(files.length,'assets verified, both playlists and all 25 cuts match.')
