import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { createGradeLock } from "../src/learn/gradeLock.ts";
import * as sessionSummary from "../src/learn/sessionSummary.ts";
import { LIGHT_PALETTE } from "../src/theme/tokens.ts";

const require = createRequire(import.meta.url);

interface VNode {
  type: unknown;
  props: Record<string, unknown> & { children?: unknown };
}

function collectText(node: unknown): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (typeof node === "object" && "props" in node) {
    const v = node as VNode;
    return collectText(v.props?.children);
  }
  return "";
}

function findNode(node: unknown, predicate: (v: VNode) => boolean): VNode | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findNode(child, predicate);
      if (found) return found;
    }
    return null;
  }
  if ("type" in node && "props" in node) {
    const v = node as VNode;
    if (predicate(v)) return v;
    return findNode(v.props?.children, predicate);
  }
  return null;
}

function createReactHarness() {
  const states: unknown[] = [];
  const refs: Array<{ current: unknown }> = [];
  const callbacks: Array<{ fn: unknown; deps?: unknown[] }> = [];
  const effects: Array<{ fn: () => void | (() => void); deps?: unknown[] }> = [];
  let stateIdx = 0;
  let refIdx = 0;
  let cbIdx = 0;
  let effectIdx = 0;

  const depsChanged = (prev?: unknown[], next?: unknown[]) =>
    !prev ||
    !next ||
    prev.length !== next.length ||
    next.some((d, i) => !Object.is(d, prev[i]));

  const react = {
    default: {},
    useState: <T,>(init: T | (() => T)) => {
      const idx = stateIdx++;
      if (!(idx in states)) {
        states[idx] = typeof init === "function" ? (init as () => T)() : init;
      }
      const setter = (next: T | ((prev: T) => T)) => {
        states[idx] = typeof next === "function" ? (next as (prev: T) => T)(states[idx] as T) : next;
      };
      return [states[idx] as T, setter] as const;
    },
    useRef: <T,>(init: T) => {
      const idx = refIdx++;
      if (!refs[idx]) refs[idx] = { current: init };
      return refs[idx] as { current: T };
    },
    useCallback: <T extends (...args: never[]) => unknown>(fn: T, deps?: unknown[]): T => {
      const idx = cbIdx++;
      const prev = callbacks[idx];
      if (!prev || depsChanged(prev.deps, deps)) {
        callbacks[idx] = { fn, deps };
      }
      return callbacks[idx].fn as T;
    },
    useEffect: (fn: () => void | (() => void), deps?: unknown[]) => {
      const idx = effectIdx++;
      const prev = effects[idx];
      if (!prev || depsChanged(prev.deps, deps)) {
        effects[idx] = { fn, deps };
      }
    },
  };
  react.default = react;

  const jsx = (type: unknown, props: Record<string, unknown>, _key?: unknown): VNode => ({
    type,
    props: props ?? {},
  });

  function render<P>(Comp: (p: P) => unknown, props: P) {
    stateIdx = 0;
    refIdx = 0;
    cbIdx = 0;
    effectIdx = 0;
    const prevEffects = effects.map((e) => e.fn);
    const tree = Comp(props);
    for (let i = 0; i < effects.length; i++) {
      if (effects[i] && effects[i].fn !== prevEffects[i]) {
        effects[i].fn();
      }
    }
    return tree;
  }

  return { react, jsx, render };
}

class MockApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function loadLearnScreen(mockApi: Record<string, unknown>) {
  const { react, jsx, render } = createReactHarness();
  const StudyCard = Symbol("StudyCard");
  const SessionSummary = Symbol("SessionSummary");

