export default function BuilderLayout({ children }: LayoutProps<"/app">) {
  return (
    <>
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:py-12 md:px-6">
        {children}
      </main>
    </>
  );
}
