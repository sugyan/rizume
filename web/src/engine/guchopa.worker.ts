import init, { generate, hint, info } from "guchopa-wasm";
import { serve } from "./worker";

const functions = { generate, hint, info };
export type Served = typeof functions;

serve(init, functions);
