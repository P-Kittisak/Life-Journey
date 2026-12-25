import { content } from '@lj/content';
import { Engine } from '@lj/engine';

/** The rules, the same ones the web app runs for games on one device. */
export const engine = new Engine(content);
export { content };
