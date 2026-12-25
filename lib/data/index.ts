import { ACCOUNTS } from "../accounts"
import { browserData } from "./browser"
import { supabaseData } from "./supabase"
import type { Data } from "./types"

export const data: Data = ACCOUNTS ? supabaseData : browserData
