import Link from "next/link";
import { Mascot } from "@/components/Mascot";

export default function DealNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <Mascot className="w-28" wink />
      <h1 className="mt-4 font-display text-3xl text-cocoa">This deal has ended</h1>
      <p className="mt-2 text-cocoa-500">It&apos;s no longer on the official website. Here are the deals running right now.</p>
      <Link href="/" className="mt-6 rounded-full bg-deal-red px-6 py-3 font-extrabold text-white shadow-badge">
        See live deals
      </Link>
    </div>
  );
}
