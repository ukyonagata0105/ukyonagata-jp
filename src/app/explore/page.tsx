"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ja } from "@/lib/i18n/translations/ja";
import "./style.css";

const topics = [
  {
    label: "バス路線を維持したい",
    match: /バス|路線|収支|運賃|補助|赤字/,
    ids: ["budget", "transport"],
  },
  {
    label: "交通政策の論文を読む",
    match: /交通|鉄道|研究|論文|maas|移動/i,
    ids: ["transport"],
  },
  {
    label: "生成AIと行政",
    match: /ai|人工知能|行政|創造/i,
    ids: ["ai", "projects"],
  },
  {
    label: "共同事業を相談する",
    match: /相談|協働|連携|事業|共同|依頼|連絡/,
    ids: ["projects", "contact"],
  },
];
function Budget() {
  const [rides, setRides] = useState(12);
  const [people, setPeople] = useState(15);
  const fare = rides * people * 250,
    cost = rides * 6000;
  return (
    <>
      <h2>バス路線の１日を試算する</h2>
      <p>
        仮の条件で、便数と乗車人数を変えてみてください。運賃は１人250円、運行費は１便6,000円と仮定します。
      </p>
      <label>
        １日の便数　{rides}便
        <input
          type="range"
          min="1"
          max="60"
          value={rides}
          onChange={(e) => setRides(+e.target.value)}
        />
      </label>
      <label>
        １便の平均乗車人数　{people}人
        <input
          type="range"
          min="0"
          max="50"
          value={people}
          onChange={(e) => setPeople(+e.target.value)}
        />
      </label>
      <output>
        収入 {fare.toLocaleString()}円 ／ 運行費 {cost.toLocaleString()}円<br />
        <strong>差引 {(fare - cost).toLocaleString()}円／日</strong>
      </output>
      <p>
        この条件では１便平均24人で収支が均衡します。実在路線の実績や補助額の推計には使えません。
      </p>
    </>
  );
}
const r = ja.research;
const cards = {
  budget: <Budget />,
  transport: (
    <>
      <h2>{r.publicTransport.title}</h2>
      <p>{r.publicTransport.description}</p>
      {[r.publications.paper2, r.publications.paper1].map((p) => (
        <p key={p.title}>
          <b>{p.title}</b>
          <br />
          {p.journal}
        </p>
      ))}
      <Link href="/ja#research">研究一覧へ →</Link>
    </>
  ),
  ai: (
    <>
      <h2>{r.aiPolicy.title}</h2>
      <p>{r.aiPolicy.description}</p>
      <b>{r.presentations.presentation2.title}</b>
      <p>{r.presentations.presentation2.subtitle}</p>
      <Link href="/ja#research">発表一覧へ →</Link>
    </>
  ),
  projects: (
    <>
      <h2>協働の現場</h2>
      {[ja.projects.maasCreative, ja.projects.liquitous].map((p) => (
        <p key={p.title}>
          <b>{p.title}</b>
          <br />
          {p.description}
        </p>
      ))}
      <Link href="/ja#projects">プロジェクトへ →</Link>
    </>
  ),
  contact: (
    <>
      <h2>永田右京に相談する</h2>
      <Link href="/ja#contact">お問い合わせ先へ →</Link>
    </>
  ),
};
type Id = keyof typeof cards;
function valid(ids: unknown): Id[] {
  return Array.isArray(ids)
    ? [
        ...new Set(
          ids.filter(
            (x): x is Id => typeof x === "string" && Object.hasOwn(cards, x),
          ),
        ),
      ]
    : [];
}
const cookie = "exploreTopics=";
function save(ids: Id[]) {
  document.cookie =
    cookie +
    ids.join(",") +
    "; Path=/explore; SameSite=Lax; Max-Age=" +
    (ids.length ? 2592000 : 0) +
    (location.protocol === "https:" ? "; Secure" : "");
}
export default function Explore() {
  const [q, setQ] = useState("");
  const [ai, setAI] = useState(false);
  const [remember, setRemember] = useState(false);
  const [ids, setIds] = useState<Id[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const old = valid(
      document.cookie
        .split("; ")
        .find((x) => x.startsWith(cookie))
        ?.slice(cookie.length)
        .split(","),
    );
    if (old.length) {
      setIds(old);
      setRemember(true);
      setNote("前回のテーマを表示しています");
    }
    if (new URLSearchParams(location.search).get("topic") === "bus") {
      setIds(["budget","transport"]);
      setNote("地域交通の研究から試算する");
    }
  }, []);
  async function show(question: string) {
    if (busy || !question.trim()) return;
    setBusy(true);
    let next = valid(
      topics.filter((t) => t.match.test(question)).flatMap((t) => t.ids),
    );
    let status = "サイト内のキーワードで構成しました";
    if (ai) {
      try {
        const res = await fetch("/api/explore", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question }),
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) throw Error();
        const generated = valid(await res.json());
        if (!generated.length) throw Error();
        next = generated;
        status = "Geminiが関連するテーマを選びました";
      } catch {
        status = "AIの提案を取得できず、キーワードで構成しました";
      }
    }
    if (!next.length) {
      status += "。一致するテーマがないため一覧を表示します";
      next = ["transport", "ai", "projects", "contact"];
    }
    setIds(next);
    setNote(status);
    setBusy(false);
    if (remember) save(next);
  }
  return (
    <main className="explore">
      <Link href="/ja">← 永田右京</Link>
      <header>
        <small>UKYO NAGATA　/　EXPLORE</small>
        <h1>何に関心がありますか？</h1>
        <p>研究・プロジェクト・試算ツールから、関心に合うものを並べます。</p>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          show(q);
        }}
      >
        <fieldset disabled={busy}>
          <div className="search">
            <input
              aria-label="関心のあるテーマ"
              value={q}
              maxLength={200}
              onChange={(e) => setQ(e.target.value)}
              placeholder="例：地域のバスの収支を知りたい"
            />
            <button disabled={!q.trim()}>探す →</button>
          </div>
          {topics.map((t) => (
            <button
              type="button"
              key={t.label}
              onClick={() => {
                setQ(t.label);
                show(t.label);
              }}
            >
              {t.label}
            </button>
          ))}
          <label>
            <input
              type="checkbox"
              checked={ai}
              onChange={(e) => setAI(e.target.checked)}
            />{" "}
            Geminiに質問文を送って構成する（個人情報は入力しないでください）
          </label>
          <label>
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => {
                setRemember(e.target.checked);
                save(e.target.checked ? ids : []);
              }}
            />{" "}
            テーマのみこの端末に30日間保存（Cookie・チェックを外すと削除）
          </label>
        </fieldset>
      </form>
      <p role="status">{busy ? "テーマを選んでいます…" : note}</p>
      {ids.map((id) => (
        <section key={id}>{cards[id]}</section>
      ))}
    </main>
  );
}
