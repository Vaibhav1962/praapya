import { useEffect, useRef, useState } from "react";
import { useLang } from "../state/lang";

/**
 * The "Built on AWS" diagram, drawn as SVG. The browser, where the decision runs and no AI model is involved, is hosted on AWS
 * Amplify and talks to four Lambda jobs: voice (Amazon Polly), weather (public airport reports), follow-up (AWS Step Functions and
 * Amazon DynamoDB), and the daily rules check (Amazon EventBridge Scheduler, then Lambda, then DynamoDB). Amazon CloudWatch sits under all of them.
 * Each service is a white card with a coloured dot; the arrows draw once, when the diagram scrolls into view.
 * With `describe`, a sentence per service sits beneath the picture.
 */

interface Node {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  name: string;
  note?: string;
  dot: "sky" | "marigold" | "leaf" | "lilac" | "coral" | "muted";
}

const W = 1040;
const NODES: Node[] = [
  { id: "browser", x: 0, y: 110, w: 230, h: 110, name: "Your browser", note: "The decision runs here.|No AI model.", dot: "marigold" },
  { id: "amplify", x: 0, y: 256, w: 230, h: 64, name: "AWS Amplify", note: "Hosts the site", dot: "sky" },
  { id: "voice", x: 330, y: 20, w: 200, h: 72, name: "Lambda: voice", dot: "sky" },
  { id: "weather", x: 330, y: 120, w: 200, h: 72, name: "Lambda: weather", dot: "sky" },
  { id: "follow", x: 330, y: 220, w: 200, h: 72, name: "Lambda: follow-up", dot: "sky" },
  { id: "daily", x: 330, y: 330, w: 200, h: 72, name: "Lambda: daily rules check", dot: "sky" },
  { id: "polly", x: 640, y: 20, w: 220, h: 72, name: "Amazon Polly", note: "Speaks the Hindi card", dot: "lilac" },
  { id: "metar", x: 640, y: 120, w: 220, h: 72, name: "Airport weather reports", note: "Public, evidence only", dot: "muted" },
  { id: "step", x: 640, y: 220, w: 190, h: 72, name: "AWS Step Functions", dot: "leaf" },
  { id: "ddb", x: 700, y: 326, w: 220, h: 72, name: "Amazon DynamoDB", note: "Airline code and step", dot: "leaf" },
  { id: "bridge", x: 0, y: 340, w: 230, h: 64, name: "EventBridge Scheduler", note: "Once a day", dot: "coral" },
  { id: "cw", x: 0, y: 424, w: 1040, h: 60, name: "Amazon CloudWatch", note: "Logs and counts, never what anyone sent", dot: "marigold" },
];

/** [from, to] edges, drawn as straight or elbow lines between the nodes' edges. */
const EDGES: [string, string][] = [
  ["browser", "voice"],
  ["browser", "weather"],
  ["browser", "follow"],
  ["amplify", "browser"],
  ["voice", "polly"],
  ["weather", "metar"],
  ["follow", "step"],
  ["step", "ddb"],
  ["bridge", "daily"],
  ["daily", "ddb"],
];

const JOBS: [string, string][] = [
  ["Lambda: voice", "Amazon Polly"],
  ["Lambda: weather", "Public airport weather reports"],
  ["Lambda: follow-up", "AWS Step Functions, Amazon DynamoDB"],
  ["Lambda: daily rules check", "Amazon EventBridge Scheduler, Amazon DynamoDB"],
];

const byId = (id: string) => NODES.find((n) => n.id === id)!;

