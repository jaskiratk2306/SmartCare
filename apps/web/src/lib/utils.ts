import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { TokenStage, CropType, QualityGrade } from "@smartfarmer/contracts";
import { strings } from "./i18n";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatStage(stage: TokenStage): string {
  const map: Record<TokenStage, string> = {
    queued: strings.queued,
    gate_in: strings.gate_in,
    weighment: strings.weighment_stage,
    quality_assay: strings.quality_assay,
    accepted: strings.accepted_stage,
    rejected: strings.rejected_stage,
  };
  return map[stage] ?? stage;
}

export function formatCrop(crop: CropType): string {
  const map: Record<CropType, string> = {
    wheat: strings.wheat,
    paddy: strings.paddy,
    mustard: strings.mustard,
  };
  return map[crop] ?? crop;
}

export function stageColor(stage: TokenStage): string {
  const map: Record<TokenStage, string> = {
    queued:
      "bg-slate-100 text-slate-800 border border-slate-300 dark:bg-navy-900 dark:text-slate-200 dark:border-navy-700",
    gate_in:
      "bg-blue-100 text-blue-900 border border-blue-300 dark:bg-navy-750 dark:text-navy-200 dark:border-navy-500",
    weighment:
      "bg-[#D5F2E3] text-[#003E1F] border border-[#73BA9B] dark:bg-[#73BA9B]/20 dark:text-[#D5F2E3] dark:border-[#73BA9B]/60",
    quality_assay:
      "bg-[#003E1F]/10 text-[#003E1F] border border-[#003E1F]/30 dark:bg-[#003E1F]/50 dark:text-[#D5F2E3] dark:border-[#73BA9B]/50",
    accepted:
      "bg-[#003E1F] text-white border border-[#003E1F] dark:bg-[#003E1F] dark:text-[#D5F2E3] dark:border-[#73BA9B]",
    rejected:
      "bg-[#EF233C]/15 text-[#D90429] border border-[#EF233C] dark:bg-[#D90429]/30 dark:text-[#EF233C] dark:border-[#EF233C]",
  };
  return map[stage] ?? "bg-gray-100 text-gray-800 dark:bg-navy-900 dark:text-gray-200";
}

export function gradeColor(grade?: QualityGrade): string {
  if (!grade) return "text-gray-500 dark:text-gray-400";
  const map: Record<QualityGrade, string> = {
    A: "text-[#003E1F] dark:text-[#73BA9B] font-black",
    B: "text-[#73BA9B] dark:text-[#D5F2E3] font-bold",
    C: "text-amber-700 dark:text-amber-400 font-bold",
    rejected: "text-[#EF233C] dark:text-[#EF233C] font-black",
  };
  return map[grade] ?? "text-gray-500 dark:text-gray-400";
}

export function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
