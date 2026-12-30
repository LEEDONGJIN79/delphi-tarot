// =========================================================
// 델피타로 / 챔바타로 — 오프닝 인트로 & 정통 5단계 셔플 의식 & 리딩 엔진
// =========================================================

const BRAND = window.APP_BRAND || {
  name: "델피타로",
  slug: "delphi-tarot",
  exportBg: "#080d21"
};

// DOM 참조
const introOverlay = document.getElementById("intro-overlay");
const introCanvas = document.getElementById("intro-canvas");
const introEnterBtn = document.getElementById("intro-enter");
const introSkipBtn = document.getElementById("intro-skip");
const replayIntroBtn = document.getElementById("replay-intro-btn");

const setupEl = document.getElementById("setup");
const ritualEl = document.getElementById("ritual");
const resultEl = document.getElementById("result");

const questionInput = document.getElementById("question");
const questionClearBtn = document.getElementById("question-clear");
const questionTipEl = document.getElementById("question-tip");

const countOneBtn = document.getElementById("count-one-btn");
const countThreeBtn = document.getElementById("count-three-btn");
const oneSubtypeWrap = document.getElementById("one-subtype-wrap");
const threeSubtypeWrap = document.getElementById("three-subtype-wrap");
const oneSpreadOptionsEl = document.getElementById("one-spread-options");
const threeSpreadOptionsEl = document.getElementById("three-spread-options");
const spreadInfoEl = document.getElementById("spread-info");
const startRitualBtn = document.getElementById("start-ritual-btn");

// 셔플 의식 DOM
const ritualBackBtn = document.getElementById("ritual-back-btn");
const ritualSpreadBadge = document.getElementById("ritual-spread-badge");
const ritualQuestionText = document.getElementById("ritual-question-text");
const ritualStepper = document.getElementById("ritual-stepper");
const tarotTable = document.getElementById("tarot-table");
const ritualDeckLayer = document.getElementById("ritual-deck-layer");
const tableCaption = document.getElementById("table-caption");
const shuffleMeterWrap = document.getElementById("shuffle-meter-wrap");
const shuffleMeterFill = document.getElementById("shuffle-meter-fill");
const shuffleMeterPct = document.getElementById("shuffle-meter-pct");
const tablePullLeft = document.getElementById("table-pull-left");
const tablePullRight = document.getElementById("table-pull-right");
const rgStepTag = document.getElementById("rg-step-tag");
const rgTitle = document.getElementById("rg-title");
const rgDesc = document.getElementById("rg-desc");
const rgActions = document.getElementById("rg-actions");
const skipRitualBtn = document.getElementById("skip-ritual-btn");

// 결과 DOM
const resultTitle = document.getElementById("result-title");
const resultDirectionTag = document.getElementById("result-direction-tag");
const resultQuestion = document.getElementById("result-question");
const yesnoResultEl = document.getElementById("yesno-result");
const cardsEl = document.getElementById("cards");
const summaryEl = document.getElementById("summary");
const saveBtn = document.getElementById("save-btn");
const reshuffleBtn = document.getElementById("reshuffle-btn");
const againBtn = document.getElementById("again-btn");

// 학습 섹션 DOM
const learnToggle = document.getElementById("learn-toggle");
const learnBody = document.getElementById("learn-body");
const learnContent = document.getElementById("learn-content");

// ========== 앱 상태 ==========
let selectedCount = 1;           // 1 또는 3
let selectedOneId = "daily";     // "daily" | "yesno"
let selectedThreeId = "three-ppf"; // 4종 쓰리카드 중 택1
let selectedSpreadId = "daily";

// 셔플 의식 상태
const VISUAL_CARD_COUNT = 28;
let visualCards = [];
let workingDeck = []; // 78장 각각 { card, sidewaysTopRight: boolean }
let ritualStep = 1;
let ritualBusy = false;
let shuffleProgress = 0;
let swirlRafId = null;
let autoSwirlTimer = null;
let pointerDragging = false;
let lastPointerAngle = null;
let readingModeLabel = "";

// =========================================================
// 1. 오프닝 인트로 & 별가루 파티클 캔버스
// =========================================================
let introAnimId = null;
let introParticles = [];

