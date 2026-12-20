import { Link } from "react-router-dom";
import { useLang } from "../state/lang";
import { Board } from "../ui/Board";

/** Any address the router does not know: a small board saying so, one line, and the way back. */
export function NotFound() {
  const { s } = useLang();
  return (
    <main className="sheet notfound">
      <Board lines={[s.notFound.board]} size="compact" label={s.notFound.board} />
      <h1>{s.notFound.title}</h1>
      <p>{s.notFound.body}</p>
      <p>
        <Link to="/" className="btn btn--primary btn--auto">
          {s.notFound.home}
        </Link>
      </p>
    </main>
  );
}
