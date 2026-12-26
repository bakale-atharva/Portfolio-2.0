import { SignIn } from "@clerk/nextjs";
import { Mark } from "@/components/datamatics/Marks";

/**
 * Clerk fades its own outline until it can't be seen. The attribute is needed:
 * Clerk's rule uses it too, and beats a plain `boxShadow` set here.
 */
const visibleEdge = {
  "&[data-variant]": { boxShadow: "0 0 0 1px var(--input)" },
};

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
              // On phones Clerk's own width is narrower than the heading above.
              rootBox: { width: "100%" },
              cardBox: { width: "100%", maxWidth: "100%" },
              card: {
                boxShadow: "none",
                border: "1px solid var(--rule)",
                borderRadius: "2px",
                backgroundColor: "var(--popover)",
              },
              formFieldInput: visibleEdge,
              socialButtonsBlockButton: visibleEdge,
              headerTitle: "font-semibold tracking-tight text-foreground",
              headerSubtitle: "text-muted-foreground",
            },
          }}
        />
      </div>
    </div>
  );
}
