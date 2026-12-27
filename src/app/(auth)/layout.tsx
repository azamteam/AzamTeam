import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-6 font-heading text-xl font-semibold tracking-wide text-navy">AZAM <span className="text-gold">PROPERTY</span></Link>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm">{children}</div>
    </div>
  );
}
