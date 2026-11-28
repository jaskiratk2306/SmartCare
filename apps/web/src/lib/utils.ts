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
      "bg-[#FFF8E6] text-[#8C6208] border border-[#F4BF35]/60 dark:bg-[#F4BF35]/15 dark:text-agri-gold dark:border-agri-gold/40",
    quality_assay:
      "bg-[#FBFEEB] text-[#506C14] border border-[#729618]/50 dark:bg-[#729618]/20 dark:text-[#EEDB5E] dark:border-[#729618]/60",
    accepted:
      "bg-green-100 text-green-900 border border-green-300 dark:bg-green-950/70 dark:text-green-300 dark:border-green-700",
    rejected:
      "bg-red-100 text-red-900 border border-red-300 dark:bg-red-950/70 dark:text-red-300 dark:border-red-700",
  };
  return map[stage] ?? "bg-gray-100 text-gray-800 dark:bg-navy-900 dark:text-gray-200";
}

export function gradeColor(grade?: QualityGrade): string {
  if (!grade) return "text-gray-500 dark:text-gray-400";
  const map: Record<QualityGrade, string> = {
    A: "text-agri-crop dark:text-agri-yellow font-extrabold",
    B: "text-amber-700 dark:text-agri-gold font-bold",
    C: "text-orange-700 dark:text-orange-400 font-bold",
    rejected: "text-red-700 dark:text-red-400 font-bold",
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
