import { Suspense } from "react";
import { PhoneToMobileRedirect } from "@/clients/viewport";
import { BottomNav, TopBar } from "@/clients/ui/chrome";

export function WebShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell shell-web">
      <Suspense fallback={null}>
        <PhoneToMobileRedirect />
      </Suspense>
      <TopBar prefix="/web" />
      {children}
    </div>
  );
}

export function MobileShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell shell-m">
      <TopBar prefix="/m" />
      {children}
      <BottomNav prefix="/m" />
    </div>
  );
}
