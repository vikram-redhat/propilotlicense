// IC Joshi, Aviation Meteorology — Chapter 5, Humidity.
// Editorial content from the Captain Panel source (ic-joshi-ch05-humidity.html):
// the inner HTML of <main class="article-wrap">, verbatim, split around the parts the
// page renders live from the database (At a glance, sample questions, CTA).
// The source's mock-up glance panel, practice placeholder and CTA block are dropped;
// nothing else is changed. Chapter links keep href="#" — the page resolves them.
import type { ChapterPageContent } from '@/lib/chapter-pages'

export const CHAPTER_5: ChapterPageContent = {
  chapterNumber: 5,
  slug: 'chapter-5-humidity',
  metaTitle: 'IC Joshi Chapter 5 Humidity: DGCA Notes and Questions',
  metaDescription: 'IC Joshi Aviation Meteorology Chapter 5, Humidity. Relative humidity, dew point, frost point and wet bulb explained, with worked examples for the DGCA CPL.',
  excerpt: 'Humidity is a High-weight chapter built on a few definitions. Learn dew point, wet bulb and relative humidity exactly, and how each responds when air is heated or cooled.',
  publishedAt: '2027-01-01',
  updatedAt: '2027-01-01',
  reviewedBy: 'ProPilotLicence Captain Panel',

  // Fixed sample questions (chosen 26 Dec 2026), each checked against this page. The other
  // reviewed chapter 5 question (8ab51d34) was left out: it keys RH lowest in the "early
  // afternoon", where this page says mid-afternoon. Fixed so the page is stable.
  sampleQuestionIds: [
    '023505ab-f1e9-4276-8ad1-ad0807b09f5b', // 0600 18/16 to 1400 28/15: specific humidity steady, RH falls (A); reviewed 16 Dec
    '55b9c8fa-e3e6-47bb-aa9c-9bc330de251e', // mixing ratio is per kg of dry air (A)
    '8597ae27-076b-41e9-abbe-5de1de747ec7', // wet bulb is lower than or equal to dry bulb (B)
  ],

  head: String.raw`
  <div class="eyebrow">IC Joshi · Aviation Meteorology · Chapter 5</div>
  <h1>Humidity: IC Joshi Chapter 5, DGCA Notes and Practice Questions</h1>

  <p class="standfirst">Humidity is a High-weight chapter, and much of it comes down to definitions. Know exactly what relative humidity, dew point and wet bulb temperature mean, and what happens to each when air is heated or cooled, and the rest follows. It also sets up the chapters on fog, cloud, icing and thunderstorms.</p>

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
    <li><strong>Definitions.</strong> Absolute humidity, mixing ratio, specific humidity and relative humidity.</li>
    <li><strong>Dew point and frost point.</strong> What they are, and what changes them.</li>
    <li><strong>Dry bulb, wet bulb and dew point.</strong> Their order, and when they are equal.</li>
    <li><strong>Heating and cooling.</strong> What happens to RH and dew point when temperature changes.</li>
    <li><strong>Diurnal variation.</strong> When RH is highest and lowest.</li>
  </ol>

  <h2>Water vapour in the air</h2>

  <p>Water vapour is an invisible gas. It varies from almost nothing to about 4% of the air, comes from evaporation (mostly from the sea), and is concentrated in the lowest few kilometres. Cloud, fog and steam are not water vapour: they're liquid droplets that have already condensed.</p>
  <p>The amount of vapour that can be present before it condenses <strong>depends on temperature</strong>. Warm air can hold much more. Roughly, the limit doubles for every 10 to 11°C rise <span class="fcom-flag">⚑</span>.</p>
  <table class="data-table">
    <thead><tr><th>Temperature</th><th>Most water vapour the air can hold (approx.)</th></tr></thead>
    <tbody>
      <tr><td class="mono">0°C</td><td class="mono">5 g/m³</td></tr>
      <tr><td class="mono">10°C</td><td class="mono">9 g/m³</td></tr>
      <tr><td class="mono">20°C</td><td class="mono">17 g/m³</td></tr>
      <tr><td class="mono">30°C</td><td class="mono">30 g/m³</td></tr>
      <tr><td class="mono">40°C</td><td class="mono">51 g/m³</td></tr>
    </tbody>
  </table>

  <p>Air holding all it can at its temperature is <strong>saturated</strong>.</p>

  <h2>Ways of measuring humidity</h2>

  <table class="data-table">
    <thead><tr><th>Term</th><th>Definition</th><th>Unit</th></tr></thead>
    <tbody>
      <tr><td><strong>Absolute humidity</strong></td><td>Mass of water vapour in a unit volume of air</td><td class="mono">g/m³</td></tr>
      <tr><td><strong>Humidity mixing ratio</strong></td><td>Mass of water vapour per unit mass of <strong>dry</strong> air</td><td class="mono">g/kg</td></tr>
      <tr><td><strong>Specific humidity</strong></td><td>Mass of water vapour per unit mass of <strong>moist</strong> air</td><td class="mono">g/kg</td></tr>
      <tr><td><strong>Vapour pressure</strong></td><td>The part of the total pressure due to water vapour</td><td class="mono">hPa</td></tr>
      <tr><td><strong>Relative humidity (RH)</strong></td><td>Water vapour present, as a percentage of the amount needed to saturate the air at the same temperature</td><td class="mono">%</td></tr>
    </tbody>
  </table>

  <p>Mixing ratio and specific humidity are almost equal in number. They're useful because they <strong>don't change</strong> when unsaturated air rises, sinks, warms or cools, as long as no vapour is added or removed. Absolute humidity does change when the air expands or is compressed.</p>

  <h3>Relative humidity</h3>
  <div class="callout blue">
    <strong>RH = (actual water vapour ÷ water vapour at saturation) × 100</strong>, both at the same temperature.
  </div>
  <p><strong>Worked example.</strong> Air at 20°C contains 7.7 g/kg of vapour. Saturated air at 20°C would hold 14.7 g/kg. RH = 7.7 ÷ 14.7 × 100 ≈ <strong>52%</strong>.</p>
  <p>RH changes in two ways: by adding or removing vapour, or by <strong>changing the temperature</strong>. Heating air lowers its RH even though not a gram of vapour has left.</p>
  <p>So RH alone doesn't tell you how much water is in the air. Saturated air at 15°C holds about 13 g/m³. Air at 35°C with only 40% RH holds about 16 g/m³, which is more.</p>

  <h2>Dew point</h2>

  <p>The <strong>dew point</strong> is the temperature to which air must be cooled, at constant pressure and with no change in its water vapour, to become saturated.</p>
  <div class="diagram-block">
    <div class="diagram-label">Diagram: cooling air to its dew point</div>
    <div class="diagram-inner">
      <svg viewBox="0 0 740 335" role="img">
        <title>The curve shows the most water vapour air can hold, rising from about 5 grams per cubic metre at 0 degrees to about 51 at 40 degrees. A parcel at 30 degrees holding about 17 grams is unsaturated. Cooled to 20 degrees, it meets the curve: that is its dew point.</title>
        <g font-family="Inter,sans-serif">
          <polygon points="80.0,279.1 91.5,278.3 103.0,277.4 114.5,276.4 126.0,275.4 137.5,274.3 149.0,273.1 160.5,271.9 172.0,270.6 183.5,269.2 195.0,267.7 206.5,266.1 218.0,264.4 229.5,262.7 241.0,260.8 252.5,258.8 264.0,256.6 275.5,254.4 287.0,252.0 298.5,249.5 310.0,246.8 321.5,244.0 333.0,241.1 344.5,237.9 356.0,234.6 367.5,231.1 379.0,227.5 390.5,223.6 402.0,219.5 413.5,215.2 425.0,210.7 436.5,205.9 448.0,200.9 459.5,195.7 471.0,190.2 482.5,184.4 494.0,178.3 505.5,171.9 517.0,165.2 528.5,158.2 540.0,150.8 551.5,143.1 563.0,135.0 574.5,126.6 586.0,117.7 597.5,108.4 609.0,98.8 620.5,88.6 632.0,78.1 643.5,67.0 655.0,55.5 655.0,40 80.0,40" fill="#eef2fc"/>
          <line x1="80" y1="290" x2="670" y2="290" stroke="#353a47" stroke-width="1.2"/>
          <line x1="80" y1="290" x2="80" y2="40" stroke="#353a47" stroke-width="1.2"/>
          <text x="80.0" y="306" text-anchor="middle" font-size="10" fill="#6b7080">-10°C</text>
          <text x="195.0" y="306" text-anchor="middle" font-size="10" fill="#6b7080">0°C</text>
          <text x="310.0" y="306" text-anchor="middle" font-size="10" fill="#6b7080">10°C</text>
          <text x="425.0" y="306" text-anchor="middle" font-size="10" fill="#6b7080">20°C</text>
          <text x="540.0" y="306" text-anchor="middle" font-size="10" fill="#6b7080">30°C</text>
          <text x="655.0" y="306" text-anchor="middle" font-size="10" fill="#6b7080">40°C</text>
          <text x="72" y="248.0" text-anchor="end" font-size="10" fill="#6b7080">10</text>
          <text x="72" y="202.0" text-anchor="end" font-size="10" fill="#6b7080">20</text>
          <text x="72" y="156.0" text-anchor="end" font-size="10" fill="#6b7080">30</text>
          <text x="72" y="110.0" text-anchor="end" font-size="10" fill="#6b7080">40</text>
          <text x="72" y="64.0" text-anchor="end" font-size="10" fill="#6b7080">50</text>
          <polyline points="80.0,279.1 91.5,278.3 103.0,277.4 114.5,276.4 126.0,275.4 137.5,274.3 149.0,273.1 160.5,271.9 172.0,270.6 183.5,269.2 195.0,267.7 206.5,266.1 218.0,264.4 229.5,262.7 241.0,260.8 252.5,258.8 264.0,256.6 275.5,254.4 287.0,252.0 298.5,249.5 310.0,246.8 321.5,244.0 333.0,241.1 344.5,237.9 356.0,234.6 367.5,231.1 379.0,227.5 390.5,223.6 402.0,219.5 413.5,215.2 425.0,210.7 436.5,205.9 448.0,200.9 459.5,195.7 471.0,190.2 482.5,184.4 494.0,178.3 505.5,171.9 517.0,165.2 528.5,158.2 540.0,150.8 551.5,143.1 563.0,135.0 574.5,126.6 586.0,117.7 597.5,108.4 609.0,98.8 620.5,88.6 632.0,78.1 643.5,67.0 655.0,55.5" fill="none" stroke="#1a4fd6" stroke-width="2.5" stroke-linejoin="round" />
          <line x1="540.0" y1="210.7" x2="431.0" y2="210.7" stroke="#c0392b" stroke-width="2" stroke-dasharray="6 4"/>
          <circle cx="540.0" cy="210.7" r="5" fill="#c0392b"/>
          <circle cx="425.0" cy="210.7" r="5" fill="#0d1117"/>
          <line x1="425.0" y1="210.7" x2="425.0" y2="290" stroke="#0d1117" stroke-width="1" stroke-dasharray="3 3"/>
          <text x="550.0" y="214.7" text-anchor="start" font-size="10" fill="#c0392b">air at 30°C, RH about 55%</text>
          <text x="416.0" y="202.7" text-anchor="end" font-size="11" fill="#0d1117" font-weight="600">dew point 20°C</text>
          <text x="604.5" y="70" text-anchor="end" font-size="11" fill="#1a4fd6" font-weight="600">saturation curve</text>
          <text x="150" y="110" text-anchor="start" font-size="10" fill="#1a4fd6">saturated: excess vapour condenses</text>
          <text x="82" y="30" text-anchor="start" font-size="10" fill="#6b7080">g/m³</text>
          <text x="375" y="326" text-anchor="middle" font-size="10" fill="#6b7080">air temperature</text>
        </g>
      </svg>
    </div>
    <div class="diagram-caption">A parcel at 30°C holds about 17 g/m³. Cooling moves it left until it meets the curve at 20°C, its dew point. Any further cooling condenses water. The small change in volume on cooling is ignored.</div>
  </div>

  <ul>
    <li>The dew point <strong>depends on the amount of vapour</strong>. More vapour, higher dew point. It doesn't change just because the air warms or cools.</li>
    <li>The dew point can <strong>never be higher than the air temperature</strong>. When they're equal, RH is 100%.</li>
    <li>The gap between them is the <strong>dew point depression</strong>, or spread. A small spread means high RH, and a warning of fog or low cloud, particularly if the temperature is falling towards evening.</li>
  </ul>

  <h3>Frost point</h3>
  <p>Below 0°C, the <strong>frost point</strong> is the temperature to which air must be cooled to become saturated <strong>with respect to ice</strong>. Vapour then turns directly to ice, forming hoar frost.</p>
  <p>It takes less vapour to saturate air over ice than over supercooled water at the same temperature. So <strong>the frost point is slightly higher than the dew point</strong>: a dew point of −10°C corresponds to a frost point of about −9°C. The same difference lets ice crystals grow at the expense of supercooled droplets in cloud, one of the ways rain forms. See <a href="#">Chapter 11, Precipitation</a>.</p>

  <h2>Wet bulb temperature</h2>

  <p>The <strong>wet bulb temperature</strong> is the lowest temperature air can be cooled to by evaporating water into it at constant pressure. A thermometer with its bulb wrapped in wet muslin reads it: evaporation takes latent heat from the bulb, and the drier the air, the more evaporation and the lower the reading.</p>
  <table class="data-table">
    <thead><tr><th>Air</th><th>Dry bulb, wet bulb and dew point</th></tr></thead>
    <tbody>
      <tr><td><strong>Unsaturated</strong></td><td>Dry bulb is highest, wet bulb in between, dew point lowest</td></tr>
      <tr><td><strong>Saturated</strong></td><td>All three are equal</td></tr>
      <tr><td><strong>Very dry</strong></td><td>Large gaps between all three</td></tr>
    </tbody>
  </table>

  <div class="callout blue">
    <strong>Dry bulb ≥ wet bulb ≥ dew point.</strong> This one line answers a whole family of questions.
  </div>
  <p>Note the difference in method. The dew point is reached by <strong>cooling</strong> the air, with its vapour unchanged. The wet bulb is reached by <strong>evaporating water into</strong> the air, which adds vapour as it cools.</p>

  <h3>How humidity is measured</h3>
  <ul>
    <li><strong>Psychrometer:</strong> a dry bulb and a wet bulb thermometer side by side. RH and dew point come from tables.</li>
    <li><strong>Hair hygrometer:</strong> human hair lengthens as RH rises. A hygrograph records it continuously.</li>
  </ul>
  <p>Instruments are covered in <a href="#">Chapter 23, Met Instruments</a>.</p>

  <h2>How humidity changes through the day</h2>

  <ul>
    <li><strong>Relative humidity is highest around sunrise</strong>, when the air is coldest, and <strong>lowest in the mid-afternoon</strong>, when it's hottest. It moves opposite to temperature.</li>
    <li><strong>The dew point changes little</strong> through the day if the air mass stays the same.</li>
  </ul>
  <p>In a METAR the group <span class="mono">32/22</span> gives temperature and dew point. Watch the spread rather than either figure alone.</p>

  <h2>How air becomes saturated</h2>
  <ol>
    <li><strong>Cooling to its dew point:</strong> by contact with a cold surface, by radiation, or by rising and expanding. Rising air is the main cause of cloud.</li>
    <li><strong>Adding water vapour:</strong> evaporation from rain, or from a warm sea into cold air.</li>
    <li><strong>Mixing</strong> two masses of nearly saturated air at different temperatures.</li>
  </ol>

  <h3>Estimating the base of cumulus</h3>
  <p>Rising unsaturated air cools at about 3°C per 1,000 ft, and its dew point falls at about 0.5°C per 1,000 ft <span class="fcom-flag">⚑</span>. The spread closes by 2.5°C per 1,000 ft, so:</p>
  <div class="callout blue">
    <strong>Cloud base (ft above the surface) ≈ (temperature − dew point) × 400</strong>
  </div>
  <p>With 32/22, base ≈ 10 × 400 = <strong>4,000 ft</strong>. It works for convective cloud formed by air rising from the surface, not for layer cloud. See <a href="#">Chapter 8, Clouds</a>.</p>

  <h2>Why it matters to a pilot</h2>
  <ul>
    <li><strong>Fog and low cloud</strong> when the spread is small. See <a href="#">Chapter 7, Visibility and Fog</a>.</li>
    <li><strong>Carburettor icing</strong> in moist air, even well above 0°C. See <a href="#">Chapter 12, Ice Accretion</a>.</li>
    <li><strong>Thunderstorms</strong>, which need a deep supply of moist air. See <a href="#">Chapter 13, Thunderstorm</a>.</li>
    <li><strong>Performance:</strong> moist air is slightly less dense than dry air. See <a href="#">Chapter 4, Air Density</a>.</li>
  </ul>

  <h2>Common traps</h2>

  <div class="trap">
    <div class="wrong">✗ "Heating air lowers its dew point."</div>
    <div class="right">✓ The dew point stays the same if no vapour is added or removed. The relative humidity falls.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Air with a higher relative humidity always contains more water vapour."</div>
    <div class="right">✓ Only at the same temperature. Warm air at 40% can hold more than cold air at 100%.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "The dew point can be higher than the air temperature."</div>
    <div class="right">✓ Never. At most they are equal, when the air is saturated.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "The wet bulb reads lower than the dew point."</div>
    <div class="right">✓ It lies between the dry bulb and the dew point.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Relative humidity is highest in the afternoon."</div>
    <div class="right">✓ It is lowest then. It is highest around sunrise.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Cloud and steam are water vapour."</div>
    <div class="right">✓ They are liquid droplets. Water vapour is invisible.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "The frost point is lower than the dew point."</div>
    <div class="right">✓ Slightly higher, because less vapour is needed to saturate air over ice than over water.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Mixing ratio is vapour per kilogram of moist air."</div>
    <div class="right">✓ Per kilogram of dry air. Specific humidity uses moist air.</div>
  </div>
`,

  faq: String.raw`
<h2>Frequently asked questions</h2>
  <p class="faq-q">Which chapter of IC Joshi covers humidity?</p>
  <p>Chapter 5, Humidity, in the 2019 edition of Aviation Meteorology by IC Joshi. It covers water vapour, absolute and relative humidity, dew point, frost point and wet bulb temperature.</p>
  <p class="faq-q">What is the difference between dew point and wet bulb temperature?</p>
  <p>Dew point is the temperature at which air becomes saturated when it is cooled with its water vapour unchanged. Wet bulb temperature is the lowest temperature reached by evaporating water into the air. In unsaturated air the wet bulb lies between the dry bulb and the dew point. In saturated air all three are equal.</p>
  <p class="faq-q">What happens to relative humidity when air is heated?</p>
  <p>It falls, because warmer air can hold more water vapour. If no vapour is added or removed, the dew point does not change.</p>
  <p class="faq-q">When is relative humidity highest?</p>
  <p>Around sunrise, when the air temperature is lowest. It is lowest in the mid-afternoon, when the temperature is highest.</p>
`,

  related: String.raw`
<h2>Related chapters</h2>
  <ul class="related">
    <li><a href="#">Chapter 3, Temperature</a>: the daily temperature cycle, and latent heat.</li>
    <li><a href="#">Chapter 4, Air Density</a>: why moist air is less dense.</li>
    <li><a href="#">Chapter 6, Winds</a>: sea breezes, and the fohn that loses its moisture as rain.</li>
    <li><a href="#">Chapter 7, Visibility and Fog</a>: what happens when the spread closes near the ground.</li>
    <li><a href="#">Chapter 8, Clouds</a>: condensation in rising air.</li>
    <li><a href="#">Chapter 9, Stability of Atmosphere</a>: dry and saturated lapse rates.</li>
    <li><a href="#">Chapter 12, Ice Accretion</a>: moisture and icing.</li>
  </ul>
`,

  disclaimer: String.raw`
<div class="disclaimer">
    <strong>Note:</strong> This page is a study guide to the topics in Chapter 5 of <em>Aviation Meteorology</em> by IC Joshi (2019 edition) as they relate to the DGCA CPL Meteorology syllabus. It does not reproduce the book. Values marked <span class="fcom-flag">⚑</span> are typical figures from aviation meteorology training material and should be checked against the prescribed textbook. ProPilotLicence.com is not affiliated with, endorsed by, or associated with the author or publisher. Content reviewed by the ProPilotLicence Captain Panel.
  </div>
`,
}
