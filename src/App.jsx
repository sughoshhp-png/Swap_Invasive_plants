import { useEffect, useMemo, useState } from "react";
import { parseCSV, groupInvasives, plantType, BEFORE, STEPS, storeLinks, youtubeLink, guideText, nameOf } from "./lib.js";

const CSV_URL = `${import.meta.env.BASE_URL}ma_invasive_native_5_choices.csv`;

export default function App() {
  const [invasives, setInvasives] = useState([]);
  const [error, setError] = useState("");
  const [invasive, setInvasive] = useState(null);
  const [native, setNative] = useState(null);
  const [step, setStep] = useState("search"); // search | natives | buy | guide

  useEffect(() => {
    fetch(CSV_URL)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((t) => setInvasives(groupInvasives(parseCSV(t))))
      .catch(() => setError(`Couldn't load ${CSV_URL}. Put the CSV in the public/ folder.`));
  }, []);

  const reset = () => { setInvasive(null); setNative(null); setStep("search"); };

  return (
    <main>
      <header>
        <h1>Swap an invasive plant for a native</h1>
        <p className="mut">Massachusetts. Pick the invasive plant you want to replace, choose a native, find it locally, then get a planting guide.</p>
        {step !== "search" && <button className="btn alt" onClick={reset}>Start over</button>}
      </header>
      {error && <div className="note">{error}</div>}
      {step === "search" && (
        <Search invasives={invasives} onPick={(d) => { setInvasive(d); setStep("natives"); }} />
      )}
      {step === "natives" && (
        <Natives invasive={invasive} onPick={(n) => { setNative(n); setStep("buy"); }} />
      )}
      {step === "buy" && (
        <Buy invasive={invasive} native={native} onBack={() => setStep("natives")} onGot={() => setStep("guide")} />
      )}
      {step === "guide" && <Guide invasive={invasive} native={native} />}
    </main>
  );
}

function Search({ invasives, onPick }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const q = text.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!q) return [];
    const label = (d) => `${d.common} (${d.sci})`.toLowerCase();
    const exact = invasives.filter((d) => label(d) === q || d.sci.toLowerCase() === q || d.common.toLowerCase() === q);
    return exact.length ? exact : invasives.filter((d) => d.common.toLowerCase().includes(q) || d.sci.toLowerCase().includes(q));
  }, [q, invasives]);

  const submit = (e) => {
    e.preventDefault();
    if (matches.length === 1) onPick(matches[0]);
    else if (!matches.length) setMsg("No match. Try a shorter name, or choose from the suggestions.");
  };

  return (
    <section>
      <h2>1. Which invasive plant do you have?</h2>
      <form onSubmit={submit}>
        <input list="inv" value={text} onChange={(e) => { setText(e.target.value); setMsg(""); }}
               placeholder="Type a common or scientific name, e.g. burning bush" autoFocus />
        <datalist id="inv">
          {invasives.map((d) => <option key={d.sci} value={`${d.common} (${d.sci})`} />)}
        </datalist>
        <button className="btn" type="submit">Find native replacements</button>
      </form>
      {msg && <div className="note">{msg}</div>}
      {matches.length > 1 && (
        <div>
          <p className="mut">Which one?</p>
          {matches.slice(0, 12).map((d) => (
            <button key={d.sci} className="btn alt" onClick={() => onPick(d)}>{d.common} ({d.sci})</button>
          ))}
        </div>
      )}
    </section>
  );
}

function Natives({ invasive, onPick }) {
  return (
    <section>
      <h2>2. Choose a native to replace {invasive.common}</h2>
      <p className="mut"><i>{invasive.sci}</i></p>
      <div className="grid">
        {invasive.natives.map((n) => (
          <div className="card" key={n.sci}>
            <h3>{nameOf(n)}</h3>
            <i>{n.sci}</i>
            <div>
              <span className="tag">{plantType(n.sci)}</span>
              <span className="tag">{n.basis === "published guide" ? "in a published guide" : "curated pick"}</span>
            </div>
            <button className="btn" onClick={() => onPick(n)}>Choose this one</button>
          </div>
        ))}
      </div>
    </section>
  );
}

function Buy({ invasive, native, onBack, onGot }) {
  const [where, setWhere] = useState("");
  return (
    <section>
      <h2>3. Where to buy {nameOf(native)}</h2>
      <p className="mut"><i>{native.sci}</i>, replacing {invasive.common}</p>
      <label className="mut" htmlFor="zip">Your ZIP or town (optional, makes the nursery search local)</label>
      <input id="zip" value={where} onChange={(e) => setWhere(e.target.value)} placeholder="e.g. 01776" style={{ maxWidth: 240 }} />
      <p>
        {storeLinks(native, where.trim()).map((l, i) => (
          <a key={l.url} className={`btn${i ? " alt" : ""}`} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
        ))}
      </p>
      <p className="mut">These open searches; stock isn't checked. Ask for the species by scientific name and avoid cultivars and non-native look-alikes.</p>
      <button className="btn alt" onClick={onBack}>Back</button>
      <button className="btn" onClick={onGot}>I have my plant, show me how to plant it</button>
    </section>
  );
}

function Guide({ invasive, native }) {
  const t = plantType(native.sci);
  const download = () => {
    const url = URL.createObjectURL(new Blob([guideText(invasive, native) + "\n"], { type: "text/plain" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `planting_guide_${native.sci.replace(/ /g, "_")}.txt` });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section>
      <h2>4. Planting guide: {nameOf(native)}</h2>
      <p className="mut"><i>{native.sci}</i>, replacing {invasive.common} ({invasive.sci}). General {t} guide; the plant tag and nursery staff know your exact site needs.</p>
      <h3>Before you plant</h3>
      <ol>{BEFORE.map((s) => <li key={s}>{s}</li>)}</ol>
      <h3>Planting steps</h3>
      <ol>{STEPS[t].map((s) => <li key={s}>{s}</li>)}</ol>
      <h3>Watch: how to plant and grow it</h3>
      <p><a className="btn" href={youtubeLink(native)} target="_blank" rel="noopener noreferrer">Find videos on YouTube</a></p>
      <div className="note">Buy the straight species rather than a cultivar when you can; it usually supports more insects and birds.</div>
      <p className="noprint">
        <button className="btn" onClick={() => window.print()}>Print this guide</button>
        <button className="btn alt" onClick={download}>Download as .txt</button>
      </p>
    </section>
  );
}
