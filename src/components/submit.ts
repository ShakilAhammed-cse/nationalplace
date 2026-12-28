"use client";

import { startTransition } from "react";

/** Unlike <form action>, this keeps what was typed when the server says no */
export const submitTo = (action: (f: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const f = new FormData(e.currentTarget);
  startTransition(() => action(f));
};
