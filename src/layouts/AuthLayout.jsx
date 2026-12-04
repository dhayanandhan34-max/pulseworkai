import Logo from "@/components/Logo";
import Photo from "@/components/Photo";
import SystemBanner from "@/components/SystemBanner";
import { useSystemStatus } from "@/hooks/useSystemStatus";

// Shared split layout for Login and Register: a real photo on one side, the form on the other.
export default function AuthLayout({ heading, subheading, photo, children }) {
  const [status] = useSystemStatus();
  return (
    <div className="flex min-h-screen flex-col">
      <SystemBanner appName="PulseWorks" environment={import.meta.env.MODE} status={status} />
      <div className="grid flex-1 lg:grid-cols-[1fr_1fr]">
        <aside className="relative h-40 overflow-hidden sm:h-56 lg:h-auto">
          <Photo src={photo} alt="" priority className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-deep/95 via-brand-deep/45 to-brand-deep/20" />
          <div className="relative flex h-full flex-col justify-between p-6 text-white lg:p-10">
            <Logo light />
            <div className="hidden lg:block">
              <p className="max-w-md text-4xl font-extrabold leading-tight">{heading}</p>
              <p className="mt-3 max-w-md text-lg text-white/80">{subheading}</p>
            </div>
          </div>
        </aside>
        <main className="flex flex-col items-center justify-center px-5 py-10">
          <div className="w-full max-w-md">{children}</div>
          <SystemBanner variant="footer" appName="PulseWorks" environment={import.meta.env.MODE} status={status} className="mt-8 justify-center" />
        </main>
      </div>
    </div>
  );
}
