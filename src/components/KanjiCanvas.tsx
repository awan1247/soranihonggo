import { StrokePracticeCanvas } from './StrokePracticeCanvas';

interface KanjiCanvasProps {
  character: string;
  strokeCount: number;
  accentColor?: 'merah' | 'hijau';
}

export function KanjiCanvas({
  character,
  strokeCount,
  accentColor = 'merah',
}: KanjiCanvasProps) {
  return (
    <StrokePracticeCanvas
      character={character}
      title="Latihan Menulis & Urutan Coretan"
      ariaLabel="Area latihan menulis kanji"
      strokeCountHint={strokeCount}
      accent={accentColor}
      helperText="Tekan Putar Urutan Coretan untuk melihat animasi langkah demi langkah sebelum menjiplak."
    />
  );
}
