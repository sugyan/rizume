import init, { generate_puzzle, next_hint } from "skyscrapers-generator";
import { serve } from "./worker";

const functions = { generate_puzzle, next_hint };
export type Served = typeof functions;

serve(init, functions);
