// IC Joshi, Aviation Meteorology — Chapter 3, Temperature.
// Editorial content from the Captain Panel source (ic-joshi-ch03-temperature.html):
// the inner HTML of <main class="article-wrap">, verbatim, split around the parts the
// page renders live from the database (At a glance, sample questions, CTA).
// The source's mock-up glance panel, practice placeholder and CTA block are dropped;
// nothing else is changed. Chapter links keep href="#" — the page resolves them.
import type { ChapterPageContent } from '@/lib/chapter-pages'

export const CHAPTER_3: ChapterPageContent = {
  chapterNumber: 3,
  slug: 'chapter-3-temperature',
  metaTitle: 'IC Joshi Chapter 3 Temperature: DGCA Notes and Questions',
  metaDescription: 'IC Joshi Aviation Meteorology Chapter 3, Temperature. Heat, latent heat, the radiation laws, insolation, albedo, diurnal variation and inversions for DGCA CPL.',
  excerpt: 'Temperature is a High-weight chapter. Learn which radiation law says what, why the maximum comes after noon and the minimum after sunrise, and what cloud does by day and by night.',
  publishedAt: '2027-01-01',
  updatedAt: '2027-01-01',
  reviewedBy: 'ProPilotLicence Captain Panel',

  // Fixed sample questions (chosen 26 Dec 2026), each checked against this page. The one with
  // a Captain Panel review date comes first; the other reviewed chapter 3 question (8aacc310)
  // was left out: its explanation puts the lapse rate down to thinner air "less able to retain
  // heat", which isn't this page's reasoning. Fixed so the page is stable.
  sampleQuestionIds: [
    '2209371f-1b97-4cf0-8524-e3d27a2225be', // minimum temperature shortly after sunrise (C); reviewed 16 Dec
    '1056c1d0-5d11-4653-a56e-a115a36da977', // land has a lower specific heat, so a larger diurnal range (B)
    '1ea7e14f-3596-4939-aa36-cb79b0f69844', // air lets short wave in, absorbs the earth's long wave (D)
  ],

  head: String.raw`
  <div class="eyebrow">IC Joshi · Aviation Meteorology · Chapter 3</div>
  <h1>Temperature: IC Joshi Chapter 3, DGCA Notes and Practice Questions</h1>

  <p class="standfirst">Temperature is a High-weight chapter. Concentrate on four areas: scales and conversions, the radiation laws, what cloud does to day and night temperatures, and when the daily maximum and minimum occur. None of it is difficult, but the options are written to catch anyone who learnt it loosely.</p>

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
    <li><strong>Scales.</strong> Celsius, Fahrenheit and Kelvin conversions.</li>
    <li><strong>Specific and latent heat.</strong> Why land and sea heat differently, and which changes of state absorb or release heat.</li>
    <li><strong>Radiation laws.</strong> Planck, Stefan-Boltzmann and Wien, and short wave versus long wave.</li>
    <li><strong>Insolation and cloud.</strong> Albedo, scattering, and the effect of cloud by day and night.</li>
    <li><strong>Diurnal variation.</strong> Times of maximum and minimum temperature, and what makes the range large or small.</li>
    <li><strong>Lapse rates and inversions.</strong> Definitions, types, and the effect on flying.</li>
  </ol>

  <h2>Heat and temperature</h2>

  <p><strong>Heat</strong> is energy. <strong>Temperature</strong> measures how fast the molecules of a substance are moving on average, and decides which way heat flows: from the hotter body to the colder one. Two bodies at the same temperature can hold very different amounts of heat. A lake at 20°C holds far more than a cup of water at 20°C.</p>

  <h3>Temperature scales</h3>
  <table class="data-table">
    <thead><tr><th>Scale</th><th>Freezing point of water</th><th>Boiling point of water</th><th>Conversion</th></tr></thead>
    <tbody>
      <tr><td><strong>Celsius (°C)</strong></td><td class="mono">0</td><td class="mono">100</td><td class="mono">C = (F − 32) × 5/9</td></tr>
      <tr><td><strong>Fahrenheit (°F)</strong></td><td class="mono">32</td><td class="mono">212</td><td class="mono">F = (C × 9/5) + 32</td></tr>
      <tr><td><strong>Kelvin (K)</strong></td><td class="mono">273</td><td class="mono">373</td><td class="mono">K = C + 273</td></tr>
    </tbody>
  </table>

  <p>Kelvin starts at absolute zero, −273°C, and is the scale to use in the gas laws and the radiation laws. Three conversions worth doing until they're automatic:</p>
  <ul>
    <li><strong>104°F to Celsius:</strong> (104 − 32) × 5/9 = <strong>40°C</strong>.</li>
    <li><strong>35°C to Fahrenheit:</strong> (35 × 9/5) + 32 = <strong>95°F</strong>.</li>
    <li><strong>−40</strong> is the one reading that is the same on both scales.</li>
  </ul>

  <h2>Specific heat and latent heat</h2>

  <p><strong>Specific heat</strong> is the heat needed to raise the temperature of 1 g of a substance by 1°C. For water it's 1 calorie. For dry land it's roughly a fifth to a quarter of that <span class="fcom-flag">⚑</span>, so the same sunshine warms land much more than water.</p>
  <p>The sea also warms slowly because sunlight penetrates it, waves mix the heat downwards, and some of the energy goes into evaporation. The result is examined constantly: <strong>land heats and cools quickly, the sea slowly</strong>. That contrast drives the land and sea breeze, and on a larger scale the monsoon. See <a href="#">Chapter 6, Winds</a>.</p>
  <p><strong>Latent heat</strong> is heat absorbed or released when a substance changes state, with no change of temperature.</p>
  <table class="data-table">
    <thead><tr><th>Change of state</th><th>Heat</th><th>For water (per gram)</th></tr></thead>
    <tbody>
      <tr><td>Melting (ice to water)</td><td>Absorbed</td><td class="mono">about 80 cal</td></tr>
      <tr><td>Freezing (water to ice)</td><td>Released</td><td class="mono">about 80 cal</td></tr>
      <tr><td>Evaporation (water to vapour)</td><td>Absorbed</td><td class="mono">about 600 cal at 0°C</td></tr>
      <tr><td>Condensation (vapour to water)</td><td>Released</td><td class="mono">about 600 cal at 0°C</td></tr>
      <tr><td>Sublimation (ice to vapour)</td><td>Absorbed</td><td class="mono">about 680 cal</td></tr>
      <tr><td>Deposition (vapour to ice)</td><td>Released</td><td class="mono">about 680 cal</td></tr>
    </tbody>
  </table>

  <p>Figures are rounded <span class="fcom-flag">⚑</span>. Many textbooks use "sublimation" for the change in both directions. Latent heat released by condensation is what powers thunderstorms and tropical cyclones, and it's why saturated air cools more slowly than dry air when it rises.</p>

  <h2>The radiation laws</h2>

  <p>Every body above absolute zero radiates energy. Four laws describe how. Learn what each one says and which is which.</p>
  <table class="data-table">
    <thead><tr><th>Law</th><th>What it says</th><th>What it means for weather</th></tr></thead>
    <tbody>
      <tr><td><strong>Planck's law</strong></td><td>Gives the energy radiated at each wavelength for a body at a given temperature</td><td>A hotter body radiates more energy at every wavelength</td></tr>
      <tr><td><strong>Stefan-Boltzmann law</strong></td><td>Total energy radiated is proportional to the fourth power of the absolute temperature: <span class="mono">E = σT⁴</span></td><td>A small rise in temperature gives a large rise in radiation. From 27°C to 37°C, a black body radiates about 14% more.</td></tr>
      <tr><td><strong>Wien's law</strong></td><td>The wavelength of maximum radiation is inversely proportional to the absolute temperature: <span class="mono">λ = 2,898 ÷ T</span> (µm, with T in kelvin)</td><td>The hotter the body, the shorter the wavelength. The sun peaks at about 0.5 µm, the earth at about 10 µm.</td></tr>
      <tr><td><strong>Kirchhoff's law</strong></td><td>A good absorber at a wavelength is an equally good emitter at that wavelength</td><td>Water vapour and carbon dioxide absorb long-wave radiation, and re-radiate it</td></tr>
    </tbody>
  </table>

  <div class="callout blue">
    <strong>Solar radiation is short wave. Terrestrial radiation is long wave.</strong> That single difference explains most of how the atmosphere is heated: it lets much of the short wave in, and absorbs much of the long wave on its way out.
  </div>

  <h2>Insolation: what happens to the sun's energy</h2>

  <p><strong>Insolation</strong> is the solar radiation received on a horizontal surface. Outside the atmosphere the sun delivers about 1,370 W/m², or about 2 calories per cm² per minute, the <strong>solar constant</strong> <span class="fcom-flag">⚑</span>. On the way down it is:</p>
  <ul>
    <li><strong>Reflected</strong>, mostly by cloud and by the surface.</li>
    <li><strong>Scattered</strong> by air molecules and particles. The part sent back towards space is <strong>back scatter</strong>. Air molecules scatter short (blue) wavelengths most, which is why the sky is blue.</li>
    <li><strong>Absorbed</strong>, in small amounts: ultraviolet by ozone, and some infrared by water vapour, cloud and dust.</li>
    <li><strong>Transmitted</strong> to the surface, which absorbs most of what arrives.</li>
  </ul>
  <p>How much reaches a given place depends on the <strong>sun's elevation</strong> (latitude, season and time of day), the <strong>length of day</strong>, <strong>cloud</strong>, and the <strong>slope</strong> of the ground.</p>

  <h3>Albedo</h3>
  <p><strong>Albedo</strong> is the percentage of radiation a surface reflects. For the earth as a whole it's about 30% <span class="fcom-flag">⚑</span>.</p>
  <table class="data-table">
    <thead><tr><th>Surface</th><th>Typical albedo</th></tr></thead>
    <tbody>
      <tr><td>Fresh snow</td><td class="mono">80 to 90%</td></tr>
      <tr><td>Thick cloud</td><td class="mono">60 to 90%</td></tr>
      <tr><td>Dry sand</td><td class="mono">25 to 40%</td></tr>
      <tr><td>Grass and crops</td><td class="mono">15 to 25%</td></tr>
      <tr><td>Forest</td><td class="mono">5 to 15%</td></tr>
      <tr><td>Water, high sun</td><td class="mono">under 10%</td></tr>
    </tbody>
  </table>

  <p>Ranges are typical <span class="fcom-flag">⚑</span>. Water reflects much more when the sun is low.</p>

  <h3>The effect of cloud</h3>
  <ul>
    <li><strong>By day</strong>, cloud reflects incoming radiation, so the maximum temperature is lower.</li>
    <li><strong>By night</strong>, cloud absorbs the earth's long-wave radiation and sends part of it back down, so the minimum temperature is higher.</li>
    <li>Together: <strong>an overcast sky gives a small difference between day and night temperatures, a clear sky a large one.</strong> This is also why radiation fog needs a clear night. See <a href="#">Chapter 7, Visibility and Fog</a>.</li>
  </ul>
  <p>Heat then moves through the atmosphere by radiation, conduction, convection, advection and latent heat. Those processes are set out in <a href="#">Chapter 1, Atmosphere</a>.</p>

  <h2>Surface temperature and ambient temperature</h2>

  <ul>
    <li><strong>Surface air temperature</strong>, the figure in a METAR, is the temperature of the free air in the shade, measured in a ventilated, white, louvred box called a <strong>Stevenson screen</strong>, about 1.25 to 2 m above the ground <span class="fcom-flag">⚑</span>.</li>
    <li><strong>Ground temperature</strong> is different. On a hot afternoon a runway surface can be 15 to 20°C hotter than the air in the screen <span class="fcom-flag">⚑</span>, and on a clear night the ground is colder than the air above it.</li>
    <li><strong>Ambient temperature</strong> is the temperature of the undisturbed air around the aircraft, also called outside or static air temperature. A probe in the airflow reads higher, because the air is compressed and rubbed as it's brought to rest.</li>
  </ul>

  <h2>Diurnal variation of temperature</h2>

  <p>The temperature rises for as long as the surface gains more heat than it loses. Incoming radiation peaks at noon, but it still exceeds outgoing radiation for two to three hours afterwards. So:</p>
  <ul>
    <li><strong>Maximum temperature: about 2 to 3 pm local time</strong>, not noon <span class="fcom-flag">⚑</span>.</li>
    <li><strong>Minimum temperature: shortly after sunrise</strong>, about half an hour later, not midnight <span class="fcom-flag">⚑</span>. The surface keeps losing heat until the rising sun supplies as much as it's losing.</li>
  </ul>
  <div class="diagram-block">
    <div class="diagram-label">Diagram: radiation and temperature through the day</div>
    <div class="diagram-inner">
      <svg viewBox="0 0 740 290" role="img">
        <title>Incoming solar radiation starts at sunrise, peaks at noon and ends at sunset. Air temperature is lowest shortly after sunrise and highest at about 2 to 3 pm, two to three hours after the radiation peak.</title>
        <g font-family="Inter,sans-serif">
          <line x1="70" y1="210" x2="694" y2="210" stroke="#353a47" stroke-width="1.2"/>
          <line x1="70" y1="210" x2="70" y2="215" stroke="#353a47" stroke-width="1.2"/><text x="70" y="228" text-anchor="middle" font-size="10" fill="#6b7080">0000</text>
          <line x1="148" y1="210" x2="148" y2="215" stroke="#353a47" stroke-width="1.2"/><text x="148" y="228" text-anchor="middle" font-size="10" fill="#6b7080">0300</text>
          <line x1="226" y1="210" x2="226" y2="215" stroke="#353a47" stroke-width="1.2"/><text x="226" y="228" text-anchor="middle" font-size="10" fill="#6b7080">0600</text>
          <line x1="304" y1="210" x2="304" y2="215" stroke="#353a47" stroke-width="1.2"/><text x="304" y="228" text-anchor="middle" font-size="10" fill="#6b7080">0900</text>
          <line x1="382" y1="210" x2="382" y2="215" stroke="#353a47" stroke-width="1.2"/><text x="382" y="228" text-anchor="middle" font-size="10" fill="#6b7080">1200</text>
          <line x1="460" y1="210" x2="460" y2="215" stroke="#353a47" stroke-width="1.2"/><text x="460" y="228" text-anchor="middle" font-size="10" fill="#6b7080">1500</text>
          <line x1="538" y1="210" x2="538" y2="215" stroke="#353a47" stroke-width="1.2"/><text x="538" y="228" text-anchor="middle" font-size="10" fill="#6b7080">1800</text>
          <line x1="616" y1="210" x2="616" y2="215" stroke="#353a47" stroke-width="1.2"/><text x="616" y="228" text-anchor="middle" font-size="10" fill="#6b7080">2100</text>
          <line x1="694" y1="210" x2="694" y2="215" stroke="#353a47" stroke-width="1.2"/><text x="694" y="228" text-anchor="middle" font-size="10" fill="#6b7080">2400</text>
          <polygon points="226.0,210.0 232.5,202.2 239.0,194.3 245.5,186.6 252.0,178.9 258.5,171.4 265.0,164.1 271.5,156.9 278.0,150.0 284.5,143.3 291.0,136.9 297.5,130.9 304.0,125.1 310.5,119.8 317.0,114.8 323.5,110.2 330.0,106.1 336.5,102.4 343.0,99.1 349.5,96.4 356.0,94.1 362.5,92.3 369.0,91.0 375.5,90.3 382.0,90.0 388.5,90.3 395.0,91.0 401.5,92.3 408.0,94.1 414.5,96.4 421.0,99.1 427.5,102.4 434.0,106.1 440.5,110.2 447.0,114.8 453.5,119.8 460.0,125.1 466.5,130.9 473.0,136.9 479.5,143.3 486.0,150.0 492.5,156.9 499.0,164.1 505.5,171.4 512.0,178.9 518.5,186.6 525.0,194.3 531.5,202.2 538.0,210.0" fill="#fdf4dc"/>
          <polyline points="226.0,210.0 232.5,202.2 239.0,194.3 245.5,186.6 252.0,178.9 258.5,171.4 265.0,164.1 271.5,156.9 278.0,150.0 284.5,143.3 291.0,136.9 297.5,130.9 304.0,125.1 310.5,119.8 317.0,114.8 323.5,110.2 330.0,106.1 336.5,102.4 343.0,99.1 349.5,96.4 356.0,94.1 362.5,92.3 369.0,91.0 375.5,90.3 382.0,90.0 388.5,90.3 395.0,91.0 401.5,92.3 408.0,94.1 414.5,96.4 421.0,99.1 427.5,102.4 434.0,106.1 440.5,110.2 447.0,114.8 453.5,119.8 460.0,125.1 466.5,130.9 473.0,136.9 479.5,143.3 486.0,150.0 492.5,156.9 499.0,164.1 505.5,171.4 512.0,178.9 518.5,186.6 525.0,194.3 531.5,202.2 538.0,210.0" fill="none" stroke="#b7791f" stroke-width="2.5" stroke-linejoin="round" />
          <polyline points="70.0,182.9 76.5,184.5 83.0,186.0 89.5,187.5 96.0,189.0 102.5,190.4 109.0,191.7 115.5,193.0 122.0,194.2 128.5,195.3 135.0,196.4 141.5,197.5 148.0,198.4 154.5,199.3 161.0,200.2 167.5,201.0 174.0,201.7 180.5,202.3 187.0,202.9 193.5,203.4 200.0,203.8 206.5,204.2 213.0,204.5 219.5,204.7 226.0,204.9 232.5,205.0 239.0,205.0 245.5,204.8 252.0,204.2 258.5,203.2 265.0,201.8 271.5,200.0 278.0,197.8 284.5,195.4 291.0,192.6 297.5,189.5 304.0,186.1 310.5,182.5 317.0,178.8 323.5,174.8 330.0,170.8 336.5,166.7 343.0,162.5 349.5,158.3 356.0,154.2 362.5,150.2 369.0,146.2 375.5,142.5 382.0,138.9 388.5,135.5 395.0,132.4 401.5,129.6 408.0,127.2 414.5,125.0 421.0,123.2 427.5,121.8 434.0,120.8 440.5,120.2 447.0,120.0 453.5,120.3 460.0,120.8 466.5,121.6 473.0,122.5 479.5,123.5 486.0,124.7 492.5,125.9 499.0,127.3 505.5,128.8 512.0,130.3 518.5,131.9 525.0,133.6 531.5,135.3 538.0,137.1 544.5,139.0 551.0,140.9 557.5,142.8 564.0,144.7 570.5,146.7 577.0,148.7 583.5,150.6 590.0,152.7 596.5,154.7 603.0,156.7 609.5,158.7 616.0,160.7 622.5,162.7 629.0,164.7 635.5,166.6 642.0,168.5 648.5,170.5 655.0,172.3 661.5,174.2 668.0,176.0 674.5,177.8 681.0,179.5 687.5,181.2 694.0,182.9" fill="none" stroke="#1a4fd6" stroke-width="2.5" stroke-linejoin="round" />
          <line x1="382" y1="90" x2="382" y2="210" stroke="#b7791f" stroke-width="1" stroke-dasharray="4 4"/>
          <line x1="447.0" y1="120" x2="447.0" y2="210" stroke="#1a4fd6" stroke-width="1" stroke-dasharray="4 4"/>
          <line x1="239.0" y1="205" x2="239.0" y2="245" stroke="#1a4fd6" stroke-width="1" stroke-dasharray="4 4"/>
          <text x="382" y="80" text-anchor="middle" font-size="10" fill="#7a5200">solar radiation peaks at noon</text>
          <text x="470.40000000000003" y="114" text-anchor="start" font-size="10" fill="#1a4fd6">maximum temperature, 2 to 3 pm</text>
          <text x="239.0" y="258" text-anchor="middle" font-size="10" fill="#1a4fd6">minimum temperature, shortly after sunrise</text>
          <text x="382" y="280" text-anchor="middle" font-size="10" fill="#6b7080">local time (clear day over land, schematic)</text>
        </g>
      </svg>
    </div>
    <div class="diagram-caption">The yellow curve is incoming solar radiation. The blue curve is air temperature near the ground. Temperature lags the sun at both ends of the day.</div>
  </div>

  <p>The difference between maximum and minimum is the <strong>diurnal range</strong>.</p>
  <table class="data-table">
    <thead><tr><th>Factor</th><th>Larger range</th><th>Smaller range</th></tr></thead>
    <tbody>
      <tr><td>Sky</td><td>Clear</td><td>Overcast</td></tr>
      <tr><td>Wind</td><td>Calm or light</td><td>Strong: mixing spreads heat through a deeper layer</td></tr>
      <tr><td>Surface</td><td>Dry land, desert, bare rock</td><td>Sea (less than about 1°C), wet ground, vegetation</td></tr>
      <tr><td>Location</td><td>Inland</td><td>Coastal</td></tr>
      <tr><td>Air</td><td>Dry</td><td>Moist</td></tr>
    </tbody>
  </table>

  <p>In India the range is largest inland in the north-west, in Rajasthan, and small on the coasts at places such as Mumbai and Chennai. It falls everywhere under monsoon cloud.</p>

  <h3>Annual variation</h3>
  <p>The same lag applies through the year. Over India, January is generally the coldest month. The hottest is <strong>May</strong> over most of the country, or June in the far north-west, not July <span class="fcom-flag">⚑</span>, because the monsoon brings cloud and rain. See <a href="#">Chapter 19, Climatology India</a>.</p>

  <h2>Temperature with height</h2>

  <p>The <strong>lapse rate</strong> is the rate at which temperature falls with height. The average in the troposphere, and the ISA figure, is about 6.5°C per km, or 2°C per 1,000 ft. On any given day the real rate can differ a lot.</p>
  <table class="data-table">
    <thead><tr><th>Term</th><th>Meaning</th><th>Where you meet it</th></tr></thead>
    <tbody>
      <tr><td><strong>Positive lapse</strong></td><td>Temperature falls with height</td><td>Normal in the troposphere. Steep on hot afternoons.</td></tr>
      <tr><td><strong>Isothermal layer</strong></td><td>Temperature constant with height</td><td>Lower stratosphere in the ISA</td></tr>
      <tr><td><strong>Inversion</strong></td><td>Temperature rises with height</td><td>Clear, calm nights; under high pressure; at fronts; at the tropopause</td></tr>
    </tbody>
  </table>

  <h3>Types of inversion</h3>
  <ul>
    <li><strong>Radiation (surface) inversion:</strong> the ground cools on a clear, calm night and cools the air touching it. Strongest around sunrise.</li>
    <li><strong>Subsidence inversion:</strong> air sinks in an anticyclone and warms by compression, leaving a warm layer aloft.</li>
    <li><strong>Frontal inversion:</strong> warm air lies over a wedge of colder air.</li>
  </ul>
  <p>An inversion is very stable. It traps moisture, smoke and dust, so expect poor visibility below it, and sometimes a marked wind change across it. Climbing into warmer air also reduces lift and engine performance for a moment, which matters just after take-off on a heavy aircraft. Stability is covered in <a href="#">Chapter 9, Stability of Atmosphere</a>.</p>

  <h2>Common traps</h2>

  <div class="trap">
    <div class="wrong">✗ "The maximum temperature occurs at noon."</div>
    <div class="right">✓ At about 2 to 3 pm. Incoming radiation still exceeds outgoing radiation for two to three hours after noon.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "The minimum temperature occurs at midnight."</div>
    <div class="right">✓ Shortly after sunrise.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Cloudy nights are colder."</div>
    <div class="right">✓ Warmer. Cloud sends long-wave radiation back to the surface.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "The sun radiates long-wave radiation."</div>
    <div class="right">✓ Short wave. The earth, being much cooler, radiates long wave.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Wien's law says a hotter body radiates more energy."</div>
    <div class="right">✓ That's Stefan-Boltzmann. Wien's law gives the wavelength of maximum radiation, which gets shorter as temperature rises.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Evaporation releases latent heat."</div>
    <div class="right">✓ It absorbs heat, so evaporation cools. Condensation releases it.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "Water has a low specific heat, so it warms slowly."</div>
    <div class="right">✓ It has a high specific heat, which is why it warms slowly.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "A high albedo means a surface absorbs a lot of radiation."</div>
    <div class="right">✓ It reflects a lot. Fresh snow has a high albedo and warms very little.</div>
  </div>
  <div class="trap">
    <div class="wrong">✗ "In an inversion, temperature falls faster than normal with height."</div>
    <div class="right">✓ Temperature rises with height.</div>
  </div>
`,

  faq: String.raw`
<h2>Frequently asked questions</h2>
  <p class="faq-q">Which chapter of IC Joshi covers temperature?</p>
  <p>Chapter 3, Temperature, in the 2019 edition of Aviation Meteorology by IC Joshi. It covers heat and temperature, specific and latent heat, the radiation laws, insolation and how temperature varies through the day.</p>
  <p class="faq-q">When do the maximum and minimum temperatures occur?</p>
  <p>Over land on a clear day, the maximum is at about 2 to 3 pm local time and the minimum shortly after sunrise. Both lag the sun, because temperature depends on the balance between incoming and outgoing radiation.</p>
  <p class="faq-q">What is the difference between solar and terrestrial radiation?</p>
  <p>Solar radiation is short wave, peaking at about 0.5 µm. Terrestrial radiation is long wave, peaking at about 10 µm, because the earth is much cooler than the sun. The atmosphere absorbs far more of the long-wave radiation.</p>
  <p class="faq-q">How does cloud affect day and night temperatures?</p>
  <p>By day cloud reflects solar radiation, so the maximum is lower. By night it returns long-wave radiation to the surface, so the minimum is higher. The diurnal range is therefore small under cloud and large under a clear sky.</p>
`,

  related: String.raw`
<h2>Related chapters</h2>
  <ul class="related">
    <li><a href="#">Chapter 1, Atmosphere</a>: the ISA, and how heat moves through the atmosphere.</li>
    <li><a href="#">Chapter 2, Atmospheric Pressure</a>: why pressure falls faster with height in cold air.</li>
    <li><a href="#">Chapter 4, Air Density</a>: what temperature does to density and performance.</li>
    <li><a href="#">Chapter 5, Humidity</a>: dew point and evaporation.</li>
    <li><a href="#">Chapter 6, Winds</a>: land and sea breezes from uneven heating.</li>
    <li><a href="#">Chapter 7, Visibility and Fog</a>: radiation cooling and fog.</li>
    <li><a href="#">Chapter 9, Stability of Atmosphere</a>: lapse rates and inversions.</li>
  </ul>
`,

  disclaimer: String.raw`
<div class="disclaimer">
    <strong>Note:</strong> This page is a study guide to the topics in Chapter 3 of <em>Aviation Meteorology</em> by IC Joshi (2019 edition) as they relate to the DGCA CPL Meteorology syllabus. It does not reproduce the book. Values marked <span class="fcom-flag">⚑</span> are typical figures from aviation meteorology training material and should be checked against the prescribed textbook. ProPilotLicence.com is not affiliated with, endorsed by, or associated with the author or publisher. Content reviewed by the ProPilotLicence Captain Panel.
  </div>
`,
}
