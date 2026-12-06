import { plainText } from '../../engine/richText'
import type { DocumentBlock, DocumentKind } from '../../types/scenario'
import { PinField, PinLine, PinParagraph, PinRow } from './PinBlocks'

interface Props {
  blocks: DocumentBlock[]
  kind: DocumentKind
  /** Key prefix of these blocks inside the document (nested sections), matching pinSegments. */
  prefix?: string
}

export function DocumentBlocks({ blocks, kind, prefix = '' }: Props) {
  // Receipts lay their slips out side by side, like items tipped out of an evidence bag.
  const indexed = blocks.map((block, i) => ({ block, path: `${prefix}${i}` }))
  const isSlip = (b: DocumentBlock) => b.type === 'section' && b.variant === 'slip'
  const slips = indexed.filter((x) => isSlip(x.block))
  const rest = indexed.filter((x) => !isSlip(x.block))

  return (
    <div className="space-y-4">
      {slips.length > 0 && (
        <div className="flex flex-wrap items-start justify-center gap-6 py-2">
          {slips.map((x) => (
            <Block key={x.path} block={x.block} kind={kind} path={x.path} />
          ))}
        </div>
      )}
      {rest.map((x) => (
        <Block key={x.path} block={x.block} kind={kind} path={x.path} />
      ))}
    </div>
  )
}

function Block({ block, kind, path }: { block: DocumentBlock; kind: DocumentKind; path: string }) {
  switch (block.type) {
    case 'heading':
      return (
        <h3 className="mt-6 border-b border-ink/25 pb-1 text-[13px] font-bold tracking-[0.18em] uppercase">
          {plainText(block.text)}
        </h3>
      )

    case 'paragraph':
      return <PinParagraph path={path} text={block.text} className="leading-relaxed" />

    case 'fields':
      return (
        <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-[0.95em]">
          {block.fields.map((f, j) => (
            <PinField key={j} path={`${path}:f${j}`} label={f.label} value={f.value} />
          ))}
        </dl>
      )

    case 'dialogue':
      return (
        <div className="space-y-2.5">
          {block.lines.map((line, i) => (
            <PinLine key={i} path={`${path}:l${i}`} speaker={line.speaker} text={line.text} className="doc-block-line grid grid-cols-[6.5rem_1fr] gap-3 leading-relaxed">
              <span className="pt-px text-right text-[0.8em] font-bold tracking-wider uppercase text-ink-soft">
                {line.speaker}:
              </span>
              <span>{plainText(line.text)}</span>
            </PinLine>
          ))}
        </div>
      )

    case 'table':
      return (
        <div className="overflow-x-auto">
          <table className={`w-full border-collapse text-left text-[0.86em] ${kind === 'phone-log' ? 'greenbar' : ''}`}>
            <thead>
              <tr className="border-y-2 border-ink/50">
                {block.columns.map((c) => (
                  <th key={c} className="px-2 py-1.5 text-[0.8em] font-bold tracking-widest uppercase">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <PinRow key={r} path={`${path}:r${r}`} cells={row} className="border-b border-ink/10 align-top" cellClassName="px-2 py-1.5" />
              ))}
            </tbody>
          </table>
        </div>
      )

    case 'stamp':
      return (
        <div className="flex justify-end pr-6">
          <span
            className={`inline-block -rotate-6 rounded-sm border-[3px] px-3 py-1 font-typewriter text-lg tracking-[0.2em] uppercase opacity-80 mix-blend-multiply ${
              block.tone === 'blue' ? 'border-blue-800 text-blue-800' : 'border-red-700 text-red-700'
            }`}
          >
            {block.text}
          </span>
        </div>
      )

    case 'note':
      return (
        <PinParagraph path={path} text={block.text} className="-rotate-1 pl-6 font-hand text-[1.45rem] leading-tight text-blue-800/90" />
      )

    case 'signature':
      return (
        <div className="pt-2">
          <div className="font-hand text-3xl leading-none text-ink">{block.name}</div>
          <div className="mt-1 w-56 border-t border-ink/40 pt-1 text-[0.75em] tracking-wider text-ink-soft uppercase">
            {block.role}
          </div>
        </div>
      )

    case 'divider':
      return <hr className="my-6 border-dashed border-ink/25" />

    case 'section':
      if (block.variant === 'slip') {
        return (
          <section className="slip w-[19rem] rotate-[0.6deg] px-5 pt-5 font-mono text-[13px] text-ink odd:-rotate-1">
            <h4 className="mb-3 border-b border-dashed border-ink/40 pb-2 text-center text-[12px] font-bold tracking-widest uppercase">
              {block.title}
            </h4>
            <DocumentBlocks blocks={block.blocks} kind={kind} prefix={`${path}.`} />
          </section>
        )
      }
      return (
        <section className="rounded border border-ink/20 p-4">
          <h4 className="mb-2 text-sm font-bold tracking-widest uppercase">{block.title}</h4>
          <DocumentBlocks blocks={block.blocks} kind={kind} prefix={`${path}.`} />
        </section>
      )
  }
}
