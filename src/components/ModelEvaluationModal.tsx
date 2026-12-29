import { X } from "lucide-react";
import type { ModelTrainingRun } from "../api";

interface ModelEvaluationModalProps {
  run: ModelTrainingRun | null;
  onClose: () => void;
}

export function ModelEvaluationModal({ run, onClose }: ModelEvaluationModalProps) {
  if (!run) return null;

  const total = run.tp + run.fp + run.tn + run.fn;
  const r2Gap = run.train_r2 - run.profit_r2;

  const fitStyle =
    run.fit_status === "Best Fit"
      ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
      : run.fit_status === "Overfit"
      ? "bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]"
      : "bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]";

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold">
              Model Evaluation &mdash; {run.business_name || "Business"} ({run.model_version})
            </h3>
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${fitStyle}`}>{run.fit_status}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto text-sm tabular-nums">
          {/* Fit Diagnosis */}
          <div className="p-4 rounded-md bg-[var(--bg-panel)] border border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Fit Diagnosis (Train vs. Holdout Test)
              </span>
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${fitStyle}`}>{run.fit_status}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">Train R&sup2;</div>
                <div className="font-semibold">{run.train_r2.toFixed(4)}</div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">Test R&sup2;</div>
                <div className="font-semibold text-[var(--accent-emerald)]">{run.profit_r2.toFixed(4)}</div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">R&sup2; Gap</div>
                <div className="font-semibold">{r2Gap.toFixed(4)}</div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">Train / Test Acc</div>
                <div className="font-semibold">
                  {(run.train_accuracy * 100).toFixed(1)}% / {(run.invest_accuracy * 100).toFixed(1)}%
                </div>
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)] pt-1">
              {run.fit_status === "Best Fit" &&
                "Train and Holdout Test scores are both strong with a small generalization gap."}
              {run.fit_status === "Overfit" &&
                "Training score is significantly higher than Holdout Test score (generalization gap > 0.12)."}
              {run.fit_status === "Underfit" &&
                "Both Training and Holdout Test scores are below 0.60; more historical records or features are needed."}
            </p>
          </div>

          {/* 2x2 Confusion Matrix */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Confusion Matrix (Holdout Samples: {total})
            </h4>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div />
              <div className="py-1.5 font-medium text-[var(--text-muted)]">Predicted: Invest (1)</div>
              <div className="py-1.5 font-medium text-[var(--text-muted)]">Predicted: Skip (0)</div>

              <div className="py-3 font-medium text-[var(--text-muted)] flex items-center justify-end pr-2">
                Actual: Top (1)
              </div>
              <div className="p-3 rounded bg-[var(--accent-emerald)]/15 border border-[var(--accent-emerald)]/30">
                <div className="text-[11px] text-[var(--accent-emerald)] font-medium">True Positive (TP)</div>
                <div className="text-lg font-semibold text-[var(--accent-emerald)] mt-0.5">{run.tp}</div>
              </div>
              <div className="p-3 rounded bg-[var(--accent-rose)]/15 border border-[var(--accent-rose)]/30">
                <div className="text-[11px] text-[var(--accent-rose)] font-medium">False Negative (FN)</div>
                <div className="text-lg font-semibold text-[var(--accent-rose)] mt-0.5">{run.fn}</div>
              </div>

              <div className="py-3 font-medium text-[var(--text-muted)] flex items-center justify-end pr-2">
                Actual: Other (0)
              </div>
              <div className="p-3 rounded bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/30">
                <div className="text-[11px] text-[var(--accent-amber)] font-medium">False Positive (FP)</div>
                <div className="text-lg font-semibold text-[var(--accent-amber)] mt-0.5">{run.fp}</div>
              </div>
              <div className="p-3 rounded bg-[var(--bg-panel)] border border-[var(--border-subtle)]">
                <div className="text-[11px] text-[var(--text-muted)] font-medium">True Negative (TN)</div>
                <div className="text-lg font-semibold mt-0.5">{run.tn}</div>
              </div>
            </div>
          </div>

          {/* Formulas with live values */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Formulas &amp; Computed Scores
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded bg-[var(--bg-panel)] border border-[var(--border-subtle)]">
                <div className="flex justify-between font-semibold mb-1">
                  <span>Accuracy</span>
                  <span className="text-[var(--accent-emerald)]">{(run.invest_accuracy * 100).toFixed(2)}%</span>
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)]">
                  (TP + TN) / (TP + FP + TN + FN)
                </div>
                <div className="font-mono text-[11px] mt-1">
                  = ({run.tp} + {run.tn}) / {total || 1}
                </div>
              </div>

              <div className="p-3 rounded bg-[var(--bg-panel)] border border-[var(--border-subtle)]">
                <div className="flex justify-between font-semibold mb-1">
                  <span>Precision</span>
                  <span className="text-[var(--accent-emerald)]">{(run.invest_precision * 100).toFixed(2)}%</span>
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)]">
                  TP / (TP + FP)
                </div>
                <div className="font-mono text-[11px] mt-1">
                  = {run.tp} / ({run.tp} + {run.fp})
                </div>
              </div>

              <div className="p-3 rounded bg-[var(--bg-panel)] border border-[var(--border-subtle)]">
                <div className="flex justify-between font-semibold mb-1">
                  <span>Recall</span>
                  <span className="text-[var(--accent-emerald)]">{(run.invest_recall * 100).toFixed(2)}%</span>
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)]">
                  TP / (TP + FN)
                </div>
                <div className="font-mono text-[11px] mt-1">
                  = {run.tp} / ({run.tp} + {run.fn})
                </div>
              </div>

              <div className="p-3 rounded bg-[var(--bg-panel)] border border-[var(--border-subtle)]">
                <div className="flex justify-between font-semibold mb-1">
                  <span>F1 Score</span>
                  <span className="text-[var(--accent-ember)]">{(run.invest_f1 * 100).toFixed(2)}%</span>
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)]">
                  2 &times; (Precision &times; Recall) / (Precision + Recall)
                </div>
                <div className="font-mono text-[11px] mt-1">
                  = {(run.invest_f1 * 100).toFixed(2)}%
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 rounded bg-[var(--bg-panel)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
            <strong className="text-[var(--text-primary)]">Validation Decision:</strong> {run.evaluation_summary || run.notes}
          </div>
        </div>
      </div>
    </div>
  );
}
