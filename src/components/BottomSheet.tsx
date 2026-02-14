import { useMemo, useState } from "react";

import type { AnalysisConfig, AnalysisMode } from "../types";

interface BottomSheetProps {
  config: AnalysisConfig;
  mode: AnalysisMode;
  loading: boolean;
  onChangeConfig: (next: AnalysisConfig) => void;
  onChangeMode: (mode: AnalysisMode) => void;
  onSend: () => void;
}

const defaultBehaviorPatterns = [
  "Push-pull dynamic",
  "Boundary testing",
  "Passive aggression",
  "Defensiveness",
  "Consistent support",
];

const defaultFocus = ["Manipulations", "Aggression", "Abuse", "Ignore"];
const helpMeOptions = ["Warn me when I spam", "Suggest pause", "Suggest more confident tone"];

export function BottomSheet({
  config,
  mode,
  loading,
  onChangeConfig,
  onChangeMode,
  onSend,
}: BottomSheetProps): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const [customFocusInput, setCustomFocusInput] = useState("");

  const mergedFocus = useMemo(() => {
    const set = new Set([...defaultFocus, ...config.focus]);
    return [...set];
  }, [config.focus]);

  function toggleArrayValue(values: string[], value: string): string[] {
    if (values.includes(value)) {
      return values.filter((item) => item !== value);
    }
    return [...values, value];
  }

  function addCustomFocus(): void {
    const value = customFocusInput.trim();
    if (!value) {
      return;
    }
    if (!config.focus.includes(value)) {
      onChangeConfig({
        ...config,
        focus: [...config.focus, value],
      });
    }
    setCustomFocusInput("");
  }

  function clearAllExceptGoal(): void {
    onChangeConfig({
      theme: "",
      behaviorPatterns: [],
      focus: [],
      goal: config.goal,
      helpMeToggles: [],
      helpMeText: "",
    });
  }

  return (
    <section className={expanded ? "bottom-sheet expanded" : "bottom-sheet"}>
      <button type="button" className="sheet-toggle" onClick={() => setExpanded((prev) => !prev)}>
        {expanded ? "Hide analysis options" : "Show analysis options"}
      </button>

      <div className="sheet-content">
        <div className="sheet-row">
          <label>
            Theme
            <select
              value={config.theme ?? ""}
              onChange={(event) =>
                onChangeConfig({
                  ...config,
                  theme: event.target.value as AnalysisConfig["theme"],
                })
              }
            >
              <option value="">None</option>
              <option value="Love">Love</option>
              <option value="Work">Work</option>
              <option value="Friendship">Friendship</option>
            </select>
          </label>

          <label>
            Input mode
            <select value={mode} onChange={(event) => onChangeMode(event.target.value as AnalysisMode)}>
              <option value="last300">Last 300</option>
              <option value="range">Date range</option>
              <option value="selected">Selected messages</option>
            </select>
          </label>
        </div>

        <div className="sheet-section">
          <p>Behavior patterns</p>
          <div className="chips-wrap">
            {defaultBehaviorPatterns.map((pattern) => (
              <button
                key={pattern}
                type="button"
                className={config.behaviorPatterns.includes(pattern) ? "chip selected" : "chip"}
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    behaviorPatterns: toggleArrayValue(config.behaviorPatterns, pattern),
                  })
                }
              >
                {pattern}
              </button>
            ))}
          </div>
        </div>

        <div className="sheet-section">
          <p>Focus</p>
          <div className="chips-wrap">
            {mergedFocus.map((item) => (
              <button
                key={item}
                type="button"
                className={config.focus.includes(item) ? "chip selected" : "chip"}
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    focus: toggleArrayValue(config.focus, item),
                  })
                }
              >
                {item}
              </button>
            ))}
          </div>

          <div className="inline-input-row">
            <input
              type="text"
              placeholder="Add custom focus"
              value={customFocusInput}
              onChange={(event) => setCustomFocusInput(event.target.value)}
            />
            <button type="button" onClick={addCustomFocus}>
              Add
            </button>
          </div>
        </div>

        <div className="sheet-row">
          <label>
            Goal preset
            <select
              value={
                ["De-escalate conflict", "Detect manipulation", "Improve reply clarity"].includes(config.goal)
                  ? config.goal
                  : ""
              }
              onChange={(event) =>
                onChangeConfig({
                  ...config,
                  goal: event.target.value,
                })
              }
            >
              <option value="">Custom goal</option>
              <option value="De-escalate conflict">De-escalate conflict</option>
              <option value="Detect manipulation">Detect manipulation</option>
              <option value="Improve reply clarity">Improve reply clarity</option>
            </select>
          </label>

          <label>
            Goal text
            <input
              type="text"
              value={config.goal}
              onChange={(event) =>
                onChangeConfig({
                  ...config,
                  goal: event.target.value,
                })
              }
              placeholder="What do you want from this analysis?"
            />
          </label>
        </div>

        <div className="sheet-section">
          <p>Help me</p>
          <div className="chips-wrap">
            {helpMeOptions.map((option) => (
              <button
                key={option}
                type="button"
                className={config.helpMeToggles.includes(option) ? "chip selected" : "chip"}
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    helpMeToggles: toggleArrayValue(config.helpMeToggles, option),
                  })
                }
              >
                {option}
              </button>
            ))}
          </div>
          <textarea
            value={config.helpMeText ?? ""}
            onChange={(event) =>
              onChangeConfig({
                ...config,
                helpMeText: event.target.value,
              })
            }
            placeholder="Optional coaching note"
            rows={2}
          />
        </div>

        <div className="sheet-actions">
          <button type="button" className="secondary" onClick={clearAllExceptGoal}>
            Clear all except Goal
          </button>
          <button type="button" onClick={onSend} disabled={loading}>
            {loading ? "Analyzing..." : "Send for analysis"}
          </button>
        </div>
      </div>
    </section>
  );
}
