export default function ProductDetailLoading() {
  return (
    <main className="bg-white min-h-screen pb-20 lg:pb-12">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-5 lg:px-4 pt-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <div className="aspect-[3/4] w-full rounded-[2px] shein-skeleton" />
          </div>
          <div className="lg:col-span-5 space-y-4 pt-2">
            <div className="h-5 w-4/5 rounded shein-skeleton" />
            <div className="h-7 w-32 rounded shein-skeleton" />
            <div className="h-px bg-[#f0f0f0]" />
            <div className="flex gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-10 w-10 rounded-full shein-skeleton" />
              ))}
            </div>
            <div className="flex gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-9 w-16 rounded-[2px] shein-skeleton" />
              ))}
            </div>
            <div className="h-12 w-full rounded-[2px] shein-skeleton mt-4" />
          </div>
        </div>
      </div>
    </main>
  );
}
