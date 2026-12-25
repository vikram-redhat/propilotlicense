# Corrections for the 24 Meteorology questions deactivated on 26 Dec 2026
# (scripts/data/backup_deactivate_met_24_20261226.json). Each fix gives the new options, key and
# explanation, and a check that recomputes the answer in code. Running this file verifies every
# fix and writes scripts/qa/out/fixes_met_20261226.json for the apply step; it touches no DB.
#
#   python3 -I scripts/qa/fixes_met_20261226.py
import json, math, re

def num(s):
    m = re.search(r'[-−]?\d[\d,]*\.?\d*', s.replace('−', '-'))
    return float(m.group(0).replace(',', '').replace('−', '-')) if m else None

def closest(opts, v, nth=0):
    vals = {k: [float(x.replace(',', '')) for x in re.findall(r'-?\d[\d,]*\.?\d*', t.replace('−', '-'))] for k, t in opts.items()}
    vals = {k: (a[nth] if len(a) > nth else None) for k, a in vals.items()}
    return min((k for k in vals if vals[k] is not None), key=lambda k: abs(vals[k] - v)), vals

FIXES = []
def fix(id, key, opts, expl, values=None, tol=None, nth=0, text=None, note='', second=None, word=None):
    FIXES.append(dict(id=id, key=key, options=opts, explanation=expl, values=values or [], tol=tol, nth=nth, question_text=text, note=note, second=second, word=word))

PA = lambda elev, qnh, k: elev + (1013.25 - qnh) * k
ISA = lambda h, lr: 15 - lr * h / 1000

fix('00b48c58-ba1f-4dc7-956c-d55a61aea65c', 'B',
    {'A': '6,000 ft', 'B': '5,325 ft', 'C': '6,675 ft', 'D': '5,500 ft'},
    "Changing the subscale from 1013 hPa to a lower QNH makes the altimeter read lower by about 27 ft per hPa. The difference is 1013 − 988 = 25 hPa, so the reading drops by 25 × 27 = 675 ft: 6,000 − 675 = 5,325 ft. (With 30 ft per hPa it would be about 5,250 ft, still nearest 5,325.) Setting a lower pressure never increases the reading.",
    values=[6000 - 25 * 27, 6000 - 25.25 * 27, 6000 - 25 * 30], tol=0.03)

fix('07c07548-60a0-4ac3-84c2-88c42d3929d0', 'D',
    {'A': 'ISA −9°C; air density is lower than standard', 'B': 'ISA +9°C; air density is lower than standard', 'C': 'ISA +9°C; air density is higher than standard', 'D': 'ISA −9°C; air density is higher than standard'},
    "ISA at 8,000 ft is 15 − (2 × 8) = −1°C (−0.8°C with 1.98°C per 1,000 ft). The actual temperature is −10°C, so the deviation is about −9°C (ISA −9). Air colder than ISA at the same pressure is denser than standard.",
    values=[-10 - ISA(8000, 2), -10 - ISA(8000, 1.98)], tol=1, word=r'higher',
    text="An aircraft is operating at a pressure altitude of 8,000 feet where the actual temperature is −10°C. What is the ISA deviation, and how does this affect air density compared to standard conditions?")

fix('0c39238e-d183-4a01-ac7a-9923e51a24cb', 'A',
    {'A': 'About 5,560 ft: in warm air the aircraft is higher than its altimeter shows, so a lower indicated altitude gives 6,000 ft true', 'B': 'About 6,440 ft: in warm air the altimeter over-reads, so a higher indicated altitude is needed', 'C': '6,000 ft: no correction is needed because QNH corrects for temperature', 'D': 'About 5,120 ft: warm air requires a correction of twice the temperature deviation in hundreds of feet'},
    "The ISA temperature at 1,000 ft is 13°C, so the air is ISA +22. The rule of thumb is 4% of the height above the altimeter setting source (the aerodrome) for every 10°C of deviation: 5,000 ft × 4% × 2.2 = 440 ft. In warm air the aircraft is higher than indicated, so for a true altitude of 6,000 ft the altimeter (QNH) should read about 6,000 − 440 = 5,560 ft. Cold air is the dangerous case, where the aircraft is lower than indicated.",
    values=[6000 - 5000 * 0.04 * 2.2], tol=0.03,
    text="A pilot wants to fly at a true altitude of 6,000 feet. The aerodrome, at 1,000 feet AMSL, has a surface temperature of 35°C, and the ISA temperature at that elevation is 13°C. Using the approximate temperature correction (4% per 10°C of deviation, applied to the height above the aerodrome), approximately what indicated altitude on QNH corresponds to a true altitude of 6,000 feet?")

