import type { AnalysisResult } from "../types";

interface ResultPanelProps {
  result: AnalysisResult | null;
}

export function ResultPanel({ result }: ResultPanelProps): JSX.Element {
  if (!result) {
    return (
      <section className="panel result-panel empty">
        <h3>Analysis Result</h3>
        <p>No analysis yet.</p>
      </section>
    );
  }

  return (
    <section className="panel result-panel">
      <h3>Analysis Result</h3>
      <p className="muted">
        Mode: <strong>{result.mode}</strong> | Messages: <strong>{result.messageCount}</strong>
      </p>

      <h4>Summary</h4>
      <p>{result.summary}</p>

      <h4>Red flags</h4>
      <ul>
        {result.keySignals.redFlags.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h4>Green flags</h4>
      <ul>
        {result.keySignals.greenFlags.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h4>Patterns</h4>
      <ul>
        {result.keySignals.patterns.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h4>Suggested next replies</h4>
      <ol>
        {result.suggestedReplies.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>

      <h4>Outcomes</h4>
      <p>
        <strong>If you reply:</strong> {result.outcomes.ifReply}
      </p>
      <p>
        <strong>If you don’t reply:</strong> {result.outcomes.ifNoReply}
      </p>
    </section>
  );
}
