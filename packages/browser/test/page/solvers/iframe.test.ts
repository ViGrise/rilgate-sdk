import assert from "node:assert/strict";
import test from "node:test";
import { type ChallengePageState, createIframeSolver } from "../../../src/page/solvers/iframe.ts";

const origin = "https://example.test";

/** A page with a same-origin location, a message target and frames whose windows are plain objects. */
function installPage() {
  const page = new EventTarget();
  Object.assign(globalThis, {
    window: page,
    location: { origin },
    document: { createElement: () => ({ style: {}, contentWindow: {} }) },
  });
  return (data: unknown, source: unknown, from = origin) => {
    const event = Object.assign(new Event("message"), { data, source, origin: from });
    page.dispatchEvent(event);
  };
}

test("a custom mount follows the states its frame reports until the challenge is verified", async () => {
  const post = installPage();
  const states: ChallengePageState[] = [];
  let frame: HTMLIFrameElement | undefined;
  const solver = createIframeSolver({
    mount(mounted, _dismiss, events) {
      frame = mounted;
      events.onState((state) => states.push(state));
      return () => {};
    },
  });
  const solved = solver.solve(new URL("/challenge", origin), new AbortController().signal);
  const source = frame?.contentWindow;
  post({ type: "rilgate:state", state: "randomx", interactive: false }, source);
  post({ type: "rilgate:state", state: "consent", interactive: true }, {});
  post(
    { type: "rilgate:state", state: "consent", interactive: true },
    source,
    "https://other.test",
  );
  post({ type: "rilgate:state", state: "consent" }, source);
  post({ type: "rilgate:state", state: "consent", interactive: true }, source);
  post({ type: "rilgate:verified" }, source);
  await solved;
  post({ type: "rilgate:state", state: "success", interactive: false }, source);
  assert.deepEqual(states, [
    { state: "randomx", interactive: false },
    { state: "consent", interactive: true },
  ]);
});
