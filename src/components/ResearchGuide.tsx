"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ja } from "@/lib/i18n/translations/ja";

const { publications, presentations } = ja.research;
const studies = {
  bus: {
    name: "バスと補助金",
    match: /バス|赤字|補助|交通|路線|鉄道|運賃|bus|transit|rail/i,
    question: "赤字のバス路線に、どう補助する？",
    intro:
      "同じ予算でも、赤字を補うのか、必要な便数を支えるのかで、自治体と事業者が重視する指標は変わります。地域の移動を支える補助のあり方を考える研究です。",
    work: publications.paper2,
    source: publications.paper2.journal,
  },
  maas: {
    name: "MaaSとまちづくり",
    match: /maas|モビリティ|まちづくり|乗換|都市計画|mobility/i,
    question: "乗り継ぎが便利になれば、まちは変わる？",
    intro:
      "鉄道やバスをまとめて使える仕組みを、誰が、何のために運営するのか。日本版MaaSを交通まちづくりの視点から捉え、目標と意思決定の仕組みを検討します。",
    work: publications.paper1,
    source: publications.paper1.journal,
  },
  ai: {
    name: "生成AIと行政",
    match: /人工知能|生成系|\bAI\b|LLM|GPT|gemini|claude|機械学習/i,
    question: "AIが政策案を作るとき、人は何を創造する？",
    intro:
      "例えば地域交通の計画をAIが提案したとき、どんな暮らしを支えたいかを決めるのは誰でしょう。公共政策でのAI活用を「執政の創造性」から考える発表です。",
    work: presentations.presentation2,
    source:
      presentations.presentation2.conference +
      " ・ " +
      presentations.presentation2.date,
  },
  policy: {
    name: "政策と合意形成",
    match: /政策|自治体|合意|公共|ガバナンス|住民|行政|policy|governance/i,
    question: "地域の交通を、誰のために残す？",
    intro:
      "通学の足、通院の足、事業の採算。立場によって『解決したい問題』が違うとき、地域公共交通をどう議論できるか。「新しい公共」をめぐる言説から読み解きます。",
    work: presentations.presentation1,
    source:
      presentations.presentation1.conference +
      " ・ " +
      presentations.presentation1.date,
  },
};
type Topic = keyof typeof studies;
const keys = Object.keys(studies) as Topic[];
const isTopic = (s: string): s is Topic => keys.some((k) => k === s);
const hosts: Record<string, Topic> = {
  "research.google": "ai",
  "openai.com": "ai",
  "anthropic.com": "ai",
  "mlit.go.jp": "bus",
  "liquitous.com": "policy",
  "maas-creative.com": "ai",
};
function referringTopic(): Topic | undefined {
  if (!document.referrer) return;
  const host = new URL(document.referrer).hostname;
  return Object.entries(hosts).find(
    ([domain]) => host === domain || host.endsWith("." + domain),
  )?.[1];
}

// Only use a model already present on the device. Never download one or send the titles.
type Model = {
  availability: (o: object) => Promise<string>;
  create: (
    o: object,
  ) => Promise<{ prompt: (s: string) => Promise<string>; destroy: () => void }>;
};
async function classify(text: string) {
  const model = (window as Window & { LanguageModel?: Model }).LanguageModel;
  const options = {
    expectedInputs: [{ type: "text", languages: ["ja"] }],
    expectedOutputs: [{ type: "text", languages: ["ja"] }],
  };
  if (!model || (await model.availability(options)) !== "available") return [];
  const session = await model.create(options);
  try {
    const result = await session.prompt(
      "記事の題名と関連する研究を関連順に選び、該当するIDだけをカンマ区切りで返してください。無関係なら空欄。" +
        keys.map((k) => k + "=" + studies[k].work.title).join("、") +
        "。記事の題名：" +
        JSON.stringify(text),
    );
    return [...new Set(result.split(/[^a-z]+/).filter(isTopic))];
  } finally {
    session.destroy();
  }
}

