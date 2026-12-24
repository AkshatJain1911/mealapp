import { m } from 'framer-motion';
import { DISH_PHOTOS } from '@/plan/food-looks';

/** The dish photos are cut round: inside a square frame they are zoomed until the frame is full. */
const ROUND = new Set(Object.values(DISH_PHOTOS).map((x) => x.src));
const FILL = 1.42;

const Tile = ({ src, i, zoom, className }: { src: string; i: number; zoom: number; className: string }) => (
  <span className={`block min-w-0 overflow-hidden ${className}`}>
    <m.img
      src={src}
      alt=""
      draggable={false}
      initial={{ scale: 1.8, opacity: 0 }}
      animate={{ scale: ROUND.has(src) ? zoom : 1, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.2, 0.9, 0.3, 1], delay: i * 0.08 }}
      className="block size-full object-cover"
    />
  </span>
);

/** Food photos edge to edge: one large, up to two more stacked beside it. `zoom`: for a dish photo on its own. */
export function Mosaic({ photos, className, zoom = FILL }: { photos: readonly string[]; className: string; zoom?: number }) {
  const [a, ...rest] = photos;
  return (
    <span aria-hidden="true" className={`flex gap-[3px] overflow-hidden ${className}`}>
      {a ? <Tile key={a} src={a} i={0} zoom={rest.length ? FILL : zoom} className="flex-[1.9]" /> : <span className="flex-1 bg-[#2A2A26]" />}
      {rest.length > 0 && (
        <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
          {rest.slice(0, 2).map((x, i) => <Tile key={x} src={x} i={i + 1} zoom={FILL} className="min-h-0 flex-1" />)}
        </span>
      )}
    </span>
  );
}
