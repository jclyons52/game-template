import { useMemo } from 'react'
import type { BufferGeometry, Mesh, Object3D } from 'three'
import type { MeshBVH } from 'three-mesh-bvh'
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh'

type BVHGeometry = BufferGeometry & { boundsTree?: MeshBVH }

/**
 * Opt a model into BVH-accelerated raycasting.
 *
 * Hand-authored box levels don't need this, but once you raycast against a
 * scanned temple or a 200k-triangle character (ground checks, decals, bullet
 * hits) plain three.js does a linear triangle test per mesh. BVH turns that
 * into a log-n tree walk — the difference between 60 fps and 12 fps on a big
 * map, and it's why `three-mesh-bvh` is in the stack.
 *
 * Call it on loaded glTF roots. Safe to call twice.
 */
export function enableBVH(root: Object3D): Object3D {
  root.traverse((child) => {
    const mesh = child as Mesh
    if (!mesh.isMesh || !mesh.geometry) return
    const geometry = mesh.geometry as BVHGeometry
    if (!geometry.boundsTree) computeBoundsTree.call(geometry)
    mesh.raycast = acceleratedRaycast
  })
  return root
}

/** React-friendly wrapper: memoised on the object identity. */
export function useBVH(root: Object3D | null): Object3D | null {
  return useMemo(() => (root ? enableBVH(root) : root), [root])
}

/** Release the extra memory a bounds tree holds. */
export function disposeBVH(root: Object3D): void {
  root.traverse((child) => {
    const mesh = child as Mesh
    if (!mesh.isMesh || !mesh.geometry) return
    const geometry = mesh.geometry as BVHGeometry
    if (geometry.boundsTree) disposeBoundsTree.call(geometry)
  })
}
