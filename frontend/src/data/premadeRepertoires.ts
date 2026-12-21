// The library offered in the Add to Repertoire dialog. Each entry is one
// chapter, imported through the same chapterFromPgn path as a pasted PGN.
//
// The PGNs live in ./library/<id>.pgn and are fetched only when a chapter is
// added, so the ~1 MB of annotated lines stays out of the main bundle. To add
// one, drop its PGN in ./library and append an entry here with the same id.

export type Author = { title?: string; name: string };

export type PremadeRepertoire = {
  id: string;
  name: string;
  trainAs: 'white' | 'black';
  description: string;
  /** Where the opening starts, as SAN moves from the initial position — the
      position its library card shows. */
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

/** The PGN text of a library chapter, loaded on demand. */
export const loadPremadePgn = async (id: string): Promise<string> => {
  const load = pgnFiles[`./library/${id}.pgn`];
  if (!load) throw new Error(`No PGN for library chapter "${id}"`);
  return load();
};

export const PREMADE_REPERTOIRES: PremadeRepertoire[] = [
  // ---------- White ----------
  {
    id: 'e4-e5-semi-open-white',
    name: '1.e4: 1…e5 and Semi-open Defenses',
    trainAs: 'white',
    preview: 'e4 e5 Nf3 Nc6 Bc4',
    moves: 273,
    description: 'The Italian against 1…e5, plus the Pirc, Scandinavian, 1…Nc6 and 1…b6.',
  },
  {
    id: 'scotch-white',
    name: 'Scotch Game',
    trainAs: 'white',
    preview: 'e4 e5 Nf3 Nc6 d4',
    moves: 88,
    authors: [{ title: 'WIM', name: 'Fiona Steil-Antoni' }, { title: 'IM', name: 'Alex Astaneh' }],
    description: 'Short & Sweet: 1.e4 e5 2.Nf3 Nc6 3.d4, opening the centre straight away.',
  },
  {
    id: 'anti-caro-kann-white',
    name: 'Alien Gambit',
    trainAs: 'white',
    preview: 'e4 c6 d4 d5 Nd2 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7',
    moves: 100,
    authors: [{ title: 'CM', name: 'Volen Dyulgerov' }],
    description: 'Short & Sweet: Ng5 and Nxf7!? against the Caro-Kann’s …Nf6, plus 4…Bf5, 4…Nd7 and the Gurgenidze.',
  },
  {
    id: 'london-hambleton-white',
    name: "Hambleton's London System",
    trainAs: 'white',
    preview: 'd4 d5 Bf4 Nf6 e3',
    moves: 195,
    authors: [{ name: 'Aman Hambleton' }],
    description: "Short & Sweet: Aman Hambleton's d4, Bf4 and e3 setup against almost anything.",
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
    id: 'nf3-english-white',
    name: '1.Nf3: English setups',
    trainAs: 'white',
    preview: 'Nf3 Nf6 c4 c5',
    moves: 243,
    description: '1.Nf3 and 2.c4: the Symmetrical English, …d5 lines (including …d4) and the Dutch.',
  },
  {
    id: 'b3-adhiban-white',
    name: "Adhiban's 1.b3",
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
    authors: [{ title: 'GM', name: 'Raven Sturt' }, { title: 'GM', name: 'Simon Williams' }],
    description: 'Short & Sweet: 1.f4, a Dutch-style kingside grip with an extra tempo.',
  },

  // ---------- Black ----------
  {
    id: 'najdorf-black',
    name: "Giri's Najdorf Sicilian",
    trainAs: 'black',
    preview: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6',
    moves: 292,
    authors: [{ title: 'GM', name: 'Anish Giri' }],
    description: '1.e4 c5 2.Nf3 d6 with …a6, plus the Grand Prix and other anti-Sicilians.',
  },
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
    name: "Giri's French Defense",
    trainAs: 'black',
    preview: 'e4 e6 d4 d5 Nc3 Bb4',
    moves: 262,
    authors: [{ title: 'GM', name: 'Anish Giri' }],
    description: 'The Winawer against 3.Nc3, plus answers to White’s sidelines after 1…e6.',
  },
  {
    id: 'e5-sidelines-black',
    name: '1…e5: White’s sidelines',
    trainAs: 'black',
    preview: 'e4 e5',
    moves: 143,
    description: 'Meeting the Centre Game, the King’s Gambit and other early deviations.',
  },
  {
    id: 'grunfeld-giri-black',
    name: "Giri's Grünfeld",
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
    name: "Gledura's Queen's Gambit Accepted",
    trainAs: 'black',
    preview: 'd4 d5 c4 dxc4',
    moves: 177,
    authors: [{ title: 'GM', name: 'Benjamin Gledura' }],
    description: "Short & Sweet: …dxc4 against 2.c4, plus 2.e4, 2.Bg5, the London and other d-pawn systems.",
  },
];
