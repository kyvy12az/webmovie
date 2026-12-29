export default function Loading() {
  return (
    <section className="page animate-pulse" aria-label="Đang tải">
      <div className="panel h-80" />
      <div className="gridMovies">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="panel aspect-[2/3]" />
        ))}
      </div>
    </section>
  );
}
