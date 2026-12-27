import { byId } from '../../public/shared/catalog.js';
import * as boards from './boards.js';
import * as cards from './cards.js';
import * as quiz from './quiz.js';
import * as social from './social.js';
import * as strategy from './strategy.js';
import * as classics from './classics.js';
import * as table from './table.js';

export const DEFS = {};
for (const [id, def] of Object.entries({ ...boards, ...cards, ...quiz, ...social, ...strategy, ...classics, ...table })) if (byId[id]) DEFS[id] = Object.assign(def, byId[id]);