function edgePath(a: Node, b: Node): string {
  // From the right edge of `a` to the left edge of `b`, as an S curve; vertical when `a` is above `b`.
  if (a.id === "amplify") return `M${a.x + a.w / 2} ${a.y} L${b.x + b.w / 2} ${b.y + b.h}`;
  if (a.id === "step") return `M${a.x + a.w / 2} ${a.y + a.h} C ${a.x + a.w / 2} ${a.y + a.h + 20}, ${b.x + b.w / 2} ${b.y - 20}, ${b.x + b.w / 2} ${b.y}`;
  const x1 = a.x + a.w;
  const y1 = a.y + a.h / 2;
  const x2 = b.x;
  const y2 = b.y + b.h / 2;
  const mx = (x1 + x2) / 2;
  return `M${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}

const DOT = { sky: "var(--sky)", marigold: "var(--marigold-fill)", leaf: "var(--leaf)", lilac: "var(--lilac)", coral: "var(--coral)", muted: "var(--faint)" } as const;

export function AwsDiagram({ describe = false }: { describe?: boolean }) {
  const { s } = useLang();
  const d = s.how.aws.diagram;
  const root = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);

  // The arrows draw once, when the diagram comes into view. Without an observer, or with reduced motion, they are simply drawn.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return setSeen(true);
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setSeen(true);
        io.disconnect();
      }
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const sentences: [string, string][] = [
    ["AWS Amplify", d.amplify],
    ["AWS Lambda", d.lambda],
    ["Amazon Polly", d.polly],
    ["Amazon DynamoDB", d.dynamodb],
    ["AWS Step Functions", d.stepFunctions],
    ["Amazon EventBridge Scheduler", d.scheduler],
    ["Amazon CloudWatch", d.cloudwatch],
  ];

  return (
    <figure ref={root} className={`awsd${seen ? " is-seen" : ""}`} aria-label={s.start.aws.title}>
      <svg className="awsd__svg awsd__svg--wide" viewBox={`-2 -2 ${W + 4} 492`} role="img" aria-label={s.start.aws.title} focusable="false">
        <defs>
          <marker id="awsd-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M1 1l8 4-8 4z" fill="var(--muted)" />
          </marker>
        </defs>
        {EDGES.map(([from, to], i) => (
          <path key={`${from}-${to}`} className="awsd__edge" style={{ ["--i" as string]: i }} d={edgePath(byId(from), byId(to))} pathLength={1} fill="none" stroke="var(--muted)" strokeWidth="1.5" markerEnd="url(#awsd-head)" />
        ))}
        {NODES.map((n) => (
          <g key={n.id} className="awsd__node" transform={`translate(${n.x} ${n.y})`}>
            <rect width={n.w} height={n.h} rx="12" fill="var(--surface)" stroke="var(--line)" strokeWidth="1" />
            <circle cx="18" cy="22" r="5" fill={DOT[n.dot]} />
            <text x="32" y="27" className="awsd__name" lang="en">{n.name}</text>
            {n.note &&
              n.note.split("|").map((line, k) => (
                <text key={k} x="18" y={(n.h > 60 ? 50 : 44) + k * 18} className="awsd__note">
                  {line}
                </text>
              ))}
          </g>
        ))}
      </svg>
      {/* On a phone the same picture is a vertical flow of the same cards: the browser, the four jobs with what each uses, CloudWatch. */}
      <ol className="awsd__stack" aria-label={s.start.aws.title}>
        <li className="awsd__card">
          <span className="awsd__dot awsd__dot--marigold" />
          <span className="awsd__name">Your browser</span>
          <span className="awsd__note">The decision runs here. No AI model.</span>
          <span className="awsd__sub" lang="en">Hosted on AWS Amplify</span>
        </li>
        {JOBS.map(([job, uses]) => (
          <li key={job} className="awsd__card">
            <span className="awsd__dot awsd__dot--sky" />
            <span className="awsd__name" lang="en">{job}</span>
            <span className="awsd__sub" lang="en">{uses}</span>
          </li>
        ))}
        <li className="awsd__card">
          <span className="awsd__dot awsd__dot--marigold" />
          <span className="awsd__name">Amazon CloudWatch</span>
          <span className="awsd__note">Logs and counts, never what anyone sent</span>
        </li>
      </ol>
      {describe && (
        <dl className="awsd__does">
          {sentences.map(([name, text]) => (
            <div key={name} className="awsd__does-row">
              <dt lang="en">{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      )}
    </figure>
  );
}