fix('18ab86e5-b108-44cd-96f6-2a66652e14f1', 'C',
    {'A': '8,000 ft', 'B': '6,000 ft', 'C': '4,800 ft', 'D': '2,400 ft'},
    "Rising unsaturated air cools at about 3°C per 1,000 ft and its dew point falls about 0.5°C per 1,000 ft, so the spread closes by 2.5°C per 1,000 ft: base ≈ spread × 400 ft. Spread = 25 − 13 = 12°C, so the condensation level is about 12 × 400 = 4,800 ft.",
    values=[(25 - 13) * 400], tol=0.03)

fix('1923a76c-abf1-4a91-8522-124edef654aa', 'C',
    {'A': '−41°C, governed by the ISA lapse rate of 1.98°C per 1,000 ft applied from the ISA MSL temperature', 'B': '−41°C, governed by the dry adiabatic lapse rate of 3°C per 1,000 ft', 'C': '−25°C, governed by the ISA standard lapse rate of about 2°C per 1,000 ft', 'D': '−56.5°C, which is the fixed temperature throughout the troposphere above 15,000 ft'},
    "ISA temperature falls about 2°C per 1,000 ft (1.98°C) from 15°C at mean sea level up to the tropopause. At 20,000 ft: 15 − (2 × 20) = −25°C (−24.6°C with 1.98°C). −56.5°C is the temperature at and above the ISA tropopause (36,090 ft), not at 20,000 ft.",
    values=[ISA(20000, 2), ISA(20000, 1.98)], tol=1)

fix('19770aeb-0956-4953-a0e2-116ef7b6d130', 'B',
    {'A': 'The altimeter will read approximately 18,945 ft', 'B': 'The altimeter will read approximately 18,000 ft, because with QNH set it shows altitude above mean sea level', 'C': 'The altimeter will read approximately 17,055 ft', 'D': 'The altimeter will read approximately 16,110 ft'},
    "With QNH set, the altimeter reads altitude above mean sea level (in ISA temperature conditions). An aircraft actually at 18,000 ft AMSL therefore reads about 18,000 ft. The 945 ft figure (35 hPa × 27 ft) is the change in reading at the moment the subscale is moved from 1013 to 978, not the reading once QNH is set.",
    values=[18000], tol=0.03)

fix('197c755a-93fb-407f-b285-4bb2f12d824d', 'B',
    {'A': 'Approximately 120 ft lower than indicated', 'B': 'Approximately 70 ft lower than indicated', 'C': 'Approximately 400 ft lower than indicated', 'D': 'Approximately 230 ft lower than indicated'},
    "The cold temperature error applies to the height above the altimeter setting source, here the 500 ft above the aerodrome. ISA at 6,000 ft is 15 − 12 = 3°C, so −30°C is ISA −33. Rule of thumb: 4% of the height per 10°C below ISA: 500 × 4% × 3.3 ≈ 66 ft, so the aircraft is about 70 ft lower than indicated. The full ICAO formula gives a similar figure.",
    values=[500 * 0.04 * 3.3], tol=0.10)

fix('19a3dc79-fede-48c3-8275-fbb3083aae12', 'A',
    {'A': 'BKN004 — broken; cloud heights are reported in hundreds of feet, rounded down', 'B': 'OVC004 — overcast, low-level cloud reported in tens of metres', 'C': 'SCT005 — scattered, low-level cloud reported in hundreds of feet', 'D': 'BKN005 — broken, low-level cloud rounded to the nearest 100 ft'},
    "6 oktas is BKN (5 to 7 oktas). METAR cloud heights are given in units of 100 ft (30 m), and an observed height is rounded down to the step below, never up, so 450 ft is reported as 004: BKN004.",
    note='coding, no calculation')

