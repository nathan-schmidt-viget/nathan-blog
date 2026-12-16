"use client";

import { useEffect, useState, type JSX } from "react";

// Pages are statically rendered, so `buildYear` is frozen at deploy time.
// Start from it to match the server HTML, then correct it in the browser.
export default function CurrentYear({
  buildYear,
}: {
  buildYear: number;
}): JSX.Element {
  const [year, setYear] = useState(buildYear);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return <>{year}</>;
}
