'use client'

import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'

const FRAME_COUNT = 240

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n))
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

export function FrameSequenceSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imagesRef = useRef<HTMLImageElement[]>([])
  const currentFrameIndexRef = useRef(0)
  const rafIdRef = useRef<number | null>(null)

  const [loadProgress, setLoadProgress] = useState(0)
  const [framesReady, setFramesReady] = useState(false)

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })

  const scrollYProgressTyped: MotionValue<number> = scrollYProgress

  const label1Opacity: MotionValue<number> = useTransform(
    scrollYProgressTyped,
    (p) => {
      const x = clamp01(p)
      return smoothstep(0, 0.06, x) * (1 - smoothstep(0.14, 0.24, x))
    }
  )
  const label2Opacity: MotionValue<number> = useTransform(
    scrollYProgressTyped,
    (p) => {
      const x = clamp01(p)
      return smoothstep(0.16, 0.26, x) * (1 - smoothstep(0.38, 0.48, x))
    }
  )
  const label3Opacity: MotionValue<number> = useTransform(
    scrollYProgressTyped,
    (p) => {
      const x = clamp01(p)
      return smoothstep(0.4, 0.5, x) * (1 - smoothstep(0.63, 0.73, x))
    }
  )
  const label4Opacity: MotionValue<number> = useTransform(
    scrollYProgressTyped,
    (p) => {
      const x = clamp01(p)
      return smoothstep(0.65, 0.75, x)
    }
  )

  const progressScaleX: MotionValue<number> = useTransform(
    scrollYProgressTyped,
    (p) => clamp01(p)
  )

  const paintFrame = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current
    const images = imagesRef.current
    if (!canvas || !images.length || !framesReady) return

    const img = images[frameIndex]
    if (!img?.complete || img.naturalWidth === 0) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)

    const iw = img.naturalWidth
    const ih = img.naturalHeight
    const scale = Math.min(w / iw, h / ih)
    const dw = iw * scale
    const dh = ih * scale
    const dx = (w - dw) / 2
    const dy = (h - dh) / 2
    ctx.drawImage(img, dx, dy, dw, dh)
  }, [framesReady])

  const schedulePaint = useCallback(() => {
    if (rafIdRef.current != null) return
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null
      paintFrame(currentFrameIndexRef.current)
    })
  }, [paintFrame])

  useMotionValueEvent(scrollYProgressTyped, 'change', (latest) => {
    const p = clamp01(latest)
    const frameIndex = Math.floor(p * (FRAME_COUNT - 1))
    currentFrameIndexRef.current = frameIndex
    schedulePaint()
  })

  useEffect(() => {
    const images: HTMLImageElement[] = []
    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new Image()
      img.src = `/frames/ezgif-frame-${String(i).padStart(3, '0')}.png`
      images.push(img)
    }
    imagesRef.current = images

    let loaded = 0
    const onOne = () => {
      loaded += 1
      setLoadProgress(loaded / FRAME_COUNT)
      if (loaded === FRAME_COUNT) {
        setFramesReady(true)
      }
    }

    images.forEach((img) => {
      if (img.complete && img.naturalWidth > 0) {
        onOne()
      } else {
        img.addEventListener('load', onOne, { once: true })
        img.addEventListener('error', onOne, { once: true })
      }
    })

    return () => {
      images.forEach((img) => {
        img.removeEventListener('load', onOne)
        img.removeEventListener('error', onOne)
      })
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !framesReady) return

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr =
        typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
      const cssW = rect.width
      const cssH = rect.height
      canvas.width = Math.max(1, Math.round(cssW * dpr))
      canvas.height = Math.max(1, Math.round(cssH * dpr))
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      paintFrame(currentFrameIndexRef.current)
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    window.addEventListener('resize', resize)

    return () => {
      ro.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [framesReady, paintFrame])

  useEffect(() => {
    if (!framesReady) return
    const p = clamp01(scrollYProgressTyped.get())
    currentFrameIndexRef.current = Math.floor(p * (FRAME_COUNT - 1))
    schedulePaint()
  }, [framesReady, schedulePaint, scrollYProgressTyped])

  return (
    <section
      ref={sectionRef}
      className="relative bg-black"
      style={{ height: '500vh' }}
    >
      <div
        className="sticky top-0 flex h-screen w-full flex-col overflow-hidden"
        style={{ height: '100vh' }}
      >
        <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center px-4">
          <div className="flex w-full max-w-[1200px] flex-col items-center gap-8">
            <div
              className="relative w-full"
              style={{ aspectRatio: '16 / 9' }}
            >
              <canvas
                ref={canvasRef}
                className="block h-full w-full max-w-[1200px] bg-transparent object-contain"
                style={{ willChange: 'transform' }}
              />

              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, transparent 0px, transparent 47px, rgba(255,255,255,0.018) 47px, rgba(255,255,255,0.018) 48px)',
                }}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.55) 100%)',
                }}
              />
            </div>

            <div className="relative flex min-h-[1.2em] w-full flex-col items-center justify-center">
              <motion.p
                className="absolute font-mono text-[0.7rem] uppercase tracking-[0.18em] text-white/35"
                style={{
                  fontFamily:
                    'var(--font-jetbrains-mono), ui-monospace, monospace',
                  opacity: label1Opacity,
                }}
              >
                <span
                  className="mr-3 inline-block align-middle"
                  style={{
                    width: 20,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    verticalAlign: 'middle',
                  }}
                />
                AI Financial Core
              </motion.p>
              <motion.p
                className="absolute font-mono text-[0.7rem] uppercase tracking-[0.18em] text-white/35"
                style={{
                  fontFamily:
                    'var(--font-jetbrains-mono), ui-monospace, monospace',
                  opacity: label2Opacity,
                }}
              >
                <span
                  className="mr-3 inline-block align-middle"
                  style={{
                    width: 20,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    verticalAlign: 'middle',
                  }}
                />
                Separating Intelligence Layers
              </motion.p>
              <motion.p
                className="absolute font-mono text-[0.7rem] uppercase tracking-[0.18em] text-white/35"
                style={{
                  fontFamily:
                    'var(--font-jetbrains-mono), ui-monospace, monospace',
                  opacity: label3Opacity,
                }}
              >
                <span
                  className="mr-3 inline-block align-middle"
                  style={{
                    width: 20,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    verticalAlign: 'middle',
                  }}
                />
                Gold · Capital · Data · Assets
              </motion.p>
              <motion.p
                className="absolute font-mono text-[0.7rem] uppercase tracking-[0.18em] text-white/35"
                style={{
                  fontFamily:
                    'var(--font-jetbrains-mono), ui-monospace, monospace',
                  opacity: label4Opacity,
                }}
              >
                <span
                  className="mr-3 inline-block align-middle"
                  style={{
                    width: 20,
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    verticalAlign: 'middle',
                  }}
                />
                Architecture Revealed
              </motion.p>
            </div>
          </div>
        </div>

        <div
          className="h-px w-full shrink-0 origin-left"
          style={{ backgroundColor: 'rgba(255,255,255,0.25)' }}
        >
          <motion.div
            className="h-full w-full origin-left bg-white"
            style={{ scaleX: progressScaleX }}
          />
        </div>
      </div>

      <motion.div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black"
        initial={false}
        animate={{ opacity: framesReady ? 0 : 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        style={{ pointerEvents: framesReady ? 'none' : 'auto' }}
      >
        <p
          className="mb-4 font-mono text-[0.7rem] text-white/35"
          style={{
            fontFamily: 'var(--font-jetbrains-mono), ui-monospace, monospace',
          }}
        >
          Loading
        </p>
        <div
          className="h-px w-48 overflow-hidden rounded-full bg-white/10"
          aria-hidden
        >
          <div
            className="h-full bg-white/40"
            style={{
              width: `${Math.round(loadProgress * 100)}%`,
              transition: 'width 0.15s ease-out',
            }}
          />
        </div>
        <p
          className="mt-2 font-mono text-[0.65rem] text-white/25"
          style={{
            fontFamily: 'var(--font-jetbrains-mono), ui-monospace, monospace',
          }}
        >
          {Math.round(loadProgress * 100)}%
        </p>
      </motion.div>
    </section>
  )
}
