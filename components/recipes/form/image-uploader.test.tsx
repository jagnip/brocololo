import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ImageUploader } from "./image-uploader";

vi.mock("@/actions/upload-actions", () => ({ uploadImageAction: vi.fn() }));
vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));

// A factory, because the upload hook mutates the objects it is given when it promotes a cover.
const makeImages = () => [
  { url: "https://example.com/a.jpg", isCover: true },
  { url: "https://example.com/b.jpg", isCover: false },
];

describe("ImageUploader photo actions", () => {
  it("removes a photo", async () => {
    const images = makeImages();
    const onChange = vi.fn();
    render(<ImageUploader value={images} onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Remove photo 2" }));

    expect(onChange).toHaveBeenCalledWith([{ url: images[0].url, isCover: true }]);
  });

  it("sets another photo as cover", async () => {
    const images = makeImages();
    const onChange = vi.fn();
    render(<ImageUploader value={images} onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Set as cover" }));

    expect(onChange).toHaveBeenCalledWith([
      { url: images[0].url, isCover: false },
      { url: images[1].url, isCover: true },
    ]);
  });

  it("promotes the first remaining photo when the cover is removed", async () => {
    const images = makeImages();
    const onChange = vi.fn();
    render(<ImageUploader value={images} onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Remove photo 1" }));

    expect(onChange).toHaveBeenCalledWith([{ url: images[1].url, isCover: true }]);
  });

  it("marks the cover photo with a pressed Cover button and no extra cover action", () => {
    render(<ImageUploader value={makeImages()} onChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Cover", pressed: true })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Set as cover" })).toHaveLength(1);
  });

  it("does nothing when the cover button is pressed", async () => {
    const onChange = vi.fn();
    render(<ImageUploader value={makeImages()} onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Cover" }));

    expect(onChange).not.toHaveBeenCalled();
  });
});
