// The site in two languages. English is written in index.html as it always was; each piece of text there that has a
// Chinese version carries a data-i18n key, and switching to Chinese puts in the text from ZH below. Switching back puts
// the English that was there first back, so the English site stays exactly as it is.
//
//   <span data-i18n="how.heading">How it works</span>            the element's content
//   <input data-i18n-attr="placeholder:birth.timePlaceholder">    an attribute: name:key, several joined by ;
//
// Texts in ZH are written by us, never by a user, so they may hold a little markup such as <strong>.
const I18n = (() => {
  const LANGUAGES = ["en", "zh"];
  const LANGUAGE_KEY = "life-curve.language";

  const ZH = {
    "page.title": "人生曲线",
    "header.tagline": "十种意象里你是哪一个？你人生的大年份在什么时候？输入生日，加上你自己的人生事件，就能看到。一个来自中国文化的生日小游戏，只是好玩。",
    "language.switch": "EN",
    "language.switchLabel": "Switch to English",
    "language.switchLang": "en",

    "how.heading": "怎么玩",
    "how.year": "年",
    "how.month": "月",
    "how.day": "日",
    "how.hour": "时",
    "how.step1": "出生 → 八个字",
    "how.step1Text": "你出生的年、月、日、时，各变成两个汉字，合起来就是你的八字。",
    "how.step2": "五行",
    "how.step2Text": "每个字都属于木、火、土、金、水中的一种。就像石头剪刀布，有的帮你，有的克你。",
    "how.step3": "每年打分",
    "how.step3Text": "每一年都带着自己的五行。帮你的年份曲线上升，克你的年份往下走。你自己的事件也会让它弯得更多。",
    "how.more": "什么是八字？了解更多",
    "how.stems": "<strong>天干、地支。</strong>每个年、月、日、时都由上下两个字组成：上面是天干（一共 10 个），下面是地支（一共 12 个，就是十二生肖）。",
    "how.dayMaster": "<strong>日主。</strong>你出生那一天的天干，代表你自己。你的意象就是从它来的，比如丁火、甲木。",
    "how.strength": "<strong>身强、身弱。</strong>日主力量强的人，遇到消耗它的五行反而顺；力量弱的人，遇到帮扶它的五行才顺。",
    "how.luck": "<strong>大运、流年。</strong>每十年换一步大运，定下这十年的基调；每一年（流年）再加上它自己的影响。",
    "how.disclaimer": "八字是一种文化传统，不是科学。这个网站只是为了好玩，也让你回想一下自己的人生。",

    "birth.heading": "你是什么时候出生的？",
    "birth.date": "出生日期",
    "birth.datePlaceholder": "例如 2004/05/08",
    "birth.calendar": "从日历里选",
    "birth.calendarLabel": "从日历里选你的出生日期",
    "birth.time": "出生时间",
    "birth.timePlaceholder": "时:分（24 小时制）",
    "birth.place": "出生地 <span class=\"muted\">（最近的城市，用来算真太阳时）</span>",
    "birth.search": "搜索城市，或者在下面选",
    "birth.searchPlaceholder": "例如 成都、Chengdu、Toronto",
    "birth.country": "国家或地区",
    "birth.notListed": "不在列表里：用钟表时间",
    "birth.region": "省或州",
    "birth.city": "城市",
    "birth.unknownHour": "我不知道出生时间（只用日期）",
    "birth.gender": "性别 <span class=\"muted\">（决定十年大运往哪个方向排）</span>",
    "birth.male": "男",
    "birth.female": "女",
    "birth.submit": "看我的意象和人生曲线",

    "results.back": "← 回到开头",
    "character.heading": "你的意象",
    "curve.label": "你的人生曲线。用左右方向键一年一年地看，按回车跳到这一年的解释。",
    "curve.heading": "你的人生曲线",
    "legend.label": "怎么看这条曲线",
    "legend.peak": "山峰：顺的一段",
    "legend.valley": "山谷：难一点的一段",
    "legend.event": "你的事件",
    "legend.forecast": "未来的关键年份",
    "legend.tap": "点一个年份看解释",
    "legend.zoomMouse": "双指捏合，或按住 Ctrl 滚动，来缩放",
    "legend.zoomTouch": "双指捏合来缩放",
    "gallery.open": "认识全部十种意象",

    "events.heading": "我的人生事件",
    "events.lead": "加一件已经发生、或者你打算做的事。从那一年起，它会改变你的曲线。",
    "events.year": "年份",
    "events.what": "发生了什么？",
    "events.whatPlaceholder": "例如 上大学",
    "events.type": "类型",
    "events.choose": "请选择…",
    "events.effect": "影响",
    "events.great": "很好 +3",
    "events.good": "好 +2",
    "events.bitGood": "有点好 +1",
    "events.bitBad": "有点不好 −1",
    "events.bad": "不好 −2",
    "events.veryBad": "很不好 −3",
    "events.howLong": "持续多久",
    "events.once": "一次性",
    "events.lasting": "长期的改变",
    "events.cancel": "取消",
    "events.empty": "还没有事件。试着加一件已经发生的事，看看曲线怎么动。",

    "chart.heading": "你的八字",
    "chart.lead": "你的曲线从哪里来：你出生的那一刻，用八字写下来。",
    "chart.hint": "上面是天干，下面是地支，颜色代表它属于哪种五行",
    "chart.elements": "看看你的五行",
    "chart.cycle": "每种五行会<span class=\"feeds-key\">生</span>环上的下一个，<span class=\"controls-key\">克</span>对面的那个。每种五行旁边写着它对你意味着什么，你自己的那种标着“你”。",
    "chart.barsHint": "你的八字里每种五行有多少",
    "chart.barsLabel": "五行的强弱",
    "chart.how": "这张八字怎么变成我的曲线？",
    "chart.howStart": "每一年都从 50 分开始，然后：",
    "chart.howLuck": "<strong>你的十年大运</strong>：看它的五行帮不帮你，最多加减 20 分。",
    "chart.howYear": "<strong>这一年的流年</strong>：同样的道理，最多加减 14 分。",
    "chart.howMeetings": "<strong>特殊的相遇</strong>：这一年的地支和你的八字相遇时，会让分数动几分：冲（−6）、合（+4）、刑（−5），或者三合（最多 ±7）。",
    "chart.howEvents": "<strong>你自己的事件</strong>：会推动那一年和之后的年份，同一类主题（事业、钱、学业……）的年份受影响最大。",
    "chart.howEnd": "点曲线上任何一年，看“为什么是这个分数”，就能看到这一年的每一部分。这些规则来自传统八字的说法，但具体加减多少分是这个网站自己定的。",

    "footer": "只是好玩：你的未来由你自己决定。你的数据只存在你自己的浏览器里。画是用 AI（Recraft）画的。",
  };

  // Text that app.js writes itself, in both languages: [English, Chinese]. {name} marks where a value goes in.
  const CODE_TEXT = {
    "character.previewNote": ["Looking at another character.", "你在看另一个意象。"],
    "character.backToYours": ["Back to yours, {name}", "回到你的意象：{name}"],
    "character.yourGift": ["Your gift", "你的天赋"],
    "share.open": ["Share my character", "分享我的意象"],
    "share.heading": ["Your picture to share", "你的分享图"],
    "share.close": ["Close", "关闭"],
    "share.drawing": ["Drawing your picture…", "正在画你的图…"],
    "share.failed": ["The picture didn't draw. Check your connection and try again.", "图没画出来。检查一下网络，再试一次。"],
    "share.alt": ["Your character, {name}, and the shape of your life curve", "你的意象{name}，和你的人生曲线"],
    "share.send": ["Save or share", "保存或分享"],
    "share.download": ["Download the picture", "下载图片"],
    "share.downloaded": ["Downloaded. It's in your downloads folder.", "已经下载好了，在你的下载文件夹里。"],
    "share.sendFailed": ["It didn't share. Try Download, or press and hold the picture to save it.", "没分享出去。试试下载，或者长按图片保存。"],
    "share.pressHold": ["You can also press and hold the picture to save it.", "也可以长按图片保存。"],
    "share.fileName": ["life-curve-{name}", "人生曲线-{name}"],
    "share.brand": ["Life Curve", "人生曲线"],
    "share.brandNote": ["Your Bazi, and the ups and downs of a life", "八字里的你，和你的一生起伏"],
    "share.lead": ["Of ten characters, I am", "十种意象里，我是"],
    "share.curveTitle": ["My life curve", "我的人生曲线"],
    "share.curveNote": ["birth to 100, the smooth years and the hard ones", "从出生到 100 岁，每一年的顺与难"],
    "share.good": ["good", "顺"],
    "share.hard": ["hard", "难"],
    "share.age": ["{age}", "{age} 岁"],
    "share.ask": ["Which one are you?", "测测你是哪一个"],
    "share.scan": ["Scan, enter your birthday, and see yours", "扫码，输入生日，看看你的"],
    "character.itsGift": ["Its gift", "它的天赋"],
    "character.watch": ["Watch out for", "要小心"],
    "character.inYourChart": ["In your chart", "在你的八字里"],
    "character.oneOfTen": [
      "{kind}, one of ten. In Chinese tradition, the day you were born gives you one of ten images from nature.",
      "{baziName}是{kind}，十种之一。中国传统里，你出生那天的天干叫“日主”，它决定你是十种自然意象里的哪一种。",
    ],
    "gallery.you": ["You", "你"],

    "error.birthDate": ["Please enter your birth date as YYYY/MM/DD, for example 2004/05/12.", "请按 年/月/日 输入出生日期，例如 2004/05/12。"],
    "error.birthYear": ["Birth year must be between {min} and {max}.", "出生年份要在 {min} 到 {max} 之间。"],
    "error.birthTime": [
      "Please enter your birth time as HH:MM on a 24-hour clock (for example 14:30), or tick \"I don't know my birth time\".",
      "请按 24 小时制输入出生时间（例如 14:30），或者勾选“我不知道出生时间”。",
    ],
    "error.birthPlace": [
      "Please finish choosing your birth place, or set the country to \"Not listed\".",
      "请把出生地选完整，或者把国家选成“不在列表里”。",
    ],
    "error.gender": ["Please choose a gender (it sets the direction of your luck cycles).", "请选择性别（它决定大运往哪个方向排）。"],
    "error.eventYear": ["Year must be between {first} and {last}.", "年份要在 {first} 到 {last} 之间。"],
    "error.eventTitle": ["Please write what happened.", "请写下发生了什么。"],
    "error.eventTitleLong": ["Please keep the description under 40 characters.", "描述请不要超过 40 个字。"],
    "error.eventType": ["Please choose what type of event this is.", "请选择这件事的类型。"],
    "error.reading": ["Something went wrong reading that date. Please check it and try again.", "读取这个日期时出了问题。请检查一下再试一次。"],
    "error.tools": [
      "The chart tools didn't load. Check your internet connection and refresh the page.",
      "画图的工具没有加载出来。请检查网络，然后刷新页面。",
    ],

    "places.none": [
      "No city found. Try the English or pinyin name, or choose below.",
      "没找到这个城市。试试中文名、英文名或拼音，或者在下面选。",
    ],
    "places.choose": ["Choose…", "请选择…"],

    "pillars.year": ["Year", "年柱"],
    "pillars.month": ["Month", "月柱"],
    "pillars.day": ["Day", "日柱"],
    "pillars.hour": ["Hour", "时柱"],
    "pillars.hourEstimated": ["Hour (est.)", "时柱（推测）"],
    "pillars.unknown": ["Unknown", "不知道"],

    "strength.strong": ["strong", "身强"],
    "strength.weak": ["weak", "身弱"],
    "strength.slightly strong": ["slightly strong", "偏强"],
    "strength.slightly weak": ["slightly weak", "偏弱"],
    "strength.line": ["{label} ({percent}% of the chart supports it{lean})", "{label}（八字里有 {percent}% 在帮它{lean}）"],
    "strength.lean": ["; your events lean it {way}, from {from}% to {to}%", "；你的事件让它变得{way}，从 {from}% 到 {to}%"],
    "strength.stronger": ["stronger", "更强"],
    "strength.weaker": ["weaker", "更弱"],

    "summary.youAre": ["You are", "你是"],
    "summary.helpsYou": ["Helps you", "对你有帮助"],
    "summary.helpsTip": ["Years rich in these elements score higher on your curve.", "这些五行多的年份，你的曲线分数会更高。"],
    "summary.balanced": ["close to balanced", "接近平衡"],
    "summary.pattern": ["Pattern", "格局"],
    "summary.about": ["about {meaning}", "关于{meaning}"],
    "summary.bornIn": ["Born in {season}", "生在{season}"],
    "summary.winter": ["winter", "冬天"],
    "summary.summer": ["summer", "夏天"],
    "summary.seasonTip": [
      "A chart born in a cold or hot season wants the opposite to balance it.",
      "生在很冷或很热的季节，八字需要相反的五行来平衡。",
    ],
    "summary.needs": ["needs {element}", "需要{element}"],
    "summary.luck": ["Luck cycles", "大运"],
    "summary.luckFrom": ["from age <strong>{age}</strong> ({year})", "从 <strong>{age}</strong> 岁开始（{year} 年）"],
    "summary.forward": ["running forward, the shaded bands on your curve", "顺着排，就是曲线上带阴影的那几段"],
    "summary.backward": ["running backward, the shaded bands on your curve", "倒着排，就是曲线上带阴影的那几段"],
    "summary.solarTime": [
      "True solar time: <strong>{time}</strong> (clock {clock} in {place}, {minutes} min)",
      "真太阳时：<strong>{time}</strong>（{place}的钟表时间是 {clock}，差 {minutes} 分钟）",
    ],
    "summary.hourMissing": [
      "Birth hour unknown: add {missing} more past {events} and your events will estimate it.",
      "不知道出生时间：再加 {missing} 件过去的事，就能用你的事件推测出来。",
    ],
    "summary.hourUnclear": [
      "Birth hour unknown: your {count} past events don't point to one hour yet. Adding more, especially big ones, helps.",
      "不知道出生时间：你的 {count} 件过去的事还指不出是哪个时辰。再多加几件，特别是大事，会有帮助。",
    ],
    "summary.hourEstimated": [
      "Birth hour estimated from your {count} past events:",
      "从你的 {count} 件过去的事推测出的出生时间：",
    ],
    "summary.hourRunnerUp": [
      "Next most likely: {hour}. This is a guess from your events, not your real birth time.",
      "第二可能的是：{hour}。这是根据你的事件猜的，不是你真正的出生时间。",
    ],

    "tip.dayMaster": ["The character that stands for you: the top of your day pillar.", "代表你自己的那个字：日柱上面的天干。"],
    "tip.luck": ["A ten-year season of your life. Each one brings its own elements.", "人生中十年一段的季节，每一段带来自己的五行。"],
    "tip.pattern": ["Your chart's overall shape, set by the month you were born in.", "整张八字的大致样子，由你出生的月份决定。"],

    "cycle.you": ["You", "你"],
    "cycle.helps": ["helps you", "帮你"],
    "cycle.strains": ["strains you", "克你"],
    "cycle.neutral": ["neutral", "中性"],
    "cycle.label": [
      "The five elements: each feeds the next around the ring and holds back the one two steps on",
      "五行：每一种生环上的下一种，克隔一个的那一种",
    ],

    "year.tapHint": ["Tap any year on the curve to read about it.", "点曲线上任何一年，看它的解释。"],
    "curve.age": ["age {age}", "{age} 岁"],
    "curve.tip": ["<strong>{year} · age {age}</strong><br>Score {score} ({change})", "<strong>{year} · {age} 岁</strong><br>分数 {score}（{change}）"],
    "curve.noChange": ["no change", "没有变化"],
    "year.heading": ["{year} · age {age}", "{year} · {age} 岁"],
    "year.facts": [
      "Score {score} ({change}) · year pillar {pillar} · luck cycle {luck}",
      "分数 {score}（{change}）· 流年 {pillar} · 大运 {luck}",
    ],
    "year.luckNotStarted": ["not started yet", "还没开始"],
    "year.phase": [
      "· ages {startAge}–{endAge} ({startYear}–{endYear}), average score {average}",
      "· {startAge}–{endAge} 岁（{startYear}–{endYear} 年），平均分 {average}",
    ],
    "year.forecast": ["✦ Forecast: {name}.", "✦ 预测：{name}。"],
    "year.followUp": ["↳ {name}.", "↳ {name}。"],
    "year.followsFrom": ["Follows from \"{title}\" ({year}).", "来自“{title}”（{year} 年）。"],
    "year.justForFun": ["Just for fun, not a prediction.", "只是好玩，不是预测。"],
    "year.why": ["Why {year} looks like this", "为什么 {year} 年是这样"],
    "year.start": ["Every year starts at the middle.", "每一年都从中间（50 分）开始。"],
    "year.score": ["This year's score", "这一年的分数"],
    "year.addHere": ["Add an event in this year", "在这一年加一件事"],
    "curve.more": ["{text} +{more} more", "{text} 还有 {more} 个"],

    "events.saveChanges": ["Save changes", "保存修改"],
    "events.addButton": ["Add event", "添加事件"],
    "events.edit": ["Edit", "修改"],
    "events.delete": ["Delete", "删除"],
    "events.editLabel": ["Edit event: {title}", "修改事件：{title}"],
    "events.deleteLabel": ["Delete event: {title}", "删除事件：{title}"],
    "events.lastingShort": ["Lasting", "长期"],
    "events.onceShort": ["One-time", "一次性"],
    "events.adding": ["adding \"{title}\"", "加上“{title}”"],
    "events.editing": ["editing \"{title}\"", "修改“{title}”"],
    "events.deleting": ["deleting \"{title}\"", "删掉“{title}”"],

    "change.ghost": ["Gray dashed line: your curve before {change}.", "灰色虚线：{change}之前的曲线。"],
    "change.changed": ["It changed {parts}.", "变化：{parts}。"],
    "change.nothing": ["Nothing changed much.", "没有太大变化。"],
    "change.themeYears": ["{theme} years {diff}", "{theme}年份 {diff}"],
    "change.fromNow": ["from {year} on: {themes}", "从 {year} 年起：{themes}"],
    "change.earlier": ["earlier years {diff} on average", "之前的年份平均 {diff}"],
    "change.hour": ["your estimated birth hour is now the {hour}", "推测的出生时间变成了{hour}"],
    "change.join": ["; ", "；"],
    "list.join": [", ", "、"],

    "calibration.missing": [
      "Add {missing} more past {events} (this year or earlier) to tune your forecast.",
      "再加 {missing} 件过去的事（今年或更早），就能调整你的预测。",
    ],
    "calibration.tuned": [
      "Based on {count} past events, your forecast from {year} on is tuned: {shifts}.",
      "根据 {count} 件过去的事，从 {year} 年起的预测调整了：{shifts}。",
    ],
    "calibration.unchanged": [
      "Based on {count} past events, your forecast has not changed.",
      "根据 {count} 件过去的事，你的预测没有变化。",
    ],
    "calibration.caveat": [
      "With few events this could be coincidence, and fitting your past doesn't prove the future.",
      "事件少的时候这可能只是巧合；和过去对得上，也不能证明未来。",
    ],
    "word.event": ["event", "件事"],
    "word.events": ["events", "件事"],
    "curve.lead": [
      "These mountains are your own ups and downs, from birth to 100. It's a game, not a prediction: nothing here decides your future.",
      "这些山就是你自己人生的起起落落，从出生一直到 100 岁。这是一个游戏，不是预测：这里没有任何东西能决定你的未来。",
    ],
  };

  // English for page text is what index.html already says, so only text made by code has an English entry here.
  const DICTIONARIES = { en: {}, zh: { ...ZH } };
  for (const [key, [english, chinese]] of Object.entries(CODE_TEXT)) {
    DICTIONARIES.en[key] = english;
    DICTIONARIES.zh[key] = chinese;
  }

  let current = "en";

  // The language saved last time, or English. Reading only: nothing is written until someone switches.
  function savedLanguage(storage = window.localStorage) {
    try {
      const saved = storage.getItem(LANGUAGE_KEY);
      return LANGUAGES.includes(saved) ? saved : "en";
    } catch {
      return "en";
    }
  }

  // The text for a key in the current language, with values put in where it says {name}; English when there is no
  // translation, so nothing goes blank.
  function t(key, values = {}, language = current) {
    const text = DICTIONARIES[language][key] ?? DICTIONARIES.en[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
  }

  // Puts every marked piece of text under root into the language. The English already on the page is kept the first
  // time, so English can be put back exactly.
  function applyTo(root, language) {
    for (const element of root.querySelectorAll("[data-i18n]")) {
      if (element.dataset.en === undefined) element.dataset.en = element.innerHTML;
      const key = element.dataset.i18n;
      element.innerHTML = language === "en" || !(key in ZH) ? element.dataset.en : ZH[key];
    }
    for (const element of root.querySelectorAll("[data-i18n-attr]")) {
      for (const pair of element.dataset.i18nAttr.split(";")) {
        const [attribute, key] = pair.split(":").map((part) => part.trim());
        const kept = `en${attribute.replace(/(^|-)(\w)/g, (_, dash, letter) => letter.toUpperCase())}`;
        if (element.dataset[kept] === undefined) element.dataset[kept] = element.getAttribute(attribute) ?? "";
        element.setAttribute(attribute, language === "en" || !(key in ZH) ? element.dataset[kept] : ZH[key]);
      }
    }
  }

  // Switches the whole page, and remembers the choice for next time when asked to.
  function setLanguage(language, { remember = true, storage = window.localStorage } = {}) {
    if (!LANGUAGES.includes(language)) return;
    current = language;
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    applyTo(document, language);
    if (remember) {
      try {
        storage.setItem(LANGUAGE_KEY, language);
      } catch {
        // Private browsing can refuse storage; the switch still works for this visit.
      }
    }
  }

  return { LANGUAGES, ZH, CODE_TEXT, savedLanguage, t, applyTo, setLanguage, language: () => current };
})();
