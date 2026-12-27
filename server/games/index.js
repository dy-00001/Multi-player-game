import { byId } from '../../public/shared/catalog.js';
import * as boards from './boards.js';
import * as cards from './cards.js';
import * as quiz from './quiz.js';
import * as social from './social.js';

export const DEFS = {};
for (const [id, def] of Object.entries({ ...boards, ...cards, ...quiz, ...social })) DEFS[id] = Object.assign(def, byId[id]);
