// =========================================================
// 델피타로 / 챔바타로 — 몰입형 화면 전환(Scene) & 정통 5단계 셔플 의식 엔진
// =========================================================

const BRAND = window.APP_BRAND || {
  name: "델피타로",
  slug: "delphi-tarot",
  exportBg: "#080d21"
};

// ===== 씬 & 상단바 DOM =====
const ambientCanvas = document.getElementById("ambient-canvas");
const topbar = document.getElementById("topbar");
const brandHomeBtn = document.getElementById("brand-home-btn");
const journeyDots = document.getElementById("journey-dots");

const scenes = {
  intro: document.getElementById("scene-intro"),
  question: document.getElementById("scene-question"),
  count: document.getElementById("scene-count"),
  subtype: document.getElementById("scene-subtype"),
  ritual: document.getElementById("scene-ritual"),
  result: document.getElementById("scene-result")
};

// 인트로
const introEnterBtn = document.getElementById("intro-enter");
const introSkipBtn = document.getElementById("intro-skip");

// 질문 씬
const questionInput = document.getElementById("question");
const questionClearBtn = document.getElementById("question-clear");
const questionTipEl = document.getElementById("question-tip");
const qToCountBtn = document.getElementById("q-to-count-btn");

// 장수 선택 씬
const echoQuestionCount = document.getElementById("echo-question-count");
const portalOne = document.getElementById("portal-one");
const portalThree = document.getElementById("portal-three");
const countBackBtn = document.getElementById("count-back-btn");

// 유형 선택 씬
const echoQuestionSubtype = document.getElementById("echo-question-subtype");
const subtypeChapter = document.getElementById("subtype-chapter");
const subtypeTitle = document.getElementById("subtype-title");
const subtypeLead = document.getElementById("subtype-lead");
const subtypeGrid = document.getElementById("subtype-grid");
const subtypeBackBtn = document.getElementById("subtype-back-btn");

// 셔플 시네마 씬 DOM
const ritualBackBtn = document.getElementById("ritual-back-btn");
const ritualSpreadBadge = document.getElementById("ritual-spread-badge");
const miniDirSolo = document.getElementById("mini-dir-solo");
const miniDirOther = document.getElementById("mini-dir-other");
const tarotTable = document.getElementById("tarot-table");
const ritualDeckLayer = document.getElementById("ritual-deck-layer");
const cinemaFocus = document.getElementById("cinema-focus");
const cinemaFocusQuestion = document.getElementById("cinema-focus-question");
const cinemaFocusSub = document.getElementById("cinema-focus-sub");
const revealOverlay = document.getElementById("reveal-overlay");
const revealCardsBtn = document.getElementById("reveal-cards-btn");
const replayShuffleBtn = document.getElementById("replay-shuffle-btn");
const cinemaProgressBar = document.getElementById("cinema-progress-bar");
const skipRitualBtn = document.getElementById("skip-ritual-btn");

// 결과 씬
const resultCaptureWrap = document.getElementById("result-capture-wrap");
const resultTitle = document.getElementById("result-title");
const resultDirectionTag = document.getElementById("result-direction-tag");
const resultQuestion = document.getElementById("result-question");
const yesnoResultEl = document.getElementById("yesno-result");
const cardsEl = document.getElementById("cards");
const summaryEl = document.getElementById("summary");
const saveBtn = document.getElementById("save-btn");
const reshuffleBtn = document.getElementById("reshuffle-btn");
const againBtn = document.getElementById("again-btn");

// 모달 (타로 학습하기 / 에티켓)
const openLearnBtn = document.getElementById("open-learn-btn");
const openEtiquetteBtn = document.getElementById("open-etiquette-btn");
const learnModal = document.getElementById("learn-modal");
const etiquetteModal = document.getElementById("etiquette-modal");
const learnContent = document.getElementById("learn-content");

// ===== 앱 상태 =====
let currentScene = null;
let sceneTransitioning = false;
let selectedCount = 1;
let selectedSpreadId = "daily";

// 셔플 의식 상태
const VISUAL_CARD_COUNT = 28;
let visualCards = [];
let workingDeck = [];
let ritualStep = 1;
let ritualRunning = false;
let selectedPullSide = "right"; // "right"(혼자 점칠 때) | "left"(상대방 점칠 때)
let shuffleProgress = 0;
let swirlRafId = null;
let ritualTimers = [];
let readingModeLabel = "";

function scheduleRitual(fn, ms) {
  const id = setTimeout(() => {
    ritualTimers = ritualTimers.filter((t) => t !== id);
    fn();
  }, ms);
  ritualTimers.push(id);
  return id;
}

function clearRitualTimers() {
  ritualTimers.forEach((id) => clearTimeout(id));
  ritualTimers = [];
}

