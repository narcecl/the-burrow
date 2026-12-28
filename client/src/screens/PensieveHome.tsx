import type { PensieveWidget } from '../api.ts';
import { pensieveHomeRow } from '../pensieve.ts';
import { HOME_HK, HOME_HROW, HOME_HV } from './home-styles.ts';

/**
 * The Pensieve's row in The house card (home mockup A, C29): one line naming
 * today's memory, a strip of one photo per year with its year under it, a
 * "+N more" tile, and how many years of this day there are. The whole row is
 * one button to `/pensieve`. When there is nothing to show it is one plain
 * line (C33) — never an error, never a blank row.
 *
 * Every element here sits on the cream sheet, so every word takes `--ink*`.
 */
// The row breathes a little more than its neighbours in The house card.
const HV = `${HOME_HV} gap-2!`;

export function PensieveHomeRow({
  widget,
  go,
  now = new Date(),
}: {
  widget: PensieveWidget;
  go: (href: string) => void;
  now?: Date;
}) {
  const model = pensieveHomeRow(widget, now);
  return (
    <button className={`${HOME_HROW} pv-hrow`} type="button" data-href="/pensieve" onClick={() => go('/pensieve')}>
      <span className={HOME_HK}>El Pensadero</span>
      {model.kind === 'line' ? (
        <span className={HV}>
          <span className="pv-hline text-ink" data-pensieve-status={widget.status}>{model.line}</span>
        </span>
      ) : (
        <span className={HV}>
          <span className="pv-hline text-ink">{model.title}</span>
          <span className="pv-strip flex flex-wrap gap-1.5">
            {model.strip.map((photo) => (
              <span className="pv-strip-cell relative grid justify-items-center gap-0.5" key={photo.year}>
                <img className="block size-[52px] rounded-(--radius-sm) border border-line-soft bg-surface-3 object-cover" src={photo.thumb} alt={`${photo.year}, ${photo.ago}`} loading="lazy" decoding="async" />
                <span className="pv-strip-year text-[11px] leading-[1.2] tracking-[.08em] text-ink-2" aria-hidden="true">{photo.year}</span>
              </span>
            ))}
            {model.more > 0 ? (
              <span className="pv-strip-more grid size-[52px] place-items-center rounded-(--radius-sm) border border-dashed border-line-soft text-center text-[12px] leading-[1.1] text-ink-2">+{model.more}<br />más</span>
            ) : null}
          </span>
          <span className="pv-hmeta text-[13px] text-ink-2">{model.meta}</span>
        </span>
      )}
    </button>
  );
}