  const filePath = path.resolve(import.meta.dirname, "../src/screens/LearnScreen.tsx");
  const source = fs.readFileSync(filePath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });

  const mocks: Record<string, unknown> = {
    react,
    "react/jsx-runtime": { jsx, jsxs: jsx, Fragment: Symbol("Fragment") },
    "react-native": {
      ActivityIndicator: "ActivityIndicator",
      ScrollView: "ScrollView",
      StyleSheet: { create: (s: unknown) => s },
      Text: "Text",
      TouchableOpacity: "TouchableOpacity",
      View: "View",
    },
    "expo-linear-gradient": { LinearGradient: "LinearGradient" },
    "@expo/vector-icons": { Ionicons: "Ionicons" },
    "../api/client": { ApiError: MockApiError, mobileApi: mockApi },
    "../learn/gradeLock": { createGradeLock },
    "./VinuniSprint": { SPRINT_CATEGORY: "AI Thực chiến", VinuniSprint: Symbol("VinuniSprint") },
    "../learn/haptics": { answerFeedback: () => undefined },
    "../learn/sessionSummary": sessionSummary,
    "../theme/tokens": { CARD_SHADOW: {}, RADII: { full: 999, md: 12, lg: 20 } },
    "./SessionSummary": { SessionSummary },
    "./StudyCard": { StudyCard },
  };

  const mod = { exports: {} as Record<string, unknown> };
  const context = {
    module: mod,
    exports: mod.exports,
    require: (id: string) => (id in mocks ? mocks[id] : require(id)),
  };
  vm.runInNewContext(outputText, context, { filename: filePath });

  return {
    LearnScreen: mod.exports.LearnScreen as (props: {
      palette: typeof LIGHT_PALETTE;
      onStudyProgress: () => void;
      onGoAnalyze: () => void;
    }) => unknown,
    StudyCard,
    SessionSummary,
    render,
  };
}

const sampleQuestions = [
  {
    id: 1,
    category: "PHP Basics",
    topic_tag: "Syntax",
    question: "Câu 1?",
    hint: "",
    answer: "Đáp án 1",
    options: ["A", "B", "C", "D"],
    correct_index: 0,
    difficulty: "easy",
    source: "seed",
  },
  {
    id: 2,
    category: "PHP Basics",
    topic_tag: "Syntax",
    question: "Câu 2?",
    hint: "",
    answer: "Đáp án 2",
    options: ["A", "B", "C", "D"],
    correct_index: 1,
    difficulty: "easy",
    source: "seed",
  },
];

test("LearnScreen shows 'Không gửi được, thử lại' on submitAnswer network error, keeps current card, and allows retry", async () => {
  let shouldFail = true;
  let progressCalls = 0;
  const mockApi = {
    getStudyQueue: async () => ({
      items: sampleQuestions,
      due_count: 2,
      is_fallback_practice: false,
    }),
    submitAnswer: async () => {
      if (shouldFail) throw new Error("Network error");
      return {
        question_id: 1,
        is_correct: true,
        xp_earned: 30,
        new_streak: 1,
        next_review_at: "2026-12-08T00:00:00Z",
        interval_days: 1,
      };
    },
    completeSession: async () => ({}),
    getStatsOverview: async () => ({ today_reviews: 1, daily_goal: 10 }),
  };

  const { LearnScreen, StudyCard, render } = loadLearnScreen(mockApi);
  const props = {
    palette: LIGHT_PALETTE,
    onStudyProgress: () => void progressCalls++,
    onGoAnalyze: () => undefined,
  };

  render(LearnScreen, props);
  await new Promise((r) => setImmediate(r));
  let tree = render(LearnScreen, props);

  let card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card, "StudyCard should render after queue loads");
  assert.equal((card.props.question as { id: number }).id, 1);

  (card.props.onRate as (q: number) => void)(4);
  await new Promise((r) => setImmediate(r));
  tree = render(LearnScreen, props);

  card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card, "StudyCard must stay on screen");
  assert.equal((card.props.question as { id: number }).id, 1, "must not advance to card 2");
  assert.equal(card.props.lastResult, null, "lastResult must remain null on error");
  assert.equal(card.props.submitting, false, "submitting must be reset in finally");
  assert.equal(progressCalls, 0);

  const text = collectText(tree);
  assert.match(text, /Không gửi được, thử lại/);

  shouldFail = false;
  (card.props.onRate as (q: number) => void)(4);
  await new Promise((r) => setImmediate(r));
  tree = render(LearnScreen, props);

  card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card);
  assert.ok(card.props.lastResult !== null, "retry must succeed and set lastResult");
  assert.equal(card.props.submitting, false);
  assert.equal(progressCalls, 1);
  assert.doesNotMatch(collectText(tree), /Không gửi được, thử lại/);
});

