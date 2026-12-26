import { SignIn } from "@clerk/nextjs";
import { Mark } from "@/components/datamatics/Marks";

export function SignInScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-4 py-16">
      <div className="w-full max-w-[400px] space-y-6">
        <div className="border-b border-rule pb-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <Mark size={18} />
            <span className="text-[17px] font-semibold tracking-[-0.03em] leading-none">
              Portfolio CMS
            </span>
          </div>
          <p className="signal-label">AUTHENTICATION REQUIRED</p>
        </div>

        <SignIn
          routing="hash"
          // Without these Clerk goes to "/", which it doesn't run on, so the
          // sign-in is never finished and the dashboard asks again.
          forceRedirectUrl="/dashboard"
          signUpForceRedirectUrl="/dashboard"
          appearance={{
            elements: {
              card: {
                boxShadow: "none",
                border: "1px solid var(--rule)",
                borderRadius: "2px",
                backgroundColor: "var(--popover)",
              },
              headerTitle: "font-semibold tracking-tight text-foreground",
              headerSubtitle: "text-muted-foreground",
            },
          }}
        />
      </div>
    </div>
  );
}
