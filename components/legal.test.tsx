import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";

describe("Privacy Policy page", () => {
  it("states effective date, contact, and key data practices", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("heading", { name: /privacy policy/i })).toBeInTheDocument();
    expect(screen.getAllByText(/December 27, 2026/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/asingireddy25@gmail\.com/).length).toBeGreaterThan(0);
    expect(screen.getByText(/rounded to about 1 km/i)).toBeInTheDocument();
    expect(screen.getByText(/I spotted this pet/)).toBeInTheDocument();
    expect(screen.getByText(/do not sell/i)).toBeInTheDocument();
    expect(screen.getByText(/Supabase/)).toBeInTheDocument();
    expect(screen.getByText(/Vercel/)).toBeInTheDocument();
    expect(screen.getByText(/OpenStreetMap Nominatim/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /terms/i })).toHaveAttribute("href", "/terms");
  });
});

describe("Terms page", () => {
  it("states effective date, contact, and key terms", () => {
    render(<TermsPage />);
    expect(screen.getByRole("heading", { name: /terms/i })).toBeInTheDocument();
    expect(screen.getAllByText(/December 27, 2026/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/asingireddy25@gmail\.com/).length).toBeGreaterThan(0);
    expect(screen.getByText(/good faith/i)).toBeInTheDocument();
    expect(screen.getByText(/no guarantee/i)).toBeInTheDocument();
    expect(screen.getByText(/as-is/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy/i })).toHaveAttribute("href", "/privacy");
  });
});
