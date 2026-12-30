import assert from 'node:assert';
import { analyse, findSkills } from './rules.js';
import { redact } from './ai.js';
import { buildReport } from './report.js';

delete process.env.GEMINI_API_KEY; // tests the fallback, no network needed
const jd = 'Need Java, Spring Boot, MySQL, Git and AWS.';
const resume = 'Test Person\ntest@example.com 9999999999\nSkills: Java, MySQL, GitHub\nProjects\nEducation';

assert.deepStrictEqual(findSkills('JavaScript only'), ['JavaScript']);
assert.deepStrictEqual(analyse(resume, jd).missing, ['Spring Boot', 'AWS']);
assert.ok(!/Test Person|example\.com|9999999999/.test(redact(resume)));
const report = await buildReport('sample.pdf', resume, jd);
assert.match(report, /ATS score/);
assert.match(report, /AI unavailable/);
assert.match(report, /https:\/\/aws\.amazon\.com/);
assert.match(report, /interview questions/);
console.log(report, '\n\nAll tests passed');
