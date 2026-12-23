/**
 * Tests for src/components/Footer.tsx
 */
import { render, screen } from "@testing-library/react";
import Footer from "@/components/Footer";

describe("Footer", () => {
  it("renders the current year in the copyright", () => {
    render(<Footer />);
    const year = new Date().getFullYear().toString();
    expect(screen.getByText(new RegExp(year))).toBeInTheDocument();
  });

  it("renders 'Chad Moore' in the copyright", () => {
    render(<Footer />);
    expect(screen.getByText(/Chad Moore/)).toBeInTheDocument();
  });

  it("has an email link", () => {
    render(<Footer />);
    const emailLink = screen.getByText("Email");
    expect(emailLink.closest("a")).toHaveAttribute("href", "mailto:chad@chadmoore.info");
  });

  it("has a LinkedIn link that opens in a new tab", () => {
    render(<Footer />);
    const linkedInLink = screen.getByText("LinkedIn");
    const anchor = linkedInLink.closest("a");
    expect(anchor).toHaveAttribute("href", "https://www.linkedin.com/in/chad-moore-info");
    expect(anchor).toHaveAttribute("target", "_blank");
  });

  it("has a GitHub link that opens in a new tab", () => {
    render(<Footer />);
    const githubLink = screen.getByText("GitHub");
    const anchor = githubLink.closest("a");
    expect(anchor).toHaveAttribute("href", "https://github.com/chadmoore");
    expect(anchor).toHaveAttribute("target", "_blank");
  });
});

describe("Footer genome stamp", () => {
  const genome = {
    seed: "2026-12-21|post",
    species: "terminal" as const,
    scheme: "dark" as const,
    id: "a1b2c3",
    generation: 303,
    hue: 200,
    accentHue: 20,
    chroma: 0.15,
    radiusRem: 0.5,
    displayFont: "serif" as const,
    tint: null,
  };

  it("shows the generation and genome id when given a genome", () => {
    render(<Footer genome={genome} />);
    expect(screen.getByText(/Generation 303/)).toBeInTheDocument();
    expect(screen.getByText(/a1b2c3/)).toBeInTheDocument();
    expect(screen.getByText(/Terminal/)).toBeInTheDocument();
  });

  it("links the stamp to the design archive", () => {
    render(<Footer genome={genome} />);
    expect(screen.getByText(/Generation 303/).closest("a")).toHaveAttribute("href", "/archive");
  });

  it("omits the stamp without a genome", () => {
    render(<Footer />);
    expect(screen.queryByText(/Generation/)).toBeNull();
  });
});
