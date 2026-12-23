import React from "react";

interface MenuSkeletonProps {
  count?: number;
}

export const MenuSkeleton: React.FC<MenuSkeletonProps> = ({ count = 6 }) => {
  return (
    <div
      className="grid grid-cols-1 gap-5 sm:grid-cols-2"
      aria-busy="true"
      aria-label="Loading menu"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="slush-card flex flex-col justify-between p-6"
        >
          <div>
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="flex-1 space-y-2.5">
                <div className="kk-skeleton h-5 w-24 rounded-full" />
                <div className="kk-skeleton h-6 w-44" />
              </div>
              <div className="kk-skeleton h-24 w-24 shrink-0 rounded-[20px]" />
            </div>
            <div className="space-y-2">
              <div className="kk-skeleton h-4 w-full" />
              <div className="kk-skeleton h-4 w-4/5" />
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-black pt-4">
            <div className="kk-skeleton h-6 w-24" />
            <div className="kk-skeleton h-10 w-28 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
};
