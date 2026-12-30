// 블 레이드 런처용 distribution.json을 만든다.
// 사용법: node tools/gen-distribution.mjs <파일폴더> [릴리스 태그=mods-v1]
//   <파일폴더>의 jar는 모드로, options.txt / rrls.toml은 기본 설정으로 들어간다.
//   같은 파일들이 GitHub Release <태그>에 올라가 있어야 한다.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const [dir, TAG = 'mods-v1'] = process.argv.slice(2)
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = 'llipp9983/blade-launcher-files'
const server = JSON.parse(readFileSync(join(ROOT, 'server.json'), 'utf8'))
const { loader: LOADER, ...info } = server
const MC = info.minecraftVersion

const md5 = b => createHash('md5').update(b).digest('hex')
const get = async url => {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${r.status} ${url}`)
    return Buffer.from(await r.arrayBuffer())
}
const profileUrl = `https://meta.fabricmc.net/v2/versions/loader/${MC}/${LOADER}/profile/json`
const profileBuf = await get(profileUrl)
const profile = JSON.parse(profileBuf)
const libs = await Promise.all(profile.libraries.map(async lib => {
    const [g, a, v] = lib.name.split(':')
    const url = `${lib.url.replace(/\/?$/, '/')}${g.replace(/\./g, '/')}/${a}/${v}/${a}-${v}.jar`
    const buf = await get(url)
    return { id: lib.name, name: a, type: 'Library', artifact: { size: buf.length, MD5: md5(buf), url } }
}))
const isLoader = l => l.id.startsWith('net.fabricmc:fabric-loader:')
const fabric = {
    ...libs.find(isLoader), name: `Fabric Loader ${LOADER}`, type: 'Fabric',
    subModules: [
        { id: profile.id, name: 'Fabric Version Manifest', type: 'VersionManifest', artifact: { size: profileBuf.length, MD5: md5(profileBuf), url: profileUrl } },
        ...libs.filter(l => !isLoader(l))
    ]
}

const required = { value: true, def: true }
// GitHub는 릴리스 파일 이름의 +를 그대로 둔다. 주소에서는 %2B로 써야 한다.
const url = f => `https://github.com/${REPO}/releases/download/${TAG}/${encodeURIComponent(f)}`
const art = f => { const b = readFileSync(join(dir, f)); return { size: b.length, MD5: md5(b), url: url(f) } }
const FILES = { 'options.txt': 'config/yosbr/options.txt', 'rrls.toml': 'config/rrls.toml' }
const files = readdirSync(dir).sort()
const mods = files.filter(f => f.endsWith('.jar')).map(f => ({
    id: `blade.mods:${f.replace(/\.jar$/, '').replace(/[^A-Za-z0-9_.-]/g, '-')}:${TAG}@jar`,
    name: f.replace(/\.jar$/, ''), type: 'FabricMod', required, artifact: art(f)
}))
const configs = files.filter(f => FILES[f]).map(f => ({
    id: `blade.files:${f.replace(/\..*/, '')}:1`, name: `기본 설정 ${f}`, type: 'File', required, artifact: { ...art(f), path: FILES[f] }
}))

writeFileSync(join(ROOT, 'distribution.json'), JSON.stringify({
    version: '1.0.0', rss: '',
    servers: [{ ...info, icon: `https://raw.githubusercontent.com/${REPO}/main/icon.png`, modules: [fabric, ...mods, ...configs] }]
}, null, 2) + '\n')
console.log(`모드 ${mods.length}개, 설정 ${configs.length}개, 라이브러리 ${libs.length - 1}개`)
