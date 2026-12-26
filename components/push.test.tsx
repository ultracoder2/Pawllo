import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import NotificationSettings from "@/components/NotificationSettings";
import InstallPrompt from "@/components/InstallPrompt";

afterEach(cleanup);

// Permission-UX states: the card must explain value before any browser
// prompt, and degrade gracefully when push isn't configured yet.

describe("NotificationSettings states", () => {
  it("explains value and offers enable when permission is default", () => {
    render(
      <NotificationSettings
        vapidPublicKey="test-key"
        permissionOverride="default"
        supportedOverride
        subscribedOverride={false}
      />
    );
    expect(screen.getByText(/missing pet near you/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /turn on alerts/i })
    ).toBeInTheDocument();
  });

  it("shows a clear not-switched-on state without a VAPID key", () => {
    render(
      <NotificationSettings
        vapidPublicKey={null}
        permissionOverride="default"
        supportedOverride
        subscribedOverride={false}
      />
    );
    expect(screen.getByText(/isn't switched on yet/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /turn on alerts/i })
    ).not.toBeInTheDocument();
  });

  it("tells the user how to unblock when permission is denied", () => {
    render(
      <NotificationSettings
        vapidPublicKey="test-key"
        permissionOverride="denied"
        supportedOverride
        subscribedOverride={false}
      />
    );
    expect(screen.getByText(/blocked/i)).toBeInTheDocument();
  });

  it("shows on-state with turn-off and radius preference when subscribed", () => {
    render(
      <NotificationSettings
        vapidPublicKey="test-key"
        permissionOverride="granted"
        supportedOverride
        subscribedOverride
      />
    );
    expect(screen.getByText(/alerts are on/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /turn off/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: /alert radius/i })).toBeInTheDocument();
  });

  it("guides iOS users to install first", () => {
    render(
      <NotificationSettings
        vapidPublicKey="test-key"
        permissionOverride="default"
        supportedOverride={false}
        iosNeedsInstallOverride
        subscribedOverride={false}
      />
    );
    expect(screen.getByText(/add pawllo to your home screen/i)).toBeInTheDocument();
  });
});

describe("InstallPrompt", () => {
  it("renders nothing by default in a plain browser (no nagging)", () => {
    const { container } = render(<InstallPrompt />);
    expect(container).toBeEmptyDOMElement();
  });
});
