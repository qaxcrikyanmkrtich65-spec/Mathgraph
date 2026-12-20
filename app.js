const ALL_TOPICS = Array.isArray(TOPICS) ? TOPICS : [];
let selectedId = ALL_TOPICS[0]?.id || null;
let selectedGrade = "5";
let selectedChapter = "all";
let activeCategory = "all";
let searchQuery = "";
let viewMode = "focused";

let scale = 0.75, panX = 40, panY = 40;
let isDragging = false, dragStartX = 0, dragStartY = 0;

// Pages
const introScreen = document.getElementById("introScreen");
const pickerScreen = document.getElementById("pickerScreen");
const mapPage = document.getElementById("mapPage");
const lessonPage = document.getElementById("lessonPage");

// Picker
const pickGrade = document.getElementById("pickGrade");
const pickChapter = document.getElementById("pickChapter");
const pickTopic = document.getElementById("pickTopic");

// Map
const mapViewport = document.getElementById("mapViewport");
const mapCanvas = document.getElementById("mapCanvas");
const edgesSvg = document.getElementById("edgesSvg");
const nodesLayer = document.getElementById("nodesLayer");
const zoomLabel = document.getElementById("zoomLabel");
const searchInput = document.getElementById("searchInput");

// Lesson Book Page
const lessonCrumb = document.getElementById("lessonCrumb");
const bookTitle = document.getElementById("bookTitle");
const bookSections = document.getElementById("bookSections");
const bookFormula = document.getElementById("bookFormula");
const mediaImageBox = document.getElementById("mediaImageBox");
const lessonImage = document.getElementById("lessonImage");
const lessonImageCaption = document.getElementById("lessonImageCaption");
const mediaVideoBox = document.getElementById("mediaVideoBox");
const lessonVideoWrap = document.getElementById("lessonVideoWrap");
const interactiveBox = document.getElementById("interactiveBox");
const plotCanvas = document.getElementById("plotCanvas");
const plotSliders = document.getElementById("plotSliders");
const quizQuestion = document.getElementById("quizQuestion");
const quizInput = document.getElementById("quizInput");
const checkBtn = document.getElementById("checkBtn");
const quizFeedback = document.getElementById("quizFeedback");

function showPage(page) {
  pickerScreen.classList.add("hidden");
  mapPage.classList.add("hidden");
  lessonPage.classList.add("hidden");
  page.classList.remove("hidden");
  window.scrollTo(0, 0);
}

function initPicker() {
  const availableGrades = [5, 6, 7, 8, 9].filter((g) =>
    ALL_TOPICS.some((t) => String(t.grade) === String(g))
  );
  const grades = availableGrades.length ? availableGrades : [5, 6, 7, 8, 9];
  selectedGrade = String(grades[0]);

  pickGrade.innerHTML = grades
    .map((g) => `<option value="${g}">${GRADE_LABELS[g] || g + "-րդ դասարան"}</option>`)
    .join("");
  pickGrade.value = selectedGrade;
  fillChapters();
}

function fillChapters() {
  const pool = ALL_TOPICS.filter((t) => String(t.grade) === String(selectedGrade));
  const chapters = [...new Set(pool.map((t) => t.chapter))];
  pickChapter.innerHTML =
    `<option value="all">Բոլոր գլուխները</option>` +
    chapters.map((c) => `<option value="${c}">${c}</option>`).join("");
  selectedChapter = "all";
  fillTopics();
}

function fillTopics() {
  const pool = ALL_TOPICS.filter((t) => {
    const gOk = String(t.grade) === String(selectedGrade);
    const cOk = selectedChapter === "all" || t.chapter === selectedChapter;
    return gOk && cOk;
  });
  pickTopic.innerHTML = pool.map((t) => `<option value="${t.id}">${t.title}</option>`).join("");
  selectedId = pool[0]?.id || ALL_TOPICS[0]?.id || null;
}

