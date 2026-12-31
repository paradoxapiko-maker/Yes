export default function Loading() {
  return (
    <main className="bg-white min-h-screen">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 py-4 space-y-5">
        <div className="w-full h-[220px] sm:h-[300px] rounded-[6px] shein-skeleton" />
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 py-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full shein-skeleton" />
              <div className="w-12 h-2.5 rounded shein-skeleton" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-[3/4] w-full rounded-[2px] shein-skeleton" />
              <div className="h-3 w-4/5 rounded shein-skeleton" />
              <div className="h-4 w-2/5 rounded shein-skeleton" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