// =========================================================
// 은은한 별가루 파티클 캔버스 (전 씬 공용)
// =========================================================
function initAmbientCanvas() {
  if (!ambientCanvas) return;
  const ctx = ambientCanvas.getContext("2d");
  const resize = () => {
    ambientCanvas.width = window.innerWidth;
    ambientCanvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  const particles = Array.from({ length: 48 }, () => ({
    x: Math.random() * ambientCanvas.width,
    y: Math.random() * ambientCanvas.height,
    r: Math.random() * 1.7 + 0.5,
    vx: (Math.random() - 0.5) * 0.22,
    vy: -Math.random() * 0.32 - 0.06,
    alpha: Math.random() * 0.55 + 0.18
  }));

  function tick() {
    ctx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
    const dimFactor = currentScene === "intro" ? 1 : 0.48;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -10) {
        p.y = ambientCanvas.height + 10;
        p.x = Math.random() * ambientCanvas.width;
      }
      if (p.x < -10) p.x = ambientCanvas.width + 10;
      if (p.x > ambientCanvas.width + 10) p.x = -10;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(231, 199, 122, ${(p.alpha * dimFactor).toFixed(3)})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  tick();
}

// =========================================================
// 풀스크린 씬 전환 컨트롤러 (화면이 부드럽게 바뀌며 몰입)
// =========================================================
const JOURNEY_ORDER = ["question", "count", "subtype", "ritual", "result"];

function updateTopbarForScene(name) {
  const isIntro = name === "intro";
  topbar.classList.toggle("hidden", isIntro);

  const activeIdx = JOURNEY_ORDER.indexOf(name);
  journeyDots.querySelectorAll(".j-dot").forEach((dot, idx) => {
    dot.classList.toggle("done", idx < activeIdx);
    dot.classList.toggle("active", idx === activeIdx);
  });
}

function showScene(nextName, opts = {}) {
  const target = scenes[nextName];
  if (!target) return;
  if (sceneTransitioning && !opts.force) return;

  const prev = currentScene ? scenes[currentScene] : null;
  if (prev === target) return;

  stopSwirlLoops();
  ritualRunning = false;
  sceneTransitioning = true;

  const mountNext = () => {
    Object.values(scenes).forEach((s) => {
      if (s !== target) {
        s.classList.remove("mounted", "active", "leaving", "ready");
      }
    });

    currentScene = nextName;
    updateTopbarForScene(nextName);
    window.scrollTo({ top: 0, behavior: "instant" });

    target.classList.add("mounted");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        target.classList.add("active");
        if (nextName === "intro") {
          target.classList.add("ready");
        }
        sceneTransitioning = false;
        if (opts.onShown) opts.onShown();
      });
    });
  };

  if (prev && !opts.instant) {
    prev.classList.remove("active");
    prev.classList.add("leaving");
    setTimeout(mountNext, 300);
  } else {
    mountNext();
  }
}

// =========================================================
// SCENE 0 -> SCENE 1 -> SCENE 2 -> SCENE 3 흐름 연결
// =========================================================
function enterFromIntro() {
  showScene("question", {
    onShown: () => {
      showRandomTip();
      questionInput.focus({ preventScroll: true });
    }
  });
}

introEnterBtn.addEventListener("click", enterFromIntro);
introSkipBtn.addEventListener("click", enterFromIntro);
brandHomeBtn.addEventListener("click", () => {
  showScene("intro");
});

// 질문 씬 (Scene 1)
function showRandomTip() {
  const tip = QUESTION_TIPS[Math.floor(Math.random() * QUESTION_TIPS.length)];
  questionTipEl.innerHTML = `💡 <strong>질문 팁:</strong> ${tip}`;
}

questionInput.addEventListener("input", () => {
  questionClearBtn.classList.toggle("hidden", !questionInput.value);
});
questionClearBtn.addEventListener("click", () => {
  questionInput.value = "";
  questionClearBtn.classList.add("hidden");
  questionInput.focus();
});
questionInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    goToCountScene();
  }
});

document.querySelectorAll(".preset-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    questionInput.value = chip.dataset.q || "";
    questionClearBtn.classList.toggle("hidden", !questionInput.value);
  });
});

function syncEchoQuestion() {
  const q = questionInput.value.trim();
  const txt = q ? `"${q}"` : "";
  echoQuestionCount.textContent = txt;
  echoQuestionSubtype.textContent = txt;
}

function goToCountScene() {
  syncEchoQuestion();
  portalOne.classList.remove("picked");
  portalThree.classList.remove("picked");
  showScene("count");
}

qToCountBtn.addEventListener("click", goToCountScene);
countBackBtn.addEventListener("click", () => showScene("question"));

