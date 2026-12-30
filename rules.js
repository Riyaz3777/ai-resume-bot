// Rule-based engine: the ATS score never depends on the AI.
const SKILLS = {
  Java: ['java', 'core java'], Python: ['python'], 'C++': ['c++'],
  JavaScript: ['javascript'], TypeScript: ['typescript'],
  HTML: ['html', 'html5'], CSS: ['css', 'css3'], React: ['react', 'react.js', 'reactjs'],
  'Node.js': ['node.js', 'nodejs'], Express: ['express', 'express.js'],
  'Spring Boot': ['spring boot', 'springboot'], Hibernate: ['hibernate', 'jpa'],
  SQL: ['sql', 'mysql', 'postgresql'], MongoDB: ['mongodb'],
  'REST API': ['rest api', 'rest apis', 'restful'], Git: ['git', 'github'],
  Docker: ['docker'], AWS: ['aws'], Testing: ['unit testing', 'jest', 'junit'],
  'Data Structures': ['data structures', 'dsa'], OOP: ['oop', 'oops', 'object oriented', 'object-oriented'],
  'Machine Learning': ['machine learning'], 'Generative AI': ['generative ai', 'genai', 'llm'],
};

// Only links checked by hand live here, so the AI can never invent a URL.
const oracle = 'https://academy.oracle.com/oa-web-advancedcs-certification.html';
export const CERTS = {
  Java: { name: 'Oracle Java SE certification', url: oracle },
  SQL: { name: 'Oracle Database SQL Certified Associate', url: oracle },
  AWS: { name: 'AWS Certified Cloud Practitioner', url: 'https://aws.amazon.com/certification/certified-cloud-practitioner/' },
  Git: { name: 'GitHub Foundations', url: 'https://learn.github.com/certification/GHF' },
  MongoDB: { name: 'MongoDB Associate Developer', url: 'https://learn.mongodb.com/pages/mongodb-associate-developer-exam' },
  JavaScript: { name: 'freeCodeCamp JavaScript Certification', url: 'https://freecodecamp.org/news/freecodecamps-new-javascript-certification-is-now-live' },
  Python: { name: 'PCEP Entry-Level Python Programmer', url: 'https://pythoninstitute.org/pcep' },
};

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (text, word) => new RegExp(`(?<![a-z0-9+#])${esc(word)}(?![a-z0-9+#])`, 'i').test(text);
export const findSkills = (text) =>
  Object.keys(SKILLS).filter((k) => SKILLS[k].some((a) => has(text, a)));

export function analyse(resume, jd) {
  const wanted = findSkills(jd);
  if (!wanted.length) return null;
  const own = findSkills(resume);
  const matched = wanted.filter((s) => own.includes(s));
  const missing = wanted.filter((s) => !own.includes(s));
  const missingSections = ['Skills', 'Projects', 'Education'].filter((s) => !has(resume, s) && !has(resume, s.slice(0, -1)));
  const hasNumbers = /\d+\s*(%|\+|users|students|records|ms\b)/i.test(resume);
  const score = Math.round(
    (matched.length / wanted.length) * 70 + ((3 - missingSections.length) / 3) * 20 + (hasNumbers ? 10 : 0),
  );
  return { score, matched, missing, missingSections, hasNumbers };
}

export function fallback(r) {
  const suggestions = [
    r.missing.length && `If you have really used ${r.missing.join(', ')}, show where in a project.`,
    r.missingSections.length && `Add clear headings for: ${r.missingSections.join(', ')}.`,
    !r.hasNumbers && 'Add real numbers to project bullets (modules, APIs, users).',
    'Put the projects most relevant to this job first.',
    'Start each bullet with an action verb such as Built or Designed.',
    'Keep the resume to one page with a plain layout.',
  ].filter(Boolean).slice(0, 3);
  const certifications = [...new Set([...r.missing, ...r.matched, 'Git', 'Java'].filter((s) => CERTS[s]))].slice(0, 2)
    .map((id) => ({ id, reason: r.missing.includes(id) ? 'The job asks for this skill.' : 'Strengthens your profile.' }));
  const analysis = `The resume matches ${r.matched.length} of ${r.matched.length + r.missing.length} recognised skills in the job description.`;
  const questions = [...r.matched, ...r.missing].slice(0, 5)
    .map((s) => `How have you used or studied ${s}?`);
  return { analysis, suggestions, certifications, questions };
}