pickGrade.addEventListener("change", () => { selectedGrade = pickGrade.value; fillChapters(); });
pickChapter.addEventListener("change", () => { selectedChapter = pickChapter.value; fillTopics(); });
pickTopic.addEventListener("change", () => { selectedId = pickTopic.value; });

function openMap(mode) {
  viewMode = mode;
  showPage(mapPage);
  renderMap();
  const target = ALL_TOPICS.find((t) => t.id === selectedId) || ALL_TOPICS[0];
  if (!target) return;
  scale = mode === "all" ? 0.52 : 0.85;
  panX = mapViewport.clientWidth * 0.45 - target.x * scale;
  panY = mapViewport.clientHeight * 0.45 - target.y * scale;
  applyTransform();
}

document.getElementById("openMapBtn").addEventListener("click", () => openMap("focused"));
document.getElementById("openAllMapBtn").addEventListener("click", () => openMap("all"));
document.getElementById("openLessonDirectBtn").addEventListener("click", () => {
  if (selectedId) openLessonPage(selectedId);
});
document.getElementById("backToPickerBtn").addEventListener("click", () => showPage(pickerScreen));
document.getElementById("backToMapBtn").addEventListener("click", () => openMap(viewMode));

function isVisible(topic) {
  const catOk = activeCategory === "all" || topic.category === activeCategory;
  const q = searchQuery.trim().toLowerCase();
  const sOk = !q || topic.title.toLowerCase().includes(q) || topic.chapter.toLowerCase().includes(q);
  if (viewMode === "all") return catOk && sOk;
  const gOk = String(topic.grade) === String(selectedGrade);
  const cOk = selectedChapter === "all" || topic.chapter === selectedChapter;
  return gOk && cOk && catOk && sOk;
}

function applyTransform() {
  mapCanvas.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
  zoomLabel.textContent = `${Math.round(scale * 100)}%`;
}

function renderMap() {
  edgesSvg.innerHTML = "";
  nodesLayer.innerHTML = "";

  ALL_TOPICS.forEach((topic) => {
    (topic.requires || []).forEach((reqId) => {
      const from = ALL_TOPICS.find((t) => t.id === reqId);
      if (!from) return;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const midX = (from.x + topic.x) / 2;
      path.setAttribute("d", `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${topic.y}, ${topic.x} ${topic.y}`);
      path.setAttribute("class", !isVisible(topic) || !isVisible(from) ? "edge dim" : "edge");
      edgesSvg.appendChild(path);
    });
  });

  ALL_TOPICS.forEach((topic) => {
    const el = document.createElement("div");
    el.className = "node" + (isVisible(topic) ? "" : " dim");
    el.style.left = `${topic.x}px`;
    el.style.top = `${topic.y}px`;
    el.innerHTML = `
      <div class="node-top">${topic.grade}-րդ · ${CATEGORY_LABELS[topic.category] || topic.category}</div>
      <div class="node-title">${topic.title}</div>
    `;
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      openLessonPage(topic.id);
    });
    nodesLayer.appendChild(el);
  });
}

function buildTextbookSections(topic) {
  const sections = [
    {
      title: "1. Դասագրքի բացատրություն",
      body: `<p>${topic.desc || ""}</p>`
    },
    {
      title: "2. Քայլ առ քայլ օրինակ",
      body: `<p>${topic.example || ""}</p><ul><li>Նախ վերլուծիր տրված մեծությունները։</li><li>Կիրառիր համապատասխան կանոնը կամ բանաձևը։</li></ul>`
    },
    {
      title: "3. Հուշում և լուծում",
      body: `<p><strong>Հուշում՝</strong> ${topic.hint || ""}</p><p><strong>Լուծում՝</strong> ${topic.solution || ""}</p>`
    }
  ];
  bookSections.innerHTML = sections.map((s) => `<section class="book-card"><h3>${s.title}</h3>${s.body}</section>`).join("");
}

