// DGCA Computer Number guide: the inner HTML of <main class="article-wrap"> from the editorial
// source (dgca-computer-number.html), verbatim. The source's own <style> was only for preview;
// the page uses the exam dates guide's styles. The CTA is tracked as data-cta="computer-number".
// Written from DGCA's Flight Crew User Manual (Issue IV, September 2026) and not reviewed by
// the Captain Panel: there's no reviewer credit in the byline, the registry or the schema.
export const ARTICLE_HTML = String.raw`
  <div class="eyebrow">DGCA Exam Guides · Exams</div>
  <h1>DGCA Computer Number: How to Apply, What to Upload, and What to Do If You're Rejected</h1>

  <p class="standfirst">You need a DGCA Computer Number before you can apply for any DGCA pilot exam. If your Class 10 and 12 records are in DigiLocker, you can get it as soon as you submit the form. If not, DGCA checks your documents and issues it within 12 working days.</p>

  <div class="byline">
    <strong>ProPilotLicence Editorial</strong>
    <span class="byline-dot">·</span>
    <span>Written from DGCA's Flight Crew User Manual, Issue IV, September 2026</span>
    <span class="byline-dot">·</span>
    <span>Last checked against DGCA: 26 December 2026</span>
  </div>

  <h2 class="first">DGCA Computer Number at a glance</h2>
  <table class="data-table">
    <tbody>
      <tr><td><strong>Where to apply</strong></td><td>The Pariksha portal, <a href="https://pariksha.dgca.gov.in">pariksha.dgca.gov.in</a>. Not eGCA.</td></tr>
      <tr><td><strong>Minimum age</strong></td><td>16. There's no upper limit.</td></tr>
      <tr><td><strong>Education, CPL and ATPL</strong></td><td>Class 12 or equivalent, with passes in Physics and Mathematics</td></tr>
      <tr><td><strong>Education, PPL and RTR (Restricted)</strong></td><td>Class 10</td></tr>
      <tr><td><strong>Time, through DigiLocker</strong></td><td>Immediate, once your details are verified and you submit</td></tr>
      <tr><td><strong>Time, manual application</strong></td><td>Within 12 working days, if everything is in order</td></tr>
      <tr><td><strong>Fee</strong></td><td>DGCA's manual lists fees for exams, but none for a Computer Number</td></tr>
      <tr><td><strong>Validity</strong></td><td>For life. You can only have one.</td></tr>
    </tbody>
  </table>

  <h2>What is a DGCA Computer Number?</h2>
  <p>It's your permanent candidate number for DGCA flight crew exams. The same number covers your PPL, CPL and ATPL papers, and once you have it, it's also your login for the Pariksha portal.</p>
  <p>It's easy to confuse Pariksha with eGCA. They're separate DGCA websites with separate logins:</p>
  <table class="data-table">
    <thead><tr><th>Pariksha</th><th>eGCA</th></tr></thead>
    <tbody>
      <tr><td>Computer Number, exam applications, admit cards and results</td><td>Licence applications and other DGCA services</td></tr>
    </tbody>
  </table>

  <h2>Which route should you use?</h2>
  <p>After you click <strong>NEW Candidate Registration</strong>, Pariksha asks if you want to register through DigiLocker. Your answer decides the route.</p>
  <table class="data-table">
    <thead><tr><th>Your situation</th><th>Route</th></tr></thead>
    <tbody>
      <tr><td>Indian national, with Class 10 and 12 records in DigiLocker</td><td><strong>DigiLocker.</strong> Click YES.</td></tr>
      <tr><td>Your board's records aren't in DigiLocker</td><td><strong>Manual.</strong> Click NO.</td></tr>
      <tr><td>Your Aadhaar details or photo don't match</td><td><strong>Fix the mismatch first</strong> if you can. Otherwise, manual.</td></tr>
      <tr><td>Foreign national, OCI or PIO</td><td><strong>Manual,</strong> with security clearance</td></tr>
      <tr><td>You were given a number before Pariksha launched in September 2018</td><td><strong>OLD Candidate Registration.</strong> Don't apply for a new number.</td></tr>
    </tbody>
  </table>
  <p>The DigiLocker route began in October 2025 for CBSE students only. It now covers every recognised board with records in DigiLocker, and your Class 10 and 12 can be from different boards.</p>

  <div class="callout blue">
    <strong>Did you pass Physics and Maths separately, for example through NIOS?</strong> DGCA doesn't say how the DigiLocker route handles Class 12 from one board and Physics and Maths from another. Check that both records are in your DigiLocker before you start. If the form doesn't show your Physics and Maths passes, use the manual route.
  </div>

  <h2>Before you start: photo, signature and name</h2>
  <p>Get these right first. Your photo, signature and Aadhaar number are one-time entries: DGCA won't change them after your number is issued, except in exceptional cases.</p>
  <table class="data-table">
    <thead><tr><th>Item</th><th>What DGCA accepts</th></tr></thead>
    <tbody>
      <tr><td><strong>Photo</strong></td><td>Colour, 45 mm high × 35 mm wide, plain white background, no border. Your face should fill about 70% of it. JPG, up to 70 KB. No selfies, sunglasses or side views.</td></tr>
      <tr><td><strong>Signature</strong></td><td>20 mm high × 45 mm wide, white background, no border. JPG, up to 20 KB. Not in capitals, and not faint, smudged or too small.</td></tr>
      <tr><td><strong>Documents</strong></td><td>PDF, up to 500 KB each. Put all pages of the same document in one file.</td></tr>
      <tr><td><strong>Name</strong></td><td>Exactly as on your Class 10 marksheet and certificate</td></tr>
      <tr><td><strong>Email and mobile</strong></td><td>Your own, not shared with another candidate. The mobile must be an Indian (+91) number.</td></tr>
    </tbody>
  </table>
  <p>If your name has changed since Class 10, DGCA accepts an amended marksheet and pass certificate, a Gazette notification, or a valid recent passport in your current name.</p>

  <h2>How to apply through DigiLocker</h2>
  <p>You'll need your Aadhaar number, the mobile linked to it, and your DigiLocker PIN.</p>
  <ol>
    <li>Go to <a href="https://pariksha.dgca.gov.in">pariksha.dgca.gov.in</a> and click <strong>Click Here To Proceed</strong>.</li>
    <li>Under <strong>Flight Crew</strong>, not AME, click <strong>NEW Candidate Registration</strong>. Read the instructions, tick the box and submit.</li>
    <li>Click <strong>YES</strong> when asked about registering through DigiLocker.</li>
    <li>Enter your Aadhaar number, mobile and email, then the OTP.</li>
    <li>Open the link DGCA emails you and set a password. <strong>The link expires after 24 hours</strong>, and then you have to register again.</li>
    <li>Click <strong>Get Document from DigiLocker</strong>. Enter your Aadhaar number, the OTP and your DigiLocker PIN.</li>
    <li>Wait to be sent back to Pariksha. DGCA's manual says <strong>not to click the Continue button</strong> on this screen.</li>
    <li>Check the details filled in for you, add your address and choose your category, such as CPL. You can't edit the education details.</li>
    <li>Upload your photo, signature and any document that DigiLocker didn't supply.</li>
    <li>Review everything and click <strong>Final Submit</strong>. Your Computer Number appears on screen and is emailed to you.</li>
  </ol>

  <div class="callout amber">
    <strong>"Face not matching with the DigiLocker image"?</strong> Your photo has to match your Aadhaar photo by at least 80%. Try a clearer photo that looks like your Aadhaar one. The portal lets you keep the same photo by typing OK in the document number box, but your number then won't be generated automatically.
  </div>

  <h2>How to apply manually</h2>
  <p>Click <strong>NO</strong> at the DigiLocker question. You can still fetch your marksheets from DigiLocker at the next step, and it's worth doing: a marksheet fetched that way doesn't need a Board Verification Certificate.</p>
  <ol>
    <li>Fill in your details, verify your mobile with the OTP, then open the emailed link within 24 hours to set a password.</li>
    <li>Log in through <strong>Candidate Login</strong> and complete the form.</li>
    <li>Upload your documents. Check each one on the preview page, because you can't add documents after you submit.</li>
    <li>Click <strong>Final Submit</strong>. You get a <strong>Temporary ID</strong> and a PDF of your application by email.</li>
    <li>If everything is in order, DGCA issues your Computer Number within 12 working days. You don't need to post a hard copy of the application or have your documents attested by a notary or gazetted officer.</li>
  </ol>

  <h3>Documents for a manual application</h3>
  <ul>
    <li>Photo and signature</li>
    <li>Class 10 marksheet and pass certificate</li>
    <li>Class 12 marksheet and pass certificate, with Physics and Mathematics (not needed for PPL or RTR)</li>
    <li>Board Verification Certificates for both, unless you're exempt</li>
    <li>Proof of date of birth: your Class 10 certificate or marksheet, or a municipal birth certificate. DGCA's FAQ says Aadhaar isn't accepted for this.</li>
    <li>Proof of permanent address, self-attested: Aadhaar, passport, voter ID or another government-issued proof</li>
    <li>An equivalence certificate, if you studied under an international or foreign board. DGCA's September 2026 manual asks for one from the University Grants Commission (UGC). Its older FAQ and rejection list still name the Association of Indian Universities (AIU), so ask the help desk if yours is from AIU.</li>
  </ul>

  <h2>Board Verification Certificate (BVC)</h2>
  <p>A BVC is a certificate from your board confirming that your marksheet is genuine. You don't need one if:</p>
  <ul>
    <li>Pariksha fetched the marksheet from DigiLocker, or</li>
    <li>you're a serving regular central government employee. You upload a certificate from your Head of Office instead.</li>
  </ul>
  <p>If you do need one, who it's addressed to matters:</p>
  <table class="data-table">
    <thead><tr><th>Addressed to</th><th>What to do</th></tr></thead>
    <tbody>
      <tr><td><strong>Your flying school (FTO)</strong></td><td>Upload a copy attested by the Chief Flying Instructor</td></tr>
      <tr><td><strong>DGCA's Central Examination Organisation, or "To Whom It May Concern"</strong></td><td>The original must be at DGCA's exam office on the day you submit your application</td></tr>
      <tr><td><strong>You</strong></td><td>Not accepted</td></tr>
    </tbody>
  </table>
  <p>If you studied under a foreign board, the board can email its verification to help.pariksha.dgca@gov.in or ceo.dgca@nic.in.</p>

  <h2>Why applications are rejected</h2>
  <p>DGCA publishes its reasons for rejection. The ones to check before you submit:</p>
  <ul>
    <li>Your name, your parents' names or your date of birth differ between documents, or from what you typed</li>
    <li>The photo or signature doesn't meet the specification</li>
    <li>A marksheet, certificate or BVC is missing, incomplete or hard to read</li>
    <li>Marks on the BVC don't match the marksheet</li>
    <li>The original BVC hasn't reached DGCA</li>
    <li>You haven't passed both Physics and Mathematics. A Class 12 pass with a fail or compartment in either isn't accepted.</li>
    <li>Your permanent address doesn't match your proof of address</li>
  </ul>

  <h2>What to do if you're rejected</h2>
  <table class="data-table">
    <thead><tr><th>Type</th><th>What it means</th><th>What to do</th></tr></thead>
    <tbody>
      <tr><td><strong>Partial rejection</strong></td><td>A document is missing, unclear or wrong</td><td>Log in, upload the corrected documents and submit again <strong>within 15 days</strong> of the email. Your Temporary ID stays the same.</td></tr>
      <tr><td><strong>Complete rejection</strong></td><td>Wrong information, or a mismatch in basic details such as your name or date of birth</td><td>Submit a fresh application with all your documents</td></tr>
      <tr><td><strong>Self-rejection</strong></td><td>You spotted your own mistake before DGCA processed the form</td><td>Use <strong>Candidate Self Reject</strong> on the Flight Crew panel, then apply again</td></tr>
    </tbody>
  </table>
  <p>An application can be partially rejected up to three times. If you miss the 15-day deadline, it's rejected completely.</p>
  <p><strong>If you think DGCA got it wrong,</strong> you can appeal to the Director, Central Examination Organisation: by email to ceo.dgca@nic.in, by post, or in person on Tuesdays and Thursdays between 3 pm and 5 pm. The address is East Block III, Level III, Rama Krishna Puram, New Delhi 110066.</p>

  <h2>After you get your number</h2>
  <ul>
    <li><strong>Log in with it.</strong> Your Computer Number replaces your email as your Pariksha login.</li>
    <li><strong>Check your category.</strong> If you registered for PPL with only Class 10, update your category to CPL before you apply for CPL papers. This can also be done through DigiLocker. A manual update takes up to 12 working days, so don't leave it until the exam window opens.</li>
    <li><strong>Watch the exam window.</strong> You can only apply for exams while the portal is open for that session. See the <a href="/guides/dgca-exam-guides/dgca-exam-dates">next DGCA exam dates and portal windows</a>.</li>
  </ul>
  <p>You can change your email, mobile and correspondence address yourself. Changes to your name, date of birth, parents' names or permanent address need DGCA's approval.</p>

  <div class="callout amber">
    <strong>Be careful with anyone who offers to arrange a number for you.</strong> In April 2026 DGCA issued a public notice about people misleading candidates over Computer Numbers and exam passes. You apply yourself, on DGCA's own portal.
  </div>

  <h2>Frequently asked questions</h2>

  <p class="faq-q">How long does it take to get a DGCA Computer Number?</p>
  <p>Through DigiLocker, you get it as soon as your details are verified and you submit the form. A manual application takes up to 12 working days if everything is in order.</p>

  <p class="faq-q">Is there a fee for a DGCA Computer Number?</p>
  <p>DGCA's user manual lists fees for exams, but none for a Computer Number. Exam fees are ₹2,500 per paper in a regular session and ₹5,000 per paper in an on-demand (OLODE) session.</p>

  <p class="faq-q">Can I get a Computer Number after Class 10?</p>
  <p>Yes, if you're at least 16 and applying for PPL or RTR (Restricted). For CPL you need Class 12 or equivalent with Physics and Mathematics.</p>

  <p class="faq-q">Do I get my Computer Number from eGCA or Pariksha?</p>
  <p>From Pariksha, at pariksha.dgca.gov.in. eGCA is a separate DGCA website, used for licence applications and other services.</p>

  <p class="faq-q">Do I need a Board Verification Certificate if I use DigiLocker?</p>
  <p>No. If Pariksha fetches your marksheet from DigiLocker, you don't need a Board Verification Certificate for it.</p>

  <p class="faq-q">Does a DGCA Computer Number expire?</p>
  <p>No. It's valid for life, and you use the same number for every DGCA flight crew exam.</p>

  <p class="faq-q">How do I contact the DGCA Pariksha help desk?</p>
  <p>Email help.pariksha.dgca@gov.in or call 011-26106091 between 9:30 am and 6 pm on working days. You can also raise a query from the Help Desk menu on the portal.</p>

  <h2>DGCA's own documents</h2>
  <ul>
    <li><a href="https://pariksha.dgca.gov.in/PDFViewer.jsp?pdf=95FB462516F636EF3FF3BAE7AA4DB33C">Flight Crew User Manual, Issue IV, September 2026 (PDF)</a></li>
    <li><a href="https://pariksha.dgca.gov.in/Form/regwithdigi">Conditions for automatic Computer Numbers</a></li>
    <li><a href="https://pariksha.dgca.gov.in/PDFViewer.jsp?pdf=E22FF074A3C07EB4C9DE58925F4BDAF8">Reasons for Computer Number rejection (PDF)</a></li>
    <li><a href="https://pariksha.dgca.gov.in/PDFViewer.jsp?pdf=01BA8FB2105DBF5FA48E2F8D89E1E054">Flight Crew FAQs (PDF)</a></li>
  </ul>

  <h2>Related</h2>
  <ul class="related">
    <li><a href="/guides/dgca-exam-guides/dgca-exam-dates">DGCA exam dates: next sessions, portal windows and centres</a></li>
    <li><a href="/guides/become-a-pilot/arts-commerce-to-pilot">Becoming a pilot after arts or commerce</a></li>
    <li><a href="/guides/dgca-exam-guides/dgca-cpl-books">Which books should I study for the DGCA CPL theory exams?</a></li>
    <li><a href="/dgca-pariksha-notice-board">DGCA Pariksha notice board: the latest pilot notices</a></li>
  </ul>

  <div class="cta-block">
    <h3>Got your number? Start with the questions.</h3>
    <p>Practise for the DGCA CPL papers by subject and chapter, with explanations and textbook citations. Free to start.</p>
    <a class="cta-btn" href="/subjects" data-cta="computer-number">Start practising →</a>
  </div>

  <div class="disclaimer">
    <strong>Note:</strong> DGCA can change its process and documents at any time. Check the latest manual and notices on <a href="https://pariksha.dgca.gov.in">pariksha.dgca.gov.in</a> before you apply. ProPilotLicence.com is not affiliated with DGCA and can't apply on your behalf.
  </div>
`
