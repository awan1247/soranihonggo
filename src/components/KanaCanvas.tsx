import { StrokePracticeCanvas } from './StrokePracticeCanvas';

interface KanaCanvasProps {
  character: string;
  scriptLabel: string;
}

export function KanaCanvas({ character, scriptLabel }: KanaCanvasProps) {
  return (
    <StrokePracticeCanvas
      character={character}
      title="Kanvas Latihan & Urutan Coretan"
      ariaLabel={`Area latihan menulis ${scriptLabel}`}
      accent="sky"
      helperText="Ikuti angka 1, 2, 3… untuk menulis dengan urutan coretan Jepang yang benar."
    />
  );
}
