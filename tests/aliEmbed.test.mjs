import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { afterEach, test } from "node:test";
import { setImmediate as tick } from "node:timers/promises";
import aliEmbedModule, { isAliLink } from "../dist/modules/aliEmbed/index.js";

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const page = (title) =>
  `<meta property="og:title" content="${title}" /><meta property="og:image" content="https://cdn.example.com/a.jpg"/>`;

function respond(html, url) {
  const res = new Response(html);
  Object.defineProperty(res, "url", { value: url });
  return res;
}

async function post(content) {
  const client = new EventEmitter();
  const sent = [];
  let deleted = 0;
  aliEmbedModule.register({ client, logger: { warn() {}, error() {} } });
  client.emit("messageCreate", {
    guild: {},
    author: { bot: false, username: "tester", displayAvatarURL: () => "https://cdn.example.com/u.png" },
    content,
    createdAt: new Date(),
    channel: { send: async (payload) => sent.push(payload) },
    delete: async () => { deleted++; },
  });
  for (let i = 0; i < 20; i++) await tick();
  return { embed: sent[0]?.embeds[0].toJSON(), deleted };
}

test("only standalone AliExpress product links match", () => {
  assert.ok(isAliLink("https://ko.aliexpress.com/item/1005007671250335.html?spm=a2g0o&gatewayAdapt=glo2kor"));
  assert.ok(isAliLink("https://a.aliexpress.com/_omerRRZ"));
  assert.ok(!isAliLink("이거 봐 https://ko.aliexpress.com/item/1005007671250335.html"));
  assert.ok(!isAliLink("https://ko.aliexpress.com/item/1.html 좋네"));
  assert.ok(!isAliLink("https://aliexpress.com.evil.example/item/1.html"));
  assert.ok(!isAliLink("https://www.aliexpress.com/"));
});

test("a product link is replaced by an embed with a short product URL", async () => {
  globalThis.fetch = async (url) => respond(page("미니 카메라 &amp; 거치대 - AliExpress 44"), url);
  const { embed, deleted } = await post("https://www.aliexpress.com/item/1001.html?spm=long");
  assert.equal(embed.title, "미니 카메라 & 거치대");
  assert.equal(embed.url, "https://ko.aliexpress.com/item/1001.html");
  assert.equal(embed.image.url, "https://cdn.example.com/a.jpg");
  assert.equal(embed.description, undefined);
  assert.equal(deleted, 1);
});

test("a short link resolves to its product and long names move to the description", async () => {
  const name = "가".repeat(49) + "🎁" + "나".repeat(30);
  globalThis.fetch = async (url) =>
    respond(page(name), String(url).includes("a.aliexpress.com") ? "https://ko.aliexpress.com/item/1002.html?srcSns=x" : url);
  const { embed, deleted } = await post("https://a.aliexpress.com/_abc123");
  assert.equal(embed.url, "https://ko.aliexpress.com/item/1002.html");
  assert.equal(embed.title, `${"가".repeat(49)}🎁…`);
  assert.equal(embed.description, name);
  assert.equal(deleted, 1);
});

test("the original message is kept when the product is missing or the request fails", async () => {
  globalThis.fetch = async (url) => respond(page(""), url);
  assert.deepEqual(await post("https://ko.aliexpress.com/item/1003.html"), { embed: undefined, deleted: 0 });
  globalThis.fetch = async () => new Response("", { status: 503 });
  assert.deepEqual(await post("https://ko.aliexpress.com/item/1004.html"), { embed: undefined, deleted: 0 });
});
