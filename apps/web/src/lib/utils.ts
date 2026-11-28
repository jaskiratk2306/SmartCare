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
    queued: "bg-slate-100 text-slate-800 border border-slate-200",
    gate_in: "bg-blue-100 text-blue-800 border border-blue-200",
    weighment: "bg-amber-100 text-amber-800 border border-amber-200",
    quality_assay: "bg-purple-100 text-purple-800 border border-purple-200",
    accepted: "bg-green-100 text-green-800 border border-green-200",
    rejected: "bg-red-100 text-red-800 border border-red-200",
  };
  return map[stage] ?? "bg-gray-100 text-gray-800";
}

export function gradeColor(grade?: QualityGrade): string {
  if (!grade) return "text-gray-500";
  const map: Record<QualityGrade, string> = {
    A: "text-green-700 font-bold",
    B: "text-amber-700 font-bold",
    C: "text-orange-700 font-bold",
    rejected: "text-red-700 font-bold",
  };
  return map[grade] ?? "text-gray-500";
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
