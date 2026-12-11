/**
 * Small models sometimes write a numbered list inside one paragraph:
 * "Steps: 1. Collect data. 2. Clean it. 3. Train." This puts each item on
 * its own line so it shows as a real list. Code blocks are left alone.
 */
export function splitInlineLists(text: string): string {
  return text
    .split(/(```[\s\S]*?(?:```|$))/)
    .map((part, i) => (i % 2 === 1 ? part : part.split("\n").map(splitLine).join("\n")))
    .join("");
}

function splitLine(line: string): string {
  // Find "1. ", "2. ", "3. " … in order, each at the start or after a space.
  const marker = /(^|\s)(\d{1,2})\.\s+(?=\S)/g;
  const cuts: number[] = [];
  let expected = 1;
  let match: RegExpExecArray | null;
  while ((match = marker.exec(line))) {
    if (Number(match[2]) === expected) {
      cuts.push(match.index + match[1].length);
      expected++;
    }
  }
  if (cuts.length < 2) return line;

  const intro = line.slice(0, cuts[0]).trim();
  const items = cuts.map((start, i) => line.slice(start, cuts[i + 1]).trim());
  return (intro ? `${intro}\n\n` : "") + items.join("\n");
}