fix('2b196f5e-2560-4527-bd97-9e42c1e53905', 'A',
    {'A': '4,300 feet', 'B': '5,000 feet', 'C': '2,000 feet', 'D': '3,000 feet'},
    "Take the pressure altitude as the 2,000 ft elevation. ISA at 2,000 ft = 15 − (2 × 2) = 11°C, so +30°C is ISA +19. Density altitude = 2,000 + (19 × 120) = 4,280 ft, about 4,300 ft.",
    values=[2000 + 19 * 120, 2000 + 19 * 118.8], tol=0.03)

fix('4d17d61e-7a5a-49b6-8a74-71e7322acb64', 'B',
    {'A': 'Approximately 1,800 feet', 'B': 'Approximately 5,900 feet', 'C': 'Approximately 1,500 feet', 'D': 'Approximately 3,600 feet'},
    "The pulse travels up and back, so the height is half the distance travelled: (3 × 10⁸ × 12 × 10⁻⁶) ÷ 2 = 1,800 m. In feet, 1,800 ÷ 0.3048 ≈ 5,900 ft. 1,800 is the answer in metres, not feet.",
    values=[3e8 * 12e-6 / 2 / 0.3048], tol=0.03)

fix('526dbb57-1243-4186-bf6c-af42de349263', 'D',
    {'A': 'The indicated altitude remains unchanged as the aircraft has not moved', 'B': 'The indicated altitude increases by approximately 250 ft', 'C': 'The indicated altitude increases by approximately 680 ft', 'D': 'The indicated altitude decreases by approximately 680 ft'},
    "Setting a lower pressure on the subscale lowers the reading by about 27 ft per hPa. 1013.25 − 988 = 25.25 hPa, and 25.25 × 27 ≈ 680 ft, so the indicated altitude decreases by about 680 ft (about 760 ft using 30 ft per hPa).",
    values=[25.25 * 27], tol=0.03, nth=0, word=r'decreases')

fix('536f2d03-b5ce-4ffd-854c-68389e055320', 'D',
    {'A': 'Approximately 50 ft should be added to the indicated MDA', 'B': 'No correction is required as QNH already accounts for surface temperature', 'C': 'Approximately 200 ft should be added to the indicated MDA', 'D': 'Approximately 80 ft should be added to the indicated MDA'},
    "The correction applies to the height above the aerodrome, 2,500 − 2,000 = 500 ft. ISA at 2,000 ft is 11°C, so −30°C is ISA −41. Rule of thumb: 4% of the height per 10°C below ISA: 500 × 4% × 4.1 ≈ 82 ft, so add about 80 ft. The ICAO table gives a similar value for this height and temperature.",
    values=[500 * 0.04 * 4.1], tol=0.10,
    text="At an aerodrome with an elevation of 2,000 ft AMSL and a surface temperature of −30°C, a pilot is flying a non-precision approach with a Minimum Descent Altitude (MDA) of 2,500 ft on QNH. The ISA temperature at the aerodrome is +11°C, a deviation of −41°C. Using the cold temperature correction rule of thumb, which of the following best represents the correction that should be added to the indicated MDA?")

fix('53a6a6d4-8539-4221-8f4d-0f2a6eb3edbb', 'B',
    {'A': '12,000 ft AMSL; this is lower than the ISA freezing level of approximately 14,000 ft', 'B': '12,000 ft AMSL; this is higher than the ISA freezing level of approximately 7,500 ft', 'C': '14,000 ft AMSL; this matches the ISA freezing level exactly', 'D': '10,000 ft AMSL; this is the same as the ISA freezing level'},
    "From 25°C at 2,000 ft, cooling at 2.5°C per 1,000 ft reaches 0°C after 25 ÷ 2.5 = 10,000 ft, i.e. at 12,000 ft AMSL. The ISA freezing level is 15 ÷ 2 = 7,500 ft (about 7,600 ft with 1.98°C per 1,000 ft), so the actual freezing level is higher.",
    values=[2000 + 25 / 2.5 * 1000], tol=0.03, second=([15 / 2 * 1000, 15 / 1.98 * 1000], 0.03))

fix('5a05402a-bba6-417d-a6c9-d0f9b2999d61', 'A',
    {'A': 'Approximately 4,800 ft AGL', 'B': 'Approximately 3,000 ft AGL', 'C': 'Approximately 2,000 ft AGL', 'D': 'Approximately 6,000 ft AGL'},
    "Cumulus base ≈ (temperature − dew point) × 400 ft, because the spread closes at about 2.5°C per 1,000 ft. (26 − 14) × 400 = 4,800 ft AGL.",
    values=[(26 - 14) * 400], tol=0.03)

