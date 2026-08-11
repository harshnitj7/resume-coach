import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DocumentForm } from "@/components/DocumentForm";

const LONG_ENOUGH_TEXT = "A".repeat(60);

describe("DocumentForm", () => {
  it("defaults to the résumé tab and does not submit when text is too short", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<DocumentForm onSubmit={onSubmit} isSubmitting={false} />);

    expect(screen.getByRole("tab", { name: "Résumé" })).toHaveAttribute("aria-selected", "true");

    await user.type(screen.getByPlaceholderText(/paste your résumé text/i), "too short");
    await user.click(screen.getByRole("button", { name: /mark it up/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/add a bit more/i)).toBeInTheDocument();
  });

  it("submits trimmed values once the text is long enough", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<DocumentForm onSubmit={onSubmit} isSubmitting={false} />);

    await user.type(screen.getByPlaceholderText(/paste your résumé text/i), `  ${LONG_ENOUGH_TEXT}  `);
    await user.click(screen.getByRole("button", { name: /mark it up/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      documentType: "resume",
      text: LONG_ENOUGH_TEXT,
      jobDescription: "",
    });
  });

  it("switches document type via the tabs", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<DocumentForm onSubmit={onSubmit} isSubmitting={false} />);

    await user.click(screen.getByRole("tab", { name: "Cover letter" }));
    expect(screen.getByRole("tab", { name: "Cover letter" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByPlaceholderText(/paste your cover letter text/i)).toBeInTheDocument();
  });

  it("reveals the job description field on demand and includes it on submit", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<DocumentForm onSubmit={onSubmit} isSubmitting={false} />);

    await user.click(screen.getByRole("button", { name: /target it to a job description/i }));
    await user.type(screen.getByPlaceholderText(/paste the job posting/i), "Senior Engineer role");
    await user.type(screen.getByPlaceholderText(/paste your résumé text/i), LONG_ENOUGH_TEXT);
    await user.click(screen.getByRole("button", { name: /mark it up/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ jobDescription: "Senior Engineer role" })
    );
  });

  it("disables the submit button while submitting", () => {
    render(<DocumentForm onSubmit={vi.fn()} isSubmitting={true} />);
    expect(screen.getByRole("button", { name: /marking it up/i })).toBeDisabled();
  });
});
