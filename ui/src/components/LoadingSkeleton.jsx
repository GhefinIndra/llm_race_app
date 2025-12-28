export const LoadingSkeleton = ({ count = 3 }) => {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="relative card p-5 overflow-hidden animate-fadeIn"
          style={{ animationDelay: `${idx * 0.1}s` }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 skeleton rounded-lg"></div>
            <div className="flex-1 space-y-2">
              <div className="h-5 skeleton rounded w-32"></div>
              <div className="h-3 skeleton rounded w-24"></div>
            </div>
            <div className="h-6 skeleton rounded-full w-20"></div>
          </div>

          {/* Content Lines */}
          <div className="space-y-2.5">
            <div className="h-3 skeleton rounded w-full"></div>
            <div className="h-3 skeleton rounded w-11/12"></div>
            <div className="h-3 skeleton rounded w-5/6"></div>
            <div className="h-3 skeleton rounded w-3/4"></div>
          </div>
        </div>
      ))}
    </div>
  );
};