// 장수 선택 씬 (Scene 2) -> 유형 선택 씬 (Scene 3)
function pickCount(count, btnEl) {
  selectedCount = count;
  btnEl.classList.add("picked");
  renderSubtypeScene(count);
  setTimeout(() => showScene("subtype"), 180);
}

portalOne.addEventListener("click", () => pickCount(1, portalOne));
portalThree.addEventListener("click", () => pickCount(3, portalThree));

function renderSubtypeScene(count) {
  syncEchoQuestion();
  subtypeGrid.innerHTML = "";

  if (count === 1) {
    subtypeChapter.textContent = "제 3막 · 한 장 리딩 방식";
    subtypeTitle.textContent = "어떤 방식으로 답을 들어볼까요?";
    subtypeLead.textContent = "원하는 방식을 선택하면 바로 타로 셔플 테이블로 이동합니다.";
  } else {
    subtypeChapter.textContent = "제 3막 · 쓰리카드 유형 선택";
    subtypeTitle.textContent = "세 장 유형 중 하나를 선택하세요";
    subtypeLead.textContent = "질문의 성격에 가장 잘 맞는 쓰리카드 배열을 골라주세요.";
  }

  const list = SPREADS.filter((s) => s.count === count);
  list.forEach((s) => {
    const cleanTitle = s.title.replace(/✦\s*|\s*✦/g, "").replace(/^쓰리카드\s*·\s*/, "");
    const posHtml = s.positions
      .map((p, i) => `<span class="pos-chip"><span class="pos-n">${i + 1}</span>${p}</span>`)
      .join("");

    const card = document.createElement("button");
    card.type = "button";
    card.className = "subtype-card";
    card.innerHTML = `
      <div class="subtype-top">
        <span class="subtype-icon">${s.icon}</span>
        <span class="subtype-arrow">선택하여 셔플 시작 →</span>
      </div>
      <div class="subtype-name">${cleanTitle}</div>
      <p class="subtype-desc">${s.subtitle}</p>
      <div class="pos-list">${posHtml}</div>
    `;
    card.addEventListener("click", () => {
      selectedSpreadId = s.id;
      card.classList.add("picked");
      setTimeout(() => startRitual(), 180);
    });
    subtypeGrid.appendChild(card);
  });
}

subtypeBackBtn.addEventListener("click", () => {
  portalOne.classList.remove("picked");
  portalThree.classList.remove("picked");
  showScene("count");
});

// =========================================================
// SCENE 4 : 정통 5단계 타로 셔플 의식 (시각 벨벳 테이블)
// =========================================================
function initWorkingDeck() {
  workingDeck = TAROT_DECK.map((card) => ({
    card,
    sidewaysTopRight: Math.random() < 0.5
  }));
}

function mixWorkingDeck() {
  for (let i = workingDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = workingDeck[i];
    workingDeck[i] = workingDeck[j];
    workingDeck[j] = tmp;
  }
  workingDeck.forEach((entry) => {
    if (Math.random() < 0.5) {
      entry.sidewaysTopRight = !entry.sidewaysTopRight;
    }
  });
}

function cutWorkingDeck() {
  const cutIndex = Math.floor(workingDeck.length * (0.35 + Math.random() * 0.3));
  const topHalf = workingDeck.slice(0, cutIndex);
  const bottomHalf = workingDeck.slice(cutIndex);
  workingDeck = [...bottomHalf, ...topHalf];
}

function buildVisualCards() {
  ritualDeckLayer.innerHTML = "";
  visualCards = [];
  for (let i = 0; i < VISUAL_CARD_COUNT; i++) {
    const el = document.createElement("div");
    el.className = "ritual-card";
    el.style.zIndex = String(i + 1);
    const orbitRing = i % 2 === 0 ? 1 : 0.58;
    const baseAngle = (i / VISUAL_CARD_COUNT) * Math.PI * 2;
    el.innerHTML = `
      <span class="rc-crest">▴</span>
      <span class="rc-star">✦</span>
    `;
    ritualDeckLayer.appendChild(el);
    visualCards.push({
      el,
      ring: orbitRing,
      angle: baseAngle,
      spin: (i * 37) % 360,
      jitterR: (Math.random() - 0.5) * 18
    });
  }
}