fix('619f8cbe-578e-433f-ae21-64f6487809fe', 'D',
    {'A': '+4°C', 'B': '−2°C', 'C': '+15°C', 'D': '+2°C'},
    "ISA temperature falls 6.5°C per 1,000 m from 15°C at mean sea level: at 2,000 m, 15 − 13 = +2°C.",
    values=[15 - 6.5 * 2], tol=1)

fix('7553cb6c-6981-4dab-987d-e8841f23af4f', 'D',
    {'A': 'Approximately 2,400 ft, using the rule that cloud base forms at roughly 200 ft per 1°C of temperature-dewpoint spread at the surface', 'B': 'Approximately 400 ft, using a 1°C per 100 ft cooling rate applied to the temperature-dewpoint spread', 'C': 'Approximately 600 ft, using the SALR from the surface upward until saturation is reached', 'D': 'Approximately 4,800 ft, using the rule that cloud base forms at roughly 400 ft per 1°C of temperature-dewpoint spread at the surface'},
    "The spread between temperature and dew point closes at about 2.5°C per 1,000 ft as unsaturated air rises (3°C minus 0.5°C), so condensation begins at about spread × 400 ft. (30 − 18) × 400 = 4,800 ft.",
    values=[(30 - 18) * 400], tol=0.03)

fix('7d5e8def-1223-468d-b7ea-9aafbd1c167c', 'C',
    {'A': 'ISA temperature +15°C; ISA deviation +5°C (ISA+5)', 'B': 'ISA temperature +9°C; ISA deviation +11°C (ISA+11)', 'C': 'ISA temperature +3°C; ISA deviation +17°C (ISA+17)', 'D': 'ISA temperature −3°C; ISA deviation +23°C (ISA+23)'},
    "ISA at 6,000 ft = 15 − (2 × 6) = +3°C. With an OAT of +20°C the deviation is 20 − 3 = +17°C (ISA+17).",
    values=[ISA(6000, 2)], tol=1)

fix('94a46498-1d18-4df2-8f6e-dca16398ce59', 'D',
    {'A': '−20°C; exactly ISA standard', 'B': '−20°C; 5°C warmer than ISA', 'C': '−15°C; 10°C warmer than ISA', 'D': '−20°C; 15°C colder than ISA'},
    "With a lapse rate of 4°C per 1,000 ft, the temperature at 10,000 ft is 20 − 40 = −20°C. ISA at 10,000 ft is 15 − 20 = −5°C, so the air is 15°C colder than ISA.",
    values=[20 - 4 * 10], tol=1, second=([ISA(10000, 2) - (20 - 40)], 1))

fix('95f2d95d-7671-4e26-8574-b7ae5c73edc3', 'D',
    {'A': '−26°C', 'B': '+15°C', 'C': '−4°C', 'D': '−11°C'},
    "At 6.5°C per 1,000 m, the temperature falls 26°C over 4,000 m: 15 − 26 = −11°C.",
    values=[15 - 6.5 * 4], tol=1)

fix('a6106016-64c3-42c2-a11c-243558a5a0cd', 'A',
    {'A': 'ISA −1°C, because the actual temperature is 1°C colder than the ISA standard temperature at 9,000 ft', 'B': 'ISA −4°C, because the temperature is below zero', 'C': 'ISA +9°C, because the surface temperature was 12°C above ISA standard', 'D': 'ISA −13°C, because the actual temperature is 13°C colder than the ISA standard temperature at 9,000 ft'},
    "The ISA deviation compares the actual temperature with the ISA temperature at the same level, which is fixed from 15°C at sea level, not from the day's surface temperature. ISA at 9,000 ft = 15 − (2 × 9) = −3°C. Actual −4°C, so the deviation is −4 − (−3) = −1°C (ISA −1).",
    values=[-4 - ISA(9000, 2), -4 - ISA(9000, 1.98)], tol=1)

fix('a76cf161-174e-4890-8d1b-285163553163', 'B',
    {'A': '−45°C', 'B': '−54°C', 'C': '−65°C', 'D': '−40°C'},
    "ISA temperature falls 1.98°C per 1,000 ft from 15°C: at 35,000 ft, 15 − (1.98 × 35) = −54.3°C, about −54°C (−55°C with 2°C per 1,000 ft). −56.5°C is reached only at the tropopause, 36,090 ft.",
    values=[ISA(35000, 1.98), ISA(35000, 2)], tol=1)

