// Kyoto cherry-blossom project: real data (Our World in Data), a Normal story with a trend.
import {useState} from 'react';
import {ComposedChart, Line, ReferenceArea, ResponsiveContainer, Scatter, XAxis, YAxis} from 'recharts';
import rows from './kyoto_bloom.json';
import R from './kyoto_results.json';
// @ts-ignore CSS is loaded by the bundler; TypeScript has no declaration for this side-effect import.
import './App.css';

const Z80 = 1.2815516; // 80% of a Normal is within 1.28 spreads of its center
const MONTHS: [string, number][] = [['Jan', 31], ['Feb', 28], ['Mar', 31], ['Apr', 30], ['May', 31]];
const dateOf = (day: number) => {
  let d = Math.round(day);
  for (const [m, n] of MONTHS) { if (d <= n) return `${m} ${d}`; d -= n; }
  return '';
};

/** Maximum likelihood for Normal(a + b*year, s): least squares, then the root mean square miss. */
function fit(start: number) {
  const p = (rows as number[][]).filter(r => r[0] >= start);
  const n = p.length, mx = p.reduce((t, r) => t + r[0], 0) / n, my = p.reduce((t, r) => t + r[1], 0) / n;
  const b = p.reduce((t, r) => t + (r[0] - mx) * (r[1] - my), 0) / p.reduce((t, r) => t + (r[0] - mx) ** 2, 0);
  const a = my - b * mx;
  const s = Math.sqrt(p.reduce((t, r) => t + (r[1] - a - b * r[0]) ** 2, 0) / n);
  const c = a + b * 2027;
  return {n, a, b, s, c, lo: c - Z80 * s, hi: c + Z80 * s};
}

type Bar = {label: string; lo: number; hi: number; mid: number; color: string};
const x = (day: number) => 30 + ((day - 85) / 45) * 700;

