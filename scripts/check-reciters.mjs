import { readFile } from 'node:fs/promises';
import { chooseReciters } from '../src/data/reciters.js';
import { RECITER_PRIORITY } from '../src/data/reciterPriority.js';

const source = new URL('../src/data/mp3quran-reciter-cache.json', import.meta.url);
const data = JSON.parse(await readFile(source, 'utf8'));
const result = chooseReciters(data);

console.log(`Matched priority reciters with all 114 Hafs surahs: ${result.matchedPriority.length}/${RECITER_PRIORITY.length}`);
console.log(`Priority names not found as full-Hafs reciters: ${result.missingPriority.join('، ') || 'none'}`);
console.log(`Final reciter count: ${result.reciters.length}`);
console.log('First 40 reciters:');
result.reciters.slice(0, 40).forEach((reciter, index) => console.log(`${String(index + 1).padStart(2, '0')}. ${reciter.name}`));
console.log(`Check هزاع البلوشي: ${result.reciters.some((reciter) => reciter.name.includes('هزاع') && reciter.name.includes('البلوشي')) ? 'included' : 'not eligible (no complete Hafs mushaf)'}`);
console.log(`Check ياسر سالم: ${result.reciters.some((reciter) => reciter.name.includes('ياسر سالم')) ? 'included' : 'not found in MP3Quran full-Hafs data'}`);
