import { CalloutLegend } from '@/components/content/Callout'
import { mdxComponents } from '@/components/content/mdxComponents'
import { FloatingPanel } from '@/components/panel/FloatingPanel'
import { EXAMPLE_TAB as exampleTab } from '@/components/panel/exampleTab'
import { usePageTitle } from '../title'
import Content, { frontmatter as fm } from './kitchen/kitchen-sink.mdx'

const frontmatter = fm as { title: string; subtitle: string }

/** /kitchen-sink: every shared component on one page (dev check; not in the menu). */
export function KitchenSink() {
  usePageTitle('Kitchen sink')
  return (
    <article style={{ maxWidth: 'var(--content-w)' }}>
      <h1 style={{ margin: 0, fontSize: 'var(--step-4)', fontWeight: 500, letterSpacing: '-0.015em' }}>{frontmatter.title}</h1>
      <p className="muted" style={{ margin: '4px 0 0' }}>
        {frontmatter.subtitle}
      </p>
      <CalloutLegend />
      <div className="prose" data-prose="highlighter" style={{ marginTop: 24 }}>
        <Content components={mdxComponents} />
      </div>
      <FloatingPanel title="Reference" buttonLabel="Tables" tabs={[exampleTab, { ...exampleTab, id: 'second', label: 'Second tab' }]} />
    </article>
  )
}
