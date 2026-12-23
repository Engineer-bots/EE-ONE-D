import { EmbedBuilder, Message } from "discord.js";
import { TTLCache } from "../../shared/cache.js";
import { safeEventHandler } from "../../shared/events.js";
import { parseHtml } from "../../shared/html.js";
import { BotModule, AppContext } from "../../types.js";

type AliPreview = {
  name: string;
  imageUrl?: string;
  productUrl: string;
};

// https://ko.aliexpress.com/item/{상품ID}.html?... (www, m 등 서브도메인 포함)
const ITEM_REGEX = /^https?:\/\/(?:[a-z]+\.)?aliexpress\.com\/(?:item|i)\/(\d+)\.html(?:[?#&]\S*)?$/i;
// 앱 공유 단축 링크: https://a.aliexpress.com/_{코드}
const SHORT_REGEX = /^https?:\/\/a\.aliexpress\.com\/_[A-Za-z0-9_-]+\/?(?:\?\S*)?$/i;

const MAX_TITLE_LENGTH = 50;
const FETCH_TIMEOUT_MS = 10_000;
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Accept": "text/html,application/xhtml+xml",
  "Accept-Language": "ko-KR,ko;q=0.9",
};

const previewCache = new TTLCache<AliPreview>(5 * 60_000);

export function isAliLink(content: string): boolean {
  return ITEM_REGEX.test(content) || SHORT_REGEX.test(content);
}

async function fetchPage(url: string): Promise<Response> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`AliExpress responded with ${res.status}`);
  return res;
}

async function resolveProductId(url: string): Promise<string> {
  const direct = url.match(ITEM_REGEX);
  if (direct) return direct[1];

  // 단축 링크는 리다이렉트가 끝난 주소에서 상품 ID를 얻는다.
  const res = await fetchPage(url);
  await res.body?.cancel();
  const resolved = res.url.match(ITEM_REGEX);
  if (!resolved) throw new Error("AliExpress short link did not resolve to a product page");
  return resolved[1];
}

export async function fetchPreview(url: string): Promise<AliPreview> {
  const productId = await resolveProductId(url);
  const cached = previewCache.get(productId);
  if (cached) return cached;

  const productUrl = `https://ko.aliexpress.com/item/${productId}.html`;
  const page = parseHtml(await (await fetchPage(productUrl)).text());

  // og:title 끝에 붙는 " - AliExpress 200000345" 꼬리표 제거
  const name = page.attr("meta[property='og:title']", "content")?.replace(/\s*- AliExpress\s*\d*\s*$/i, "").trim();
  // 없는 상품도 200으로 응답하지만 og:title이 비어 있다.
  if (!name) throw new Error("AliExpress page has no product data");

  const preview: AliPreview = {
    name,
    imageUrl: page.attr("meta[property='og:image']", "content") || undefined,
    productUrl,
  };
  previewCache.set(productId, preview);
  return preview;
}

export function buildEmbed(message: Message, preview: AliPreview) {
  const embed = new EmbedBuilder()
    .setAuthor({
      name: message.member?.displayName ?? message.author.username,
      iconURL: message.member?.displayAvatarURL({ size: 64 }) ?? message.author.displayAvatarURL({ size: 64 }),
    })
    .setTitle(preview.name)
    .setURL(preview.productUrl)
    .setFooter({ text: "AliExpress" })
    .setColor(0xe62e04)
    .setTimestamp(message.createdAt);

  // 상품 페이지가 별도 설명을 제공하지 않아, 긴 상품명은 제목을 줄이고 전체를 설명에 표시한다.
  const chars = [...preview.name]; // 이모지가 중간에서 잘리지 않도록 코드포인트 단위로 자른다
  if (chars.length > MAX_TITLE_LENGTH) {
    embed
      .setTitle(`${chars.slice(0, MAX_TITLE_LENGTH).join("").trimEnd()}…`)
      .setDescription(chars.slice(0, 300).join(""));
  }

  if (preview.imageUrl) embed.setImage(preview.imageUrl);

  return embed;
}

const aliEmbedModule: BotModule = {
  name: "aliEmbed",
  register: (context: AppContext) => {
    const { client, logger } = context;

    client.on("messageCreate", safeEventHandler(logger, "aliEmbed:messageCreate", async (message) => {
      if (!message.guild || message.author.bot) return;
      const content = message.content.trim();
      if (!isAliLink(content)) return;

      try {
        const preview = await fetchPreview(content);
        await message.channel.send({ embeds: [buildEmbed(message, preview)] });
      } catch (err) {
        // 미리보기 실패 시 원본 메시지 유지
        logger.warn({ err, content }, "Failed to send AliExpress preview");
        return;
      }

      try {
        await message.delete();
      } catch (err) {
        logger.warn({ err }, "Failed to delete original AliExpress message");
      }
    }));
  },
};

export default aliEmbedModule;
