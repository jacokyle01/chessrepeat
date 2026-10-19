// TODO "core" folder or something for main spaced repetition logic and types
import { Color, Position } from 'chessops';
import { ChildNode, PgnNodeData } from 'chessops/pgn';
import { Card } from 'ts-fsrs';

export type TrainingOutcome = 'success' | 'alternate' | 'failure';
// One training mode: study walks the chapter for the next move that's either
// never been seen or due for review. Which of the two it is only changes how
// the move is presented (see isNewMove), not how it's picked.
export type TrainingMethod = 'study' | 'edit' | null;
export interface TrainableContext {
  startingPath: string;
  targetMove: ChildNode<TrainingData>;
}

/*
  Control how we search the node tree 
  for the next trainable move 
*/
export interface NodeSearch {
  algorithm: 'bfs' | 'dfs';
  limit: number;
  /** Study every never-seen move before any due review, rather than taking
      whichever comes first in search order. */
  unseenFirst: boolean;
}

export const DEFAULT_NODE_SEARCH: NodeSearch = {
  algorithm: 'dfs',
  limit: 30,
  unseenFirst: false,
};

//TODO trainAsColor, depth, only first child
export interface TrainingContext {
  trainable: boolean;
  ply: number;
  pos: Position;
  clone(): TrainingContext;
}

// export interface Chapter<T> extends Game<T> {
//   meta: {
//     trainAs: Color;
//     //TODO should be determined dynamically ? or at least at import time
//     enabledCount: number;
//     bucketEntries: number[];
//     //all unseen nodes can be derived from:
//     //enabledCount - sum(bucketEntries)
//   };
// }

export type TrainableNodeList = ChildNode<TrainingData>[];

export interface DequeEntry {
  path: TrainableNodeList;
  layer: number;
}

export interface Context {
  clone(): Context;
}

export interface PathContext {
  path: string;
  clone(): PathContext;
}

export interface CountDueContext {
  count: number;
  clone(): CountDueContext;
}
/*
export interface PgnNodeData {
    san: string;
    startingComments?: string[];
    comments?: string[];
    nags?: number[];
}
*/

//TODO is id the same id we are looking for?
// there is scalachessid too...

// training is keyed by user subject (sub) so each collaborator has
// independent spaced-repetition state on the same move.
export interface TrainingData {
  id: string;
  fen: string;
  ply: number;
  san: string;
  comment: string;
  enabled: boolean;
  training: Record<string, Card>; // keyed by user sub; empty object if unseen by anyone
}

export interface RootData {}

export type TrainableNode = ChildNode<TrainingData>;
// dummy node with id = ''
export type TrainingRoot<T> = {
  id: string;
  children: ChildNode<T>[];
};

export interface Chapter {
  name: string;
  uuid: string; //TODO should be simple id like abEdfgA   
  trainAs: Color;
  root: TrainableNode;
  enabledCount: number;
  unseenCount: number;
  lastDueCount: number;
}

/*
  Additional chapter data for selected chapter, 
  computed upon selecting chapter. 
*/
//TODO different data structure for a chapter thats currently selected?

/*
TODO: namespaced types? 
TODO: move to /tree?
*/

// export interface Game<T> {
//     headers: Map<string, string>;
//     comments?: string[];
//     moves: Node<T>;
// }
