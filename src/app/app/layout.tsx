export default function BuilderLayout({ children }: LayoutProps<"/app">) {
  return (
    <>
      <main className="mx-auto w-full max-w-4xl px-5 py-8 sm:py-12">
        {children}
      </main>
    </>
  );
}