function initIntroCanvas() {
  if (!introCanvas) return;
  const ctx = introCanvas.getContext("2d");
  const resize = () => {
    introCanvas.width = window.innerWidth;
    introCanvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  introParticles = Array.from({ length: 55 }, () => ({
    x: Math.random() * introCanvas.width,
    y: Math.random() * introCanvas.height,
    r: Math.random() * 1.8 + 0.5,
    vx: (Math.random() - 0.5) * 0.25,
    vy: -Math.random() * 0.35 - 0.08,
    alpha: Math.random() * 0.65 + 0.2
  }));

  function tick() {
    if (introOverlay.classList.contains("hidden")) {
      introAnimId = null;
      return;
    }
    ctx.clearRect(0, 0, introCanvas.width, introCanvas.height);
    for (const p of introParticles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -10) {
        p.y = introCanvas.height + 10;
        p.x = Math.random() * introCanvas.width;
      }
      if (p.x < -10) p.x = introCanvas.width + 10;
      if (p.x > introCanvas.width + 10) p.x = -10;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(231, 199, 122, ${p.alpha})`;
      ctx.fill();
    }
    introAnimId = requestAnimationFrame(tick);
  }
  if (!introAnimId) tick();
}

function openIntro() {
  introOverlay.classList.remove("hidden", "closing", "ready");
  document.body.classList.add("intro-lock");
  initIntroCanvas();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      introOverlay.classList.add("ready");
    });
  });
}

function closeIntro() {
  introOverlay.classList.add("closing");
  document.body.classList.remove("intro-lock");
  setTimeout(() => {
    introOverlay.classList.add("hidden");
    if (questionInput && !setupEl.classList.contains("hidden")) {
      questionInput.focus({ preventScroll: true });
    }
  }, 720);
}

introEnterBtn.addEventListener("click", closeIntro);
introSkipBtn.addEventListener("click", closeIntro);
replayIntroBtn.addEventListener("click", openIntro);

// =========================================================
// 학습 섹션 (바보의 여정 · 숫자 · 4원소 수트 · 역방향 5프레임)
// =========================================================
learnToggle.addEventListener("click", () => {
  const isHidden = learnBody.classList.toggle("hidden");
  learnToggle.querySelector(".learn-chevron").textContent = isHidden ? "▾" : "▴";
  if (!isHidden && !learnContent.dataset.loaded) {
    renderLearnTab("journey");
    learnContent.dataset.loaded = "1";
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

// =========================================================
// 2~4. 질문 입력 · 한장/세장 선택 · 쓰리카드 유형 선택
// =========================================================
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

document.querySelectorAll(".preset-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    questionInput.value = chip.dataset.q || "";
    questionClearBtn.classList.toggle("hidden", !questionInput.value);
  });
});

function setCardCount(count) {
  selectedCount = count;
  countOneBtn.classList.toggle("active", count === 1);
  countThreeBtn.classList.toggle("active", count === 3);

  oneSubtypeWrap.classList.toggle("hidden", count !== 1);
  threeSubtypeWrap.classList.toggle("hidden", count !== 3);

  selectedSpreadId = count === 1 ? selectedOneId : selectedThreeId;
  renderSubtypeOptions();
  renderSpreadInfo();
}

countOneBtn.addEventListener("click", () => setCardCount(1));
countThreeBtn.addEventListener("click", () => setCardCount(3));

function createSpreadButton(s, isActive, onSelect) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "spread-btn" + (isActive ? " active" : "");
  const cleanTitle = s.title.replace(/✦\s*|\s*✦/g, "").replace(/^쓰리카드\s*·\s*/, "");
  btn.innerHTML = `
    <span class="spread-icon">${s.icon}</span>
    <span class="spread-body">
      <span class="spread-title">${cleanTitle}</span>
      <span class="spread-desc">${s.subtitle}</span>
    </span>
  `;
  btn.addEventListener("click", () => onSelect(s.id));
  return btn;
}

function renderSubtypeOptions() {
  oneSpreadOptionsEl.innerHTML = "";
  threeSpreadOptionsEl.innerHTML = "";

  SPREADS.filter((s) => s.count === 1).forEach((s) => {
    oneSpreadOptionsEl.appendChild(
      createSpreadButton(s, s.id === selectedOneId, (id) => {
        selectedOneId = id;
        selectedSpreadId = id;
        renderSubtypeOptions();
        renderSpreadInfo();
      })
    );
  });

  SPREADS.filter((s) => s.count === 3).forEach((s) => {
    threeSpreadOptionsEl.appendChild(
      createSpreadButton(s, s.id === selectedThreeId, (id) => {
        selectedThreeId = id;
        selectedSpreadId = id;
        renderSubtypeOptions();
        renderSpreadInfo();
      })
    );
  });
}

function renderSpreadInfo() {
  const s = SPREADS.find((x) => x.id === selectedSpreadId);
  if (!s) return;
  const positionsHtml = s.positions
    .map((p, i) => `<span class="pos-chip"><span class="pos-n">${i + 1}</span>${p}</span>`)
    .join("");
  spreadInfoEl.innerHTML = `
    <span class="spread-info-label">뽑을 카드 자리 (${s.count}장)</span>
    <div class="pos-list">${positionsHtml}</div>
  `;
}

// =========================================================
// 5~6. 정통 5단계 타로 셔플 의식 (시각 벨벳 테이블 애니메이션)
// =========================================================

// 78장 덱 초기화 (모두 뒤집은 채 세로로 가지런히 놓인 상태)
function initWorkingDeck() {
  workingDeck = TAROT_DECK.map((card) => ({
    card,
    // 가로로 눕혔을 때 카드의 '윗부분(머리)'이 오른쪽을 향하는지 여부
    sidewaysTopRight: Math.random() < 0.5
  }));
}

// Fisher-Yates 섞기 + 원형 셔플 시 카드 방향 무작위 회전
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

// 4단계 왼손 2단 컷트 반영
function cutWorkingDeck() {
  const cutIndex = Math.floor(workingDeck.length * (0.35 + Math.random() * 0.3));
  const topHalf = workingDeck.slice(0, cutIndex);
  const bottomHalf = workingDeck.slice(cutIndex);
  workingDeck = [...bottomHalf, ...topHalf];
}

// 시각용 28장 카드 DOM 생성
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

// [1단계 시각] 카드를 모두 뒤집은 채 하나로 모아 테이블 중앙에 세로 안치
function poseVerticalStack() {
  visualCards.forEach((vc, i) => {
    vc.el.classList.remove("swirling", "slow-gather");
    const offset = -i * 0.45;
    setCardTransform(vc, offset * 0.5, offset, 0, 1);
  });
}

// [2단계 시각] 테이블 위에 덮어 놓은 채 오른쪽(시계) 방향으로 원을 그리며 섞기
function getTableRadii() {
  const rect = tarotTable.getBoundingClientRect();
  const rx = Math.min(165, Math.max(88, rect.width * 0.31));
  const ry = Math.min(96, Math.max(58, rect.height * 0.27));
  return { rx, ry };
}

function poseScatterFrame(deltaAngle = 0, instant = false) {
  const { rx, ry } = getTableRadii();
  visualCards.forEach((vc, i) => {
    if (instant) {
      vc.el.classList.add("swirling");
    } else {
      vc.el.classList.remove("swirling", "slow-gather");
    }
    // 시계 방향(오른쪽 회전): 화면 좌표계(x 우측+, y 하단+)에서 angle 증가 = 시계 방향!
    vc.angle += deltaAngle * (0.78 + (i % 4) * 0.14);
    vc.spin += (deltaAngle * 180) / Math.PI * (i % 2 === 0 ? 1.35 : -0.95);
    const rFactor = vc.ring;
    const x = Math.cos(vc.angle) * (rx * rFactor + vc.jitterR);
    const y = Math.sin(vc.angle) * (ry * rFactor + vc.jitterR * 0.5);
    setCardTransform(vc, x, y, vc.spin, 0.96);
  });
}

// [3단계 시각] 서두르지 말고 천천히.. 옆으로 눕혀서(가로 90°) 하나로 뭉쳐 놓기
function poseSidewaysGather(onComplete) {
  ritualBusy = true;
  visualCards.forEach((vc, i) => {
    vc.el.classList.remove("swirling");
    vc.el.classList.add("slow-gather");
    // 카드마다 절반은 +90°, 절반은 -90°로 옆으로 눕힌 채(정·역 잠재 상태) 천천히 중앙으로 모임
    const sidewaysDeg = i % 2 === 0 ? 90 : -90;
    vc.sidewaysDeg = sidewaysDeg;
    const delay = i * 28;
    setTimeout(() => {
      const stackOffset = -i * 0.42;
      setCardTransform(vc, stackOffset * 0.4, stackOffset, sidewaysDeg, 1);
    }, delay);
  });

  const totalTime = VISUAL_CARD_COUNT * 28 + 1350;
  setTimeout(() => {
    visualCards.forEach((vc) => vc.el.classList.remove("slow-gather"));
    ritualBusy = false;
    if (onComplete) onComplete();
  }, totalTime);
}

// [4단계 시각] 왼손으로 2개로 나누어(컷트) 놓았다가 다시 하나로 쌓아 놓기
function animateLeftHandCut(onComplete) {
  ritualBusy = true;
  cutWorkingDeck();
  const half = Math.floor(VISUAL_CARD_COUNT / 2);
  const { rx } = getTableRadii();
  const splitX = Math.min(86, rx * 0.62);

  tarotTable.classList.add("cutting");
  tableCaption.textContent = "왼손으로 덱의 윗부분을 들어 왼쪽에 나누어 놓습니다…";

  // 1) 윗더미를 왼쪽(왼손 방향)으로 나누기
  visualCards.forEach((vc, i) => {
    const deg = vc.sidewaysDeg || 90;
    if (i >= half) {
      const pileIdx = i - half;
      setCardTransform(vc, -splitX, -pileIdx * 0.5, deg, 1);
    } else {
      setCardTransform(vc, splitX * 0.68, -i * 0.5, deg, 1);
    }
  });

  // 2) 잠시 후 오른쪽(기존 아랫더미)을 들어 왼쪽 더미 위에 다시 하나로 쌓기
  setTimeout(() => {
    tableCaption.textContent = "나누었던 두 더미를 다시 하나로 차분히 쌓아 올립니다…";
    visualCards.forEach((vc, i) => {
      const deg = vc.sidewaysDeg || 90;
      // 쌓는 순서 교차(아랫더미가 위로 올라감)
      const newOrder = i < half ? i + (VISUAL_CARD_COUNT - half) : i - half;
      vc.el.style.zIndex = String(newOrder + 1);
      setCardTransform(vc, -newOrder * 0.2, -newOrder * 0.44, deg, 1);
    });
  }, 1050);

  setTimeout(() => {
    tarotTable.classList.remove("cutting");
    tableCaption.textContent = "2단 컷트 후 다시 하나의 덱으로 쌓았습니다";
    ritualBusy = false;
    if (onComplete) onComplete();
  }, 2050);
}

// [5단계 시각] 방향 결정: 혼자(오른쪽을 잡아당겨 세우기) vs 상대방(왼쪽을 잡고 세우기)
function animateStandDeckAndDeal(pullSide) {
  if (ritualBusy) return;
  ritualBusy = true;
  tarotTable.classList.remove("awaiting-direction");

  // 오른쪽 당겨 세우기 = 시계 방향(+90°) 회전 / 왼쪽 잡고 세우기 = 반시계 방향(-90°) 회전
  const deltaDeg = pullSide === "right" ? 90 : -90;
  readingModeLabel =
    pullSide === "right"
      ? "혼자 점치기 · 오른쪽 당겨 세움"
      : "상대방 점치기 · 왼쪽 당겨 세움";

  tableCaption.textContent =
    pullSide === "right"
      ? "카드의 오른쪽을 잡아당기듯 세워 정·역위치 방향을 확정합니다…"
      : "카드의 왼쪽을 잡고 잡아당기듯 세워 정·역위치 방향을 확정합니다…";

  visualCards.forEach((vc, i) => {
    const baseDeg = vc.sidewaysDeg || 90;
    const uprightDeg = baseDeg + deltaDeg; // 0° 또는 ±180° (정위치 / 역위치!)
    vc.finalDeg = uprightDeg;
    setCardTransform(vc, -i * 0.2, -i * 0.45, uprightDeg, 1);
  });

  const spread = SPREADS.find((s) => s.id === selectedSpreadId);
  const count = spread ? spread.count : 1;

  // 세워진 덱 위에서 1장 또는 3장을 테이블 앞으로 스르륵 펼쳐 보여준 뒤 결과로 전환
  setTimeout(() => {
    tableCaption.textContent = `세워진 덱에서 ${count}장의 카드를 테이블 위에 펼칩니다…`;
    const topCards = visualCards.slice(-count).reverse();
    const spacing = count === 1 ? 0 : Math.min(96, tarotTable.clientWidth * 0.26);
    topCards.forEach((vc, idx) => {
      const targetX = count === 1 ? 0 : (idx - 1) * spacing;
      vc.el.style.zIndex = String(100 + idx);
      setCardTransform(vc, targetX, 8, vc.finalDeg || 0, 1.12);
    });
  }, 850);

  setTimeout(() => {
    ritualBusy = false;
    finalizeReadingFromDeck(pullSide);
  }, 1800);
}

// 셔플된 workingDeck에서 방향 규칙에 맞춰 실제 리딩 카드 추출
function finalizeReadingFromDeck(pullSide) {
  const spread = SPREADS.find((s) => s.id === selectedSpreadId);
  if (!spread) return;

  if (!workingDeck.length) {
    initWorkingDeck();
    mixWorkingDeck();
  }

  // 물리적 방향 결정:
  // 가로로 놓인 카드의 윗머리(top)가 오른쪽에 있을 때:
  // - 오른쪽을 아래(몸쪽)로 잡아당겨 세우면(+90° 시계 회전) 윗머리가 아래로 가므로 역방향, 왼쪽에 있던 카드는 정방향!
  // - 반대로 왼쪽을 아래로 잡아당겨 세우면(-90° 반시계 회전) 정·역위치가 정확히 반전됨!
  const drawn = workingDeck.slice(0, spread.count).map((item) => {
    const isReversed =
      pullSide === "right" ? item.sidewaysTopRight : !item.sidewaysTopRight;
    return {
      card: item.card,
      isReversed
    };
  });

  showReadingResult(drawn, spread);
}

// 2단계 집중도 게이지 업데이트
function updateShuffleMeter(val) {
  shuffleProgress = Math.min(100, Math.max(0, val));
  shuffleMeterFill.style.width = `${shuffleProgress}%`;
  shuffleMeterPct.textContent = `${Math.round(shuffleProgress)}%`;

  const nextBtn = document.getElementById("rg-step2-next");
  if (nextBtn && shuffleProgress >= 100) {
    nextBtn.disabled = false;
    tableCaption.textContent = "충분히 골고루 섞였습니다. 더 섞거나 다음 단계로 넘어가세요.";
  }
}

function stopSwirlLoops() {
  if (swirlRafId) {
    cancelAnimationFrame(swirlRafId);
    swirlRafId = null;
  }
  if (autoSwirlTimer) {
    clearTimeout(autoSwirlTimer);
    autoSwirlTimer = null;
  }
  pointerDragging = false;
  lastPointerAngle = null;
}

// 버튼 클릭으로 부드럽게 오른쪽(시계) 방향 원형 셔플 실행
function runAutoClockwiseSwirl() {
  if (ritualStep !== 2) return;
  stopSwirlLoops();
  mixWorkingDeck();

  const start = performance.now();
  const duration = 1900;
  const startProg = shuffleProgress;
  const targetProg = Math.min(100, startProg + 60 >= 95 ? 100 : startProg + 65);

  tableCaption.textContent = "양손으로 오른쪽(시계 방향) 원을 그리며 골고루 섞고 있습니다…";

  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    const speed = 0.055 * (1 - 0.35 * t);
    poseScatterFrame(speed, true);
    updateShuffleMeter(startProg + (targetProg - startProg) * t);

    if (t < 1 && ritualStep === 2) {
      swirlRafId = requestAnimationFrame(frame);
    } else {
      swirlRafId = null;
      visualCards.forEach((vc) => vc.el.classList.remove("swirling"));
      updateShuffleMeter(100);
    }
  }
  swirlRafId = requestAnimationFrame(frame);
}

// 테이블 위에서 마우스/손가락으로 직접 원을 그리며 섞기 지원
function getAngleFromTableCenter(clientX, clientY) {
  const rect = tarotTable.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height * 0.45;
  return Math.atan2(clientY - cy, clientX - cx);
}

tarotTable.addEventListener("pointerdown", (e) => {
  if (ritualStep !== 2 || ritualBusy) return;
  if (e.target.closest("button")) return;
  pointerDragging = true;
  lastPointerAngle = getAngleFromTableCenter(e.clientX, e.clientY);
  tarotTable.setPointerCapture(e.pointerId);
});

tarotTable.addEventListener("pointermove", (e) => {
  if (!pointerDragging || ritualStep !== 2) return;
  const angle = getAngleFromTableCenter(e.clientX, e.clientY);
  if (lastPointerAngle !== null) {
    let diff = angle - lastPointerAngle;
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;

    // 오른쪽(시계 방향, diff > 0)으로 원을 그릴 때 더 빠르게 섞임
    const stepDelta = diff >= 0 ? Math.max(0.02, diff * 0.85) : Math.abs(diff) * 0.3;
    poseScatterFrame(stepDelta, true);
    mixWorkingDeck();
    updateShuffleMeter(shuffleProgress + Math.abs(diff) * 14 + 0.8);
  }
  lastPointerAngle = angle;
});

function endPointerSwirl() {
  if (!pointerDragging) return;
  pointerDragging = false;
  lastPointerAngle = null;
  visualCards.forEach((vc) => vc.el.classList.remove("swirling"));
}
tarotTable.addEventListener("pointerup", endPointerSwirl);
tarotTable.addEventListener("pointercancel", endPointerSwirl);

// 5단계 테이블 좌/우 핸들 클릭 연결
tablePullLeft.addEventListener("click", () => {
  if (ritualStep === 5 && !ritualBusy) animateStandDeckAndDeal("left");
});
tablePullRight.addEventListener("click", () => {
  if (ritualStep === 5 && !ritualBusy) animateStandDeckAndDeal("right");
});

// 스텝퍼 및 안내 UI 렌더링
function updateStepperUI(step) {
  ritualStepper.querySelectorAll(".r-step").forEach((li) => {
    const s = Number(li.dataset.step);
    li.classList.toggle("done", s < step);
    li.classList.toggle("active", s === step);
  });
  tarotTable.className = `tarot-table stage-${step}`;
}

function goToRitualStep(step) {
  stopSwirlLoops();
  ritualStep = step;
  updateStepperUI(step);
  shuffleMeterWrap.classList.toggle("hidden", step !== 2);

  if (step === 1) {
    poseVerticalStack();
    tableCaption.textContent = "카드를 모두 뒤집어 하나로 모아 테이블 위에 올려놓았습니다";
    rgStepTag.textContent = "제 1단계 · 명상과 안치";
    rgTitle.textContent = "카드를 모두 뒤집은 채 하나로 모아서 테이블 위에 놓는다";
    rgDesc.innerHTML = `
      <p>카드를 모두 뒤집은 채 하나로 모아서 테이블 위에 놓습니다.</p>
      <p class="rg-note">(이 때, <strong>기분을 가라앉히고 명상</strong>하면 직감력이 보다 높아집니다.)</p>
    `;
    rgActions.innerHTML = `
      <button id="rg-step1-next" class="rg-btn primary" type="button">
        호흡을 가다듬었습니다 · 카드 섞기 시작 →
      </button>
    `;
    document.getElementById("rg-step1-next").addEventListener("click", () => {
      goToRitualStep(2);
    });
  } else if (step === 2) {
    shuffleProgress = 0;
    updateShuffleMeter(0);
    poseScatterFrame(0.15, false);
    tableCaption.textContent = "테이블 위를 마우스·손가락으로 둥글게 문지르거나 아래 셔플 버튼을 눌러보세요";
    rgStepTag.textContent = "제 2단계 · 원형 셔플";
    rgTitle.textContent = "카드를 섞는다 (양손으로 오른쪽 원을 그리듯이)";
    rgDesc.innerHTML = `
      <p>트럼프의 셔플과 다른 점은 카드를 테이블 위에 덮어 놓은 채 <strong>양손으로 원을 그리듯이</strong> 섞는다는 점입니다. 전체적으로 <strong>오른쪽(시계) 방향</strong>으로, 모든 카드가 골고루 섞여지게 합시다.</p>
      <p>셔플하고 있을 때 당신이 물어보고 싶은 것, <strong>질문의 주제를 마음과 머릿속에 새겨 놓습니다.</strong> 카드의 적중률은 이 셔플 때 여러분의 <strong>염적 집중력</strong>에 달려 있습니다.</p>
    `;
    rgActions.innerHTML = `
      <button id="rg-step2-swirl" class="rg-btn secondary" type="button">
        ↻ 오른쪽 원을 그리며 카드 섞기
      </button>
      <button id="rg-step2-next" class="rg-btn primary" type="button" disabled>
        옆으로 눕혀서 하나로 뭉치기 →
      </button>
    `;
    document.getElementById("rg-step2-swirl").addEventListener("click", runAutoClockwiseSwirl);
    document.getElementById("rg-step2-next").addEventListener("click", () => {
      goToRitualStep(3);
    });
    // 진입 시 카드를 자연스럽게 한 바퀴 펼쳐 회전시켜 시각적 생동감 부여
    setTimeout(() => {
      if (ritualStep === 2 && shuffleProgress === 0) {
        runAutoClockwiseSwirl();
      }
    }, 360);
  } else if (step === 3) {
    tableCaption.textContent = "펼쳐진 카드를 서두르지 말고 천천히 옆으로 눕혀 모아주세요";
    rgStepTag.textContent = "제 3단계 · 가로로 모으기";
    rgTitle.textContent = "옆으로 눕혀서 하나로 뭉쳐 놓는다";
    rgDesc.innerHTML = `
      <p>충분히 셔플한 후 카드를 <strong>옆으로 눕혀서(가로 방향)</strong> 하나로 뭉칩니다.</p>
      <p class="rg-note">펼쳐져 있는 카드들을 하나로 뭉치는 것은 익숙하지 않은 상태로는 시간이 걸리거나 어설플 수 있지만, 점점 요령이 붙게 됩니다. <strong>서두르지 말고, 천천히..</strong></p>
    `;
    rgActions.innerHTML = `
      <button id="rg-step3-gather" class="rg-btn primary" type="button">
        천천히 옆으로 눕혀서 하나로 뭉치기
      </button>
    `;
    const gatherBtn = document.getElementById("rg-step3-gather");
    gatherBtn.addEventListener("click", () => {
      if (ritualBusy) return;
      gatherBtn.disabled = true;
      gatherBtn.textContent = "서두르지 않고 천천히 하나로 모으는 중…";
      tableCaption.textContent = "흩어진 카드를 옆으로 눕혀 천천히 하나로 모으고 있습니다…";
      poseSidewaysGather(() => {
        tableCaption.textContent = "카드가 옆으로 눕혀진 채 가지런히 하나로 뭉쳐졌습니다";
        rgActions.innerHTML = `
          <button id="rg-step3-next" class="rg-btn primary" type="button">
            다음 단계 · 왼손으로 2단 컷트하기 →
          </button>
        `;
        document.getElementById("rg-step3-next").addEventListener("click", () => {
          goToRitualStep(4);
        });
      });
    });
  } else if (step === 4) {
    tableCaption.textContent = "가로로 놓인 덱을 왼손으로 2개로 나누어 컷트할 차례입니다";
    rgStepTag.textContent = "제 4단계 · 컷트하기";
    rgTitle.textContent = "컷트한다 (왼손으로 2개로 나누고 다시 쌓기)";
    rgDesc.innerHTML = `
      <p><strong>왼손으로 2개로 나누어(컷트)</strong> 놓습니다. 그리고 다시금 하나로 쌓아 놓습니다.</p>
      <p class="rg-note">(당신이 친구나 누군가를 점쳐 줄 때에도 상대에게 똑같이 2개로 컷트하게 합니다.)</p>
    `;
    rgActions.innerHTML = `
      <button id="rg-step4-cut" class="rg-btn primary" type="button">
        왼손으로 2개로 나누어 컷트하고 다시 쌓기
      </button>
    `;
    const cutBtn = document.getElementById("rg-step4-cut");
    cutBtn.addEventListener("click", () => {
      if (ritualBusy) return;
      cutBtn.disabled = true;
      cutBtn.textContent = "2개로 나누어 컷트하는 중…";
      animateLeftHandCut(() => {
        rgActions.innerHTML = `
          <button id="rg-step4-next" class="rg-btn primary" type="button">
            마지막 단계 · 카드의 방향 결정하기 →
          </button>
        `;
        document.getElementById("rg-step4-next").addEventListener("click", () => {
          goToRitualStep(5);
        });
      });
    });
  } else if (step === 5) {
    tarotTable.classList.add("awaiting-direction");
    tableCaption.textContent = "혼자 점치는지, 상대방을 점치는지에 따라 잡아당길 방향을 선택하세요";
    rgStepTag.textContent = "제 5단계 · 방향 결정";
    rgTitle.textContent = "카드의 방향(정위치와 역위치)을 결정한다";
    rgDesc.innerHTML = `
      <p>컷트가 끝나면 <strong>정위치와 역위치의 방향</strong>을 정하게 됩니다.</p>
      <p>• <strong>혼자 점치고 있을 경우</strong>: 가로로 놓인 카드의 <strong>오른쪽을 잡아당기듯이</strong> 세워줍니다.<br>
         • <strong>상대와 마주 앉아 상대방을 점칠 때</strong>: 카드의 <strong>왼쪽을 잡고 잡아당기듯이</strong> 세워줍니다.</p>
    `;
    rgActions.innerHTML = `
      <button id="rg-pull-right" class="rg-btn primary" type="button">
        혼자 점칠 때 · 오른쪽 잡아당겨 세우기 ↷
      </button>
      <button id="rg-pull-left" class="rg-btn secondary" type="button">
        상대방을 점칠 때 · 왼쪽 잡고 세우기 ↶
      </button>
    `;
    document.getElementById("rg-pull-right").addEventListener("click", () => {
      animateStandDeckAndDeal("right");
    });
    document.getElementById("rg-pull-left").addEventListener("click", () => {
      animateStandDeckAndDeal("left");
    });
  }
}

// 셔플 의식 시작
function startRitual() {
  const spread = SPREADS.find((s) => s.id === selectedSpreadId);
  if (!spread) return;

  const q = questionInput.value.trim();
  ritualQuestionText.textContent = q
    ? `"${q}"`
    : "마음속으로 떠올린 당신의 질문에 조용히 집중하세요";
  ritualSpreadBadge.textContent = `${spread.title.replace(/✦\s*|\s*✦/g, "")} · ${spread.count}장`;

  initWorkingDeck();
  buildVisualCards();

  setupEl.classList.add("hidden");
  resultEl.classList.add("hidden");
  ritualEl.classList.remove("hidden");

  goToRitualStep(1);
  ritualEl.scrollIntoView({ behavior: "smooth", block: "start" });
}

startRitualBtn.addEventListener("click", startRitual);

ritualBackBtn.addEventListener("click", () => {
  stopSwirlLoops();
  ritualBusy = false;
  ritualEl.classList.add("hidden");
  setupEl.classList.remove("hidden");
  setupEl.scrollIntoView({ behavior: "smooth", block: "start" });
});

skipRitualBtn.addEventListener("click", () => {
  stopSwirlLoops();
  ritualBusy = false;
  initWorkingDeck();
  mixWorkingDeck();
  cutWorkingDeck();
  readingModeLabel = "빠른 리딩";
  finalizeReadingFromDeck("right");
});

// =========================================================
// 리딩 결과 렌더링 (78장 이미지 · 정/역 5프레임 · 예/아니오 · 전체 흐름 · PNG 저장)
// =========================================================
function createCardElement(entry, position, index) {
  const { card, isReversed } = entry;
  const wrap = document.createElement("div");
  wrap.className = "card-wrap";
  wrap.dataset.pos = index;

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

  cardEl.addEventListener("click", () => {
    cardEl.classList.toggle("flipped");
  });

  return { wrap, cardEl, orientationBadge, meaning };
}

function renderCards(drawn, spread) {
  cardsEl.innerHTML = "";
  cardsEl.className = "cards layout-row";

  const nodes = drawn.map((entry, i) => {
    const pos = spread.positions[i] || `카드 ${i + 1}`;
    return createCardElement(entry, pos, i);
  });

  nodes.forEach((n) => cardsEl.appendChild(n.wrap));

  nodes.forEach((n, i) => {
    setTimeout(() => n.cardEl.classList.add("flipped"), 350 + i * 420);
    setTimeout(() => {
      n.orientationBadge.classList.add("visible");
      n.meaning.classList.add("visible");
    }, 350 + i * 420 + 850);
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
  setTimeout(() => yesnoResultEl.classList.add("visible"), 1450);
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
  const delay = 350 + drawn.length * 420 + 850;
  setTimeout(() => summaryEl.classList.add("visible"), delay);
}

function showReadingResult(drawn, spread) {
  const question = questionInput.value.trim();

  resultTitle.textContent = spread.title;
  resultDirectionTag.textContent = readingModeLabel || "정통 셔플 리딩";
  resultQuestion.textContent = question ? `"${question}"` : "";

  setupEl.classList.add("hidden");
  ritualEl.classList.add("hidden");
  resultEl.classList.remove("hidden");

  summaryEl.classList.remove("visible");
  summaryEl.classList.add("hidden");
  yesnoResultEl.classList.remove("visible");
  yesnoResultEl.classList.add("hidden");

  renderCards(drawn, spread);

  if (spread.kind === "yesno") {
    renderYesNoResult(drawn[0]);
  } else {
    renderSummary(drawn);
  }

  resultEl.scrollIntoView({ behavior: "smooth", block: "start" });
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
      const canvas = await html2canvas(resultEl, {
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

// 같은 질문·스프레드로 다시 셔플 의식 진행
reshuffleBtn.addEventListener("click", () => {
  startRitual();
});

// 처음으로(새 질문) 돌아가기
againBtn.addEventListener("click", () => {
  resultEl.classList.add("hidden");
  ritualEl.classList.add("hidden");
  setupEl.classList.remove("hidden");
  showRandomTip();
  setupEl.scrollIntoView({ behavior: "smooth", block: "start" });
});

// ========== 초기 구동 ==========
setCardCount(1);
showRandomTip();
openIntro();
