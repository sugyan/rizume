import init, { generate, hint, info, solve } from "guchopa-wasm";
import { serve } from "./worker";

const functions = { generate, hint, info, solve };
export type Served = typeof functions;

serve(init, functions);
