import { AlertCircle } from "lucide-react";
import { strings } from "@/lib/i18n";

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
      <AlertCircle className="h-10 w-10 text-red-500" />
      <div>
        <p className="font-semibold text-gray-800">{strings.error}</p>
        {message && <p className="mt-1 text-sm text-gray-500">{message}</p>}
      </div>
      {onRetry && (
        <button className="btn-secondary text-sm" onClick={onRetry}>
          {strings.retry}
        </button>
      )}
    </div>
  );
}
