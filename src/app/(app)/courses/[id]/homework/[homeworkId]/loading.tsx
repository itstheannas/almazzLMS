import { Skeleton } from "@/components/ui/skeleton";

export default function HomeworkLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Skeleton className="h-4 w-36" />
      <div className="flex items-start gap-3">
        <Skeleton className="h-10 w-10 rotate-45 rounded-[26%]" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-52" />
        </div>
      </div>
      <Skeleton className="h-28 rounded-card" />
      <Skeleton className="h-64 rounded-card" />
    </div>
  );
}
