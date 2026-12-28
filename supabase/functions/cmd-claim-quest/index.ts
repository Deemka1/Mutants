import { handle } from "../_shared/command.ts";
Deno.serve((req: Request) => handle("cmd-claim-quest", req));
