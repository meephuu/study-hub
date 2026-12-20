import { Sheet } from '../ui/Sheet'

const ROWS: [string, string][] = [
  ['[', 'Collapse / expand the sidebar'],
  ['g then h', 'Go Home'],
  ['g then s', 'Go to the current subject'],
  ['Ctrl F  or  /', 'Find in page (chapter pages)'],
  ['?', 'This list'],
  ['Space / Enter', 'Review: show the answer'],
  ['1 2 3 4', 'Review: Again / Hard / Good / Easy'],
  ['Z', 'Review: undo last grade'],
  ['A–D or 1–4, Enter', 'Quiz: pick a choice, next question'],
]

export function ShortcutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Keyboard shortcuts">
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--step-0)' }}>
        <tbody>
          {ROWS.map(([k, v]) => (
            <tr key={k} style={{ borderBottom: '1px solid var(--line)' }}>
              <td style={{ padding: '8px 8px', whiteSpace: 'nowrap' }}>
                <code>{k}</code>
              </td>
              <td style={{ padding: '8px 8px', color: 'var(--muted)' }}>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Sheet>
  )
}