fix('e7b8b366-1ef9-4625-a750-d0da5178d234', 'D',
    {'A': '20,000 feet', 'B': '5,000 feet', 'C': '10,000 feet', 'D': '15,000 feet'},
    "ISA falls about 2°C per 1,000 ft from 15°C. To reach −15°C the temperature must fall 30°C, which takes 30 ÷ 2 = 15,000 ft (15,150 ft with 1.98°C). At 10,000 ft the ISA temperature is −5°C.",
    values=[30 / 2 * 1000, 30 / 1.98 * 1000], tol=0.03)

def rh(t, td):  # Magnus formula over water
    e = lambda x: 6.112 * math.exp(17.62 * x / (243.12 + x))
    return 100 * e(td) / e(t)
fix('f0c0bbf7-b7bd-40f8-b19b-95cea6dbf201', 'B',
    {'A': '40%', 'B': '66%', 'C': '85%', 'D': '50%'},
    "Relative humidity is the actual vapour pressure (set by the dew point) divided by the saturation vapour pressure at the air temperature. At a dew point of 4°C the vapour pressure is about 8.1 hPa; saturation at 10°C is about 12.3 hPa. 8.1 ÷ 12.3 ≈ 66%.",
    values=[rh(10, 4)], tol=0.03)

fix('fc241cd6-1abc-4352-937f-8e9445de802c', 'D',
    {'A': 'Calculated base ≈ 550 ft; METAR reports 1,400 ft — large discrepancy, suspect orographic lift', 'B': 'Calculated base ≈ 2,200 ft; METAR reports 1,400 ft — METAR likely incorrect, file a weather observation error report', 'C': 'Calculated base ≈ 900 ft; METAR reports 1,400 ft — moderate discrepancy, likely due to advection fog remnants', 'D': 'Calculated base ≈ 1,200 ft; METAR reports 1,400 ft — reasonable agreement for surface-based convective cloud'},
    "Cumulus base ≈ (temperature − dew point) × 400 ft = (18 − 15) × 400 = 1,200 ft. The METAR's 1,400 ft (BKN014) is within a few hundred feet, which is reasonable agreement for a rule of thumb.",
    values=[(18 - 15) * 400], tol=0.03)

# ---- verify in code
fails = 0
for f in FIXES:
    assert f['key'] in f['options'] and len(f['options']) == 4, f['id']
    texts = [t.strip().lower() for t in f['options'].values()]
    assert len(set(texts)) == 4, f"duplicate options {f['id']}"
    if not f['values']:
        print(f"{f['id'][:8]}  key {f['key']}  (no calculation: {f['note']})"); continue
    def within(v, x, t): return abs(x - v) <= (t if t >= 1 else abs(v) * t) + 1e-9
    def nums_of(t): return [float(x.replace(',', '')) for x in re.findall(r'-?\d[\d,]*\.?\d*', t.replace('−', '-'))]
    ok_any = False
    for v in f['values']:
        _, vals = closest(f['options'], v, f['nth'])
        bd = min(abs(x - v) for x in vals.values() if x is not None)
        tied = [k for k, x in vals.items() if x is not None and abs(abs(x - v) - bd) < 1e-9]
        if f['second']:
            sv, st = f['second']
            tied = [k for k in tied if len(nums_of(f['options'][k])) > 1 and any(within(w, nums_of(f['options'][k])[1], st) for w in sv)]
        if f['word']:
            tied = [k for k in tied if re.search(f['word'], f['options'][k], re.I)]
        kv = vals[f['key']]
        if tied == [f['key']] and within(v, kv, f['tol']): ok_any = True
    status = 'OK ' if ok_any else 'FAIL'
    if not ok_any: fails += 1
    print(f"{f['id'][:8]}  key {f['key']}={vals[f['key']]:g}  computed {', '.join(f'{v:.1f}' for v in f['values'])}  {status}")
print(f"\n{len(FIXES)} fixes, {fails} failing")
assert len(FIXES) == 24 and fails == 0
json.dump(FIXES, open('scripts/qa/out/fixes_met_20261226.json', 'w'), indent=1, ensure_ascii=False)
