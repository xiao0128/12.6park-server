"use client";

import Link from "next/link";
import FinalePair from "./FinalePair";
import Fireworks from "./Fireworks";
import { useEffect, useMemo, useState } from "react";

type Props = {
  title: string;
  text: string;
  signature: string;
  herName: string;
};

export default function FinaleScene({ title, text, signature, herName }: Props) {
  const [burst, setBurst] = useState(0);
  const [reached, setReached] = useState(false);

  useEffect(() => {
    fetch("/api/visits", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "finale", detail: "到达烟花广场" }),
    }).catch(() => {});
    const t = setTimeout(() => setReached(true), 420);
    return () => clearTimeout(t);
  }, []);

  const paragraphs = useMemo(() => {
    return text
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        if (p.startsWith(">")) {
          return { kind: "sign" as const, text: p.replace(/^>\s?/gm, "") };
        }
        return { kind: "para" as const, text: p.replace(/\n/g, " ") };
      });
  }, [text]);

  function highlight(str: string) {
    const key = "你可以靠我一下";
    if (!str.includes(key)) return str;
    const [a, b] = str.split(key);
    return (
      <>
        {a}
        <mark className="finale-mark">{key}</mark>
        {b}
      </>
    );
  }

  return (
    <>
      <section className="finale-sky">
        <img className="finale-sky__img" src="/illust/finale.svg" alt="" />
        <div className="finale-sky__shade" aria-hidden />

        <Fireworks burst={burst} />

        <FinalePair />

        <div className="finale-sky__content">
          <span className="eyebrow finale-eyebrow">finale · 星空烟花广场</span>
          <h1 className="finale-title brush">{title}</h1>
          <p className="finale-sub">
            {reached ? "烟花放了三次，话只说一次。" : "……"}
          </p>
          <span className="finale-scroll" aria-hidden>
            <i />
          </span>
        </div>
      </section>

      <div className="finale-body">
        <article className="finale-letter">
          <div className="finale-letter__inner">
            <p className="finale-letter__to">致 {herName}：</p>

            {paragraphs.map((p, i) =>
              p.kind === "sign" ? (
                <p key={i} className="finale-letter__sign">
                  {p.text}
                </p>
              ) : (
                <p
                  key={i}
                  className="finale-letter__para"
                  style={{ animationDelay: `${0.15 * i}s` }}
                >
                  {highlight(p.text)}
                </p>
              ),
            )}

            <div className="finale-letter__end">
              <span className="seal">生日快乐</span>
              <span className="finale-letter__sig">{signature}</span>
            </div>
          </div>
          <div className="finale-letter__corner" aria-hidden />
        </article>

        <div className="finale-actions">
          <button className="btn btn--ghost" onClick={() => setBurst((b) => b + 1)}>
            再看一次烟花
          </button>
          <Link className="btn btn--primary" href="/park/mailbox">
            写封信给他
          </Link>
          <Link className="btn" href="/park">
            回中心广场
          </Link>
        </div>

        <p className="finale-foot">
          这座园子不会关门。以后新拍的照片、新做的小事，都会补进来。
          <br />
          同一个链接，随时回来。
        </p>
      </div>
    </>
  );
}
