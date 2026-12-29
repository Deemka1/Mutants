import { handleSocial } from "../_shared/social.ts";
Deno.serve((req: Request) => handleSocial("cmd-clan-borrow-approve", req));
