import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AlertCard from "@/components/AlertCard";
import ReportMissingForm from "@/components/ReportMissingForm";
import type { AlertWithPet } from "@/lib/types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/alerts",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const alert: AlertWithPet = {
  id: "a1", pet_id: "p1", reporter_id: "u1", city: "Trenton, NJ",
  latitude: null, longitude: null, radius_km: 5, status: "active",
  description: "Red collar, shy", last_seen_at: "2026-12-17T18:30:00Z",
  contact_phone: "609-555-0100", contact_email: null, resolved_at: null,
  created_at: "2026-12-17T19:00:00Z",
  pet: {
    id: "p1", owner_id: "u1", name: "Truffle", species: "dog",
    breed: "Chihuahua", photo_url: null, microchip_id: "985112003",
    city: "Trenton, NJ", bio: null, created_at: "2026-12-17T00:00:00Z",
  },
};

describe("AlertCard", () => {
  it("shows pet, MISSING sticker, city, microchip; hides contact until tapped", () => {
    render(<AlertCard alert={alert} isOwner={false} />);
    expect(screen.getByText(/Truffle/)).toBeInTheDocument();
    expect(screen.getByText("MISSING")).toBeInTheDocument();
    expect(screen.getByText(/Trenton, NJ/)).toBeInTheDocument();
    expect(screen.getByText(/985112003/)).toBeInTheDocument();
    expect(screen.queryByText(/609-555-0100/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /i spotted this pet/i }));
    expect(screen.getByRole("link", { name: /609-555-0100/ })).toHaveAttribute("href", "tel:+16095550100");
  });

  it("owner sees mark found / close actions", () => {
    render(<AlertCard alert={alert} isOwner />);
    expect(screen.getByRole("button", { name: /mark found/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /close alert/i })).toBeInTheDocument();
  });

  it("found alert shows REUNITED sticker", () => {
    render(<AlertCard alert={{ ...alert, status: "found" }} isOwner={false} />);
    expect(screen.getByText("REUNITED")).toBeInTheDocument();
  });
});

describe("ReportMissingForm", () => {
  it("renders report fields and submit", () => {
    render(<ReportMissingForm petId="p1" petName="Truffle" defaultCity="Trenton, NJ" />);
    expect(screen.getByLabelText(/last seen.*city|city.*area/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/date & time/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /use my current location/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/phone/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /report.*missing/i })).toBeInTheDocument();
  });
});
