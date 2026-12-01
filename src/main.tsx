import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  AudioLines,
  VolumeX,
  Keyboard,
  BookOpen,
  X,
  DoorOpen,
  Compass,
  ChevronRight,
  Pause,
} from "lucide-react";
import { WalkEngine } from "./engine";
import { rooms, art } from "./rooms";
import "./style.css";

function Seal() {
  return (
    <svg
      viewBox="0 0 38 46"
      aria-hidden="true"
      className="seal"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
    >
      <path d="M3 41h32M6 39V21a13 13 0 0 1 26 0v18M10 39V21a9 9 0 0 1 18 0v18M13 39V22a6 6 0 0 1 12 0v17M3 37h12m8 0h12M19 2v4m-4 0 4-4 4 4" />
      <path d="M9 42h20M16 39l5-12-1 10" />
    </svg>
  );
}
const pad = (n: number) => String(n + 1).padStart(2, "0");
function App() {
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<WalkEngine | null>(null),
    audio = useRef<AudioContext | null>(null),
    journal = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false),
    [error, setError] = useState(false),
    [active, setActive] = useState(false),
    [selected, select] = useState(0),
    [started, setStarted] = useState(false),
    [muted, setMuted] = useState(true);
  const [tab, setTab] = useState<"guide" | "atlas">("guide");
  const lastRoom = useRef(-1);
  useEffect(() => {
    (async () => {
      try {
        const sim = new WalkEngine(
          canvas.current!,
          (i) => {
            select(i);
            lastRoom.current = i;
          },
          () => setActive(false),
        );
        engine.current = sim;
        await sim.prepare();
        setReady(true);
      } catch (e) {
        console.error(e);
        setError(true);
      }
    })();
  }, []);
  function begin() {
    if (!ready) return;
    audio.current?.resume();
    engine.current!.start(selected, started && lastRoom.current === selected);
    setStarted(true);
    setActive(true);
  }
  function show(t: "guide" | "atlas") {
    setTab(t);
    journal.current?.showModal();
  }
  function sound() {
    if (!audio.current) {
      const ctx = new AudioContext();
      audio.current = ctx;
      const master = ctx.createGain();
      master.gain.value = 0.032;
      master.connect(ctx.destination);
      for (const freq of [55, 82.41, 110.2]) {
        const o = ctx.createOscillator();
        o.frequency.value = freq;
        o.connect(master);
        o.start();
      }
    }
    if (muted) void audio.current.resume();
    else void audio.current.suspend();
    setMuted(!muted);
  }
  const r = rooms[selected];
  const soundButton = (
    <button
      className="sound"
      onClick={sound}
      aria-label={muted ? "環境音をオン" : "環境音をオフ"}
      aria-pressed={!muted}
    >
      {muted ? <VolumeX size={17} /> : <AudioLines size={17} />}
    </button>
  );
  return (
    <>
      <canvas
        className={active ? "game visible" : "game"}
        ref={canvas}
        aria-label="邸宅の一人称ビュー"
      />
      <main hidden={active}>
        <header>
          <div className="brand">
            <Seal />
            <span>Silenus House</span>
          </div>
          <nav>
            <button onClick={() => show("atlas")}>
              <BookOpen /> 惑星アトラス
            </button>
            <i />
            <button onClick={() => show("guide")}>
              <Keyboard /> 操作ガイド
            </button>
            <i />
            {soundButton}
          </nav>
        </header>
        <section className="hero">
          {rooms.map((room, i) => (
            <img
              key={room.id}
              className="hero-art"
              hidden={selected !== i}
              src={art(i === 0 ? "hall" : room.id)}
              alt=""
            />
          ))}
          <div className="shade" />
          <div className="hero-content">
            <div className="kicker">
              <b /> HYPERION <span>/</span> THE POET’S TALE
            </div>
            <h1>
              {selected === 0 ? (
                <>
                  Silenus <em>House</em>
                </>
              ) : (
                r.world
              )}
            </h1>
            <h2>
              {selected === 0
                ? "マーティン・サイリーナスの邸宅"
                : r.room + "　·　" + r.en}
            </h2>
            <p>
              {selected === 0 ? (
                <>
                  ひとつの邸宅、いくつもの惑星。
                  <br />
                  転移門でつながれた詩人の住まいを、一人称視点で歩く。
                </>
              ) : (
                r.description
              )}
            </p>
            <button
              className="enter"
              onClick={error ? () => location.reload() : begin}
              disabled={!ready && !error}
            >
              <DoorOpen size={18} />
              {error
                ? "再読み込み"
                : !ready
                  ? "邸宅を準備中…"
                  : started && lastRoom.current === selected
                    ? "散策を再開"
                    : "散策をはじめる"}
              <ArrowRight size={17} />
            </button>
            {error && (
              <p role="alert">
                3D 描画を開始できませんでした。WebGL 2
                対応ブラウザで開いてください。
              </p>
            )}
          </div>
          <div className="caption">
            <span className="diamond" /> {r.en.toUpperCase()}
            <i /> {pad(selected)} / {pad(rooms.length - 1)}
          </div>
        </section>
        <section className="index">
          <div className="section-title">
            <div>
              <span className="kicker">
                <b /> ROOM DIRECTORY
              </span>
              <h2>部屋を選ぶ</h2>
            </div>
            <div className="count">
              <Compass size={15} /> <span>{rooms.length} ROOMS</span>
            </div>
          </div>
          <div className="cards">
            {rooms.map((room, i) => (
              <button
                key={room.id}
                className={"card " + (i === selected ? "selected" : "")}
                onClick={() => select(i)}
                aria-pressed={i === selected}
              >
                <img src={art(room.id)} alt="" />
                <div className="cardshade" />
                <span className="numeral">ROOM {pad(i)}</span>
                <div className="card-label">
                  <small>{room.room}</small>
                  <strong>{room.world}</strong>
                </div>
                <ArrowUpRight className="card-arrow" size={18} />
              </button>
            ))}
          </div>
        </section>
      </main>
      {active && (
        <div className="hud">
          <div className="hud-top">
            <div className="brand">
              <Seal />
              <span>Silenus House</span>
            </div>
            <div>
              {soundButton}
              <button
                aria-label="散策を一時停止"
                onClick={() => engine.current?.stop()}
              >
                <Pause size={17} />
              </button>
            </div>
          </div>
          <span className="crosshair" />
          <div className="location">
            <div className="kicker">
              ROOM {pad(selected)} <span>/</span> {r.en.toUpperCase()}
            </div>
            <strong>{r.world}</strong>
            <small>{r.room}</small>
          </div>
          <div
            className="stick"
            aria-label="移動スティック"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              stick(e);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) stick(e);
            }}
            onLostPointerCapture={() => engine.current?.setStick(0, 0)}
          >
            <span />
          </div>
        </div>
      )}
      <dialog
        ref={journal}
        onClick={(e) => {
          if (e.target === journal.current) journal.current.close();
        }}
      >
        <div className="dialog-content">
          <button
            className="close"
            aria-label="閉じる"
            onClick={() => journal.current?.close()}
          >
            <X />
          </button>
          <div className="kicker">
            <b />
            {tab === "guide" ? "FIELD GUIDE" : "PLANETARY ATLAS"}
          </div>
          <h2>{tab === "guide" ? "操作ガイド" : "惑星アトラス"}</h2>
          {tab === "guide" ? (
            <>
              <p>門の向こうに見える部屋へ、そのまま歩いて入れます。</p>
              <dl>
                {[
                  ["移動", "W A S D / 矢印キー"],
                  ["視点を動かす", "マウス / ドラッグ"],
                  ["走る", "Shift + 移動"],
                  ["一時停止", "Esc"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <p>
                タッチ操作では、左下のスティックで移動し、画面をドラッグして見回せます。
              </p>
            </>
          ) : (
            <>
              <p>部屋は下の順に環を描き、どの門も両方向に通れます。</p>
              {rooms.map((rm, i) => (
                <button
                  className="atlas-row"
                  key={rm.id}
                  onClick={() => {
                    select(i);
                    journal.current?.close();
                  }}
                >
                  <img src={art(rm.id)} alt="" />
                  <span>
                    <strong>{rm.world}</strong>
                    <small>{rm.room}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </>
          )}
        </div>
      </dialog>
    </>
  );
  function stick(e: React.PointerEvent<HTMLDivElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    engine.current?.setStick(
      Math.max(
        -1,
        Math.min(1, (e.clientX - b.left - b.width / 2) / (b.width * 0.38)),
      ),
      Math.max(
        -1,
        Math.min(1, (e.clientY - b.top - b.height / 2) / (b.height * 0.38)),
      ),
    );
  }
}
createRoot(document.getElementById("root")!).render(<App />);
