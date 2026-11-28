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
    <section className="card border-2 border-gray-200">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            {strings.tokenNumber}
          </p>
          <h2 className="text-3xl font-extrabold tracking-tight text-gray-900">
            {token.tokenNumber}
          </h2>
        </div>

        <span className={cn("badge px-4 py-1.5 text-sm font-bold", stageColor(token.stage))}>
          {formatStage(token.stage)}
        </span>
      </div>

      <dl className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg bg-gray-50 p-3">
          <dt className="text-xs font-medium text-gray-500">{strings.farmerName}</dt>
          <dd className="mt-1 text-base font-bold text-gray-900">{token.farmerName}</dd>
        </div>
        <div className="rounded-lg bg-gray-50 p-3">
          <dt className="text-xs font-medium text-gray-500">{strings.crop}</dt>
          <dd className="mt-1 text-base font-bold text-gray-900">{formatCrop(token.crop)}</dd>
        </div>
        <div className="rounded-lg bg-gray-50 p-3">
          <dt className="text-xs font-medium text-gray-500">{strings.quantity}</dt>
          <dd className="mt-1 text-base font-bold text-gray-900">{token.quantity} Qtl</dd>
        </div>
        <div className="rounded-lg bg-gray-50 p-3">
          <dt className="text-xs font-medium text-gray-500">{strings.slotTime}</dt>
          <dd className="mt-1 text-sm font-semibold text-gray-900">
            {formatDateTime(token.slotTime)}
          </dd>
        </div>
      </dl>

      {(token.weight !== undefined || token.qualityGrade !== undefined) && (
        <div className="mb-6 flex flex-wrap gap-4 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
          {token.weight !== undefined && (
            <div>
              <span className="text-gray-500">{strings.weight}: </span>
              <span className="font-bold text-gray-900">{token.weight} kg</span>
            </div>
          )}
          {token.qualityGrade && (
            <div>
              <span className="text-gray-500">{strings.grade}: </span>
              <span className={gradeColor(token.qualityGrade)}>
                {token.qualityGrade.toUpperCase()}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Stage Action Controls — High-contrast, large touch targets */}
      <div className="space-y-4">
        {token.stage === "queued" && (
          <button
            type="button"
            disabled={updating}
            onClick={handleGateIn}
            className="btn-primary min-h-[64px] w-full bg-blue-700 text-xl font-extrabold hover:bg-blue-800"
          >
            <LogIn className="h-6 w-6" />
            {strings.gateIn}
          </button>
        )}

        {token.stage === "gate_in" && (
          <form onSubmit={handleWeighment} className="space-y-4 rounded-xl bg-amber-50 p-4 border border-amber-200">
            <div>
              <label htmlFor="weight-input" className="label mb-1 text-base font-bold text-gray-900">
                {strings.enterWeight}
              </label>
              <input
                id="weight-input"
                type="number"
                step="0.1"
                min="1"
                className="input text-xl font-bold"
                placeholder="e.g. 250"
                value={weightInput}
                onChange={(e) => {
                  setWeightInput(e.target.value);
                  if (weightError) setWeightError("");
                }}
              />
              {weightError && (
                <p className="mt-1 text-sm font-semibold text-red-700">{weightError}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={updating}
              className="btn-warning min-h-[64px] w-full bg-amber-600 text-xl font-extrabold hover:bg-amber-700"
            >
              <Scale className="h-6 w-6" />
              {strings.weighment}
            </button>
          </form>
        )}

        {token.stage === "weighment" && (
          <form onSubmit={handleQualityAssay} className="space-y-4 rounded-xl bg-purple-50 p-4 border border-purple-200">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setPassed(true);
                  if (grade === "rejected") setGrade("A");
                }}
                className={cn(
                  "min-h-[56px] rounded-lg border-2 text-lg font-extrabold transition",
                  passed
                    ? "border-green-700 bg-green-600 text-white shadow"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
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
                  "min-h-[56px] rounded-lg border-2 text-lg font-extrabold transition",
                  !passed
                    ? "border-red-700 bg-red-600 text-white shadow"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                )}
              >
                {strings.fail}
              </button>
            </div>

            {passed && (
              <div>
                <p className="label mb-2 text-base font-bold">{strings.grade}</p>
                <div className="grid grid-cols-3 gap-3">
                  {(["A", "B", "C"] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGrade(g)}
                      className={cn(
                        "min-h-[52px] rounded-lg border-2 text-lg font-extrabold transition",
                        grade === g
                          ? "border-purple-700 bg-purple-700 text-white"
                          : "border-gray-300 bg-white text-gray-800 hover:bg-gray-50"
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
              <p className="text-sm font-semibold text-red-700">{assayError}</p>
            )}

            <button
              type="submit"
              disabled={updating}
              className="btn-primary min-h-[64px] w-full bg-purple-700 text-xl font-extrabold hover:bg-purple-800"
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
              className="btn-primary min-h-[68px] bg-green-700 text-xl font-extrabold hover:bg-green-800"
            >
              <CheckCircle2 className="h-6 w-6" />
              {strings.accepted}
            </button>
            <button
              type="button"
              disabled={updating}
              onClick={() => handleFinalDecision(false)}
              className="btn-danger min-h-[68px] bg-red-700 text-xl font-extrabold hover:bg-red-800"
            >
              <XCircle className="h-6 w-6" />
              {strings.rejected}
            </button>
          </div>
        )}

        {(token.stage === "accepted" || token.stage === "rejected") && (
          <div
            className={cn(
              "flex items-center justify-center gap-3 rounded-xl border-2 p-5 text-lg font-bold",
              token.stage === "accepted"
                ? "border-green-300 bg-green-50 text-green-900"
                : "border-red-300 bg-red-50 text-red-900"
            )}
          >
            {token.stage === "accepted" ? (
              <CheckCircle2 className="h-6 w-6 text-green-700" />
            ) : (
              <XCircle className="h-6 w-6 text-red-700" />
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
