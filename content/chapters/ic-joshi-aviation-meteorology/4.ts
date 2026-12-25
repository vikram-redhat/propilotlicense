// IC Joshi, Aviation Meteorology — Chapter 4, Air Density.
// Editorial content from the Captain Panel source (ic-joshi-ch04-air-density.html):
// the inner HTML of <main class="article-wrap">, verbatim, split around the parts the
// page renders live from the database (At a glance, sample questions, CTA).
// The source's mock-up glance panel, practice placeholder and CTA block are dropped;
// nothing else is changed. Chapter links keep href="#" — the page resolves them.
import type { ChapterPageContent } from '@/lib/chapter-pages'

export const CHAPTER_4: ChapterPageContent = {
  chapterNumber: 4,
  slug: 'chapter-4-air-density',
  metaTitle: 'IC Joshi Chapter 4 Air Density: DGCA Notes and Questions',
  metaDescription: 'IC Joshi Aviation Meteorology Chapter 4, Air Density. Density altitude formula with worked numericals, moist versus dry air, and density over pole and equator.',
  excerpt: 'Air Density is a short, High-weight chapter. Learn the density altitude method, why moist air is lighter than dry air, and what happens to density at 8 km and 22,000 ft.',
  // Set to the go-live date when published.
  publishedAt: '2026-12-26',
  updatedAt: '2026-12-26',
  reviewedBy: 'ProPilotLicence Captain Panel',

  // Fixed sample questions (chosen 26 Dec 2026), each checked against this page. The density
  // altitude numerical (363f5c7e) was written from worked example 4, because no question in the
  // bank matched the page's method within 50 ft; it was added inactive and flagged for review,
  // and shows on the page once it's activated. Fixed so the page is stable.
  sampleQuestionIds: [
    '363f5c7e-2e0f-4c4e-a844-82eb55969600', // PA 4,000 ft, DA 7,000 ft: ISA +25, OAT 7 + 25 = 32°C (C)
    '85f2d818-af4b-4572-bb62-ce73a1ce9f90', // warmer than ISA: density decreases (C); reviewed 16 Dec
    'f2a054aa-73f7-4ba6-a8aa-613b136b2b0b', // moist air is less dense than dry air (C)
  ],

  head: String.raw`
  <div class="eyebrow">IC Joshi · Aviation Meteorology · Chapter 4</div>
  <h1>Air Density: IC Joshi Chapter 4, DGCA Notes and Practice Questions</h1>

  <p class="standfirst">Air Density is one of the shorter chapters, and it's High weight. Be ready for a density altitude numerical, and for conceptual questions on moist air and on density with height and latitude. The method is the same every time, so practise it until it's automatic.</p>

  <div class="byline">
    <strong>ProPilotLicence Editorial</strong>
    <span class="byline-dot">·</span>
    <span>Reviewed by the ProPilotLicence Captain Panel</span>
    <span class="byline-dot">·</span>
    <span>DGCA CPL Meteorology</span>
  </div>
`,

  body: String.raw`
<h2 class="first">What DGCA asks from this chapter</h2>

  <ol>
    <li><strong>The gas law.</strong> How pressure, temperature and moisture change density.</li>
    <li><strong>Moist and dry air.</strong> Which is denser, and why.</li>
    <li><strong>Density with height and latitude.</strong> Where it halves, and the 8 km crossover.</li>
    <li><strong>Density altitude.</strong> The definition and the numerical.</li>
    <li><strong>Performance.</strong> What low density does to take-off, climb and airspeed.</li>
  </ol>

  <h2>What air density is, and what changes it</h2>

  <p><strong>Density</strong> is mass per unit volume. In the ISA at mean sea level it's <strong>1.225 kg/m³</strong>. The gas equation ties it to pressure and temperature:</p>
  <div class="callout blue">
    <strong>ρ = P ÷ (R × T)</strong>, with T in kelvin. Density is directly proportional to pressure and inversely proportional to absolute temperature.
  </div>
  <table class="data-table">
    <thead><tr><th>If this increases</th><th>Density</th><th>Why</th></tr></thead>
    <tbody>
      <tr><td>Pressure</td><td><strong>Increases</strong></td><td>Air is compressed into a smaller volume</td></tr>
      <tr><td>Temperature</td><td><strong>Decreases</strong></td><td>Air expands</td></tr>
      <tr><td>Water vapour</td><td><strong>Decreases</strong></td><td>Water vapour is lighter than the dry air it replaces</td></tr>
      <tr><td>Height</td><td><strong>Decreases</strong></td><td>Pressure falls much faster than the falling temperature can make up for</td></tr>
    </tbody>
  </table>

  <h3>How much does it take?</h3>
  <p>Near sea level, each of these reduces density by about 1% <span class="fcom-flag">⚑</span>:</p>
  <ul>
    <li>a rise of about <strong>3°C</strong> in temperature</li>
    <li>a fall of about <strong>10 hPa</strong> in pressure</li>
    <li>a climb of about <strong>300 ft</strong></li>
  </ul>

  <h2>Dry air and moist air</h2>

  <p>This one is easy to get backwards. <strong>Moist air is less dense than dry air</strong> at the same pressure and temperature.</p>
  <p>Equal volumes of gas at the same temperature and pressure hold the same number of molecules. Dry air has an average molecular weight of about 29, water vapour only 18. When vapour is added at the same pressure, lighter molecules take the place of heavier ones.</p>
  <p>The effect is small. Even saturated air at 30°C is only about 1.6% less dense than dry air at the same pressure and temperature, about the same as warming the air by 5°C. But it adds to heat and altitude, which is why the classic poor-performance combination is <strong>hot, high and humid</strong>.</p>
  <p>Meteorologists allow for moisture with <strong>virtual temperature</strong>: the temperature dry air would need to have the same density as the moist air, at the same pressure. It's always equal to or higher than the actual temperature.</p>

  <h2>Density with height and latitude</h2>

  <p>Density falls with height, but by less than pressure does in proportion, because the air is also getting colder.</p>
  <table class="data-table">
    <thead><tr><th>Height (ISA)</th><th>Density</th><th>Share of sea level value</th></tr></thead>
    <tbody>
      <tr><td class="mono">Sea level</td><td class="mono">1.225 kg/m³</td><td class="mono">100%</td></tr>
      <tr><td class="mono">10,000 ft</td><td class="mono">0.905 kg/m³</td><td class="mono">74%</td></tr>
      <tr><td class="mono">22,000 ft</td><td class="mono">0.610 kg/m³</td><td class="mono">50%</td></tr>
      <tr><td class="mono">36,090 ft</td><td class="mono">0.364 kg/m³</td><td class="mono">30%</td></tr>
      <tr><td class="mono">40,000 ft</td><td class="mono">0.302 kg/m³</td><td class="mono">25%</td></tr>
    </tbody>
  </table>

  <p>Remember the pair: <strong>pressure halves at about 18,000 ft, density at about 22,000 ft.</strong> Pressure is down to a quarter by about 34,000 ft, density by about 40,000 ft.</p>

  <h3>Pole and equator</h3>
  <p>At the surface, cold polar air is <strong>denser</strong> than warm equatorial air. But pressure falls faster with height in cold air (see <a href="#">Chapter 2, Atmospheric Pressure</a>), so the polar advantage shrinks. At about <strong>8 km (26,000 ft)</strong> density is roughly the same at all latitudes <span class="fcom-flag">⚑</span>. Above that, density is <strong>greater over the equator</strong>.</p>
  <div class="diagram-block">
    <div class="diagram-label">Diagram: density with height over the pole and the equator</div>
    <div class="diagram-inner">
      <svg viewBox="0 0 740 345" role="img">
        <title>Air density falls with height over both the pole and the equator. At the surface the air is denser over the pole. The two are equal at about 8 km, and above that the air is denser over the equator.</title>
        <g font-family="Inter,sans-serif">
          <line x1="80" y1="300" x2="680" y2="300" stroke="#353a47" stroke-width="1.2"/>
          <line x1="80" y1="300" x2="80" y2="40" stroke="#353a47" stroke-width="1.2"/>
          <text x="80" y="316" text-anchor="middle" font-size="10" fill="#6b7080">0.0</text>
          <text x="240.0" y="316" text-anchor="middle" font-size="10" fill="#6b7080">0.4</text>
          <text x="400.0" y="316" text-anchor="middle" font-size="10" fill="#6b7080">0.8</text>
          <text x="560.0" y="316" text-anchor="middle" font-size="10" fill="#6b7080">1.2</text>
          <text x="72" y="236" text-anchor="end" font-size="10" fill="#6b7080">4 km</text>
          <text x="72" y="168" text-anchor="end" font-size="10" fill="#6b7080">8 km</text>
          <text x="72" y="100" text-anchor="end" font-size="10" fill="#6b7080">12 km</text>
          <polyline points="646.9,300.0 631.3,295.8 616.1,291.5 601.2,287.2 586.6,283.0 572.3,278.8 558.3,274.5 544.6,270.2 531.2,266.0 518.2,261.8 505.4,257.5 492.9,253.2 480.7,249.0 468.7,244.8 457.1,240.5 445.7,236.2 434.6,232.0 423.7,227.8 413.1,223.5 402.7,219.2 392.6,215.0 382.7,210.8 373.1,206.5 363.7,202.2 354.6,198.0 345.6,193.8 336.9,189.5 328.5,185.2 320.2,181.0 312.1,176.8 304.3,172.5 296.6,168.2 289.2,164.0 281.9,159.8 274.9,155.5 268.0,151.2 261.4,147.0 253.4,142.8 245.8,138.5 238.5,134.2 231.6,130.0 224.9,125.8 218.6,121.5 212.5,117.2 206.7,113.0 201.1,108.8 195.8,104.5 190.8,100.2 185.9,96.0 181.3,91.8 176.8,87.5 172.6,83.2 168.5,79.0 164.6,74.8 160.9,70.5 157.4,66.2 154.0,62.0 150.7,57.8 147.6,53.5 144.7,49.2 141.8,45.0" fill="none" stroke="#1a4fd6" stroke-width="2.5" stroke-linejoin="round" />
          <polyline points="550.5,300.0 539.8,295.8 529.2,291.5 518.8,287.2 508.7,283.0 498.6,278.8 488.8,274.5 479.2,270.2 469.7,266.0 460.4,261.8 451.2,257.5 442.3,253.2 433.5,249.0 424.9,244.8 416.4,240.5 408.1,236.2 399.9,232.0 391.9,227.8 384.1,223.5 376.4,219.2 368.8,215.0 361.4,210.8 354.2,206.5 347.1,202.2 340.1,198.0 333.3,193.8 326.6,189.5 320.1,185.2 313.7,181.0 307.4,176.8 301.2,172.5 295.2,168.2 289.3,164.0 283.5,159.8 277.9,155.5 272.3,151.2 266.9,147.0 261.6,142.8 256.5,138.5 251.4,134.2 246.4,130.0 241.6,125.8 236.9,121.5 232.2,117.2 227.7,113.0 223.3,108.8 219.0,104.5 214.8,100.2 210.6,96.0 206.6,91.8 202.7,87.5 198.9,83.2 195.1,79.0 191.5,74.8 187.9,70.5 184.4,66.2 181.0,62.0 177.7,57.8 174.5,53.5 171.4,49.2 168.3,45.0" fill="none" stroke="#c0392b" stroke-width="2.5" stroke-linejoin="round" />
          <line x1="80" y1="164.2" x2="690" y2="164.2" stroke="#6b7080" stroke-width="1" stroke-dasharray="4 4"/>
          <circle cx="289.5" cy="164.2" r="4" fill="#0d1117"/>
          <text x="690" y="158.2" text-anchor="end" font-size="10" fill="#6b7080">about 8 km (26,000 ft): densities equal</text>
          <text x="600" y="270" text-anchor="start" font-size="11" fill="#1a4fd6" font-weight="600">over the pole</text>
          <text x="476.8117618697198" y="278.5" text-anchor="end" font-size="11" fill="#c0392b" font-weight="600">over the equator</text>
          <text x="690" y="96" text-anchor="end" font-size="10" fill="#6b7080">above: denser over the equator</text>
          <text x="380" y="336" text-anchor="middle" font-size="10" fill="#6b7080">density, kg/m³ (schematic)</text>
        </g>
      </svg>
    </div>
    <div class="diagram-caption">Schematic columns. Below about 8 km the air is denser over the pole. Above it, the air is denser over the equator.</div>
  </div>


  <h2>Pressure altitude and density altitude</h2>

  <p><strong>Pressure altitude</strong> is the height in the ISA at which the actual pressure would be found. It's what an altimeter reads with 1013.25 hPa set.</p>
  <p><strong>Density altitude</strong> is the height in the ISA at which the actual density would be found. It's pressure altitude corrected for temperature, and it's the altitude the aircraft "feels".</p>
  <div class="callout blue">
    <strong>Pressure altitude = elevation + (1013 − QNH) × 27 ft</strong><br>
    <strong>Density altitude = pressure altitude + 120 × (OAT − ISA temperature)</strong><br>
    where ISA temperature = 15 − (2 × pressure altitude in thousands of feet).
  </div>
  <p>The 120 ft per °C is an approximation <span class="fcom-flag">⚑</span>, and the one to use in the exam. The exact answer is usually a few per cent lower at high temperatures. Three results follow straight from the formula:</p>
  <ul>
    <li>Temperature equal to ISA: density altitude <strong>equals</strong> pressure altitude.</li>
    <li>Warmer than ISA: density altitude is <strong>higher</strong>.</li>
    <li>Colder than ISA: density altitude is <strong>lower</strong>.</li>
  </ul>

  <h2>Worked numericals</h2>

  <h3>1. Hot day in the plains</h3>
  <p>Elevation 777 ft, QNH 998 hPa, OAT +44°C. Pressure altitude = 777 + (15 × 27) = 1,182 ft. ISA there = 15 − 2.4 = 12.6°C, so it's ISA +31.4. <strong>Density altitude = 1,182 + (31.4 × 120) ≈ 4,950 ft.</strong> An aerodrome under 800 ft performs as if it were near 5,000 ft.</p>

  <h3>2. High aerodrome</h3>
  <p>Elevation 10,700 ft, QNH 1013 hPa, OAT +20°C. ISA = 15 − 21.4 = −6.4°C, so it's ISA +26.4. <strong>Density altitude = 10,700 + (26.4 × 120) ≈ 13,870 ft.</strong> A pleasant 20°C day is still very hot for that height.</p>

  <h3>3. Cold day</h3>
  <p>Pressure altitude 1,000 ft, OAT −7°C. ISA = 13°C, so it's ISA −20. <strong>Density altitude = 1,000 − 2,400 = −1,400 ft.</strong> A negative answer is correct: the air is denser than at ISA sea level.</p>

  <h3>4. Working backwards</h3>
  <p>Pressure altitude 4,000 ft, density altitude 7,000 ft. What is the OAT? The difference is 3,000 ft, so the deviation is 3,000 ÷ 120 = ISA +25. ISA at 4,000 ft is 15 − 8 = 7°C. <strong>OAT = 32°C.</strong></p>

  <h2>What low density does to an aircraft</h2>

  <table class="data-table">
    <thead><tr><th>Effect</th><th>Reason</th></tr></thead>
    <tbody>
      <tr><td><strong>Longer take-off run and landing roll</strong></td><td>The aircraft lifts off and lands at the same indicated airspeed, but the true airspeed and ground speed are higher</td></tr>
      <tr><td><strong>Less engine power or thrust</strong></td><td>Less mass of air for combustion</td></tr>
      <tr><td><strong>Less propeller thrust</strong></td><td>The blades move less air</td></tr>
      <tr><td><strong>Lower rate and angle of climb, lower ceiling</strong></td><td>Less excess power and thrust</td></tr>
      <tr><td><strong>TAS higher than IAS</strong></td><td>The airspeed indicator is calibrated for sea level density. TAS rises by roughly 2% of IAS per 1,000 ft.</td></tr>
    </tbody>
  </table>

  <div class="callout amber">
    <strong>The stalling speed in IAS does not change with density altitude.</strong> The true airspeed at the stall does. Fly the normal indicated speeds, and expect a higher ground speed and a longer runway requirement.
  </div>
  <p>In practice, this is why hot and high aerodromes limit take-off weight, and why operators prefer early morning departures there: the air is coldest and densest around sunrise. See <a href="#">Chapter 3, Temperature</a>.</p>

  <h2>Common traps</h2>

  <div class="trap">
    <div class="wrong">✗ "Moist air is heavier than dry air."</div>
    <div class="right">✓ Lighter. Water vapour (18) replaces heavier dry air (29).</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Density altitude is what the altimeter reads with 1013.25 set."</div>
    <div class="right">✓ That's pressure altitude. Density altitude also corrects for temperature.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Density is always greater over the poles."</div>
    <div class="right">✓ Only below about 8 km. Above it, density is greater over the equator.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Density halves at 18,000 ft."</div>
    <div class="right">✓ Pressure halves at about 18,000 ft. Density halves at about 22,000 ft.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "A high density altitude means high density."</div>
    <div class="right">✓ It means low density: the air is like that found at a greater height.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Use ISA +15 as the reference when working out the deviation."</div>
    <div class="right">✓ Use the ISA temperature at the pressure altitude, not at sea level.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "At a hot and high aerodrome, rotate at a higher indicated airspeed."</div>
    <div class="right">✓ The indicated airspeed for a given weight is the same. The true airspeed and ground speed are higher.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "A low QNH lowers the pressure altitude."</div>
    <div class="right">✓ It raises it. Lower pressure is found higher up in the ISA.</div>
  </div>
`,

  faq: String.raw`
<h2>Frequently asked questions</h2>
  <p class="faq-q">Which chapter of IC Joshi covers air density?</p>
  <p>Chapter 4, Air Density, in the 2019 edition of Aviation Meteorology by IC Joshi. It covers pressure altitude, density altitude, and the density of dry and moist air.</p>
  <p class="faq-q">How do you calculate density altitude?</p>
  <p>Find the pressure altitude, find the ISA temperature at that level, then add 120 ft for every degree the actual temperature is above ISA, or subtract 120 ft for every degree below. At 2,000 ft pressure altitude and 36°C, it is ISA +25, so density altitude is about 5,000 ft.</p>
  <p class="faq-q">Is moist air denser than dry air?</p>
  <p>No. At the same temperature and pressure, moist air is less dense, because water vapour has a molecular weight of 18 against about 29 for dry air.</p>
  <p class="faq-q">At what height is air density the same over the pole and the equator?</p>
  <p>At about 8 km, or 26,000 ft. Below that level density is greater over the poles. Above it, density is greater over the equator.</p>
`,

  related: String.raw`
<h2>Related chapters</h2>
  <ul class="related">
    <li><a href="#">Chapter 1, Atmosphere</a>: the ISA values used in every numerical.</li>
    <li><a href="#">Chapter 2, Atmospheric Pressure</a>: pressure altitude and altimetry.</li>
    <li><a href="#">Chapter 3, Temperature</a>: when the air is hottest and coldest.</li>
    <li><a href="#">Chapter 5, Humidity</a>: how much water vapour air can hold.</li>
  </ul>
`,

  disclaimer: String.raw`
<div class="disclaimer">
    <strong>Note:</strong> This page is a study guide to the topics in Chapter 4 of <em>Aviation Meteorology</em> by IC Joshi (2019 edition) as they relate to the DGCA CPL Meteorology syllabus. It does not reproduce the book. Values marked <span class="fcom-flag">⚑</span> are typical figures from aviation meteorology training material and should be checked against the prescribed textbook. ProPilotLicence.com is not affiliated with, endorsed by, or associated with the author or publisher. Content reviewed by the ProPilotLicence Captain Panel.
  </div>
`,
}