export default function ResearchGuide() {
  const [order, setOrder] = useState<Topic[]>(["maas"]);
  const [reason, setReason] = useState("おすすめの研究");
  const [busy, setBusy] = useState(false);
  const [titles, setTitles] = useState("");
  useEffect(() => {
    const topic = new URLSearchParams(location.search).get("topic") || "";
    const ref = referringTopic();
    if (isTopic(topic)) {
      setOrder([topic]);
      setReason("リンクで指定されたテーマから");
    } else if (ref) {
      setOrder([ref]);
      setReason("リンク元のサイトに関連する研究");
    }
  }, []);
  async function generate() {
    setBusy(true);
    const local = keys.filter((k) => studies[k].match.test(titles));
    try {
      const predicted = await Promise.race([
        classify(titles).catch(() => []),
        new Promise<Topic[]>((resolve) => setTimeout(() => resolve([]), 6000)),
      ]);
      const selected = [...new Set([...predicted, ...local])];
      if (selected.length) setOrder(selected);
      setReason(
        predicted.length
          ? "端末内AIが記事名から選びました"
          : local.length
            ? "記事名のキーワードから選びました"
            : "一致する研究がありません。テーマを選び直せます",
      );
    } finally {
      setBusy(false);
    }
  }
  const current = studies[order[0]];
  return (
    <section
      aria-label="関心に合わせた研究紹介"
      className="theme-card text-left mt-6 p-4 sm:p-7"
    >
      <p className="theme-subtitle font-semibold text-sm">研究をたどる</p>
      <div className="flex flex-wrap gap-2 my-3">
        {[...order, ...keys.filter((k) => !order.includes(k))].map((k) => (
          <button
            type="button"
            key={k}
            disabled={busy}
            aria-pressed={order[0] === k}
            className="rounded-xl border border-current px-3 py-2 text-sm cursor-pointer aria-pressed:bg-emerald-800 aria-pressed:text-white"
            onClick={() => {
              setOrder([k, ...order.filter((id) => id !== k)]);
              setReason("選択したテーマから");
            }}
          >
            {studies[k].name}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p className="text-sm theme-body-text">
          {busy ? "研究を選んでいます…" : reason}
        </p>
        <h3 className="text-xl sm:text-2xl font-bold mt-2">
          {current.question}
        </h3>
        <p className="theme-body-text my-3 leading-relaxed">{current.intro}</p>
        {order.map((k) => (
          <div
            key={k}
            className="border-l-2 border-emerald-600 pl-3 my-3 text-sm"
          >
            <a className="underline underline-offset-4" href="#research">
              {studies[k].work.title}
            </a>
            <p className="theme-body-text">{studies[k].source}</p>
          </div>
        ))}
      </div>
      {order.includes("bus") && (
        <Link className="underline" href="/explore?topic=bus">
          バスの便数と収支を試算する →
        </Link>
      )}
      <details className="mt-4">
        <summary className="cursor-pointer font-semibold">
          最近読んだ記事から研究を探す
        </summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            generate();
          }}
        >
          <label className="block text-sm mt-3">
            記事のタイトルや気になる言葉（複数可）
            <textarea
              className="block w-full border rounded-lg p-3 mt-2"
              rows={3}
              value={titles}
              disabled={busy}
              maxLength={800}
              onChange={(e) => setTitles(e.target.value)}
              placeholder="例：地方のバス路線の再編、自治体の生成AI活用"
            />
          </label>
          <p className="text-sm my-2">
            入力は端末内で処理し、送信・保存しません。端末内AIが使えない場合はキーワードで選びます。
          </p>
          <button
            type="submit"
            className="theme-btn-primary"
            disabled={busy || !titles.trim()}
          >
            研究を組み合わせる
          </button>
        </form>
      </details>
    </section>
  );
}