function setCardTransform(vc, x, y, deg, scale = 1) {
  vc.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${deg.toFixed(1)}deg) scale(${scale})`;
}

function poseVerticalStack() {
  visualCards.forEach((vc, i) => {
    vc.el.classList.remove("swirling", "slow-gather");
    const offset = -i * 0.45;
    setCardTransform(vc, offset * 0.5, offset, 0, 1);
  });
}

function getTableRadii() {
  const rect = tarotTable.getBoundingClientRect();
  const rx = Math.min(230, Math.max(96, rect.width * 0.34));
  const ry = Math.min(155, Math.max(76, rect.height * 0.31));
  return { rx, ry };
}

function poseScatterFrame(deltaAngle = 0, instant = false) {
  const { rx, ry } = getTableRadii();
  visualCards.forEach((vc, i) => {
    if (instant) vc.el.classList.add("swirling");
    else vc.el.classList.remove("swirling", "slow-gather");

    vc.angle += deltaAngle * (0.78 + (i % 4) * 0.14);
    vc.spin += ((deltaAngle * 180) / Math.PI) * (i % 2 === 0 ? 1.35 : -0.95);
    const rFactor = vc.ring;
    const x = Math.cos(vc.angle) * (rx * rFactor + vc.jitterR);
    const y = Math.sin(vc.angle) * (ry * rFactor + vc.jitterR * 0.55);
    setCardTransform(vc, x, y, vc.spin, 0.96);
  });
}

function poseSidewaysGather(onComplete) {
  visualCards.forEach((vc, i) => {
    vc.el.classList.remove("swirling");
    vc.el.classList.add("slow-gather");
    const sidewaysDeg = i % 2 === 0 ? 90 : -90;
    vc.sidewaysDeg = sidewaysDeg;
    scheduleRitual(() => {
      const stackOffset = -i * 0.42;
      setCardTransform(vc, stackOffset * 0.4, stackOffset, sidewaysDeg, 1);
    }, i * 20);
  });

  const totalTime = VISUAL_CARD_COUNT * 20 + 1250;
  scheduleRitual(() => {
    visualCards.forEach((vc) => vc.el.classList.remove("slow-gather"));
    if (onComplete) onComplete();
  }, totalTime);
}

function animateLeftHandCut(onComplete) {
  cutWorkingDeck();
  const half = Math.floor(VISUAL_CARD_COUNT / 2);
  const { rx } = getTableRadii();
  const splitX = Math.min(96, rx * 0.55);

  visualCards.forEach((vc, i) => {
    const deg = vc.sidewaysDeg || 90;
    if (i >= half) {
      const pileIdx = i - half;
      setCardTransform(vc, -splitX, -pileIdx * 0.5, deg, 1);
    } else {
      setCardTransform(vc, splitX * 0.72, -i * 0.5, deg, 1);
    }
  });

  scheduleRitual(() => {
    visualCards.forEach((vc, i) => {
      const deg = vc.sidewaysDeg || 90;
      const newOrder = i < half ? i + (VISUAL_CARD_COUNT - half) : i - half;
      vc.el.style.zIndex = String(newOrder + 1);
      setCardTransform(vc, -newOrder * 0.2, -newOrder * 0.44, deg, 1);
    });
  }, 850);

  scheduleRitual(() => {
    if (onComplete) onComplete();
  }, 1700);
}

function animateStandDeckAndReadyReveal(pullSide) {
  const deltaDeg = pullSide === "right" ? 90 : -90;
  readingModeLabel =
    pullSide === "right"
      ? "혼자 점치기 · 오른쪽 당겨 세움"
      : "상대방 점치기 · 왼쪽 당겨 세움";

  visualCards.forEach((vc, i) => {
    const baseDeg = vc.sidewaysDeg || 90;
    const uprightDeg = baseDeg + deltaDeg;
    vc.finalDeg = uprightDeg;
    setCardTransform(vc, -i * 0.2, -i * 0.45, uprightDeg, 1);
  });

  const spread = SPREADS.find((s) => s.id === selectedSpreadId);
  const count = spread ? spread.count : 1;

  // 세워진 덱에서 1장 또는 3장을 중앙으로 펼친 뒤, 큰 "카드 보기" 버튼 표시
  scheduleRitual(() => {
    const topCards = visualCards.slice(-count).reverse();
    const spacing = count === 1 ? 0 : Math.min(118, tarotTable.clientWidth * 0.25);
    topCards.forEach((vc, idx) => {
      const targetX = count === 1 ? 0 : (idx - 1) * spacing;
      vc.el.style.zIndex = String(100 + idx);
      setCardTransform(vc, targetX, 0, vc.finalDeg || 0, 1.15);
    });
    setCinemaProgress(100);
  }, 700);

  scheduleRitual(() => {
    ritualRunning = false;
    cinemaFocus.classList.add("fade-out");
    revealOverlay.classList.remove("hidden");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        revealOverlay.classList.add("show");
      });
    });
  }, 1350);
}

function finalizeReadingFromDeck(pullSide) {
  const spread = SPREADS.find((s) => s.id === selectedSpreadId);
  if (!spread) return;

  if (!workingDeck.length) {
    initWorkingDeck();
    mixWorkingDeck();
  }

  const drawn = workingDeck.slice(0, spread.count).map((item) => ({
    card: item.card,
    isReversed: pullSide === "right" ? item.sidewaysTopRight : !item.sidewaysTopRight
  }));

  showReadingResult(drawn, spread);
}

function setCinemaProgress(pct) {
  if (cinemaProgressBar) {
    cinemaProgressBar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  }
}

function stopSwirlLoops() {
  clearRitualTimers();
  if (swirlRafId) {
    cancelAnimationFrame(swirlRafId);
    swirlRafId = null;
  }
}

function runAutoClockwiseSwirl(duration, onComplete) {
  mixWorkingDeck();
  const start = performance.now();
  let lastMix = start;

  function frame(now) {
    if (!ritualRunning || ritualStep !== 2) {
      swirlRafId = null;
      return;
    }
    const t = Math.min(1, (now - start) / duration);
    const speed = 0.058 * (1 - 0.28 * t);
    poseScatterFrame(speed, true);
    setCinemaProgress(14 + t * 44);

    if (now - lastMix > 600) {
      mixWorkingDeck();
      lastMix = now;
    }

    if (t < 1) {
      swirlRafId = requestAnimationFrame(frame);
    } else {
      swirlRafId = null;
      visualCards.forEach((vc) => vc.el.classList.remove("swirling"));
      if (onComplete) onComplete();
    }
  }
  swirlRafId = requestAnimationFrame(frame);
}

// 설명 박스 없이 5단계 시각 셔플 영상 자동 재생 -> 끝나면 중앙에 큰 "카드 보기" 버튼
function runCinemaShuffleMovie() {
  stopSwirlLoops();
  ritualRunning = true;

  const q = questionInput.value.trim();
  cinemaFocusQuestion.textContent = q ? `"${q}"` : "";
  cinemaFocusSub.textContent = "잠시 호흡을 가다듬고 마음속 질문에 집중하세요…";
  cinemaFocus.classList.remove("fade-out");
  revealOverlay.classList.remove("show");
  revealOverlay.classList.add("hidden");
  setCinemaProgress(5);

  initWorkingDeck();
  buildVisualCards();

  // 1) 안치 · 명상 (1.1초)
  ritualStep = 1;
  tarotTable.className = "tarot-table cinema-table stage-1";
  poseVerticalStack();

  scheduleRitual(() => {
    // 2) 양손 오른쪽(시계 방향) 원형 셔플 (2.9초)
    ritualStep = 2;
    tarotTable.className = "tarot-table cinema-table stage-2";
    cinemaFocusSub.textContent = "질문의 주제를 마음과 머릿속에 깊이 새겨 놓으세요…";
    poseScatterFrame(0.15, false);

    scheduleRitual(() => {
      runAutoClockwiseSwirl(2800, () => {
        // 3) 서두르지 말고 천천히 옆으로 눕혀 하나로 뭉치기 (~1.8초)
        ritualStep = 3;
        tarotTable.className = "tarot-table cinema-table stage-3";
        cinemaFocusSub.textContent = "서두르지 말고 천천히, 질문에 마음을 모아주세요…";
        setCinemaProgress(72);

        poseSidewaysGather(() => {
          // 4) 왼손으로 2단 컷트 후 다시 쌓기 (~1.7초)
          ritualStep = 4;
          tarotTable.className = "tarot-table cinema-table stage-4";
          cinemaFocusSub.textContent = "카드의 결이 당신의 질문에 맞추어 정렬되고 있습니다…";
          setCinemaProgress(86);

          animateLeftHandCut(() => {
            // 5) 방향 세우기 & 카드 펼치기 -> 중앙 대형 "카드 보기" 버튼 표시
            ritualStep = 5;
            tarotTable.className = "tarot-table cinema-table stage-5";
            cinemaFocusSub.textContent = "곧 당신을 위한 카드가 준비됩니다…";
            setCinemaProgress(95);
            animateStandDeckAndReadyReveal(selectedPullSide);
          });
        });
      });
    }, 220);
  }, 1050);
}

function startRitual() {
  const spread = SPREADS.find((s) => s.id === selectedSpreadId);
  if (!spread) return;

  ritualSpreadBadge.textContent = `${spread.title.replace(/✦\s*|\s*✦/g, "")} · ${spread.count}장`;

  showScene("ritual", {
    onShown: () => {
      runCinemaShuffleMovie();
    }
  });
}

miniDirSolo.addEventListener("click", () => {
  selectedPullSide = "right";
  miniDirSolo.classList.add("active");
  miniDirOther.classList.remove("active");
});
miniDirOther.addEventListener("click", () => {
  selectedPullSide = "left";
  miniDirOther.classList.add("active");
  miniDirSolo.classList.remove("active");
});

revealCardsBtn.addEventListener("click", () => {
  finalizeReadingFromDeck(selectedPullSide);
});

replayShuffleBtn.addEventListener("click", () => {
  runCinemaShuffleMovie();
});

ritualBackBtn.addEventListener("click", () => {
  renderSubtypeScene(selectedCount);
  showScene("subtype");
});

skipRitualBtn.addEventListener("click", () => {
  stopSwirlLoops();
  ritualRunning = false;
  initWorkingDeck();
  mixWorkingDeck();
  cutWorkingDeck();
  readingModeLabel = "빠른 리딩";
  finalizeReadingFromDeck(selectedPullSide);
});

// =========================================================
// SCENE 5 : 리딩 결과 렌더링
// =========================================================
function createCardElement(entry, position, index) {
  const { card, isReversed } = entry;
  const wrap = document.createElement("div");
  wrap.className = "card-wrap";

  const posLabel = document.createElement("div");
  posLabel.className = "position-label";
  posLabel.innerHTML = `<span class="pos-index">${index + 1}</span> ${position}`;
  wrap.appendChild(posLabel);

  const cardEl = document.createElement("div");
  cardEl.className = "card" + (isReversed ? " reversed" : "");

  const t = card.theme;
  const frontStyle = `--theme-top:${t.top};--theme-mid:${t.mid};--theme-bot:${t.bot};--theme-accent:${t.accent};`;

  cardEl.innerHTML = `
    <div class="card-inner">
      <div class="card-face card-back">
        <div class="back-frame">
          <div class="back-ornament">✦</div>
        </div>
      </div>
      <div class="card-face card-front" style="${frontStyle}">
        <div class="card-frame">
          <div class="card-roman">${card.roman}</div>
          <div class="card-scene">
            <img class="card-image" src="${card.image}" alt="${card.nameEn}" loading="lazy" />
          </div>
          <div class="card-banner">
            <div class="card-name">${card.name}</div>
            <div class="card-name-en">${card.nameEn}</div>
          </div>
          <div class="corner tl">❧</div>
          <div class="corner tr">❧</div>
          <div class="corner bl">❧</div>
          <div class="corner br">❧</div>
        </div>
      </div>
    </div>
  `;
  wrap.appendChild(cardEl);

  const orientationBadge = document.createElement("div");
  orientationBadge.className = "orientation-badge " + (isReversed ? "is-reversed" : "is-upright");
  orientationBadge.textContent = isReversed ? "역방향 (역위치)" : "정방향 (정위치)";
  wrap.appendChild(orientationBadge);

  const meaningData = isReversed ? card.reversed : card.upright;
  const meaning = document.createElement("div");
  meaning.className = "card-meaning";
  let frameBadge = "";
  if (isReversed && meaningData.frame && REVERSED_FRAMES[meaningData.frame]) {
    const f = REVERSED_FRAMES[meaningData.frame];
    frameBadge = `<div class="frame-badge" style="background:${f.color}22;border-color:${f.color}55;color:${f.color}"><span class="frame-badge-label">역방향 프레임</span> · ${f.label}</div>`;
  }
  meaning.innerHTML = `
    ${frameBadge}
    <div class="meaning-keywords">${meaningData.keywords}</div>
    <div class="meaning-text">${meaningData.text}</div>
  `;
  wrap.appendChild(meaning);

  cardEl.addEventListener("click", () => cardEl.classList.toggle("flipped"));
  return { wrap, cardEl, orientationBadge, meaning };
}

function renderCards(drawn, spread) {
  cardsEl.innerHTML = "";
  const nodes = drawn.map((entry, i) => createCardElement(entry, spread.positions[i] || `카드 ${i + 1}`, i));
  nodes.forEach((n) => cardsEl.appendChild(n.wrap));

  nodes.forEach((n, i) => {
    setTimeout(() => n.cardEl.classList.add("flipped"), 360 + i * 420);
    setTimeout(() => {
      n.orientationBadge.classList.add("visible");
      n.meaning.classList.add("visible");
    }, 360 + i * 420 + 820);
  });
}

function renderYesNoResult(entry) {
  const verdict = resolveYesNo(entry.card, entry.isReversed);
  const label = YESNO_LABELS[verdict];
  yesnoResultEl.className = "yesno-result tone-" + label.tone;
  yesnoResultEl.innerHTML = `
    <div class="yesno-big">${label.big}</div>
    <div class="yesno-sub">${label.sub}</div>
  `;
  yesnoResultEl.classList.remove("hidden");
  setTimeout(() => yesnoResultEl.classList.add("visible"), 1400);
}

function renderSummary(drawn) {
  if (drawn.length <= 1) {
    summaryEl.classList.add("hidden");
    return;
  }
  const reversedCount = drawn.filter((d) => d.isReversed).length;
  const majorCount = drawn.filter((d) => MAJOR_ARCANA.some((m) => m.name === d.card.name)).length;

  let tone;
  if (reversedCount === 0) {
    tone = "세 장의 카드가 모두 정위치(정방향)로 나왔습니다. 에너지의 흐름이 막힘없이 당신의 편에 서 있습니다. 지금 느끼는 방향으로 용기 내어 나아가세요.";
  } else if (reversedCount === drawn.length) {
    tone = "세 장의 카드가 모두 역위치(역방향)입니다. 서둘러 외부로 나아가기보다 잠시 멈추어 내면을 먼저 돌보고 막힌 지점을 점검할 때입니다.";
  } else {
    tone = `정위치 ${drawn.length - reversedCount}장과 역위치 ${reversedCount}장이 함께 나왔습니다. 순조롭게 나아갈 지점과 세심하게 돌아볼 지점이 공존하고 있습니다.`;
  }

  let majorNote = "";
  const majorRatio = majorCount / drawn.length;
  if (majorRatio >= 0.5) {
    majorNote = `<p class="major-note">⚡ 메이저 아르카나가 ${majorCount}장 나왔습니다. 삶의 <strong>중요한 전환점</strong>이 작용하고 있으니 작은 세부보다 큰 흐름에 주목하세요.</p>`;
  } else if (majorCount === 0) {
    majorNote = `<p class="major-note">🌱 모두 마이너 아르카나로 구성되었습니다. <strong>현실과 일상의 차원</strong>에서 움직이는 사안이며, 당신의 구체적인 선택과 태도로 충분히 방향을 바꿀 수 있습니다.</p>`;
  }

  summaryEl.innerHTML = `
    <h3>✦ 세 장의 전체 흐름 ✦</h3>
    <p>${tone}</p>
    ${majorNote}
  `;
  summaryEl.classList.remove("hidden");
  const delay = 360 + drawn.length * 420 + 820;
  setTimeout(() => summaryEl.classList.add("visible"), delay);
}

function showReadingResult(drawn, spread) {
  const question = questionInput.value.trim();
  resultTitle.textContent = spread.title;
  resultDirectionTag.textContent = readingModeLabel || "정통 셔플 리딩";
  resultQuestion.textContent = question ? `"${question}"` : "";

  summaryEl.classList.remove("visible");
  summaryEl.classList.add("hidden");
  yesnoResultEl.classList.remove("visible");
  yesnoResultEl.classList.add("hidden");

  showScene("result", {
    onShown: () => {
      renderCards(drawn, spread);
      if (spread.kind === "yesno") renderYesNoResult(drawn[0]);
      else renderSummary(drawn);
    }
  });
}

// PNG 이미지 저장
if (saveBtn) {
  saveBtn.addEventListener("click", async () => {
    if (typeof html2canvas !== "function") {
      alert("이미지 저장 라이브러리가 로드되지 않았습니다.");
      return;
    }
    saveBtn.disabled = true;
    saveBtn.textContent = "생성 중…";

    const hideEls = document.querySelectorAll(".export-hide");
    const onlyEls = document.querySelectorAll(".export-only");
    hideEls.forEach((el) => (el.style.visibility = "hidden"));
    onlyEls.forEach((el) => (el.style.display = "block"));

    try {
      const canvas = await html2canvas(resultCaptureWrap, {
        backgroundColor: BRAND.exportBg,
        scale: Math.min(2, window.devicePixelRatio || 1),
        useCORS: true,
        logging: false,
        windowWidth: document.documentElement.scrollWidth
      });
      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const ts = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
      const link = document.createElement("a");
      link.download = `${BRAND.slug}-${ts}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error(err);
      alert("이미지 저장 중 오류가 발생했습니다: " + err.message);
    } finally {
      hideEls.forEach((el) => (el.style.visibility = ""));
      onlyEls.forEach((el) => (el.style.display = ""));
      saveBtn.disabled = false;
      saveBtn.textContent = "📷 이미지로 저장";
    }
  });
}

