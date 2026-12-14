import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'

/**
 * Post-processing chain.
 *
 * Bloom is what sells the emissive crystals; keep `luminanceThreshold` above
 * the lit-stone brightness or the whole level smears. Every pass here costs
 * real GPU time on integrated graphics — the quality setting disables the
 * whole composer on `low`.
 */
export function Effects() {
  return (
    <EffectComposer multisampling={0}>
      <Bloom intensity={0.62} luminanceThreshold={0.5} luminanceSmoothing={0.28} mipmapBlur />
      <Vignette eskil={false} offset={0.28} darkness={0.7} />
    </EffectComposer>
  )
}
