import { CTABanner } from '@/components/sections/CTABanner'
import { ServicesSection } from '@/components/sections/ServicesSection'
import { FrameSequenceSection } from '@/components/scroll/FrameSequenceSection'

export default function Home() {
  return (
    <main className="min-h-screen bg-black">
      <ServicesSection />
      <FrameSequenceSection />
      <CTABanner />
    </main>
  )
}
