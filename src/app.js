// Page logic: reads the form, builds the chart with lunar-javascript and Bazi, and draws it with ECharts.

const STORAGE_KEY = "life-kline.v1"; // kept from the first version so saved data still loads
const ARRIVAL_MS = 3200; // how long a character's arrival takes, as timed in style.css
const YEARS_SHOWN = 101; // birth year through age 100
// From this age the curve fades out to nothing at the last year, so a life doesn't end at a hard edge. Forecast
// markers stop there too.
const FADE_FROM_AGE = 85;
const MIN_BIRTH_YEAR = 1901;
const MAX_BIRTH_YEAR = 2099;

const IMPACT_LABELS = {
  3: "Great +3", 2: "Good +2", 1: "A bit good +1",
  "-1": "A bit bad −1", "-2": "Bad −2", "-3": "Very bad −3",
};

// Space around the plot, in pixels. None at the sides: the curve's mountains run off both edges of the page.
const CHART_TOP = 44;
const CHART_BOTTOM = 84;
// The top of the chart is at this score, or higher when a peak (or the gray line from before) goes above it, so no
// peak is cut flat; PEAK_HEADROOM points are left above the highest one.
const CHART_MAX_SCORE = 90;
const PEAK_HEADROOM = 3;
// Points of score left under the deepest valley, for the phase summaries' strip and a gap above it.
const PHASE_STRIP_SCORE = 24;
const PHASE_STRIP_GAP = 5;
// Where a character picture touches the ground, as fractions of its size: its foot's middle, and how far up its bottom
// edge the ground comes.
const CHARACTER_FOOT = { center: 0.46, sink: 0.07 };
// Below this width the character stands under the text instead of beside it. Matches the media query in style.css.
const STACKED_SCENE_WIDTH = 820;
// The same for the night scenes (the lamp, the jewel, the mountain and the field), the widest the lamp's room gets, and
// where in each picture the thing that is placed lies, as shares of the picture: the lamp's foot and the jewel's lowest
// pearl (the jewel hangs before a round window, which the scene shows only in part); for the mountain and the field,
// the foot that stands on the curve, where the painting's light falls, how far right of the page's middle the foot
// stands on a wide page (in shares of the page's width), where it stands on a narrow page if not in the middle,
// whether it must clear the highest peak, whether it looks for a low stretch of the curve to stand on, and whether the
// text goes on the right instead of the left.
const STACKED_NIGHT_WIDTH = 1000;
const WIDEST_LAMP_SCENE = 1520;
const LAMP_FOOT = { x: 0.705, y: 0.775 };
const JEWEL_PEARL = { x: 0.402, y: 0.915 };
const STANDING_PAINTINGS = {
  mountain: { foot: { x: 0.55, y: 0.77 }, light: { x: 0.59, y: 0.3 }, right: 0.2, lift: 30 },
  field: { foot: { x: 0.5, y: 0.79 }, light: { x: 0.55, y: 0.4 }, right: 0.22, lift: 34 },
  // The sword's foot is the end of its tassel; the whole sword stays clear of the curve, so nothing hides it.
  // The sea is wider than the page, its moonlit crests at the left, so the text goes on the right.
  sea: { foot: { x: 0.48, y: 0.78 }, light: { x: 0.2, y: 0.49 }, right: 0, lift: 0, textRight: true },
  // The rain's foot is its ripples, set down on the lowest stretch of the curve nearby so the curve never hides them.
  rain: { foot: { x: 0.48, y: 0.86 }, light: { x: 0.48, y: 0.56 }, right: 0.2, lift: 20, seekValley: true },
  // The pine's foot is the top of its rock, set into the curve; its branches reach left, over the text.
  pine: { foot: { x: 0.72, y: 0.84 }, light: { x: 0.5, y: 0.12 }, right: 0.28, lift: 10, stackedX: 0.62 },
  // The vine's foot is the bottom of its stem, sunk into the curve; it climbs past a broken branch to its blossoms.
  vine: { foot: { x: 0.43, y: 0.94 }, light: { x: 0.66, y: 0.16 }, right: 0.24, lift: 10 },
  // The sun's foot is the middle of the clouds under it, set a little above the curve on a wide page.
  sun: { foot: { x: 0.5, y: 0.66 }, light: { x: 0.5, y: 0.36 }, right: 0.21, lift: 110 },
  sword: { foot: { x: 0.27, y: 0.96 }, light: { x: 0.56, y: 0.4 }, right: 0.04, lift: 30, stackedX: 0.27, clearPeaks: true },
};
// Charts narrower than this (in pixels) are on a phone and start zoomed in to this many years.
const PHONE_CHART_WIDTH = 560;
const PHONE_YEARS_SHOWN = 20;
// Phase bands narrower than this (in pixels) show no summary above them.
const MIN_PHASE_LABEL_WIDTH = 72;
// Years from this one on are the future and get forecasts.
const CURRENT_YEAR = new Date().getFullYear();
// Marker labels on the same side closer than this (in pixels, beyond their half-widths) collide.
const MIN_LABEL_GAP = 8;
// Chart text size in pixels, for the axes, phase summaries, event pins, and ✦/↳ forecast labels.
const CHART_TEXT_SIZE = 13;
// Rough width of one character in a marker label, in pixels.
const LABEL_CHAR_WIDTH = 7.2;

// Common events: picking one of these titles fills in its type, effect, and how long it lasts.
const PRESET_EVENTS = {
  "Started college": { category: "study", impact: 2, lasting: true },
  Graduated: { category: "study", impact: 2, lasting: true },
  "Failed an exam": { category: "study", impact: -2, lasting: false },
  "Got a job": { category: "career", impact: 2, lasting: true },
  "Got promoted": { category: "career", impact: 2, lasting: true },
  "Lost my job": { category: "career", impact: -3, lasting: false },
  "Started a business": { category: "career", impact: 2, lasting: true },
  "Got a raise": { category: "money", impact: 1, lasting: true },
  "Bought a home": { category: "money", impact: 2, lasting: true },
  "Lost money": { category: "money", impact: -2, lasting: false },
  "Fell in love": { category: "love", impact: 2, lasting: false },
  "Got married": { category: "love", impact: 3, lasting: true },
  "Broke up": { category: "love", impact: -2, lasting: false },
  "Had a child": { category: "family", impact: 3, lasting: true },
  "Lost a family member": { category: "family", impact: -3, lasting: true },
  "Got sick": { category: "health", impact: -2, lasting: false },
  "Recovered from an illness": { category: "health", impact: 2, lasting: false },
  "Moved to a new city": { category: "move", impact: 1, lasting: true },
  "Moved abroad": { category: "move", impact: 2, lasting: true },
  "Made a close friend": { category: "friends", impact: 1, lasting: false },
  "Fell out with a friend": { category: "friends", impact: -1, lasting: false },
};

// One-sentence, everyday explanations of Bazi terms, shown when someone hovers or taps the term.
const TERM_TIPS = {
  "Day master": "The character that stands for you: the top of your day pillar.",
  "luck cycle": "A ten-year season of your life. Each one brings its own elements.",
  "day pillar": "The pair of characters for the day you were born.",
  "Chart pattern": "Your chart's overall shape, set by the month you were born in.",
  Companion: "Your own element: friends, rivals, and yourself.",
  Resource: "The element that feeds you: learning, mentors, and support.",
  Output: "The element you feed: talent, expression, and creativity.",
  Wealth: "The element you hold back: money, rewards, and chances you can take.",
  Authority: "The element that holds you back: career, rules, and pressure.",
  clashes: "Two animals on opposite sides of the zodiac pull against each other.",
  "pairs up": "Two animals that get along join forces.",
  "team of three": "Three animals that work together and turn into one element.",
  punishment: "Three animals that rub each other the wrong way.",
};

// Wraps the first mention of each Bazi term in text with a small tip, never touching the inside
// of a tip already added.
function withTermTips(text) {
  let parts = [text];
  for (const [term, tip] of Object.entries(TERM_TIPS)) {
    const pattern = new RegExp(`\\b${term}\\b`);
    const index = parts.findIndex((part, i) => i % 2 === 0 && pattern.test(part));
    if (index < 0) continue;
    const part = parts[index];
    const match = pattern.exec(part);
    const before = part.slice(0, match.index);
    const after = part.slice(match.index + match[0].length);
    parts = [...parts.slice(0, index), before, termTip(match[0], tip), after, ...parts.slice(index + 1)];
  }
  return parts.join("");
}

function termTip(label, tip) {
  return `<span class="term" tabindex="0" data-tip="${tip}">${label}</span>`;
}

const ELEMENT_CLASS = { 木: "wood", 火: "fire", 土: "earth", 金: "metal", 水: "water" };

const state = {
  birth: null, // { date, time, hourKnown, place: { country, region, city } | null, gender }
  events: [], // { id, year, title, impact, category, lasting }
  atStart: false, // went Back to start: the page opens there, though the birthday and events are kept
  birthData: null, // computeBirthData's result for the current birth
  adjustedChart: null, // the chart re-read with the lean from past events
  strengthShift: 0,
  followUps: [],
  previousPoints: null, // the curve before the last event change, drawn as a gray line
  lastChange: "",
  editingId: null, // the event being edited in the form, if any
  justAddedId: null, // the event added last, shown first, right under the form, until the next change
  justAddedGlow: false, // whether that event still has to glow once (style.css)
  hourCandidates: null, // when the birth hour is unknown: birth data for each of the 12 hours
  hourEstimate: null, // Bazi.rectifyHour's result, once there are enough past events
  previousHourBranch: null, // the estimated hour before the last event change
  previewStem: null, // another character picked in the gallery to look at, until the user goes back to their own
  chart: null,
  timeline: [],
  points: [],
  phases: [],
  selectedYear: null,
};

