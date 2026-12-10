"use client";

import React, { useState } from "react";

export function CopyButton({
  value,
  label = "Copy",
  className = "copy-btn",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`${className}${copied ? " is-copied" : ""}`}
    >
      {copied ? "Copied" : label}
    </button>
  );
}
