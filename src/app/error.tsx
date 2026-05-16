"use client";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        <h2 className="text-2xl font-bold">Something went wrong</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {error.message || "Unexpected error"}
        </p>
        <button
          onClick={reset}
          className="mt-5 inline-block rounded-xl bg-gradient-brand text-white px-5 py-2.5 font-medium shadow"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