const elements = {
  birthForm: document.getElementById("birth-form"),
  resultsBar: document.getElementById("results-bar"),
  inkVeil: document.getElementById("ink-veil"),
  backToStart: document.getElementById("back-to-start"),
  birthDate: document.getElementById("birth-date"),
  birthDatePick: document.getElementById("birth-date-pick"),
  birthTime: document.getElementById("birth-time"),
  birthCountry: document.getElementById("birth-country"),
  birthRegion: document.getElementById("birth-region"),
  birthCity: document.getElementById("birth-city"),
  placeSearch: document.getElementById("place-search"),
  placeResults: document.getElementById("place-results"),
  hourUnknown: document.getElementById("hour-unknown"),
  birthError: document.getElementById("birth-error"),
  results: document.getElementById("results"),
  scene: document.getElementById("scene"),
  sceneSun: document.getElementById("scene-sun"),
  characterCard: document.getElementById("character-card"),
  characterPicture: document.getElementById("character-picture"),
  characterGallery: document.getElementById("character-gallery"),
  curveLead: document.getElementById("curve-lead"),
  pillars: document.getElementById("pillars"),
  summary: document.getElementById("summary"),
  elementBars: document.getElementById("element-bars"),
  chart: document.getElementById("chart"),
  yearDetail: document.getElementById("year-detail"),
  eventForm: document.getElementById("event-form"),
  eventYear: document.getElementById("event-year"),
  eventTitle: document.getElementById("event-title"),
  eventImpact: document.getElementById("event-impact"),
  eventCategory: document.getElementById("event-category"),
  eventLasting: document.getElementById("event-lasting"),
  eventPresets: document.getElementById("event-presets"),
  changeNote: document.getElementById("change-note"),
  elementCycle: document.getElementById("element-cycle"),
  eventSubmit: document.getElementById("event-submit"),
  eventCancel: document.getElementById("event-cancel"),
  eventError: document.getElementById("event-error"),
  eventList: document.getElementById("event-list"),
  eventEmpty: document.getElementById("event-empty"),
  calibrationNote: document.getElementById("calibration-note"),
};

let chartView = null;

// ---------- Saving between visits ----------

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.birth) return saved;
  } catch {
    // Storage blocked or corrupted: start fresh.
  }
  return null;
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ birth: state.birth, events: state.events, atStart: state.atStart }));
  } catch {
    // Storage blocked (private window): the page still works, it just won't remember.
  }
}

// ---------- Bazi from lunar-javascript ----------

function computeBirthData(birth) {
  const [year, month, day] = birth.date.split("-").map(Number);
  const [hour, minute] = birth.hourKnown ? birth.time.split(":").map(Number) : [12, 0];
  const clock = { year, month, day, hour, minute };
  const place = birth.hourKnown ? findBirthPlace(birth.place) : null;
  const solar = place ? Bazi.trueSolarTime(clock, place.longitude, place.utcOffset) : clock;
  const eightChar = Solar.fromYmdHms(solar.year, solar.month, solar.day, solar.hour, solar.minute, 0)
    .getLunar()
    .getEightChar();

  const pillars = {
    year: eightChar.getYear(),
    month: eightChar.getMonth(),
    day: eightChar.getDay(),
    time: birth.hourKnown ? eightChar.getTime() : null,
  };

  const yun = eightChar.getYun(birth.gender === "male" ? 1 : 0);
  const timeline = [];
  for (const daYun of yun.getDaYun(12)) { // enough ten-year cycles to reach age 100
    const daYunGanZhi = daYun.getGanZhi() || null;
    for (const liuNian of daYun.getLiuNian()) {
      const liuNianYear = liuNian.getYear();
      if (liuNianYear < year || liuNianYear >= year + YEARS_SHOWN) continue;
      timeline.push({
        year: liuNianYear,
        age: liuNianYear - year,
        daYun: daYunGanZhi,
        liuNian: liuNian.getGanZhi(),
      });
    }
  }

  const start = yun.getStartSolar();
  return {
    chart: { ...Bazi.analyzeChart(pillars), gender: birth.gender },
    timeline,
    yunStart: { year: start.getYear(), age: start.getYear() - year, forward: yun.isForward() },
    solarTime: place ? { place, solar, clockTime: birth.time } : null,
  };
}

// When the birth hour is unknown, birth data for each of the 12 hours (时辰), so past events
// can pick the one that fits best. Each hour is read at the start of its period, by clock time.
function hourCandidates(birth) {
  return [...Bazi.HOUR_BRANCHES].map((branch, i) => ({
    branch,
    ...computeBirthData({ ...birth, hourKnown: true, time: `${String(2 * i).padStart(2, "0")}:00`, place: null }),
  }));
}

// ---------- Validation ----------

function validateBirth(birth) {
  if (!birth.date) return "Please enter your birth date as YYYY/MM/DD, for example 2004/05/12.";
  const year = Number(birth.date.slice(0, 4));
  if (year < MIN_BIRTH_YEAR || year > MAX_BIRTH_YEAR) {
    return `Birth year must be between ${MIN_BIRTH_YEAR} and ${MAX_BIRTH_YEAR}.`;
  }
  if (birth.hourKnown && !birth.time) {
    return "Please enter your birth time as HH:MM on a 24-hour clock (for example 14:30), or tick \"I don't know my birth time\".";
  }
  if (birth.hourKnown && birth.place && !findBirthPlace(birth.place)) {
    return "Please finish choosing your birth place, or set the country to \"Not listed\".";
  }
  if (!birth.gender) return "Please choose a gender (it sets the direction of your luck cycles).";
  return null;
}

function validateEvent(year, title, category) {
  const firstYear = state.timeline[0].year;
  const lastYear = state.timeline[state.timeline.length - 1].year;
  if (!Number.isInteger(year) || year < firstYear || year > lastYear) {
    return `Year must be between ${firstYear} and ${lastYear}.`;
  }
  if (!title) return "Please write what happened.";
  if (title.length > 40) return "Please keep the description under 40 characters.";
  if (!category) return "Please choose what type of event this is.";
  return null;
}

// ---------- Rendering ----------

function elementSpan(character) {
  const element = Bazi.STEM_ELEMENT[character] || branchElement(character);
  return `<span class="glyph ${ELEMENT_CLASS[element]}" title="${Bazi.ELEMENT_NAMES[element]}">${character}</span>`;
}

function branchElement(branch) {
  const map = { 子: "水", 丑: "土", 寅: "木", 卯: "木", 辰: "土", 巳: "火", 午: "火", 未: "土", 申: "金", 酉: "金", 戌: "土", 亥: "水" };
  return map[branch];
}

function renderPillars(chart, hourEstimated) {
  const columns = [
    ["Year", chart.pillars.year],
    ["Month", chart.pillars.month],
    ["Day", chart.pillars.day],
    [hourEstimated ? "Hour (est.)" : "Hour", chart.pillars.time],
  ];
  elements.pillars.innerHTML = columns
    .map(([label, pillar]) => {
      const body = pillar
        ? `${elementSpan(pillar[0])}${elementSpan(pillar[1])}<div class="pillar-name">${Bazi.ganZhiName(pillar)}</div>`
        : `<span class="glyph unknown">?</span><span class="glyph unknown">?</span><div class="pillar-name">Unknown</div>`;
      const estimated = hourEstimated && pillar === chart.pillars.time ? " estimated" : "";
      return `<div class="pillar${estimated}"><div class="pillar-label">${label}</div>${body}</div>`;
    })
    .join("");
}

function ganZhiLabel(ganZhi) {
  return `${Bazi.ganZhiName(ganZhi)} ${ganZhi}`;
}

function elementLabel(element) {
  return `${Bazi.ELEMENT_NAMES[element]} ${element}`;
}

function twoDigits(number) {
  return String(number).padStart(2, "0");
}

function solarTimeLine(solarTime) {
  if (!solarTime) return "";
  const { place, solar, clockTime } = solarTime;
  const minutes = solar.correctionMinutes;
  return `<p>True solar time: <strong>${twoDigits(solar.hour)}:${twoDigits(solar.minute)}</strong>
    (clock ${clockTime} in ${place.name}, ${minutes >= 0 ? "+" : "−"}${Math.abs(minutes)} min)</p>`;
}

function factTile(label, value, note = "") {
  return `<div class="fact-tile"><span class="fact-label">${label}</span><span class="fact-value">${value}</span>${
    note ? `<span class="hint">${note}</span>` : ""
  }</div>`;
}

function strengthLine(chart, strengthShift) {
  const percent = Math.round(chart.supportRatio * 100);
  const lean = strengthShift
    ? `; your events lean it ${strengthShift > 0 ? "stronger" : "weaker"}, from
      ${Math.round(chart.naturalSupportRatio * 100)}% to ${percent}%`
    : "";
  return `${chart.strengthLabel} (${percent}% of the chart supports it${lean})`;
}

// For an unknown birth hour: which hour the past events point to, or how many more are needed.
function hourEstimateLine() {
  if (!state.hourCandidates) return "";
  const estimate = state.hourEstimate;
  if (!estimate) {
    const pastCount = state.events.filter((e) => e.year <= CURRENT_YEAR).length;
    const missing = Bazi.MIN_RECTIFY_EVENTS - pastCount;
    return `<p>Birth hour unknown: add ${missing} more past ${missing === 1 ? "event" : "events"} and your
      events will estimate it.</p>`;
  }
  if (!estimate.clear) {
    return `<p>Birth hour unknown: your ${estimate.eventCount} past events don't point to one hour yet.
      Adding more, especially big ones, helps.</p>`;
  }
  const [best, runnerUp] = estimate.ranking;
  return `<p>Birth hour estimated from your ${estimate.eventCount} past events:
    <strong>${Bazi.hourLabel(best.candidate.branch)} ${best.candidate.branch}时</strong>.
    <span class="muted">Next most likely: ${Bazi.hourLabel(runnerUp.candidate.branch)}. This is a guess from
    your events, not your real birth time.</span></p>`;
}

