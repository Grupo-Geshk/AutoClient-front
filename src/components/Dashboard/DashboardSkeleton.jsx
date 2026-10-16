export default function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Primary Summary Cards Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-border bg-card p-8"
          >
            <div className="space-y-2">
              <div className="h-3 bg-muted rounded w-32 mb-3"></div>
              <div className="h-12 bg-muted rounded w-48"></div>
              <div className="h-3 bg-muted rounded w-40"></div>
            </div>
          </div>
        ))}
      </div>

      {/* Secondary Metrics Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-border bg-card p-5"
          >
            <div className="space-y-2">
              <div className="h-3 bg-muted rounded w-28 mb-2"></div>
              <div className="h-8 bg-muted rounded w-32"></div>
              <div className="h-2 bg-muted rounded w-36"></div>
            </div>
          </div>
        ))}
      </div>

      {/* Visualization & Operational Data Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Service Distribution Skeleton */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="h-4 bg-muted rounded w-40 mb-4"></div>
          <div className="space-y-4">
            {[90, 70, 55, 40, 25].map((w) => (
              <div key={w} className="space-y-1.5">
                <div className="h-3 bg-muted rounded w-1/3"></div>
                <div className="h-2 bg-muted rounded" style={{ width: `${w}%` }}></div>
              </div>
            ))}
          </div>
        </div>

        {/* Next Actions Skeleton */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="h-4 bg-muted rounded w-40 mb-4"></div>
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-lg border border-border p-4">
                <div className="flex justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-5 bg-muted rounded w-20"></div>
                    <div className="h-3 bg-muted rounded w-16"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
