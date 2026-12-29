import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="py-32 text-center">
      <h1 className="font-heading text-4xl font-bold">404</h1>
      <p className="mt-2 text-muted-foreground">This page doesn&apos;t exist.</p>
      <Link href="/" className="mt-4 inline-block text-primary hover:underline">
        Back to Dashboard
      </Link>
    </div>
  );
}
