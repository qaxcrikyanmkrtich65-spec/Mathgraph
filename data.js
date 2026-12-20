const GRADE_LABELS = {
  5: "5-րդ դասարան",
  6: "6-րդ դասարան",
  7: "7-րդ դասարան",
  8: "8-րդ դասարան",
  9: "9-րդ դասարան"
};

const CATEGORY_LABELS = {
  algebra: "Հանրահաշիվ",
  geometry: "Երկրաչափություն",
  functions: "Ֆունկցիաներ",
  analysis: "Հավան․ և տվյալներ"
};

const RAW_GROUPS = [
  typeof GRADE5_TOPICS !== "undefined" ? GRADE5_TOPICS : [],
  typeof GRADE6_TOPICS !== "undefined" ? GRADE6_TOPICS : [],
  typeof GRADE7_TOPICS !== "undefined" ? GRADE7_TOPICS : [],
  typeof GRADE8_TOPICS !== "undefined" ? GRADE8_TOPICS : [],
  typeof GRADE9_TOPICS !== "undefined" ? GRADE9_TOPICS : []
];

const TOPICS = [];
RAW_GROUPS.forEach((group, gIdx) => {
  const cols = 3;
  group.forEach((topic, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    TOPICS.push({
      ...topic,
      x: typeof topic.x === "number" ? topic.x : 260 + gIdx * 760 + col * 240,
      y: typeof topic.y === "number" ? topic.y : 220 + row * 220
    });
  });
});