// The five elements on a ring, in the order they feed each other (生), with the lines across showing
// which holds back which (克). Each shows its role for this person and whether it helps or strains them.
function renderElementCycle(chart) {
  const size = 400;
  const center = size / 2;
  const ringRadius = 118;
  const nodeRadius = 34;
  const roleRadius = ringRadius + nodeRadius + 14;
  const order = Bazi.ELEMENTS; // 木 火 土 金 水: each feeds the next
  const position = (i, radius) => {
    const angle = (-90 + i * 72) * (Math.PI / 180);
    return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)];
  };
  // A line from one node's edge to another's, so arrowheads stop at the circle.
  const edge = (from, to, cls) => {
    const [x1, y1] = position(from, ringRadius);
    const [x2, y2] = position(to, ringRadius);
    const length = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / length;
    const uy = (y2 - y1) / length;
    const gap = nodeRadius + 4;
    return `<line class="${cls}" x1="${x1 + ux * gap}" y1="${y1 + uy * gap}" x2="${x2 - ux * gap}" y2="${y2 - uy * gap}"
      marker-end="url(#${cls}-arrow)" />`;
  };

  const feeds = order.map((_, i) => edge(i, (i + 1) % 5, "feeds")).join("");
  const controls = order.map((_, i) => edge(i, (i + 2) % 5, "controls")).join("");
  const nodes = order
    .map((element, i) => {
      const [x, y] = position(i, ringRadius);
      const [rx, ry] = position(i, roleRadius);
      // Labels beside the ring grow away from it, so they never cover a circle.
      const anchor = rx < center - 10 ? "end" : rx > center + 10 ? "start" : "middle";
      // The label above the top circle is lifted so its second line clears the circle.
      const lift = ry < center - ringRadius ? 14 : 0;
      const group = Bazi.relationTo(chart.dayElement, element);
      const role = group === "same" ? "You" : Bazi.GROUP_NAMES[group];
      const feeling = Bazi.elementFeeling(chart, element);
      return `<g class="cycle-node ${feeling}">
        <circle cx="${x}" cy="${y}" r="${nodeRadius}" style="fill: var(--${ELEMENT_CLASS[element]})" />
        <text x="${x}" y="${y - 3}" class="node-name">${Bazi.ELEMENT_NAMES[element]}</text>
        <text x="${x}" y="${y + 14}" class="node-zh">${element}</text>
        <text x="${rx}" y="${ry - 2 - lift}" class="node-role" text-anchor="${anchor}">${role}</text>
        <text x="${rx}" y="${ry + 14 - lift}" class="node-feeling" text-anchor="${anchor}">${
          feeling === "helps" ? "helps you" : feeling === "strains" ? "strains you" : "neutral"
        }</text>
      </g>`;
    })
    .join("");

  elements.elementCycle.innerHTML = `
    <svg viewBox="-60 -24 ${size + 120} ${size + 34}" role="img"
      aria-label="The five elements: each feeds the next around the ring and holds back the one two steps on">
      <defs>
        <marker id="feeds-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" class="feeds-head" />
        </marker>
        <marker id="controls-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" class="controls-head" />
        </marker>
      </defs>
      ${controls}${feeds}${nodes}
    </svg>`;
}

function renderSummary(chart, yunStart, solarTime, strengthShift) {
  renderElementCycle(chart);
  const favorable = chart.favorable
    .map((e) => `<span class="chip ${ELEMENT_CLASS[e]}">${elementLabel(e)}</span>`)
    .join("");
  const climate = chart.climate
    ? factTile(
        termTip(`Born in ${chart.climate.season}`, "A chart born in a cold or hot season wants the opposite to balance it."),
        `needs ${elementLabel(chart.climate.element)}`,
      )
    : "";
  elements.summary.innerHTML = `
    <div class="fact-tiles">
      ${factTile(termTip("You are", TERM_TIPS["Day master"]), `<strong>${Bazi.stemName(chart.dayStem)} ${chart.dayStem}</strong>`, strengthLine(chart, strengthShift))}
      ${factTile(termTip("Helps you", "Years rich in these elements score higher on your curve."), favorable || "close to balanced")}
      ${factTile(termTip("Pattern", TERM_TIPS["Chart pattern"]), `<strong>${chart.pattern.en} ${chart.pattern.zh}</strong>`, `about ${chart.pattern.meaning}`)}
      ${climate}
      ${factTile(termTip("Luck cycles", TERM_TIPS["luck cycle"]), `from age <strong>${yunStart.age}</strong> (${yunStart.year})`, `running ${yunStart.forward ? "forward" : "backward"}, the shaded bands on your curve`)}
    </div>
    ${solarTimeLine(solarTime)}
    ${hourEstimateLine()}`;

  const total = Bazi.ELEMENTS.reduce((sum, e) => sum + chart.strength[e], 0);
  elements.elementBars.innerHTML = Bazi.ELEMENTS.map((e) => {
    const percent = Math.round((chart.strength[e] / total) * 100);
    return `<div class="bar-row"><span>${elementLabel(e)}</span>
      <div class="bar"><div class="bar-fill ${ELEMENT_CLASS[e]}" style="width:${percent}%"></div></div>
      <span class="bar-value">${percent}%</span></div>`;
  }).join("");
}

// A painting fills its gallery card like an illustration, running off the card's edges.
function galleryPicture(stem) {
  const painting = Characters.PAINTINGS[stem];
  if (!painting) return Characters.picture(stem);
  const { file, width, left, top } = painting.card;
  const picture = file ? `<img src="${file}" alt="" />` : Characters.picture(stem);
  return `<div class="card-art" style="--width: ${width}%; --left: ${left}%; --top: ${top}%">${picture}</div>`;
}

// The stem whose character the scene shows: the user's own, or one picked in the gallery to look at.
function shownStem() {
  return state.previewStem ?? state.chart.dayStem;
}

// The character is the day master's traditional image, so it never changes; only the line about
// how strong it is follows the chart. Another character picked in the gallery is shown the same way, without that line.
function renderCharacter(chart) {
  const yours = Characters.forChart(chart);
  const previewing = state.previewStem !== null && state.previewStem !== yours.stem;
  const character = previewing ? { stem: state.previewStem, ...Characters.PROFILES[state.previewStem] } : yours;
  elements.characterCard.innerHTML = `
    ${previewing ? `<p class="preview-note">Looking at another character.
      <button type="button" class="link-button" id="back-to-yours">Back to yours, ${yours.name}</button></p>` : ""}
    <p class="character-zh" lang="zh">${character.baziName}</p>
    <h3 class="character-name">${character.name}</h3>
    <p class="character-tagline">${character.tagline}</p>
    <ul class="character-traits">${character.traits.map((trait) => `<li>${trait}</li>`).join("")}</ul>
    <dl class="character-facts">
      <dt>${previewing ? "Its gift" : "Your gift"}</dt><dd>${character.gift}</dd>
      <dt>Watch out for</dt><dd>${character.watch}</dd>
      ${previewing ? "" : `<dt>In your chart</dt><dd>${character.strengthNote}</dd>`}
    </dl>
    <p class="hint">${Bazi.stemName(character.stem)}, one of ten. In Chinese tradition, the day you were born gives you
      one of ten images from nature.</p>`;
  document.getElementById("back-to-yours")?.addEventListener("click", () => showCharacter(null));
  const painting = Characters.PAINTINGS[character.stem];
  elements.characterPicture.innerHTML = Characters.picture(character.stem, character.name);
  // The same file shapes the light that style.css lays over the painting.
  const image = elements.characterPicture.querySelector("img");
  elements.characterPicture.style.setProperty("--art", image ? `url("${image.src}")` : "none");
  // A painting stands on the mountains; the older code-drawn pictures rise behind them like a moon.
  elements.characterPicture.classList.toggle("moon", !painting);
  elements.scene.dataset.layout = painting ? painting.layout : "moon";
  elements.sceneSun.hidden = !painting || Boolean(painting.night); // these bring their own light
  // A dark painting fills the scene itself, so it has no hills or glow of the site's own around it.
  elements.scene.toggleAttribute("data-night", Boolean(painting?.night));
  applyPalette(character.stem);
  elements.characterGallery.innerHTML = Characters.STEMS.map(
    (stem) => `<li class="${stem === yours.stem ? "yours" : ""}"><button type="button" class="gallery-pick"
      data-stem="${stem}" aria-pressed="${stem === character.stem}">
      <span class="character-picture">${galleryPicture(stem)}</span>
      <strong>${Characters.PROFILES[stem].name}</strong>
      <span class="gallery-zh" lang="zh">${Characters.PROFILES[stem].baziName}</span>
      <span class="hint">${stem === yours.stem ? "You" : Characters.PROFILES[stem].tagline}</span></button></li>`,
  ).join("");
  elements.curveLead.textContent =
    "These mountains are your own ups and downs, from birth to 100. It's a game, not a prediction: nothing here decides your future.";
}

// A style.css color. The character's own colors are read as applyPalette() set them, not as they are on screen, since
// those may still be easing in from the last character's.
function cssVar(name) {
  const target = document.documentElement.style.getPropertyValue(name);
  return (target || getComputedStyle(elements.scene).getPropertyValue(name)).trim();
}

function phaseStripTop() {
  return Math.min(...state.points.map((p) => p.score)) - PHASE_STRIP_GAP;
}

function chartMinScore() {
  return phaseStripTop() - PHASE_STRIP_SCORE;
}

function chartMaxScore() {
  const scores = [...state.points, ...(state.previousPoints ?? [])].map((p) => p.score);
  return Math.max(CHART_MAX_SCORE, Math.ceil(Math.max(...scores)) + PEAK_HEADROOM);
}

// A color gradient fixed to the chart's height rather than the curve's: `stops` are [score, color] pairs.
function scoreGradient(stops) {
  const plotHeight = elements.chart.clientHeight - CHART_TOP - CHART_BOTTOM;
  const scoreRange = chartMaxScore() - chartMinScore();
  return new echarts.graphic.LinearGradient(
    0, CHART_TOP, 0, CHART_TOP + plotHeight,
    stops.map(([score, color]) => ({ offset: (chartMaxScore() - score) / scoreRange, color })),
    true,
  );
}

