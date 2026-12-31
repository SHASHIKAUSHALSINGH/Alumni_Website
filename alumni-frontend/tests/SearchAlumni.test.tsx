import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SearchAlumni from "@/components/features/alumni/SearchAlumni";
import {
  parseDirectoryParams,
  buildDirectoryQueryString,
} from "@/hooks/useDirectoryParams";
import { ApiError, alumniApi } from "@/lib/api";

let mockSearchString = "";
const mockPush = vi.fn((url: string) => {
  const qIndex = url.indexOf("?");
  mockSearchString = qIndex >= 0 ? url.slice(qIndex + 1) : "";
});
const mockReplace = vi.fn((url: string) => {
  const qIndex = url.indexOf("?");
  mockSearchString = qIndex >= 0 ? url.slice(qIndex + 1) : "";
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  usePathname: () => "/search",
  useSearchParams: () => new URLSearchParams(mockSearchString),
}));

vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    alumniApi: {
      ...actual.alumniApi,
      getAlumni: vi.fn(),
    },
  };
});

const MOCK_FILTERS = {
  institutions: [
    {
      _id: "inst1",
      name: "Savitri Bai Phule Government Polytechnic, Azamgarh",
      shortName: "SBP GP Azamgarh",
      slug: "sbp-azamgarh",
    },
    {
      _id: "inst2",
      name: "Government Polytechnic Bhilihili, Azamgarh",
      shortName: "GP Bhilihili",
      slug: "gp-bhilihili",
    },
  ],
  departments: [
    { name: "Civil Engineering", slug: "civil" },
    { name: "Mechanical Engineering", slug: "mechanical" },
    { name: "PG Diploma in Drone Technology", slug: "drone-technology" },
  ],
  graduationYears: ["2027", "2026", "2025", "2022", "2006"],
  cities: ["Azamgarh", "Gurugram", "Lucknow"],
  companies: Array.from({ length: 70 }, (_, i) =>
    i === 68 ? "Zeta Infra Ltd" : `Company ${i + 1}`
  ),
};

describe("useDirectoryParams helpers (1.4)", () => {
  it("parses and serializes URL query parameters cleanly and encodes values", () => {
    const parsed = parseDirectoryParams(
      new URLSearchParams(
        "q=Shashi%20Kaushal%20Singh&institution=sbp-azamgarh&department=civil&batch=2022&page=3",
      ),
    );
    expect(parsed).toMatchObject({
      q: "Shashi Kaushal Singh",
      institution: "sbp-azamgarh",
      department: "civil",
      batch: "2022",
      page: 3,
    });

    const qs = buildDirectoryQueryString({
      q: "Shashi Kaushal Singh",
      institution: "sbp-azamgarh",
      department: "",
      batch: "",
      employmentSector: "",
      city: "",
      company: "",
      availableForMentorship: false,
      availableForReferrals: false,
      sortBy: "",
      page: 1,
    });
    expect(qs).toBe("q=Shashi+Kaushal+Singh&institution=sbp-azamgarh");
  });
});

