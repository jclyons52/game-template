import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { enableBVH } from './bvh'

export interface ModelEntry {
  /** Path under /public, e.g. '/models/hero.glb'. */
  url: string
  /** Uniform scale applied on load. */
  scale?: number
  /** Bake a BVH bounds tree for fast raycasts (see game/bvh.ts). */
  bvh?: boolean
}

/**
 * The asset manifest.
 *
 * Empty on purpose: the demo level is built from primitives so the template
 * boots with zero binary assets. Drop optimised glTF files into
 * `public/models/` (see `npm run assets:optimize`) and register them here.
 *
 * @example
 * export const MODELS = {
 *   hero: { url: '/models/hero.glb', bvh: true },
 * }
 */
export const MODELS: Record<string, ModelEntry> = {}

/** True once at least one model is registered — used to skip preloading. */
export function hasModels(): boolean {
  return Object.keys(MODELS).length > 0
}

/**
 * Load a registered model as a *cloned* scene graph.
 *
 * `useGLTF` caches the parsed scene; cloning means you can spawn fifty pandas
 * from one download, with working skinned meshes.
 */
export function useModel(name: string): { scene: ReturnType<typeof cloneSkeleton>; entry: ModelEntry } {
  const entry = MODELS[name]
  if (!entry) throw new Error(`Unknown model "${name}" — register it in src/game/assets.ts`)

  const { scene } = useGLTF(entry.url)
  const cloned = useMemo(() => {
    const instance = cloneSkeleton(scene)
    if (entry.scale) instance.scale.setScalar(entry.scale)
    if (entry.bvh) enableBVH(instance)
    return instance
  }, [scene, entry.scale, entry.bvh])

  return { scene: cloned, entry }
}

/** Warm the browser cache while the menu is still on screen. */
export function preloadModels(): void {
  for (const entry of Object.values(MODELS)) useGLTF.preload(entry.url)
}
