import Link from "next/link";

export default function Home() {
  return (
    <main className="narrow">
      <h1>Technical Assessment</h1>
      <p>If you&apos;re a candidate, open the personal link you were emailed. Each link is unique to you.</p>
      <p className="muted small"><Link href="/admin">Evaluator sign-in</Link></p>
    </main>
  );
}
