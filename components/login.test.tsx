import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "@/app/login/page";

const signInWithOAuth = vi.fn();
const signInWithOtp = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: { signInWithOAuth, signInWithOtp },
  }),
}));

describe("LoginPage", () => {
  afterEach(cleanup);
  beforeEach(() => {
    signInWithOAuth.mockReset();
    signInWithOtp.mockReset();
    window.history.replaceState(null, "", "/login");
  });

  it("renders Google button above an or-divider and the email form", () => {
    render(<LoginPage />);
    const google = screen.getByRole("button", {
      name: /continue with google/i,
    });
    const divider = screen.getByText(/^or$/i);
    const email = screen.getByLabelText(/email/i);
    expect(google).toBeInTheDocument();
    // Google first, divider, then email form (DOM order).
    expect(
      google.compareDocumentPosition(divider) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      divider.compareDocumentPosition(email) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /email me a login link/i })
    ).toBeInTheDocument();
  });

  it("starts Google OAuth with the auth callback redirect", async () => {
    signInWithOAuth.mockResolvedValue({ data: {}, error: null });
    render(<LoginPage />);
    fireEvent.click(
      screen.getByRole("button", { name: /continue with google/i })
    );
    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/my-pets`,
      },
    });
  });

  it("shows the friendly message when the provider is not enabled", async () => {
    signInWithOAuth.mockResolvedValue({
      data: {},
      error: { message: "Unsupported provider: provider is not enabled" },
    });
    render(<LoginPage />);
    fireEvent.click(
      screen.getByRole("button", { name: /continue with google/i })
    );
    expect(
      await screen.findByText(/google sign-in isn't switched on yet/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/unsupported provider/i)).not.toBeInTheDocument();
  });

  it("shows the friendly message when callback returns google-not-enabled", async () => {
    window.history.replaceState(null, "", "/login?error=google-not-enabled");
    render(<LoginPage />);
    expect(
      await screen.findByText(/google sign-in isn't switched on yet/i)
    ).toBeInTheDocument();
  });
});