reshuffleBtn.addEventListener("click", () => startRitual());
againBtn.addEventListener("click", () => {
  showScene("question", {
    onShown: () => {
      showRandomTip();
      questionInput.focus({ preventScroll: true });
    }
  });
});

// =========================================================
// 모달 : 타로 학습하기 & 리딩 에티켓
// =========================================================
function openModal(modalEl) {
  modalEl.classList.remove("hidden");
  document.body.classList.add("modal-open");
}
function closeModal(modalEl) {
  modalEl.classList.add("hidden");
  if (learnModal.classList.contains("hidden") && etiquetteModal.classList.contains("hidden")) {
    document.body.classList.remove("modal-open");
  }
}

openLearnBtn.addEventListener("click", () => {
  if (!learnContent.dataset.loaded) {
    renderLearnTab("journey");
    learnContent.dataset.loaded = "1";
  }
  openModal(learnModal);
});
openEtiquetteBtn.addEventListener("click", () => openModal(etiquetteModal));

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = document.getElementById(btn.dataset.closeModal);
    if (target) closeModal(target);
  });
});

[learnModal, etiquetteModal].forEach((m) => {
  m.addEventListener("click", (e) => {
    if (e.target === m) closeModal(m);
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!learnModal.classList.contains("hidden")) closeModal(learnModal);
    if (!etiquetteModal.classList.contains("hidden")) closeModal(etiquetteModal);
  }
});

