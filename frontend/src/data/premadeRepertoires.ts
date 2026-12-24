// The library offered in the Add to Repertoire dialog. Each entry is one
// chapter, imported through the same chapterFromPgn path as a pasted PGN.
//
// The PGNs live in ./library/<id>.pgn and are fetched only when a chapter is
// added, so the ~2 MB of annotated lines stays out of the main bundle. To add
// one, drop its PGN in ./library, append an entry here with the same id, and
// run scripts/library-images.mjs to draw its card's board (./library/<id>.webp).

export type Author = { title?: string; name: string };

export type PremadeRepertoire = {
  id: string;
  name: string;
  trainAs: 'white' | 'black';
  description: string;
  /** Where the opening starts, as SAN moves from the initial position — the
      position its library card's image shows (redraw it on a change). */
  preview: string;
  /** Moves you'd train — the trainAs side's moves in the PGN, as the
      chapter's move count will read once added. Keep in step with the file. */
  moves: number;
  /** The course's authors as Chessable credits them, shown (and
      searchable) in the library. Title is the chess title — GM, IM, FM,
      WIM, CM… — left out when unknown. */
  authors?: Author[];
};

const pgnFiles = import.meta.glob<string>('./library/*.pgn', { query: '?raw', import: 'default' });

// URLs only; `no-inline` keeps small images as files rather than base64 in the bundle
const boardImages = import.meta.glob<string>('./library/*.webp', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});

/** The image of a library chapter's starting position. */
export const premadeBoardImage = (id: string): string | undefined => boardImages[`./library/${id}.webp`];

/** The PGN text of a library chapter, loaded on demand. */
export const loadPremadePgn = async (id: string): Promise<string> => {
  const load = pgnFiles[`./library/${id}.pgn`];
  if (!load) throw new Error(`No PGN for library chapter "${id}"`);
  return load();
};

