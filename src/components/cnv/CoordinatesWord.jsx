// "coordinates" where one 'o' shows a deletion (fragment cut out & relocated onto the other 'o'),
// and the 't' is inverted to evoke inversions.
const letters = 'coordinates'.split('');

export default function CoordinatesWord() {
  return (
    <span className="relative inline-flex items-baseline">
      {letters.map((ch, i) => {
        if (i === 1) {
          // deletion: 'o' with a chunk missing (background-colored gap)
          return (
            <span key={i} className="relative inline-block font-display text-chart-1">
              o
              <span className="absolute left-1/2 top-1/2 h-[0.16em] w-[0.42em] -translate-x-1/2 -translate-y-1/2 -rotate-[22deg] rounded-sm bg-background" />
            </span>
          );
        }
        if (i === 2) {
          // the deleted fragment relocated on top of the second 'o'
          return (
            <span key={i} className="relative inline-block">
              o
              <span className="absolute -top-[0.28em] left-[0.5em] h-[0.22em] w-[0.2em] rotate-[35deg] rounded-full bg-chart-1/90" />
            </span>
          );
        }
        if (i === 9) {
          // inversion: 't' upside down
          return <span key={i} className="inline-block font-display rotate-180 text-chart-4">t</span>;
        }
        return <span key={i} className="inline-block">{ch}</span>;
      })}
    </span>
  );
}