import { WebShell } from "@/clients/shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <WebShell>{children}</WebShell>;
}
