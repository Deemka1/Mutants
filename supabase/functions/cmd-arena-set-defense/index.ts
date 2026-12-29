import {handle} from "../_shared/command.ts";
Deno.serve((req:Request)=>handle("cmd-arena-set-defense",req));
