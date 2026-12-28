"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="display text-3xl">পেজটি এখন খুলছে না</h1>
        <p className="mt-2 text-soft">একটু পরে আবার চেষ্টা করুন।</p>
        <button onClick={reset} className="plate mt-6 h-13 px-8 text-lg font-semibold">আবার চেষ্টা করুন</button>
      </div>
    </main>
  );
}
