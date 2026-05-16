import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <h1 className="text-7xl font-bold text-gradient-brand">404</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          We couldn't find that page.
        </p>
        <Link
          href="/feed"
          className="mt-6 inline-block rounded-xl bg-gradient-brand text-white px-5 py-2.5 font-medium shadow"
        >
          Back to feed
        </Link>
      </div>
    </div>
  );
}
