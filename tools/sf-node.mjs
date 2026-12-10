// Stockfish in Node, for the tests and tools: the same WASM build the app ships (src/stockfish/), loaded as the
// CommonJS module it is (the package's "type": "module" would otherwise make Node read it as ESM).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { Engine } from '../src/engine.js';

const file = new URL('../src/stockfish/stockfish-19-lite-single.js', import.meta.url).pathname;
const load = new Function('module', 'exports', 'require', '__filename', '__dirname', readFileSync(file, 'utf8'));

// A new Stockfish and the Engine that drives it (an Engine class from another build of engine.js, if given).
export function nodeEngine(EngineClass = Engine) {
  const module = { exports: {} };
  load(module, module.exports, createRequire(file), file, file.replace(/\/[^/]+$/, ''));
  const sf = module.exports();
  const engine = new EngineClass((line) => sf.processCommand(line));
  sf.listener = (line) => engine.line(line);
  return engine;
}
