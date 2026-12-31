import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { afterEach, mock, test } from "node:test";
import { setImmediate as tick } from "node:timers/promises";
import dcEmbedModule from "../dist/modules/dcEmbed/index.js";

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
  mock.timers.reset();
});

async function post(content, warnings = []) {
  mock.timers.enable({ apis: ["setTimeout"] });
  const client = new EventEmitter();
  const sent = [];
  const replies = [];
  let deleted = 0;
  dcEmbedModule.register({ client, logger: { debug() {}, warn: (fields) => warnings.push(fields), error() {} } });
  client.emit("messageCreate", {
    guild: {},
    author: { bot: false, username: "tester", displayAvatarURL: () => "https://cdn.example.com/u.png" },
    content,
    createdAt: new Date(),
    channel: { send: async (payload) => sent.push(payload) },
    reply: async (payload) => replies.push(payload),
    delete: async () => { deleted++; },
  });
  for (let i = 0; i < 20; i++) await tick();
  mock.timers.tick(3_000);
  for (let i = 0; i < 20; i++) await tick();
  return { sent, replies, deleted };
}

test("an intermittent 403 is retried once and then embeds normally", async () => {
  let calls = 0;
  globalThis.fetch = async () => ++calls === 1
    ? new Response("Just a moment...", { status: 403 })
    : new Response('<meta property="og:title" content="글 - 테스트 갤러리">');
  const { sent, replies, deleted } = await post("https://gall.dcinside.com/mgallery/board/view/?id=eft&no=3");
  assert.equal(calls, 2);
  assert.equal(sent[0].embeds[0].toJSON().title, "글");
  assert.deepEqual([replies.length, deleted], [0, 1]);
});

test("a repeated 403 keeps the original message and explains the failure", async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response("Just a moment...", { status: 403 });
  };
  const { sent, replies, deleted } = await post("https://gall.dcinside.com/mgallery/board/view/?id=eft&no=2957286&page=1");
  assert.equal(calls, 2);
  assert.equal(sent.length, 0);
  assert.equal(deleted, 0);
  assert.equal(replies.length, 1);
  assert.match(replies[0].content, /일시적으로 차단/);
});

test("a Cloudflare challenge is not retried and is logged with its cause", async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response("Just a moment...", { status: 403, headers: { server: "cloudflare", "cf-mitigated": "challenge" } });
  };
  const warnings = [];
  const { sent, replies, deleted } = await post("https://m.dcinside.com/board/eft/2965545", warnings);
  assert.deepEqual([calls, sent.length, replies.length, deleted], [1, 0, 1, 0]);
  assert.match(replies[0].content, /봇 차단/);
  assert.equal(warnings[0].url, "https://gall.dcinside.com/board/view/?id=eft&no=2965545");
  assert.deepEqual([warnings[0].err.server, warnings[0].err.cfMitigated], ["cloudflare", "challenge"]);
});

test("other fetch failures stay silent", async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response("", { status: 500 });
  };
  const { sent, replies, deleted } = await post("https://gall.dcinside.com/mgallery/board/view/?id=eft&no=1");
  assert.deepEqual([calls, sent.length, replies.length, deleted], [1, 0, 0, 0]);
});

test("a post without body images shows the meta thumbnail inside the embed", async () => {
  globalThis.fetch = async (url) => String(url).includes("dcimg")
    ? new Response(new Uint8Array([0xff, 0xd8, 0xff]), { headers: { "content-type": "image/jpeg" } })
    : new Response('<meta property="og:title" content="영상 글 - 테스트 갤러리"><meta property="og:image" content="https://dcimg1.dcinside.com/viewimage.php?id=a">');
  const { sent, replies, deleted } = await post("https://gall.dcinside.com/mgallery/board/view/?id=eft&no=2");
  assert.equal(sent[0].embeds[0].toJSON().image.url, "attachment://dc-preview.jpg");
  assert.equal(sent[0].files.length, 1);
  assert.deepEqual([replies.length, deleted], [0, 1]);
});

test("the first real body image is attached from its lazy-load URL", async () => {
  const downloaded = [];
  globalThis.fetch = async (url) => {
    if (!String(url).includes("dcimg")) {
      return new Response(`<meta property="og:title" content="A &amp; B - 테스트 갤러리">
        <div class="write_div"><img src="https://nstatic.dcinside.com/loading_a.gif">
        <p><img src="/loading_b.gif" data-original="https://dcimg1.dcinside.com/viewimage.php?id=a&amp;no=1"></p></div>`);
    }
    downloaded.push(String(url));
    return new Response(new Uint8Array([0xff, 0xd8, 0xff]), { headers: { "content-type": "image/jpeg" } });
  };
  const { sent } = await post("https://gall.dcinside.com/mgallery/board/view/?id=eft&no=4");
  assert.equal(sent[0].embeds[0].toJSON().title, "A & B");
  assert.deepEqual(downloaded, ["https://dcimg1.dcinside.com/viewimage.php?id=a&no=1"]);
});
