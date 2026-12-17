"use client";

import { useEffect, useRef, useState } from "react";

import { localQuestion } from "./localQuestion";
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

async function compose(list: Topic[]) {
  const model = (window as Window & { LanguageModel?: Model }).LanguageModel;
  const options = {
    expectedInputs: [{ type: "text", languages: ["ja"] }],
    expectedOutputs: [{ type: "text", languages: ["ja"] }],
  };
  if (!model || (await model.availability(options)) !== "available") return "";
  const session = await model.create(options);
  try {
    const question = (
      await session.prompt(
        "次の研究テーマを結びつけ、読者が自分の地域に置き換えて考えられる日本語の問いを一文だけ、60字以内で書いてください。著者の見解や結果を推測せず、末尾を？にしてください。" +
          list.map((k) => studies[k].work.title).join("、"),
      )
    ).trim();
    return /^[^。！？<>\n]{6,80}？$/u.test(question) ? question : "";
  } finally {
    session.destroy();
  }
}
const preference = "ukyo.research.v1";
const lifetime = 30 * 86400000;
function storeChoice(allowed: boolean, topics: Topic[]) {
  try {
    localStorage.setItem(
      preference,
      JSON.stringify({
        allowed,
        topics: allowed ? topics : [],
        until: Date.now() + lifetime,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

function historyTitles(text: string) {
  const data = JSON.parse(text);
  const rows = Array.isArray(data) ? data : data?.["Browser History"];
  if (!Array.isArray(rows)) throw Error();
  return [
    ...new Set<string>(
      rows
        .filter(
          (row) =>
            typeof row?.title === "string" &&
            /^https?:\/\//i.test(row.url) &&
            !/^https?:\/\/(www\.)?ukyonagata\.jp(\/|$)/i.test(row.url),
        )
        .sort(
          (a, b) =>
            Number(b.time_usec ?? b.lastVisitTime ?? 0) -
            Number(a.time_usec ?? a.lastVisitTime ?? 0),
        )
        .slice(0, 200)
        .map((row) => String(row.title).trim().slice(0, 150))
        .filter(Boolean),
    ),
  ];
}

export default function ResearchGuide() {
  const [order, setOrder] = useState<Topic[]>(["maas"]);
  const [reason, setReason] = useState("おすすめの研究");
  const [busy, setBusy] = useState(false);
  const [titles, setTitles] = useState("");
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(true);
  const [prompt, setPrompt] = useState("");
  const epoch = useRef(0);
  const [historyOn, setHistoryOn] = useState(false);
  const [historyStatus, setHistoryStatus] = useState("");
  const [native, setNative] = useState(false);
  const [partner, setPartner] = useState("");
  const partnerMap: Partial<Record<Topic, string>> = {
    bus: process.env.NEXT_PUBLIC_PERMUTIVE_BUS,
    maas: process.env.NEXT_PUBLIC_PERMUTIVE_MAAS,
    ai: process.env.NEXT_PUBLIC_PERMUTIVE_AI,
    policy: process.env.NEXT_PUBLIC_PERMUTIVE_POLICY,
  };
  function usePartner() {
    try {
      const cohorts = JSON.parse(localStorage.getItem("_psegs") || "[]");
      const list = keys.filter(
        (k) =>
          partnerMap[k] &&
          Array.isArray(cohorts) &&
          cohorts.some((id) => String(id) === partnerMap[k]),
      );
      if (list.length) {
        choose(list, "Permutiveの関心テーマから");
        setPartner("テーマを反映しました");
      } else setPartner("一致する提供データはありません");
    } catch {
      setPartner("提供データを読み込めませんでした");
    }
  }
  function changeHistory(on: boolean) {
    try {
      if (on) {
        const pref = JSON.parse(localStorage.getItem(preference) || "null");
        if (!pref?.allowed || pref.until <= Date.now()) throw Error();
        localStorage.setItem("ukyo.history.until", String(pref.until));
      } else {
        localStorage.removeItem("ukyo.history.until");
        window.dispatchEvent(new Event("ukyo:request"));
      }
      setHistoryOn(on);
      setHistoryStatus(
        on
          ? "拡張機能の応答待ちです。未導入の場合は下の手順をご確認ください。"
          : "",
      );
      if (!on) {
        setOrder(["maas"]);
        setReason("標準表示");
        setPrompt("");
      }
    } catch {
      setSaved(false);
    }
  }
  useEffect(() => {
    if (!allowed) {
      setHistoryOn(false);
      return;
    }
    try {
      const pref = JSON.parse(localStorage.getItem(preference) || "null");
      if (
        pref?.allowed &&
        pref.until > Date.now() &&
        localStorage.getItem("ukyo.history.until") === String(pref.until)
      )
        setHistoryOn(true);
    } catch {}
  }, [allowed]);
  useEffect(() => {
    const request = () => window.dispatchEvent(new Event("ukyo:request"));
    if (!allowed || !historyOn) {
      return;
    }
    setHistoryStatus("拡張機能の応答待ちです。");
    const receive = (e: Event) => {
      const data = (e as CustomEvent).detail;
      if (!Array.isArray(data)) {
        setHistoryStatus("拡張機能の履歴権限をご確認ください。");
        return;
      }
      const list = [...new Set<Topic>(data.filter(isTopic))].slice(0, 2);
      if (!list.length) {
        setHistoryStatus("該当するテーマがありませんでした。");
        return;
      }
      setOrder(list);
      setReason("直近7日間の閲覧タイトルから");
      setHistoryStatus("拡張機能で研究を選びました。");
      setPrompt("");
    };
    window.addEventListener("ukyo:topics", receive);
    window.addEventListener("ukyo:ready", request);
    request();
    return () => {
      window.removeEventListener("ukyo:topics", receive);
      window.removeEventListener("ukyo:ready", request);
    };
  }, [allowed, historyOn]);
  function apply(previous: Topic[]) {
    const topic = new URLSearchParams(location.search).get("topic") || "";
    const ref = referringTopic();
    const first = isTopic(topic) ? topic : ref;
    const list = [...new Set([...(first ? [first] : []), ...previous])];
    if (list.length) setOrder(list);
    setReason(
      first
        ? isTopic(topic)
          ? "リンクのテーマから"
          : "リンク元に関連する研究"
        : previous.length
          ? "前回の関心から"
          : "おすすめの研究（リンク元のテーマは不明です）",
    );
    return list;
  }
  useEffect(() => {
    try {
      const pref = JSON.parse(localStorage.getItem(preference) || "null");
      if (!pref) return;
      if (!(pref.until > Date.now())) {
        localStorage.removeItem(preference);
        return;
      }
      if (pref.allowed === true && Array.isArray(pref.topics)) {
        setAllowed(true);
        apply(pref.topics.filter(isTopic));
      } else if (pref.allowed === false) setAllowed(false);
    } catch {
      setSaved(false);
    }
  }, []);
  function decide(value: boolean) {
    epoch.current++;
    setBusy(false);
    setTitles("");
    setPrompt("");
    setAllowed(value);
    if (!value) {
      changeHistory(false);
      setPartner("");
      setOrder(["maas"]);
      setReason("標準表示");
    }
    setSaved(storeChoice(value, value ? apply([]) : []));
  }
  function choose(list: Topic[], why: string) {
    setOrder(list);
    setReason(why);
    setPrompt("");
    if (allowed && !historyOn) setSaved(storeChoice(true, list));
  }
  async function generate(file?: File) {
    const task = ++epoch.current;
    setBusy(true);
    try {
      if (file && file.size > 20 * 1024 * 1024) throw Error();
      const input = file
        ? historyTitles(await file.text())
        : titles.split("\n");
      if (task !== epoch.current) return;
      const ranked = keys
        .map((k) => ({
          k,
          count: input.filter((line) => studies[k].match.test(line)).length,
        }))
        .filter((x) => x.count)
        .sort((a, b) => b.count - a.count)
        .map((x) => x.k);
      const predicted = input.length
        ? await Promise.race([
            classify(input.join("\n").slice(0, 1800)).catch(() => []),
            new Promise<Topic[]>((resolve) =>
              setTimeout(() => resolve([]), 6000),
            ),
          ])
        : [];
      if (task !== epoch.current) return;
      const list = [...new Set([...predicted, ...ranked])].slice(0, 3);
      if (!list.length) {
        setReason(
          "関連するテーマを特定できませんでした。現在の紹介を維持しています。",
        );
        return;
      }
      choose(
        list,
        (file ? "閲覧履歴のタイトル" : "入力した記事名") +
          (predicted.length ? "から端末内AIで選択" : "からキーワードで選択"),
      );
      setTitles("");
    } catch {
      if (task === epoch.current)
        setReason(
          "読み込めませんでした。20MB以内のChrome履歴JSONを選んでください。",
        );
    } finally {
      if (task === epoch.current) setBusy(false);
    }
  }
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    setNative(false);
    setPrompt(localQuestion(order));
    compose(order)
      .then((q) => {
        if (active && q) {
          setNative(true);
          setPrompt(q);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [allowed, order]);
  const current = studies[order[0]];
  return (
    <section
      aria-label="関心に合わせた研究紹介"
      className="theme-card text-left mt-6 p-4 sm:p-7"
    >
      <p className="theme-subtitle font-semibold text-sm">研究をたどる</p>
      <div className="border rounded-xl p-4 my-3 text-sm leading-relaxed">
        <h3 className="font-bold text-base">
          あなたの関心に合わせて、永田右京の研究を紹介
        </h3>
        {allowed !== true ? (
          <>
            <p className="my-2">
              同意すると、端末内の言語モデルで研究に関連する問いを生成します。リンク元のドメインやリンクのテーマ、前回の関心を使って紹介を組み替えます。選択の記録はこのブラウザに30日間保存します。拒否時は設定のみ保存し、いつでも変更できます。履歴の自動反映には別途許可が必要です。
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                className="border rounded-lg px-3 py-2 cursor-pointer"
                onClick={() => decide(true)}
              >
                同意して紹介を変える
              </button>
              {allowed === null ? (
                <button
                  className="border rounded-lg px-3 py-2 cursor-pointer"
                  onClick={() => decide(false)}
                >
                  同意せずに見る
                </button>
              ) : (
                <span>個別表示はオフです</span>
              )}
            </div>
          </>
        ) : (
          <>
            <p>
              個別表示はオンです。設定と研究テーマのみ、このブラウザに30日間保存します。
            </p>
            <button
              className="underline cursor-pointer"
              onClick={() => decide(false)}
            >
              同意を撤回し、保存テーマを削除
            </button>
            <div className="my-3 border-t pt-3">
              <label>
                <input
                  type="checkbox"
                  checked={historyOn}
                  onChange={(e) => changeHistory(e.target.checked)}
                />{" "}
                Chrome拡張で直近7日間の閲覧傾向を自動反映する
              </label>
              <p>
                別途、拡張機能で履歴の許可が必要です。外部ページの題名を最大200件まで端末内で分類し、上位2テーマだけをこのページに渡します。
              </p>
              <p role="status">{historyStatus}</p>
              <details>
                <summary className="cursor-pointer underline">
                  パソコン版Chromeでの設定方法
                </summary>
                <p>
                  <a className="underline" href="/research-guide.zip" download>
                    拡張機能の試用版（ZIP）
                  </a>
                  を展開し、chrome://extensions
                  でデベロッパーモードをオンにし「パッケージ化されていない拡張機能を読み込む」から展開先を選びます。拡張のアイコンで履歴へのアクセスを許可し、このページを再読み込みしてください。権限の解除もアイコンから行えます。
                </p>
              </details>
            </div>
            {Object.values(partnerMap).some(Boolean) && (
              <div>
                <button className="underline" onClick={usePartner}>
                  Permutiveの提供済み関心分類を今回の研究選択に使う
                </button>
                <p>{partner}</p>
              </div>
            )}
            <details className="mt-3">
              <summary className="cursor-pointer font-semibold">
                ほかのサイトで読んだ記事を反映する
              </summary>
              <p>
                Google Takeout の Chrome
                閲覧履歴（History.json、20MB以内）を選ぶと、直近最大200件の外部ページの題名を端末内で照合します。ファイル・URL・題名は外部送信も保存もしません。端末内AIが利用できない場合はキーワードで選びます。
              </p>
              <label>
                履歴を選んで分析する
                <input
                  className="block w-full my-2"
                  type="file"
                  accept=".json,application/json"
                  disabled={busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) generate(file);
                  }}
                />
              </label>
            </details>
          </>
        )}
        {!saved && (
          <p role="alert">
            設定の保存に失敗しました。ブラウザのサイトデータ設定をご確認ください。
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2 my-3">
        {[...order, ...keys.filter((k) => !order.includes(k))].map((k) => (
          <button
            type="button"
            key={k}
            disabled={busy}
            aria-pressed={order[0] === k}
            className="rounded-xl border border-current px-3 py-2 text-sm cursor-pointer aria-pressed:bg-emerald-800 aria-pressed:text-white"
            onClick={() => {
              choose(
                [k, ...order.filter((id) => id !== k)],
                "選択したテーマから",
              );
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
      {prompt && (
        <p className="my-3">
          <b>
            {native
              ? "ブラウザ内AIの問い"
              : "端末内の小型AIが文節から作った問い"}
          </b>
          　{prompt}
        </p>
      )}
      {order.length > 1 && (
        <p className="text-sm mt-2">
          テーマを選ぶと、それぞれの研究の背景を読めます。
        </p>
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
            記事名は端末内で処理し、送信・保存しません。端末内AIが使えない場合はキーワードで選びます。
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
