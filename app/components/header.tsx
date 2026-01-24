"use client";

import React from "react";
import ToggleSwitch from "./ToggleSwitch";
import LoginButton from "./auth/LoginButton";
import UserMenu from "./auth/UserMenu";
import { useAuth } from "@/app/context/AuthContext";

const Headers = () => {
  const { user, loading } = useAuth();

  return (
    <div className="w-full bg-white dark:bg-slate-800 h-16 flex justify-between items-center px-6 shadow-lg border-b border-cyan-400/40 dark:border-cyan-500/30 transition-colors">
      <h1 className="text-cyan-600 dark:text-cyan-400 text-xl md:text-2xl font-bold tracking-wide">
        Physiquest Animation
      </h1>

      <div className="flex items-center gap-4">
        <ToggleSwitch />
        {!loading && (user ? <UserMenu /> : <LoginButton />)}
      </div>
    </div>
  );
};

export default Headers;
