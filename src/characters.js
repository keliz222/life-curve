// The ten characters: one per day master (日主), drawn from the natural image Chinese tradition
// gives each heavenly stem (甲 a great tree, 乙 a vine, 丙 the sun…). Data and pictures only, no DOM.
const Characters = (() => {
  // Muted traditional Chinese colors. The pictures keep them in dark mode too, like a printed card.
  const COLOR = {
    paper: "#f1e9d8", // 宣纸
    moon: "#dbe4df", // 月白
    mist: "#bfd0cb", // 淡青
    celadon: "#8fb0a0", // 青瓷
    pine: "#54806f", // 松绿
    deepPine: "#375e55", // 深松
    indigo: "#3d5a6e", // 黛蓝
    night: "#2f4250", // 夜色
    lake: "#7fa3ae", // 湖蓝
    vermilion: "#c4553f", // 朱砂
    gold: "#dfb257", // 藤黄
    sand: "#e9cfa0", // 秋香
    ochre: "#a9764a", // 赭石
    bark: "#7c573d", // 栗
    silver: "#eef0ec", // 银白
    lilac: "#b7a1b8", // 藕荷
    mauve: "#8f7796", // 雪青
    haze: "#d2c3d1", // 淡藕
  };
  const WIDTH = 300;
  const HEIGHT = 340;

  const circle = (x, y, r, fill, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const line = (d, stroke, width) =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const bar = (x, y, width, height, fill, radius = height / 2) =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}"/>`;
  // A pointed leaf growing from (x, y), turned by an angle in degrees (0 points right).
  const leaf = (x, y, angle, size, fill) =>
    `<path transform="translate(${x} ${y}) rotate(${angle}) scale(${size})" d="M0 0Q16 -15 38 0Q16 15 0 0Z" fill="${fill}"/>`;
  // A hanging spray of wisteria: petals gather around a bent stem, full at the top and loose at the tip.
  // Each differs a little in place, angle, and size; the wobble comes from its number, so it never changes.
  const wisteria = (x, y, length, width, bend) => {
    const wobble = (n) => Math.sin(n * 2.4) * 0.6 + Math.sin(n * 5.3 + 1) * 0.4;
    const sides = [-0.92, 0.55, -0.35, 0.96, 0.08, -0.66, 0.74];
    const shades = [COLOR.mauve, COLOR.lilac, COLOR.haze, COLOR.mauve, COLOR.lilac, COLOR.lilac];
    const count = Math.round(length / 4.2);
    const petals = Array.from({ length: count }, (_, i) => {
      const along = i / (count - 1);
      const spread = width * (1 - along ** 1.3) * (0.88 + 0.18 * wobble(i)) + 3;
      const side = sides[i % sides.length] * spread;
      const petalX = x + bend * along ** 1.6 + side * 0.72;
      const petalY = y + along * length + 3 * wobble(i + 9);
      const angle = 90 - sides[i % sides.length] * 52 + 13 * wobble(i + 4);
      const size = (1.12 - along * 0.6) * (1 + 0.12 * wobble(i + 17));
      return `<path transform="translate(${petalX.toFixed(1)} ${petalY.toFixed(1)}) rotate(${angle.toFixed(0)}) scale(${size.toFixed(2)})" d="M0 0Q5 -13 18 -11Q29 -2 22 8Q9 13 0 0Z" fill="${shades[i % shades.length]}"/>`;
    });
    return (
      line(`M${x} ${y - 4}Q${x} ${y + length * 0.5} ${x + bend} ${y + length + 6}`, COLOR.pine, 3) +
      petals.reverse().join("")
    );
  };
  const raindrop = (x, y, fill) => path(`M${x} ${y}q9 14 0 20q-9 -6 0 -20Z`, fill);

  // Each drawing returns [background color, shapes].
  const DRAWINGS = {
    乙: () => {
      // The vine is a spiral around the stem at x = 92; the halves in front are drawn over the stem.
      const vine = (from, to) => {
        const points = [];
        for (let y = from; y <= to; y += 4) points.push(`${(92 + 19 * Math.cos(((y - 60) / 96) * 2 * Math.PI)).toFixed(1)} ${y}`);
        return line(`M${points.join("L")}`, COLOR.deepPine, 6);
      };
      return [
        COLOR.paper,
        circle(168, 168, 104, COLOR.sand) +
          `<g transform="rotate(3 92 340)">` +
          [[108, 156], [204, 252], [300, 348]].map(([from, to]) => vine(from, to)).join("") +
          bar(82, -30, 20, 390, COLOR.celadon, 0) +
          bar(82, -30, 7, 390, COLOR.pine, 0) +
          [34, 122, 222, 316].map((y) => bar(79, y, 26, 7, COLOR.pine)).join("") +
          [[60, 108], [156, 204], [252, 300]].map(([from, to]) => vine(from, to)).join("") +
          line("M111 60Q108 30 138 32Q166 40 190 38Q222 34 240 58", COLOR.deepPine, 6) +
          "</g>" +
          leaf(150, 36, 118, 1.35, COLOR.pine) +
          leaf(164, 40, 74, 1, COLOR.deepPine) +
          leaf(254, 66, 52, 1.2, COLOR.pine) +
          leaf(116, 254, -30, 1.25, COLOR.pine) +
          leaf(80, 198, 212, 1, COLOR.deepPine) +
          wisteria(208, 50, 186, 36, -26),
      ];
    },
    丙: () => [
      COLOR.sand,
      circle(150, 148, 112, "#edc08a") +
        circle(150, 148, 82, COLOR.vermilion) +
        bar(24, 178, 132, 16, COLOR.paper) +
        bar(66, 196, 60, 12, COLOR.paper) +
        bar(172, 112, 106, 14, COLOR.paper) +
        bar(206, 128, 50, 10, COLOR.paper) +
        path("M0 286L72 222L128 270L196 206L300 290V340H0Z", COLOR.lake) +
        path("M0 312Q80 270 170 298T300 290V340H0Z", COLOR.indigo),
    ],
    丁: () => [
      COLOR.night,
      circle(150, 134, 108, "#3a4f5d") +
        circle(150, 134, 76, "#566065") +
        circle(150, 134, 48, "#8f7a56") +
        path("M150 78Q186 124 172 148Q162 164 150 164Q138 164 128 148Q114 124 150 78Z", COLOR.gold) +
        path("M150 116Q167 140 161 152Q156 160 150 160Q144 160 139 152Q133 140 150 116Z", COLOR.vermilion) +
        bar(148, 158, 4, 18, COLOR.night, 2) +
        bar(124, 174, 52, 108, COLOR.paper, 8) +
        path("M124 186Q124 174 136 174H164Q176 174 176 186V204Q170 214 166 202Q160 190 154 206Q148 222 142 204Q136 192 132 200Q126 206 124 196Z", COLOR.sand) +
        path("M78 280H222Q212 306 180 306H120Q88 306 78 280Z", COLOR.ochre) +
        bar(112, 304, 76, 10, COLOR.bark, 5),
    ],
    戊: () => [
      COLOR.paper,
      circle(216, 84, 34, COLOR.vermilion) +
        path("M-10 270L88 128L190 270Z", COLOR.mist) +
        path("M150 270L238 150L320 270Z", COLOR.celadon) +
        path("M50 300L158 82L270 300Z", COLOR.indigo) +
        path("M158 82L190 144L174 134L160 152L144 136L128 143Z", COLOR.silver) +
        bar(-20, 226, 130, 16, COLOR.paper) +
        bar(190, 206, 130, 14, COLOR.paper) +
        path("M0 290Q90 258 170 284T300 276V340H0Z", COLOR.pine) +
        path("M0 316Q120 292 300 314V340H0Z", COLOR.deepPine),
    ],
    己: () => [
      COLOR.moon,
      circle(84, 82, 34, COLOR.gold) +
        path("M0 170Q90 118 180 158T300 142V340H0Z", COLOR.celadon) +
        path("M0 206Q100 164 190 198T300 186V340H0Z", COLOR.sand) +
        path("M0 244Q100 206 200 238T300 226V340H0Z", COLOR.ochre) +
        path("M0 286Q110 252 210 280T300 270V340H0Z", COLOR.bark) +
        [[62, 236], [150, 228], [236, 238]]
          .map(([x, y]) => line(`M${x} ${y}V${y - 22}`, COLOR.deepPine, 5) + leaf(x, y - 18, -35, 0.7, COLOR.pine) + leaf(x, y - 18, 215, 0.7, COLOR.deepPine))
          .join("") +
        [[100, 284], [204, 286]]
          .map(([x, y]) => line(`M${x} ${y}V${y - 30}`, COLOR.celadon, 6) + leaf(x, y - 26, -35, 0.95, COLOR.celadon) + leaf(x, y - 26, 215, 0.95, COLOR.mist))
          .join(""),
    ],
    庚: () => [
      COLOR.mist,
      circle(150, 138, 98, COLOR.silver) +
        path("M150 24L168 52V222H150Z", COLOR.lake) +
        path("M150 24L132 52V222H150Z", COLOR.indigo) +
        path("M104 222Q150 208 196 222V234Q150 246 104 234Z", COLOR.gold) +
        bar(139, 238, 22, 56, COLOR.bark, 4) +
        bar(139, 252, 22, 5, COLOR.gold, 0) +
        bar(139, 272, 22, 5, COLOR.gold, 0) +
        circle(150, 302, 14, COLOR.gold) +
        line("M162 302Q190 296 196 270", COLOR.vermilion, 4) +
        path("M190 256H202L208 308H184Z", COLOR.vermilion),
    ],
    // A gold hairpin (簪): a plum blossom with a pearl heart, jade leaves, and two strands of beads.
    辛: () => [
      "#ead9d0",
      circle(150, 150, 104, COLOR.paper) +
        path("M166 120L174 125L64 318L56 324L58 314Z", COLOR.ochre) +
        path("M166 120L170 122L58 320L56 324L58 314Z", COLOR.gold) +
        line("M174 160V232M208 150V262", COLOR.gold, 2.5) +
        circle(174, 206, 8, COLOR.lake) +
        path("M174 222Q186 244 174 252Q162 244 174 222Z", COLOR.vermilion) +
        circle(208, 212, 8, COLOR.lake) +
        circle(208, 236, 10, COLOR.lake) +
        path("M208 252Q222 278 208 288Q194 278 208 252Z", COLOR.vermilion) +
        leaf(140, 112, 188, 1.6, COLOR.pine) +
        leaf(136, 126, 160, 1.3, COLOR.celadon) +
        leaf(206, 82, -38, 1.4, COLOR.pine) +
        [0, 72, 144, 216, 288]
          .map((angle) => `<circle transform="translate(174 112) rotate(${angle})" cx="0" cy="-31" r="25" fill="${COLOR.gold}"/>`)
          .join("") +
        [0, 72, 144, 216, 288]
          .map((angle) => `<circle transform="translate(174 112) rotate(${angle})" cx="0" cy="-20" r="11" fill="${COLOR.sand}"/>`)
          .join("") +
        circle(174, 112, 17, COLOR.ochre) +
        circle(174, 112, 12, COLOR.silver),
    ],
    壬: () => [
      COLOR.moon,
      circle(150, 112, 58, COLOR.sand) +
        path("M0 176Q38 144 75 176T150 176T225 176T300 176V340H0Z", COLOR.mist) +
        path("M-38 214Q0 178 38 214T112 214T188 214T262 214T338 214V340H-38Z", COLOR.lake) +
        path("M0 254Q38 216 75 254T150 254T225 254T300 254V340H0Z", COLOR.indigo) +
        path("M-38 296Q0 258 38 296T112 296T188 296T262 296T338 296V340H-38Z", COLOR.night) +
        line("M52 92q10 -10 20 0q10 -10 20 0M222 70q8 -8 16 0q8 -8 16 0", COLOR.indigo, 4),
    ],
    癸: () => [
      "#cbdad8",
      `<g fill="${COLOR.silver}">${circle(104, 96, 34, "inherit")}${circle(152, 78, 46, "inherit")}${circle(200, 98, 34, "inherit")}${bar(70, 92, 164, 40, "inherit")}</g>` +
        [[92, 148], [148, 142], [206, 150], [120, 188], [178, 184]].map(([x, y]) => raindrop(x, y, COLOR.indigo)).join("") +
        path("M0 258Q80 244 150 256T300 252V340H0Z", COLOR.lake) +
        `<ellipse cx="208" cy="304" rx="54" ry="10" fill="none" stroke="${COLOR.mist}" stroke-width="4"/>` +
        `<ellipse cx="208" cy="304" rx="26" ry="5" fill="none" stroke="${COLOR.mist}" stroke-width="4"/>` +
        `<ellipse cx="100" cy="286" rx="66" ry="18" fill="${COLOR.pine}"/>` +
        path("M100 286L112 306H140Z", COLOR.lake) +
        line("M100 286L44 280M100 286L74 271M100 286L124 271M100 286L158 283M100 286L70 300", COLOR.celadon, 2.5),
    ],
  };

  // `baziName` is the stem and its element, as Bazi readers say it (甲木).
  // `thing` is how the character is mentioned mid-sentence: "the life of a candle".
  const PROFILES = {
    甲: {
      name: "The Great Tree", baziName: "甲木", thing: "a great tree", tagline: "You hold on, and keep growing.",
      traits: ["Steady", "Principled", "Ambitious"],
      gift: "People lean on you, and you can take it.", watch: "Bending. Sometimes the wind is right.",
      strong: "Deep roots: hard to push over.", weak: "Still a sapling at heart: good soil matters.",
    },
    乙: {
      name: "The Vine", baziName: "乙木", thing: "a vine", tagline: "You always find a way around.",
      traits: ["Flexible", "Charming", "Resilient"],
      gift: "Turning any corner into a place to grow.", watch: "Leaning so long you forget your own shape.",
      strong: "Full bloom: you climb fast.", weak: "Young shoots: the right support lifts you high.",
    },
    丙: {
      name: "The Sun", baziName: "丙火", thing: "the sun", tagline: "You light up the room.",
      traits: ["Warm", "Generous", "Open"],
      gift: "Making everyone feel noticed.", watch: "Burning at full heat with no sunset.",
      strong: "High noon: impossible to miss.", weak: "Morning sun: gentle, and still rising.",
    },
    丁: {
      name: "The Candle", baziName: "丁火", thing: "a candle", tagline: "You glow brightest in the dark.",
      traits: ["Thoughtful", "Perceptive", "Devoted"],
      gift: "Seeing what others walk past.", watch: "Giving light until you run low.",
      strong: "A steady flame: wind won't put you out.", weak: "A soft flame: shelter keeps you bright.",
    },
    戊: {
      name: "The Mountain", baziName: "戊土", thing: "a mountain", tagline: "You stay when others leave.",
      traits: ["Reliable", "Calm", "Patient"],
      gift: "Being the fixed point in a storm.", watch: "Standing still when it's time to move.",
      strong: "A great peak: seen from far away.", weak: "A quiet hill: warmth makes you taller.",
    },
    己: {
      name: "The Garden", baziName: "己土", thing: "a garden", tagline: "Things grow around you.",
      traits: ["Nurturing", "Practical", "Adaptable"],
      gift: "Bringing out the best in people.", watch: "Feeding everyone but yourself.",
      strong: "Rich soil: there's plenty to give.", weak: "Light soil: rest is part of the harvest.",
    },
    庚: {
      name: "The Sword", baziName: "庚金", thing: "a sword", tagline: "You cut to the point.",
      traits: ["Decisive", "Direct", "Loyal"],
      gift: "Doing the hard thing first.", watch: "Winning the argument, losing the friend.",
      strong: "Forged steel: made for real challenges.", weak: "A fine blade: practice gives you your edge.",
    },
    辛: {
      name: "The Jewel", baziName: "辛金", thing: "a jewel", tagline: "You notice the details.",
      traits: ["Refined", "Precise", "Elegant"],
      gift: "Making ordinary things beautiful.", watch: "Polishing forever. Done is lovely too.",
      strong: "Finely made: you shine easily.", weak: "Still in the goldsmith's hands: care brings out the shine.",
    },
    壬: {
      name: "The Ocean", baziName: "壬水", thing: "an ocean", tagline: "You can't be held in place.",
      traits: ["Bold", "Curious", "Free"],
      gift: "Thinking bigger than the room you're in.", watch: "Flooding a plan before it can dry.",
      strong: "High tide: huge energy to steer.", weak: "A river on its way: it's finding the sea.",
    },
    癸: {
      name: "The Rain", baziName: "癸水", thing: "the rain", tagline: "You change things quietly.",
      traits: ["Gentle", "Intuitive", "Imaginative"],
      gift: "Getting through where force can't.", watch: "Taking on the mood of every room.",
      strong: "A long rain: it reaches every root.", weak: "Morning dew: small, clear, and precious.",
    },
  };

  // The same ten in Chinese, in an old-book voice (Keli, 2026-12-10), kept to words a high-school reader knows.
  // `kind` is the stem's yin or yang and element in plain words, for readers who don't know what 丁火 means.
  const PROFILES_ZH = {
    甲: {
      name: "大树", kind: "阳木", tagline: "根深不移，岁岁向上。", traits: ["沉稳", "守正", "有志"],
      gift: "人皆可倚，你担得起。", watch: "过刚易折，顺风亦是智慧。",
      strong: "根深蒂固，风雨难撼。", weak: "尚是幼苗，宜得沃土。",
    },
    乙: {
      name: "藤蔓", kind: "阴木", tagline: "遇墙则绕，逢隙即生。", traits: ["灵巧", "可亲", "坚韧"],
      gift: "无论何处，皆能生根。", watch: "依附太久，莫忘本色。",
      strong: "花开正盛，攀援极快。", weak: "新芽初发，得扶即高。",
    },
    丙: {
      name: "太阳", kind: "阳火", tagline: "你一出现，满室生光。", traits: ["热忱", "慷慨", "坦荡"],
      gift: "让人人都觉得被照见。", watch: "日不落则人倦，也要有黄昏。",
      strong: "日正当中，光芒难掩。", weak: "旭日初升，温和而渐高。",
    },
    丁: {
      name: "烛火", kind: "阴火", tagline: "暗处一灯，愈夜愈明。", traits: ["心细", "眼明", "情深"],
      gift: "人所未见，你独见之。", watch: "照人太久，莫忘添油。",
      strong: "焰稳风中，吹之不灭。", weak: "微火需护，有屏则明。",
    },
    戊: {
      name: "高山", kind: "阳土", tagline: "人去山在，岿然不动。", traits: ["可靠", "沉静", "能忍"],
      gift: "风雨之中，你是定处。", watch: "当行之时，莫再久立。",
      strong: "巍巍高峰，远近可望。", weak: "青青小丘，得暖则高。",
    },
    己: {
      name: "田园", kind: "阴土", tagline: "你在之处，万物生长。", traits: ["温厚", "务实", "随和"],
      gift: "善成人之美。", watch: "养尽众人，莫忘自身。",
      strong: "沃土千里，可予者多。", weak: "薄土一方，休养亦是收成。",
    },
    庚: {
      name: "宝剑", kind: "阳金", tagline: "一言中的，直指要害。", traits: ["果决", "直率", "忠义"],
      gift: "难事当先，从不回避。", watch: "争赢了理，莫丢了友。",
      strong: "百炼成钢，堪当大任。", weak: "好剑初成，磨砺方利。",
    },
    辛: {
      name: "珠玉", kind: "阴金", tagline: "毫厘之间，尽收眼底。", traits: ["精致", "细腻", "雅致"],
      gift: "寻常之物，经你而美。", watch: "打磨无尽，完成亦是一种美。",
      strong: "精雕细琢，自有光华。", weak: "尚在匠手，用心琢磨，光彩自现。",
    },
    壬: {
      name: "大海", kind: "阳水", tagline: "浩浩汤汤，不可困守。", traits: ["大胆", "好奇", "自在"],
      gift: "心比天高，所思甚远。", watch: "想法如潮，莫淹了计划。",
      strong: "大潮正涨，力大需舵。", weak: "江河在途，终将入海。",
    },
    癸: {
      name: "雨露", kind: "阴水", tagline: "润物无声，悄然改变。", traits: ["温柔", "敏感", "善想"],
      gift: "力所不及之处，你能慢慢渗透。", watch: "入何屋，染何情，莫随众绪起伏。",
      strong: "久雨绵绵，遍润诸根。", weak: "晨露一滴，小而清透。",
    },
  };

  const STEMS = Object.keys(PROFILES);

  // A character in a language: the English profile, with the Chinese texts laid over it for "zh".
  function profile(stem, language = "en") {
    return language === "zh" ? { ...PROFILES[stem], ...PROFILES_ZH[stem] } : PROFILES[stem];
  }

  // Finished paintings replace the code-drawn pictures above one by one; see art/character-prompts.md.
  // `layout` is how the painting sits in the scene: "stand" on the mountains, "vine", climbing up from the curve at the
  // right, "sun", the crow before its sun, above the curve beside the text, "lamp", a whole dark room, "jewel", hanging
  // above the curve, "mountain" or "field", standing on the curve's middle, "sword", slanting up from just above
  // the curve's highest peak, "sea", spread under the whole scene with the text on its right, "rain", whose ripples come down on a low
  // stretch of the curve, or "pine", rooted in the curve at the right with its branches reaching over the text. A painting with `night` is a dark painting that fills the scene
  // on every side, and `bloom` is where in it (in shares of the picture) the colors start to spread when it arrives.
  // `card` is the part of it a gallery card shows, in percent of the card, from its own `file` if it has one.
  const PAINTINGS = {
    甲: {
      file: "src/characters/jia.webp",
      width: 1368,
      height: 1704,
      layout: "pine",
      night: true,
      bloom: { x: 0.5, y: 0.12 },
      card: { file: "src/characters/jia-card.webp", width: 101, left: -0.5, top: -0.5 },
    },
    乙: {
      file: "src/characters/yi.webp",
      width: 1368,
      height: 1704,
      layout: "vine",
      night: true,
      bloom: { x: 0.68, y: 0.15 },
      card: { file: "src/characters/yi-card.webp", width: 101, left: -0.5, top: -0.5 },
    },
    丙: {
      file: "src/characters/bing.webp",
      width: 1368,
      height: 1704,
      layout: "sun",
      night: true,
      bloom: { x: 0.5, y: 0.36 },
      card: { file: "src/characters/bing-card.webp", width: 101, left: -0.5, top: -0.5 },
    },
    丁: {
      file: "src/characters/ding.webp",
      width: 2016,
      height: 1152,
      layout: "lamp",
      night: true,
      bloom: { x: 0.705, y: 0.45 },
      card: { file: "src/characters/ding-card.webp", width: 101, left: -0.5, top: -0.5 },
    },
    戊: {
      file: "src/characters/wu.webp",
      width: 1368,
      height: 1704,
      layout: "mountain",
      night: true,
      bloom: { x: 0.59, y: 0.3 },
      card: { file: "src/characters/wu-card.webp", width: 101, left: -0.5, top: -0.5 },
    },
    己: {
      file: "src/characters/ji.webp",
      width: 1368,
      height: 1704,
      layout: "field",
      night: true,
      bloom: { x: 0.55, y: 0.4 },
      card: { file: "src/characters/ji-card.webp", width: 101, left: -0.5, top: -0.5 },
    },
    庚: {
      file: "src/characters/geng.webp",
      width: 1950,
      height: 1500,
      layout: "sword",
      night: true,
      bloom: { x: 0.56, y: 0.4 },
      card: { file: "src/characters/geng-card.webp", width: 101, left: -0.5, top: -0.5 },
    },
    壬: {
      file: "src/characters/ren.webp",
      width: 1896,
      height: 906,
      layout: "sea",
      night: true,
      bloom: { x: 0.2, y: 0.49 },
      card: { file: "src/characters/ren-card.webp", width: 101, left: -0.5, top: -0.5 },
    },
    癸: {
      file: "src/characters/gui.webp",
      width: 985,
      height: 1346,
      layout: "rain",
      night: true,
      bloom: { x: 0.48, y: 0.56 },
      card: { file: "src/characters/gui-card.webp", width: 101, left: -0.5, top: -0.5 },
    },
    辛: {
      file: "src/characters/xin.webp",
      width: 1872,
      height: 1248,
      layout: "jewel",
      night: true,
      bloom: { x: 0.45, y: 0.3 },
      card: { file: "src/characters/xin-card.webp", width: 101, left: -0.5, top: -0.5 },
    },
  };

  // The whole site takes its colors from the visitor's character: the painting's ground for the page, the color of its
  // subject for the cards and the curve, and its brightest light for small marks. Those not yet repainted in the 丁火 way
  // have colors of their own for now. `curve`, if given, is a darker subject color for the curve's mountains, where a
  // large bright area would outshine the painting.
  const COLORS = {
    甲: { ground: "#2f353e", body: "#5e7563", light: "#d8b46a" }, // dawn blue-gray, pine needles, first light
    乙: { ground: "#312121", body: "#5b7a60", light: "#e6dcc0" }, // umber-mauve night, leaf green, pale blossom
    丙: { ground: "#341c0f", body: "#8a6232", light: "#e0643a" }, // dawn umber, ochre clouds, vermilion sun
    丁: { ground: "#1c2836", body: "#8a6436", light: "#e8b278" }, // night, lamp bronze, flame
    戊: { ground: "#352214", body: "#4b6a5c", light: "#d39a4a" }, // chestnut silk, blue-green mountain, the last sun
    己: { ground: "#362b10", body: "#75803f", light: "#e2b85a", curve: "#4f5a2c" }, // olive gold, rice leaves, ears
    庚: { ground: "#1b2021", body: "#64767e", light: "#dc6a4c" }, // charcoal teal, steel, the red tassel and leaves
    辛: { ground: "#1e2a21", body: "#8a7448", light: "#d8b77a" }, // dark green, old gold, gleam
    壬: { ground: "#17192a", body: "#56658a", light: "#c3cde6" }, // night indigo, the sea's lines, moonlit foam
    癸: { ground: "#232c2d", body: "#5f7a78", light: "#b9d2cd" }, // ink gray-cyan, wet leaves, the drop's glint
  };
  // Before a birthday is entered: plain ink, so the character's colors come as a surprise.
  const NO_CHARACTER_COLORS = { ground: "#262524", body: "#57554f", light: "#bdb7aa" };

  // `a` moved toward `b` by `amount` (0 to 1), both "#rrggbb".
  function mix(a, b, amount) {
    const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const [from, to] = [channels(a), channels(b)];
    return `#${from.map((value, i) => Math.round(value + (to[i] - value) * amount).toString(16).padStart(2, "0")).join("")}`;
  }

  function rgba(hex, alpha) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // The style.css colors for a character's page (or for no character yet), as {"--name": value}.
  function palette(stem) {
    const { ground, body, light, curve = body } = COLORS[stem] ?? NO_CHARACTER_COLORS;
    const black = "#000000";
    const paper = "#efe8d6";
    const moon = mix(mix(light, paper, 0.4), ground, 0.5);
    return {
      "--bg": mix(ground, black, 0.2),
      "--sky": ground,
      "--hero": `linear-gradient(to bottom, ${mix(ground, black, 0.1)}, ${ground})`,
      "--card": mix(body, black, 0.68),
      "--field": mix(body, black, 0.8),
      "--picture": mix(body, black, 0.5),
      "--card-sky": mix(body, black, 0.6),
      "--card-haze": mix(body, black, 0.5),
      "--border": mix(body, black, 0.4),
      "--grid": mix(body, black, 0.55),
      "--band": rgba(body, 0.12),
      "--text": paper,
      "--text-muted": mix(paper, body, 0.45),
      "--on-hero": paper,
      "--on-ground": paper,
      "--accent": light,
      "--link": light,
      "--pine": light,
      "--hill-far": mix(body, ground, 0.55),
      "--hill-mid": mix(body, ground, 0.7),
      "--hill-near": mix(body, ground, 0.85),
      "--mist": rgba(ground, 0.4),
      "--glow": `linear-gradient(to bottom, transparent, ${rgba(body, 0.3)} 50%, ${rgba(light, 0.32)} 92%)`,
      "--light": `linear-gradient(245deg, ${rgba(light, 0.6)}, transparent 52%, ${rgba(ground, 0.6)})`,
      "--moon": `radial-gradient(circle, ${moon} 0 25%, ${rgba(moon, 0.12)} 26%, ${rgba(moon, 0.04)} 40%, transparent 66%)`,
      "--peak": curve,
      "--slope": mix(curve, ground, 0.55),
      "--ground": mix(ground, black, 0.3),
      "--ground-deep": mix(ground, black, 0.45),
    };
  }

  // The picture as HTML. `label` names it for screen readers; without one it is decorative.
  function picture(stem, label) {
    const painting = PAINTINGS[stem];
    if (painting) {
      return `<img src="${painting.file}" alt="${label ?? ""}" width="${painting.width}" height="${painting.height}" />`;
    }
    const [background, shapes] = DRAWINGS[stem]();
    const access = label ? `role="img" aria-label="${label}"` : `aria-hidden="true"`;
    return `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice" ${access}><rect width="${WIDTH}" height="${HEIGHT}" fill="${background}"/>${shapes}</svg>`;
  }

  // The character for a day master, with the line that fits how strong the chart is.
  function forChart(chart, language = "en") {
    const character = profile(chart.dayStem, language);
    return { stem: chart.dayStem, ...character, strengthNote: chart.isStrong ? character.strong : character.weak };
  }

  return { STEMS, PROFILES, PROFILES_ZH, profile, PAINTINGS, COLORS, palette, picture, forChart };
})();