export const PREMADE_REPERTOIRES: PremadeRepertoire[] = [
  // Listed in this order in the library, so these three come first.
  // ---------- Featured ----------
  {
    id: 'london-hambleton-white',
    name: 'London System',
    trainAs: 'white',
    preview: 'd4 d5 Bf4 Nf6 e3',
    moves: 195,
    authors: [{ title: 'GM', name: 'Aman Hambleton' }],
    description: "Short & Sweet: Aman Hambleton's d4, Bf4 and e3 setup against almost anything.",
  },
  {
    id: 'najdorf-black',
    name: 'Najdorf Sicilian',
    trainAs: 'black',
    preview: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6',
    moves: 292,
    authors: [{ title: 'GM', name: 'Anish Giri' }],
    description: '1.e4 c5 2.Nf3 d6 with …a6, plus the Grand Prix and other anti-Sicilians.',
  },
  {
    id: 'ruy-lopez-grandelius-white',
    name: 'Ruy Lopez',
    trainAs: 'white',
    preview: 'e4 e5 Nf3 Nc6 Bb5',
    moves: 226,
    authors: [{ title: 'GM', name: 'Nils Grandelius' }],
    description: 'The Grand Ruy Lopez: 3.Bb5 with an early d3, against 3…a6, the Berlin and the Jaenisch.',
  },

  // ---------- White ----------
  {
    id: 'scotch-white',
    name: 'Scotch Game',
    trainAs: 'white',
    preview: 'e4 e5 Nf3 Nc6 d4',
    moves: 88,
    authors: [
      { title: 'WIM', name: 'Fiona Steil-Antoni' },
      { title: 'IM', name: 'Alex Astaneh' },
    ],
    description: 'Short & Sweet: 1.e4 e5 2.Nf3 Nc6 3.d4, opening the centre straight away.',
  },
  {
    id: 'anti-caro-kann-white',
    name: 'Alien Gambit',
    trainAs: 'white',
    preview: 'e4 c6 d4 d5 Nd2 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7',
    moves: 100,
    authors: [{ title: 'CM', name: 'Volen Dyulgerov' }],
    description:
      'Short & Sweet: Ng5 and Nxf7!? against the Caro-Kann’s …Nf6, plus 4…Bf5, 4…Nd7 and the Gurgenidze.',
  },
  {
    id: 'jobava-london-white',
    name: 'Jobava London',
    trainAs: 'white',
    preview: 'd4 d5 Nc3 Nf6 Bf4',
    moves: 227,
    authors: [{ title: 'GM', name: 'Simon Williams' }],
    description: 'Short & Sweet: the London with Nc3 instead of c3, aiming for Nb5.',
  },
  {
    id: 'catalan-white',
    name: 'The Catalan',
    trainAs: 'white',
    preview: 'd4 Nf6 c4 e6 g3 d5 Bg2',
    moves: 299,
    authors: [{ title: 'GM', name: 'Srinath Narayanan' }],
    description: 'Short & Sweet: d4, c4 and g3, with the Bg2 bishop bearing down the long diagonal.',
  },
  {
    id: 'reti-white',
    name: 'Réti Opening',
    trainAs: 'white',
    preview: 'Nf3 d5 g3',
    moves: 278,
    authors: [{ title: 'GM', name: 'Ahmad Alkhatib' }],
    description: '1.Nf3 and g3, with answers to 1…d5, 1…Nf6, 1…c5, 1…f5 and more.',
  },
  {
    id: 'b3-adhiban-white',
    name: '1.b3',
    trainAs: 'white',
    preview: 'b3 e5 Bb2',
    moves: 241,
    authors: [{ title: 'GM', name: 'Adhiban Baskaran' }],
    description: "Short & Sweet: the Nimzo-Larsen with Bb2 and c4, Adhiban's offbeat weapon.",
  },
  {
    id: 'bird-white',
    name: "Bird's Opening",
    trainAs: 'white',
    preview: 'f4 d5 Nf3',
    moves: 134,
    authors: [
      { title: 'GM', name: 'Raven Sturt' },
      { title: 'GM', name: 'Simon Williams' },
    ],
    description: 'Short & Sweet: 1.f4, a Dutch-style kingside grip with an extra tempo.',
  },
  {
    id: 'e4-shankland-white',
    name: '1.e4',
    trainAs: 'white',
    preview: 'e4',
    moves: 421,
    authors: [{ title: 'GM', name: 'Sam Shankland' }],
    description:
      'Short & Sweet: open lines against the Sicilian, French, Caro-Kann, Scandinavian, Alekhine, Pirc, Modern and 1…Nc6.',
  },
  {
    id: 'vienna-white',
    name: 'Vienna Game',
    trainAs: 'white',
    preview: 'e4 e5 Nc3',
    moves: 379,
    authors: [{ title: 'IM', name: 'Levy Rozman' }],
    description: '1.e4 e5 2.Nc3 with an early f4, against 2…Nf6, 2…Nc6, 2…d6, 2…Bc5 and 2…Bb4.',
  },
  {
    id: 'english-white',
    name: 'English Opening',
    trainAs: 'white',
    preview: 'c4 e5 g3',
    moves: 241,
    authors: [
      { title: 'IM', name: 'Richard Palliser' },
      { title: 'GM', name: 'Simon Williams' },
    ],
    description:
      'Short & Sweet: the Botvinnik English, 1.c4 and g3, against 1…e5, 1…c5, 1…c6, 1…e6, 1…Nf6 and 1…g6.',
  },
  {
    id: 'trompowsky-white',
    name: 'Trompowsky',
    trainAs: 'white',
    preview: 'd4 Nf6 Bg5',
    moves: 242,
    authors: [{ title: 'FM', name: 'Kamil Plichta' }],
    description: 'Short & Sweet: 1.d4 Nf6 2.Bg5, against 2…Ne4, 2…c5, 2…e6, 2…d5 and 2…g6.',
  },
  {
    id: 'g3-white',
    name: '1.g3',
    trainAs: 'white',
    preview: 'g3 d5 c4',
    moves: 172,
    authors: [{ title: 'GM', name: 'Benjamin Gledura' }],
    description:
      'Short & Sweet: 1.g3 with c4 or Bg2 to follow, against 1…d5, 1…e5, 1…c5, 1…Nf6, 1…g6 and 1…f5.',
  },

  // ---------- Black ----------
  {
    id: 'classical-sicilian-black',
    name: 'Classical Sicilian',
    trainAs: 'black',
    preview: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6',
    moves: 247,
    authors: [{ title: 'GM', name: 'Sam Shankland' }],
    description: 'Short & Sweet: …d6 and …Nc6 against the Open Sicilian, plus the Alapin, Moscow and Morra.',
  },
  {
    id: 'caro-kann-black',
    name: 'Caro-Kann Defense',
    trainAs: 'black',
    preview: 'e4 c6 d4 d5',
    moves: 91,
    authors: [{ title: 'IM', name: 'Christof Sielecki' }],
    description: '1.e4 c6 against the Advance, the Exchange and Panov, and 2.Nc3.',
  },
  {
    id: 'french-black',
    name: 'French Defense',
    trainAs: 'black',
    preview: 'e4 e6 d4 d5 Nc3 Bb4',
    moves: 262,
    authors: [{ title: 'GM', name: 'Anish Giri' }],
    description: 'The Winawer against 3.Nc3, plus answers to White’s sidelines after 1…e6.',
  },
  {
    id: 'grunfeld-giri-black',
    name: 'Grünfeld',
    trainAs: 'black',
    preview: 'd4 Nf6 c4 g6 Nc3 d5',
    moves: 294,
    authors: [{ title: 'GM', name: 'Anish Giri' }],
    description: 'Short & Sweet: Anish Giri’s …g6 and …d5 against 1.d4 and 2.c4.',
  },
  {
    id: 'slav-black',
    name: 'Slav Defense',
    trainAs: 'black',
    preview: 'd4 d5 c4 c6',
    moves: 118,
    authors: [{ title: 'GM', name: "Erwin L'Ami" }],
    description: 'Short & Sweet: 1.d4 d5 2.c4 c6, a solid answer to the Queen’s Gambit.',
  },
  {
    id: 'qga-gledura-black',
    name: 'QGA',
    trainAs: 'black',
    preview: 'd4 d5 c4 dxc4',
    moves: 177,
    authors: [{ title: 'GM', name: 'Benjamin Gledura' }],
    description: 'Short & Sweet: …dxc4 against 2.c4, plus 2.e4, 2.Bg5, the London and other d-pawn systems.',
  },
  {
    id: 'e5-sethuraman-black',
    name: '1…e5',
    trainAs: 'black',
    preview: 'e4 e5 Nf3 Nc6',
    moves: 282,
    authors: [{ title: 'GM', name: 'Sethuraman S.P.' }],
    description: 'Short & Sweet: the Ruy Lopez, Italian, Scotch and White’s early sidelines.',
  },
  {
    id: 'taimanov-cuenca-black',
    name: 'Taimanov Sicilian',
    trainAs: 'black',
    preview: 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6',
    moves: 244,
    authors: [{ title: 'GM', name: 'Pepe Cuenca' }],
    description: 'Short & Sweet: …e6 and …Nc6 against the Open Sicilian, plus White’s third-move sidelines.',
  },
  {
    id: 'scandinavian-black',
    name: 'Scandinavian',
    trainAs: 'black',
    preview: 'e4 d5 exd5 Qxd5 Nc3 Qa5',
    moves: 138,
    authors: [{ title: 'IM', name: 'Robert Ris' }],
    description: 'Short & Sweet: 1.e4 d5 with 3…Qa5, plus White’s second-move sidelines.',
  },
  {
    id: 'modern-black',
    name: 'Modern Defense',
    trainAs: 'black',
    preview: 'e4 g6 d4 Bg7',
    moves: 277,
    authors: [{ title: 'FM', name: 'Vjekoslav Nemec' }],
    description: 'Short & Sweet: 1…g6 and …Bg7, usually with …d6 and …a6.',
  },
  {
    id: 'tarrasch-black',
    name: 'Tarrasch Defense',
    trainAs: 'black',
    preview: 'd4 d5 c4 e6 Nc3 c5',
    moves: 81,
    authors: [{ title: 'GM', name: 'Jorden van Foreest' }],
    description:
      'Short & Sweet: …e6 and …c5 against the Queen’s Gambit, plus the London and other d-pawn systems.',
  },
  {
    id: 'kan-black',
    name: 'Kan Sicilian',
    trainAs: 'black',
    preview: 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6',
    moves: 240,
    authors: [
      { title: 'GM', name: 'Arturs Neiksans' },
      { title: 'GM', name: 'Igor Kovalenko' },
    ],
    description:
      'Short & Sweet: …e6 and …a6 against the Open Sicilian, plus 2.Nc3 and White’s third-move sidelines.',
  },
  {
    id: 'nimzo-queens-indian-black',
    name: 'Queen’s Indian',
    trainAs: 'black',
    preview: 'd4 Nf6 c4 e6 Nc3 Bb4',
    moves: 281,
    authors: [{ title: 'GM', name: 'Benjamin Bok' }],
    description:
      'Short & Sweet: …Bb4 against 3.Nc3 and …b6 against 3.Nf3, plus 3.g3, the London and the Jobava.',
  },
  {
    id: 'ragozin-black',
    name: 'Ragozin Defense',
    trainAs: 'black',
    preview: 'd4 Nf6 c4 e6 Nf3 d5 Nc3 Bb4',
    moves: 130,
    authors: [{ title: 'GM', name: 'Mircea Parligras' }],
    description: 'Short & Sweet: …d5 and …Bb4 against 5.cxd5, 5.Qa4+, 5.Bg5, 5.e3 and 5.Qb3.',
  },
  {
    id: 'kings-indian-black',
    name: 'King’s Indian',
    trainAs: 'black',
    preview: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6',
    moves: 91,
    authors: [{ title: 'GM', name: 'Alex Colovic' }],
    description:
      'Short & Sweet: …g6, …Bg7 and …d6 against the Sämisch, Four Pawns, Fianchetto and White’s other setups.',
  },
  {
    id: 'budapest-black',
    name: 'Budapest Gambit',
    trainAs: 'black',
    preview: 'd4 Nf6 c4 e5',
    moves: 283,
    authors: [{ title: 'IM', name: 'Levy Rozman' }],
    description: '1.d4 Nf6 2.c4 e5, plus the London, the Trompowsky and 2.Nf3.',
  },
  {
    id: 'flank-openings-black',
    name: 'Flank Openings',
    trainAs: 'black',
    preview: 'c4 c5',
    moves: 94,
    authors: [{ title: 'GM', name: 'Surya Shekhar Ganguly' }],
    description: 'Short & Sweet: answers to 1.c4, 1.Nf3, 1.b3, 1.f4, 1.Nc3 and 1.g4.',
  },
];
