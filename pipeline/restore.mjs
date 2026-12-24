// Rebuild pinned raw RGBN snapshots if any files are missing.
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises'
import { load, withNir, itemUrl } from '../src/imagery.js'
const sites = JSON.parse(await readFile('public/scenes/index.json', 'utf8'))
sites.push(...JSON.parse(await readFile('src/cases.json', 'utf8')))
for (const site of sites) {
  const base = 'public/scenes/' + site.id + '/'
  await mkdir(base, { recursive: true })
  for (const d of site.dates) {
    const file = base + d.item + '.bin'
    if (await stat(file).catch(() => null)) continue
    const response = await fetch(itemUrl(d.item))
    if (!response.ok) throw Error('Could not locate ' + d.item)
    const { assets } = await response.json()
    const frame = await load(site, { ...d, assets }, AbortSignal.timeout(60000))
    const cube = await withNir(site, frame, AbortSignal.timeout(60000))
    await writeFile(file, cube, { flag: 'wx' })
    console.log(file)
  }
}
