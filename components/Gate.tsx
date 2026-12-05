"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IS_STATIC, STATIC_PASSWORD, STATIC_PASS_KEY, BASE_PATH } from "@/lib/static";

type Props = {
  herName: string;
  title: string;
  subtitle: string;
  welcome: string;
  hint: string;
  birthday: string;
  authed: boolean;
};

export default function Gate({
  herName,
  title,
  subtitle,
  welcome,
  hint,
  birthday,
  authed,
}: Props) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [opening, setOpening] = useState(false);
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [petals, setPetals] = useState<
    {
      id: number;
      left: number;
      delay: number;
      duration: number;
      size: number;
      sway: number;
      opacity: number;
    }[]
  >([]);

  useEffect(() => {
    setPetals(
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 14,
        duration: 16 + Math.random() * 14,
        size: 10 + Math.random() * 16,
        sway: 20 + Math.random() * 60,
        opacity: 0.3 + Math.random() * 0.5,
      })),
    );
  }, []);

  useEffect(() => {
    if (authed) return;
    const t = setTimeout(() => inputRef.current?.focus(), 900);
    return () => clearTimeout(t);
  }, [authed]);

  const dateLabel = birthday.replaceAll("-", ".");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || opening) return;
    if (!value.trim()) {
      setError("先写上暗号，门才会开。");
      setShake(true);
      setTimeout(() => setShake(false), 480);
      return;
    }
    setLoading(true);
    setError("");

    /* 静态版（GitHub Pages）没有后端，口令在浏览器里比对 */
    if (IS_STATIC) {
      if (value.trim() === STATIC_PASSWORD) {
        try {
          localStorage.setItem(STATIC_PASS_KEY, "1");
        } catch {}
        setOpening(true);
        setTimeout(() => {
        if (IS_STATIC) window.location.href = BASE_PATH + "/park/";
        else router.push("/park");
      }, 1150);
      } else {
        setError("口令好像不对，再试一次？");
        setShake(true);
        setTimeout(() => setShake(false), 480);
        setValue("");
        setLoading(false);
      }
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password: value.trim() }),
      });
      const json = (await res.json()) as { ok: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setError(json.message || "口令好像不对，再试一次？");
        setShake(true);
        setTimeout(() => setShake(false), 480);
        setValue("");
        setLoading(false);
        return;
      }
      setOpening(true);
      setTimeout(() => {
        if (IS_STATIC) window.location.href = BASE_PATH + "/park/";
        else router.push("/park");
      }, 1150);
    } catch {
      setError("网络好像出了点问题，再试一次？");
      setLoading(false);
    }
  }

  function enterDirect() {
    setOpening(true);
    setTimeout(() => {
      if (IS_STATIC) window.location.href = BASE_PATH + "/park/";
      else router.push("/park");
    }, 900);
  }

  return (
    <main className={`gate ${opening ? "is-opening" : ""}`}>
      <div className="gate__glow" aria-hidden />

      <div className="gate__petals" aria-hidden>
        {petals.map((p) => (
          <span
            key={p.id}
            className="petal"
            style={{
              left: `${p.left}%`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              width: p.size,
              height: p.size * 0.72,
              opacity: p.opacity,
              ["--sway" as string]: `${p.sway}px`,
            }}
          />
        ))}
      </div>

      <header className="gate__brand">
        <img src="/illust/favicon.svg" alt="" width={34} height={34} />
        <span>{title}</span>
      </header>

      <div className="gate__inner">
        <div className="gate__artcol">
          <section className="gate__art" aria-hidden>
            <img src="/illust/gate.svg" alt="" className="gate__artimg" />
            <div className="gate__characters">
              <img src="/illust/pig.png" alt="" />
              <img src="/illust/bee.png" alt="" />
            </div>
          </section>
          <div className="gate__quote">
            <span className="gate__quote-mark">「</span>
            <p>
              有些心愿要挑一个日子说出口，
              <br />
              所以我把它做成了游乐园。
            </p>
          </div>
        </div>

        <section className="gate__panel">
          <div className={`ticket ${shake ? "is-shake" : ""}`}>
            <div className="ticket__body">
              <div className="ticket__kicker">ADMIT ONE · 生日游园会门票</div>

              <h1 className="ticket__name brush">{herName}</h1>
              <p className="ticket__title">{subtitle}</p>

              <div className="ticket__rule" aria-hidden />

              <dl className="ticket__meta">
                <div>
                  <dt>日期</dt>
                  <dd>{dateLabel}</dd>
                </div>
                <div>
                  <dt>座位</dt>
                  <dd>全场为你</dd>
                </div>
                <div>
                  <dt>有效期</dt>
                  <dd>永久</dd>
                </div>
              </dl>

              <p className="ticket__welcome">{welcome}</p>
            </div>

            <div className="ticket__stub">
              <span className="seal seal--sm">入园</span>
              <span className="ticket__no">No. 041028</span>
              <div className="ticket__bars" aria-hidden>
                {Array.from({ length: 16 }, (_, i) => (
                  <i key={i} style={{ width: i % 3 === 0 ? 3 : 1.5 }} />
                ))}
              </div>
              <span className="ticket__stubword">keep this stub</span>
            </div>
          </div>

          {authed ? (
            <div className="gate-form gate-form--authed">
              <p className="gate-form__authedline">你已经进来过一次了，园子还开着。</p>
              <button className="btn btn--primary gate-form__btn" onClick={enterDirect}>
                继续逛园
              </button>
            </div>
          ) : (
            <form className="gate-form" onSubmit={submit}>
              <label className="gate-form__label" htmlFor="pass">
                {hint}
              </label>
              <div className={`gate-form__field ${error ? "is-error" : ""}`}>
                <input
                  id="pass"
                  ref={inputRef}
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={16}
                  placeholder="· · · · · · · ·"
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    if (error) setError("");
                  }}
                  aria-invalid={Boolean(error)}
                />
                <button
                  type="submit"
                  className="gate-form__btn"
                  disabled={loading || opening}
                >
                  {loading ? "开门中…" : "入园"}
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                    <path
                      d="M2 8h11M9 4l4 4-4 4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
              <p className="gate-form__msg" role="status">
                {error ? (
                  <span className="is-err">{error}</span>
                ) : (
                  <span className="is-tip">口令是你出生那天，八位数字。</span>
                )}
              </p>
            </form>
          )}
        </section>
      </div>

      <div className="gate__door" aria-hidden>
        <span />
        <span />
      </div>
    </main>
  );
}
