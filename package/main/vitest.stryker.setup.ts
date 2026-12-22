import { configureGlobal } from "fast-check";

// With a random seed, a mutant that only some inputs reveal survives one run and not the next.
configureGlobal({ seed: 0 });