function renderMedia(topic) {
  if (topic.image) {
    lessonImage.src = topic.image;
    lessonImageCaption.textContent = topic.imageCaption || "";
    mediaImageBox.classList.remove("hidden");
  } else {
    lessonImage.src = "";
    mediaImageBox.classList.add("hidden");
  }

  lessonVideoWrap.innerHTML = "";
  if (topic.video) {
    if (/\.(mp4|webm)(\?.*)?$/i.test(topic.video)) {
      lessonVideoWrap.innerHTML = `<video src="${topic.video}" controls preload="metadata"></video>`;
    } else {
      lessonVideoWrap.innerHTML = `<iframe src="${topic.video}" allowfullscreen loading="lazy"></iframe>`;
    }
    mediaVideoBox.classList.remove("hidden");
  } else {
    mediaVideoBox.classList.add("hidden");
  }
}

function renderPlot(type) {
  if (!type) return interactiveBox.classList.add("hidden");
  interactiveBox.classList.remove("hidden");
  plotSliders.innerHTML = "";
  const ctx = plotCanvas.getContext("2d");
  const w = plotCanvas.width, h = plotCanvas.height;
  const params = type === "linear" ? { k: 1, b: 0 } : { a: 0.5, b: 0, c: -1 };

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#334155";
    ctx.beginPath();
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.stroke();

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let px = 0; px <= w; px++) {
      const x = (px - w / 2) / 24;
      const y = type === "linear" ? params.k * x + params.b : params.a * x * x + params.b * x + params.c;
      const py = h / 2 - y * 24;
      px === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  Object.keys(params).forEach((key) => {
    const label = document.createElement("label");
    const span = document.createElement("span");
    span.textContent = `${key} = ${params[key]}`;
    const input = document.createElement("input");
    input.type = "range"; input.min = "-3"; input.max = "3"; input.step = "0.5"; input.value = params[key];
    input.addEventListener("input", () => { params[key] = Number(input.value); span.textContent = `${key} = ${params[key]}`; draw(); });
    label.append(span, input);
    plotSliders.appendChild(label);
  });
  draw();
}

function openLessonPage(id) {
  const topic = ALL_TOPICS.find((t) => t.id === id);
  if (!topic) return;
  selectedId = id;
  showPage(lessonPage);

  lessonCrumb.textContent = `${GRADE_LABELS[topic.grade] || topic.grade + "-րդ"} · ${topic.chapter}`;
  bookTitle.textContent = topic.title;
  bookFormula.textContent = topic.formula || "";
  buildTextbookSections(topic);
  renderMedia(topic);
  renderPlot(topic.plot);

  quizQuestion.textContent = topic.question || "";
  quizInput.value = "";
  quizFeedback.textContent = "";
}

document.getElementById("prevTopicBtn").addEventListener("click", () => {
  const idx = ALL_TOPICS.findIndex((t) => t.id === selectedId);
  if (idx > 0) openLessonPage(ALL_TOPICS[idx - 1].id);
});
document.getElementById("nextTopicBtn").addEventListener("click", () => {
  const idx = ALL_TOPICS.findIndex((t) => t.id === selectedId);
  if (idx >= 0 && idx < ALL_TOPICS.length - 1) openLessonPage(ALL_TOPICS[idx + 1].id);
});

checkBtn.addEventListener("click", () => {
  const topic = ALL_TOPICS.find((t) => t.id === selectedId);
  if (!topic) return;
  const val = quizInput.value.trim().toLowerCase().replace(",", ".");
  const ok = (topic.answers || []).some((a) => String(a).toLowerCase() === val);
  quizFeedback.textContent = ok ? "Ճիշտ է" : "Սխալ է, փորձիր գրատախտակի վրա";
  quizFeedback.className = "feedback " + (ok ? "ok" : "err");
});