test("LearnScreen quiz mode shows 'Không gửi được, thử lại' on 5xx error, resets selectedOpt, and allows retry", async () => {
  let shouldFail = true;
  const mockApi = {
    getStudyQueue: async () => ({
      items: sampleQuestions,
      due_count: 2,
      is_fallback_practice: false,
    }),
    submitAnswer: async () => {
      if (shouldFail) throw new Error("HTTP 500");
      return {
        question_id: 1,
        is_correct: true,
        xp_earned: 30,
        new_streak: 1,
        next_review_at: "2026-12-08T00:00:00Z",
        interval_days: 1,
      };
    },
    completeSession: async () => ({}),
    getStatsOverview: async () => ({ today_reviews: 1, daily_goal: 10 }),
  };

  const { LearnScreen, StudyCard, render } = loadLearnScreen(mockApi);
  const props = {
    palette: LIGHT_PALETTE,
    onStudyProgress: () => undefined,
    onGoAnalyze: () => undefined,
  };

  render(LearnScreen, props);
  await new Promise((r) => setImmediate(r));
  let tree = render(LearnScreen, props);

  const quizBtn = findNode(tree, (v) => v.type === "TouchableOpacity" && collectText(v).trim() === "Trắc nghiệm");
  assert.ok(quizBtn);
  (quizBtn.props.onPress as () => void)();
  tree = render(LearnScreen, props);

  let card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card);
  assert.equal(card.props.mode, "quiz");

  (card.props.onChoose as (idx: number) => void)(2);
  await new Promise((r) => setImmediate(r));
  tree = render(LearnScreen, props);

  card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card);
  assert.equal(card.props.lastResult, null);
  assert.equal(card.props.selectedOpt, null, "selectedOpt must reset when quiz submit fails");
  assert.equal(card.props.submitting, false);
  assert.match(collectText(tree), /Không gửi được, thử lại/);

  shouldFail = false;
  (card.props.onChoose as (idx: number) => void)(0);
  await new Promise((r) => setImmediate(r));
  tree = render(LearnScreen, props);

  card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card);
  assert.ok(card.props.lastResult !== null);
  assert.equal(card.props.selectedOpt, 0);
  assert.doesNotMatch(collectText(tree), /Không gửi được, thử lại/);
});

test("LearnScreen does not show stale submit error after switching category while submitAnswer is in flight", async () => {
  let rejectInFlight!: (err: Error) => void;
  const mockApi = {
    getStudyQueue: async () => ({
      items: sampleQuestions,
      due_count: 2,
      is_fallback_practice: false,
    }),
    submitAnswer: () =>
      new Promise((_resolve, reject) => {
        rejectInFlight = reject;
      }),
    completeSession: async () => ({}),
    getStatsOverview: async () => ({ today_reviews: 1, daily_goal: 10 }),
  };

  const { LearnScreen, StudyCard, render } = loadLearnScreen(mockApi);
  const props = {
    palette: LIGHT_PALETTE,
    onStudyProgress: () => undefined,
    onGoAnalyze: () => undefined,
  };

  render(LearnScreen, props);
  await new Promise((r) => setImmediate(r));
  let tree = render(LearnScreen, props);

  const card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card);
  (card.props.onRate as (q: number) => void)(4);

  const phpBtn = findNode(tree, (v) => v.type === "TouchableOpacity" && collectText(v).trim() === "PHP Basics");
  assert.ok(phpBtn);
  (phpBtn.props.onPress as () => void)();
  tree = render(LearnScreen, props);
  await new Promise((r) => setImmediate(r));
  tree = render(LearnScreen, props);

  rejectInFlight(new Error("Late network failure"));
  await new Promise((r) => setImmediate(r));
  tree = render(LearnScreen, props);

  assert.doesNotMatch(collectText(tree), /Không gửi được, thử lại/);
});

