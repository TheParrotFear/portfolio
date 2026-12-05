import { useEffect } from 'react';

export interface ToastData {
  message: string;
  action?: { label: string; run: () => void };
}

export default function Toast({ data, onDone }: { data: ToastData | null; onDone: () => void }) {
  useEffect(() => {
    if (!data) return;
    const t = setTimeout(onDone, data.action ? 5000 : 2500);
    return () => clearTimeout(t);
  }, [data, onDone]);

  if (!data) return null;
  return (
    <div className="toast" role="status">
      <span>{data.message}</span>
      {data.action && (
        <button
          onClick={() => {
            data.action!.run();
            onDone();
          }}
        >
          {data.action.label}
        </button>
      )}
    </div>
  );
}