document.querySelectorAll(".learn-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".learn-tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderLearnTab(btn.dataset.tab);
  });
});

function renderLearnTab(tab) {
  if (tab === "journey") {
    const cardsByStage = JOURNEY_STAGES.map((stage) => {
      const cards = MAJOR_ARCANA.filter((c) => c.journey === stage.id);
      return `
        <div class="stage-block">
          <div class="stage-head">
            <span class="stage-num">${stage.id}</span>
            <div>
              <div class="stage-title">${stage.title}</div>
              <div class="stage-range">${stage.range}</div>
            </div>
          </div>
          <p class="stage-desc">${stage.desc}</p>
          <div class="stage-cards">
            ${cards.map((c) => `<span class="stage-card"><span class="sc-roman">${c.roman}</span> ${c.name}</span>`).join("")}
          </div>
        </div>
      `;
    }).join("");
    learnContent.innerHTML = `
      <p class="learn-lead">메이저 아르카나 22장은 0번 바보에서 21번 세계에 이르는 하나의 서사 — <strong>"바보의 여정"</strong>을 이룹니다. 네 단계로 나누어 보면 카드 사이의 흐름이 보입니다.</p>
      <div class="stage-list">${cardsByStage}</div>
    `;
  } else if (tab === "numbers") {
    const rows = NUMEROLOGY.map((n) => `
      <div class="num-row">
        <div class="num-key">${n.n}</div>
        <div class="num-val">${n.meaning}</div>
      </div>
    `).join("");
    learnContent.innerHTML = `
      <p class="learn-lead">마이너 아르카나에서 <strong>수트(원소)</strong>가 "어떤 영역"을 알려준다면, <strong>숫자</strong>는 그 영역의 "어떤 단계"에 있는지를 보여줍니다.<br>
      예) <em>컵 3</em> = 감정 × 확장 = "감정적 기쁨, 우정의 축하"</p>
      <div class="num-grid">${rows}</div>
    `;
  } else if (tab === "suits") {
    const cards = SUIT_GUIDE.map((s) => `
      <div class="suit-card" style="--suit-top:${SUIT_THEME[s.key].top};--suit-mid:${SUIT_THEME[s.key].mid};--suit-bot:${SUIT_THEME[s.key].bot};">
        <div class="suit-header">
          <span class="suit-symbol">${s.symbol}</span>
          <div>
            <div class="suit-name">${s.name}</div>
            <div class="suit-element">${s.element}의 원소</div>
          </div>
        </div>
        <div class="suit-theme">${s.theme}</div>
        <div class="suit-meta">
          <span>🍃 ${s.season}</span>
          <span>🧭 ${s.direction}</span>
          <span>♈ ${s.astro}</span>
        </div>
      </div>
    `).join("");
    learnContent.innerHTML = `
      <p class="learn-lead">56장의 마이너 아르카나는 4개의 수트로 나뉘며, 각 수트는 고대 4원소(불·물·공기·흙)에 대응됩니다.</p>
      <div class="suit-grid">${cards}</div>
    `;
  } else if (tab === "frames") {
    const rows = Object.entries(REVERSED_FRAMES).map(([, f]) => `
      <div class="frame-row" style="border-left-color: ${f.color}">
        <div class="frame-label" style="color:${f.color}">${f.label}</div>
        <div class="frame-desc">${f.desc}</div>
      </div>
    `).join("");
    learnContent.innerHTML = `
      <p class="learn-lead">역방향은 단순히 "반대 의미"가 아닙니다. 정방향 에너지가 변형된 상태로, 다음 다섯 가지 프레임 중 하나로 읽을 수 있습니다. 이 앱은 역방향 카드에 가장 적합한 프레임을 자동으로 표시합니다.</p>
      <div class="frame-list">${rows}</div>
    `;
  }
}

// ========== 초기 구동 ==========
initAmbientCanvas();
showRandomTip();
showScene("intro", { instant: true });