test("LearnScreen shows session expired message on 401 without retry prompt", async () => {
  const mockApi = {
    getStudyQueue: async () => ({
      items: sampleQuestions,
      due_count: 2,
      is_fallback_practice: false,
    }),
    submitAnswer: async () => {
      throw new MockApiError("Invalid token", 401);
    },
    completeSession: async () => ({}),
    getStatsOverview: async () => ({ today_reviews: 1, daily_goal: 10 }),
  };

  const { LearnScreen, StudyCard, render } = loadLearnScreen(mockApi);
  const props = {
    palette: LIGHT_PALETTE,
    onStudyProgress: () => undefined,
    onGoAnalyze: () => undefined,
  };

  render(LearnScreen, props);
  await new Promise((r) => setImmediate(r));
  let tree = render(LearnScreen, props);

  let card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card);
  (card.props.onRate as (q: number) => void)(4);
  await new Promise((r) => setImmediate(r));
  tree = render(LearnScreen, props);

  const text = collectText(tree);
  assert.match(text, /Phiên đăng nhập đã hết hạn, hãy mở lại ứng dụng hoặc đăng nhập lại/);
  assert.doesNotMatch(text, /Không gửi được, thử lại/);
  assert.doesNotMatch(text, /Invalid token/);
  assert.doesNotMatch(text, /Sang câu tiếp/);
});

test("LearnScreen shows server message on 404 and lets learner skip to next card", async () => {
  const mockApi = {
    getStudyQueue: async () => ({
      items: sampleQuestions,
      due_count: 2,
      is_fallback_practice: false,
    }),
    submitAnswer: async () => {
      throw new MockApiError("Không tìm thấy câu hỏi", 404);
    },
    completeSession: async () => ({}),
    getStatsOverview: async () => ({ today_reviews: 1, daily_goal: 10 }),
  };

  const { LearnScreen, StudyCard, render } = loadLearnScreen(mockApi);
  const props = {
    palette: LIGHT_PALETTE,
    onStudyProgress: () => undefined,
    onGoAnalyze: () => undefined,
  };

  render(LearnScreen, props);
  await new Promise((r) => setImmediate(r));
  let tree = render(LearnScreen, props);

  let card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card);
  (card.props.onRate as (q: number) => void)(4);
  await new Promise((r) => setImmediate(r));
  tree = render(LearnScreen, props);

  const text = collectText(tree);
  assert.match(text, /Không tìm thấy câu hỏi/);
  assert.doesNotMatch(text, /Không gửi được, thử lại/);

  const skipBtn = findNode(tree, (v) => v.type === "TouchableOpacity" && collectText(v).trim() === "Sang câu tiếp");
  assert.ok(skipBtn, "404 banner should offer a skip button");
  (skipBtn.props.onPress as () => void)();
  tree = render(LearnScreen, props);

  card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card);
  assert.equal((card.props.question as { id: number }).id, 2, "skip button must advance to next card");
  assert.doesNotMatch(collectText(tree), /Không tìm thấy câu hỏi/);
});

test("LearnScreen skipping the last card on 404 finishes session with non-negative duration", async () => {
  const mockApi = {
    getStudyQueue: async () => ({
      items: [sampleQuestions[0]],
      due_count: 1,
      is_fallback_practice: false,
    }),
    submitAnswer: async () => {
      throw new MockApiError("Không tìm thấy câu hỏi", 404);
    },
    completeSession: async () => ({}),
    getStatsOverview: async () => ({ today_reviews: 0, daily_goal: 10 }),
  };

  const { LearnScreen, StudyCard, SessionSummary, render } = loadLearnScreen(mockApi);
  const props = {
    palette: LIGHT_PALETTE,
    onStudyProgress: () => undefined,
    onGoAnalyze: () => undefined,
  };

  render(LearnScreen, props);
  await new Promise((r) => setImmediate(r));
  let tree = render(LearnScreen, props);

  const card = findNode(tree, (v) => v.type === StudyCard);
  assert.ok(card);
  (card.props.onRate as (q: number) => void)(4);
  await new Promise((r) => setImmediate(r));
  tree = render(LearnScreen, props);

  const skipBtn = findNode(tree, (v) => v.type === "TouchableOpacity" && collectText(v).trim() === "Sang câu tiếp");
  assert.ok(skipBtn);
  (skipBtn.props.onPress as () => void)();
  tree = render(LearnScreen, props);

  const summaryNode = findNode(tree, (v) => v.type === SessionSummary);
  assert.ok(summaryNode, "skipping last card must show SessionSummary");
  const summary = summaryNode.props.summary as { total: number; duration: string };
  assert.equal(summary.total, 0);
  assert.match(summary.duration, /^\d+ giây/);
});
