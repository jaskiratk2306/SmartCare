import { Inbox } from "lucide-react";
import { strings } from "@/lib/i18n";

interface EmptyStateProps {
  message?: string;
}

export function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center text-gray-400">
      <Inbox className="h-10 w-10" />
      <p className="text-sm">{message ?? strings.noData}</p>
    </div>
  );
}
