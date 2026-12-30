import { analyse, fallback, CERTS } from './rules.js';
import { getAiFeedback } from './ai.js';

export async function buildReport(fileName, resume, jd) {
  const r = analyse(resume, jd);
  if (!r) return 'I found no skills I recognise in that job description. Send /newjd and paste the full text.';
  let feedback, source = 'AI';
  try {
    feedback = await getAiFeedback(resume, jd, r.missing);
  } catch (e) {
    console.error('AI unavailable:', e.message);
    feedback = fallback(r);
    source = 'rule-based (AI unavailable)';
  }
  const bullets = (a) => a.map((x, i) => `${i + 1}. ${x}`).join('\n');
  return `📄 ${fileName}
ATS score (estimate): ${r.score}/100
Matched: ${r.matched.join(', ') || 'none'}
Missing: ${r.missing.join(', ') || 'none'}

Analysis (${source}):
${feedback.analysis}

Suggestions:
${bullets(feedback.suggestions)}

Certifications:
${bullets(feedback.certifications.map((c) => `${CERTS[c.id].name}: ${c.reason}\n${CERTS[c.id].url}`))}

Likely interview questions:
${bullets(feedback.questions)}`;
}
