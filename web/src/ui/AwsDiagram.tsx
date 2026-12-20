import { useLang } from "../state/lang";

/** The services in the diagram, in the order they are drawn: the host, the functions, and the five the functions use. */
const USES = [
  ["Amazon Polly", "polly"],
  ["Amazon DynamoDB", "dynamodb"],
  ["AWS Step Functions", "stepFunctions"],
  ["Amazon EventBridge Scheduler", "scheduler"],
  ["Amazon CloudWatch", "cloudwatch"],
] as const;

/**
 * The "Built on AWS" diagram: Amplify to Lambda to Polly, DynamoDB, Step Functions, EventBridge Scheduler and CloudWatch,
 * and an empty box that says there is no AI model in the decision path. With `describe`, each box also carries one sentence.
 */
export function AwsDiagram({ describe = false }: { describe?: boolean }) {
  const { s } = useLang();
  const d = s.how.aws.diagram;
  return (
    <figure className="awsd" aria-label={s.start.aws.title}>
      <div className="awsd__flow">
        <div className="awsd__box awsd__box--host">
          <span className="awsd__name" lang="en">AWS Amplify</span>
          {describe && <span className="awsd__does">{d.amplify}</span>}
        </div>
        <span className="awsd__arrow" aria-hidden="true" />
        <div className="awsd__box awsd__box--fn">
          <span className="awsd__name" lang="en">AWS Lambda</span>
          {describe && <span className="awsd__does">{d.lambda}</span>}
        </div>
        <span className="awsd__arrow" aria-hidden="true" />
        <ul className="awsd__uses">
          {USES.map(([name, key]) => (
            <li key={key} className="awsd__box">
              <span className="awsd__name" lang="en">{name}</span>
              {describe && <span className="awsd__does">{d[key]}</span>}
            </li>
          ))}
        </ul>
      </div>
      <div className="awsd__box awsd__box--empty">
        <span className="awsd__name">{s.start.aws.noAi}</span>
        {describe && <span className="awsd__does">{d.noAi}</span>}
      </div>
    </figure>
  );
}
