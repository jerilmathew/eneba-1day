import type { ComponentType } from 'react'
import { useApi } from '../lib/useApi'
import type { HomeBlock } from '../lib/types'
import BannerBlock from '../components/home/BannerBlock'
import FeatureStrip from '../components/home/FeatureStrip'
import MarqueeRowBlock from '../components/home/MarqueeRowBlock'
import PlatformBlock from '../components/home/PlatformBlock'
import ProductRowBlock from '../components/home/ProductRowBlock'
import RecentRow from '../components/home/RecentRow'

// Which component draws each block type from /api/home.
const BLOCK_COMPONENTS: Record<string, ComponentType<{ title: string; source: string }>> = {
  banner: BannerBlock,
  deals: MarqueeRowBlock, // drifts sideways on its own
  bestsellers: ProductRowBlock,
  platforms: PlatformBlock,
}

// The homepage knows nothing about its content: it asks /api/home for the
// list of blocks (in order) and renders each one, and each block loads its
// own data from its `source`. Reordering the page is a database change.
export default function HomePage() {
  const { data: blocks, error } = useApi<HomeBlock[]>('/api/home')

  if (error) {
    return <p className="mx-auto max-w-6xl px-4 py-10 text-red-200">Couldn't load the homepage: {error}</p>
  }
  if (!blocks) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-6">
        <div className="skeleton h-72 rounded-3xl" />
        <p className="text-sm text-white/50">Waking up the API… the first request can take about 30 seconds.</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-6">
      {blocks.map((block, i) => {
        const Block = BLOCK_COMPONENTS[block.type]
        // An unknown type (e.g. added in the database before the frontend) is skipped.
        return Block ? <Block key={`${block.type}-${i}`} title={block.title} source={block.source} /> : null
      })}
      <RecentRow />
      <FeatureStrip />
    </div>
  )
}