// Board
(function initBoard() {
  const canvas = document.getElementById("boardCanvas");
  const ctx = canvas.getContext("2d");
  let drawing = false, color = "#f8fafc", eraser = false;

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (cx - r.left) * (canvas.width / r.width), y: (cy - r.top) * (canvas.height / r.height) };
  }
  function start(e) { drawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); }
  function move(e) {
    if (!drawing) return;
    const p = pos(e);
    ctx.strokeStyle = eraser ? "#0f172a" : color;
    ctx.lineWidth = eraser ? 18 : 2.5;
    ctx.lineCap = "round";
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  function stop() { drawing = false; }

  canvas.addEventListener("mousedown", start);
  canvas.addEventListener("mousemove", move);
  window.addEventListener("mouseup", stop);
  canvas.addEventListener("touchstart", start, { passive: true });
  canvas.addEventListener("touchmove", move, { passive: true });
  window.addEventListener("touchend", stop);

  document.querySelectorAll(".tool-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      eraser = false; color = btn.dataset.color;
      document.querySelectorAll(".tool-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });
  document.getElementById("eraserBtn").addEventListener("click", () => { eraser = true; });
  document.getElementById("clearBoardBtn").addEventListener("click", () => ctx.clearRect(0, 0, canvas.width, canvas.height));
})();

// Filters & Pan/Zoom
document.getElementById("categoryFilters").addEventListener("click", (e) => {
  if (!e.target.matches(".chip")) return;
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
  e.target.classList.add("active");
  activeCategory = e.target.dataset.cat;
  renderMap();
});
searchInput.addEventListener("input", (e) => { searchQuery = e.target.value; renderMap(); });

mapViewport.addEventListener("mousedown", (e) => {
  if (e.target.closest(".node") || e.target.closest(".map-controls")) return;
  isDragging = true; dragStartX = e.clientX - panX; dragStartY = e.clientY - panY;
});
window.addEventListener("mousemove", (e) => {
  if (!isDragging) return;
  panX = e.clientX - dragStartX; panY = e.clientY - dragStartY; applyTransform();
});
window.addEventListener("mouseup", () => { isDragging = false; });
mapViewport.addEventListener("wheel", (e) => {
  e.preventDefault();
  scale = Math.min(1.6, Math.max(0.35, scale + (e.deltaY < 0 ? 0.1 : -0.1)));
  applyTransform();
}, { passive: false });

document.getElementById("zoomInBtn").addEventListener("click", () => { scale = Math.min(1.6, scale + 0.1); applyTransform(); });
document.getElementById("zoomOutBtn").addEventListener("click", () => { scale = Math.max(0.35, scale - 0.1); applyTransform(); });
document.getElementById("centerBtn").addEventListener("click", () => { scale = 0.75; panX = 40; panY = 40; applyTransform(); });

// Intro
(function initIntro() {
  const canvas = document.getElementById("introCanvas");
  const startBtn = document.getElementById("startBtn");
  if (!introScreen || !canvas || !startBtn) return;
  const ctx = canvas.getContext("2d");
  let w = canvas.width = innerWidth, h = canvas.height = innerHeight, t = 0, id;
  addEventListener("resize", () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; });

  function draw() {
    t += 0.008;
    ctx.fillStyle = "#020617"; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 1.48 - Math.min(t * 90, 95), r = Math.max(w * 0.62, 520);
    const halo = ctx.createRadialGradient(cx, cy, r * 0.96, cx, cy, r * 1.07);
    halo.addColorStop(0, "rgba(56,189,248,0.7)"); halo.addColorStop(1, "rgba(2,6,23,0)");
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, r * 1.07, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#050b18"; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    id = requestAnimationFrame(draw);
  }
  draw();
  startBtn.addEventListener("click", () => {
    introScreen.classList.add("hide");
    showPage(pickerScreen);
    setTimeout(() => cancelAnimationFrame(id), 700);
  });
})();

initPicker();