// The wheel scrolls the page even over the curve, so ECharts never sees it. With Ctrl held, which is also what a
// trackpad pinch sends, it zooms the curve around the pointer: spreading the fingers or scrolling up zooms in.
const MIN_ZOOM_SPAN = 8; // percent of the curve: about eight years
function zoomCurveByWheel(event) {
  event.stopPropagation();
  if (!event.ctrlKey) return;
  event.preventDefault(); // not the browser's own page zoom
  const { start, end } = chartView.getOption().dataZoom[0];
  const step = Math.max(-30, Math.min(30, event.deltaY));
  const span = Math.max(MIN_ZOOM_SPAN, Math.min(100, (end - start) * Math.exp(step * 0.01)));
  const box = elements.chart.getBoundingClientRect();
  const anchor = start + ((event.clientX - box.left) / box.width) * (end - start);
  const ratio = span / (end - start);
  const newStart = Math.max(0, Math.min(100 - span, anchor - (anchor - start) * ratio));
  chartView.dispatchAction({ type: "dataZoom", start: newStart, end: newStart + span });
}

function renderChart() {
  if (!chartView) {
    chartView = echarts.init(elements.chart);
    elements.chart.addEventListener("wheel", zoomCurveByWheel, { capture: true });
    bindChartClicks();
    bindChartKeys();
    chartView.on("datazoom", () => {
      chartView.setOption({ series: [{}, { markArea: phaseMarkArea(), markPoint: { data: chartMarkPoints() } }] });
      fadeCurveEnd();
    });
  }
  const points = state.points;
  const scores = points.map((p) => p.score);
  const good = cssVar("--good");
  const hard = cssVar("--hard");
  const ground = cssVar("--ground");
  const onGround = cssVar("--on-ground");
  const onGroundFaint = cssVar("--on-ground-faint");
  const zoom = startingZoom();
  chartView.setOption(
    {
      animation: true,
      textStyle: { fontFamily: cssVar("--font"), fontWeight: 400 },
      grid: { left: 0, right: 0, top: CHART_TOP, bottom: CHART_BOTTOM },
      tooltip: {
        trigger: "axis",
        confine: true,
        formatter: (params) => {
          const point = points[params[0].dataIndex];
          const eventLines = point.events
            .map((e) => `<br>📌 ${escapeHtml(e.title)} (${IMPACT_LABELS[e.impact]})`)
            .join("");
          return `<strong>${point.year} · age ${point.age}</strong><br>
            Score ${point.score} (${formatChange(point.change)})${eventLines}`;
        },
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: points.map((p) => String(p.year)),
        // Work the age out from the year: after zooming, the label index no longer matches the data index.
        axisLabel: {
          color: onGround,
          fontSize: CHART_TEXT_SIZE,
          alignMinLabel: "left",
          showMaxLabel: false,
          formatter: (value) => `${value}\nage ${Number(value) - points[0].year}`,
        },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      yAxis: { show: false, min: chartMinScore(), max: chartMaxScore() },
      dataZoom: [
        { type: "inside", filterMode: "none", ...zoom },
        {
          type: "slider",
          filterMode: "none", // keep the points past the edges, so the mountains run off the page when zoomed in
          left: 24,
          right: 24,
          height: 18,
          bottom: 10,
          showDetail: false,
          borderColor: "transparent",
          backgroundColor: cssVar("--ground-deep"),
          fillerColor: onGroundFaint,
          dataBackground: { lineStyle: { color: onGroundFaint }, areaStyle: { color: "transparent" } },
          selectedDataBackground: { lineStyle: { color: onGround }, areaStyle: { color: "transparent" } },
          handleStyle: { color: onGround, borderColor: onGround },
          moveHandleStyle: { color: onGroundFaint },
          emphasis: { handleStyle: { borderColor: onGround }, moveHandleStyle: { color: onGround } },
          ...zoom,
        },
      ],
      series: [
        // Below 50 the dip down to the curve is filled, so a harder stretch shows as a valley.
        {
          name: "Valleys",
          type: "line",
          z: 0,
          data: scores,
          smooth: 0.4,
          symbol: "none",
          silent: true,
          tooltip: { show: false },
          lineStyle: { width: 0 },
          areaStyle: {
            origin: 50,
            opacity: 1,
            color: scoreGradient([[chartMaxScore(), "transparent"], [50, "transparent"], [50, cssVar("--valley")], [chartMinScore(), cssVar("--valley")]]),
          },
        },
        {
          name: "Life",
          type: "line",
          z: 0, // behind the phase strips
          data: scores,
          smooth: 0.4,
          symbol: "circle",
          symbolSize: 5,
          showSymbol: false,
          lineStyle: { width: 3, color: scoreGradient([[chartMaxScore(), good], [50, good], [50, hard], [chartMinScore(), hard]]) },
          itemStyle: { color: onGround },
          areaStyle: {
            origin: "start",
            opacity: 1,
            color: scoreGradient([[78, cssVar("--peak")], [50, cssVar("--slope")], [phaseStripTop() + PHASE_STRIP_GAP, ground], [chartMinScore(), ground]]),
          },
          markLine: {
            silent: true,
            symbol: "none",
            data: [{ yAxis: 50 }],
            lineStyle: { color: onGround, opacity: 0.55, type: "dashed", width: 1 },
            label: { show: false },
          },
          // A full redraw resets the zoom, so lay the labels out for the starting view.
          markPoint: { data: chartMarkPoints(zoom) },
          markArea: phaseMarkArea(zoom),
        },
        ...(state.previousPoints
          ? [
              {
                name: "Before",
                type: "line",
                data: state.previousPoints.map((p) => p.score),
                smooth: 0.4,
                symbol: "none",
                silent: true,
                tooltip: { show: false },
                z: 3,
                lineStyle: { width: 1.5, type: "dashed", color: cssVar("--text-muted"), opacity: 0.9 },
              },
            ]
          : []),
      ],
    },
    true,
  );
  fadeCurveEnd();
  placeCharacter();
}

// Where on the chart the late years fade out (style.css masks it from --fade-from to --fade-to), so that it follows
// zooming: when the last years are off to the right, nothing fades.
function fadeCurveEnd() {
  const fadeIndex = state.points.findIndex((p) => p.age >= FADE_FROM_AGE);
  const x = (index) => chartView.convertToPixel({ seriesIndex: 1 }, [index, 50])[0];
  elements.chart.style.setProperty("--fade-from", `${Math.round(x(fadeIndex))}px`);
  elements.chart.style.setProperty("--fade-to", `${Math.round(x(state.points.length - 1))}px`);
}

// Where the curve's middle line (a score of 50) lies, in pixels from the scene's top.
function curveMiddle() {
  const sceneTop = elements.scene.getBoundingClientRect().top;
  const chartTop = elements.chart.getBoundingClientRect().top;
  return chartTop - sceneTop + chartView.convertToPixel({ seriesIndex: 1 }, [0, 50])[1];
}

// The lamp's picture is the whole night room: its desk lies just above the curve's middle line, beside the text on a wide
// page, and below it with the lamp in the middle on a narrow one.
function placeLamp() {
  const picture = elements.characterPicture;
  elements.scene.dataset.stand = "right";
  const middle = curveMiddle();
  const pageWidth = elements.scene.clientWidth;
  const stacked = pageWidth < STACKED_NIGHT_WIDTH;
  const width = picture.clientWidth;
  const right = Math.min(pageWidth, pageWidth / 2 + WIDEST_LAMP_SCENE / 2);
  const left = stacked ? pageWidth / 2 - width * LAMP_FOOT.x : right - width;
  const top = middle - (stacked ? 62 : 138) - picture.clientHeight * LAMP_FOOT.y;
  picture.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

// The height in the scene of the curve's highest point within `reach` pixels of `x`.
function peakNear(x, reach) {
  const near = state.points.filter((p, i) => Math.abs(chartView.convertToPixel({ seriesIndex: 1 }, [i, p.score])[0] - x) < reach);
  const top = Math.max(...near.map((p) => p.score));
  return curveMiddle() + chartView.convertToPixel({ seriesIndex: 1 }, [0, top])[1] -
    chartView.convertToPixel({ seriesIndex: 1 }, [0, 50])[1];
}

// Where within `span` pixels of `x` the curve stays lowest over `reach` pixels either side.
function lowestStretch(x, span, reach) {
  let best = x;
  for (let candidate = x - span; candidate <= x + span; candidate += 12) {
    if (peakNear(candidate, reach) > peakNear(best, reach)) best = candidate;
  }
  return best;
}

// The height of the curve's highest peak in the scene, in pixels from its top.
function highestPeak() {
  const highestScore = Math.max(...state.points.map((p) => p.score));
  return curveMiddle() + chartView.convertToPixel({ seriesIndex: 1 }, [0, highestScore])[1] -
    chartView.convertToPixel({ seriesIndex: 1 }, [0, 50])[1];
}

// Hangs the jewel's pearls above the mountains, clear of the highest peak: right of the text on a wide page, below it
// on a narrow one. The scene's warm light, in style.css, follows the blossom.
function placeJewel() {
  const picture = elements.characterPicture;
  elements.scene.dataset.stand = "right";
  const middle = curveMiddle();
  const highest = highestPeak();
  const pageWidth = elements.scene.clientWidth;
  const stacked = pageWidth < STACKED_NIGHT_WIDTH;
  const pearlX = stacked ? pageWidth * 0.36 : pageWidth / 2 + Math.min(pageWidth, 1160) * 0.12;
  const left = pearlX - picture.clientWidth * JEWEL_PEARL.x;
  const top = Math.min(middle - (stacked ? 24 : 70), highest - (stacked ? 20 : 40)) - picture.clientHeight * JEWEL_PEARL.y;
  picture.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  elements.scene.style.setProperty("--light-x", `${Math.round(pearlX)}px`);
  elements.scene.style.setProperty("--light-y", `${Math.round(top + picture.clientHeight * 0.3)}px`);
}

// Stands a mountain's, a field's or a sword's foot on the curve's middle line (or above its highest peak), so the curve
// runs along its foot: right of the text on a wide page, below it on a narrow one. The scene's warm light, in
// style.css, follows the painting's own light. It never rises past the top of the scene.
function placeStanding({ foot, light, right, lift, stackedX = 0.5, clearPeaks = false, seekValley = false, textRight = false }) {
  const picture = elements.characterPicture;
  elements.scene.dataset.stand = textRight ? "left" : "right";
  const middle = curveMiddle();
  elements.scene.style.setProperty("--curve-y", `${Math.round(middle)}px`);
  const pageWidth = elements.scene.clientWidth;
  const stacked = pageWidth < STACKED_NIGHT_WIDTH;
  let footX = stacked ? pageWidth * stackedX : pageWidth / 2 + Math.min(pageWidth, 1160) * right;
  let ground = middle - (stacked ? 10 : lift);
  if (clearPeaks) ground = Math.min(ground, highestPeak() - 16);
  if (seekValley) {
    footX = lowestStretch(footX, stacked ? 0 : Math.min(pageWidth, 1160) * 0.14, picture.clientWidth * 0.18);
    ground = Math.min(ground, peakNear(footX, picture.clientWidth * 0.18) - 12);
  }
  const left = footX - picture.clientWidth * foot.x;
  // A painting that seeks a valley may rise a little past the scene's top, where its top edge fades out anyway.
  const top = Math.max(seekValley ? -40 : 30, ground - picture.clientHeight * foot.y);
  picture.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  elements.scene.style.setProperty("--light-x", `${Math.round(left + picture.clientWidth * light.x)}px`);
  elements.scene.style.setProperty("--light-y", `${Math.round(top + picture.clientHeight * light.y)}px`);
}

// Stands the character at the current year of the starting view, on the other side of the page from the text. It is
// part of the scene, so zooming the curve leaves it alone: its foot reaches the deepest valley, whichever years show.
function placeCharacter() {
  const picture = elements.characterPicture;
  if (elements.scene.dataset.layout === "lamp") {
    placeLamp();
    return;
  }
  if (elements.scene.dataset.layout === "jewel") {
    placeJewel();
    return;
  }
  if (STANDING_PAINTINGS[elements.scene.dataset.layout]) {
    placeStanding(STANDING_PAINTINGS[elements.scene.dataset.layout]);
    return;
  }
  const firstYear = state.points[0].year;
  const index = Math.min(Math.max(CURRENT_YEAR - firstYear, 0), state.points.length - 1);
  elements.scene.dataset.stand = index <= (state.points.length - 1) / 2 ? "left" : "right";

  const scene = elements.scene.getBoundingClientRect();
  const chart = elements.chart.getBoundingClientRect();
  const text = elements.characterCard.getBoundingClientRect();
  const width = picture.clientWidth;
  const height = picture.clientHeight;
  const lowestScore = Math.min(...state.points.map((p) => p.score));
  const lowest = chartView.convertToPixel({ seriesIndex: 1 }, [index, lowestScore])[1];

  let center = chartView.convertToPixel({ seriesIndex: 1 }, [index, 50])[0];
  const stacked = chart.width < STACKED_SCENE_WIDTH;
  const margin = width * 0.5;
  let least = margin;
  let most = chart.width - margin;
  if (!stacked && elements.scene.dataset.stand === "left") most = Math.min(most, text.left - chart.left - margin * 0.92);
  if (!stacked && elements.scene.dataset.stand === "right") least = Math.max(least, text.right - chart.left + margin);
  center = Math.min(Math.max(center, least), most);

  const left = center - width * CHARACTER_FOOT.center;
  const bottom = chart.top - scene.top + lowest + height * CHARACTER_FOOT.sink;
  elements.scene.style.setProperty("--sun-x", `${Math.round(center)}px`);
  picture.style.transform = `translate(${Math.round(left)}px, ${Math.round(bottom - height)}px)`;
}

// On a phone, a century squeezed into the screen flattens the curve, so start on about 20 years
// around the person's current age; the slider or a pinch shows the rest. Wider screens show it all.
function startingZoom() {
  if (elements.chart.clientWidth >= PHONE_CHART_WIDTH) return { start: 0, end: 100 };
  const lastIndex = state.points.length - 1;
  const firstIndex = Math.min(Math.max(0, CURRENT_YEAR - state.points[0].year - 5), lastIndex - PHONE_YEARS_SHOWN);
  return {
    start: (firstIndex / lastIndex) * 100,
    end: ((firstIndex + PHONE_YEARS_SHOWN) / lastIndex) * 100,
  };
}

function pixelsPerYear(zoom) {
  const visibleYears = Math.max(1, (state.points.length * (zoom.end - zoom.start)) / 100);
  return elements.chart.clientWidth / visibleYears;
}

// Alternating strips at the foot of the mountains, one per luck-cycle phase, each with its summary phrase in English
// and the Chinese idiom below it, wrapped to fit.
function phaseMarkArea(zoom = chartView.getOption().dataZoom[0]) {
  const yearWidth = pixelsPerYear(zoom);
  const lastIndex = state.points.length - 1;
  const firstYear = state.points[0].year;
  // Only whole years inside the view: a year half past the edge would pull a summary partly off the chart.
  const firstVisibleYear = firstYear + Math.ceil((lastIndex * zoom.start) / 100);
  const lastVisibleYear = firstYear + Math.floor((lastIndex * zoom.end) / 100);

  // A band cut off by the chart's edge is drawn only for its visible years, so its summary is
  // centered over what shows instead of spilling onto the next band.
  const data = state.phases.flatMap((phase, i) => {
    const startYear = Math.max(phase.startYear, firstVisibleYear);
    const endYear = Math.min(phase.endYear, lastVisibleYear);
    if (startYear > endYear) return [];
    // A band cut off by an edge ends right at that edge, so its summary gets only the width actually drawn.
    const cutByEdge = phase.startYear < firstVisibleYear || phase.endYear > lastVisibleYear;
    const bandWidth = (endYear - startYear + (cutByEdge ? 0 : 1)) * yearWidth;
    return [
      [
        {
          name: `${phase.phrase.en}\n${phase.phrase.zh}`,
          xAxis: String(startYear),
          yAxis: phaseStripTop(),
          itemStyle: { color: i % 2 === 0 ? cssVar("--ground-deep") : "transparent" },
          // Too narrow a sliver would show only a stray letter, so it gets no summary.
          label: { show: bandWidth >= MIN_PHASE_LABEL_WIDTH, width: Math.max(0, bandWidth - 4) },
        },
        { xAxis: String(endYear), yAxis: chartMinScore() },
      ],
    ];
  });

  return {
    silent: true,
    data,
    label: {
      position: "inside",
      color: cssVar("--on-ground"),
      fontSize: CHART_TEXT_SIZE,
      lineHeight: 17,
      overflow: "break", // a long summary takes a second line rather than losing its end
    },
  };
}

function inPhase(phase, year) {
  return year >= phase.startYear && year <= phase.endYear;
}

function groupByYear(items) {
  const groups = new Map();
  for (const item of items) groups.set(item.year, [...(groups.get(item.year) || []), item]);
  return groups;
}

function shortTitle(title) {
  return title.length > 12 ? title.slice(0, 12) + "…" : title;
}

function withMore(text, count) {
  return count > 1 ? `${text} +${count - 1} more` : text;
}

// On a small plate, so it stays readable over the sky, the mountains, or the character.
function markerLabel(position) {
  return {
    position,
    distance: 7,
    fontSize: CHART_TEXT_SIZE,
    color: cssVar("--text"),
    backgroundColor: cssVar("--card"),
    padding: [3, 6],
    borderRadius: 4,
  };
}

// One pin per year with the user's events, colored by their combined effect.
function eventPin(year, events) {
  const point = state.points.find((p) => p.year === year);
  const total = events.reduce((sum, e) => sum + e.impact, 0);
  const isGood = total > 0 || (total === 0 && events[0].impact > 0);
  return {
    year,
    side: isGood ? "top" : "bottom",
    text: withMore(shortTitle(events[0].title), events.length),
    item: {
      name: events.map((e) => e.title).join(", "),
      coord: [String(year), point.score],
      symbol: "pin",
      symbolSize: 28,
      symbolRotate: isGood ? 0 : 180,
      symbolOffset: [0, isGood ? "-50%" : "50%"],
      itemStyle: { color: cssVar(isGood ? "--good" : "--hard") },
      label: markerLabel(isGood ? "top" : "bottom"),
    },
  };
}

function forecastDiamond(point, text) {
  const side = point.change >= 0 ? "top" : "bottom";
  return {
    year: point.year,
    side,
    text,
    item: {
      name: "forecast",
      coord: [String(point.year), point.score],
      symbol: "diamond",
      symbolSize: 11,
      itemStyle: { color: cssVar("--accent"), borderColor: cssVar("--card"), borderWidth: 1 },
      label: markerLabel(side),
    },
  };
}

// Markers on the curve, most important first: the user's events (one pin per year), forecasts
// that follow from them (↳), then each phase's key year (✦). A year gets only one marker. A
// label that would run into a more important one on the same side is hidden until hover or zoom.
function chartMarkPoints(zoom = chartView.getOption().dataZoom[0]) {
  const marks = [];
  const eventsByYear = groupByYear(state.events);
  for (const [year, events] of eventsByYear) marks.push(eventPin(year, events));

  const followUpsByYear = groupByYear(state.followUps.filter((f) => !eventsByYear.has(f.year)));
  for (const [year, followUps] of followUpsByYear) {
    const point = state.points.find((p) => p.year === year);
    marks.push(forecastDiamond(point, withMore(`↳ ${followUps[0].short}`, followUps.length)));
  }

  const phaseHasFollowUp = (point) =>
    state.followUps.some((f) => state.phases.some((ph) => inPhase(ph, f.year) && inPhase(ph, point.year)));
  for (const point of Bazi.keyFutureYears(state.points, state.phases, CURRENT_YEAR)) {
    if (point.age >= FADE_FROM_AGE) continue; // lost in the fading end
    if (phaseHasFollowUp(point) || followUpsByYear.has(point.year)) continue;
    marks.push(forecastDiamond(point, `✦ ${Bazi.predictYear(point).short}`));
  }

  const yearWidth = pixelsPerYear(zoom);
  const lastIndex = state.points.length - 1;
  const firstVisible = (lastIndex * zoom.start) / 100;
  const lastVisible = (lastIndex * zoom.end) / 100;
  const firstYear = state.points[0].year;
  const shown = [];
  for (const mark of marks) {
    const width = mark.text.length * LABEL_CHAR_WIDTH;
    const index = mark.year - firstYear;
    const x = index * yearWidth;
    // A label centered on a marker near the chart's edge would be cut off, so it runs inward instead.
    const roomLeft = (index - firstVisible) * yearWidth;
    const roomRight = (lastVisible - index) * yearWidth;
    let align = "center";
    let from = x - width / 2;
    if (width / 2 > roomRight) {
      align = "right";
      from = x - width;
    } else if (width / 2 > roomLeft) {
      align = "left";
      from = x;
    }
    const to = from + width;
    const collides = shown.some(
      (other) => other.side === mark.side && from < other.to + MIN_LABEL_GAP && other.from < to + MIN_LABEL_GAP,
    );
    mark.item.label.show = !collides;
    mark.item.label.align = align;
    mark.item.label.formatter = mark.text;
    mark.item.emphasis = { label: { show: true } };
    if (!collides) shown.push({ side: mark.side, from, to });
  }
  return marks.map((mark) => mark.item);
}

function formatChange(change) {
  if (change > 0) return `▲ ${change}`;
  if (change < 0) return `▼ ${Math.abs(change)}`;
  return "no change";
}

// Clicking anywhere in a year's column selects that year.
// The keyboard can read the curve too: left and right step through the years, starting from this year, and Enter
// jumps down to the year's explanation, as a tap does.
function bindChartKeys() {
  elements.chart.addEventListener("keydown", (event) => {
    if (!state.points.length) return;
    if (event.key === "Enter") {
      if (state.selectedYear === null) state.selectedYear = CURRENT_YEAR;
      showYearDetail();
      return;
    }
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const first = state.points[0].year;
    const last = state.points[state.points.length - 1].year;
    const year = state.selectedYear === null ? CURRENT_YEAR : state.selectedYear + step;
    state.selectedYear = Math.max(first, Math.min(last, year));
    showYearOnCurve(state.selectedYear - first);
    renderYearDetail();
  });
}

// Moves the view so the year at this index is on screen, and shows its tip, as hovering does.
function showYearOnCurve(index) {
  const lastIndex = state.points.length - 1;
  const { start, end } = chartView.getOption().dataZoom[0];
  const at = (index / lastIndex) * 100;
  if (at < start || at > end) {
    const span = end - start;
    const newStart = Math.max(0, Math.min(100 - span, at - span / 2));
    chartView.dispatchAction({ type: "dataZoom", start: newStart, end: newStart + span });
  }
  chartView.dispatchAction({ type: "showTip", seriesIndex: 0, dataIndex: index });
}

function bindChartClicks() {
  chartView.getZr().on("click", (params) => {
    const pixel = [params.offsetX, params.offsetY];
    if (!chartView.containPixel("grid", pixel)) return;
    const index = chartView.convertFromPixel({ seriesIndex: 0 }, pixel)[0];
    const point = state.points[index];
    if (!point) return;
    state.selectedYear = point.year;
    showYearDetail();
  });
}

// Opens the chosen year's explanation where it can be seen: the page glides down to it first, and its steps play once
// it is there. If it is already in view, it simply plays.
function showYearDetail() {
  const top = elements.yearDetail.getBoundingClientRect().top;
  if (top >= 0 && top < innerHeight * 0.5) {
    renderYearDetail();
    return;
  }
  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    window.removeEventListener("scrollend", show);
    renderYearDetail();
  };
  window.addEventListener("scrollend", show);
  setTimeout(show, 1000); // in case the browser never says the scroll ended
  elements.yearDetail.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderYearDetail() {
  const point = state.points.find((p) => p.year === state.selectedYear);
  if (!point) {
    elements.yearDetail.innerHTML = `<p class="muted">Tap any year on the curve to read about it.</p>`;
    return;
  }
  const eventItems = point.events
    .map((e) => `<li>📌 ${escapeHtml(e.title)} (${eventDescription(e)})</li>`)
    .join("");
  elements.yearDetail.innerHTML = `
    <h3>${point.year} · age ${point.age}</h3>
    <p class="muted">Score ${point.score} (${formatChange(point.change)}) ·
      year pillar ${ganZhiLabel(point.liuNian)} · luck cycle ${point.daYun ? ganZhiLabel(point.daYun) : "not started yet"}</p>
    ${phaseLine(point)}
    ${forecastLine(point)}
    ${yearExplanation(point)}
    ${eventItems ? `<ul class="detail-events">${eventItems}</ul>` : ""}
    <button type="button" class="link-button" id="add-event-here">Add an event in this year</button>`;
  document.getElementById("add-event-here").addEventListener("click", () => {
    elements.eventYear.value = point.year;
    elements.eventTitle.focus();
  });
}

// Why this year scores what it does, one plain-English line per cause with its points. Under each line a bar on a
// 0–100 scale moves the score from where the line before left it, so the year is built up step by step from 50; the
// steps arrive one after another each time a year is opened.
function yearExplanation(point) {
  const { lines, summary } = Bazi.explainYear(state.adjustedChart, point);
  let running = 50;
  const steps = lines.map((line, index) => {
    const from = running;
    running = Math.min(Math.max(running + line.points, 0), 100);
    const direction = line.points > 0 ? "up" : line.points < 0 ? "down" : "";
    return `<li style="--step: ${index + 1}">
        <span class="explain-text">${withTermTips(line.text)}</span>
        <span class="explain-points ${direction}">${line.points ? signed(line.points) : "±0"}</span>
        <span class="explain-track" aria-hidden="true"><span class="explain-bar ${direction}"
          style="--from: ${Math.min(from, running)}%; --size: ${Math.abs(running - from)}%"></span></span>
      </li>`;
  });
  return `<div class="year-explain">
    <p class="explain-title">Why ${point.year} looks like this</p>
    <ul>
      <li class="explain-start"><span class="explain-text">Every year starts at the middle.</span>
        <span class="explain-points">50</span>
        <span class="explain-track" aria-hidden="true"><span class="explain-dot" style="--at: 50%"></span></span></li>
      ${steps.join("")}
      <li class="explain-total" style="--step: ${lines.length + 1}"><span class="explain-text">This year's score</span>
        <span class="explain-points">${point.score}</span>
        <span class="explain-track" aria-hidden="true"><span class="explain-dot" style="--at: ${point.score}%"></span></span></li>
    </ul>
    <p>${summary}</p>
  </div>`;
}

function forecastLine(point) {
  if (point.year < CURRENT_YEAR) return "";
  const followUps = state.followUps
    .filter((f) => f.year === point.year)
    .map(
      (f) => `<p class="forecast"><span class="forecast-label">↳ ${f.short}.</span> ${f.text}
        <span class="muted">Follows from "${escapeHtml(f.event.title)}" (${f.event.year}).</span></p>`,
    )
    .join("");
  const forecast = Bazi.predictYear(point);
  return `${followUps}<p class="forecast"><span class="forecast-label">✦ Forecast: ${forecast.short}.</span> ${forecast.text}
    <span class="muted">Just for fun, not a prediction.</span></p>`;
}

function phaseLine(point) {
  const phase = state.phases.find((p) => point.year >= p.startYear && point.year <= p.endYear);
  if (!phase) return "";
  return `<p class="phase-line"><strong>${phase.phrase.en} ${phase.phrase.zh}</strong>
    <span class="muted">· ages ${phase.startAge}–${phase.endAge} (${phase.startYear}–${phase.endYear}),
    average score ${phase.averageScore}</span></p>`;
}

function eventDescription(event) {
  const category = Bazi.EVENT_CATEGORIES[event.category] || Bazi.EVENT_CATEGORIES.other;
  return `${category.en} · ${event.lasting ? "Lasting" : "One-time"} · ${IMPACT_LABELS[event.impact]}`;
}

function signed(value) {
  return `${value > 0 ? "+" : "−"}${Math.abs(value)}`;
}

// Under the chart: what the last added or deleted event changed, next to the gray line.
function estimatedHourBranch() {
  return state.hourEstimate && state.hourEstimate.clear ? state.hourEstimate.ranking[0].candidate.branch : null;
}

function renderChangeNote() {
  if (!state.previousPoints) {
    elements.changeNote.hidden = true;
    return;
  }
  const change = Bazi.describeCurveChange(state.previousPoints, state.points, CURRENT_YEAR);
  const themes = Object.entries(change.futureByTheme)
    .filter(([, diff]) => Math.abs(diff) >= 0.5)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .map(([theme, diff]) => `${Bazi.GROUP_NAMES[theme]} years ${signed(diff)}`);
  const parts = [];
  if (themes.length) parts.push(`from ${CURRENT_YEAR} on: ${themes.join(", ")}`);
  if (Math.abs(change.pastAverage) >= 0.1) parts.push(`earlier years ${signed(change.pastAverage)} on average`);
  const hourBranch = estimatedHourBranch();
  if (hourBranch && hourBranch !== state.previousHourBranch) {
    parts.push(`your estimated birth hour is now the ${Bazi.hourLabel(hourBranch)}`);
  }
  elements.changeNote.hidden = false;
  elements.changeNote.innerHTML = `<span class="ghost-key"></span> Gray dashed line: your curve before
    ${escapeHtml(state.lastChange)}. ${parts.length ? `It changed ${parts.join("; ")}.` : "Nothing changed much."}`;
}

// The events by year, except the one just added, which comes first, right under the Add event button, so it is seen
// where it was made.
function renderEvents() {
  const sorted = [...state.events].sort((a, b) => a.year - b.year);
  const justAdded = sorted.findIndex((event) => event.id === state.justAddedId);
  if (justAdded > 0) sorted.unshift(...sorted.splice(justAdded, 1));
  elements.eventEmpty.hidden = sorted.length > 0;
  elements.eventList.innerHTML = sorted
    .map(
      (event) => `<li class="event ${event.impact > 0 ? "good" : "bad"}${event.id === state.editingId ? " editing" : ""}${
        event.id === state.justAddedId && state.justAddedGlow ? " just-added" : ""
      }">
        <span class="event-year">${event.year}</span>
        <span class="event-title">${escapeHtml(event.title)}</span>
        <span class="event-impact">${eventDescription(event)}</span>
        <span class="event-buttons">
          <button type="button" class="edit" data-id="${event.id}" aria-label="Edit event: ${escapeHtml(event.title)}">Edit</button>
          <button type="button" class="delete" data-id="${event.id}" aria-label="Delete event: ${escapeHtml(event.title)}">Delete</button>
        </span>
      </li>`,
    )
    .join("");
  state.justAddedGlow = false;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function renderCalibration(calibration) {
  const count = calibration.pastEventCount;
  if (count < Bazi.MIN_CALIBRATION_EVENTS) {
    const missing = Bazi.MIN_CALIBRATION_EVENTS - count;
    elements.calibrationNote.textContent =
      `Add ${missing} more past ${missing === 1 ? "event" : "events"} (this year or earlier) to tune your forecast.`;
    return;
  }
  const shifts = Object.entries(calibration.themeShift)
    .map(([group, shift]) => `${Bazi.GROUP_NAMES[group]} years ${shift > 0 ? "+" : "−"}${Math.abs(shift)}`)
    .join(", ");
  elements.calibrationNote.innerHTML = `
    Based on ${count} past events, ${shifts
      ? `your forecast from ${CURRENT_YEAR} on is tuned: ${shifts}.`
      : "your forecast has not changed."}
    <span class="muted">With few events this could be coincidence, and fitting your past doesn't prove the future.</span>`;
}

// Picks the chart to use: the birth data as entered, or, for an unknown hour, the hour that
// past events fit best (once there are enough of them).
function chooseBirthData() {
  state.hourEstimate = state.hourCandidates
    ? Bazi.rectifyHour(state.hourCandidates, state.events, CURRENT_YEAR)
    : null;
  const estimated = Boolean(state.hourEstimate && state.hourEstimate.clear);
  const data = estimated ? state.hourEstimate.ranking[0].candidate : state.birthData;
  state.chart = data.chart;
  state.timeline = data.timeline;
  renderPillars(data.chart, estimated);
  return data;
}

function recalculate() {
  const { yunStart, solarTime } = chooseBirthData();
  const adjusted = Bazi.adjustStrengthForEvents(state.chart, state.timeline, state.events, CURRENT_YEAR);
  state.adjustedChart = adjusted.chart;
  state.strengthShift = adjusted.shift;
  const chart = adjusted.chart;
  const calibration = Bazi.calibrate(chart, state.timeline, state.events, CURRENT_YEAR);
  state.points = Bazi.buildLifeCurve(chart, state.timeline, state.events, calibration);
  state.phases = Bazi.buildPhases(chart, state.points);
  state.followUps = Bazi.followUpForecasts(state.points, state.events, CURRENT_YEAR);
  renderCharacter(chart);
  renderSummary(chart, yunStart, solarTime, state.strengthShift);
  renderChart();
  renderChangeNote();
  renderEvents();
  renderCalibration(calibration);
  renderYearDetail();
}

// Keeps the current curve as the gray "before" line, then recalculates.
function recalculateAfterChange(description) {
  state.previousPoints = state.points;
  state.previousHourBranch = estimatedHourBranch();
  state.lastChange = description;
  recalculate();
}

// ---------- Actions ----------

function showBirth(birth) {
  const data = computeBirthData(birth);
  state.birth = birth;
  state.birthData = data;
  state.hourCandidates = birth.hourKnown ? null : hourCandidates(birth);
  state.previousPoints = null;
  state.previewStem = null;
  state.chart = data.chart;
  state.timeline = data.timeline;
  // Drop events that fall outside a new birth date's range.
  const first = data.timeline[0].year;
  const last = data.timeline[data.timeline.length - 1].year;
  state.events = state.events.filter((e) => e.year >= first && e.year <= last);

  elements.eventYear.min = first;
  elements.eventYear.max = last;
  elements.results.hidden = false;
  elements.resultsBar.hidden = false;
  recalculate();
  chartView.resize();
  placeCharacter();
}

// Adds the slashes and the colon while digits are typed at the end of the field; deleting, or typing in the middle,
// is left alone, so a wrong digit can be taken back one at a time.
for (const [field, type] of [[elements.birthDate, BirthInput.typeDate], [elements.birthTime, BirthInput.typeTime]]) {
  field.addEventListener("input", (event) => {
    if (field.selectionStart !== field.value.length) return;
    field.value = type(field.value, event.inputType?.startsWith("delete"));
  });
}

// The calendar button: it opens on the date already typed, if there is one, and a date picked there is written into
// the text field as if typed.
elements.eventYear.placeholder = String(CURRENT_YEAR);
elements.birthDatePick.max = BirthInput.dateFromText(new Date().toLocaleDateString("en-CA").replaceAll("-", "/"));
elements.birthDatePick.addEventListener("click", () => {
  elements.birthDatePick.value = BirthInput.dateFromText(elements.birthDate.value) ?? "";
  try {
    elements.birthDatePick.showPicker();
  } catch {
    // Older browsers open it by themselves on a tap.
  }
});
elements.birthDatePick.addEventListener("change", () => {
  if (!elements.birthDatePick.value) return;
  elements.birthDate.value = BirthInput.textFromDate(elements.birthDatePick.value);
  elements.birthError.textContent = "";
});

elements.hourUnknown.addEventListener("change", () => {
  elements.birthTime.disabled = elements.hourUnknown.checked;
  updatePlaceSelects();
});

elements.birthForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const genderInput = elements.birthForm.querySelector("input[name=gender]:checked");
  const birth = {
    date: BirthInput.dateFromText(elements.birthDate.value) ?? "",
    time: BirthInput.timeFromText(elements.birthTime.value) ?? "",
    hourKnown: !elements.hourUnknown.checked,
    place: elements.birthCountry.value
      ? { country: elements.birthCountry.value, region: elements.birthRegion.value, city: elements.birthCity.value }
      : null,
    gender: genderInput ? genderInput.value : null,
  };
  const error = validateBirth(birth);
  elements.birthError.textContent = error || "";
  if (error) return;

  try {
    arrive(() => showBirth(birth));
  } catch (err) {
    console.error(err);
    elements.birthError.textContent = "Something went wrong reading that date. Please check it and try again.";
    return;
  }
  state.atStart = false;
  save();
  elements.results.scrollIntoView({ behavior: "smooth" });
});

// Plays a character's arrival (style.css), even twice in a row: `show` puts it on the page, which takes its colors at
// once, and the ink veil hands them out from the subject.
function arrive(show) {
  elements.scene.classList.remove("revealing");
  document.documentElement.classList.add("arriving");
  setTimeout(() => document.documentElement.classList.remove("arriving"), ARRIVAL_MS);
  show();
  void elements.scene.offsetWidth;
  elements.scene.classList.add("revealing");
  spreadInk();
}

// Shows another character from the gallery in the scene, in its own colors, or the user's own again with null.
function showCharacter(stem) {
  state.previewStem = stem === state.chart.dayStem ? null : stem;
  arrive(() => {
    renderCharacter(state.adjustedChart);
    renderChart();
    placeCharacter();
  });
  elements.results.scrollIntoView({ behavior: "smooth" });
}

elements.characterGallery.addEventListener("click", (event) => {
  const pick = event.target.closest(".gallery-pick");
  if (pick) showCharacter(pick.dataset.stem);
});

// Centers the ink veil's holes (style.css) on the painting's light and on the character's name, where they will be once
// the page has scrolled the results to the top of the window, and starts them growing.
function spreadInk() {
  const veil = elements.inkVeil;
  const results = elements.results.getBoundingClientRect();
  const picture = elements.characterPicture.getBoundingClientRect();
  const bloom = Characters.PAINTINGS[shownStem()]?.bloom ?? { x: 0.5, y: 0.5 };
  const nameText = document.createRange();
  nameText.selectNodeContents(elements.characterCard.querySelector(".character-zh"));
  const name = nameText.getBoundingClientRect();
  veil.style.setProperty("--hole-x", `${picture.left + picture.width * bloom.x}px`);
  veil.style.setProperty("--hole-y", `${picture.top - results.top + picture.height * bloom.y}px`);
  veil.style.setProperty("--name-x", `${name.left + name.width / 2}px`);
  veil.style.setProperty("--name-y", `${name.top - results.top + name.height}px`);
  veil.classList.remove("spreading");
  void veil.offsetWidth;
  veil.classList.add("spreading");
  setTimeout(() => veil.classList.remove("spreading"), ARRIVAL_MS);
}

// Back to the page as it was before a birthday: no results, in ink, and still there after a refresh. Nothing saved is
// lost, and the form keeps its birthday, so showing it again is one press.
// On a phone the back button slides away while the page scrolls down, so it never covers a heading, and comes back as
// soon as the page scrolls up, or near the top.
let lastScrollY = window.scrollY;
window.addEventListener(
  "scroll",
  () => {
    const goingDown = window.scrollY > lastScrollY;
    elements.resultsBar.classList.toggle("tucked", goingDown && window.scrollY > 120);
    lastScrollY = window.scrollY;
  },
  { passive: true },
);

elements.backToStart.addEventListener("click", () => {
  state.atStart = true;
  state.previewStem = null;
  save();
  elements.results.hidden = true;
  elements.resultsBar.hidden = true;
  applyPalette();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

elements.eventForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const year = Number(elements.eventYear.value);
  const title = elements.eventTitle.value.trim();
  const category = elements.eventCategory.value;
  const error = validateEvent(year, title, category);
  elements.eventError.textContent = error || "";
  if (error) return;

  const details = {
    year,
    title,
    impact: Number(elements.eventImpact.value),
    category,
    lasting: elements.eventLasting.value === "true",
  };
  let description;
  if (state.editingId) {
    const index = state.events.findIndex((e) => e.id === state.editingId);
    description = `editing "${state.events[index].title}"`;
    state.events[index] = { ...state.events[index], ...details };
    state.justAddedId = null;
  } else {
    const id = crypto.randomUUID();
    state.events.push({ id, ...details });
    state.justAddedId = id;
    state.justAddedGlow = true;
    description = `adding "${title}"`;
  }
  state.selectedYear = year;
  stopEditing();
  save();
  recalculateAfterChange(description);
});

// Fills the form with an event so it can be changed; the submit button then saves it.
function startEditing(id) {
  const event = state.events.find((e) => e.id === id);
  state.editingId = id;
  elements.eventYear.value = event.year;
  elements.eventTitle.value = event.title;
  elements.eventCategory.value = event.category || "other";
  elements.eventImpact.value = String(event.impact);
  elements.eventLasting.value = String(Boolean(event.lasting));
  elements.eventError.textContent = "";
  elements.eventSubmit.textContent = "Save changes";
  elements.eventCancel.hidden = false;
  renderEvents();
  elements.eventForm.scrollIntoView({ behavior: "smooth", block: "center" });
  elements.eventTitle.focus({ preventScroll: true });
}

function stopEditing() {
  state.editingId = null;
  elements.eventForm.reset();
  elements.eventSubmit.textContent = "Add event";
  elements.eventCancel.hidden = true;
}

elements.eventCancel.addEventListener("click", () => {
  stopEditing();
  elements.eventError.textContent = "";
  renderEvents();
});

elements.eventList.addEventListener("click", (event) => {
  const editButton = event.target.closest("button.edit");
  if (editButton) {
    startEditing(editButton.dataset.id);
    return;
  }
  const button = event.target.closest("button.delete");
  if (!button) return;
  if (button.dataset.id === state.editingId) stopEditing();
  const removed = state.events.find((e) => e.id === button.dataset.id);
  state.events = state.events.filter((e) => e.id !== button.dataset.id);
  if (removed?.id === state.justAddedId) state.justAddedId = null;
  save();
  recalculateAfterChange(`deleting "${removed.title}"`);
});

// Re-render on resize too, since phase labels are sized to the chart's width.
window.addEventListener("resize", () => {
  if (!chartView) return;
  chartView.resize();
  if (state.points.length) renderChart();
});

// ---------- Colors ----------

// Paints the whole site in the colors of the visitor's character, or warm ink before there is one. The chart reads its
// colors when it is drawn, so draw it after this.
function applyPalette(stem) {
  for (const [name, value] of Object.entries(Characters.palette(stem))) {
    document.documentElement.style.setProperty(name, value);
  }
}

// ---------- Start ----------

function fillSelect(select, prompt, names) {
  select.replaceChildren(new Option(prompt, ""), ...names.map((name) => new Option(name, name)));
}

function fillRegions() {
  const country = BIRTH_COUNTRIES.find((c) => c.name === elements.birthCountry.value);
  fillSelect(elements.birthRegion, "Choose…", country ? country.regions.map((r) => r.name) : []);
  if (country && country.regions.length === 1) elements.birthRegion.selectedIndex = 1;
}

function fillCities() {
  const country = BIRTH_COUNTRIES.find((c) => c.name === elements.birthCountry.value);
  const region = country && country.regions.find((r) => r.name === elements.birthRegion.value);
  const cities = region ? Object.keys(region.cities) : [];
  fillSelect(elements.birthCity, "Choose…", cities);
  if (cities.length === 1) elements.birthCity.selectedIndex = 1;
}

// Each select is usable only once the one before it is chosen and the birth time is known.
function updatePlaceSelects() {
  const unknown = elements.hourUnknown.checked;
  elements.placeSearch.disabled = unknown;
  elements.birthCountry.disabled = unknown;
  elements.birthRegion.disabled = unknown || !elements.birthCountry.value;
  elements.birthCity.disabled = unknown || !elements.birthRegion.value;
}

function showSavedPlace(place) {
  if (place) {
    elements.birthCountry.value = place.country;
    fillRegions();
    elements.birthRegion.value = place.region;
    fillCities();
    elements.birthCity.value = place.city;
  }
  updatePlaceSelects();
}

// ---------- Place search ----------

// The place search: typing lists matching places under the field; choosing one (click, or arrows and Enter) fills the
// three selects below, which still work on their own.
const placeSearch = { matches: [], active: -1 };

function showPlaceMatches() {
  const { matches, active } = placeSearch;
  elements.placeResults.innerHTML = matches.length
    ? matches.map((place, i) => `<li role="option" id="place-option-${i}" aria-selected="${i === active}" data-index="${i}">
        <strong>${place.city}</strong> · ${place.region === place.city ? "" : `${place.region}, `}${place.country}</li>`).join("")
    : `<li class="place-none">No city found. Try the English or pinyin name, or choose below.</li>`;
  const open = elements.placeSearch.value.trim() !== "";
  elements.placeResults.hidden = !open;
  elements.placeSearch.setAttribute("aria-expanded", String(open && matches.length > 0));
  if (active >= 0) elements.placeSearch.setAttribute("aria-activedescendant", `place-option-${active}`);
  else elements.placeSearch.removeAttribute("aria-activedescendant");
}

function closePlaceMatches() {
  placeSearch.matches = [];
  placeSearch.active = -1;
  elements.placeResults.hidden = true;
  elements.placeSearch.setAttribute("aria-expanded", "false");
  elements.placeSearch.removeAttribute("aria-activedescendant");
}

function choosePlace(place) {
  showSavedPlace(place);
  elements.placeSearch.value = `${place.city}, ${place.country}`;
  closePlaceMatches();
}

function setUpPlaceSearch() {
  elements.placeSearch.addEventListener("input", () => {
    placeSearch.matches = BirthInput.findPlaces(elements.placeSearch.value, BIRTH_COUNTRIES, PLACE_NAMES_ZH);
    placeSearch.active = placeSearch.matches.length ? 0 : -1;
    showPlaceMatches();
  });
  elements.placeSearch.addEventListener("keydown", (event) => {
    const { matches } = placeSearch;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!matches.length) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      placeSearch.active = (placeSearch.active + step + matches.length) % matches.length;
      showPlaceMatches();
    } else if (event.key === "Enter") {
      // Enter chooses a place rather than submitting the form.
      if (elements.placeResults.hidden) return;
      event.preventDefault();
      if (placeSearch.active >= 0) choosePlace(matches[placeSearch.active]);
    } else if (event.key === "Escape") {
      closePlaceMatches();
    }
  });
  // mousedown, not click, so the choice lands before the field loses focus and closes the list.
  elements.placeResults.addEventListener("mousedown", (event) => {
    const option = event.target.closest("[data-index]");
    if (!option) return;
    event.preventDefault();
    choosePlace(placeSearch.matches[Number(option.dataset.index)]);
  });
  elements.placeSearch.addEventListener("blur", closePlaceMatches);
}

