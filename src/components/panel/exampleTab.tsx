/* Ported from exam-summary-template src/components/panel/exampleTab.tsx; text in English. */
import type { PanelTab } from './FloatingPanel'
import { Grid, Note } from './PanelParts'

/** The simplest possible panel tab: a fixed table + a note. Copy this to make your own
 *  (e.g. a formula sheet, unit conversions, a truth table) and export it from a subject's widgets/index.ts as `panelTabs`. */
export const EXAMPLE_TAB: PanelTab = {
  id: 'example',
  label: 'Example tab',
  render: () => (
    <>
      <Note>
        The simplest possible panel tab (<code>src/components/panel/exampleTab.tsx</code>). Put any table or formula you want to keep open while reading.
      </Note>
      <Grid
        corner="n"
        cols={['2ⁿ', 'n!', 'log₂(n)']}
        rows={[1, 2, 4, 8, 10, 16].map((n) => ({
          label: String(n),
          cells: [String(2 ** n), String(Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1)), Math.log2(n).toFixed(3)],
        }))}
      />
    </>
  ),
}
