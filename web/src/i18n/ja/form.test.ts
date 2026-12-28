import { expect, it } from "vitest";
import { MAX_SEED } from "../../../players/shared/seed";
import { difficulties } from "./difficulties";
import { form } from "./form";

it("names the largest seed that the form takes", () => {
  expect(form.seedInvalid).toContain(`0から${MAX_SEED}まで`);
});

it("tells what to do when no puzzle has the difficulty", () => {
  expect(form.notFound(difficulties.master, null)).toMatch(
    /^「極限」の問題が見つかりませんでした。もう一度試すか/,
  );
  // The same seed would only fail again.
  expect(form.notFound(difficulties.master, "12")).toMatch(
    /^シード12では、「極限」の問題が見つかりませんでした。別のシードか/,
  );
});