function fillBirthPlaces() {
  for (const country of BIRTH_COUNTRIES) elements.birthCountry.add(new Option(country.name, country.name));
  // Choosing in the selects by hand leaves the search field's last place behind, so it is cleared.
  for (const select of [elements.birthCountry, elements.birthRegion, elements.birthCity]) {
    select.addEventListener("change", () => {
      elements.placeSearch.value = "";
    });
  }
  elements.birthCountry.addEventListener("change", () => {
    fillRegions();
    fillCities();
    updatePlaceSelects();
  });
  elements.birthRegion.addEventListener("change", () => {
    fillCities();
    updatePlaceSelects();
  });
}

// Fills the event type list and the common-event suggestions; picking a suggestion fills its details.
function setUpEventForm() {
  for (const [value, category] of Object.entries(Bazi.EVENT_CATEGORIES)) {
    elements.eventCategory.add(new Option(category.en, value));
  }
  for (const title of Object.keys(PRESET_EVENTS)) elements.eventPresets.append(new Option(title));
  elements.eventTitle.addEventListener("input", () => {
    const preset = PRESET_EVENTS[elements.eventTitle.value.trim()];
    if (!preset) return;
    elements.eventCategory.value = preset.category;
    elements.eventImpact.value = String(preset.impact);
    elements.eventLasting.value = String(preset.lasting);
  });
}

