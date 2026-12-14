import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'

const doc = new Document()
const buffer = doc.createBuffer()
const scene = doc.createScene('scene')

// two primitives sharing a material, wasteful duplicated vertices
const material = doc.createMaterial('mat').setBaseColorFactor([0.4, 0.8, 1, 1]).setRoughnessFactor(0.6)

function makeQuad(offset) {
  const positions = []
  for (let i = 0; i < 200; i++) {
    const x = (i % 20) * 0.1 + offset
    const y = Math.floor(i / 20) * 0.1
    positions.push(x, y, 0, x + 0.1, y, 0, x + 0.1, y + 0.1, 0, x, y, 0, x + 0.1, y + 0.1, 0, x, y + 0.1, 0)
  }
  const position = doc.createAccessor().setType('VEC3').setArray(new Float32Array(positions)).setBuffer(buffer)
  const prim = doc.createPrimitive().setAttribute('POSITION', position).setMaterial(material)
  return prim
}

const meshA = doc.createMesh('a').addPrimitive(makeQuad(0))
const meshB = doc.createMesh('b').addPrimitive(makeQuad(2))
scene.addChild(doc.createNode('na').setMesh(meshA).setTranslation([0, 0, 0]))
scene.addChild(doc.createNode('nb').setMesh(meshB).setTranslation([0, 0, 1]))

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
await io.write('/Users/josephlyons/Projects/jclyons52/game-template/assets-source/test-model.glb', doc)
console.log('wrote test glb')