export default function App() {
  const [start, setStart] = useState(1850);
  const all = fit(0), win = fit(start);
  const bars: Bar[] = [
    {label: 'My guess before the data', lo: 103, hi: 122, mid: 110, color: '#7a6458'},
    {label: 'Planned model, all years', lo: all.lo, hi: all.hi, mid: all.c, color: '#6b2c5f'},
    {label: `Recent window, since ${start}`, lo: win.lo, hi: win.hi, mid: win.c, color: '#c2185b'},
  ];
  const data = (rows as number[][]).map(([year, day]) => ({
    year, day, fit: year >= start ? win.a + win.b * year : null,
    hi: year >= start ? win.a + win.b * year + Z80 * win.s : null,
    lo: year >= start ? win.a + win.b * year - Z80 * win.s : null,
  }));
  const T = R.test;

  return (
    <main className="kb">
      <h1>When will Kyoto's cherry trees peak in spring 2027?</h1>
      <p>
        Kyoto has recorded the day its cherry blossoms peak for over 1,200 years. I model that day as a bell curve
        whose center can drift with the year, then ask: what day in 2027, and how wide is my 80% range?
      </p>
      <p>
        Before I saw any data I wrote: "I'm 70% sure that recent years bloom earlier than they did 100 years ago."
        My best guess was April 20, with an 80% range of April 13 to May 2.
      </p>

      <h2>Three answers, side by side</h2>
      <p className="note">
        There is no single headline date. The planned model was tested and was overconfident. The recent-window model
        was chosen after the test and has not been tested.
      </p>
      <svg viewBox="0 0 760 250" role="img" aria-label="80% ranges for the 2027 peak day: my guess, the planned model and the recent-window model">
        <title>80% ranges for the 2027 peak day</title>
        {[90, 100, 110, 120].map(d => (
          <g key={d}>
            <line x1={x(d)} x2={x(d)} y1={30} y2={190} stroke="#ecd0da" />
            <text x={x(d)} y={218} fontSize={16} textAnchor="middle" fill="#4a1d3a">{dateOf(d)}</text>
          </g>
        ))}
        {bars.map((b, i) => (
          <g key={b.label}>
            <text x={30} y={28 + i * 56} fontSize={16} fill="#4a1d3a">{b.label}: {dateOf(b.lo)} to {dateOf(b.hi)}</text>
            <rect x={x(b.lo)} y={36 + i * 56} width={x(b.hi) - x(b.lo)} height={16} fill={b.color} rx={3} />
            <circle cx={x(b.mid)} cy={44 + i * 56} r={8} fill="#fff" stroke="#4a1d3a" strokeWidth={2} />
          </g>
        ))}
      </svg>
      <p className="note">The white circle is each center: April 20, {dateOf(all.c)} and {dateOf(win.c)}.</p>

      <h2>Try the window yourself</h2>
      <p>
        Each dot is one recorded peak day. The fitted line and its 80% band use only years from the start you pick.
        The shaded block is the locked test century, 1927 to 2026.
      </p>
      <div className="row">
        <label htmlFor="start">Start year: <strong>{start}</strong></label>
        <input id="start" type="range" min={800} max={1950} step={10} value={start} onChange={e => setStart(Number(e.target.value))} />
        <button type="button" onClick={() => setStart(800)}>All years</button>
        <button type="button" onClick={() => setStart(1850)}>Since 1850</button>
      </div>
      <div className="chart" role="img" aria-label="Peak bloom day by year with the fitted trend line and 80% band">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{top: 8, right: 16, bottom: 28, left: 8}}>
            <XAxis type="number" dataKey="year" domain={[800, 2030]} tick={{fontSize: 16}} label={{value: 'year', position: 'insideBottom', offset: -18, fontSize: 16}} />
            <YAxis type="number" domain={[80, 130]} tick={{fontSize: 16}} label={{value: 'day of year', angle: -90, position: 'insideLeft', fontSize: 16}} />
            <ReferenceArea x1={1927} x2={2026} fill="#4a1d3a" fillOpacity={0.1} />
            <Scatter dataKey="day" fill="#8a4a68" r={2} isAnimationActive={false} />
            <Line dataKey="fit" stroke="#c2185b" strokeWidth={3} dot={false} connectNulls isAnimationActive={false} />
            <Line dataKey="hi" stroke="#c2185b" strokeDasharray="5 4" dot={false} connectNulls isAnimationActive={false} />
            <Line dataKey="lo" stroke="#c2185b" strokeDasharray="5 4" dot={false} connectNulls isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p>
        With {win.n} years the trend is {(win.b * 100).toFixed(1)} days per century (negative means earlier), the
        spread is {win.s.toFixed(1)} days, and the 2027 center is {dateOf(win.c)}.
      </p>

      <h2>The model and the test</h2>
      <p>
        The story: each year's peak day is drawn from a Normal bell curve. Its center is θ1 + θ2 × (year), and its
        spread is θ3. I found the parameters by maximum likelihood, climbing the score (log10 likelihood, higher is
        better) and checking against the formula.
      </p>
      <p>
        I locked away the last 100 years, 1927 to 2026, as the test set and trained on {R.train.years} earlier years
        with a record. I opened the locked set once.
      </p>
      <p>
        Trained only on years up to 1926, the trend came out at +{R.train.th2c} days per century, the wrong way for
        the century ahead. Score per year: {R.train.score} on training, {T.score} on the test, and {T.baseline} for a
        no-trend baseline, so the baseline won. The test years bloomed {Math.abs(T.miss)} days earlier than the
        model's center. The 80% range caught {T.inside80} of {T.years} years ({(100 * T.inside80 / T.years).toFixed(1)}%),
        below the 72% cutoff I set beforehand, so the model was <strong>overconfident</strong>. The average gap
        between stated and observed was {T.gap} points.
      </p>
      <table>
        <thead><tr><th>Stated range</th><th>Share of test years inside</th></tr></thead>
        <tbody>{R.calib.map(([s, o]) => <tr key={s}><td>{s}%</td><td>{o}%</td></tr>)}</tbody>
      </table>

      <h2>How sure am I?</h2>
      <p>
        My direction guess was right: fitted on all years, the trend is {(all.b * 100).toFixed(2)} days per century, so
        earlier, though tiny because 1,100 flat years dominate one straight line. 2027 has not happened, so none of
        the three ranges can be scored yet. The recent-window range ignores uncertainty about the trend and was
        picked after the test; windows starting in 1800 and 1900 give centers within two days of it.
      </p>
      <p>
        AI use: Claude (Anthropic) wrote the code, ran the fits and drafted this page. I chose the question, my
        guess, the model, the test set, how to read the results and how to present both forecasts.
      </p>
      <p className="note">
        Data: Our World in Data, "Date of the peak cherry tree blossom in Kyoto" (Aono and Kazui; Katata), CC BY 4.0,
        retrieved 2026-04-16. Years with no record are left out, not filled in.
      </p>
    </main>
  );
}
