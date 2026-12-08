import { createServerClient } from "./server";
import type {
    Achievement,
    Experience,
} from "@/utils/types";

// ─── Achievements ─────────────────────────────────────────────────────────────

export async function getAllAchievements(): Promise<Achievement[]> {
    const supabase = createServerClient();
    const { data, error } = await supabase
        .from("achievements")
        .select("*")
        .order("date", { ascending: false });

    if (error) {
        console.error("[Supabase] getAllAchievements:", error.message);
        return [];
    }
    return data ?? [];
}

export async function getRecentAchievements(
    limit = 3
): Promise<Achievement[]> {
    const supabase = createServerClient();
    const { data, error } = await supabase
        .from("achievements")
        .select("*")
        .order("date", { ascending: false })
        .limit(limit);

    if (error) {
        console.error("[Supabase] getRecentAchievements:", error.message);
        return [];
    }
    return data ?? [];
}

// ─── Experience ───────────────────────────────────────────────────────────────

export async function getAllExperience(): Promise<Experience[]> {
    const supabase = createServerClient();
    const { data, error } = await supabase
        .from("experience")
        .select("*")
        .order("start_date", { ascending: false });

    if (error) {
        console.error("[Supabase] getAllExperience:", error.message);
        return [];
    }
    return data ?? [];
}

