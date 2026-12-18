import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync("dist/index.html", "utf8");
const links = new Map(
  Array.from(html.matchAll(/<a class="bookmarklet" href="javascript:([^"]+)">([^<]+)<\/a>/g),
    ([, code, label]) => [label, decodeURIComponent(code)]),
);
const run = (label, globals) => {
  expect(links.has(label)).toBe(true);
  expect(runInNewContext(links.get(label), globals)).toBeUndefined();
};

test("generates six bookmarklets and copies the page assets", () => {
  expect(links.size).toBe(6);
  expect(html).not.toContain('href="TARGET"');
  for (const asset of ["css/bootstrap-reboot.css", "css/style.css", "img/summary.jpg"]) {
    expect(readFileSync(`dist/${asset}`).equals(readFileSync(`docs/${asset}`))).toBe(true);
  }
});

test("Apple Music opens a share link with the current title", () => {
  const calls = [];
  run("AppleNowPlay", {
    document: { getElementById: () => ({ title: "曲名 & artist" }) },
    window: { open: (...args) => calls.push(args) },
    console: { log() {} },
  });
  expect(new URL(calls[0][0]).searchParams.get("text")).toBe("曲名 & artist #nowplaying");
  expect(calls[0][1]).toBe("_blank");
});

test("YouTube title and video ID are copied", () => {
  const calls = [];
  run("原曲も聴いてくれよな！", {
    document: { querySelector: (s) => s === "ytd-watch-flexy" ?
      { getAttribute: () => "example" } : { innerText: "原曲タイトル" } },
    navigator: { clipboard: { writeText: (s) => calls.push(s) } },
  });
  expect(calls).toEqual(["良かったら原曲も聴いてくれよな！\n\n原曲タイトル\nhttps://youtu.be/example"]);
});

test("the current page can be shared", () => {
  const calls = [];
  run("みてるなう", {
    location: { href: "https://example.com/" },
    document: { title: "読んでいるページ" },
    window: { open: (...args) => calls.push(args) },
  });
  const url = new URL(calls[0][0]);
  expect(url.searchParams.get("url")).toBe("https://example.com/");
  expect(url.searchParams.get("text")).toBe("読んでいるページ");
  expect(url.searchParams.get("hashtags")).toBe("miteru");
});

test("posting text includes the YouTube title and short link", () => {
  const calls = [];
  run("動画投稿つぶやきくん", {
    document: { querySelector: (s) => s.startsWith("meta") ?
      { content: "動画タイトル" } : { href: "https://youtu.be/example" } },
    navigator: { clipboard: { writeText: (s) => calls.push(s) } },
  });
  expect(calls).toEqual(["動画投稿▼\n\n動画タイトル\nhttps://youtu.be/example"]);
});

test("the Steam roulette highlights a game and moves to it", () => {
  const rows = [{ style: {} }, { style: {} }];
  const location = { hash: "" };
  run("積みゲー消化ルーレット", {
    document: {
      getElementsByClassName: () => rows,
      querySelectorAll: () => rows,
      getElementById: (id) => rows.find((row) => row.id === id),
    },
    Math: { floor: Math.floor, random: () => 0 },
    console: { log() {} },
    window: { location },
  });
  expect(rows[1]).toEqual({ id: "thisgameiscool", style: { backgroundColor: "#2d1616" } });
  expect(location.hash).toBe("thisgameiscool");
});

test("the selection length tool counts selected characters", () => {
  const calls = [];
  run("選択範囲の文字カウントツール", {
    window: { getSelection: () => "あ b", alert: (value) => calls.push(value) },
  });
  expect(calls).toEqual(["選択された部分の文字数は3です。（スペース込み）"]);
});
