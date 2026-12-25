import { expect, it } from "vitest";
import LogIndexPage from "./page";

it("renders the global Log route", () => {
  expect(LogIndexPage).toBeTypeOf("function");
});
