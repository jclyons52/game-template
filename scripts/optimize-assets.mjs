#!/usr/bin/env node
/**
 * glTF asset pipeline.
 *
 *   npm run assets:optimize              # every file in assets-source/
 *   npm run assets:optimize -- hero.glb   # one file
 *
 * Blender / any DCC writes to `assets-source/`, this script writes web-ready
 * files to `public/models/`. Steps:
 *
 *   dedup    collapse duplicate accessors/materials/textures
 *   prune    drop unused nodes, samplers, images
 *   weld     merge identical vertices (big win on exported primitives)
 *   flatten  bake node transforms into meshes
 *   join     merge meshes that share a material (fewer draw calls)
 *   meshopt  quantise positions/normals/uvs and compress (optional, needs
 *            the `meshoptimizer` package)
 *
 * Textures are left alone on purpose: `textureCompress()` needs `sharp`, and a
 * 4 MB PNG is usually a bigger mistake than a missing webp. Install sharp and
 * uncomment the block below when you need it.
 */
import { existsSync } from 'node:fs'
import { mkdir, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, flatten, join, meshopt, prune, weld } from '@gltf-transform/functions'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = path.join(root, 'assets-source')
const outputDir = path.join(root, 'public', 'models')
const SUPPORTED = /\.(glb|gltf)$/i

async function main() {
  const only = process.argv.slice(2).filter((arg) => !arg.startsWith('-'))

  if (!existsSync(sourceDir)) {
    await mkdir(sourceDir, { recursive: true })
    console.log(`Created ${path.relative(root, sourceDir)}/ — drop .glb or .gltf files in there and re-run.`)
    return
  }

  const files = (await readdir(sourceDir)).filter((file) => SUPPORTED.test(file))
  const queue = only.length > 0 ? files.filter((file) => only.includes(file)) : files

  if (queue.length === 0) {
    console.log(`No models found in ${path.relative(root, sourceDir)}/.`)
    console.log('Export from Blender with File > Export > glTF 2.0 (.glb), then re-run.')
    return
  }

  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  const MeshoptEncoder = await tryMeshopt()
  // The writer needs the encoder registered as a dependency, not just as the
  // transform argument, or EXTMeshoptCompression writes without one.
  if (MeshoptEncoder) io.registerDependencies({ 'meshopt.encoder': MeshoptEncoder })

  await mkdir(outputDir, { recursive: true })

  for (const file of queue) {
    const input = path.join(sourceDir, file)
    const outputName = `${path.basename(file, path.extname(file))}.glb`
    const output = path.join(outputDir, outputName)

    const before = (await stat(input)).size
    const doc = await io.read(input)

    const transforms = [dedup(), prune(), weld(), flatten(), join()]
    if (MeshoptEncoder) {
      transforms.push(
        meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
        // meshopt({ encoder: MeshoptEncoder, level: 'medium' }) also compresses
        // the index buffer; geometry stays lossy-safe at 'medium'.
      )
    }

    await doc.transform(...transforms)
    await io.write(output, doc)

    const after = (await stat(output)).size
    const saved = ((1 - after / before) * 100).toFixed(0)
    console.log(
      `${file.padEnd(28)} ${kb(before)} -> ${kb(after)}  (-${saved}%)  ${
        MeshoptEncoder ? 'meshopt' : 'no meshopt (install the meshoptimizer package)'
      }`,
    )
    if (after > 4 * 1024 * 1024) {
      console.log(`  ! ${outputName} is still over 4 MB — decimate it in Blender or split it by room.`)
    }
  }

  console.log(`\nWrote ${queue.length} file(s) to public/models/.`)
  console.log('Register them in src/game/assets.ts and load with useModel("name").')
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(0)} kB`
}

async function tryMeshopt() {
  try {
    const module = await import('meshoptimizer')
    const encoder = module.MeshoptEncoder
    // The wasm must be compiled before the writer can use it.
    await encoder.ready
    return encoder
  } catch {
    return null
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
