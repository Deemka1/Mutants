import { handleSocial } from "../_shared/social.ts";
Deno.serve((req: Request) => handleSocial("cmd-bourse-unlist", req));
