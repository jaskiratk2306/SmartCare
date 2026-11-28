"use client";
import { useState, useEffect, FormEvent } from "react";
import { z } from "zod";
import { CheckCircle2, Scale, FlaskConical, LogIn, XCircle } from "lucide-react";
import { Token, QualityGrade, StageUpdateRequest } from "@smartfarmer/contracts";
import { strings } from "@/lib/i18n";
import { formatCrop, formatDateTime, formatStage, gradeColor, stageColor, cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";

const weightSchema = z.object({
  weight: z.coerce
    .number({ invalid_type_error: "Enter a valid weight" })
    .positive("Weight must be greater than 0")
    .max(50000, "Weight exceeds maximum limit"),
});

const assaySchema = z.object({
  passed: z.boolean(),
  qualityGrade: z.enum(["A", "B", "C", "rejected"]),
  qualityNotes: z.string().max(300).optional(),
});

interface TokenDetailsCardProps {
  token: Token | null;
  updating: boolean;
  onAdvanceStage: (tokenId: string, payload: StageUpdateRequest) => Promise<void>;
}

export function TokenDetailsCard({ token, updating, onAdvanceStage }: TokenDetailsCardProps) {
  const [weightInput, setWeightInput] = useState("");
  const [weightError, setWeightError] = useState("");
  const [passed, setPassed] = useState(true);
  const [grade, setGrade] = useState<QualityGrade>("A");
  const [notes, setNotes] = useState("");
  const [assayError, setAssayError] = useState("");

  useEffect(() => {
    setWeightInput(token?.weight ? String(token.weight) : "");
    setWeightError("");
    setPassed(true);
    setGrade("A");
    setNotes(token?.qualityNotes ?? "");
    setAssayError("");
  }, [token?.id, token?.stage, token?.weight, token?.qualityNotes]);

  if (!token) {
    return (
      <section className="card">
        <EmptyState message={strings.selectFromQueue} />
      </section>
    );
  }

  async function handleGateIn() {
    if (!token) return;
    await onAdvanceStage(token.id, { stage: "gate_in" });
  }

  async function handleWeighment(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setWeightError("");
    const parsed = weightSchema.safeParse({ weight: weightInput });
    if (!parsed.success) {
      setWeightError(parsed.error.errors[0].message);
      return;
    }
    await onAdvanceStage(token.id, {
      stage: "weighment",
      weight: parsed.data.weight,
    });
  }

  async function handleQualityAssay(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setAssayError("");
    const selectedGrade: QualityGrade = passed ? grade : "rejected";
    const parsed = assaySchema.safeParse({
      passed,
      qualityGrade: selectedGrade,
      qualityNotes: notes.trim() || undefined,
    });
    if (!parsed.success) {
      setAssayError(parsed.error.errors[0].message);
      return;
    }
    await onAdvanceStage(token.id, {
      stage: "quality_assay",
      qualityGrade: parsed.data.qualityGrade,
      qualityNotes: parsed.data.qualityNotes,
    });
  }

  async function handleFinalDecision(accepted: boolean) {
    if (!token) return;
    await onAdvanceStage(token.id, {
      stage: accepted ? "accepted" : "rejected",
      qualityGrade: accepted ? token.qualityGrade ?? "A" : "rejected",
    });
  }

  return (
    <section className="card border-2 border-gray-200/90 dark:border-navy-700">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 dark:border-navy-700 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-agri-gold">
            {strings.tokenNumber}
          </p>
          <h2 className="text-3xl font-black tracking-tight text-gray-900 dark:text-gray-50">
            {token.tokenNumber}
          </h2>
        </div>

        <span className={cn("badge px-4 py-1.5 text-sm font-extrabold shadow-sm", stageColor(token.stage))}>
          {formatStage(token.stage)}
        </span>
      </div>

      <dl className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl bg-stone-100/70 p-3.5 border border-stone-200/60 dark:bg-navy-900 dark:border-navy-700">
          <dt className="text-xs font-semibold text-gray-500 dark:text-gray-400">{strings.farmerName}</dt>
          <dd className="mt-1 text-base font-bold text-gray-900 dark:text-gray-100">{token.farmerName}</dd>
        </div>
        <div className="rounded-xl bg-stone-100/70 p-3.5 border border-stone-200/60 dark:bg-navy-900 dark:border-navy-700">
          <dt className="text-xs font-semibold text-gray-500 dark:text-gray-400">{strings.crop}</dt>
          <dd className="mt-1 text-base font-bold text-gray-900 dark:text-gray-100">{formatCrop(token.crop)}</dd>
        </div>
        <div className="rounded-xl bg-stone-100/70 p-3.5 border border-stone-200/60 dark:bg-navy-900 dark:border-navy-700">
          <dt className="text-xs font-semibold text-gray-500 dark:text-gray-400">{strings.quantity}</dt>
          <dd className="mt-1 text-base font-bold text-gray-900 dark:text-agri-gold">{token.quantity} Qtl</dd>
        </div>
        <div className="rounded-xl bg-stone-100/70 p-3.5 border border-stone-200/60 dark:bg-navy-900 dark:border-navy-700">
          <dt className="text-xs font-semibold text-gray-500 dark:text-gray-400">{strings.slotTime}</dt>
          <dd className="mt-1 text-sm font-bold text-gray-900 dark:text-gray-200">
            {formatDateTime(token.slotTime)}
          </dd>
        </div>
      </dl>

      {(token.weight !== undefined || token.qualityGrade !== undefined) && (
        <div className="mb-6 flex flex-wrap gap-4 rounded-xl border border-agri-gold/30 bg-[#FFFBEB] dark:bg-navy-900 dark:border-agri-gold/40 p-3.5 text-sm">
          {token.weight !== undefined && (
            <div>
              <span className="text-gray-500 dark:text-gray-400">{strings.weight}: </span>
              <span className="font-extrabold text-gray-900 dark:text-gray-100">{token.weight} kg</span>
            </div>
          )}
          {token.qualityGrade && (
            <div>
              <span className="text-gray-500 dark:text-gray-400">{strings.grade}: </span>
              <span className={gradeColor(token.qualityGrade)}>
                Grade {token.qualityGrade.toUpperCase()}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Stage Action Controls — Rush-hour large high-contrast touch targets */}
      <div className="space-y-4">
        {token.stage === "queued" && (
          <button
            type="button"
            disabled={updating}
            onClick={handleGateIn}
            className="btn-primary min-h-[64px] w-full text-xl font-black bg-agri-earth hover:bg-agri-earth-hover text-white shadow-md dark:bg-agri-earth dark:hover:bg-agri-earth-hover"
          >
            <LogIn className="h-6 w-6" />
            {strings.gateIn}
          </button>
        )}

        {token.stage === "gate_in" && (
          <form
            onSubmit={handleWeighment}
            className="space-y-4 rounded-xl bg-amber-50/90 dark:bg-navy-900 p-4 border-2 border-agri-gold/50 dark:border-agri-gold/60"
          >
            <div>
              <label htmlFor="weight-input" className="label mb-1 text-base font-bold text-gray-900 dark:text-agri-gold">
                {strings.enterWeight}
              </label>
              <input
                id="weight-input"
                type="number"
                step="0.1"
                min="1"
                className="input text-xl font-black"
                placeholder="e.g. 250"
                value={weightInput}
                onChange={(e) => {
                  setWeightInput(e.target.value);
                  if (weightError) setWeightError("");
                }}
              />
              {weightError && (
                <p className="mt-1 text-sm font-semibold text-red-600 dark:text-red-400">{weightError}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={updating}
              className="btn-gold min-h-[64px] w-full text-xl font-black shadow-md"
            >
              <Scale className="h-6 w-6 text-navy-950" />
              {strings.weighment}
            </button>
          </form>
        )}

        {token.stage === "weighment" && (
          <form
            onSubmit={handleQualityAssay}
            className="space-y-4 rounded-xl bg-green-50/70 dark:bg-navy-900 p-4 border-2 border-agri-crop/40 dark:border-agri-crop/60"
          >
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setPassed(true);
                  if (grade === "rejected") setGrade("A");
                }}
                className={cn(
                  "min-h-[56px] rounded-lg border-2 text-lg font-black transition",
                  passed
                    ? "border-agri-crop bg-agri-crop text-white shadow-md dark:border-agri-crop dark:bg-agri-crop"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-navy-700 dark:bg-navy-800 dark:text-gray-200"
                )}
              >
                {strings.pass}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPassed(false);
                  setGrade("rejected");
                }}
                className={cn(
                  "min-h-[56px] rounded-lg border-2 text-lg font-black transition",
                  !passed
                    ? "border-red-600 bg-red-600 text-white shadow-md dark:bg-red-700"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-navy-700 dark:bg-navy-800 dark:text-gray-200"
                )}
              >
                {strings.fail}
              </button>
            </div>

            {passed && (
              <div>
                <p className="label mb-2 text-base font-bold dark:text-agri-yellow">{strings.grade}</p>
                <div className="grid grid-cols-3 gap-3">
                  {(["A", "B", "C"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGrade(g)}
                      className={cn(
                        "min-h-[52px] rounded-lg border-2 text-lg font-black transition",
                        grade === g
                          ? "border-agri-crop bg-agri-crop text-white dark:border-agri-gold dark:bg-agri-gold dark:text-navy-950"
                          : "border-gray-300 bg-white text-gray-800 hover:bg-gray-50 dark:border-navy-700 dark:bg-navy-800 dark:text-gray-200"
                      )}
                    >
                      Grade {g}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="quality-notes" className="label mb-1 font-semibold">
                {strings.qualityNotes}
              </label>
              <input
                id="quality-notes"
                type="text"
                className="input"
                placeholder="Moisture %, foreign matter notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {assayError && (
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">{assayError}</p>
            )}

            <button
              type="submit"
              disabled={updating}
              className="btn-primary min-h-[64px] w-full text-xl font-black bg-agri-crop hover:bg-agri-crop-hover shadow-md"
            >
              <FlaskConical className="h-6 w-6" />
              {strings.qualityAssay}
            </button>
          </form>
        )}

        {token.stage === "quality_assay" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              disabled={updating}
              onClick={() => handleFinalDecision(true)}
              className="btn-primary min-h-[68px] bg-agri-crop text-xl font-black hover:bg-agri-crop-hover shadow-md"
            >
              <CheckCircle2 className="h-6 w-6" />
              {strings.accepted}
            </button>
            <button
              type="button"
              disabled={updating}
              onClick={() => handleFinalDecision(false)}
              className="btn-danger min-h-[68px] text-xl font-black shadow-md"
            >
              <XCircle className="h-6 w-6" />
              {strings.rejected}
            </button>
          </div>
        )}

        {(token.stage === "accepted" || token.stage === "rejected") && (
          <div
            className={cn(
              "flex items-center justify-center gap-3 rounded-xl border-2 p-5 text-lg font-black shadow-sm",
              token.stage === "accepted"
                ? "border-green-300 bg-green-50 text-green-900 dark:border-green-600/60 dark:bg-green-950/40 dark:text-green-300"
                : "border-red-300 bg-red-50 text-red-900 dark:border-red-600/60 dark:bg-red-950/40 dark:text-red-300"
            )}
          >
            {token.stage === "accepted" ? (
              <CheckCircle2 className="h-6 w-6 text-green-700 dark:text-green-400" />
            ) : (
              <XCircle className="h-6 w-6 text-red-700 dark:text-red-400" />
            )}
            <span>
              {strings.completedStatus}: {formatStage(token.stage)}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
