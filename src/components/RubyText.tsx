import type { RubySegment } from '../types';

interface RubyTextProps {
  segments: RubySegment[];
  showFurigana: boolean;
  className?: string;
}

export function RubyText({ segments, showFurigana, className = '' }: RubyTextProps) {
  return (
    <span className={`font-jp ${showFurigana ? '' : 'furigana-hidden'} ${className}`}>
      {segments.map((seg, idx) =>
        seg.reading ? (
          <ruby key={`${seg.text}-${idx}`}>
            {seg.text}
            <rp>(</rp>
            <rt>{seg.reading}</rt>
            <rp>)</rp>
          </ruby>
        ) : (
          <span key={`${seg.text}-${idx}`}>{seg.text}</span>
        )
      )}
    </span>
  );
}
