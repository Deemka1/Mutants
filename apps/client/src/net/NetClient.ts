import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { GameState } from "@mutants/core";
export interface CommandResponse { state: GameState; result: Record<string, any>; }
export class NetClient {
 private client:SupabaseClient;
 constructor(url:string,anonKey:string){this.client=createClient(url,anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});}
 async initialize(){const {data:{session},error}=await this.client.auth.getSession();if(error)throw error;if(!session){const r=await this.client.auth.signInAnonymously();if(r.error)throw new Error("Anonymous sign-in failed: "+r.error.message);}}
 async getState():Promise<GameState>{const {data,error}=await this.client.functions.invoke("cmd-state",{body:{}});if(error)throw new Error("Could not load server progress: "+error.message);if(!data?.state)throw new Error("Server returned no game state");return data.state as GameState;}
 async command(name:string,payload:Record<string,unknown>={}):Promise<CommandResponse>{const {data,error}=await this.client.functions.invoke(name,{body:{...payload,client_request_id:crypto.randomUUID()}});if(error){const detail=(error as any).context?.json?.error;throw new Error(detail||error.message||"Server command failed");}if(!data?.state)throw new Error("Server returned an invalid command response");return data as CommandResponse;}
}