function start() {
  applyPalette();
  // Two frames: after the first paint, so opening the page doesn't ease in from the stylesheet's colors.
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add("colors-ease")));
  fillBirthPlaces();
  setUpPlaceSearch();
  setUpEventForm();
  if (typeof Solar === "undefined" || typeof echarts === "undefined") {
    elements.birthError.textContent = "The chart tools didn't load. Check your internet connection and refresh the page.";
    return;
  }
  const saved = loadSaved();
  if (!saved) return;

  elements.birthDate.value = BirthInput.textFromDate(saved.birth.date);
  elements.birthTime.value = saved.birth.time || "";
  elements.hourUnknown.checked = !saved.birth.hourKnown;
  elements.birthTime.disabled = !saved.birth.hourKnown;
  showSavedPlace(saved.birth.place || placeFromLegacyId(saved.birth.placeId));
  const genderInput = elements.birthForm.querySelector(`input[name=gender][value=${saved.birth.gender}]`);
  if (genderInput) genderInput.checked = true;
  state.events = Array.isArray(saved.events) ? saved.events : [];
  if (saved.atStart) {
    state.atStart = true;
    return;
  }
  try {
    showBirth(saved.birth);
  } catch (err) {
    console.error(err);
  }
  // The chart draws on a canvas, so it must redraw once the web fonts arrive.
  document.fonts.ready.then(() => {
    if (chartView) renderChart();
  });
}

start();
