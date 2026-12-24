// Draws the board image each library card shows (src/data/library/<id>.webp):
// the position after the entry's `preview` moves, from the trainAs side, in
// the app's board theme. Re-run after adding an opening or changing its
// preview or side:
//
//   npm i --no-save sharp && node scripts/library-images.mjs
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { Chess } from 'chessops/chess';
import { parseSan } from 'chessops/san';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const SQUARE = 60; // twice the size of a card's board, for dense screens
const SIZE = SQUARE * 8;
const LETTER = { pawn: 'P', knight: 'N', bishop: 'B', rook: 'R', queen: 'Q', king: 'K' };

// through Vite, since the library file uses import.meta.glob
const vite = await createServer({
  root,
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, ws: false },
  optimizeDeps: { noDiscovery: true },
});
const { PREMADE_REPERTOIRES } = await vite.ssrLoadModule('/src/data/premadeRepertoires.ts');
await vite.close();

const board = await sharp(`${root}/public/images/board/blue2.jpg`).resize(SIZE, SIZE).png().toBuffer();
// chessground's last-move tint, as in style.css
const tint = await sharp({
  create: { width: SQUARE, height: SQUARE, channels: 4, background: { r: 155, g: 199, b: 0, alpha: 0.41 } },
})
  .png()
  .toBuffer();
const pieces = {};
for (const color of ['white', 'black'])
  for (const [role, letter] of Object.entries(LETTER))
    pieces[color + role] = await sharp(`${root}/public/images/pieces/merida/${color[0]}${letter}.svg`, {
      density: 144,
    })
      .resize(SQUARE, SQUARE)
      .png()
      .toBuffer();

for (const { id, preview, trainAs } of PREMADE_REPERTOIRES) {
  const pos = Chess.default();
  let last;
  for (const san of preview.split(/\s+/).filter(Boolean)) {
    last = parseSan(pos, san);
    if (!last) throw new Error(`${id}: can't play "${san}"`);
    pos.play(last);
  }
  const at = (sq) => {
    const [file, rank] = [sq & 7, sq >> 3];
    return trainAs === 'white'
      ? { left: file * SQUARE, top: (7 - rank) * SQUARE }
      : { left: (7 - file) * SQUARE, top: rank * SQUARE };
  };
  const layers = last ? [last.from, last.to].map((sq) => ({ input: tint, ...at(sq) })) : [];
  for (const [sq, piece] of pos.board) layers.push({ input: pieces[piece.color + piece.role], ...at(sq) });
  await sharp(board).composite(layers).webp({ quality: 82 }).toFile(`${root}/src/data/library/${id}.webp`);
}
console.log(`${PREMADE_REPERTOIRES.length} images written`);