describe("SearchAlumni component (1.4, 1.5, 1.7, 1.8)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchString = "";
    vi.mocked(alumniApi.getAlumni).mockResolvedValue({
      success: true,
      data: [
        {
          _id: "a1",
          publicId: "shashi1234",
          name: "Shashi Kaushal Singh",
          batch: "2022",
          department: "Civil Engineering",
          role: "Software Developer Engineer",
          company: "DeHaat",
          location: "Gurugram, India",
          photo: "",
          linkedin: "",
          bio: "",
          status: "approved",
        },
      ],
      pagination: { total: 1, page: 1, pages: 1, limit: 12 },
      filters: MOCK_FILTERS,
    });
  });

  it("initializes search input and executes API search from initial URL query parameters (?q=...)", async () => {
    mockSearchString = "q=Shashi%20Kaushal%20Singh&batch=2022";

    render(<SearchAlumni />);

    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("Shashi Kaushal Singh");

    await waitFor(() => {
      expect(alumniApi.getAlumni).toHaveBeenCalledWith(
        expect.objectContaining({
          q: "Shashi Kaushal Singh",
          batch: "2022",
          page: 1,
          limit: 12,
        }),
        expect.any(Object),
      );
    });

    expect(await screen.findByText("Shashi Kaushal Singh")).toBeInTheDocument();
    // Dynamic 2027/2026/2025 batches and PG Diploma in Drone Technology rendered
    expect(screen.getByRole("option", { name: "2027" })).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "PG Diploma in Drone Technology" }),
    ).toBeInTheDocument();
  });

  it("updates URL and resets page to 1 when filters change, and supports clearing individual or all filters", async () => {
    const user = userEvent.setup();
    mockSearchString = "q=Shashi&batch=2022&page=2";

    const { rerender } = render(<SearchAlumni />);

    await waitFor(() => expect(alumniApi.getAlumni).toHaveBeenCalled());

    // Change department filter -> must reset page to 1 in URL
    await user.selectOptions(
      screen.getByLabelText(/Filter by department/i),
      "civil",
    );
    expect(mockReplace).toHaveBeenCalledWith(
      "/search?q=Shashi&department=civil&batch=2022",
      {
        scroll: false,
      },
    );

    rerender(<SearchAlumni />);

    // Clear individual batch filter chip
    const clearBatchChip = await screen.findByRole("button", {
      name: /Remove batch filter/i,
    });
    await user.click(clearBatchChip);
    expect(mockReplace).toHaveBeenLastCalledWith(
      "/search?q=Shashi&department=civil",
      {
        scroll: false,
      },
    );

    rerender(<SearchAlumni />);

    // Clear all filters
    await user.click(screen.getByRole("button", { name: /Clear filters/i }));
    expect(mockReplace).toHaveBeenLastCalledWith("/search", { scroll: false });
  });

  it("ignores stale API responses when a newer request resolves first", async () => {
    let resolveFirst!: (val: unknown) => void;
    let resolveSecond!: (val: unknown) => void;

    vi.mocked(alumniApi.getAlumni)
      .mockImplementationOnce(
        () =>
          new Promise((res) => {
            resolveFirst = res;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((res) => {
            resolveSecond = res;
          }),
      );

    mockSearchString = "q=First";
    const { rerender } = render(<SearchAlumni />);

    mockSearchString = "q=Second";
    rerender(<SearchAlumni />);

    // Resolve SECOND (newer) request first
    resolveSecond({
      success: true,
      data: [
        {
          _id: "a2",
          publicId: "vikas12345",
          name: "Vikas Kumar Mishra",
          batch: "2006",
          department: "Mechanical Engineering",
          role: "Entrepreneur",
          company: "Business Owner",
          location: "Gurgaon",
          photo: "",
          linkedin: "",
          bio: "",
          status: "approved",
        },
      ],
      pagination: { total: 1, page: 1, pages: 1, limit: 12 },
      filters: MOCK_FILTERS,
    });

    expect(await screen.findByText("Vikas Kumar Mishra")).toBeInTheDocument();

    // Now resolve FIRST (stale) request — must NOT overwrite Vikas!
    resolveFirst({
      success: true,
      data: [
        {
          _id: "a1",
          publicId: "stale12345",
          name: "Stale Result Should Be Ignored",
          batch: "2020",
          department: "Civil Engineering",
          role: "",
          company: "",
          location: "",
          photo: "",
          linkedin: "",
          bio: "",
          status: "approved",
        },
      ],
      pagination: { total: 1, page: 1, pages: 1, limit: 12 },
      filters: MOCK_FILTERS,
    });

    await waitFor(() => {
      expect(screen.getByText("Vikas Kumar Mishra")).toBeInTheDocument();
    });
    expect(
      screen.queryByText("Stale Result Should Be Ignored"),
    ).not.toBeInTheDocument();
  });

  it('shows contextual empty state with Join Network registration CTA only after a successful 200 response with zero alumni', async () => {
    mockSearchString = "institution=gp-bhilihili";
    vi.mocked(alumniApi.getAlumni).mockResolvedValueOnce({
      success: true,
      data: [],
      pagination: { total: 0, page: 1, pages: 0, limit: 12 },
      filters: MOCK_FILTERS,
    });

    render(<SearchAlumni />);

    expect(await screen.findByText("No alumni found")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Join Network/i })
    ).toHaveAttribute("href", "/register?institution=gp-bhilihili");
    expect(
      screen.queryByText(
        "Alumni directory is temporarily unavailable. Please try again."
      )
    ).not.toBeInTheDocument();
  });

  it("distinguishes a 503 outage from an empty result and preserves query/filters on Retry", async () => {
    mockSearchString = "q=Shashi&institution=sbp-azamgarh&batch=2022";

    vi.mocked(alumniApi.getAlumni)
      .mockRejectedValueOnce(
        new ApiError(
          "Alumni directory is temporarily unavailable. Please try again.",
          503,
        ),
      )
      .mockResolvedValueOnce({
        success: true,
        data: [
          {
            _id: "a1",
            publicId: "shashi1234",
            name: "Shashi Kaushal Singh",
            batch: "2022",
            department: "Civil Engineering",
            role: "Software Developer Engineer",
            company: "DeHaat",
            location: "Gurugram, India",
            photo: "",
            linkedin: "",
            bio: "",
            status: "approved",
          },
        ],
        pagination: { total: 1, page: 1, pages: 1, limit: 12 },
        filters: MOCK_FILTERS,
      });

    render(<SearchAlumni />);

    expect(
      await screen.findByText(
        "Alumni directory is temporarily unavailable. Please try again.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("No alumni found")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Showing 0 of 0 alumni/i),
    ).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Shashi Kaushal Singh")).toBeInTheDocument();
    expect(vi.mocked(alumniApi.getAlumni)).toHaveBeenCalledTimes(2);
    expect(vi.mocked(alumniApi.getAlumni).mock.calls[1][0]).toMatchObject({
      q: "Shashi",
      institution: "sbp-azamgarh",
      batch: "2022",
      page: 1,
      limit: 12,
    });
  });

  it("removes 3D dots toggle/instructions and duplicate counters, and supports searchable company combobox beyond 60 options", async () => {
    const user = userEvent.setup();
    render(<SearchAlumni />);

    expect(await screen.findByText("Shashi Kaushal Singh")).toBeInTheDocument();

    // 3D dots toggle & instructions removed from main UI
    expect(screen.queryByRole("button", { name: /3D Dots/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/3D dot field/i)).not.toBeInTheDocument();

    // Single matching-results count (no duplicate Total Alumni KPI box)
    expect(screen.queryByText(/Total Alumni/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Showing/i)).toBeInTheDocument();

    // Card displays company cleanly
    expect(screen.getByText("DeHaat")).toBeInTheDocument();

    // Searchable company combobox reaches option #69 ("Zeta Infra Ltd") without 60-item cap
    const companyTrigger = screen.getByRole("combobox", {
      name: /Filter by company/i,
    });
    await user.click(companyTrigger);
    await user.type(screen.getByPlaceholderText("Search company..."), "Zeta");
    await user.click(screen.getByRole("option", { name: "Zeta Infra Ltd" }));

    expect(mockReplace).toHaveBeenLastCalledWith(
      "/search?company=Zeta+Infra+Ltd",
      { scroll: false }
    );
  });
});
