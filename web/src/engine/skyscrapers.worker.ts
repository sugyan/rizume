import init, {
  generate_puzzle,
  next_hint,
  solve_puzzle,
} from "skyscrapers-generator";
import { serve } from "./worker";

const functions = { generate_puzzle, next_hint, solve_puzzle };
export type Served = typeof functions;

serve(init, functions);
