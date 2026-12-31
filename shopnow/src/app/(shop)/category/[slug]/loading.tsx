export default function CategoryLoading() {
  return (
    <main className="bg-white min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-[50px] pt-5 lg:pt-[30px] pb-14">
        <div className="h-4 w-44 rounded shein-skeleton mb-5" />
        <div className="flex gap-6">
          <div className="hidden lg:block w-[210px] shrink-0 space-y-4">
            <div className="h-6 w-24 rounded shein-skeleton" />
            <div className="h-32 w-full rounded shein-skeleton" />
            <div className="h-28 w-full rounded shein-skeleton" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex gap-3 mb-4">
              <div className="h-9 w-36 rounded shein-skeleton" />
              <div className="h-9 w-20 rounded shein-skeleton" />
              <div className="h-9 w-24 rounded shein-skeleton" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="aspect-[3/4] w-full rounded-[2px] shein-skeleton" />
                  <div className="h-3 w-4/5 rounded shein-skeleton" />
                  <div className="h-4 w-1/2 rounded shein-skeleton" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
