"use client";

import { ReactNode } from "react";
import { AuthProvider } from "@/app/context/AuthContext";
import { TextProvider } from "@/app/context/TextContext";
import { VideoGenerationProvider } from "@/app/context/VideoGenerationContext";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <TextProvider>
        <VideoGenerationProvider>{children}</VideoGenerationProvider>
      </TextProvider>
    </AuthProvider>
  );
}
