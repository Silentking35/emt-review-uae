"use client";
import { useState } from "react";

// A password box with a Show / Hide button, so people can check what they typed on a phone keyboard.
export default function PasswordInput(props: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input {...props} type={show ? "text" : "password"} className={`input pr-20 ${props.className ?? ""}`} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show} aria-label={show ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 px-3 text-sm font-semibold text-blued cursor-pointer hover:underline">
        {show ? "Hide" : "Show"}
      </button>
    </span>
  );
}
