export default function ProductsLoading() {
  return (
    <main className="bg-white min-h-screen">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 py-4 sm:py-6">
        <div className="h-4 w-40 rounded shein-skeleton mb-5" />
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
