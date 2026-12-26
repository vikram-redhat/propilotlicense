// "Can arts or commerce students become pilots?" guide: the inner HTML of <main class="article-wrap">
// from the editorial source (arts-commerce-to-pilot.html), verbatim except for:
// - the byline's "Updated" date, filled from the registry's updatedAt ({{UPDATED}});
// - real hrefs on the Niyam link and the Related links (plus the Computer Number guide, 26 Dec 2026). The source listed "starting from
//   scratch" and "CPL roadmap" separately; they are one guide on the site (cpl-roadmap-india),
//   so it is listed once;
// - the CTA: signup, then /subjects ({{CTA_HREF}}), tracked as data-cta="arts-guide".
// The rule references and table values are written from the Bharatiya Vayuyan Niyam, 2026:
// don't edit them here.
export const ARTICLE_HTML = String.raw`
  <div class="eyebrow">Become a Pilot · Eligibility</div>
  <h1>Can Arts or Commerce Students Become Pilots in India?</h1>

  <p class="standfirst">Yes. But for a Commercial Pilot Licence you still need Class 12 Physics and Mathematics, and India's new aviation rules, in force from 1 January 2027, keep that requirement. This guide is written from the notified rules. It covers what the law requires for each licence, where the 2025 proposal to drop Physics and Maths stands, and how arts and commerce students meet the requirement through NIOS.</p>

  <div class="byline">
    <strong>ProPilotLicence Editorial</strong>
    <span class="byline-dot">·</span>
    <span>Reviewed by the ProPilotLicence Captain Panel</span>
    <span class="byline-dot">·</span>
    <span>Updated {{UPDATED}}</span>
  </div>

  <div class="callout blue">
    <strong>The short answer:</strong> an arts or commerce student can become a commercial pilot in India. You need to pass Physics and Mathematics at Class 12 level, usually as extra subjects through the National Institute of Open Schooling (NIOS). You don't need to repeat Class 12, and you don't need Chemistry.
  </div>

  <h2 class="first">What the law requires, licence by licence</h2>

  <p>From 1 January 2027, pilot licences in India are governed by the <a href="/guides/dgca-exam-guides/bharatiya-vayuyan-niyam-2026">Bharatiya Vayuyan Niyam, 2026</a>, which replaces the Aircraft Rules, 1937. Rule 77 says no licence is granted without the educational qualification in the First Schedule. Section A of that Schedule sets two levels:</p>

  <table class="data-table">
    <thead><tr><th>Licence</th><th>Education</th><th>Minimum age</th></tr></thead>
    <tbody>
      <tr><td>Student Pilot's Licence</td><td>Class 10</td><td class="mono">16</td></tr>
      <tr><td>Private Pilot's Licence (Aeroplanes)</td><td>Class 10</td><td class="mono">17</td></tr>
      <tr><td>Commercial Pilot's Licence (Aeroplanes)</td><td>Class 12 with Physics and Mathematics</td><td class="mono">18</td></tr>
      <tr><td>Airline Transport Pilot's Licence</td><td>Class 12 with Physics and Mathematics</td><td class="mono">21</td></tr>
      <tr><td>FRTOL (Restricted)</td><td>Class 10</td><td class="mono">16</td></tr>
      <tr><td>FRTOL</td><td>Class 12 with Physics and Mathematics</td><td class="mono">18</td></tr>
    </tbody>
  </table>
  <p><em>Sources: rule 77 and First Schedule, Section A, paragraph 1 (education); Sections B, C, J, L, V and W (age and education for the SPL, PPL, CPL, ATPL, FRTOL (Restricted) and FRTOL).</em></p>

  <p>Three things follow from the wording:</p>
  <ul>
    <li><strong>Physics and Mathematics, not PCM.</strong> Chemistry isn't required for any pilot licence. (The Aircraft Maintenance Engineer's licence is different: it needs Physics, Chemistry and Mathematics.)</li>
    <li><strong>"Or its equivalent examination from a recognised Board".</strong> The rule doesn't ask what stream you were in. It asks whether you've passed Physics and Maths at Class 12 level from a recognised board. That's why the NIOS route works.</li>
    <li><strong>Class 10 is enough to start flying.</strong> The Student Pilot's and Private Pilot's Licences need only Class 10. The CPL is where Physics and Maths come in.</li>
  </ul>

  <h2>"I read that arts and commerce students can now become pilots"</h2>

  <p>You probably did. In April and May 2025, news reports said DGCA had recommended dropping the Physics and Maths requirement for the CPL and sent the proposal to the Ministry of Civil Aviation. Many articles since have described it as if it had already happened.</p>

  <p>It hasn't. The rules that were actually notified, the Bharatiya Vayuyan Niyam, 2026 (G.S.R. 957(E), 26 October 2026), keep Class 12 with Physics and Mathematics for the CPL and ATPL. They come into force on 1 January 2027.</p>

  <table class="data-table">
    <tbody>
      <tr><td class="mono">Apr–May 2025</td><td>DGCA recommends dropping the Physics and Maths requirement; the proposal goes to the Ministry of Civil Aviation</td></tr>
      <tr><td class="mono">26 Oct 2026</td><td>Bharatiya Vayuyan Niyam, 2026 notified, with Physics and Maths still required for the CPL</td></tr>
      <tr><td class="mono">1 Jan 2027</td><td>The new rules come into force</td></tr>
    </tbody>
  </table>

  <div class="callout amber">
    <strong>Plan on the rule as it stands.</strong> Any change would now need an amendment to the First Schedule of the Niyam, published in the Gazette of India. Until that happens, a headline isn't a rule change. We check DGCA and Gazette notifications and will update this page the day anything changes.
  </div>

  <h2>The NIOS route, step by step</h2>

  <p>NIOS, the National Institute of Open Schooling, is a national board under the Government of India's Ministry of Education. For years it has been the standard way for arts and commerce students to meet DGCA's Physics and Maths requirement.</p>

  <ol>
    <li><strong>Enrol with NIOS for Physics and Mathematics at senior secondary (Class 12) level</strong>, as additional subjects. You keep your existing Class 12 result; you're adding two subjects to it, not repeating the year.</li>
    <li><strong>Prepare for both.</strong> Physics includes a practical. The maths and physics you'll later use in the DGCA papers (navigation calculations, meteorology, principles of flight) sit comfortably within this level.</li>
    <li><strong>Pass both subjects</strong> in a NIOS public examination. Check exam dates and registration deadlines on nios.ac.in, as they decide how soon you can start CPL training.</li>
    <li><strong>Keep both documents:</strong> your original Class 12 marksheet and the NIOS marksheet for Physics and Maths. Together they show you've passed Class 12 with Physics and Mathematics.</li>
    <li><strong>Confirm with your flying school before you pay fees.</strong> Schools ask for your educational documents at admission, and some set their own minimum marks.</li>
  </ol>

  <p>A state open school board can also count, as long as it's a recognised board, but NIOS is the route most students and flying schools know.</p>

  <h2>What you can do while you finish Physics and Maths</h2>
  <ul>
    <li><strong>Get your DGCA Class 2 medical.</strong> It's the first step to know if you are medically fit to fly as a pilot, and there's no point spending on anything else until you know.</li>
    <li><strong>Start the CPL theory subjects.</strong> Air Regulations, Meteorology and Air Navigation are the core CPL papers. Ground study doesn't depend on your Class 12 subjects, and an early start shortens the whole journey.</li>
    <li><strong>Learn the basics of the new rules.</strong> The Air Regulations paper is moving onto the Bharatiya Vayuyan Adhiniyam and Niyam, so you'll be studying the current law from the start.</li>
  </ul>

  <h2>Does a science background matter once you're training?</h2>
  <p>Less than people think. The DGCA papers use specific, repeated calculations: wind triangles, time and fuel, pressure and temperature, and basic electrics. Students from any stream learn them through practice. What matters is working through enough questions, chapter by chapter, until the methods are automatic and easy to follow. This idea has also been kept in mind while designing our website, <a href="/">propilotlicence.com</a>.</p>

  <h2>Frequently asked questions</h2>

  <p class="faq-q">Can a commerce student become a pilot in India?</p>
  <p>Yes. For a Commercial Pilot Licence you need Class 12 with Physics and Mathematics, which commerce students usually get by passing both subjects through NIOS. The Bharatiya Vayuyan Niyam, 2026 keeps this requirement from 1 January 2027.</p>

  <p class="faq-q">Can an arts student become a pilot in India?</p>
  <p>Yes. Like commerce students, arts students need Class 12 Physics and Mathematics for a CPL, usually by passing both through NIOS. The rest of the route (DGCA medical, ground subjects and flying training) is the same for every stream.</p>

  <p class="faq-q">Has DGCA removed Physics and Maths for pilots?</p>
  <p>No. DGCA recommended dropping it in 2025, but the notified Bharatiya Vayuyan Niyam, 2026 still requires Class 12 with Physics and Mathematics for the CPL and ATPL (First Schedule, Section A). A change would need an amendment published in the Gazette of India.</p>

  <p class="faq-q">Is NIOS accepted by DGCA?</p>
  <p>Yes. The rules ask for Class 12 with Physics and Mathematics "or its equivalent examination from a recognised Board", and NIOS is a recognised national board. Passing Physics and Maths through NIOS is the usual route for arts and commerce students.</p>

  <p class="faq-q">Do I need Chemistry to become a pilot?</p>
  <p>No. Pilot licences need Physics and Mathematics only. Chemistry is required for the Aircraft Maintenance Engineer's licence, not for pilots.</p>

  <p class="faq-q">Can I start flying before I've passed Physics and Maths?</p>
  <p>The Student Pilot's Licence and Private Pilot's Licence need only Class 10. The Commercial Pilot Licence needs Class 12 with Physics and Mathematics, and flying schools usually check this at admission to CPL training, so finish it first.</p>

  <p class="faq-q">What is the minimum age for a CPL?</p>
  <p>18 years on the date of application (First Schedule, Section J).</p>

  <h2>Related</h2>
  <ul class="related">
    <li><a href="/guides/dgca-exam-guides/bharatiya-vayuyan-niyam-2026">Bharatiya Vayuyan Niyam 2026: what pilots and DGCA students need to know</a></li>
    <li><a href="/guides/become-a-pilot/cpl-roadmap-india">How to become a pilot in India, starting from scratch</a></li>
    <li><a href="/guides/dgca-exam-guides/dgca-exam-dates">DGCA exam dates: next sessions, portal windows and centres</a></li>
    <li><a href="/guides/dgca-exam-guides/dgca-computer-number">DGCA Computer Number: how to apply on Pariksha</a></li>
  </ul>

  <div class="cta-block">
    <h3>Start on the DGCA papers now</h3>
    <p>Practice questions for every DGCA CPL paper, organised by textbook chapter, with explanations. Free to start, whatever your stream.</p>
    <a class="cta-btn" href="{{CTA_HREF}}" data-cta="arts-guide">Start practising →</a>
  </div>

  <div class="disclaimer">
    <strong>Note:</strong> This guide summarises the educational requirements in the Bharatiya Vayuyan Niyam, 2026 (G.S.R. 957(E), 26 October 2026), in force from 1 January 2027. It is not legal advice. Check current requirements with DGCA and your flying school before you enrol. ProPilotLicence.com is not affiliated with DGCA, NIOS or the Ministry of Civil Aviation.
  </div>

`
