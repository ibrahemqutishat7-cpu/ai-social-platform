import { Skeleton, PostSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-4">
      <div className="rounded-2xl border border-border overflow-hidden">
        <div className="h-32 bg-muted" />
        <div className="p-5 -mt-10">
          <Skeleton className="h-20 w-20 rounded-full" />
          <Skeleton className="h-5 w-1/3 mt-3" />
          <Skeleton className="h-3 w-2/3 mt-2" />
        </div>
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <PostSkeleton key={i} />
      ))}
    </div>
  );
}
