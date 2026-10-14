// Starter repertoires offered in the Add to Repertoire dialog. Each is a
// single chapter of mainstream theory, short enough to learn in a few
// sessions, imported through the same chapterFromPgn path as a pasted PGN.
// Add one by appending an entry — the dialog lists whatever is here.

export type PremadeRepertoire = {
  id: string;
  name: string;
  trainAs: 'white' | 'black';
  description: string;
  pgn: string;
};

export const PREMADE_REPERTOIRES: PremadeRepertoire[] = [
  {
    id: 'italian-white',
    name: 'Italian Game',
    trainAs: 'white',
    description: 'Quiet Giuoco Piano setup with c3 and d3 against 1…e5.',
    pgn: `1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5
(3... Nf6 4. d3 Be7 5. O-O O-O 6. Re1 d6 7. c3)
4. c3 Nf6
(4... d6 5. d4 exd4 6. cxd4 Bb6 7. Nc3)
5. d3 d6
(5... a6 6. O-O d6 7. a4)
6. O-O O-O
(6... a6 7. a4 O-O 8. Re1)
7. Re1 a6 8. a4 Ba7 9. h3 *`,
  },
  {
    id: 'london-white',
    name: 'London System',
    trainAs: 'white',
    description: 'One setup with d4, Bf4 and e3 against almost anything.',
    pgn: `1. d4 d5
(1... Nf6 2. Bf4 g6 3. e3 Bg7 4. Nf3 O-O 5. Be2 d6 6. h3)
2. Bf4 Nf6 3. e3 c5
(3... e6 4. Nf3 Bd6 5. Bg3 O-O 6. Bd3 c5 7. c3 Nc6 8. Nbd2)
4. c3 Nc6 5. Nd2 e6 6. Ngf3 Bd6 7. Bg3 O-O 8. Bd3 b6 9. Ne5 *`,
  },
  {
    id: 'caro-kann-black',
    name: 'Caro-Kann Defence',
    trainAs: 'black',
    description: 'Solid answer to 1.e4 covering the Classical, Advance and Exchange.',
    pgn: `1. e4 c6 2. d4
(2. Nc3 d5 3. Nf3 Bg4 4. h3 Bxf3 5. Qxf3 e6)
2... d5 3. Nc3
(3. e5 Bf5 4. Nf3 e6 5. Be2 c5 6. Be3 Nd7)
(3. exd5 cxd5 4. Bd3 Nc6 5. c3 Nf6 6. Bf4 Bg4)
(3. Nd2 dxe4 4. Nxe4 Bf5)
3... dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. h4 h6 7. Nf3 Nd7 8. h5 Bh7 9. Bd3 Bxd3 10. Qxd3 e6 *`,
  },
  {
    id: 'qgd-black',
    name: "Queen's Gambit Declined",
    trainAs: 'black',
    description: 'Classical …e6 and …Nf6 against 1.d4, including the London.',
    pgn: `1. d4 d5 2. c4
(2. Nf3 Nf6 3. Bf4 c5 4. e3 Nc6)
(2. Bf4 Nf6 3. e3 c5 4. c3 Nc6)
2... e6 3. Nc3
(3. Nf3 Nf6 4. g3 Be7 5. Bg2 O-O 6. O-O dxc4)
3... Nf6 4. Bg5
(4. cxd5 exd5 5. Bg5 c6 6. e3 Be7 7. Bd3 Nbd7 8. Qc2)
(4. Nf3 Be7 5. Bf4 O-O 6. e3 c5)
4... Be7 5. e3 O-O 6. Nf3 h6 7. Bh4 b6 *`,
  },
];
